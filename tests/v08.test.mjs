import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {textures,samplers} from '../dist/light.js';
import {sammy} from '../dist/animal.js';
import {Mesh,MAT} from '../dist/mesh.js';
import {camera,project} from '../dist/follow.js';
import {sheets,near} from '../dist/turn.js';
import * as T from '../dist/trail.js';

function portrait(){
 const s=T.visitor(T.create());
 return Object.assign(s,{portrait:true,turntable:.299,time:1.65,closeUp:true,zoom:1})
}

test('The reference stays attached to the cheeks and eyes as the head turns, in both detail modes',async()=>{
 const ref=textures[samplers.indexOf('sammyMap')];
 assert.ok(ref);
 const bytes=await readFile(new URL('../dist/'+ref,import.meta.url));
 assert.equal(bytes.readUInt16BE(0),0xffd8);
 const m=new Mesh(48000),s=portrait();
 for(const detail of [false,true]){
   for(const a of [0,.9,2,Math.PI,4,5]){
     s.turntable=a;
     sammy(m.clear(),s,camera(s,.46).body,detail);
     const counts=new Map();
     for(let i=0;i<12*m.n;i+=12){
       const mat=m.v[i+11];
       if(![MAT.cheek,MAT.eye,MAT.coat,MAT.plume].includes(mat))continue;
       const u=m.v[i+9],v=m.v[i+10];
       counts.set(mat,(counts.get(mat)||0)+1);
       assert.ok(u>=0&&u<=1254&&v>=0&&v<=1254);
       if(mat===MAT.eye)assert.ok(u>526&&u<672&&v>450&&v<575)
     }
     assert.equal(counts.size,4);
     assert.ok(counts.get(MAT.cheek)>850);
     assert.ok(counts.get(MAT.eye)>230);
     assert.ok(m.n<(detail?47000:24000))
   }
 }
});

test('The close-up aligns via the shorter arc, stops turning and respects manual rotation',()=>{
 const s=T.create(),v=portrait(),before=T.snapshot(s);
 v.frameFace=true;v.turntable=T.TAU-.26;v.zoom=0;
 T.visit(s,v,1/60);
 assert.ok(v.turntable>T.TAU-.26&&v.turntable<T.TAU);
 for(let i=0;i<120;i++)T.visit(s,v,1/60);
 assert.ok(v.zoom>.999&&Math.abs(v.turntable-T.TAU-.299)<1e-6);
 v.frameFace=false;v.turntable=1.27;
 for(let i=0;i<150;i++)T.visit(s,v,1/60);
 assert.equal(v.turntable,1.27);
 v.closeUp=false;T.visit(s,v,.01);
 assert.ok(v.turntable>1.27);
 assert.deepEqual(T.snapshot(s),before)
});

test('Eyes stay inside the phone viewport and eyelids close without moving the head',()=>{
 const m=new Mesh(48000),s=portrait();
 for(const [w,h] of [[320,740],[390,844],[360,800],[430,932],[540,900]]){
   const f=camera(s,w/h);
   const bounds=blink=>{
     const joints=new Float32Array(27);
     sammy(m.clear(),s,{...f.body,blink},true,joints);
     let minX=w,maxX=0,low=0,high=h;
     for(let j=0;j<12*m.n;j+=12){
       if(m.v[j+11]!==MAT.eye)continue;
       const p=project(f,m.v.subarray(j,j+3),w,h);
       minX=Math.min(minX,p.x);maxX=Math.max(maxX,p.x);
       low=Math.max(low,p.y);high=Math.min(high,p.y)
     }
     assert.ok(minX>0&&maxX<w&&high>.2*h&&low<.7*h);
     return {height:low-high,span:maxX-minX,head:joints.slice(6,9)}
   };
   const open=bounds(0),closed=bounds(1);
   assert.ok(open.span>w*.31&&closed.height<.68*open.height);
   assert.deepEqual(open.head,closed.head)
 }
});

test('High-resolution Canvas blink frames have an identical anchor and valid WebP bounds',async()=>{
 assert.equal(near.length,3);
 for(const [page,x,y,w,h,dx,dy] of near){
   assert.deepEqual([w,h,dx,dy],near[0].slice(3));
   const [key,W,H]=sheets[page];
   assert.ok(w>600&&h>740&&x>0&&y>0&&x+w<W&&y+h<H);
   const data=await readFile(new URL('../dist/'+key,import.meta.url));
   assert.equal(data.toString('ascii',8,12),'WEBP');assert.ok(data.length<800000)
 }
});
