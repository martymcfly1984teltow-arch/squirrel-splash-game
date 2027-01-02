import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import * as motion from '../dist/sammy.js';
import * as extra from '../dist/atlas.js';

test('V52 · Canvas transfers the load through start, brake and both turns without a second silhouette',async t=>{
 const cells=new Map(),sizes=new Map();
 for(const atlas of [motion,extra]){
   for(const [key,w,h] of atlas.sheets)sizes.set(key,[w,h]);
   atlas.frames.forEach(([page,x,y],i)=>{
     const fast=atlas===extra,short=!fast&&i>=1704&&i<1944;
     const views=fast?16:short?20:40,index=short?i-1704:!fast&&i>=1944?i-1944:i;
     const braced=!fast&&i>=34*40&&i<36*40;
     const running=fast||short||i<16*40;
     cells.set([atlas.sheets[page][0],x,y].join(),{running,braced,angle:(index%views)*T.TAU/views})
   })
 }
 class Image{
   set src(v){
     this.key=v.split('?')[0];
     [this.width,this.height]=sizes.get(this.key)||[1254,1254];
     this.complete=true;this.naturalWidth=this.width;this.onload?.()
   }
 }
 let result;
 const noop=()=>{},gradient=()=>({addColorStop:noop});
 function canvas(){
   const out={width:1,height:1};
   const c=new Proxy({createLinearGradient:gradient,createRadialGradient:gradient,
     drawImage(img,...a){
       if(!result)return;
       if(out===game&&img.width===game.width&&img.height===game.height&&a.length===4){
         assert.equal(result.weight,0,'only scenery fades behind the paws');
         result.fade=c.globalAlpha
       }
       if(a.length!==8||!sizes.has(img.key))return;
       const cell=cells.get([img.key,a[0],a[1]].join());
       if(!cell)return;
       const w=c.globalAlpha;
       result.weight+=w;
       if(cell.running)result.run+=w;
       if(cell.braced)result.brace+=w;
       result.x+=w*Math.sin(cell.angle);result.z+=w*Math.cos(cell.angle)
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
 for(const hz of [30,60]){
   Scene.reset();
   let s=Object.assign(T.create(),{z:146,x:.93,openingPose:0,paceId:2,poise:+(hz===30)});
   const step=z=>{
     for(let j=0;j<120/hz;j++)s=T.navigate(s,1/120,{z,x:0},noop);
     result={run:0,brace:0,weight:0,x:0,z:0,fade:0};
     Scene.draw(s,s.time);
     assert.ok(Math.abs(result.weight-1)<1e-6);
     result.angle=Math.atan2(result.x,result.z);
     return result
   };
   let run=0;
   for(let j=0;j<hz*.32;j++){
     const p=step(1);
     assert.ok(p.run>=run-.005&&p.run-run<.33);
     run=p.run
   }
   assert.equal(run,1);
   for(const dir of [-1,1]){
     let last=step(1),fade=0,brace=0,peak=0;
     for(let j=0;j<hz*.63;j++){
       const p=step(-1);
       peak=Math.max(peak,hz*Math.abs(T.delta(p.angle,last.angle)));
       fade+=+(p.fade>0);
       brace=Math.max(brace,p.brace);
       last=p
     }
     assert.equal(T.heading(s),dir);
     assert.ok(fade/hz>.15&&fade/hz<.22);
     assert.ok(brace>.6&&peak<19,`heading rate ${peak} rad/s at ${hz} Hz`);
     assert.ok(Math.abs(last.angle)<.04)
   }
   for(let j=0;j<hz*.31;j++){
     const p=step(0);
     assert.ok(p.run<=run+.005&&run-p.run<.33);
     run=p.run
   }
   assert.equal(run,0)
 }
});
