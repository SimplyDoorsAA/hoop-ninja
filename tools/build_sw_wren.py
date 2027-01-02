"""Writes wren/sw.js: every file Stay Down, Wren needs, with a fingerprint, so it opens with no internet. Run after any change in wren/. --check only compares.
The helper itself is the one Wickdelve V2 uses, under a name of its own, so neither can touch the other's stored files."""
import hashlib, json, os, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); G = os.path.join(R, 'wren')
t = open(os.path.join(R, 'tools', 'build_sw_wickdelve2.py'), encoding='utf-8').read().split('out = """', 1)[1].split('""" % (h', 1)[0]
a, b = '/* Wickdelve V2 offline. Made by tools/build_sw_wickdelve2.py */', "const PRE = 'wickdelve2-'"
assert t.count(a) == 1 and t.count(b) == 1 and t.count('wickdelve2') == 2, 'the Wickdelve V2 helper has changed: look at it before using it here'
t = t.replace(a, '/* Stay Down, Wren offline. Made by tools/build_sw_wren.py */').replace(b, "const PRE = 'staydownwren-'")
names = sorted(os.path.relpath(os.path.join(d, f), G).replace(os.sep, '/') for d, _, fs in os.walk(G) for f in fs if not f.startswith('.') and f != 'sw.js')
files = {n: hashlib.sha256(open(os.path.join(G, n), 'rb').read()).hexdigest()[:12] for n in names}
out = t % (hashlib.sha256(json.dumps(files).encode()).hexdigest()[:10], json.dumps(files, indent=0))
p = os.path.join(G, 'sw.js')
if '--check' in sys.argv: ok = os.path.exists(p) and open(p).read() == out; print('PASS' if ok else 'FAIL', 'sw.js matches'); sys.exit(0 if ok else 1)
open(p, 'w').write(out); print('sw.js', len(files), 'files')
