#!/bin/sh
# Stops a push that would change anything the live copy uses. Allowed: api/preview/, tools/, tests/.
cd "$(dirname "$0")/.." || exit 1
bad=$(git diff --name-only origin/main HEAD; git diff --name-only HEAD; git ls-files --others --exclude-standard) 
bad=$(echo "$bad" | grep -v '^$' | grep -Ev '^(api/preview/|tools/|tests/)' | sort -u)
if [ -n "$bad" ]; then echo "FAIL these live files would change:"; echo "$bad"; exit 1; fi
for f in index.html sw.js manifest.webmanifest three.module.min.js icon-192.png icon-512.png apple-touch-icon.png fonts/lilita-one-latin.woff2 fonts/lilita-one-latin-ext.woff2; do
  [ "$(git rev-parse HEAD:$f)" = "$(git rev-parse origin/main:$f)" ] || { echo "FAIL $f changed"; exit 1; }
done
echo "PASS live files unchanged"
