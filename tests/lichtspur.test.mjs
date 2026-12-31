import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {project,camera,pose} from '../dist/follow.js';
import {airPoint,limb} from '../dist/forest.js';
import {hit,targets} from '../dist/targets.js';
import {footfall} from '../dist/animal.js';
import {seatOf} from '../dist/cabinet.js';
import {moving} from '../dist/moving.js';
import {Mesh,distance,dot,unit,sub,add,U} from '../dist/mesh.js';

const at=(z=0,x=0,data={})=>T.create({v:1,realm:'wild',x,z,found:[],...data});
function step(s,n,i={x:0,z:0}){
 for(let f=0;f<n;f++)T.step(s,1/120,i,()=>{})
}
const sizes=[[320,740],[390,844],[768,1024]];
const flat=d=>unit([d[0],0,d[2]]);
test('A held height previews the actual world-space flight and hands the lens back before take-off',()=>{
 for(const t of T.trees)for(let k=0;k<3;k++)for(let j=0;j<=k;j++){
   const s=at(t.z,t.x,{side:t.side,mode:'top',tree:t.id,band:k,alt:4*(k+1)});
   assert.equal(T.aimAt(s,k+1),false);
   assert.ok(T.aimAt(s,j));
   step(s,102);assert.ok(s.sight>.99);assert.equal(s.mode,'top');assert.equal(s.tree,t);
   const other=T.partner(t),end=limb(other,j),start=limb(t,k);
   const previews=sizes.map(([w,h])=>{
     const f=camera(s,w/h),pt=project(f,end,w,h),a=project(f,f.hero,w,h);
     assert.ok(pt.x>.14*w&&pt.x<.88*w&&pt.y>.16*h&&pt.y<.76*h);
     if(k>j)assert.ok(pt.x-a.x>h*.073);
     const items=targets(s,f,w,h,[]);
     for(let q=0;q<=k;q++){
       const p=hit(items,w-42,T.bandRow(h,q));
       assert.ok(p.item.rail);assert.equal(p.item.band,q)
     }
     return f
   });
   const {arc,duration}=T.flightPlan(t,k,j);
   assert.equal(T.create(T.snapshot(s)).aimBand,null);
   assert.ok(T.jumpTo(s,j,()=>{}));
   assert.equal(s.duration,duration);assert.equal(s.arc,arc);
   while(s.elapsed<s.launch){
     step(s,4);
     for(const [i,[w,h]] of sizes.entries())previews[i]=camera(s,w/h,previews[i],1/30)
   }
   for(const f of previews)assert.ok(dot(flat(sub(f.hero,f.eye)),flat(sub(end,start)))>.93);
   for(const t of [.1,.5,.9,1]){
     s.elapsed=s.launch+t*s.duration;
     assert.ok(distance(pose(s).origin,airPoint(start,end,arc,t))<.00001)
   }
 }
});
test('Feet remain planted during stance. Tail inertia decays after a change of direction',()=>{
 for(const [slow,rapid,length] of [[1,0,.88],[0,0,1.43],[0,1,1.94]])for(const front of [true,false])for(const side of [-1,1]){
   let n=0;
   for(let j=0;j<100;j++){
     const a=footfall(j/100,front,side,slow,rapid),b=footfall((j+1)/100,front,side,slow,rapid);
     if(!a.plant||!b.plant)continue;
     n++;assert.ok(Math.abs((a.travel-b.travel)*100-length)<1e-8);assert.equal(a.lift,0)
   }
   assert.ok(n>16)
 }
 const s=at(36);step(s,24,{x:1,z:0});assert.ok(Math.abs(s.plume)>.04);
 step(s,320);assert.ok(Math.abs(s.plume)<.001);assert.ok(Math.abs(s.plumeSpeed)<.001);
});
test('The guide directs the player to the right fork, bridge and shore and never awards distant items',()=>{
 const s=at(T.station(33));
 T.traceItem(s,3);assert.equal(T.guide(s).kind,'fork');assert.equal(T.guide(s).z,T.FORK);
 Object.assign(s,{z:T.LINKS[0]-2,side:1});assert.equal(T.guide(s).z,T.LINKS[0]);
 step(s,2);assert.equal(T.collection(s).length,0);
 s.z=T.LINKS[0];assert.match(T.guide(s).text,/Steg/);
 T.action(s,'drop',()=>{});step(s,400);assert.equal(s.side,-1);
 assert.equal(T.guide(s).kind,'find');
 T.traceItem(s,5);s.side=1;s.z=T.LINKS[1]-2;assert.equal(T.guide(s).z,T.LINKS[1]);
 T.traceItem(s,2);s.side=0;s.z=T.curios[2].z;s.bridge=true;
 assert.equal(T.guide(s).kind,'bank');assert.ok(T.guide(s).z>T.MERGE);
 s.z=T.WATER+2;assert.ok(T.guide(s).z<T.WATER);
 s.bridge=false;s.z=T.WATER-2;assert.match(T.guide(s).text,/Ufer/);
 T.traceItem(s,2);assert.equal(T.guide(s),null);
 // The two nuts beside this bridge are still picked up normally.
 assert.deepEqual(s.found,[6,4]);assert.deepEqual(T.collection(s),[]);assert.equal(s.hammer,false);
});
test('Remember exactly one selected find, clear it on discovery, and ignore damaged data',()=>{
 for(const o of T.curios){
   const s=at(o.z,o.x,{side:o.side});
   assert.equal(T.traceItem(s,o.id),o);
   const play=T.create(T.snapshot(s));assert.equal(T.tracking(play),o);
   step(play,2);assert.equal(T.tracking(play),null);assert.ok(T.owns(play,o));
   assert.equal(T.traceItem(play,o.id),null);
   assert.equal(T.archive({items:1<<o.id,tracked:o.id}).tracked,null)
 }
 for(const tracked of [-1,1.4,'1',10,undefined])assert.equal(T.archive({tracked}).tracked,null)
});
test('Ten shelf positions, sleeping and rotating specimens use separate interaction layers',()=>{
 const s=at(34);s.album.items=1023;
 const pet=T.visitor(s),mesh=new Mesh(8000);
 const old=T.snapshot(s);
 for(const [w,h] of sizes){
   const f=camera(pet,w/h),points=targets(pet,f,w,h,[]);
   assert.equal(points.filter(p=>p.item.kind==='curio').length,10);
   assert.ok(points.some(p=>p.item.kind==='sammy'));
   for(const o of T.curios){
     const q=project(f,add(seatOf(o,w/h),U,.097),w,h);
     assert.ok(q.x>=0&&q.x<w&&q.y>h*.19&&q.y<h*.55);
     assert.equal(hit(points,q.x,q.y)?.item,o)
   }
   pet.nap=.01;assert.deepEqual(targets(pet,f,w,h,[]),[]);pet.nap=0
 }
 for(const o of T.curios){
   pet.exhibit=o;
   const f=camera(pet,.46);
   assert.deepEqual(targets(pet,f,390,844,[]),[]);
   const rotation=pet.turntable;T.visit(s,pet,.08);assert.ok(pet.turntable>rotation);
   moving(mesh.clear(),pet,f);
   assert.ok(mesh.n>0&&mesh.vertices().every(Number.isFinite));
   assert.ok(mesh.triangles().every(i=>i<mesh.n))
 }
 assert.deepEqual(T.snapshot(s),old)
});

test('The guide reaches all ten finds from the starting point, including both forks and the upper path',()=>{
 for(const item of T.curios){
   const s=T.create();
   T.traceItem(s,item.id);
   for(let frame=0;frame<9400&&!T.owns(s,item);frame++){
     if(s.mode==='fork')T.choose(s,T.guide(s).item.side||1,()=>{});
     const route=T.guide(s);
     if(s.mode==='walk'&&route.kind==='find'&&route.meters<2.6&&!s.intent)T.pointTo(s,item,()=>{});
     step(s,1,{x:0,z:s.intent?0:1})
   }
   assert.equal(T.owns(s,item),true,item.key);
   assert.equal(T.tracking(s),null);
   assert.equal(s.hammer,false)
 }
});
