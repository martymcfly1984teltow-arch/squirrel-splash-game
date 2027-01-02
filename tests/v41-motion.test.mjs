import test from 'node:test';
import assert from 'node:assert/strict';
import {ActorMesh,sub,distance} from '../dist/mesh.js';
import {pose} from '../dist/follow.js';
import {sammy,footfall,gripCycle} from '../dist/animal.js';
import * as T from '../dist/trail.js';
import {enter} from '../dist/valley.js';

const mesh=new ActorMesh(24000);
const sprint=()=>Object.assign(T.create(),{z:24,openingPose:0,drive:1,rapid:1,gait:.71});
function joints(s,detail=false){
 const result=new Float32Array(27),body=pose(s);
 sammy(mesh.clear(),s,body,detail,result);
 assert.ok(result.every(Number.isFinite));
 return [15,18,21,24].map(offset=>sub(result.subarray(offset,offset+3),body.origin))
}

test('V41 · all four paws extend in the airborne part of a sprint and retract before touching down',()=>{
 for(const side of [-1,1])for(const front of [true,false]){
   const curve=Array.from({length:96},(_,i)=>footfall(i/96,front,side,0,1));
   assert.ok(curve.some(p=>p.extend>.99));
   assert.ok(curve.every(p=>!p.plant||p.extend===0))
 }
 const s=sprint(),feet=joints(s);
 assert.deepEqual(feet,joints(s,true));
 for(const k of [0,2]){
   assert.ok(feet[k][1]>.15&&feet[k+1][1]>.11);
   assert.ok(distance(feet[k],feet[k+1])>1.23)
 }
});

test('V41 · a running jump keeps its take-off foot and no longer snaps to a different step on landing',()=>{
 for(const hz of [60,120]){
   const s=sprint(),start=s.gait;
   T.prepare(s);T.release(s,()=>{});
   assert.equal(s.gait,start);
   let last;
   for(let i=0;s.bound&&i<hz;i++){
     if(s.bound.t>.94)last=joints(s);
     T.step(s,1/hz,{z:1,x:0},()=>{})
   }
   assert.ok(last&&s.touchTime===0);
   const land=joints(s);
   assert.ok(land.every((p,i)=>distance(p,last[i])<.058));
   // The wrists take the first beat and the hocks come down on the next.
   const down=p=>p[1]>.028&&p[1]<.042;
   assert.ok(down(land[1])||down(land[3]));
   assert.ok(land[0][1]>.1&&land[2][1]>.1);
   for(let j=0;j<hz/12;j++)T.step(s,1/hz,{z:1,x:0},()=>{});
   const caught=joints(s);
   assert.ok(down(caught[0])&&down(caught[2]))
 }
});

test('V41 · the wrists arc clear of the trunk on the free stroke and stay fixed during grip',()=>{
 for(const side of [-1,1])for(const front of [true,false]){
   const curve=Array.from({length:96},(_,i)=>gripCycle(i/96,side,front,1));
   assert.ok(curve.some(p=>p.sweep>.5)&&curve.some(p=>p.sweep<-.5));
   assert.ok(curve.every(p=>!p.plant||p.sweep===0&&p.hook===0&&p.open===0))
 }
});

test('V41 · backing down the waterfall wall reverses the stroke continuously, including direction changes',()=>{
 for(const hz of [30,60,120]){
   const s=T.journey(T.create(),1);
   s.album.valley=32;s.z=137;enter(s);
   for(const z of [-1,1]){
     let travelled=0;
     for(let i=0;i<.67*hz;i++){
       const gait=s.gait,old=s.walk;
       T.step(s,1/hz,{x:0,z},()=>{});
       assert.ok(s.valley.climbing);
       const distance=(s.walk-old)*Math.sign(s.rise);
       const turn=(s.gait-gait+1.5)%1-.5;
       assert.ok(Math.abs(turn*T.GRIP_STRIDE-distance)<1e-6);
       travelled+=distance
     }
     assert.ok(travelled*z>.2)
   }
 }
});
