#!/bin/sh
# Builds both copies into a temp folder from SRC and runs every test.  sh tests/run-all.sh ARTIFACT_INDEX_HTML
set -e; cd "$(dirname "$0")/.."; T=$(mktemp -d)
python3 tools/build.py "$1" tools/seed.json "$T/root" --target root --version v99 --intro "${INTRO:-/home/claude/src/intro.mp4}" >/dev/null
python3 tools/build.py "$1" tools/seed.json "$T/preview" --target preview --version v99 --intro "${INTRO:-/home/claude/src/intro.mp4}" >/dev/null
cp -r manifest.webmanifest three.module.min.js fonts icon-192.png icon-512.png apple-touch-icon.png "$T/root/"
sh tests/syntax.sh "$T/root"; sh tests/syntax.sh "$T/preview"; sh tests/syntax.sh api/preview
node tests/swtest.mjs "$T/root" /hoop-ninja/ hoop-ninja-offline- > "$T/o1"; echo "PASS sw root checks: $(grep -c PASS "$T/o1")"
node tests/swtest.mjs api/preview /hoop-ninja/api/preview/ hoop-ninja-preview- > "$T/o2"; echo "PASS sw preview checks: $(grep -c PASS "$T/o2")"
node tests/storetest.mjs "$T/root/index.html" api/preview/index.html > "$T/o3"; echo "PASS storage checks: $(grep -c PASS "$T/o3")"
node tests/backuptest.mjs "$T/preview/index.html" > "$T/o6"; echo "PASS backup checks: $(grep -c PASS "$T/o6")"
node tests/fairtest.mjs "$T/preview/index.html" > "$T/o7"; echo "PASS fair-play checks: $(grep -c PASS "$T/o7")"
node tests/livesw-skip.mjs sw.js > "$T/o4"; tail -1 "$T/o4"
node tests/upgradetest.mjs "${OLD_SITE:-/tmp/v1site}" "$T/root" > "$T/o5"; echo "PASS update v1 -> new checks: $(grep -c PASS "$T/o5")"
[ -d "${OLD_SITE4:-/tmp/v4site}" ] && { node tests/upgradetest.mjs "${OLD_SITE4:-/tmp/v4site}" "$T/root" > "$T/o8"; echo "PASS update v4 -> new checks: $(grep -c PASS "$T/o8")"; }
cmp "$T/preview/index.html" api/preview/index.html >/dev/null 2>&1 || echo "note: api/preview was built with another version number"
[ -n "$RELEASE" ] || sh tests/root-unchanged.sh; rm -rf "$T"
