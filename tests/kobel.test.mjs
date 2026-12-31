import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {project,camera,pose} from '../dist/follow.js';
import {Mesh,distance,sub,dot,unit,U} from '../dist/mesh.js';
import {cupboard} from '../dist/cabinet.js';
import {moving} from '../dist/moving.js';
import {hit,targets} from '../dist/targets.js';

const at=(z=0,x=0,data={})=>T.create({v:1,realm:'wild',x,z,found:[],...data});
function step(s,n,i={x:0,z:0},emit=()=>{}){
 for(let f=0;f<n;f++)T.step(s,1/120,i,emit)
}
function validate(m){
 assert.ok(m.n&&m.count&&m.vertices().every(Number.isFinite));
 assert.ok(m.triangles().every(i=>i<m.n))
}
const flat=v=>unit([v[0],0,v[2]]);
const still=()=>{};
test('All ten finds are reachable by touch, appear only once and do not provide acorn credit',()=>{
 assert.equal(T.curios.length,10);
 const m=new Mesh(53000);
 for(const o of T.curios)for(const [w,h] of [[320,740],[390,844],[768,1024]]){
   const s=at(o.z-1.42,0,{side:o.side});
   const f=camera(s,w/h);
   const p=targets(s,f,w,h,moving(m.clear(),s,f,false));
   const mark=p.find(k=>k.item===o);
   assert.ok(mark&&mark.x>=0&&mark.x<w&&mark.y>=0&&mark.y<h,o.key+' '+w);
   assert.equal(hit(p,mark.x,mark.y).item,o);
   assert.ok(T.pointTo(s,o,still));
   const events=[];
   step(s,370,undefined,k=>events.push(k));
   assert.ok(T.owns(s,o),o.key);assert.equal(events.filter(k=>k==='curio').length,1);
   assert.equal(s.hammer,false);
   const saved=T.create(T.snapshot(s));
   assert.deepEqual(T.collection(saved),[o]);
   assert.equal(T.pointTo(saved,o,still),false);
   assert.equal(saved.found.some(id=>T.finds[id].kind!=='nut'),false);
   assert.equal(T.won(saved),false)
 }
});
test('Tapping a find respects forks and interruption. Airborne and wrong-lane passes grant nothing',()=>{
 const o=T.curios[3],other=at(o.z,o.x,{side:1});step(other,3);
 assert.ok(!T.owns(other,o));assert.ok(!T.pointTo(other,o,still));
 const s=at(o.z-1.8,0,{side:o.side});
 assert.ok(T.pointTo(s,o,still));
 step(s,34,{x:.9,z:0});assert.ok(!s.intent&&!T.owns(s,o));
 const w=at(o.z,o.x,{side:o.side});
 T.action(w,'jump',still);step(w,8);
 assert.ok(w.bound&&!T.owns(w,o))
});
test('Undisturbed patches draw a glance and a twitch, then movement and digging take priority',()=>{
 const s=T.create(),o=T.finds.find(o=>o.kind==='dig');
 const events=[];step(s,110,undefined,k=>events.push(k));
 assert.equal(s.scent,o);assert.ok(s.scentSide<-.3&&s.sniffing>.4);
 assert.equal(events.filter(v=>v==='scent').length,1);
 assert.ok(T.pointTo(s,o,still));step(s,450);
 assert.ok(s.found.includes(o.id));assert.equal(s.scent,null);
 const d=at(T.treasure.z-.74);step(d,46);
 assert.equal(d.scent,T.treasure);assert.equal(d.hammer,false);
 d.hammer=true;step(d,46);assert.equal(d.scent,null);
 const quiet=at(38);step(quiet,743);assert.ok(quiet.idleGroom>.8);
 step(quiet,48,{x:.45,z:0});assert.equal(quiet.idleGroom,0);
 assert.ok(events.every(e=>e!=='hammer'))
});
test('Weather follows play time. Rain leaves short-lived tracks and splashes follow contact with the stones',()=>{
 const s=at(35);
 assert.ok(s.sky.fog>.97);s.album.clock=72;step(s,110,{x:0,z:.6});
 assert.ok(s.sky.rain>.99&&s.traces.length>1);
 s.album.weather=1;step(s,910);
 assert.equal(s.sky.rain,0);assert.equal(s.traces.length,0);
 s.album.weather=3;step(s,5);assert.equal(s.sky.fog,1);
 s.album.clock=188;step(s,1);assert.ok(s.sky.dusk>.9);
 s.album.weather=0;s.album.clock=T.DAY-.001;step(s,1);
 assert.equal(s.album.day,2);assert.equal(s.sky.phase,'Morgen');
 const water=at(T.WATER+T.LOG_END,0,{bridge:true,mode:'water'});
 step(water,81,{x:0,z:1});assert.equal(water.splashes.length,1);
 step(water,180);assert.equal(water.splashes.length,0)
});
test('Moss bed, decorated shelves, sleeping rig, droplets, wildlife and pawprints all contain finite indexed triangles',()=>{
 for(const z of [1.02,9.3,16,24,52,68,104,144]){
   const s=at(T.station(z),0,{side:z>39&&z<72?-1:0});
   s.album.weather=2;step(s,60,{x:.5,z:.3});
   const m=new Mesh(55000);
   for(const detail of [true,false]){
     const items=moving(m.clear(),s,camera(s,.46),detail);
     validate(m);
     if(z===9.3)assert.ok(items.some(([,o])=>o.species==='bird'))
   }
 }
 const s=at(T.trees[0].z,-1.96,{tree:0,band:2,mode:'top',alt:12,hammer:true,found:[0,1]});
 const m=new Mesh(52000);cupboard(m,T.visitor(s));validate(m);const base=m.n;
 s.album.items=1023;s.album.pantry=32;s.album.gold=255;
 const pet=T.visitor(s);
 cupboard(m.clear(),pet);validate(m);assert.ok(m.n>base);
 for(const t of [0,.16,.51,.77,1]){
   pet.sleep=t;pet.veil=t;const f=camera(pet,.46);
   assert.equal(f.room,true);assert.ok(f.vp.every(Number.isFinite));
   assert.deepEqual(moving(m.clear(),pet,f),[]);validate(m)
 }
});
test('One nap advances one morning and preserves the exact branch, the hammer and the independent collection',()=>{
 const s=at(T.trees[0].z,-1.96,{tree:0,band:2,mode:'top',alt:12,hammer:true,found:[0,1]});
 s.album.items=127;s.album.clock=176;
 const anchor=T.snapshot(s),pet=T.visitor(s);pet.nap=.001;
 let mornings=0;
 for(let j=0;j<800;j++)mornings+=Number(T.visit(s,pet,1/120));
 assert.equal(mornings,1);assert.equal(s.album.day,2);assert.equal(s.album.clock,0);
 assert.equal(pet.sleep,0);assert.equal(s.hammer,true);
 assert.deepEqual(T.snapshot(s),{...anchor,album:{...anchor.album,day:2,clock:0}});
 const loaded=T.create(T.snapshot(s));assert.equal(loaded.album.items,127);
 assert.equal(loaded.tree,T.trees[0]);assert.equal(loaded.band,2);
 const won=at(T.LENGTH,0,{found:[0,1,2,3,4,5,6,7],round:true});
 won.album.items=1023;won.status='won';T.remember(won);T.remember(won);
 assert.equal(T.stock(won),8);
 assert.equal(T.readNest({getItem:()=>JSON.stringify(won.album)}).pantry,8);
 assert.deepEqual(T.readNest({getItem:()=>'{'}),T.archive());
 assert.deepEqual(T.archive({items:-1,day:'1',pantry:1e45,clock:NaN,gold:9999,weather:6}),T.archive())
});
test('Dragging the right side is independent from walking. Full camera orbits ease back before a leap',()=>{
 const ground=T.create();const a=camera(ground,.5);
 T.orbit(ground,.27,.11);step(ground,37);
 assert.equal(ground.z,0);assert.equal(ground.x,0);assert.ok(distance(a.eye,camera(ground,.5).eye)>2);
 step(ground,360);assert.equal(ground.orbit.pan,0);
 for(const t of T.trees.slice(0,3))for(const pan of [-3.14,-1.7,-.85,.85,1.7,3.14])for(const tilt of [-.24,.6]){
   const s=at(t.z,t.x,{mode:'top',tree:t.id,side:t.side,band:2,alt:12});
   s.orbit.pan=pan;s.orbit.tilt=tilt;let f=camera(s,320/740);
   T.jumpTo(s,0,still);
   while(s.mode==='swing'){
     step(s,4);const nf=camera(s,320/740,f,1/30);
     const p=project(nf,nf.hero,320,740);
     assert.ok(p&&p.x>0&&p.x<320&&p.y>0&&p.y<740);
     assert.ok(distance(f.eye,nf.eye)<1.02,'step '+distance(f.eye,nf.eye)+' at '+pan);
     f=nf;
     if(s.mode==='swing'&&s.elapsed>=s.launch)assert.ok(dot(flat(sub(f.hero,f.eye)),f.body.z)>.91)
   }
 }
});
test('An analogue stick gives continuous stalking, walking and running without a toggle',()=>{
 const measure=z=>{let s=at(35);step(s,66,{x:0,z,analog:true});return s};
 const creep=measure(.3),walk=measure(.72),fast=measure(1);
 assert.ok(creep.crouch>.43&&creep.speed<1);
 assert.ok(walk.speed>1.8&&walk.speed<2.8);
 assert.ok(fast.speed>5&&fast.rapid>.9)
});
test('Hands lead the descent and the bright entrance at the end of the forest path opens from the trail',()=>{
 const s=at(T.trees[0].z,-1.96,{tree:0,mode:'climb',alt:11});
 step(s,72,{x:0,z:-1});assert.ok(dot(pose(s).z,U)<-.99);
 const end=at(T.LENGTH-8.5);const f=camera(end,.46);
 const points=targets(end,f,390,844,[]);
 const icon=points.find(p=>p.label==='Kobel');assert.ok(icon);
 assert.equal(hit(points,icon.x,icon.y).item.kind,'nest')
});
