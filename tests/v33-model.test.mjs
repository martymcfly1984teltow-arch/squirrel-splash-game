import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {camera} from '../dist/follow.js';
import {MAT,ActorMesh,distance} from '../dist/mesh.js';
import {sammy,brushWave} from '../dist/animal.js';

function portrait(detail,properties={}){
 const s=Object.assign(T.visitor(T.create()),{time:1.65,turntable:.299,zoom:1,portrait:true,closeUp:true},properties);
 const m=new ActorMesh(48000),body=camera(s,.46).body;
 sammy(m,s,body,detail);
 return {m,size:body.scale}
}
function crest({m,size}){
 const points=[];
 for(let i=0;i<12*m.n;i+=12){
   if(m.v[i+11]===MAT.plume&&m.v[i+10]===.5)points.push(m.v.subarray(i,i+3))
 }
 let width=0;
 for(const p of points)for(const q of points)width=Math.max(width,distance(p,q));
 return width/size
}

test('The brush retains its volume on both rigs and clumps after a swim',()=>{
 for(const detail of [false,true]){
   const dry=crest(portrait(detail)),wet=crest(portrait(detail,{damp:1}));
   assert.ok(dry>.56&&dry<.61);
   assert.ok(wet<.84*dry&&wet>.78*dry)
 }
});

test('The base stays planted while a stride and a landing travel down the brush',()=>{
 const still=wave=>Object.values(wave).every(n=>n===0);
 for(let i=0;i<48;i++){
   const phase=2*Math.PI*i/48;
   assert.ok(still(brushWave(0,phase,1,.161,1)));
   assert.ok(still(brushWave(i/47,phase,0,.33,0)));
   const a=brushWave(1,phase,1,1,0),b=brushWave(1,phase+2*Math.PI,1,1,0);
   assert.ok(Math.abs(a.side-b.side)+Math.abs(a.lift-b.lift)<1e-8)
 }
 const impact=(position,time)=>brushWave(position,0,0,time,1);
 assert.ok(impact(.52,.17).side>.005);
 assert.ok(still(impact(1,.17)));
 assert.ok(impact(1,.33).lift<-.05);
 assert.ok(impact(1,.51).lift>0);
 assert.ok(still(impact(1,.69)))
});

test('The crown stays inside the copper patch and both eyes sample the reference iris',()=>{
 for(const detail of [false,true]){
   const {m}=portrait(detail);
   const face=m.parts.slice(0,m.used).find(p=>p.v[11]===MAT.cheek);
   let wisps=0;
   for(let i=0;i<face.n*12;i+=12){
     const u=face.v[i+9],v=face.v[i+10],kind=face.v[i+11];
     if(kind===MAT.cheek&&face.v[i+1]>.145)assert.ok(v>=338&&u>540&&u<780);
     if(kind===MAT.hair&&u===2.5&&v===1)wisps++
   }
   assert.ok(wisps>(detail?1100:500));
   let iris=0;
   for(let i=0;i<12*m.n;i+=12)if(m.v[i+11]===MAT.eye){
     const u=m.v[i+9],v=m.v[i+10];
     if(Math.hypot(u-614,v-507)<36)iris++
   }
   assert.ok(iris>(detail?100:38))
 }
});
