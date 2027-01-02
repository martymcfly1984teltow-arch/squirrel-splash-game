import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {ActorMesh,RenderMesh,INSTANCE_FLOATS,MAT,X,U} from '../dist/mesh.js';
import {sammy} from '../dist/animal.js';

const flat={origin:[0,0,0],x:X,y:U,z:[0,0,-1],air:0,tree:0,scale:1,angle:0,pivot:0,load:0,arcTime:-1};
function rig(detail,props={},mesh=new ActorMesh(24000)){
 const s=Object.assign(T.create(),{openingPose:0,poise:1,time:1.55},props);
 sammy(mesh.clear(),s,flat,detail);
 return mesh
}

test('V39 · the longer sweep of the tail closes at the same pigment and UV along all 23 rings',()=>{
 for(const detail of [false,true])for(const damp of [0,1]){
   const m=rig(detail,{damp,drive:1,poise:0,gait:.28});
   const rings=new Map();
   for(let i=0;i<m.n*12;i+=12){
     if(m.v[i+11]!==MAT.plume)continue;
     const v=m.v[i+10];
     if(!rings.has(v))rings.set(v,[]);
     rings.get(v).push(m.v.subarray(i,i+12))
   }
   assert.equal(rings.size,23);
   for(const ring of rings.values()){
     const first=ring[0],last=ring.at(-1);
     for(let i=0;i<9;i++)assert.ok(Math.abs(last[i]-first[i])<1e-6);
     assert.ok(Math.abs(last[9]-first[9]-1)<1e-6);
     for(let i=1;i<ring.length;i++)assert.ok(ring[i][9]>ring[i-1][9])
   }
   assert.ok(rings.get(1)[0][9]-rings.get(0)[0][9]>.06)
 }
});

test('V39 · both coat presets retain short nap, long guard hairs, red flanks and a pale belly',()=>{
 for(const detail of [false,true]){
   const m=rig(detail,{},new RenderMesh(12000));
   let short=0,long=0,cream=0,red=0,total=0;
   for(const {data,count} of m.locks)for(let i=0;i<count*INSTANCE_FLOATS;i+=INSTANCE_FLOATS){
     const length=data[i+4],h=data[i+3];
     const r=data[i+16],g=data[i+17],b=data[i+18];
     if(length<.017)short++;
     if(length>.045)long++;
     if(h<0&&b>.7*r&&g>.78*r)cream++;
     if(h>0&&b<.25*r&&g<.51*r)red++;
     total++
   }
   assert.ok(short>.15*total&&long>.04*total);
   assert.ok(cream>.24*total&&red>.12*total);
   const guides=m.locks,bones=m.bones.slice();
   rig(detail,{drive:1,poise:0,gait:.39,damp:.75},m);
   assert.equal(guides,m.locks);
   assert.notDeepEqual(bones,m.bones)
 }
});

test('V39 · pale ear rims grade into russet tips without adding geometry to the mobile or full rig',()=>{
 for(const detail of [false,true]){
   const m=rig(detail);
   const parts=m.parts.slice(0,m.used);
   const ears=parts.filter(p=>p.v[11]===MAT.fur);
   assert.equal(ears.length,2);
   for(const {v} of ears){
     const rim=[],tip=[];
     for(let i=0;i<v.length;i+=12){
       if(v[i+11]!==MAT.hair||v[i+10]!==1)continue;
       const ratio=v[i+7]/v[i+6];
       if(v[i+1]<.19)rim.push(ratio);
       if(v[i+1]>.31)tip.push(ratio)
     }
     const mean=values=>values.reduce((sum,n)=>sum+n,0)/values.length;
     assert.ok(rim.length>50&&tip.length>15);
     assert.ok(mean(rim)>mean(tip)+.035)
   }
   assert.ok(m.n+parts.reduce((sum,p)=>sum+p.n,0)<=(detail?46402:23234));
   assert.ok(m.used<=36)
 }
});
