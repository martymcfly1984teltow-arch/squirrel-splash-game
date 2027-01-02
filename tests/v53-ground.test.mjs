import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {ActorMesh,distance,sub,dot} from '../dist/mesh.js';
import {pose} from '../dist/follow.js';
import {sammy} from '../dist/animal.js';
import {jumpMotion,jumpBrush} from '../dist/ground-jump.js';

const mesh=new ActorMesh(24000),noop=()=>{};
function advance(s,z,n=1){
 for(let i=0;i<n;i++)T.navigate(s,1/120,{z,x:0},noop)
}
function jump(id,charge=0){
 const s=Object.assign(T.create(),{paceId:Math.max(0,id),z:34,openingPose:0});
 advance(s,id<0?0:1,120);
 const speed=s.speed;
 assert.ok(T.prepare(s));
 advance(s,0,charge);
 const preview=T.plan(s);
 T.release(s,noop);
 assert.equal(s.groundJump.speed,speed);
 assert.equal(s.bound.duration,preview.duration);
 assert.equal(s.bound.toZ,preview.toZ);
 return s
}
function rig(s){
 const f=pose(s),j=new Float32Array(27);
 sammy(mesh.clear(),s,f,false,j);
 assert.ok(j.every(Number.isFinite));
 const part=k=>j.subarray(k,k+3);
 const feet=[15,18,21,24].map(part),floor=T.elevation(s.z);
 return {j,feet,h:feet.map(p=>p[1]-floor),hip:j[1]-floor,chest:j[4]-floor,
   span:dot(sub(part(18),part(15)),f.z),tail:sub(part(12),part(0))}
}

test('V53 · keep the incoming pace through charging and reach farther across four ground gaits',()=>{
 for(const charge of [0,90]){
   let last=0;
   for(const id of [-1,0,1,2]){
     const s=jump(id,charge),a=s.groundJump;
     assert.ok(Math.abs(a.speed-(T.speeds[id]||0))<.001);
     assert.ok(Math.abs(a.range-(.85+1.58*a.speed/5.25+(charge?2.49-.55*a.speed/5.25:0)))<.001);
     let phase=-1;
     while(s.bound.t<.48){
       const pose=jumpMotion(s);
       assert.ok(pose.phase>phase);phase=pose.phase;advance(s,0)
     }
     const air=rig(s);
     assert.ok(air.span>last+.03,`pace ${id}, span ${air.span} vs ${last}`);
     last=air.span;
     assert.ok(air.h.every(y=>y>s.h+.02));
     assert.deepEqual(air.j,rig(s).j)
   }
 }
});

test('V53 · spring from seated toes, transfer weight from the first wrist to the hind pair, then run on',()=>{
 for(const id of [-1,0,1,2]){
   const s=jump(id),start=rig(s),z=id<0?0:1;
   advance(s,z,2);
   const push=rig(s);
   if(id<0){
     for(const i of [0,2])assert.ok(distance(start.feet[i],push.feet[i])<.009);
     assert.ok(push.h[1]>push.h[0]+.1)
   }
   const first=s.groundJump.lead>0?3:1;
   while(s.bound)advance(s,z);
   const wrist=rig(s);
   assert.ok(Math.abs(wrist.h[first]-.035)<.003);
   assert.ok(wrist.h[4-first]>wrist.h[first]+.003);
   assert.ok(wrist.h[0]>.11&&wrist.h[2]>.11);
   advance(s,z,4);
   const next=rig(s);
   assert.ok(distance(wrist.feet[first],next.feet[first])<.003);
   assert.ok(next.chest<wrist.chest-.014);
   assert.ok(next.h[0]<wrist.h[0]||next.h[2]<wrist.h[2]);
   advance(s,z,6);
   const hind=rig(s);
   assert.ok(hind.h[0]<.041&&hind.h[2]<.041);
   assert.ok(hind.hip<wrist.hip-.018);
   assert.ok(distance(wrist.tail,hind.tail)>.022);
   advance(s,z,40);
   assert.equal(jumpMotion(s),null);
   assert.ok(Math.abs(s.speed-(T.speeds[id]||0))<.005)
 }
});

test('V53 · a travelling tail wave outlasts wrist contact and releases cleanly for the next jump',()=>{
 const s=jump(2,70);
 advance(s,1,10);
 const m=jumpMotion(s);
 assert.ok(Math.abs(jumpBrush(m,.55).rear)>.003);
 assert.equal(jumpBrush(m,1).high,0);
 while(s.bound)advance(s,1);
 const tail=jumpBrush(jumpMotion(s),1);
 advance(s,1,11);
 assert.ok(jumpBrush(jumpMotion(s),1).high>tail.high+.025);
 assert.equal(T.snapshot(s).groundJump,undefined);
 assert.ok(T.prepare(s));assert.equal(jumpMotion(s),null);
 T.cancelCharge(s);assert.equal(jumpMotion(s),null)
});
