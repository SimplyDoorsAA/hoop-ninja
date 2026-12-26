// Opens Wickdelve in headless Chrome for the tests here. Needs playwright-core (npm i playwright-core) and /usr/bin/google-chrome.
import {chromium} from 'playwright-core'; import http from 'http'; import fs from 'fs';
const HERE=new URL('../../wickdelve',import.meta.url).pathname;
export async function boot(root=HERE){const s=http.createServer((q,r)=>{const p=q.url.split('?')[0];try{const b=fs.readFileSync(root+(p==='/'?'/index.html':p));r.writeHead(200,{'content-type':p.endsWith('.js')?'text/javascript':'text/html'});r.end(b)}catch{r.writeHead(404);r.end()}}).listen(0);await new Promise(r=>s.on('listening',r));
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
return {b,url:`http://localhost:${s.address().port}/`,close:async()=>{await b.close();s.close()}}}
export async function page(k,w,h,save,errs=[]){const c=await k.b.newContext({viewport:{width:w,height:h},hasTouch:true,deviceScaleFactor:1});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&!/sw\.js|404|ServiceWorker/.test(m.text())&&errs.push('C '+m.text()));
if(save!==undefined)await c.addInitScript(s=>{if(!sessionStorage.seeded){sessionStorage.seeded=1;if(s===null)localStorage.removeItem('wickdelve_save_v1');else localStorage.setItem('wickdelve_save_v1',s)}},save);
await p.goto(k.url+'?still=1',{timeout:120000,waitUntil:'load'});await p.waitForFunction(()=>window.test&&window.test.run&&window.test.warm,null,{timeout:240000});return {p,c,errs}}
