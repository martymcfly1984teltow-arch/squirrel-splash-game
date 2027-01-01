import test from 'node:test';
import assert from 'node:assert/strict';
import {ActorMesh,RenderMesh,INSTANCE_FLOATS,Mesh,MAT,X,U,Z} from '../dist/mesh.js';
import {camera} from '../dist/follow.js';
import {moving} from '../dist/moving.js';
import {renderer} from '../dist/renderer.js';
import {levelTextures} from '../dist/light.js';
import * as T from '../dist/trail.js';

function harness(){
 const gpu=new Map(),bound=new Map();
 const counters={indices:0,triangles:0,bytes:0,fixed:0,instances:0};
 const gl=new Proxy({
   drawingBufferWidth:390,drawingBufferHeight:844,
   ARRAY_BUFFER:34962,ELEMENT_ARRAY_BUFFER:34963,STATIC_DRAW:35044,STREAM_DRAW:35040,
   UNSIGNED_SHORT:5123,UNSIGNED_INT:5125,
   createBuffer:()=>({}),getUniformLocation:(p,name)=>name,
   bindBuffer:(target,buffer)=>bound.set(target,buffer),
   deleteBuffer:buffer=>gpu.delete(buffer),
   bufferData(target,data,usage){
     gpu.set(bound.get(target),data.byteLength);
     if(usage===35044)counters.fixed+=data.byteLength;
     else{
       counters.bytes+=data.byteLength;
       if(target===34963)counters.indices++
     }
   },
   drawElements:(kind,n)=>counters.triangles+=n/3,
   drawElementsInstanced:(kind,n,type,offset,count)=>{
     counters.triangles+=count*n/3;
     counters.instances+=count
   },
   uniform4fv:(name,data)=>{if(name==='bones[0]')counters.bytes+=data.byteLength}
 },{get:(o,k)=>o[k]??(()=>true)});
 const draw=renderer(gl,levelTextures,[{vertices:new Uint8Array(),indices:new Uint16Array()}]);
 return (s,m,f=camera(s,390/844))=>{
   for(const k in counters)counters[k]=0;
   draw(f,m,s);
   return {...counters,resident:[...gpu.values()].reduce((a,b)=>a+b,0)}
 }
}

test('Instanced eyes and paws preserve the offline geometry, UVs and inverse-scale normals',()=>{
 const ref=new Mesh(),m=new RenderMesh();
 const args=[[.247,-.164,.052],[.01,.04,.06],0x835619,MAT.eye,8,Z,U,X];
 ref.ell(...args);
 for(let i=0;i<41;i++)m.ell(...args);
 const batch=m.spheres.get(8),a=batch.data.subarray(40*INSTANCE_FLOATS);
 assert.equal(batch.count,41);
 const unit=new Mesh();
 unit.ell([0,0,0],[1,1,1],0xffffff,-1,8);
 const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6);
 for(let j=0;j<unit.n*12;j+=12){
   const p=Array.from(a.subarray(0,3)),n=[0,0,0];
   for(let i=0;i<3;i++)for(let q=0;q<3;q++){
     const axis=a[4+i*4+q],radius=a[7+i*4];
     p[q]+=axis*unit.v[j+i]*radius;
     n[q]+=axis*unit.v[j+i+3]/radius
   }
   for(let q=0;q<3;q++){
     close(ref.v[j+q],p[q]);close(ref.v[j+q+3],n[q]/Math.hypot(...n));
     close(ref.v[j+q+6],a[16+q])
   }
   close(ref.v[j+9],unit.v[j+9]);close(ref.v[j+10],unit.v[j+10]);close(ref.v[j+11],a[3])
 }
 m.clear();assert.equal(batch.count,0)
});

test('The live path keeps triangle counts and targets at both detail levels with smaller steady transfers',()=>{
 const render=harness(),reference=harness(),live=new RenderMesh(24576),ref=new ActorMesh(36864);
 const walk=Object.assign(T.create(),{z:61.5,side:-1,openingPose:0,walk:1,drive:.9,rapid:.45});
 const work=T.atBasket(T.create());Object.assign(work.album,{built:true,pantry:78,delivered:31});
 const view=Object.assign(T.visitor(T.create()),{portrait:true,turntable:.299,zoom:.42});
 const valley=Object.assign(T.journey(T.create(),1),{z:87,walk:1,drive:.9});
 for(const s of [walk,work,view,valley])for(const detail of [true,false]){
   for(let pass=0;pass<2;pass++){
     s.time+=1/60;s.gait+=.017;
     const f=camera(s,390/844),g=camera(s,390/844);
     const targets=moving(live.clear(),s,f,detail);
     assert.deepEqual(targets,moving(ref.clear(),s,g,detail));
     const a=render(s,live,f),b=reference(s,ref,g);
     assert.equal(a.triangles,b.triangles);
     assert.ok(a.instances>10);
     if(pass){
       assert.equal(a.fixed,0);
       assert.ok(a.bytes<b.bytes*.88);
       if(s===walk||s===work)assert.ok(a.bytes<b.bytes*.64)
     }
   }
 }
});

test('The index buffer is reused only while its full topology matches',()=>{
 const draw=harness(),s=T.create(),m=new RenderMesh(65536);
 m.grid(1,1,(u,v)=>m.vertex([u,v,0],Z,0xffffff));
 assert.equal(draw(s,m).indices,1);
 m.v[1]+=.21;assert.equal(draw(s,m).indices,0);
 m.i[m.count-1]=0;assert.equal(draw(s,m).indices,1);
 assert.equal(draw(s,m).indices,0);
 m.n=65536;assert.equal(draw(s,m).indices,1);
 m.n=4;assert.equal(draw(s,m).indices,1)
});

test('Valley buffers stay bounded across the route, survive a boundary turn and release on leaving',()=>{
 const draw=harness(),m=new RenderMesh(),s=T.journey(T.create(),1);
 let peak=0;
 for(let z=0;z<=168;z+=2){
   s.z=z;
   const frame=draw(s,m);
   peak=Math.max(peak,frame.resident);
   assert.ok(frame.triangles>2)
 }
 assert.ok(peak<2700000,'cached valley bytes '+peak);
 for(const z of [77.95,78.05,77.95,78.05]){
   s.z=z;draw(s,m)
 }
 s.z=77.95;assert.equal(draw(s,m).fixed,0);
 assert.ok(draw(T.create(),m).resident<512)
});
