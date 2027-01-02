import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import * as motion from '../dist/sammy.js';
import * as wild from '../dist/atlas.js';
import * as jumps from '../dist/jump-poses.js';

// Record the actual projected cells and their contribution at the compositor,
// using only the public Scene.draw path. No dependency on atlas packing.
async function player(t){
 const cells=new Map(),sizes=new Map(),draws=[],buffers=new Set();
 for(const [name,atlas] of Object.entries({motion,wild,jumps})){
   atlas.sheets.forEach(([key,w,h])=>sizes.set(key,[w,h]));
   atlas.frames.concat(atlas.rear||[]).forEach(([sheet,x,y],index)=>{
     cells.set([atlas.sheets[sheet][0],x,y].join(),{name,index})
   })
 }
 let defer=false;
 class Image{
   set src(v){
     this.key=v.split('?')[0];
     if(defer)return;
     [this.width,this.height]=sizes.get(this.key)||[1254,1254];
     this.complete=true;this.naturalWidth=this.width;this.onload?.()
   }
 }
 const noop=()=>{},gradient=()=>({addColorStop:noop});
 function canvas(){
   const out={width:1,height:1};
   const c=new Proxy({createLinearGradient:gradient,createRadialGradient:gradient,
     drawImage(img,x,y,w,h,dx,dy,dw,dh){
       if(!sizes.has(img.key))return;
       const cell=cells.get([img.key,x,y].join());
       assert.ok(cell&&img.complete);
       if(out!==game){
         buffers.add(out);
         assert.equal(c.globalCompositeOperation,'lighter');
         assert.ok(dx>=0&&dy>=0&&dx+dw<=out.width&&dy+dh<=out.height)
       }
       draws.push({...cell,weight:c.globalAlpha})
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
 const {Scene}=await import('../dist/scene.js?v41='+t.name);
 await Scene.ready;
 const s=Object.assign(T.create(),{z:61,side:-1,openingPose:0,walk:1,speed:2.4,drive:1,poise:0,rest:0});
 function draw(props){
   draws.length=0;Object.assign(s,props);Scene.draw(s,s.time);
   assert.ok(draws.length>0&&draws.length<=14);
   assert.ok(Math.abs(draws.reduce((n,d)=>n+d.weight,0)-1)<1e-6,'opaque body during interpolation');
   return draws.slice()
 }
 return {draw,buffers,reset:Scene.reset,defer(){defer=true}}
}
test('V41 · steering preserves paw timing, jump progress and a single opaque silhouette',async t=>{
 const {draw,buffers,reset}=await player(t);
 for(const spin of [1,4]){
   const poses=draw({yaw:T.TAU*.5/40,spin,gait:2.5/16});
   assert.deepEqual(poses.map(p=>p.index),[80,121]);
   assert.ok(poses.every(p=>Math.abs(p.weight-.5)<1e-6))
 }
 for(const i of [0,5,11]){
   const poses=draw({yaw:-T.TAU*.5/16,gait:(i+.5)/12,rapid:1});
   assert.ok(poses.every(p=>p.name==='wild'));
   assert.deepEqual(poses.map(p=>p.index),[192+i*16+15,192+(i+1)%12*16])
 }
 for(const t of [.1,.5,.75,.99]){
   const air=draw({yaw:T.TAU*4.5/40,h:.3,bound:{t}});
   assert.ok(air.every(p=>p.name==='motion'));
   const progress=air.reduce((v,p)=>v+p.weight*(Math.floor(p.index/40)-24),0);
   assert.ok(Math.abs(progress-t*9)<.04)
 }
 const landed=draw({bound:null,h:0,plant:.16,touchTime:0,rapid:0,crouch:.7});
 assert.ok(landed.every(p=>Math.floor(p.index/40)===33));
 const settling=draw({touchTime:.0575});
 assert.ok(settling.some(p=>p.name==='wild')&&settling.some(p=>Math.floor(p.index/40)===33));
 assert.equal(buffers.size,1);
 const [patch]=buffers;assert.ok(patch.width*patch.height<=416**2);
 reset();assert.equal(patch.width,1)
});
test('V41 · negative grip angles wrap around the trunk without selecting ground cells',async t=>{
 const {draw}=await player(t);
 for(let j=0;j<12;j++){
   const poses=draw({ascent:true,alt:5,grip:(j-12)*T.TAU/12,gait:15.5/16});
   assert.deepEqual(poses.map(p=>p.index),[1440+j*16+15,1440+j*16])
 }
});
test('V41 · the resident walking cycle keeps time until sprint pages are ready',async t=>{
 const {draw,defer}=await player(t);
 defer();
 for(let j=0;j<16;j++){
   const poses=draw({rapid:1,yaw:0,gait:j/16});
   assert.ok(poses.every(p=>p.name==='motion'&&p.index===j*40))
 }
});
