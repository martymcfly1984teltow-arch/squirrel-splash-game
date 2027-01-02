import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {Mesh,RenderMesh,U} from '../dist/mesh.js';
import {camera} from '../dist/follow.js';
import {renderer} from '../dist/renderer.js';
import {levelTextures} from '../dist/light.js';
import {meadow} from '../dist/moving.js';
import {track,nectar} from '../dist/forest.js';

test('V40 · moving attributes keep their full precision and only changed pigments cross the bus',()=>{
 let active,bound,bytes=0;
 // Capture the VAO, including which buffer was bound when each pointer
 // was set. Reconstruct the vertex attributes like a draw would.
 const gl=new Proxy({
   ARRAY_BUFFER:34962,STREAM_DRAW:35040,STATIC_DRAW:35044,FLOAT:5126,
   UNSIGNED_SHORT:5123,drawingBufferWidth:390,drawingBufferHeight:844,
   createVertexArray:()=>[],bindVertexArray:vao=>active=vao,
   createBuffer:()=>({}),bindBuffer:(target,b)=>{if(target===34962)bound=b},
   vertexAttribPointer(j,size,type,norm,stride,offset){
     active[j]={buffer:bound,size,type,norm,stride,offset}
   },
   bufferData(target,data,hint){
     if(target!==34962)return;
     bound.data=data.slice();
     if(hint===35040)bytes+=data.byteLength
   },
   drawElements(mode,count){
     if(!count)return;
     assert.equal(count,m.count);
     for(let i=0;i<4;i++){
       const {buffer,size,type,norm,stride,offset}=active[i];
       assert.deepEqual([size,type,norm],[3,5126,false]);
       for(let j=0;j<m.n;j++)for(let k=0;k<3;k++){
         assert.equal(buffer.data[(j*stride+offset)/4+k],m.v[j*12+i*3+k]);
       }
     }
   }
 },{get:(o,k)=>o[k]??(()=>true)});
 const draw=renderer(gl,levelTextures,[{vertices:new Uint8Array(),indices:new Uint16Array()}]);
 const m=new RenderMesh(2),s=T.create(),f=camera(s,.46);
 const frame=expected=>{bytes=0;draw(f,m,s);assert.equal(bytes,m.n*expected)};
 const fill=w=>m.clear().grid(w,2,(u,v)=>m.vertex([u,v,1.17],U,[.38,1.047,v],u,921.689+v,18));
 fill(1);frame(48);
 m.v[0]=.155;m.v[9]=612.136;m.v[11]=22;frame(36);
 m.v[m.n*12-4]=.961;frame(48);frame(36);
 fill(180);frame(48);frame(36);
 fill(1);frame(48);frame(36)
});

test('V40 · batches preserve quad winding and all angular shades when buffers grow',()=>{
 const m=new Mesh(1);
 m.vertex([0,0,0],U,0);
 m.grid(3,2,(u,v)=>m.vertex([u,v,0],U,0));
 const indices=[];
 for(const a of [1,2,3,5,6,7])indices.push(a,a+1,a+4,a+1,a+5,a+4);
 assert.deepEqual([...m.triangles()],indices);
 const path=[[1,0,1],[1,1,1],[2,2,1]],radii=[1,1,.5];
 let visits=0;
 m.tube(path,radii,j=>{visits++;return [j,.5,1]},12,8);
 assert.equal(visits,path.length);
 const first=m.n;
 m.tube(path,radii,(j,u)=>[j,u,1],12,8);
 for(let j=0;j<3;j++)for(let i=0;i<=8;i++){
   const offset=(first+j*9+i)*12;
   assert.equal(m.v[offset+6],j);assert.equal(m.v[offset+7],i/8)
 }
});

test('V40 · cached flight paths match both forks and both levels of the crossing',()=>{
 const s=T.create();
 let checked=0;
 for(const z of [0,T.UNDER,T.OVER,T.FORK+14,T.JOIN-12,T.LENGTH-1]){
   for(const side of [-1,1]){
     s.time=z*.271;
     const eye=track(z,0,side,5);
     const seen=meadow(s,eye);
     const ids=[];
     for(let j=0;j*2.95+.7<T.LENGTH;j++){
       const station=j*2.95+.7;
       if(T.dens.some(o=>station>=o.z&&station<=o.end))continue;
       const branch=station>T.FORK&&station<T.JOIN?(j%2?1:-1):0;
       const q=track(station,1.19*Math.sin(j*9+s.time*.94),branch,.68+.31*Math.sin(j+s.time*1.12));
       const range=Math.hypot(...q.map((v,k)=>v-eye[k]));
       if(range>9)continue;
       ids.push(j);
       if(range>3.45&&!nectar.some(o=>o.index===j)){
         assert.deepEqual(seen.find(o=>o.j===j)?.q,q);checked++
       }
     }
     assert.deepEqual(seen.map(o=>o.j),ids)
   }
 }
 assert.ok(checked>12)
});
