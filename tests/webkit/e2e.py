"""Heat Games in WebKitGTK, the same browser engine family as iPad Safari.   python3 e2e.py PORT part1|part2|part3
Needs: apt webkit2gtk-driver xvfb, pip selenium.  OLD=folder with the old live Hoop Ninja (git worktree of tag hoop-ninja-v5-live).  APP=the leveling app's folder."""
import json, os, subprocess, sys, tempfile, time, urllib.request
from selenium import webdriver
from selenium.webdriver.webkitgtk.options import Options
from selenium.webdriver.webkitgtk.service import Service
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.dirname(os.path.dirname(HERE)); PORT, PART = sys.argv[1], sys.argv[2]
OLD, APP = os.environ['OLD'], os.environ['APP']; O = 'http://127.0.0.1:%s' % PORT
for k in list(os.environ):
    if k.lower() in ('http_proxy', 'https_proxy', 'all_proxy'): os.environ.pop(k)
os.environ.update(WEBKIT_DISABLE_COMPOSITING_MODE='1', no_proxy='*')
srv = subprocess.Popen([sys.executable, HERE + '/serve.py', PORT, '/hoop-ninja/=' + OLD, '/poe2-leveling-companion/=' + APP])
disp = ':' + PORT[-3:].lstrip('0'); xv = subprocess.Popen(['Xvfb', disp, '-screen', '0', '1300x1000x24'], stderr=subprocess.DEVNULL); os.environ['DISPLAY'] = disp; time.sleep(1.5)
def tell(t): urllib.request.build_opener(urllib.request.ProxyHandler({})).open(urllib.request.Request(O + '/__map', data=t.encode(), method='POST'))
def browser():
    o = Options(); o.binary_location = '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser'; o.add_argument('--automation'); o.add_argument('--enable-page-cache=true')   # like Safari, so Back brings old pages back
    d = webdriver.WebKitGTK(options=o, service=Service('/usr/bin/WebKitWebDriver')); d.set_window_size(1180, 858); d.set_script_timeout(60); return d
bad = 0
def ok(c, t):
    global bad; print(('PASS ' if c else 'FAIL ') + t); bad += not c
def until(d, js, secs=15):
    for _ in range(int(secs * 4)):
        try:
            v = d.execute_script('return ' + js)
            if v: return v
        except Exception: pass
        time.sleep(.25)
    return None
SAVED = "/All games are saved|Updated/.test(document.getElementById('off').textContent)"
HOUSE = "JSON.parse(localStorage['hoopninja-household'])"
KIDS = """const h=JSON.parse(localStorage['hoopninja-household']);h.profiles.pmunf5s2q9auh.dojo.coins=777;h.profiles.pmunf5s2q9auh.t=Date.now();
h.profiles.ptest1={id:'ptest1',name:'TESTKID',color:'#2FA866',t:Date.now(),best:900,control:'auto',runLog:[],dojo:Object.assign(JSON.parse(JSON.stringify(h.profiles.pmunf5s2q9auh.dojo)),{coins:321,chapter:3})};h.order.push('ptest1');localStorage['hoopninja-household']=JSON.stringify(h)"""
TAP = "const c=document.getElementById('game');for(const t of['pointerdown','pointerup'])c.dispatchEvent(new PointerEvent(t,{clientX:arguments[0],clientY:arguments[1],bubbles:true,cancelable:true,pointerId:1}))"
def play(d, what):   # Hoop Ninja really starts a run and Lanternfall really goes down
    d.get(ADDR + 'hoop-ninja/'); ok(until(d, 'window.HN_backupHousehold && document.title') == 'Hoop Ninja', what + 'Hoop Ninja opens'); time.sleep(2.5)
    d.execute_script("window.__e=[];addEventListener('error',e=>__e.push(e.message))"); W, H = d.execute_script('return [innerWidth,innerHeight]'); d.execute_script(TAP, W / 2, H * .49); time.sleep(1.2); d.execute_script(TAP, W * .25, H * .43); time.sleep(3.5)   # PLAY, then the first ninja
    ok(d.execute_script('return __e.length') == 0, what + 'a run starts with no errors'); ok(d.execute_async_script("const cb=arguments[0];import(new URL('three.module.min.js',location).href).then(m=>cb(!!m.WebGLRenderer),e=>cb(String(e)))") is True, what + 'the 3D chapters\' engine loads'); d.save_screenshot('/tmp/e2e-%s-hn.png' % PART)
    d.get(ADDR + 'lanternfall/'); ok(until(d, 'window.Lanternfall && !!document.querySelector(".lf-camp")'), what + 'Lanternfall opens')
    d.execute_script("window.__e=[];addEventListener('error',e=>__e.push(e.message)); if(!Lanternfall._t.save.hero) document.querySelector('[data-k=begin]').click(); document.querySelector('[data-k=descend]').click()"); time.sleep(2)
    ok(d.execute_script('return Lanternfall.inRun() && __e.length===0'), what + 'a floor starts with no errors'); d.save_screenshot('/tmp/e2e-%s-lf.png' % PART)
    d.execute_script('Lanternfall._t.leave()')
try:
    if PART == 'part1':   # the rename: the old icon, then a new icon with a backup file
        ADDR = O + '/hoop-ninja/'; old = browser(); old.get(ADDR); until(old, "window.HN_OFFLINE==='ready'"); old.execute_script(KIDS); old.get(ADDR); until(old, "window.HN_OFFLINE==='ready'")
        backup = old.execute_script("return HN_makeBackup(HN_backupHousehold(),'root')")
        tell('/heat-games/=' + REPO); tell('/hoop-ninja/=')   # renamed: the old address answers 404
        for i in (1, 2):
            old.get(ADDR); ok(until(old, "window.HN_OFFLINE==='ready' && %s.profiles.ptest1.dojo.coins" % HOUSE) == 321, 'after the rename the old icon still opens with its ninjas (%d)' % i); time.sleep(2)
        ok(json.loads(old.execute_script("return HN_makeBackup(HN_backupHousehold(),'root')"))['household']['profiles']['ptest1']['dojo']['coins'] == 321, 'and can still save a backup file'); old.quit()
        ADDR = O + '/heat-games/'; d = browser(); d.get(ADDR); ok(until(d, SAVED), 'new icon: Heat Games opens and saves every game')
        d.get(ADDR + 'hoop-ninja/#check'); until(d, "document.getElementById('hnCheck')"); f = tempfile.NamedTemporaryFile('w', suffix='.json', delete=False); f.write(backup); f.close()
        ok(until(d, "/Ready to play with no internet/.test(document.getElementById('hnCheck').textContent)"), 'new icon: the offline check says ready')
        from selenium.webdriver.common.by import By
        inp = d.find_element(By.CSS_SELECTOR, '#hnCheck input[type=file]'); d.execute_script("arguments[0].style.display='block'", inp); inp.send_keys(f.name)
        ok(until(d, "/Loaded the backup/.test(document.getElementById('hnCheck').textContent)"), 'new icon: the backup file loads'); d.execute_script("[...document.querySelectorAll('#hnCheck button')].find(b=>b.textContent==='Close').click()"); time.sleep(2)
        ok(until(d, HOUSE + '.profiles.ptest1.dojo.coins') == 321 and d.execute_script('return %s.profiles.pmunf5s2q9auh.dojo.coins' % HOUSE) == 777, 'new icon: both ninjas are there with their basketballs')
        d.get(ADDR); ok('TESTKID' in (until(d, "document.querySelector('.me') && document.querySelector('.me').textContent") or ''), 'the main page shows the ninjas')
        tell('off'); d.get(ADDR); ok(until(d, SAVED), 'no internet: the main page opens'); play(d, 'no internet: ')
        d.get(ADDR + 'hoop-ninja/'); time.sleep(3); W = d.execute_script('return innerWidth'); pass
        for x in (92, 105, 118, 130, 143): 
            if 'hoop-ninja' in d.current_url: d.execute_script(TAP, W - x, 48); time.sleep(.8)
        ok(d.current_url == ADDR + 'index.html', 'the house button goes back to Heat Games (' + d.current_url + ')')
        tell('on'); BUMP = "const h=%s;h.profiles.ptest1.dojo.coins=arguments[0];h.profiles.ptest1.t=Date.now();localStorage['hoopninja-household']=JSON.stringify(h)" % HOUSE   # an old page never writes over newer ninjas
        d.get(ADDR + 'hoop-ninja/'); time.sleep(3); d.get(ADDR); time.sleep(1); d.get(ADDR + 'hoop-ninja/'); time.sleep(3); d.execute_script(BUMP, 9999); d.back(); time.sleep(2); d.back(); time.sleep(4)
        if 'hoop-ninja' in d.current_url: d.execute_script("window.dispatchEvent(new KeyboardEvent('keydown',{key:'h'}))"); time.sleep(2)
        ok(d.execute_script('return %s.profiles.ptest1.dojo.coins' % HOUSE) == 9999, 'Back to an older Hoop Ninja page keeps the newer basketballs')
        d.get(ADDR + 'lanternfall/'); time.sleep(1.5); d.get(ADDR); time.sleep(1); d.get(ADDR + 'lanternfall/'); time.sleep(1.5); d.execute_script("Lanternfall._t.save.level=30;Lanternfall._t.writeSave()"); d.back(); time.sleep(1.5); d.back(); time.sleep(2.5); d.get(ADDR); time.sleep(1)
        ok(d.execute_script("return JSON.parse(localStorage.lanternfall_save_v1).level") == 30, 'Back to an older Lanternfall page keeps the newer hero')
        d.get(ADDR + 'hoop-ninja/'); time.sleep(3); a = d.current_window_handle; d.switch_to.new_window('tab'); d.get(ADDR + 'hoop-ninja/'); time.sleep(3); d.execute_script(BUMP, 20000); d.switch_to.window(a); time.sleep(1); d.execute_script("HN_backupHousehold()"); time.sleep(1)
        ok(d.execute_script('return %s.profiles.ptest1.dojo.coins' % HOUSE) == 20000, 'two windows: the newer basketballs are kept'); d.quit()
    if PART == 'part2':   # the same files at the OLD address: the old icon turns into Heat Games by itself
        ADDR = O + '/hoop-ninja/'; d = browser(); d.get(ADDR); until(d, "window.HN_OFFLINE==='ready'"); d.execute_script(KIDS); d.get(ADDR); until(d, "window.HN_OFFLINE==='ready'"); time.sleep(1)
        tell('/hoop-ninja/=' + REPO); d.get(ADDR); ok(until(d, "document.title") == 'Hoop Ninja', 'same address: the first open is still the saved Hoop Ninja'); time.sleep(6)
        d.get(ADDR); ok(until(d, "document.title==='Heat Games' && " + SAVED), 'same address: the next open is Heat Games, everything saved')
        ok(d.execute_script('return %s.profiles.ptest1.dojo.coins' % HOUSE) == 321, 'same address: the ninjas are still there with no backup')
        ok(d.execute_async_script("const cb=arguments[0];caches.keys().then(cb)") and len(d.execute_async_script("const cb=arguments[0];caches.keys().then(cb)")) == 1, 'same address: only the new saved copy is kept')
        tell('off'); play(d, 'same address, no internet: '); d.quit()
    if PART == 'part3':   # Lanternfall from the leveling app, in the same browser; and the leveling app is untouched
        app = O + '/poe2-leveling-companion/'; ADDR = O + '/heat-games/'; tell('/heat-games/=' + REPO); d = browser(); d.get(app); time.sleep(3)
        d.execute_script("showTab('game')"); ok(until(d, 'window.Lanternfall && !!document.querySelector(".lf-camp")'), 'the leveling app\'s game tab opens')
        d.execute_script("var t=Lanternfall._t;t.startHero('Ember','rod');t.save.level=17;t.save.best=22;t.save.glints=99;t.writeSave();localStorage.poe2_probe='keep'"); code = d.execute_script('return Lanternfall._t.makeCode()')
        before = d.execute_script("return JSON.stringify(Object.keys(localStorage).filter(k=>!/^lanternfall_/.test(k)).sort().map(k=>[k,localStorage[k]]))")
        d.get(ADDR); ok('Ember, level 17, deepest floor 22' == until(d, "[...document.querySelectorAll('.me')].map(e=>e.textContent).find(t=>/Ember/.test(t))"), 'same browser: the main page already shows the hero')
        ok(until(d, SAVED), 'Heat Games saves itself beside the leveling app'); d.get(ADDR + 'lanternfall/'); ok(until(d, 'window.Lanternfall && Lanternfall._t.save.level') == 17, 'same browser: the hero is in the new Lanternfall')
        d.execute_script('Lanternfall._t.save.glints=150;Lanternfall._t.writeSave()'); after = d.execute_script("return JSON.stringify(Object.keys(localStorage).filter(k=>!/^(lanternfall_|hoopninja)/.test(k)).sort().map(k=>[k,localStorage[k]]))")
        ok(before == after, 'the leveling app\'s own saves are unchanged'); d.get(app); time.sleep(3); d.execute_script("showTab('game')"); ok(until(d, 'window.Lanternfall && Lanternfall._t.save && Lanternfall._t.save.glints') == 150, 'and its game tab still opens the same hero')
        ks = d.execute_async_script("const cb=arguments[0];caches.keys().then(cb)"); ok(any(k.startswith('poe2-companion-') for k in ks) and any(k.startswith('heat-games') for k in ks), 'both saved copies live side by side'); d.quit()
        d = browser(); d.get(ADDR + 'lanternfall/#move'); until(d, "document.getElementById('lfCodeIn')")   # another device
        d.execute_script("document.getElementById('lfCodeIn').value=arguments[0];document.querySelector('[data-k=checkcode]').click();document.querySelector('[data-k=loadcode]').click()", code)
        ok(until(d, 'Lanternfall._t.save.hero && Lanternfall._t.save.level') == 17, 'another device: the save code brings the hero'); d.get(ADDR + 'lanternfall/'); ok(until(d, 'window.Lanternfall && Lanternfall._t.save.hero && Lanternfall._t.save.hero.name') == 'Ember', 'and it stays after reopening'); d.quit()
finally: srv.kill(); xv.kill()
print(PART + (': %d FAILED' % bad if bad else ': all passed')); sys.exit(1 if bad else 0)
