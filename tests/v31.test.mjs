import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import * as B from '../dist/backup.js';
import * as A from '../dist/field-guide.js';
import {chart} from '../dist/field-map.js';
import {ActorMesh,MAT} from '../dist/mesh.js';
import {sammy,rebound,footfall} from '../dist/animal.js';
import {camera} from '../dist/follow.js';

const silent=()=>{};
const gradient=()=>({addColorStop:silent});
const ink=new Proxy({canvas:{width:1440,height:876},createRadialGradient:gradient,
 createLinearGradient:gradient},{get:(o,k)=>o[k]??silent});
const groups=[0,1,2,3];

test('The four indexes cover exactly the playable objects and share the same 59 numbered pins',()=>{
 const s=T.create();
 const pages=groups.map(g=>A.openChart(s,g));
 assert.deepEqual(pages.map(p=>p.all.length),[10,34,8,7]);
 const objects=pages.flatMap(p=>p.rows.map(r=>r.item));
 assert.equal(new Set(objects).size,59);
 assert.deepEqual(new Set(objects),new Set([...T.curios,...T.finds,...T.parts,...T.denTools]));
 for(const p of pages){
   assert.doesNotMatch(A.tabs(s,p)+A.indexCard(p),/NaN|undefined|Winterwald|Pilzwald/);
   assert.ok(p.all.every(r=>r.advice&&r.name&&r.place&&r.position.endsWith(' m')));
   for(const at of [s,T.aroundHome(s),...p.rows.map(r=>({...s,z:r.item.z,x:r.item.x,side:T.targetLane(r.item)}))]){
     const pins=chart(ink,at,p);
     assert.equal(pins.length,p.rows.length);
     for(const [i,pin] of pins.entries()){
       assert.equal(pin.row.number,i+1);
       assert.ok(pin.at.every(Number.isFinite));
       assert.ok(pin.x>=38&&pin.x<=682&&pin.y>=38&&pin.y<=354);
       for(const other of pins.slice(i+1))assert.ok(Math.hypot(pin.x-other.x,pin.y-other.y)>=44)
     }
   }
 }
 assert.equal(A.progress(s),'0 von 59 gefunden');
 assert.deepEqual(chart(ink,s,A.openChart(s,4)),[])
});

test('A selected pin survives save, backup and reopening, including both approaches to gold',()=>{
 const s=T.create();
 for(const group of groups)for(const {item,number} of A.entries(s,group)){
   assert.equal(T.markFind(s,item),item);
   const saved=T.snapshot(s),b=B.decode(B.encode(saved,s.album,false,false));
   for(const run of [T.create(saved),T.create(b.checkpoint)]){
     assert.equal(T.mapTarget(run),item);
     const p=A.openChart(run);
     assert.equal(p.group,group);assert.equal(p.selected.number,number);
     assert.ok(p.selected.active);
     assert.match(A.indexCard(p),/Spur beenden/);
     assert.equal(T.guide(run).item,item);
     assert.ok(Number.isFinite(T.guide(run).meters));
     if(item.kind==='gold'){
       const other=T.partner(item);
       Object.assign(run,{side:item.side,z:other.z,x:other.x});
       assert.equal(T.targetPoint(run,item),other);
       assert.ok(T.guide(run).meters<.001);
       assert.match(T.guide(run).text,/12 m/)
     }
     assert.equal(T.markFind(run,item),null)
   }
 }
 assert.equal(T.archive({marker:'<img>'}).marker,undefined);
 assert.equal(T.mapTarget({...s,album:T.archive({marker:'nut990'})}),null);
 assert.equal(T.mapTarget({...s,album:T.archive({marker:'axe',tracked:3})}),T.curios[3]);
 T.traceItem(s,0);assert.equal(s.album.marker,undefined)
});

test('Picking up a nut, treasure, tool or part ends only its own trail and retains the other pin numbers',()=>{
 for(const item of [T.curios[0],T.finds[0],T.parts[0],...T.denTools]){
   const s=Object.assign(T.create(),{openingPose:0,z:item.z,x:item.x});
   if(item.den!=null)Object.assign(s,{mode:'den',den:T.dens[item.den],denDir:1});
   T.markFind(s,item);
   const {group,selected}=A.openChart(s);
   T.action(s,'act',silent);
   for(let j=0;j<320;j++)T.step(s,1/120,{x:0,z:0},silent);
   assert.ok(T.hasFind(s,item),item.kind);
   assert.equal(T.mapTarget(s),null);
   assert.equal(s.album.marker,undefined);
   const page=A.openChart(s,group,selected.number,true);
   assert.ok(!page.rows.some(r=>r.item===item));
   assert.ok(page.rows.every(r=>page.all[r.number-1]===r));
   assert.equal(chart(ink,s,page).length,page.all.length-1);
   const full=A.openChart(s,group,selected.number);
   assert.ok(full.selected.done);assert.doesNotMatch(A.indexCard(full),/data-follow=/);
   if(item.kind==='part')assert.equal(full.selected.status,'Auf dem Rücken')
 }
 const full=Object.assign(T.create(),{found:T.finds.map(o=>o.id),axe:true,hammer:true,
   album:T.archive({delivered:T.ALL_PARTS,items:1023,built:true})});
 assert.equal(A.progress(full),'59 von 59 gefunden');
 for(const g of groups){
   const p=A.openChart(T.aroundHome(full),g,1,true);
   assert.equal(p.rows.length,0);assert.match(A.indexCard(p),/Alle Fundorte/)
 }
});

test('The trail stops at a crossing, respects reduced motion and treats tools as tunnel finds',()=>{
 const s=T.create();
 T.markFind(s,T.parts[1]);
 assert.equal(T.guide(s).kind,'fork');
 Object.assign(s,{z:T.LINKS[0]+1,side:1,gentle:true});
 const route=T.guide(s);
 assert.equal(route.kind,'link');assert.ok(T.LINKS.includes(route.z));
 const lights=()=>{const out=[];T.trailLights(s,(...p)=>out.push(p));return out};
 const first=lights();s.time+=.44;
 assert.equal(first.length,7);assert.deepEqual(first,lights());
 assert.ok(first.flat().every(Number.isFinite));
 for(const [z] of first)assert.ok((s.z-z)*(route.z-z)<=0);
 s.gentle=false;assert.notDeepEqual(first,lights());
 s.charging=true;assert.deepEqual(lights(),[]);
 for(const item of T.denTools){
   T.markFind(s,item);assert.equal(T.targetLane(item),0);assert.equal(T.guide(s).kind,'find')
 }
});

test('Swept fur follows the rig in both presets. Wrist roll stops on contact and recoil decays',()=>{
 for(const detail of [true,false]){
   const s=Object.assign(T.visitor(T.create()),{time:1.65,portrait:true,turntable:.299,zoom:1});
   const m=new ActorMesh();
   sammy(m,s,camera(s,.46).body,detail);
   const wisps=part=>{
     let n=0;
     for(let i=0;i<part.n*12;i+=12)
       if(part.v[i+11]===MAT.hair&&part.v[i+9]>1.5&&part.v[i+10]===1)n++;
     return n
   };
   const parts=m.parts.slice(0,m.used);
   assert.ok(parts.slice(0,22).reduce((n,p)=>n+wisps(p),0)>300);
   assert.ok(parts.slice(22).reduce((n,p)=>n+wisps(p),0)>300)
 }
 for(const slow of [0,.5,1])for(const side of [-1,1])for(const front of [true,false]){
   const cycle=Array.from({length:120},(_,i)=>footfall(i/120,front,side,slow,0));
   assert.ok(cycle.every(p=>!p.plant||p.roll===0));
   assert.ok(cycle.some(p=>p.roll<-.25)&&cycle.some(p=>p.roll>.25))
 }
 assert.equal(rebound(-.02),0);assert.equal(rebound(0),0);assert.equal(rebound(.47),0);
 assert.ok(rebound(.13)>.9&&rebound(.34)<0&&-rebound(.34)<.5)
});
