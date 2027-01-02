import test from 'node:test';
import assert from 'node:assert/strict';
import {ActorMesh,distance} from '../dist/mesh.js';
import {pose} from '../dist/follow.js';
import {sammy} from '../dist/animal.js';
import * as T from '../dist/trail.js';

const mesh=new ActorMesh(24000),noop=()=>{};
const start=paceId=>Object.assign(T.create(),{paceId,z:34,openingPose:0});
function step(s,z,n=1,rate=120){
 for(let i=0;i<n;i++)T.navigate(s,1/rate,{x:0,z},noop)
}
function read(s){
 const joints=new Float32Array(27);
 sammy(mesh.clear(),s,pose(s),false,joints);
 const point=k=>joints.subarray(k,k+3);
 return {hip:joints[1],chest:joints[4],feet:[15,18,21,24].map(point)}
}

test('V52 · a wrist leads and the rear toes push off the original footprint at all three speeds',()=>{
 for(const pace of [0,1,2]){
   const s=start(pace),standing=read(s);
   step(s,1,6);
   const load=read(s);
   assert.ok(load.hip<standing.hip-.02&&load.chest>standing.chest-.018);
   assert.ok(load.feet[1][1]>standing.feet[1][1]+.036);
   assert.ok(distance(load.feet[0],standing.feet[0])<.007);
   step(s,1,11);
   const push=read(s);
   assert.ok(push.hip>load.hip+.038&&push.chest>load.chest+.022);
   step(s,1,103);
   assert.ok(Math.abs(s.speed-T.speeds[pace])<.001);
   assert.equal(s.groundGait.stride,1)
 }
});

test('V52 · brake without a half-stride snap, gather all four paws and keep the V51 stopping point',()=>{
 for(const [pace,stop] of [35.198502069,36.687731196,38.974132883].entries()){
   const s=start(pace);
   step(s,1,120);
   let last=read(s),low,planted;
   for(let i=1;i<=48;i++){
     step(s,0);
     const now=read(s);
     for(let k=0;k<4;k++){
       assert.ok(distance(now.feet[k],last.feet[k])<.09);
       if(planted)assert.ok(distance(now.feet[k],planted.feet[k])<.001)
     }
     if(i===8)low=now;
     if(i===17)assert.ok(now.chest>low.chest+.035);
     if(i===27){
       planted=now;
       assert.ok(now.feet.every(p=>Math.abs(p[1]-.035)<.001))
     }
     last=now
   }
   assert.ok(Math.abs(s.z-stop)<.00001);
   assert.equal(s.speed,0);
   assert.equal(s.groundGait.stride,0);
   assert.ok(last.hip>planted.hip+.008)
 }
});

test('V52 · a short tap alternates diagonal supports even with no forward motion',()=>{
 for(const dir of [-1,1]){
   const s=start(1);
   s.steer=dir;
   const lifted=[0,0,0,0],held=[0,0,0,0];
   let last=read(s);
   for(let i=0;i<55;i++){
     step(s,i<2?-1:0);
     const now=read(s),g=s.groundGait;
     if(g.pivot>.2){
       const down=now.feet.map(p=>p[1]<.04);
       assert.ok(down[0]&&down[3]||down[1]&&down[2]);
       for(let k=0;k<4;k++){
         if(now.feet[k][1]>.068)lifted[k]++;
         if(down[k]&&distance(now.feet[k],last.feet[k])<.002)held[k]++
       }
     }
     last=now
   }
   assert.ok(lifted.every(n=>n>=3)&&held.every(n=>n>=5));
   assert.ok(Math.abs(s.yaw-dir*Math.PI)<.005);
   assert.equal(s.groundGait.pivot,0);
   assert.ok(last.feet.every(p=>Math.abs(p[1]-.035)<.001));
   assert.equal(s.pathDir,-1);
   assert.ok(!('groundGait' in T.snapshot(s)))
 }
});

test('V52 · holding and interrupting a reversal leave no planted turn or stale stop after the next stride',()=>{
 for(const hz of [30,60,120])for(const pace of [0,1,2]){
   const s=start(pace);
   step(s,1,hz,hz);
   step(s,-1,hz/2,hz);
   assert.equal(s.pathDir,-1);
   assert.ok(s.vz<0&&s.groundGait.pivot===0);
   step(s,0,2,hz);
   step(s,-1,Math.round(hz*.12),hz);
   step(s,0,2,hz);
   step(s,-1,1,hz);
   step(s,1,hz,hz);
   const g=s.groundGait;
   assert.ok(!g.arc&&g.pivot===0&&g.stride===1&&!g.gather);
   assert.ok(Math.abs(s.vz+T.speeds[pace])<.003);
   assert.ok(read(s).feet.every(p=>p.every(Number.isFinite)))
 }
});
