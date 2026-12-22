# node --check on the module script of a page.  python3 tests/modcheck.py PAGE TMPDIR
import re, subprocess, sys
h = open(sys.argv[1], encoding='utf-8').read()
m = re.search(r'<script type="module">(.*?)</script>', h, re.S)
if not m: sys.exit('no module script in ' + sys.argv[1])
p = sys.argv[2] + '/page.mjs'; open(p, 'w').write(m.group(1))
sys.exit(subprocess.call(['node', '--check', p]))
