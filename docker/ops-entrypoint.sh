#!/bin/sh
set -eu
# Existing VPS controllers pass npm commands to docker run and compose run.
# Keep that interface without shipping the package manager in OPS.
if [ "$1" != npm ]; then
    exec "$@"
fi
if [ "$#" -eq 4 ] && [ "$2" = sbom ] && [ "$3" = --omit=dev ] && [ "$4" = --sbom-format=cyclonedx ]; then
    exec cat /opt/ops.cdx.json
fi
if [ "$#" -eq 3 ] && [ "$2" = run ]; then
    export PATH="/app/node_modules/.bin:$PATH"
    case "$3" in
        migrate) exec node /app/node_modules/.bin/payload migrate ;;
        seed|cleanup|notifications|check:deployment|create-admin)
            exec node /app/scripts/operator.mjs "$3" ;;
    esac
fi
echo 'Unsupported OPS command' >&2
exit 64
