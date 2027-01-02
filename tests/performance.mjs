// Run from the project root. Pass another checkout, e.g.
// node tests/performance.mjs ../v37, to run the same benchmark there.
// This measures JS work and the bytes submitted to WebGL, not device FPS.
import {performance} from 'node:perf_hooks';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const check=process.argv.includes('--check');
const other=process.argv.slice(2).find(arg=>arg!=='--check');
const dist=other?pathToFileURL(resolve(other,'dist')+'/'):new URL('../dist/',import.meta.url);
// The amount of geometry is reproducible even on a busy CI runner. Leave
// roughly 10% headroom on the V40 measurements. Timings are advisory.
const limits={walk:[290000,214000],jump:[237000,166000],bench:[269000,211000],
 view:[213000,153000],valley:[267000,209000],windfall:[290000,214000],grasp:[245000,180000]};
const [T,{camera},{RenderMesh},{moving},{renderer},{levelTextures}]=await Promise.all(
 ['trail','follow','mesh','moving','renderer','light'].map(name=>import(new URL(name+'.js',dist))));
let stream=0,constant=0,calls=0;
const gl=new Proxy({
 drawingBufferWidth:390,drawingBufferHeight:844,STATIC_DRAW:35044,STREAM_DRAW:35040,
 UNSIGNED_SHORT:5123,UNSIGNED_INT:5125,ARRAY_BUFFER:34962,ELEMENT_ARRAY_BUFFER:34963,
 createVertexArray:()=>({}),createBuffer:()=>({}),getUniformLocation:(p,n)=>n,
 bufferData:(target,bytes,kind)=>{if(kind===35040)stream+=bytes.byteLength;else constant+=bytes.byteLength},
 drawElements:()=>{calls++},
 drawElementsInstanced:()=>{calls++},
 uniform4fv:(n,data)=>{if(n==='bones[0]'||n==='skin[0]')stream+=data.byteLength}
},{get:(o,k)=>o[k]??(()=>true)});
const m=new RenderMesh(12288);
const render=renderer(gl,levelTextures);
console.log('Static buffers (bytes)',constant);
for(const detail of [true,false]){
 const walk=Object.assign(T.create(),{z:61.5,side:-1,openingPose:0,walk:1,drive:.9,rapid:.45});
 const bench=T.atBasket(T.create());bench.album.pantry=78;bench.album.built=true;bench.album.delivered=31;
 const view=Object.assign(T.visitor(T.create()),{portrait:true,turntable:.299,zoom:.42});
 const valley=Object.assign(T.journey(T.create(),1),{z:87,walk:1,drive:.9});
 const tree=T.trees[0],neutral={x:0,z:0},silent=()=>{};
 const jump=T.create({v:1,realm:'wild',z:tree.z,x:tree.x,side:tree.side,mode:'top',tree:tree.id,band:2,alt:12,found:[]});
 const windfall=T.LOG?T.create({v:1,realm:'wild',z:T.LOG.cut-.55,x:T.LOG.x,mode:'log',axe:true,found:[]}):null;
 const oak=T.trees[7],grasp=T.catchHeight?T.create({v:1,length:T.LENGTH,realm:'wild',mode:'climb',
   tree:oak.id,z:oak.z,x:oak.x,side:oak.side,alt:7.1,azimuth:.72,found:[]}):null;
 for(const [scene,s] of Object.entries({walk,jump,bench,view,valley,...(windfall?{windfall}:{}),...(grasp?{grasp}:{})})){
   const samples=[],bytes=[],draws=[];
   let f;
   for(let i=0;i<180;i++){
     stream=calls=0;
     if(s===grasp){
       if(i===22||i===120)T.action(s,'grasp',silent);
       if(i===94&&Math.abs(s.wrap)!==Math.PI)throw Error('Missing upside-down grip');
       const input=i>=94&&i<118?{x:0,z:1}:neutral;
       for(let j=0;j<2;j++)T.step(s,1/120,input,silent)
     }else if(s===windfall){
       if(i===41)T.action(s,'act',silent);
       if(i===120)T.action(s,'jump',silent);
       for(let j=0;j<2;j++)T.step(s,1/120,neutral,silent)
     }else if(s===jump){
       if(i===40&&!T.jumpTo(s,1,silent))throw Error('Branch crossing unavailable');
       // Include the complete push-off, flight and first paw contact in
       // the sample. The fixed simulation itself is outside the timer.
       for(let j=0;j<2;j++)T.step(s,1/120,neutral,silent)
     }else{
       s.time=i/60;s.gait=i*.055;if(s.portrait)s.turntable=i*.024
     }
     const begin=performance.now();
     f=camera(s,390/844,f,1/60);
     moving(m.clear(),s,f,detail);render(f,m,s);
     const elapsed=performance.now()-begin;
     if(i>=40){samples.push(elapsed);bytes.push(stream);draws.push(calls)}
   }
   samples.sort((a,b)=>a-b);
   const mean=a=>Math.round(a.reduce((x,y)=>x+y)/a.length);
   if(check){
     const cap=limits[scene][detail?0:1];
     if(!Number.isFinite(mean(bytes))||mean(bytes)<=0||mean(bytes)>cap){
       console.error(scene,detail?'fine':'compact','expected 1–'+cap+' dynamic bytes/frame, got',mean(bytes));
       process.exitCode=1
     }
   }
   console.log(detail?'fine':'compact',scene,'median',samples[70].toFixed(2),'p90',samples[126].toFixed(2),'ms','bytes',mean(bytes),'draws',mean(draws));
 }
}
