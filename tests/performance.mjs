// Run from the project root. Compare the same camera and path across releases.
// This measures JS work and the bytes submitted to WebGL, not device FPS.
import {performance} from 'node:perf_hooks';
import * as T from '../dist/trail.js';
import {camera} from '../dist/follow.js';
import {RenderMesh} from '../dist/mesh.js';
import {moving} from '../dist/moving.js';
import {renderer} from '../dist/renderer.js';
import {levelTextures} from '../dist/light.js';
let stream=0,constant=0,calls=0;
const gl=new Proxy({
 drawingBufferWidth:390,drawingBufferHeight:844,STATIC_DRAW:35044,STREAM_DRAW:35040,
 UNSIGNED_SHORT:5123,UNSIGNED_INT:5125,ARRAY_BUFFER:34962,ELEMENT_ARRAY_BUFFER:34963,
 createVertexArray:()=>({}),createBuffer:()=>({}),getUniformLocation:(p,n)=>n,
 bufferData:(target,bytes,kind)=>{if(kind===35040)stream+=bytes.byteLength;else constant+=bytes.byteLength},
 drawElements:()=>{calls++},
 drawElementsInstanced:()=>{calls++},
 uniform4fv:(n,data)=>{if(n==='bones[0]')stream+=data.byteLength}
},{get:(o,k)=>o[k]??(()=>true)});
const m=new RenderMesh(24576);
const render=renderer(gl,levelTextures);
console.log('Static buffers (bytes)',constant);
for(const detail of [true,false]){
 const walk=Object.assign(T.create(),{z:61.5,side:-1,openingPose:0,walk:1,drive:.9,rapid:.45});
 const bench=T.atBasket(T.create());bench.album.pantry=78;bench.album.built=true;bench.album.delivered=31;
 const view=Object.assign(T.visitor(T.create()),{portrait:true,turntable:.299,zoom:.42});
 const valley=Object.assign(T.journey(T.create(),1),{z:87,walk:1,drive:.9});
 for(const [scene,s] of Object.entries({walk,bench,view,valley})){
   const samples=[],bytes=[],draws=[];
   let f;
   for(let i=0;i<180;i++){
     stream=calls=0;
     s.time=i/60;s.gait=i*.055;if(s.portrait)s.turntable=i*.024;
     const begin=performance.now();
     f=camera(s,390/844,f,1/60);
     moving(m.clear(),s,f,detail);render(f,m,s);
     const elapsed=performance.now()-begin;
     if(i>=40){samples.push(elapsed);bytes.push(stream);draws.push(calls)}
   }
   samples.sort((a,b)=>a-b);
   const mean=a=>Math.round(a.reduce((x,y)=>x+y)/a.length);
   console.log(detail?'fine':'compact',scene,'median',samples[70].toFixed(2),'p90',samples[126].toFixed(2),'ms','bytes',mean(bytes),'draws',mean(draws));
 }
}
