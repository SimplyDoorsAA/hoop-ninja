// The stronghold maps, by numbers alone: every row whole, no floor meets a floor of another height without stairs, everything can be walked to from the fire with every gate still shut, and each gate joins two floors of one height.
import {holdOf,COLS,ROWS} from '../../wickdelve/holdplans.js';
import {plan} from '../../wickdelve/land.js'; let bad=0;const ok=(c,m)=>{if(!c){bad++;console.log('FAIL '+m)}};
for(let b=0;b<12;b++){const h=holdOf(b),id=(i,j)=>i+j*COLS,on=(i,j,open)=>{const c=h.at(i,j);return h.walk(c)&&c!=='o'&&!(!open&&/[DEF]/.test(c))};
ok(h.rows.length===ROWS&&h.rows.every(r=>r.length===COLS&&/^[0-9\/#T.aDEFvoLBCRPGKA]+$/.test(r)),`land ${b}: whole map`);
for(let j=0;j<ROWS;j++)for(let i=0;i<COLS;i++)for(const[a,q]of[[1,0],[0,1],[1,1],[-1,1]]){const u=h.lev[id(i,j)],v=i+a<COLS&&i+a>=0&&j+q<ROWS?h.lev[id(i+a,j+q)]:-1;ok(h.high||!(u>=0&&v>=0&&u!==v),`land ${b}: a step without stairs at ${i},${j}`)}
/* where floors may end in an open edge (high) one goes down it, never up */ const lv=(i,j)=>h.at(i,j)==='/'?null:h.lev[id(i,j)],step=(i,j,x,y)=>!h.high||lv(i,j)===null||lv(x,y)===null||lv(x,y)<=lv(i,j);const s=new Set([id(h.fire.i,h.fire.j)]),f=[[h.fire.i,h.fire.j]];while(f.length){const[i,j]=f.pop();for(const[a,q]of[[1,0],[-1,0],[0,1],[0,-1]]){const x=i+a,y=j+q;if(x<0||y<0||x>=COLS||y>=ROWS||!on(x,y)||s.has(id(x,y))||!step(i,j,x,y))continue;s.add(id(x,y));f.push([x,y])}}
for(let j=0;j<ROWS;j++)for(let i=0;i<COLS;i++)if(on(i,j))ok(s.has(id(i,j)),`land ${b}: ${i},${j} cannot be reached`);
if(h.high){const back=new Set([id(h.fire.i,h.fire.j)]),g=[[h.fire.i,h.fire.j]];while(g.length){const[i,j]=g.pop();for(const[a,q]of[[1,0],[-1,0],[0,1],[0,-1]]){const x=i+a,y=j+q;if(x<0||y<0||x>=COLS||y>=ROWS||!on(x,y)||back.has(id(x,y))||!step(x,y,i,j))continue;back.add(id(x,y));g.push([x,y])}}
let open=0;for(let j=0;j<ROWS;j++)for(let i=0;i<COLS;i++)if(on(i,j)){ok(back.has(id(i,j)),`land ${b}: no way back to the fire from ${i},${j}`);for(const[a,q]of[[1,0],[0,1],[-1,0],[0,-1]])if(on(i+a,j+q)&&!step(i,j,i+a,j+q))open++;}ok(open>=10,`land ${b}: open ledges ${open}`);}
/* a flight of stairs is a whole rectangle, or its steps do not meet and the ground shows through */
for(let j=0;j<ROWS-1;j++)for(let i=0;i<COLS-1;i++){const n=[[0,0],[1,0],[0,1],[1,1]].filter(([a,q])=>h.at(i+a,j+q)==='/').length;ok(n!==3,`land ${b}: crooked stairs at ${i},${j}`)}
for(let j=1;j<ROWS-1;j++)for(let i=1;i<COLS-1;i++)if(h.at(i,j)==='/'){const f=(a,q)=>/[^#T.v\/]/.test(h.at(i+a,j+q));ok(!((f(1,0)||f(-1,0))&&(f(0,1)||f(0,-1))),`land ${b}: a floor beside the stairs at ${i},${j}`)}
ok(h.gates.length>=1&&h.gates.length<=3&&(h.high||h.drops.length>=1)&&h.fire&&h.spots.filter(q=>q.c==='G').length===1,`land ${b}: gates, drops, a fire and one keeper`);const n=h.spots.filter(q=>/[CRK]/.test(q.c)).length;ok(n>=2&&n<=6,`land ${b}: chests`);
ok(h.lev[id(22,0)]===h.ring||h.lev[id(23,0)]===h.ring,`land ${b}: the way out is as high as the ring`);
for(const g of h.gates)for(const [i,j] of g.tiles)for(const e of [-2,-1,1,2])ok(h.walk(h.at(i+g.dir[0]*e,j+g.dir[1]*e))&&!/[oLBC]/.test(h.at(i+g.dir[0]*e,j+g.dir[1]*e)),`land ${b}: nothing stands before ${g.name}`);
for(const d of h.drops)ok(d.hi>d.lo,`land ${b}: a drop goes down`);
const p=plan(b);ok(p.fires.length===6&&p.fires[5]===p.foot&&p.places[p.keep].type==='hold'&&p.places.length===28,`land ${b}: places`);ok(p.trails.every(t=>t[1]!==p.ring),`land ${b}: no road into the ring past the stronghold`)}
console.log(bad?'BAD':'ALL PASS');process.exit(bad?1:0);
