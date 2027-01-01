import test from 'node:test';
import assert from 'node:assert/strict';
import {create,visitor} from '../dist/trail.js';
import {camera,project} from '../dist/follow.js';
import {ActorMesh,Mesh,MAT,MAX_JOINTS} from '../dist/mesh.js';
import {sammy} from '../dist/animal.js';
import {moving} from '../dist/moving.js';
import {portraitPerch} from '../dist/cabinet.js';
import {renderer} from '../dist/renderer.js';
import {levelTextures} from '../dist/light.js';

const portrait=()=>Object.assign(visitor(create()),{
 time:1.65,turntable:.299,zoom:1,portrait:true,closeUp:true
});

// Each cup and its plume share one transform, even during an ear flick.
function earTips(m){
 const tips=[];
 for(const part of m.parts.slice(0,m.used)){
   const v=part.v;
   if(v[11]!==MAT.fur)continue;
   let top=-Infinity,tip=-1;
   for(let j=0;j<part.n*12;j+=12){
     if(v[j+11]===MAT.fur)top=Math.max(top,v[j+1]);
     if(v[j+11]===MAT.hair&&(tip<0||v[j+1]>v[tip+1]))tip=j
   }
   if(tip>=0&&top>.24)tips.push({part,top,tip})
 }
 return tips
}

test('Both levels of detail keep the ear tufts on their moving cups without rebuilding them',()=>{
 for(const detail of [true,false]){
   const s=portrait(),m=new ActorMesh();
   sammy(m,s,camera(s,.46).body,detail);
   assert.ok(m.used<MAX_JOINTS);
   const ears=earTips(m),bones=m.bones.slice();
   assert.equal(ears.length,2);
   s.time+=.47;s.listen=1;
   sammy(m.clear(),s,camera(s,.46).body,detail);
   for(const {part,top,tip} of ears){
     assert.ok(part.v[tip+1]>top+.04&&part.v[tip+2]<0);
     const i=m.parts.indexOf(part)*16;
     assert.ok(i>=0);
     assert.notDeepEqual(m.bones.slice(i,i+12),bones.slice(i,i+12))
   }
 }
});

test('The reference pose and a full turn leave the ear tips, head and forepaws inside the portrait',()=>{
 const s=portrait(),m=new ActorMesh(),joints=new Float32Array(27);
 for(const [w,h] of [[320,740],[390,844],[540,900]]){
   for(let i=0;i<16;i++){
     s.turntable=.299+i*Math.PI/8;s.time+=.29;
     const f=camera(s,w/h);
     sammy(m.clear(),s,f.body,true,joints);
     const check=p=>{
       const {x,y}=project(f,p,w,h);
       assert.ok(x>0&&x<w&&y>.09*h&&y<.85*h,`${w}×${h} at ${i} → ${x},${y}`)
     };
     for(const j of [2,6,8])check(joints.subarray(j*3,j*3+3));
     for(const {part,tip} of earTips(m)){
       const v=part.v,b=m.bones.subarray(m.parts.indexOf(part)*16);
       check([0,1,2].map(a=>b[12+a]+b[15]*(v[tip]*b[a]+v[tip+1]*b[a+4]+v[tip+2]*b[a+8])))
     }
   }
 }
});

test('The portrait branch ends in a complete backdrop and has no gameplay materials',()=>{
 const branch=portraitPerch(new Mesh());
 assert.ok(branch.vertices().every(Number.isFinite));
 assert.ok(branch.triangles().every(i=>i<branch.n));
 assert.ok(branch.n>4);
 for(let i=0;i<branch.n;i++)assert.equal(branch.v[12*i+11],i<branch.n-4?MAT.perch:MAT.grove)
});

test('Zoom draws the branch once per frame, skips cabin occluders and reuses both sets of buffers',()=>{
 const s=portrait(),m=new ActorMesh(),album=structuredClone(s.album);
 let uploads=0,draws=0;
 const gl=new Proxy({
   drawingBufferWidth:390,drawingBufferHeight:844,STATIC_DRAW:35044,STREAM_DRAW:35040,
   bufferData:(t,bytes,hint)=>{if(hint===35044)uploads++},drawElements:()=>{draws++}
 },{get:(o,k)=>o[k]??(()=>true)});
 const render=renderer(gl,levelTextures,[{vertices:new Uint8Array(),indices:new Uint16Array()}]);
 for(const [zoom,expectedUploads,expectedDraws] of [[1,4,3],[1,0,3],[.75,2,4],[0,0,3],[1,0,3]]){
   s.time+=.11;s.zoom=zoom;uploads=draws=0;
   const f=camera(s,.46);
   moving(m.clear(),s,f,true);render(f,m,s);
   assert.equal(uploads,expectedUploads);
   assert.equal(draws,expectedDraws)
 }
 assert.deepEqual(s.album,album)
});
