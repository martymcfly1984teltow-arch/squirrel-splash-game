import test from 'node:test';
import assert from 'node:assert/strict';
import {frames,sheets} from '../dist/river-poses.js';
import {valleyTrail} from '../dist/valley-canvas.js';
import * as T from '../dist/trail.js';
import * as V from '../dist/valley.js';
import {ridgeCamera} from '../dist/expedition.js';
import {MAT,ActorMesh} from '../dist/mesh.js';
import {sammy} from '../dist/animal.js';
function pose(v={},time=0){
 const s=T.journey(T.create(),1);
 Object.assign(s.valley,v);
 Object.assign(s,{time,z:v.swing!=null?71:24,h:v.swing!=null?-1.482:0,x:0,dx:0,dz:1,drive:.72});
 const m=new ActorMesh(48000),b=ridgeCamera(s,.5).body;
 const joints=new Float32Array(27);
 sammy(m,s,b,true,joints);
 return {m,b,joints,s}
}
function groom(part){
 let high=0,longest=0,count=0;
 const {v,n}=part;
 for(let i=24;i<12*n;i+=12){
   if(v[i+11]!==MAT.hair||v[i+10]!==1)continue;
   high=Math.max(high,v[i+1]);
   longest=Math.max(longest,Math.hypot(...[0,1,2].map(j=>v[i+j]-(v[i+j-24]+v[i+j-12])/2)));
   count++
 }
 return {high,longest,count}
}

test('Compact cheek nap and short ear tufts keep the face outline clear',()=>{
 const {m}=pose();
 const cheek=groom(m.parts.find(p=>p.v[11]===MAT.cheek));
 assert.ok(cheek.count>1500&&cheek.longest>.018&&cheek.longest<.036);
 const ears=m.parts.filter(p=>p.v[11]===MAT.fur).map(groom);
 assert.equal(ears.length,2);
 for(const ear of ears)assert.ok(ear.high>.318&&ear.high<.338);
 assert.ok(pose({wet:1}).m.n>m.n,'beads appear only when wet')
});

test('Alternating forepaws, dipped snout and both paws touching the swinging vine',()=>{
 const a=pose({swim:true},.83).joints,b=pose({swim:true},.83+Math.PI/8.6).joints;
 assert.ok((a[20]-a[26])*(b[20]-b[26])<-.02);
 assert.ok(pose({swim:true,dive:1},.83).joints[7]<a[7]-.04);
 const {s,joints}=pose({swing:.5,dir:1},.83);
 const {end}=V.vine(s);
 for(const i of [18,24]){
   const d=Math.hypot(...end.map((v,k)=>v-joints[i+k]));
   assert.ok(d<.065,'paw must grip the vine')
 }
});

test('River atlas covers swimming, swinging and shaking without clipped frames',()=>{
 assert.equal(frames.length,8*8+16+2*12);
 for(const [id,x,y,w,h,dx,dy] of frames){
   const [,W,H]=sheets[id];
   assert.ok(x>0&&y>0&&x+w<W&&y+h<H);
   assert.ok(Math.min(w,h)>24&&isFinite(dx+dy))
 }
});

test('Valley fallback projects the entire trail and exposes touch controls for switches and loot',()=>{
 const noop=()=>{},gradient=()=>({addColorStop:noop});
 const sprite={width:1254,height:1254,naturalWidth:1254,complete:true};
 const img=new Proxy({},{get:()=>sprite}),offers=new Set();
 const tools={line:noop,tri:noop,material:()=>sprite,landscape:noop,valley:noop,oval:noop};
 const art={animal:noop,stamp:noop,twinkle:noop,shadow:noop,offer:o=>offers.add(o.kind+'/'+o.id),cling:noop};
 let stack=0,images=0;
 const c=new Proxy({createLinearGradient:gradient,createRadialGradient:gradient,
   save(){stack++},restore(){stack--},
   drawImage(src,...args){
     assert.ok(src&&args.every(Number.isFinite));
     images++
   }
 },{get:(target,key)=>target[key]??noop});
 for(const z of [3,14,24,28,32,34,36,39,58,66,71,85,92,98,101,104,108,113,122,137,156,166]){
   const s=T.journey(T.create(),1);
   Object.assign(s,{z,x:0,dx:0,dz:1,time:1.75,h:z===71?-1.48:0,charging:z===66});
   Object.assign(s.album,{sling:true,plan:true,valley:z>104?65:0});
   Object.assign(s.valley,{wet:z<14?0:.93,swim:z===24||z===28,raft:z===113,dive:z===28?1:0,
     bridge:z<36?0:1,climbing:z===137,swing:z===71?.5:null,shake:z===32?.1:0,dir:1});
   valleyTrail(s,c,315,560,img,img,art,tools);
   assert.equal(stack,0)
 }
 assert.ok(images>10);
 for(const id of ['valleyProp/chest','valleyProp/lever','valleyShot/bridge'])assert.ok(offers.has(id),id)
});
