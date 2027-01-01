import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {camera,pose,project,visible} from '../dist/follow.js';
import {forest,track} from '../dist/forest.js';
import {MAT,distance} from '../dist/mesh.js';

const at=(z,q={})=>T.create({v:1,z,x:0,realm:'wild',length:T.LENGTH,found:[1],...q});
const near=(a,b)=>assert.ok(Math.abs(a-b)<.00001,`${a} vs ${b}`);

test('Sleep places the rig inside the cushion crop at every aspect, even after walking across the room',()=>{
 for(const a of [.40,390/844,9/16,.625,.75])for(const gentle of [true,false]){
   const s=at(30.36,{mode:'water',bridge:true}),day=s.album.day;
   const pet=Object.assign(T.visitor(s),{nap:.001,roomX:.24,roomZ:-.044,roomYaw:-2.36,gentle});
   const anchor=camera(pet,a).body.origin;
   for(let j=1;j<=345;j++){
     T.visit(s,pet,1/60);
     const mark=T.roomMark(pet),view=T.bedside(a,mark,gentle),f=camera(pet,a);
     const q=project(f,f.body.origin,a,1);
     assert.ok(q.x>=0&&q.x<a&&q.y>0&&q.y<1);
     if(gentle)assert.equal(mark.hop,0);
     if(!gentle&&j===31){
       assert.ok(f.body.z[0]<-.8);
       assert.ok(f.body.air>.42)
     }
     if(j<83||j>226)continue;
     near(pet.sleep,1);near(mark.hop,0);
     // Convert from normalized screen coordinates back to painting pixels.
     near((q.x/a-view.left)*941/view.width,148);
     near((q.y-view.top)*1672/view.height,805);
     near(f.body.z[0],Math.sin(1.09));
     near(f.body.z[2],Math.cos(1.09))
   }
   assert.equal(s.album.day,day+1);assert.equal(pet.nap,0);
   near(distance(camera(pet,a).body.origin,anchor),0);
   assert.equal(s.mode,'water');near(s.z,30.36);assert.deepEqual(s.found,[1])
 }
});

test('Five water jumps each way have a loaded take-off and reach the exact contact height',()=>{
 for(const dir of [1,-1]){
   const s=at(dir>0?T.WATER:T.BANK,{mode:'water',bridge:true,waterDir:dir});
   const contacts=[],rises=[];
   for(let j=0;j<1100&&s.mode==='water';j++){
     T.step(s,1/120,{x:0,z:dir},event=>{
       if(event==='hop'){
         const f=s.flight;
         assert.ok(f.hold>0&&f.span>Math.abs(f.to-f.from));
         near(f.rise,T.bridgeY(f.to-T.WATER)-T.bridgeY(f.from-T.WATER));
         rises.push(f.rise)
       }else if(event==='stone'){
         const d=s.z-T.WATER;
         assert.ok(s.plant>0&&s.wait>0);
         const foot=track(s.z,T.spanX(s.z),0,T.bridgeY(d));
         near(distance(pose(s).origin,foot),0);
         contacts.push(+d.toFixed(3))
       }
     });
     if(s.flight?.hold>0){near(s.h,0);near(s.z,s.flight.from)}
   }
   assert.equal(s.mode,'walk');assert.equal(rises.length,5);
   assert.deepEqual(contacts,dir>0?[1.35,10.18,12.12,14,16]:[14,12.12,10.18,8.3,0])
 }
});

test('Forty deck planks occupy a bounded section that can be culled at the home oak',()=>{
 let vertices=0,sections=0;
 forest(part=>{
   const {m}=part;let count=0;
   for(let j=11;j<m.n*12;j+=12)if(m.v[j]===MAT.plank)count++;
   if(!count)return;
   assert.ok(part.radius<80);
   assert.ok(visible(camera(at(T.OVER),.48),part));
   assert.ok(!visible(camera(at(1),.48),part));
   vertices+=count;sections++
 });
 assert.equal(sections,1);assert.equal(vertices,40*11*7)
});

test('Both old tree IDs still load at the same height without entering a fork',()=>{
 for(const [id,z] of [[1,46],[7,48.4903815],[7,49.75]]){
   const t=T.trees[id],s=at(z,{tree:id,alt:6,x:t.x,mode:'climb'});
   for(const p of [s,T.create(T.snapshot(s))]){
     assert.equal(p.tree,t);assert.equal(p.mode,'climb');
     near(p.alt,6);near(p.z,t.z);assert.equal(p.side,0);
     assert.deepEqual(p.found,[1])
   }
 }
});

test('Only Wasserfalltal remains accessible on the new day',()=>{
 const s=at(12.5),p=T.visitor(s);p.nap=.001;T.visit(s,p,T.NAP);
 const ring=T.aroundHome(s);
 assert.equal(T.exits.length,4);
 for(const gate of T.exits){
   ring.z=gate.z;
   assert.equal(T.homeBranch(ring),gate.id===1?gate:null);
   if(gate.id===1)assert.equal(T.journey(ring,gate.id).region,gate.destination);
   else assert.equal(T.journey(ring,gate.id),ring);
   assert.ok(!ring.region)
 }
});
