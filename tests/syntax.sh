#!/bin/sh
# node --check on every inline script of a built index.html, plus sw.js if there is one.  sh tests/syntax.sh SITE_DIR
set -e
d=$(mktemp -d)
python3 - "$1/index.html" "$d" <<'PY'
import re, sys
h = open(sys.argv[1], encoding='utf-8').read()
for i, m in enumerate(re.finditer(r'<script>(.*?)</script>', h, re.S)):
    open('%s/s%d.js' % (sys.argv[2], i), 'w').write(m.group(1))
PY
n=0; for f in "$d"/*.js "$1/sw.js"; do [ -e "$f" ] || continue; node --check "$f"; n=$((n+1)); done
echo "PASS syntax: $n scripts"
rm -rf "$d"
