// Feats: old saves, damaged saves, earning in play, screens at five sizes.  mkdir -p /tmp/pw && node tests/wickdelve/feats.mjs   (screenshots go to /tmp/pw)
import {boot,page} from './lib.mjs';
const k=await boot();const out={};let bad=0;const ok=(n,c,x='')=>{console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+JSON.stringify(x)));if(!c)bad++};
const KEY='wickdelve_save_v1';
// 1 fresh player
{const {p,errs}=await page(k,1180,820,null);
 const m=await p.evaluate(()=>({btn:document.querySelector('[data-feats]')?.textContent,toast:!document.getElementById('feat').classList.contains('on')}));
 ok('fresh: menu has Feats 0 of 18',/Feats: 0 of 18/.test(m.btn),m);ok('fresh: no toast',m.toast);
 await p.click('[data-feats]');const f=await p.evaluate(()=>({t:document.getElementById('sheetTitle').textContent,n:document.querySelectorAll('ul.feats li').length,got:document.querySelectorAll('ul.feats li.got').length,focus:document.activeElement.textContent,line:document.querySelector('.card p').textContent}));
 ok('fresh: Feats screen lists 18, none earned, focus on Back',f.t==='Feats'&&f.n===18&&f.got===0&&f.focus==='Back'&&f.line.startsWith('0 of 18 earned'),f);
 await p.screenshot({path:'/tmp/pw/feats_fresh_1180.jpg',type:'jpeg',quality:70});
 await p.waitForTimeout(700);await p.keyboard.press('Enter');await p.waitForTimeout(700);const fo=await p.evaluate(()=>document.activeElement.dataset.feats);ok('fresh: focus back on the Feats button',fo==='1',fo);await p.keyboard.press('Enter');
 const b=await p.evaluate(()=>({t:document.getElementById('sheetTitle').textContent}));ok('fresh: Back returns to menu, focus on Feats button (pressing it reopens)',b.t==='Feats',b);
 ok('fresh: no errors',!errs.length,errs);await p.close()}
// 2 old save with no feats field
{const old={v:1,level:16,xp:5,best:12,gate:11,glints:310,rank:5,diff:'gentle',kills:150,mute:true,art:'ward',beaten:{mire:2,warden:1,mud:40}};
 const {p,errs}=await page(k,1180,820,JSON.stringify(old));await p.waitForTimeout(300);
 const r=await p.evaluate(K=>({s:JSON.parse(localStorage[K]),toast:document.getElementById('feat').textContent,hid:!document.getElementById('feat').classList.contains('on'),btn:document.querySelector('[data-feats]').textContent}),KEY);
 const want=['step','f10','boss1','k100','l10','rank5'];ok('old save: gets its 6 feats at once',JSON.stringify(Object.keys(r.s.feats).sort())===JSON.stringify(want.sort()),r.s.feats);
 ok('old save: one summary toast',!r.hid&&/6 Feats earned/.test(r.toast),r.toast);ok('old save: menu count',/6 of 18/.test(r.btn),r.btn);
 const kept=['level','xp','best','gate','glints','rank','diff','kills','mute','art'].every(q=>r.s[q]===old[q])&&r.s.beaten.mire===2&&r.s.beaten.warden===1&&r.s.beaten.mud===40;ok('old save: every old value kept',kept,r.s);
 await p.screenshot({path:'/tmp/pw/feats_toast_menu.jpg',type:'jpeg',quality:70});
 await p.waitForTimeout(3400);ok('old save: the pop-up goes away by itself',await p.evaluate(()=>!document.getElementById('feat').classList.contains('on')&&!document.getElementById('feat').textContent));
 await p.reload();await p.waitForFunction(()=>window.test);await p.waitForTimeout(300);const r2=await p.evaluate(()=>!document.getElementById('feat').classList.contains('on'));ok('old save: no toast again on next open',r2);
 await p.click('[data-feats]');await p.screenshot({path:'/tmp/pw/feats_some_1180.jpg',type:'jpeg',quality:70});
 ok('old save: no errors',!errs.length,errs);await p.close()}
// 3 damaged feats
for(const [n,f] of [['junk object',{step:true,junk:1,f50:'yes',hard:true}],['string','x'],['null',null],['array',[1,2]],['number',7]]){
 const {p,errs}=await page(k,800,600,JSON.stringify({v:1,level:3,xp:0,best:0,gate:1,glints:0,rank:0,diff:'normal',kills:0,beaten:{},feats:f}));
 const s=await p.evaluate(K=>{window.test.run.keep();return JSON.parse(localStorage[K])},KEY);
 const want=n==='junk object'?'hard,step':'';ok('damaged feats ('+n+') cleaned',Object.keys(s.feats).sort().join()===want&&s.level===3&&!errs.length,[s.feats,errs]);await p.close()}
// 4 earning in play
{const {p,errs}=await page(k,1180,820,null);
 const r=await p.evaluate(async K=>{const t=window.test,{P,mobs,run}=t,R=run.R,o={};const F=()=>Object.keys(run.save.feats).sort().join();
  const floor=(f,{hit=false,diff='normal'}={})=>{run.save.diff=diff;if(R.phase==='menu'||R.phase==='dead')run.begin(f);let n=0,did=false;while(R.phase!=='clear'&&n++<4000){P.safe=1;for(const m of mobs)if(m.alive&&m.state!=='rise'&&m.state!=='in'){if(hit&&!did){did=true;P.safe=0;t.world.hurt(30,P.x+1,P.z,3);P.safe=1}m.hit(99999,P.x,P.z,0)}t.step(1/50)}return R.phase};
  o.p1=floor(1);o.f1=F();o.best=run.save.best;
  run.menu();o.p3=floor(3,{hit:true});o.f3hit=F();
  await new Promise(r=>setTimeout(r,7500));run.menu();o.p3b=floor(3);o.f3=F();await new Promise(r=>setTimeout(r,50));o.toast=document.getElementById('feat').textContent;
  run.menu();o.p5=floor(5,{hit:true,diff:'hard'});o.f5=F();
  run.menu();run.save.diff='normal';o.p5b=floor(5);o.f5b=F();
  // blessings: walk the pick screen five times
  run.menu();run.begin(1);for(let i=0;i<5;i++){let n=0;while(R.phase!=='clear'&&n++<4000){P.safe=1;for(const m of mobs)if(m.alive&&m.state!=='rise')m.hit(99999,P.x,P.z,0);t.step(1/50)}run.choose();const b=[...document.querySelectorAll('.sheet button.pick')].find(q=>!/Deep Breath/.test(q.textContent));b.click();for(let j=0;j<5;j++)t.step(1/50)}
  o.bless=Object.values(R.bless).reduce((a,b)=>a+b,0);o.fb=F();
  // pause screen
  document.getElementById('pause').click();o.pause=[...document.querySelectorAll('.sheet button')].map(b=>b.textContent);[...document.querySelectorAll('.sheet button')].find(b=>/^Feats/.test(b.textContent)).click();o.pf=document.getElementById('sheetTitle').textContent;document.querySelector('.sheet button.main').click();o.pb=document.getElementById('sheetTitle').textContent;o.paused=R.paused;o.phase=R.phase;document.querySelector('.sheet button.main').click();o.resumed=!R.paused&&document.querySelector('.sheet').hidden;
  { const key=(k)=>{document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:k,code:'K'+k,bubbles:true,cancelable:true}));dispatchEvent(new KeyboardEvent('keyup',{key:k,code:'K'+k}))};const title=()=>document.getElementById('sheetTitle').textContent;const feat=()=>[...document.querySelectorAll('.sheet button')].find(b=>/^Feats/.test(b.textContent)).click();
   document.getElementById('pause').click();feat();const ul=document.querySelector('ul.feats');ul.style.maxHeight='120px';key('PageDown');o.kscroll=ul.scrollTop;key('Escape');o.escPause=title()+'/'+R.paused;await new Promise(r=>setTimeout(r,600));feat();key('p');o.pPause=title()+'/'+R.paused;await new Promise(r=>setTimeout(r,600));
   [...document.querySelectorAll('.sheet button')].find(b=>/^Give up/.test(b.textContent)).click();document.querySelector('[data-feats]').click();key('Escape');o.escMenu=title()+'/'+R.paused+'/'+!document.querySelector('.sheet').hidden;key('Escape');o.escMenu2=R.paused+'/'+!document.querySelector('.sheet').hidden; }
  o.saved=Object.keys(JSON.parse(localStorage[K])).sort().join();return o},KEY);
 ok('floor 1 clear gives First Steps only',r.p1==='clear'&&r.f1==='step',r);
 ok('floor 3 while hurt does not give Untouched',r.p3==='clear'&&!/clean/.test(r.f3hit),r.f3hit);
 ok('floor 3 unhurt gives Untouched, with a toast',/clean/.test(r.f3)&&!/flawless/.test(r.f3)&&/Feat earned: Untouched/.test(r.toast),[r.f3,r.toast]);
 ok('guardian on Hard, hurt: Hard Road + Guardian Breaker, not Flawless',/hard/.test(r.f5)&&/boss1/.test(r.f5)&&!/flawless/.test(r.f5),r.f5);
 ok('guardian unhurt gives Flawless',/flawless/.test(r.f5b),r.f5b);
 ok('five blessings gives Well Blessed',r.bless>=5&&/bless5/.test(r.fb),[r.bless,r.fb]);
 ok('Pause has Feats, Back returns to Paused, then play resumes',r.pause.some(b=>/^Feats/.test(b))&&r.pf==='Feats'&&r.pb==='Paused'&&r.paused&&r.phase!=='menu'&&r.resumed,r);
 ok('keys: Page Down scrolls the list; Escape and P go Back to Paused; Escape on the menu never starts play',r.kscroll>0&&r.escPause==='Paused/true'&&r.pPause==='Paused/true'&&r.escMenu==='Wickdelve/true/true'&&r.escMenu2==='true/true',r);
 ok('save fields are the old ones plus feats',r.saved==='art,beaten,best,cls,diff,feats,gate,glints,hero,kills,level,mute,outfit,own,rank,tree,v,xp',r.saved);
 ok('play: no errors',!errs.length,errs);await p.close()}
// 5 sizes
for(const [w,h] of [[1180,820],[844,390],[390,844],[1024,768],[667,375]]){const all={v:1,level:40,xp:0,best:50,gate:51,glints:10,rank:6,diff:'normal',kills:2000,beaten:Object.fromEntries('mud moth frog puff shell tick chant soot dig twin mire warden bell eel dim bellows wright astro pilgrim tide'.split(' ').map(q=>[q,3]))};
 const {p,errs}=await page(k,w,h,JSON.stringify(all));
 const m=await p.evaluate(()=>{const sh=document.querySelector('.sheet');return {out:[...sh.querySelectorAll('button,a')].filter(q=>{const r=q.getBoundingClientRect();return r.right>innerWidth+1||r.left<-1}).length,scroll:[sh.scrollHeight,sh.clientHeight],small:[...sh.querySelectorAll('button')].filter(q=>q.getBoundingClientRect().height<44).length}});
 await p.waitForTimeout(200);await p.screenshot({path:`/tmp/pw/feats_menu_${w}.jpg`,type:'jpeg',quality:70});
 await p.evaluate(()=>{const sh=document.querySelector('.sheet');sh.scrollTop=9999});await p.click('[data-feats]');
 const f=await p.evaluate(()=>{const sh=document.querySelector('.sheet'),ul=sh.querySelector('ul.feats'),bk=sh.querySelector('button.main').getBoundingClientRect(),h2=sh.querySelector('h2').getBoundingClientRect();sh.scrollTop=0;const top=sh.querySelector('h2').getBoundingClientRect().top;return {got:sh.querySelectorAll('li.got').length,ul:[ul.scrollHeight,ul.clientHeight],sheet:[sh.scrollHeight,sh.clientHeight],back:[Math.round(bk.top),Math.round(bk.bottom)],h2top:Math.round(top),wide:[...ul.children].some(li=>li.getBoundingClientRect().right>innerWidth)}});
 ok(`${w}x${h}: menu fits sideways, buttons 44+ tall`,m.out===0&&m.small===0,m);
 ok(`${w}x${h}: Feats screen: 14 earned from save, title reachable, nothing off the side`,f.got===14&&f.h2top>=0&&!f.wide,f);console.log('   ',JSON.stringify(m),JSON.stringify(f));
 await p.screenshot({path:`/tmp/pw/feats_list_${w}.jpg`,type:'jpeg',quality:70});ok(`${w}x${h}: no errors`,!errs.length,errs);await p.close()}
await k.close();console.log(bad?bad+' FAILED':'ALL PASS');process.exit(bad?1:0);
