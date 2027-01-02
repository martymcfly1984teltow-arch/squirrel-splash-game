import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {camera,project} from '../dist/follow.js';
import {ActorMesh,distance,dot,unit,sub} from '../dist/mesh.js';
import {sammy} from '../dist/animal.js';

const w=320,h=740,quiet=()=>{};
const yaw=f=>Math.atan2(f.focus[2]-f.eye[2],f.focus[0]-f.eye[0]);
function trail(hz,paceId,moving,dir=1){
 let s=Object.assign(T.create(),{z:120,paceId,openingPose:0,pathDir:dir,
   reverse:+(dir<0),yaw:dir<0?Math.PI:0,dz:dir});
 let frame=camera(s,w/h),rate=0;
 function step(z,x=0){
   for(let j=0;j<120/hz;j++)s=T.navigate(s,1/120,{z,x},quiet);
   const prev=frame,v=rate;
   frame=camera(s,w/h,prev,1/hz);
   rate=T.delta(yaw(frame),yaw(prev))*hz;
   return {frame,rate,accel:Math.abs(rate-v)*hz}
 }
 for(let i=0;i<hz*1.6;i++)step(+moving);
 return {s,step}
}

test('V52 · starting from a sit and slowing back to rest keep a steady shoulder view',()=>{
 for(const hz of [30,60,120])for(const paceId of [0,1,2]){
   for(const running of [true,false]){
     const {step}=trail(hz,paceId,running);
     let min=1,max=0;
     for(let i=0;i<hz*1.6;i++){
       const {frame,accel}=step(+!running);
       const p=project(frame,frame.hero,1,1);
       min=Math.min(min,p.x);max=Math.max(max,p.x);
       assert.ok(accel<3.6,`${hz} Hz, pace ${paceId}, ${accel} rad/s²`);
       assert.ok(distance(frame.eye,frame.hero)>4.4)
     }
     assert.ok(max-min<.1)
   }
 }
});

test('V52 · a U-turn follows the chosen shoulder and an interrupted turn unwinds without spinning',()=>{
 for(const hz of [30,60,120])for(const x of [-.3,.3])for(const twice of [false,true]){
   const {step}=trail(hz,1,true);
   let arc=0,peak=0,total=0;
   for(let i=0;i<1.6*hz;i++){
     const t=i/hz;
     const {frame,rate,accel}=step(twice&&t>=.14&&t<.21?0:-1,t<.18?x:0);
     const p=project(frame,frame.hero,1,1);
     assert.ok(p.x>.32&&p.x<.73&&p.y>.34&&p.y<.71);
     assert.ok(accel<50&&Math.abs(rate)<7.1,`${hz} Hz, speed ${rate}, acceleration ${accel}`);
     arc+=rate/hz;total+=Math.abs(rate)/hz;
     peak=Math.max(peak,-Math.sign(x)*arc)
   }
   assert.ok(peak>.64);
   if(twice)assert.ok(Math.abs(arc)<.17&&total<3.85);
   else assert.ok(Math.abs(Math.abs(arc)-Math.PI)<.18&&total<3.46)
 }
});

test('V52 · the orbit follows the same arc at 30, 60 and 120 Hz',()=>{
 const traces=[30,60,120].map(hz=>{
   const {step}=trail(hz,1,true),angles=[];
   for(let i=1;i<=hz;i++){
     const {frame}=step(-1);
     if(i%(hz/10)===0)angles.push(yaw(frame))
   }
   return angles
 });
 for(const trace of traces.slice(1))for(let i=0;i<trace.length;i++){
   assert.ok(Math.abs(T.delta(trace[i],traces[0][i]))<.012)
 }
});

test('V52 · the high tail and feet stay inside a narrow portrait when the lens catches up',()=>{
 const mesh=new ActorMesh();
 for(const dir of [-1,1])for(const action of ['start','brake','turn','tap']){
   const {s,step}=trail(60,1,action==='brake'||action==='turn',dir);
   for(let i=0;i<98;i++){
     const {frame}=step(action==='turn'||action==='tap'&&!i?-1:action==='start'?1:0);
     if(![0,4,8,14,20,28,41,62,97].includes(i))continue;
     sammy(mesh.clear(),s,frame.body,false);
     for(let v=0;v<mesh.n*12;v+=12){
       const q=project(frame,mesh.v.subarray(v,v+3),w,h);
       assert.ok(q&&q.x>0&&q.x<w&&q.y>0&&q.y<h,`${action} ${dir} frame ${i} at ${q?.x}`)
     }
     if(i===97)assert.ok(dot(unit(sub(frame.hero,frame.eye)),frame.body.z)>.78)
   }
 }
});
