"""Transactional deploy tests. No Docker daemon or host config required."""
import contextlib
import io
import json
from pathlib import Path
import sqlite3
import sys
import tempfile
import unittest
from unittest.mock import patch, call

ROOT = Path(__file__).resolve().parents[2]
with patch.object(sys, 'path', [str(ROOT / 'vps'), *sys.path]):
    import upgrade

ops = upgrade.ops


class UpgradeTests(unittest.TestCase):
    def setUp(self):
        stack = contextlib.ExitStack()
        self.addCleanup(stack.close)
        self.temp = Path(stack.enter_context(tempfile.TemporaryDirectory()))
        self.config = self.temp / 'config'
        self.config.mkdir()
        self.live = self.temp / 'live'
        self.live.mkdir()
        self.stage = self.temp / 'staging'
        self.stage.mkdir()
        self.data = self.temp / 'data'
        self.data.mkdir()
        stack.enter_context(patch.multiple(ops, STATE=self.config / 'state.json',
                                          CONFIG=self.config, DATA=self.data, EVIDENCE=self.stage,
                                          ENV=self.config / '.env.production', BACKUPS=self.temp / 'backups'))
        stack.enter_context(patch.multiple(upgrade, DEPLOY=self.config / 'deploy.env',
                                          PENDING=self.config / 'pending.json',
                                          EVIDENCE=self.live, LOG=io.StringIO()))
        self.old = dict(release='v1', root=str(ROOT), app_image='app:v1', ops_image='ops:v1',
                        app_id='app1', ops_id='ops1', clamav_image='clam:v1', node_image='node:v1',
                        source_fingerprint='sha1', playwright_image='browser:v1')
        self.new = dict(self.old, release='v2', app_image='app:v2', ops_image='ops:v2',
                        app_id='app2', ops_id='ops2', clamav_image='clam:v2', clamav_id='clam2', source_fingerprint='sha2')
        self.mounts = []
        for src, dst in [('data', '/data'), ('media', '/app/media'), ('private', '/app/private-uploads'),
                         ('quarantine', '/app/quarantine')]:
            (self.data / src).mkdir()
            self.mounts.append(dict(Type='bind', Source=str(self.data / src), Destination=dst))
        raw = dict(SERVER_URL=upgrade.ORIGIN, NEXT_PUBLIC_SERVER_URL=upgrade.ORIGIN,
                   ALLOW_SQLITE_PRODUCTION='single-node', DATABASE_URL='file:/data/codemaster.db',
                   SEED_CONTENT='false', PAYLOAD_DROP_DATABASE='false', SMTP_PASS='secret$c#v')
        self.env = ops.env_text(raw)
        ops.atomic(ops.ENV, self.env)
        ops.save_state(self.old)
        ops.write_deploy(self.old)
        self.original = upgrade.DEPLOY.read_text() + 'CM_APP_PORT=3000\n'
        upgrade.DEPLOY.write_text(self.original)
        self.db = self.data / 'data/codemaster.db'
        with sqlite3.connect(self.db) as db:
            db.execute('CREATE TABLE payload_migrations(name TEXT)')
            for file in (ROOT / 'src/migrations/sqlite').glob('*.sql'):
                db.execute('INSERT INTO payload_migrations VALUES(?)', (file.stem,))
            db.execute('CREATE TABLE messages(body TEXT)')
            db.execute("INSERT INTO messages VALUES('stored')")
        self.validate_source = stack.enter_context(patch.object(upgrade, 'validate_source', return_value=ROOT))
        self.image = stack.enter_context(patch.object(ops, 'image_id', side_effect={
            'app:v1': 'app1', 'app:v2': 'app2', 'ops:v1': 'ops1', 'ops:v2': 'ops2',
            'clam:v2': 'clam2', 'clam:v1': 'clam1'}.__getitem__))
        self.inspect = stack.enter_context(patch.object(upgrade, 'inspect_service',
                                                       return_value=json.dumps(self.mounts)))
        self.start = stack.enter_context(patch.object(upgrade, 'start_app'))
        self.check = stack.enter_context(patch.object(upgrade, 'live_check', return_value='200'))
        self.status = stack.enter_context(patch.object(upgrade, 'https_status', return_value='200'))
        self.smoke = stack.enter_context(patch.object(upgrade, 'smoke'))

    def test_existing_install_checked_against_database_and_bind_mounts(self):
        self.assertEqual(upgrade.preflight(self.old), '200')
        self.inspect.return_value = json.dumps(self.mounts[:-1])
        with self.assertRaisesRegex(RuntimeError, 'volume'):
            upgrade.preflight(self.old)
        self.start.assert_not_called()

    def test_unexpected_schema_cannot_be_auto_migrated(self):
        with sqlite3.connect(self.db) as db:
            db.execute("INSERT INTO payload_migrations VALUES('future')")
        with self.assertRaisesRegex(RuntimeError, 'migration history'):
            upgrade.preflight(self.old)
        self.start.assert_not_called()

    def test_foreign_host_is_untouched(self):
        ops.ENV.write_text(self.env.replace(upgrade.DOMAIN, 'example.org'))
        with self.assertRaisesRegex(RuntimeError, 'domain'):
            upgrade.preflight(self.old)
        self.start.assert_not_called()

    def test_success_switches_just_the_image_and_keeps_config(self):
        upgrade.cutover(self.old, self.new, '200')
        self.start.assert_called_once_with(self.new)
        self.assertEqual(ops.state()['release'], 'v2')
        self.assertEqual(ops.state()['access'], 'public')
        self.assertEqual(ops.read_env(upgrade.DEPLOY)['CLAMAV_IMAGE'], 'clam:v2')
        self.assertEqual(ops.read_env(upgrade.DEPLOY)['OPS_IMAGE'], 'ops:v2')
        self.assertEqual(ops.read_env(upgrade.DEPLOY)['CM_APP_PORT'], '3000')
        self.assertEqual(ops.ENV.read_text(), self.env)
        self.assertFalse(upgrade.PENDING.exists())

    def test_private_site_stays_private(self):
        self.status.return_value = '401'
        upgrade.cutover(self.old, self.new, '401')
        self.assertEqual(ops.state()['access'], 'private-preview')

    def test_wrong_candidate_image_aborts_before_change(self):
        self.new['app_id'] = 'incorrect'
        with self.assertRaisesRegex(RuntimeError, 'Image ID'):
            upgrade.cutover(self.old, self.new, '200')
        self.start.assert_not_called()
        self.assertEqual(upgrade.DEPLOY.read_text(), self.original)
        self.assertFalse(upgrade.PENDING.exists())

    def test_failed_http_check_reverts_without_losing_new_data(self):
        def smoke(port):
            with sqlite3.connect(self.db) as db:
                db.execute("INSERT INTO messages VALUES('received-during-check')")
            raise RuntimeError('Smoke failure')
        self.smoke.side_effect = smoke
        with self.assertRaisesRegex(RuntimeError, 'Smoke failure'):
            upgrade.cutover(self.old, self.new, '200')
        self.assertEqual(self.start.call_args_list, [call(self.new), call(self.old)])
        self.assertEqual(ops.state(), self.old)
        self.assertEqual(upgrade.DEPLOY.read_text(), self.original)
        self.assertFalse(upgrade.PENDING.exists())
        with sqlite3.connect(self.db) as db:
            self.assertEqual(db.execute('SELECT count(*) FROM messages').fetchone()[0], 2)

    def test_interrupted_rollback_can_be_replayed(self):
        self.start.side_effect = [InterruptedError(), RuntimeError('rollback unavailable')]
        with self.assertRaisesRegex(RuntimeError, 'rollback unavailable'):
            upgrade.cutover(self.old, self.new, '200')
        self.assertTrue(upgrade.PENDING.exists())
        self.start.side_effect = None
        upgrade.recover()
        self.assertEqual(ops.state(), self.old)
        self.assertFalse(upgrade.PENDING.exists())

    def test_real_backup_roundtrip_preserves_prior_archives_and_private_files(self):
        (self.data / 'private/document.txt').write_text('private')
        ops.BACKUPS.mkdir()
        for index in range(20):
            path = ops.BACKUPS / f'{index:02}.tar.gz'
            path.write_bytes(b'earlier copy')
            ops.os.utime(path, (0, 0))
        with patch.object(ops, 'run') as command:
            command.return_value.stdout = 'running'
            with patch.object(ops, 'health') as ready:
                archive = ops.backup(prune=False)
            ready.assert_called_once()
            self.assertEqual(command.call_args_list[-1].args[0][-2:], ['start', 'codemaster'])
        self.assertEqual(len(list(ops.BACKUPS.glob('*.tar.gz'))), 21)
        restored = self.temp / 'restore'
        restored.mkdir()
        manifest = ops.unpack_backup(archive, restored)
        self.assertEqual(manifest['app_id'], 'app1')
        self.assertEqual((restored / 'private/document.txt').read_text(), 'private')
        self.assertNotIn('secret$', (restored / 'manifest.json').read_text())
        with sqlite3.connect(restored / 'data/codemaster.db') as db:
            self.assertEqual(db.execute('SELECT body FROM messages').fetchone()[0], 'stored')

    def test_evidence_for_candidate_not_attributed_to_running_app(self):
        ops.evidence('check', 'PASS', current=self.new)
        record = json.loads((self.stage / 'check.json').read_text())
        self.assertEqual(record['binding']['release'], 'v2')
        self.assertEqual(ops.state()['release'], 'v1')
        with self.assertRaisesRegex(RuntimeError, 'stale'):
            ops.require_evidence('check')

    def test_disposable_acceptance_uses_candidate_and_no_live_secrets(self):
        self.new.update(playwright_image='browser@sha256:' + '0' * 64, playwright_version='1.63.0')
        ops.ENV.write_text(self.env + 'ALERT_WEBHOOK_URL=https://example.test/secret\nOTHER_SECRET=private\n')
        snapshots = []

        def docker(args, **kwargs):
            if '--env-file' in args:
                envfile = args[args.index('--env-file') + 1]
                values = ops.read_env(envfile)
                snapshots.append(values)
                if 'host' in args:
                    report = dict(stats=dict(expected=20, skipped=0, unexpected=0, flaky=0))
                    (envfile.parent / 'evidence/e2e.json').write_text(json.dumps(report))
            if args[1] == 'logs':
                return type('Logs', (), {'stdout': '', 'stderr': ''})()

        with patch.object(ops, 'run', side_effect=docker), patch.object(ops, 'health'), \
                patch.object(ops, 'app_run'), patch.object(ops.os, 'chown'), \
                patch.object(ops, 'image_id', return_value=self.new['app_id']):
            ops.acceptance(self.new, scanner_host='test-av')
        self.assertEqual(len(snapshots), 4)
        for env in snapshots:
            self.assertEqual(env['CLAMAV_HOST'], 'test-av')
            self.assertEqual(env['E2E_DATABASE_IS_DISPOSABLE'], 'true')
            self.assertNotIn('OTHER_SECRET', env)
            self.assertNotIn('ALERT_WEBHOOK_URL', env)
            self.assertFalse(env.get('SMTP_PASS'))
        evidence = json.loads((self.stage / 'exact-image-e2e.json').read_text())
        self.assertEqual(evidence['binding']['release'], 'v2')
        self.assertEqual(ops.state()['release'], 'v1')

    def test_unhealthy_build_never_reaches_backup_or_cutover(self):
        with patch.object(upgrade, 'verify_checkout'), \
                patch.object(upgrade, 'lock', return_value=contextlib.nullcontext()), \
                patch.object(ops, 'run') as command, patch.object(ops, 'stage_source'), \
                patch.object(upgrade.shutil, 'disk_usage') as disk, \
                patch.object(upgrade, 'assemble', return_value=self.new), \
                patch.object(ops, 'scan_image'), patch.object(ops, 'backup') as backup, \
                patch.object(ops, 'acceptance', side_effect=RuntimeError('test failed')):
            command.return_value.returncode = 0
            command.return_value.stdout = '/docker'
            disk.return_value.free = 20 * 1024**3
            with self.assertRaisesRegex(RuntimeError, 'test failed'):
                upgrade.upgrade('1' * 40)
        backup.assert_not_called()
        self.start.assert_not_called()
        self.assertEqual(ops.state(), self.old)
        self.assertEqual(upgrade.DEPLOY.read_text(), self.original)

    def test_git_checkout_rejects_branch_and_modified_files(self):
        with self.assertRaisesRegex(RuntimeError, 'full Git commit'):
            upgrade.verify_checkout('main')
        with patch.object(ops, 'run') as command:
            command.return_value.stdout = 'a' * 40
            with self.assertRaisesRegex(RuntimeError, 'clean checkout'):
                upgrade.verify_checkout('a' * 40)
            with self.assertRaisesRegex(RuntimeError, 'Wrong Git revision'):
                upgrade.verify_checkout('b' * 40)


if __name__ == '__main__':
    unittest.main()
