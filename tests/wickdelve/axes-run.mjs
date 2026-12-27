// Running with the paired axes: both hang low, one at each side, for both heroes, whether or not a foe is near.
import {boot,page} from './lib.mjs';
const k=await boot(),errs=[];let bad=0;
for(const hero of [0,1]){const {p,c}=await page(k,300,300,JSON.stringify({v:1,level:12,best:23,gate:21,hero,made:true,cls:'blade'}),errs);
 const r=await p.evaluate(async h=>{const t=test,P=t.P,{Vector3}=await import('./three.module.min.js'),v=new Vector3(),out={};t.run.begin(3);t.heroes.use(h,0xffffff);P.weapon='';t.setWeapon('axes',false,false,'bolt',true);t.world.maps.blocked=()=>false;t.world.maps.move=()=>{};
  const foe=t.mobs.find(m=>m.on)||t.mobs[0],gone=foe.gone;for(const near of [false,true]){foe.gone=near?()=>{}:gone;let hi=0,side=9,ahead=0,v0=0;const x=P.x,z=P.z;
   for(let f=0;f<460;f++){for(const o of t.mobs)if(o.on&&o!==foe)o.gone();if(near){foe.on=true;foe.hp=foe.life||foe.hp;foe.state='walk';foe.x=P.x+9;foe.z=P.z+3}else foe.on=false;
    t.turn(0);P.safe=1e9;P.hp=100;t.stick.x=1;t.stick.y=0;t.step(1/60);P.safe=1e9;t.pose(1/60);if(f<400)continue;v0=Math.hypot(P.vx,P.vz);
    [t.K.axR,t.K.axL].forEach((o,i)=>{o.tip.getWorldPosition(v);const dx=v.x-P.x,dz=v.z-P.z,s=Math.sin(P.face),q=Math.cos(P.face);hi=Math.max(hi,v.y);side=Math.min(side,(i?1:-1)*(dx*q-dz*s));ahead=Math.max(ahead,dx*s+dz*q)})}
   out[near?'near':'alone']={hi,side,ahead,v0};P.x=x;P.z=z}return out},hero);
 for(const n in r){const o=r[n],ok=o.v0>3.5&&o.hi<0.7&&o.side>0.3&&o.ahead<0.45;if(!ok)bad=1;console.log(ok?'PASS':'FAIL',hero?'Sorrel':'Wren',n,`highest ${o.hi.toFixed(2)}, nearest the middle ${o.side.toFixed(2)}, furthest ahead ${o.ahead.toFixed(2)}, speed ${o.v0.toFixed(1)}`)}await c.close()}
if(errs.length){bad=1;console.log('FAIL errors',errs.slice(0,4))}await k.close();process.exit(bad);
