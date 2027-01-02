import test from 'node:test';
import assert from 'node:assert/strict';
import {ActorMesh,MAT,add,cross,distance,U} from '../dist/mesh.js';
import {camera} from '../dist/follow.js';
import {sammy} from '../dist/animal.js';
import * as T from '../dist/trail.js';

test('V35 · groomed patches retain no scratch capacity and stay bound while eyes and coat move',()=>{
 const s=Object.assign(T.create(),{z:61.5,side:-1,openingPose:0,walk:1,drive:.9,rapid:.45});
 const m=new ActorMesh(24000);
 for(const detail of [true,false]){
   sammy(m.clear(),s,camera(s,.46).body,detail);
   const parts=m.parts.slice(0,m.used);
   let bytes=0;
   for(const p of new Set(parts)){
     assert.equal(p.v.buffer.byteLength,p.n*12*4);
     assert.equal(p.i.buffer.byteLength,p.count*2);
     assert.ok(p.i.every(i=>i<p.n));
     bytes+=p.v.byteLength+p.i.byteLength
   }
   assert.ok(bytes<(detail?1620000:760000));
   assert.ok(m.vertices().byteLength+m.triangles().byteLength<(detail?700000:440000));
   const skull=parts.find(p=>p.v[11]===MAT.cheek);
   assert.ok(skull&&parts.some(p=>p.v.some((v,i)=>i%12===11&&v===MAT.coat)));
   const before=m.vertices().slice();
   s.time+=.3;s.gait+=.33;
   sammy(m.clear(),s,{...camera(s,.46).body,blink:1},detail);
   assert.ok(parts.every((part,i)=>part===m.parts[i]));
   assert.notDeepEqual(before,m.vertices());
   assert.ok(m.vertices().every(Number.isFinite))
 }
});

// Each groomed sleeve runs from its local z=0 to z=1. Read the actual
// transformed endpoints so the test also catches fur missing a wrist.
function measure(s,detail,yaw=0,pose={}){
 const z=[Math.sin(yaw),0,-Math.cos(yaw)],x=cross(z,U);
 const m=new ActorMesh(24000),paws=new Float32Array(27);
 sammy(m,s,{origin:[0,0,0],x,y:U,z,angle:0,air:0,arcTime:-1,tree:0,
   load:0,scale:1,pivot:0,...pose},detail,paws);
 const parts=m.parts.slice(0,m.used).map((_,i)=>{
   const matrix=m.bones.subarray(16*i,16*i+16),start=matrix.slice(12,15);
   return {start,end:add(start,matrix.slice(8,11),matrix[15])}
 });
 return [18,24].map(offset=>{
   const foot=paws.slice(offset,offset+3);
   const index=parts.findIndex(p=>distance(p.end,foot)<.00001);
   assert.ok(index>0);
   const arm=parts[index-1],wrist=parts[index];
   assert.ok(distance(arm.end,wrist.start)<.00001);
   return {root:arm.start,elbow:wrist.start,foot,
     length:distance(arm.start,wrist.start)+distance(wrist.start,foot)}
 })
}

test('V35 / V53 · resting paws stay at chest height through a turn and relax against the bib at home',()=>{
 const s=Object.assign(T.visitor(T.create()),{time:1.55,portrait:true});
 for(const detail of [true,false])for(let i=0;i<8;i++){
   s.time=1.55+i*.23;
   const arms=measure(s,detail,i*Math.PI/4);
   for(const {root,elbow,foot,length} of arms){
     assert.ok(length>.265&&length<.315,length);
     assert.ok(foot[1]>.37&&foot[1]<.43);
     assert.ok(elbow[1]<foot[1]&&root[1]-elbow[1]>.11)
   }
   assert.ok(distance(arms[0].foot,arms[1].foot)>.145);
 }
 const [left,right]=measure({...s,atHearth:true,portrait:false},true);
 assert.ok(left.foot[0]<-.07&&right.foot[0]>.07);
 for(const {foot,elbow,length} of [left,right]){
   assert.ok(length>.265&&length<.315);
   assert.ok(elbow[1]<foot[1]);
   assert.ok(distance(foot,[Math.sign(foot[0])*.08,.405,-.188])<.025)
 }
});

test('V35 · short forelegs extend in the leap and retain ground and climbing contacts',()=>{
 const s=Object.assign(T.create(),{time:1.55,openingPose:0,poise:0,drive:1});
 for(let i=0;i<12;i++){
   s.gait=i/12;
   for(const {length,foot} of measure(s,false)){
     assert.ok(length<.39,length);assert.ok(foot[1]>=.033)
   }
   for(const {length} of measure({...s,mode:'climb',rise:1},false,0,{tree:1})){
     assert.ok(length<.4,length)
   }
   for(const {length,foot} of measure(s,true,0,{air:1,arcTime:.36+i*.016})){
     assert.ok(length>.34&&length<.44,length);
     assert.ok(foot[2]<-.81&&foot[2]>-.90)
   }
 }
});
