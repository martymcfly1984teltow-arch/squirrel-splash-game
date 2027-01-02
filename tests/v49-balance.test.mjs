import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {pose} from '../dist/follow.js';
import {branchSection} from '../dist/forest.js';
import {ActorMesh,add,distance,dot} from '../dist/mesh.js';
import {sammy} from '../dist/animal.js';

const quiet=()=>{},mesh=new ActorMesh();
function perch(){
 const t=T.trees[5];
 return T.create({v:1,length:T.LENGTH,realm:'wild',mode:'top',tree:t.id,x:t.x,z:t.z,side:t.side,
   band:1,alt:8,inset:T.reachFor(t,1)-1.9*t.span/t.chord,found:[]})
}
function joints(s,detail){
 const j=new Float32Array(27);
 sammy(mesh.clear(),s,pose(s),detail,j);
 assert.ok(j.every(Number.isFinite));
 return Array.from({length:9},(_,i)=>j.subarray(i*3,i*3+3))
}

test('V49 · on top and underneath, Sammy follows the tangent of the actual bark',()=>{
 let checked=0;
 for(const tree of T.allBoughs)for(const band of [0,1,2]){
   const s=Object.assign(T.create(),{mode:'top',tree,band,perch:1,perched:true,alt:T.branchHeight(tree,band)});
   for(const f of [.32,.5,.68])for(const wrap of [0,-Math.PI,Math.PI]){
     s.inset=T.limbLength(tree,band)*f;
     s.wrap=wrap;
     if(!T.canWrap(s)||!wrap&&T.woodLeft(s)<.82)continue;
     checked++;
     const b=pose(s),ring=branchSection(tree,band,s.inset),sign=wrap?-1:1;
     assert.ok(dot(b.z,ring.axis)>.999999);
     assert.ok(dot(b.y,ring.up)*sign>.999999);
     assert.ok(distance(b.origin,add(ring.center,ring.up,sign*ring.radius))<1e-6)
   }
 }
 assert.ok(checked>600);
});

test('V49 · planted paws stay put through a sprint, stop, reverse and forward turn',()=>{
 const s=perch(),fixed=[0,0,0,0];
 let previous,turned=false;
 for(let i=0;i<126;i++){
   const t=i/60,z=t<.55?1:t<.8?0:t<1.35?-1:t<1.8?1:0;
   T.navigate(s,1/60,{x:0,z,sprint:t<.37},quiet);
   const p=joints(s,i%2===0),g=s.crownGait;
   turned||=s.backing===1;
   const lift=g.pads.map(pad=>pad.lift);
   if(previous){
     assert.ok(distance(previous.p[4],p[4])<.26,'brush whips around the pivot');
     for(let j=0;j<4;j++){
       const movement=distance(previous.p[5+j],p[5+j]);
       assert.ok(movement<.23);
       if(lift[j]<1e-8&&previous.lift[j]<1e-8){
         assert.ok(movement<.00005,'sliding paw '+j);
         const at=s.inset-g.pads[j].z*s.tree.span/s.tree.chord;
         const ring=branchSection(s.tree,s.band,at);
         assert.ok(Math.abs(distance(p[5+j],ring.center)-ring.radius-.033*pose(s).scale)<.00001);
         fixed[j]++
       }
     }
   }
   previous={p,lift}
 }
 assert.ok(turned&&!s.backing&&s.speed===0);
 assert.ok(fixed.every(n=>n>14))
});

test('V49 · the brush counters the lean, trails the hip and settles at 30, 60 and 120 Hz',()=>{
 for(const hz of [30,60,120]){
   const s=perch();
   let peak=0,lag=0;
   for(let i=0;i<hz*2;i++){
     T.navigate(s,1/hz,{x:0,z:i<hz*.48?1:0,sprint:true},quiet);
     const {lean,root,tip}=s.crownGait;
     peak=Math.max(peak,-lean*root);
     lag=Math.max(lag,Math.abs(root-tip))
   }
   assert.ok(peak>.017&&lag>.03);
   assert.ok(Math.abs(s.crownGait.lean)+Math.abs(s.crownGait.tip)<.0001)
 }
});
