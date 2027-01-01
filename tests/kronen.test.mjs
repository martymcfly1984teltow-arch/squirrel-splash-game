import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {project,camera,pose} from '../dist/follow.js';
import {forest,base,limb,trunkAt,trunkWidth,airPoint} from '../dist/forest.js';
import {Mesh,sub,distance,dot,unit,MAT} from '../dist/mesh.js';
import {sammy} from '../dist/animal.js';
const silent=()=>{};
const at=(z,x=0,data={})=>T.create({v:1,realm:'wild',x,z,found:[],...data});
function step(s,n,i={x:0,z:0},emit=silent){
 for(let f=0;f<n;f++)T.step(s,1/120,i,emit)
}
const mount=(t,k=2)=>at(t.z,t.x,{side:t.side,mode:'top',tree:t.id,band:k,alt:4*(k+1)});
const flat=a=>unit([a[0],0,a[2]]);

test('Even every acorn, gold, hammer and nine different treasures leave the finish open',()=>{
 assert.equal(T.GOAL,10);
 for(const o of T.curios){
   const items=1023^(1<<o.id);
   const s=at(T.LENGTH-.01,0,{found:T.finds.map(o=>o.id),album:{items,gold:255},hammer:true});
   const events=[];
   step(s,35,{x:0,z:1},k=>events.push(k));
   assert.ok(s.round);assert.equal(s.status,'play');assert.ok(s.z>0&&s.z<1&&s.speed>1);
   assert.deepEqual(events.filter(k=>k==='more'||k==='won'),['more']);
   assert.equal(T.won(s),false);assert.equal(T.completeSet(s),false);
   const loaded=T.create(T.snapshot(s));assert.equal(loaded.album.items,items);
   assert.equal(loaded.found.length,42);assert.equal(loaded.hammer,true);
   step(loaded,80);assert.equal(T.won(loaded),false)
 }
 const s=at(T.LENGTH-.04,0,{album:{items:1023}});
 step(s,18,{x:0,z:1});assert.equal(s.found.length,0);assert.ok(T.won(s))
});

test('Collect the actual ten objects over both loops, save, return home and win exactly once',()=>{
 let s=T.create(),side=-1;
 const events=[],ids=new Set();
 const emit=(key,o)=>{
   if(key==='curio'){assert.ok(!ids.has(o.id));ids.add(o.id);assert.equal(s.status,'play')}
   if(key==='more'||key==='won')events.push(key)
 };
 for(let i=0;i<24000&&s.status==='play';i++){
   if(s.mode==='walk'&&!s.intent){
     const o=T.curios.find(o=>!T.owns(s,o)&&T.onPath(s,o)&&o.z-s.z>=-.15&&o.z-s.z<2.1);
     if(o)T.pointTo(s,o,emit)
   }
   const steer=!s.intent&&s.mode==='walk'?T.clamp(-s.x*1.65,-.59,.59):0;
   T.step(s,1/120,{x:T.forkAhead(s)>0?side*.46:steer,z:s.intent?0:1},emit);
   if(s.round&&side<0){
     assert.equal(ids.size,9);assert.equal(s.status,'play');
     s=T.create(T.snapshot(s));side=1
   }
 }
 assert.equal(ids.size,10,[...ids]+' '+s.mode+' '+s.z+' '+s.x);assert.ok(T.won(s));assert.equal(s.z,T.LENGTH);
 step(s,100,{x:0,z:1},emit);assert.deepEqual(events,['more','won'])
});

test('All 16 climbable oaks have individual crowns. Feet trace the flared and curving stem',()=>{
 const crowns=[];
 forest(chunk=>{if(chunk.crown)crowns.push(chunk)});
 assert.equal(crowns.length,16);
 for(const t of T.trees){
   const root=base(t);
   const crown=crowns.find(o=>distance(o.origin,trunkAt(t,12.91))<.25);
   assert.ok(crown&&crown.m.count>3000);
   for(const k of [0,1,2]){
     const p=limb(t,k);
     assert.ok(Math.abs(distance([p[0],root[1],p[2]],root)-t.chord*T.reachFor(t,k)/t.span)<1e-6)
   }
   for(const alt of [1,3.8,5.5,9.3,11.9]){
     const s=at(t.z,t.x,{side:t.side,mode:'climb',tree:t.id,alt});
     for(let i=0;i<12;i++){
       step(s,36,{x:1,z:0});
       assert.equal(s.alt,alt);
       assert.ok(Math.abs(distance(pose(s).origin,trunkAt(t,alt))-trunkWidth(alt))<1e-6)
     }
   }
 }
 for(const k of [0,1,2]){
   const spans=T.trees.map(t=>T.reachFor(t,k));
   assert.equal(new Set(spans).size,16);
   assert.ok(Math.max(...spans)>1.3*Math.min(...spans))
 }
});

test('A rested 12 m perch opens the skyline, then the lens follows the chosen landing from behind',()=>{
 for(const t of T.trees)for(const j of [0,1,2]){
   const s=mount(t),aspect=390/844;
   let f=camera(s,aspect);
   for(let i=0;i<64;i++){
     step(s,4);const next=camera(s,aspect,f,1/30);
     assert.ok(distance(next.eye,f.eye)<.21);f=next
   }
   assert.ok(s.vista>.97);
   assert.ok(f.focus[1]>f.eye[1]);
   assert.ok(T.aimAt(s,j));
   for(let i=0;i<18;i++){step(s,4);f=camera(s,aspect,f,1/30)}
   const a=limb(t,2),b=limb(T.partner(t),j);
   const dest=project(f,b,390,844);
   assert.ok(dest.x>44&&dest.x<350&&dest.y>111&&dest.y<657);
   assert.ok(T.jumpTo(s,j,silent));
   while(s.mode==='swing'){
     step(s,4);
     const next=camera(s,aspect,f,1/30);
     assert.ok(distance(f.eye,next.eye)<.89);
     if(s.mode==='swing'&&s.elapsed>=s.launch){
       assert.ok(dot(flat(sub(next.hero,next.eye)),flat(sub(b,a)))>.93);
       assert.ok(distance(next.body.origin,airPoint(a,b,s.arc,next.body.arcTime))<1e-6)
     }
     f=next
   }
   assert.equal(s.tree,T.partner(t));assert.equal(s.band,j)
 }
});

test('Articulated coat stays finite through grip, release, blink, flight and landing in both detail modes',()=>{
 const m=new Mesh(700),t=T.trees[3];
 for(const detail of [true,false]){
   const s=mount(t);
   function check(){
     sammy(m.clear(),s,pose(s),detail);
     assert.ok(m.vertices().every(Number.isFinite));
     assert.ok(m.triangles().every(i=>i<m.n));assert.ok(m.n<(detail?47000:24000));
     let fibres=0;
     for(let i=11;i<m.n*12;i+=12)fibres+=m.v[i]===MAT.hair;
     assert.ok(fibres>(detail?13000:4000))
   }
   s.time=3.08;check();
   T.jumpTo(s,0,silent);
   for(const stage of [-.21,.04,.32,.88,1.065,1.24]){
     const elapsed=s.launch+s.duration*stage;
     if(s.mode==='swing')step(s,Math.round((elapsed-s.elapsed)*120));
     else step(s,26);
     check()
   }
   assert.equal(s.tree,T.partner(t));
   T.action(s,'act',silent);step(s,Math.ceil(135+T.limbLength(s.tree,s.band)*s.tree.chord/s.tree.span*45));
   assert.equal(s.mode,'climb');check()
 }
});
