"""Writes sw.js: the list of files every device keeps, with a fingerprint of each, so an update only downloads what changed.

    python3 tools/build_sw.py            write sw.js (run it after ANY change to a game or the main page)
    python3 tools/build_sw.py --check    fail if sw.js is out of date (the tests run this)
"""
import hashlib, json, os, sys
REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RELEASE = open(os.path.join(REPO, 'VERSION'), encoding='utf-8').read().strip()
EXTRA = ['hoop-ninja/intro.mp4']
PARTS = ['index.html', 'move.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'fonts', 'art', 'hoop-ninja', 'lanternfall', 'wickdelve', 'nrftw-guide']

def walk(p):
    full = os.path.join(REPO, p)
    if os.path.isfile(full): return [p]
    return [os.path.relpath(os.path.join(d, f), REPO).replace(os.sep, '/') for d, _, fs in os.walk(full) for f in fs if not f.startswith('.')]
def fp(p): return hashlib.sha256(open(os.path.join(REPO, p), 'rb').read()).hexdigest()[:12]

names = sorted(f for p in PARTS for f in walk(p))
files = {f: fp(f) for f in names if f not in EXTRA}
extras = {f: fp(f) for f in EXTRA}
t = open(os.path.join(REPO, 'tools', 'sw.heat.template.js'), encoding='utf-8').read()
h = hashlib.sha256((RELEASE + json.dumps([files, extras]) + t).encode()).hexdigest()[:10]
out = (t.replace('__RELEASE__', RELEASE).replace('__HASH__', h)
        .replace('= __FILES__', '= ' + json.dumps(files, indent=1)).replace('= __EXTRAS__', '= ' + json.dumps(extras)))
path = os.path.join(REPO, 'sw.js')
if '--check' in sys.argv:
    ok = os.path.exists(path) and open(path, encoding='utf-8').read() == out
    print(('PASS' if ok else 'FAIL') + ' sw.js matches the files'); sys.exit(0 if ok else 1)
open(path, 'w', encoding='utf-8').write(out)
print('sw.js', RELEASE, h, len(files), 'files')
