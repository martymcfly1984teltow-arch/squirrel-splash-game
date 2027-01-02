import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {along,across} from '../dist/forest.js';
import {ActorMesh,distance,dot,sub} from '../dist/mesh.js';
import {sammy} from '../dist/animal.js';
import {camera,project} from '../dist/follow.js';

const quiet=()=>{};
function running(z,dir,paceId){
 const speed=T.speeds[paceId],reverse=+(dir<0);
 return Object.assign(T.create(),{z,paceId,speed,coast:speed,lead:T.clamp((speed-1.6)/3.65,0,1),
   pathDir:dir,reverse,yaw:reverse*Math.PI,dz:dir,vz:dir*speed,openingPose:0,drive:1})
}
const bearing=f=>Math.atan2(f.focus[2]-f.eye[2],f.focus[0]-f.eye[0]);

test('V51 · walk closer, leave a shoulder view at a jog and look farther ahead at speed',()=>{
 for(const dir of [-1,1])for(const aspect of [.39,.46,.61,.78,1.28]){
   const frames=[0,1,2].map(k=>{
     const s=running(34,dir,k),f=camera(s,aspect);
     for(const gait of [.19,.42,.71,.99]){
       const next=camera({...s,gait},aspect);
       assert.deepEqual(next.eye,f.eye);assert.deepEqual(next.focus,f.focus)
     }
     return f
   });
   const [walk,jog,sprint]=frames.map(f=>distance(f.eye,f.hero));
   const [slow,relaxed,fast]=frames.map(f=>dir*dot(sub(f.focus,f.hero),along(34)));
   assert.ok(jog>walk+.36&&sprint>jog+.44);
   assert.ok(relaxed>slow+.18&&fast>relaxed+.08);
   const offset=dir*dot(sub(frames[1].eye,frames[1].hero),across(34));
   if(aspect>1.12)assert.ok(offset>.53);
   if(aspect<=.46)assert.ok(Math.abs(offset)<.13);
   assert.ok(frames.every(f=>f.fov>=60&&f.fov<=64))
 }
});

test('V51 · the camera enters and leaves the far bend without a spike in yaw acceleration',()=>{
 // This join at 156.14 m is unobstructed in both directions. V50 went
 // straight from zero angular speed into the circular part of the track.
 for(const dir of [-1,1])for(const k of [0,1,2])for(const hz of [30,60,120]){
   const s=running(dir>0?151:161,dir,k),input={x:0,z:1};
   let last=camera(s,.46),velocity=0,peak=0,turn=0;
   for(let j=0;j<10*hz/T.speeds[k];j++){
     for(let i=0;i<120/hz;i++)T.navigate(s,1/120,input,quiet);
     const f=camera(s,.46,last,1/hz),point=project(f,f.hero,1,1);
     assert.ok(point.x>.34&&point.x<.66&&point.y>.4&&point.y<.72);
     const rate=T.delta(bearing(f),bearing(last))*hz;
     if(s.z>153&&s.z<159){
       peak=Math.max(peak,Math.abs(rate-velocity)*hz);
       turn+=rate/hz
     }
     velocity=rate;last=f
   }
   assert.ok(-dir*turn>.105);
   assert.ok(peak<[.09,.32,.72][k],`${peak} rad/s², pace ${k} at ${hz} Hz`)
 }
});

test('V51 · short banking inputs ease into the horizon and automatic framing yields to manual views',()=>{
 const s=running(164,1,1),last=camera(s,.46);
 s.bank=.81;
 const a=camera(s,.46,last,1/60);
 assert.ok(a.roll>0&&a.roll<.25*camera(s,.46).roll);
 for(const option of [{photo:true},{gentle:true},{orbit:{...s.orbit,pan:.57}}]){
   const base=camera({...s,...option},.46),coast=camera({...s,...option,coast:0},.46);
   assert.deepEqual(base.eye,coast.eye);assert.deepEqual(base.focus,coast.focus);
   assert.equal(camera({...s,...option},.46,a,1/60).roll,0)
 }
});

test('V51 · portrait keeps the paws and the outside of the brush in frame during diagonal steps',()=>{
 const mesh=new ActorMesh(),joints=new Float32Array(27),w=320,h=740;
 for(const paceId of [0,1,2])for(const x of [-.5,.5]){
   const s=Object.assign(T.create(),{z:120,openingPose:0,paceId});
   for(let i=0;i<170;i++)T.step(s,1/120,{x:0,z:1},quiet);
   let frame;
   for(let i=0;i<36;i++){
     for(let j=0;j<2;j++)T.step(s,1/120,{x:i<14?x:0,z:1},quiet);
     frame=camera(s,w/h,frame,1/60);
     if(![0,5,8,13,16,24,35].includes(i))continue;
     sammy(mesh.clear(),s,frame.body,false,joints);
     for(let v=0;v<mesh.n*12;v+=12){
       const p=project(frame,mesh.v.subarray(v,v+3),w,h);
       assert.ok(p&&p.x>0&&p.x<w&&p.y>0&&p.y<h)
     }
   }
 }
});
