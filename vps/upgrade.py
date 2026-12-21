#!/usr/bin/env python3
"""In-place application update for an existing CodeMaster Compose installation.

Build and test against isolated data before replacing the app and antivirus. Do not change
the host, publish private previews, migrate real data, reseed or reset accounts.
"""
from __future__ import annotations

import argparse
import contextlib
import datetime as dt
import fcntl
import json
import os
from pathlib import Path
import re
import secrets
import shutil
import signal
import sqlite3
import sys
import tempfile
import time
import urllib.request

# A checkout containing Python caches no longer matches the pristine input.
sys.dont_write_bytecode = True
import manage as ops

DOMAIN = 'codemasterlabs.pl'
ORIGIN = 'https://' + DOMAIN
DEPLOY = ops.CONFIG / 'deploy.env'
PENDING = ops.CONFIG / 'upgrade.pending.json'
EVIDENCE = ops.EVIDENCE
ROUTES = ('/', '/en', '/uslugi', '/realizacje', '/blog', '/kontakt',
          '/showcase/pl/atelier', '/showcase/en/velo')
LOG = sys.stdout


def step(message):
    print(message, file=LOG, flush=True)


def require(condition, reason):
    if not condition:
        raise RuntimeError(reason)


@contextlib.contextmanager
def lock(name, nonblocking=False):
    with open(f'/run/lock/codemaster-{name}.lock', 'a') as handle:
        fcntl.flock(handle, fcntl.LOCK_EX | (fcntl.LOCK_NB if nonblocking else 0))
        yield


def verify_checkout(commit):
    require(re.fullmatch('[a-f0-9]{40}', commit), 'Expected a full Git commit SHA')
    actual = ops.run(['git', 'rev-parse', '--verify', 'HEAD'], capture=True).stdout.strip()
    require(actual == commit, 'Wrong Git revision')
    dirty = ops.run(['git', 'status', '--porcelain', '--untracked-files=all', '--ignored'],
                    capture=True).stdout
    require(not dirty, 'Use a fresh, clean checkout without local files')


def validate_images(state):
    if 'clamav_id' in state:
        require(ops.image_id(state['clamav_image']) == state['clamav_id'], 'ClamAV image ID changed')
    for kind in ('app', 'ops'):
        require(ops.image_id(state[kind + '_image']) == state[kind + '_id'],
                f'Image ID changed for {kind}')


def validate_source(state):
    root = Path(state['root']).resolve()
    require(root.parent == ops.RELEASES.resolve() and root.is_dir()
            and root.stat().st_uid == 0 and not root.stat().st_mode & 0o022,
            'Untrusted release directory')
    require(ops.fingerprint(root) == state['source_fingerprint'], 'Release fingerprint changed')
    return root


def inspect_service(state, service, field):
    containers = ops.run(ops.compose(state) + ['ps', '--status', 'running', '-q', service],
                         capture=True).stdout.split()
    require(len(containers) == 1, f'Expected one running {service} service')
    return ops.run(['docker', 'inspect', '--format', field, containers[0]], capture=True).stdout.strip()


def https_status(route):
    # Test the local TLS virtual host with real SNI and certificate validation.
    return ops.run(['curl', '-q', '--silent', '--show-error', '--max-time', '25',
                    '--noproxy', '*', '--resolve', DOMAIN + ':443:127.0.0.1',
                    '-o', '/dev/null', '-w', '%{http_code}', ORIGIN + route], capture=True).stdout


def live_check(state, exposure=None):
    validate_images(state)
    require(inspect_service(state, 'codemaster', '{{.Image}}') == state['app_id'],
            'Running app does not match release state')
    require(inspect_service(state, 'clamav', '{{.Image}}') == ops.image_id(state['clamav_image']),
            'Running antivirus does not match release state')
    require(inspect_service(state, 'clamav', '{{.State.Health.Status}}') == 'healthy',
            'Antivirus is not healthy')
    ops.health(seconds=30)
    require(https_status('/api/health') == '200', 'TLS readiness check failed')
    status = https_status('/')
    require(status in ('200', '401') and exposure in (None, status), 'Site access mode changed')
    return status


def preflight(old):
    root = validate_source(old)
    env, deploy = ops.read_env(), ops.read_env(DEPLOY)
    require(env['SERVER_URL'] == env['NEXT_PUBLIC_SERVER_URL'] == deploy['NEXT_PUBLIC_SERVER_URL'] == ORIGIN,
            'Expected the existing CodeMasterLabs canonical domain')
    require(env['DATABASE_URL'] == 'file:/data/codemaster.db'
            and env['SEED_CONTENT'] == env['PAYLOAD_DROP_DATABASE'] == 'false'
            and env['ALLOW_SQLITE_PRODUCTION'] == 'single-node', 'Unsafe database configuration')
    require(deploy.get('CM_APP_PORT', '3000') == '3000' and deploy.get('CM_DATA_ROOT') == str(ops.DATA)
            and deploy.get('CM_ENV_FILE') == str(ops.ENV), 'Unexpected deployment layout')
    for key in ('APP_IMAGE', 'OPS_IMAGE', 'CLAMAV_IMAGE'):
        require(deploy[key] == old[key.lower()], f'{key} drift in deploy.env')
    require((root / 'compose.production.yml').read_bytes() == (ops.ROOT / 'compose.production.yml').read_bytes(),
            'Compose topology has changed, update requires separate review')

    def migrations(folder):
        base = folder / 'src/migrations/sqlite'
        return {p.name: ops.file_hash(p) for p in base.glob('*') if p.suffix in ('.sql', '.ts')}

    files = migrations(ops.ROOT)
    require(files and files == migrations(root), 'Schema migrations changed, refusing an app-only update')
    db = ops.DATA / 'data/codemaster.db'
    require(db.is_file() and not db.is_symlink(), 'Production DB not found')
    with contextlib.closing(sqlite3.connect(f'file:{db}?mode=ro', uri=True)) as conn:
        recorded = {row[0] for row in conn.execute('SELECT name FROM payload_migrations')}
    required = {name[:-4] for name in files if name.endswith('.sql')}
    require(required and required == recorded, 'Unexpected production migration history')
    mounts = json.loads(inspect_service(old, 'codemaster', '{{json .Mounts}}'))
    sources = {mount['Destination']: mount['Source'] for mount in mounts if mount['Type'] == 'bind'}
    for local, remote in [('data', '/data'), ('media', '/app/media'),
                          ('private', '/app/private-uploads'), ('quarantine', '/app/quarantine')]:
        path = ops.DATA / local
        require(path.is_dir() and not path.is_symlink() and sources.get(remote) == str(path),
                f'Unexpected production volume for {local}')
    return live_check(old)


def assemble(old, commit, fingerprint):
    release = commit[:12] + '-' + secrets.token_hex(4)
    version = ops.lock_package_version(ops.ROOT / 'package-lock.json', 'node_modules/@playwright/test')
    candidate = {
        'root': str(ops.ROOT), 'release': release, 'source_fingerprint': fingerprint,
        'git_commit': commit, 'commercial_release_ready': False,
        'node_image': ops.pinned_image('cgr.dev/chainguard/wolfi-base:latest'),
        'clamav_image': f'codemaster:clamav-{release}', 'playwright_version': version,
        'playwright_image': ops.pinned_image(f'mcr.microsoft.com/playwright:v{version}-noble'),
        'previous': {k: v for k, v in old.items() if k != 'previous'},
    }
    for kind in ('app', 'ops'):
        tag = f'codemaster:{kind}-{release}'
        ops.run(['docker', 'build', '--pull=false', '--target', kind,
                 '-f', ops.ROOT / 'Dockerfile.production',
                 '--build-arg', 'NODE_IMAGE=' + candidate['node_image'],
                 '--build-arg', 'PLAYWRIGHT_IMAGE=' + candidate['playwright_image'],
                 '--build-arg', 'NEXT_PUBLIC_SERVER_URL=' + ORIGIN, '-t', tag, ops.ROOT])
        candidate[kind + '_image'] = tag
        candidate[kind + '_id'] = ops.image_id(tag)
    ops.run(['docker', 'build', '--no-cache', '-f', ops.ROOT / 'Dockerfile.clamav.production',
             '--build-arg', 'CLAMAV_BASE=clamav/clamav@sha256:46eb6eaa5c37f92e472b9347090a5bb09f6d2ed57a0fce36af0843ddea98eddd',
             '-t', candidate['clamav_image'], ops.ROOT])
    candidate['clamav_id'] = ops.image_id(candidate['clamav_image'])
    validate_source(candidate)
    ops.evidence('docker-build', 'PASS', {'app': candidate['app_id'], 'ops': candidate['ops_id'],
                 'commit': commit, 'lockSHA256': ops.file_hash(ops.ROOT / 'package-lock.json')},
                 current=candidate)
    report = ops.run(['docker', 'run', '--rm', candidate['ops_image'], 'npm', 'sbom',
                      '--omit=dev', '--sbom-format=cyclonedx'], capture=True).stdout
    require(json.loads(report).get('bomFormat') == 'CycloneDX', 'Invalid software bill of materials')
    ops.atomic(ops.EVIDENCE / 'sbom.npm.cyclonedx.json', report)
    return candidate


def smoke(port):
    for route in ROUTES:
        url = f'http://127.0.0.1:{port}' + route
        with urllib.request.urlopen(url, timeout=30) as response:
            html = response.read()
            require(response.status == 200 and response.url == url and b'<h1' in html
                    and b'<main' in html and b'NEXT_HTTP_ERROR_FALLBACK' not in html,
                    'Page smoke failed on ' + route)


def try_restored_copy(archive, old, candidate, exposure):
    # All volumes and data in this test are disposable. No SMTP, webhooks or
    # actual production credentials are passed to the test server.
    with tempfile.TemporaryDirectory(dir=ops.DATA, prefix='.upgrade-restore-') as tmp:
        folder = Path(tmp)
        manifest = ops.unpack_backup(archive, folder)
        require(manifest['app_id'] == old['app_id'] and manifest['release'] == old['release'],
                'Backup does not match the live release')
        values = dict(NODE_ENV='production', DATABASE_URL='file:/data/codemaster.db',
                      SEED_CONTENT='false', PAYLOAD_DROP_DATABASE='false',
                      ALLOW_SQLITE_PRODUCTION='single-node', CLAMAV_HOST='clamav', CLAMAV_PORT='3310',
                      PAYLOAD_SECRET=secrets.token_hex(48), ALLOW_HTTP_LOCAL='true',
                      SERVER_URL='http://127.0.0.1:3002', NEXT_PUBLIC_SERVER_URL='http://127.0.0.1:3002')
        envfile = folder / 'restore.env'
        ops.atomic(envfile, ops.env_text(values))
        name = 'codemaster-upgrade-' + secrets.token_hex(6)
        try:
            ops.app_run(candidate, folder, envfile, name, 3002)
            ops.health('http://127.0.0.1:3002/api/health')
            smoke(3002)
        finally:
            ops.run(['docker', 'rm', '-f', name], check=False, capture=True)
        if exposure == '200':
            values.update(SERVER_URL=ORIGIN, NEXT_PUBLIC_SERVER_URL=ORIGIN,
                          ALLOW_HTTP_LOCAL='false', TRUSTED_CLIENT_IP_HEADER='x-real-ip',
                          LEAD_RETENTION_DAYS=ops.read_env().get('LEAD_RETENTION_DAYS', ''))
            ops.atomic(envfile, ops.env_text(values))
            ops.run(['docker', 'run', '--rm', '--network', 'none', '--env-file', envfile,
                     '-v', f'{folder}/data:/data', candidate['ops_image'], 'npm', 'run', 'check:deployment'])
        ops.evidence('upgrade-restore', 'PASS', {'backup': str(archive), 'restoredFrom': old['app_id'],
                     'testedApp': candidate['app_id'], 'routes': list(ROUTES)}, current=candidate)


def start_app(state):
    validate_images(state)
    ops.run(ops.compose(state) + ['up', '-d', '--no-build', '--pull', 'never', '--no-deps',
                                 '--wait', '--wait-timeout', '600', 'clamav'])
    ops.run(ops.compose(state) + ['up', '-d', '--no-build', '--pull', 'never', '--no-deps',
                                 '--wait', '--wait-timeout', '180', 'codemaster'])


def record_health(state, exposure):
    # The standard installer checks this file before accepting an existing
    # release as a rollback target. Mirror only a verified active image.
    ops.evidence('container-health', 'PASS', {'app': state['app_id'],
                 'access': 'public' if exposure == '200' else 'private-preview'}, current=state)
    name = 'container-health.json'
    ops.atomic(EVIDENCE / name, (ops.EVIDENCE / name).read_text())


def recover():
    record = json.loads(PENDING.read_text())
    old = record['old']
    validate_source(old)
    validate_images(old)
    require(ops.state()['release'] in (record['newRelease'], old['release']), 'Unknown active release')
    ops.atomic(DEPLOY, record['deploy'])
    ops.save_state(old)
    start_app(old)
    live_check(old, record['exposure'])
    record_health(old, record['exposure'])
    ops.evidence('automatic-rollback', 'PASS', {'target': old['release'], 'dataReplaced': False})
    PENDING.unlink()
    step('ROLLBACK_PASS ' + old['release'])


def cutover(old, candidate, exposure):
    validate_source(candidate)
    validate_images(candidate)
    original = DEPLOY.read_text()
    values = ops.read_env(DEPLOY)
    for key in ('APP_IMAGE', 'OPS_IMAGE', 'NODE_IMAGE', 'PLAYWRIGHT_IMAGE', 'CLAMAV_IMAGE'):
        values[key] = candidate[key.lower()]
    ops.atomic(PENDING, json.dumps({'old': old, 'newRelease': candidate['release'],
                                    'deploy': original, 'exposure': exposure}))
    try:
        # Keep the new state out of scheduled operations until HTTP checks pass.
        ops.atomic(DEPLOY, ops.env_text(values))
        start_app(candidate)
        live_check(candidate, exposure)
        smoke(3000)
        for route in ('/en', '/realizacje', '/showcase/pl/atelier'):
            require(https_status(route) == exposure, 'TLS check failed on ' + route)
        candidate['upgradeUTC'] = dt.datetime.now(dt.timezone.utc).isoformat()
        candidate['access'] = 'public' if exposure == '200' else 'private-preview'
        ops.save_state(candidate)
        record_health(candidate, exposure)
        PENDING.unlink()
    except BaseException:
        step('ROLLBACK_START')
        recover()
        raise


def upgrade(commit):
    step('1/7  Git, domena, stan usługi i zgodność bazy')
    verify_checkout(commit)
    ops.run([sys.executable, "-B", "scripts/secret-scan.py"])
    ops.security_floor(json.loads((ops.ROOT / 'package.json').read_text()), public=True)
    with lock('operations'):
        if PENDING.exists():
            step('Wykryto przerwane przełączenie. Przywracam poprzedni obraz.')
            recover()
        old = ops.state()
        exposure = preflight(old)
        stamp = ops.runtime_stamp(old)
        original_deploy = ops.file_hash(DEPLOY)
        if old.get('git_commit') == commit and ops.fingerprint() == old['source_fingerprint']:
            smoke(3000)
            step('ALREADY_ACTIVE ' + commit)
            return
    docker_root = ops.run(['docker', 'info', '-f', '{{.DockerRootDir}}'], capture=True).stdout.strip()
    require(docker_root and shutil.disk_usage(docker_root).free >= 12 * 1024**3,
            'Docker needs at least 12 GiB free before build')
    fingerprint = ops.stage_source()
    step('2/7  Budowa app i ops, audyt npm, testy, kompilacja')
    candidate = assemble(old, commit, fingerprint)
    step('3/7  Skan obrazów aplikacji, ops i nowego ClamAV')
    ops.scan_image(candidate)
    step('4/7  Testy Playwright nowego obrazu na jednorazowej bazie')
    validate_images(candidate)
    # Separate signatures and DNS name. Production keeps its live scanner during QA.
    host = 'cm-av-test-' + secrets.token_hex(6)
    ops.run(['docker', 'run', '-d', '--name', host, '--network', 'codemaster_default',
             '--security-opt', 'no-new-privileges:true', '--init', candidate['clamav_id']])
    try:
        for _ in range(120):
            if ops.run(['docker', 'exec', host, 'clamdscan', '--ping=1'], check=False, capture=True).returncode == 0:
                break
            time.sleep(5)
        else:
            raise RuntimeError('Test ClamAV did not become ready')
        ops.acceptance(candidate, scanner_host=host)
    finally:
        ops.run(['docker', 'rm', '-fv', host], check=False, capture=True)
    with lock('operations'):
        def unchanged():
            require(ops.state() == old and ops.runtime_stamp(old) == stamp
                    and ops.file_hash(DEPLOY) == original_deploy, 'Live configuration changed during tests')
            require(preflight(old) == exposure, 'Access changed during release')

        unchanged()
        step('5/7  Spójna kopia SQLite i plików. Krótka przerwa na czas wykonania kopii.')
        try:
            archive = ops.backup(prune=False)
        except BaseException:
            # backup normally restarts the old app in a finally clause.
            # Retry a failed restart without touching the database.
            start_app(old)
            live_check(old, exposure)
            raise
        step('6/7  Próba odtworzenia i test nowej aplikacji na kopii danych')
        try_restored_copy(archive, old, candidate, exposure)
        unchanged()
        step('7/7  Przełączenie aplikacji, kontrola stanu i HTTPS')
        cutover(old, candidate, exposure)
    step(f"UPGRADE_PASS {commit} {candidate['access']} {candidate['app_id']}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('commit')
    args = parser.parse_args()
    require(os.geteuid() == 0, 'Use sudo')
    require(ops.STATE.is_file() and ops.ENV.is_file() and DEPLOY.is_file(),
            'Existing /etc/codemaster configuration required, no changes made')
    os.umask(0o077)
    os.environ.clear()
    os.environ.update(PATH='/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin',
                      HOME='/root', GIT_TERMINAL_PROMPT='0', LC_ALL='C.UTF-8')
    with lock('upgrade', nonblocking=True):
        global LOG
        LOG = os.fdopen(os.dup(1), 'w')
        report_dir = Path(tempfile.mkdtemp(prefix='upgrade-', dir=EVIDENCE))
        ops.EVIDENCE = report_dir
        step(f'Raport i chroniony log: {report_dir}')
        with open(report_dir / 'run.log', 'w') as log:
            os.dup2(log.fileno(), 1)
            os.dup2(log.fileno(), 2)

            def interrupt(signum, frame):
                raise InterruptedError('Service interrupted')

            signal.signal(signal.SIGTERM, interrupt)
            try:
                upgrade(args.commit)
            except BaseException as error:
                step('UPGRADE_STOP ' + (str(error) if isinstance(error, RuntimeError) else type(error).__name__))
                if PENDING.exists():
                    step('ROLLBACK_PENDING Sprawdź log. Ponowne uruchomienie zacznie od przywrócenia obrazu.')
                raise


if __name__ == '__main__':
    main()
