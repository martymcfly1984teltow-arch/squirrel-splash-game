import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {frames,sheets} from '../dist/sammy.js';
import {sheets as river} from '../dist/river-poses.js';
import {sheets as turns} from '../dist/turn.js';
import {valleyTrail} from '../dist/valley-canvas.js';

test('A complete walking cycle uses at most two additional sheets at any of the 40 headings',()=>{
 const group=indices=>new Set(indices.map(index=>frames[index][0]));
 const pinned=group([1440,...Array.from({length:24},(_,j)=>j*40)]);
 for(const first of [8*40,28*40,2104]){
   for(let i=first;i<first+40;i++)pinned.add(frames[i][0])
 }
 assert.ok(pinned.size<=3);
 for(let yaw=0;yaw<40;yaw++){
   const pages=group(Array.from({length:24},(_,j)=>j*40+yaw));
   for(const id of pinned)pages.delete(id);
   assert.ok(pages.size<=2,'heading '+yaw)
 }
});

test('Canvas keeps a usable pose while optional sheets load, cancels evicted requests and releases river frames on reset',async t=>{
 const images=[],drawn=[],sizes=new Map([...sheets,...turns,...river].map(([key,w,h])=>[key,[w,h]]));
 let loading=false,peakLayer=0;
 class Picture{
   set src(v){
     this.key=v.split('?')[0];this.complete=false;images.push(this);
     if(!loading)this.finish()
   }
   finish(){
     [this.width,this.height]=sizes.get(this.key)||[1254,1254];
     this.naturalWidth=this.width;this.complete=true;this.onload?.()
   }
   removeAttribute(k){assert.equal(k,'src');this.aborted=true}
 }
 const noop=()=>{},gradient=()=>({addColorStop:noop});
 function canvas(){
   const c=new Proxy({createLinearGradient:gradient,createRadialGradient:gradient,
     drawImage(img,...args){
       if(img instanceof Picture){
         assert.ok(img.complete&&!img.aborted&&img.naturalWidth,img.key);
         if(sizes.has(img.key))drawn.push(img.key)
       }
       assert.ok(args.every(Number.isFinite));
       peakLayer=Math.max(peakLayer,img.width*img.height||0)
     }
   },{get:(o,k)=>o[k]??noop});
   return {getContext:()=>c}
 }
 const env={Image:Picture,matchMedia:()=>({matches:true}),innerWidth:390,innerHeight:844,
   devicePixelRatio:2,addEventListener:noop,document:{getElementById:canvas,createElement:canvas}};
 for(const [k,v] of Object.entries(env)){
   const before=Object.getOwnPropertyDescriptor(globalThis,k);
   t.after(()=>before?Object.defineProperty(globalThis,k,before):delete globalThis[k]);
   Object.defineProperty(globalThis,k,{value:v,configurable:true})
 }
 const {Scene}=await import('../dist/scene.js');
 await Scene.ready;
 const ready=new Set(images.filter(p=>sizes.has(p.key)).map(p=>p.key));
 assert.ok(ready.size>0&&ready.size<=3);
 assert.ok(peakLayer<2400000,'no oversized intermediate grass layer');
 loading=true;
 const s=Object.assign(T.create(),{z:61,side:-1,openingPose:0,walk:1,speed:1,drive:1,poise:0});
 for(let j=0;j<40;j++){
   s.yaw=j*T.TAU/40;s.gait=.72;
   drawn.length=0;Scene.draw(s,0);
   assert.ok(drawn.length&&drawn.every(k=>ready.has(k)))
 }
 const optional=()=>images.filter(p=>!p.complete&&!p.aborted);
 assert.ok(images.some(p=>p.aborted));
 assert.ok(optional().reduce((n,p)=>{const [w,h]=sizes.get(p.key);return n+w*h},0)<=16*1024*1024);
 const visit=Object.assign(T.visitor(T.create()),{portrait:true,turntable:.4,zoom:.44});
 Scene.draw(visit,0);
 const portrait=optional().find(p=>p.key.startsWith('turn-'));
 assert.ok(portrait);portrait.finish();
 drawn.length=0;Scene.draw(visit,0);assert.ok(drawn.includes(portrait.key));
 const valley=T.journey(T.create(),1);
 valley.z=23;valley.valley.swim=true;
 Scene.draw(valley,0);
 const swimming=optional().find(p=>p.key===river[0][0]);
 assert.ok(swimming);swimming.finish();
 drawn.length=0;Scene.draw(valley,0);assert.ok(drawn.includes(swimming.key));
 Scene.reset();assert.equal(optional().length,0);
 Scene.draw(valley,0);assert.ok(optional().some(p=>p.key===swimming.key&&p!==swimming))
});

test('Cached valley strips follow a bridge being lowered and another visitor finding it raised',()=>{
 const noop=()=>{},gradient=()=>({addColorStop:noop});
 const sprite={width:1254,height:1254},img=new Proxy({},{get:()=>sprite});
 const c=new Proxy({createLinearGradient:gradient,createRadialGradient:gradient},{get:(o,k)=>o[k]??noop});
 const art={stamp:noop,twinkle:noop,offer:noop,shadow:noop,animal:noop};
 function view(bridge){
   const state=T.journey(T.create(),1);
   state.z=36;state.valley.bridge=bridge;
   const deck=[];
   const tools={landscape:noop,material:name=>name,line:noop,oval:noop,
     tri(c,tex,a,b,d){if(tex==='deck')deck.push(a.y,b.y,d.y)}
   };
   valleyTrail(state,c,390,844,img,img,art,tools);
   return deck
 }
 const up=view(0),part=view(.6),down=view(1);
 assert.ok(up.length&&part.length&&down.length);
 assert.notDeepEqual(up,part);assert.notDeepEqual(part,down);
 assert.deepEqual(view(0),up)
});
