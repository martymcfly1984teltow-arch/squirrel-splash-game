import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ActorMesh,Mesh,MAT,random} from '../dist/mesh.js';
import {renderingBudget} from '../dist/quality.js';
import {camera} from '../dist/follow.js';
import {moving} from '../dist/moving.js';
import * as T from '../dist/trail.js';

const sameStream=(actual,reference)=>{
 assert.deepEqual(actual.vertices(),reference.vertices());
 assert.deepEqual(actual.triangles(),reference.triangles())
};
test('Streamed ellipsoids exactly match the offline mesh, across offsets, seams and buffer growth',()=>{
 const ref=new Mesh(2),live=new ActorMesh(2),rng=random(332);
 for(let pass=0;pass<2;pass++){
   ref.clear();live.clear();
   for(let i=0;i<80;i++){
     const point=()=>[rng()-.5,rng()-.5,rng()-.5];
     const args=[point(),[.002+rng(),.1+rng(),.02+rng()],i%2?0xa14823:point(),
       i%2?MAT.eye:MAT.fur,4+i%21,point(),point(),point()];
     ref.ell(...args);live.ell(...args)
   }
   sameStream(live,ref)
 }
});

test('Fast actor submission preserves the complete moving stream in both detail levels',()=>{
 const live=new ActorMesh(56000),ref=new ActorMesh(56000);
 ref.ell=Mesh.prototype.ell;
 const walk=Object.assign(T.create(),{z:61.5,side:-1,openingPose:0,walk:1,drive:.9,rapid:.45});
 const view=Object.assign(T.visitor(T.create()),{portrait:true,turntable:.299,zoom:.8});
 for(const s of [walk,view])for(const detail of [true,false]){
   for(const mesh of [live,ref])moving(mesh.clear(),s,camera(s,390/844),detail);
   sameStream(live,ref);assert.deepEqual(live.bones,ref.bones)
 }
});

const frames=(q,n,dt)=>{for(let i=0;i<n;i++)q.sample(dt)};
test('The first resolution drop starts at the native pixel count even below the hardware cap',()=>{
 const q=renderingBudget(),native=390*844;
 q.fit(native);assert.equal(q.budget,native);
 frames(q,55,.025);assert.ok(q.budget<native);
 const reduced=q.budget;
 q.fit(native);q.fit(4*native);assert.equal(q.budget,reduced);
 frames(q,1800,1/60);assert.equal(q.budget,q.ceiling);
 q.fit(native);assert.equal(q.budget,native)
});

test('The portrait profile adjusts fill rate before facial detail and restores the coat first',()=>{
 for(const compact of [false,true]){
   const q=renderingBudget(compact,true);
   assert.ok(q.fine);
   frames(q,10,.05);assert.ok(q.fine&&q.budget<q.ceiling);
   frames(q,210,.05);assert.ok(!q.fine);const low=q.budget;
   frames(q,50,1/60);assert.ok(!q.fine);
   for(let i=0;i<350&&!q.fine;i++)q.sample(1/60);
   assert.ok(q.fine);assert.equal(q.budget,low);
   frames(q,1500,1/60);assert.equal(q.budget,q.ceiling)
 }
});

test('A slow forest stays adaptive without downsampling portraits, photographs or controls',async t=>{
 const noop=()=>{},gl=new Proxy({},{get:()=>()=>true});
 const ctx=new Proxy({createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop})},
   {get:(o,k)=>o[k]??noop});
 const game={getContext:()=>ctx,before:noop,dataset:{}};
 const surface={getContext:()=>gl,setAttribute:noop,addEventListener:noop};
 class Terrain{
   constructor(){
     queueMicrotask(()=>{
       this.onmessage({data:{vertices:new Float32Array(0),indices:new Uint16Array(0)}});
       this.onmessage({data:null})
     })
   }
   terminate(){}
 }
 class Texture{set src(_){this.onload()}}
 const env={document:{createElement:()=>surface,getElementById:()=>game},
   Worker:Terrain,Image:Texture,portraitView:{width:390,height:844},devicePixelRatio:2,matchMedia:()=>({matches:false})};
 for(const [name,value] of Object.entries(env)){
   const old=Object.getOwnPropertyDescriptor(globalThis,name);
   Object.defineProperty(globalThis,name,{value,configurable:true});
   t.after(()=>{if(old)Object.defineProperty(globalThis,name,old);else delete globalThis[name]})
 }
 const {Scene}=await import('../dist/forest3d.js?v33-profile');
 await Scene.ready;
 const s=T.create();
 Scene.draw(s,0);
 const native=surface.width;
 for(let i=0;i<120;i++)Scene.frameTime(.051);
 Scene.draw(s,0);
 const low=surface.width;
 assert.ok(low<native);assert.equal(game.width,native);
 s.photo={pitch:0,yaw:0};Scene.draw(s,0);assert.equal(surface.width,native);
 delete s.photo;
 const portrait=Object.assign(T.visitor(s),{portrait:true,zoom:1,turntable:.38});
 Scene.reset();Scene.draw(portrait,0);assert.equal(surface.width,native);
 for(let i=0;i<1400;i++)Scene.frameTime(1/60);
 Scene.reset();Scene.draw(s,0);assert.equal(surface.width,low)
});
