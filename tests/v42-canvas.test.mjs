import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import * as motion from '../dist/sammy.js';
import * as wild from '../dist/atlas.js';
import * as jump from '../dist/jump-poses.js';

test('V42 · the Canvas climb, axe and bridge landing keep one opaque Sammy, even while jump sheets load',async t=>{
 const sizes=new Map([...motion.sheets,...wild.sheets,...jump.sheets].map(([key,w,h])=>[key,[w,h]]));
 let delay=false,weight=0,axe=0,strips=0;
 class Image{
   set src(v){
     this.key=v.split('?')[0];
     if(delay&&sizes.has(this.key))return;
     [this.width,this.height]=sizes.get(this.key)||[1254,1254];
     this.complete=true;this.naturalWidth=this.width;this.onload?.()
   }
 }
 const noop=()=>{},gradient=()=>({addColorStop:noop});
 function canvas(){
   const out={width:1,height:1};
   const c=new Proxy({createLinearGradient:gradient,createRadialGradient:gradient,
     transform(...args){assert.ok(args.every(Number.isFinite))},
     drawImage(img,...args){
       if(out!==game&&!sizes.has(img.key))return;
       assert.ok(args.every(Number.isFinite));
       if(img.key==='axe.svg'&&c.globalAlpha>.1)axe++;
       if(out===game&&img.width===112&&img.height===1344)strips++;
       if(sizes.has(img.key)){
         assert.ok(img.complete);
         weight+=c.globalAlpha
       }
     }
   },{get:(o,k)=>o[k]??noop});
   out.getContext=()=>c;
   return out
 }
 const game=canvas(),map=canvas();
 const env={Image,matchMedia:()=>({matches:false}),innerWidth:390,innerHeight:844,
   devicePixelRatio:1,addEventListener:noop,
   document:{getElementById:id=>id==='game'?game:map,createElement:canvas}};
 for(const [key,value] of Object.entries(env)){
   const old=Object.getOwnPropertyDescriptor(globalThis,key);
   t.after(()=>old?Object.defineProperty(globalThis,key,old):delete globalThis[key]);
   Object.defineProperty(globalThis,key,{value,configurable:true})
 }
 const {Scene}=await import('../dist/scene.js');
 await Scene.ready;
 for(const pending of [true,false]){
   Scene.reset();delay=pending;
   const s=Object.assign(T.create(),{z:T.LOG.start,x:-1.6,openingPose:0,axe:true});
   const draw=()=>{
     axe=strips=weight=0;
     Scene.draw(s,s.time);
     assert.ok(Math.abs(weight-1)<1e-6,'single body during the camera handoff');
     return {axe,strips}
   };
   const tick=()=>T.step(s,1/30,{x:0,z:0},noop);
   assert.ok(draw().strips>0);
   T.action(s,'act',noop);
   assert.equal(s.mode,'log');
   for(let i=0;i<20;i++)tick();
   T.action(s,'act',noop);
   let swings=0;
   for(let i=0;i<90;i++){
     tick();
     if(s.chop&&i%3===0)swings+=draw().axe
   }
   assert.ok(swings>0&&T.hasTimber(s,T.LOG.id));
   assert.equal(draw().axe,0);
   T.action(s,'jump',noop);
   let flights=0;
   for(let i=0;i<200&&s.mode!=='walk';i++){
     tick();
     if(s.transit){
       draw();flights++
     }else if(i%12===0)draw()
   }
   assert.ok(flights>30);
   assert.equal(s.z,T.LOG.landing);
   assert.equal(draw().strips,0)
 }
});
