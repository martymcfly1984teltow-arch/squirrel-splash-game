import test from 'node:test';
import assert from 'node:assert/strict';
import {Worker} from 'node:worker_threads';
import * as T from '../dist/trail.js';
import {sammy} from '../dist/animal.js';
import {camera} from '../dist/follow.js';
import {forest} from '../dist/forest.js';
import {packStatic} from '../dist/static-mesh.js';
import {ActorMesh,Mesh,MAX_JOINTS,MAT,COPPER,rgb} from '../dist/mesh.js';
import {moving} from '../dist/moving.js';
import {renderer} from '../dist/renderer.js';
import {levelTextures} from '../dist/light.js';

test('Background terrain matches the local fallback in section order, bounds, vertices and indices',async t=>{
 const url=new URL('../dist/forest-worker.js',import.meta.url);
 const script=`import {parentPort} from 'node:worker_threads';
   globalThis.self={postMessage:(data,transfer)=>parentPort.postMessage(data,transfer)};
   await import(${JSON.stringify(url.href)});`;
 const worker=new Worker(new URL('data:text/javascript,'+encodeURIComponent(script)));
 t.after(()=>worker.terminate());
 const chunks=[];
 await new Promise((resolve,reject)=>{
   worker.on('message',chunk=>{if(chunk)chunks.push(chunk);else resolve()});
   worker.on('error',reject);
   worker.on('exit',()=>reject(Error('missing end of terrain')))
 });
 assert.ok(chunks.length>20);
 let j=0;
 forest(({m,...expected})=>{
   const {vertices,indices,...actual}=chunks[j++];
   assert.deepEqual(actual,expected);
   assert.ok(Buffer.from(vertices.buffer).equals(Buffer.from(packStatic(m).buffer)));
   assert.equal(indices.length,m.count);
   assert.ok(indices.every((value,i)=>value===m.i[i]))
 });
 assert.equal(j,chunks.length);
 const sizes=[],gl=new Proxy({bufferData:(target,data)=>sizes.push(data.byteLength)},
   {get:(o,k)=>o[k]??(()=>true)});
 const bytes=chunks.flatMap(c=>[c.vertices.byteLength,c.indices.byteLength]);
 renderer(gl,levelTextures,chunks);
 assert.deepEqual(sizes,bytes);assert.equal(chunks.length,0)
});

test('Bind-space batches preserve every vertex and triangle in both coat presets',()=>{
 const state=Object.assign(T.create(),{z:61.5,side:-1,openingPose:0,drive:.8,gait:.31});
 const cpu=new Mesh(56000),gpu=new ActorMesh(36000);
 const pose=camera(state,.46).body;
 for(const detail of [true,false]){
   const parts=[];
   cpu.joint=function(...args){parts.push(this.n);this.place(...args)};
   sammy(cpu.clear(),state,pose,detail);
   sammy(gpu.clear(),state,pose,detail);
   const local=gpu.bindPose();
   assert.ok(gpu.used>22&&gpu.used<MAX_JOINTS);
   assert.equal(gpu.used,parts.length);
   assert.equal(gpu.n+local.n,cpu.n);
   assert.equal(gpu.count+local.count,cpu.count);
   const b=gpu.bones;
   let first=0,worst=0;
   for(let j=0;j<gpu.used;j++){
     const origin=parts[j],q=j*16;
     for(let k=0;k<gpu.parts[j].n;k++){
       const a=12*(first+k),d=12*(origin+k),p=local.v;
       assert.equal(p[a+11],cpu.v[d+11]+64*(j+1));
       for(let v=0;v<6;v++){
         const axis=v%3,start=a+v-axis;
         let value=p[start]*b[q+axis]+p[start+1]*b[q+4+axis]+p[start+2]*b[q+8+axis];
         if(v<3)value=value*b[q+15]+b[q+12+axis];
         worst=Math.max(worst,Math.abs(value-cpu.v[d+v]))
       }
     }
     first+=gpu.parts[j].n
   }
   assert.ok(worst<.00001);
   assert.ok(local.triangles().every(i=>i<local.n));
   assert.equal(gpu.clear().used,0)
 }
});

test('A walk reuses the uploaded coat across frames and changes of detail',()=>{
 let fixed=0,stream=0;
 const gl=new Proxy({STATIC_DRAW:35044,STREAM_DRAW:35040,drawingBufferWidth:390,drawingBufferHeight:844,
   bufferData:(t,bytes,hint)=>{if(hint===35044)fixed++;else stream+=bytes.byteLength}},
   {get:(o,k)=>o[k]??(()=>true)});
 const render=renderer(gl,levelTextures);
 const s=Object.assign(T.create(),{z:61.5,side:-1,openingPose:0,drive:.92});
 const m=new ActorMesh(36000);
 for(const [detail,first] of [[true,true],[true,false],[false,true],[false,false],[true,false]]){
   s.time+=.1;s.gait+=.1;fixed=stream=0;
   const f=camera(s,.46);
   moving(m.clear(),s,f,detail);render(f,m,s);
   assert.equal(fixed,first?2:0);
   assert.ok(stream>0&&stream+m.bones.byteLength<(detail?1600000:1050000))
 }
});

test('Head, sleeves and back share copper guard hairs and a distinct pale bib',()=>{
 const s=T.visitor(T.create()),m=new ActorMesh();
 s.portrait=true;
 sammy(m,s,camera(s,.46).body);
 const copper=rgb(COPPER);
 let guard=0,cream=0;
 for(let i=0;i<m.n*12;i+=12){
   if(m.v[i+11]!==MAT.fur)continue;
   const r=m.v[i+6],g=m.v[i+7],b=m.v[i+8];
   if(Math.abs(g/r-copper[1]/copper[0])<.001&&Math.abs(b/r-copper[2]/copper[0])<.001)guard++;
   if(g>.78&&b>.6)cream++
 }
 assert.ok(guard>1000&&cream>10);
 for(const patch of m.parts.slice(23)){
   const p=patch.v;
   if(p[7]>.72*p[6])continue;
   assert.ok(Math.abs(p[7]/p[6]-copper[1]/copper[0])<.001)
 }
});

test('The stretched leap follows the arc with a raised tail and gathers the feet for landing',()=>{
 const s=Object.assign(T.create(),{z:63,side:-1,openingPose:0}),m=new Mesh();
 const pose={...camera(s,.46).body,origin:[0,0,0],x:[1,0,0],y:[0,1,0],z:[0,0,-1],angle:0,scale:1};
 const sample=t=>{
   const joints=new Float32Array(27);
   sammy(m.clear(),s,{...pose,air:1,arcTime:t},true,joints);return joints
 };
 const apex=sample(.46),gather=sample(.81);
 assert.ok(apex[17]-apex[20]>1.45&&apex[23]-apex[26]>1.45);
 assert.ok(apex[10]>apex[13]+.12);
 assert.ok(gather[17]-gather[20]<.8&&gather[23]-gather[26]<.8)
});

test('Portrait rotation follows the reference, pauses on zoom and respects reduced motion',()=>{
 for(const hz of [30,60,120]){
   const run=T.create(),p=T.visitor(run),before=T.snapshot(run);
   p.portrait=true;
   for(let j=0;j<8*hz;j++)T.visit(run,p,1/hz);
   assert.ok(p.turntable>6.25&&p.turntable<6.8);
   const angle=p.turntable;
   p.closeUp=true;T.visit(run,p,.05);assert.equal(p.turntable,angle);
   p.closeUp=false;p.gentle=true;T.visit(run,p,.05);assert.equal(p.turntable,angle);
   assert.deepEqual(T.snapshot(run),before)
 }
});
