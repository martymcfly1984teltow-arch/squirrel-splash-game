import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';

test('V38 · a still camera reuses one backdrop while pollen and touch targets stay live',async t=>{
 const noop=()=>{},gradient=()=>({addColorStop:noop});
 let strips=0,alphas=0,backdrop=null,pollen=[];
 class Image{
   set src(v){
     this.width=this.height=this.naturalWidth=1254;
     this.complete=true;this.onload?.()
   }
 }
 const canvas=()=>{
   const out={width:1,height:1};
   const ctx=new Proxy({createLinearGradient:gradient,createRadialGradient:gradient,
     set globalAlpha(n){this.opacity=n;alphas++},get globalAlpha(){return this.opacity??1},
     drawImage(img,...args){
       if(img.terrain&&args.length===8){
         strips++;assert.ok(args.every(Number.isFinite));
         const [,row,,height]=args;
         assert.ok(row>=0&&height>0&&row+height<=Math.floor(img.height)+1e-8,
           'a clipped source strip exposes a horizontal seam across the trail')
       }
       if(out===game&&img!==game&&img.width===game.width&&img.height===game.height)backdrop=img;
       if(out===game&&img.width===128&&args.length===4&&args[2]===args[3])pollen.push(args[0])
     }
   },{get:(o,k)=>o[k]??noop});
   out.getContext=()=>ctx;
   return out
 };
 const game=canvas(),radar=canvas(),fixed=[];
 const env={Image,matchMedia:()=>({matches:false}),innerWidth:390,innerHeight:816,devicePixelRatio:2,
   addEventListener:noop,document:{createElement:canvas,getElementById:id=>id==='game'?game:radar},
   async createImageBitmap(tile){
     const {width,height}=tile;
     // Keep one live source to exercise the mixed bitmap/canvas path.
     if(width===396)throw Error('snapshot unavailable');
     fixed.push(tile);return {width,height,terrain:width>=1152&&height<1000}
   }};
 for(const [k,v] of Object.entries(env)){
   const old=Object.getOwnPropertyDescriptor(globalThis,k);
   t.after(()=>old?Object.defineProperty(globalThis,k,old):delete globalThis[k]);
   Object.defineProperty(globalThis,k,{value:v,configurable:true})
 }
 const {Scene}=await import('../dist/scene.js');
 await Scene.ready;
 assert.ok(fixed.length&&fixed.every(c=>c.width===1&&c.height===1));
 const s=Object.assign(T.create(),{time:3,z:4,openingPose:0,poise:0,speed:0});
 const frame=()=>{
   strips=alphas=0;backdrop=null;pollen=[];
   s.time+=.037;Scene.draw(s,s.time);
   return {strips,alphas,backdrop,pollen}
 };
 const first=frame(),freeze=frame(),idle=frame();
 assert.ok(first.strips>128);
 assert.equal(freeze.strips,first.strips);
 assert.ok(freeze.backdrop&&freeze.backdrop===idle.backdrop);
 assert.equal(idle.strips,0);
 assert.ok(freeze.alphas-idle.alphas<first.strips/2,'opaque rows share the same alpha');
 assert.notDeepEqual(freeze.pollen,idle.pollen);
 assert.equal(Scene.pick(195,485)?.kind,'sammy');
 for(const change of [{x:.117},{z:T.LENGTH-.01},{z:.01},{sway:.05},{camera:.19}]){
   Object.assign(s,change);
   assert.ok(frame().strips>100);
   frame();assert.equal(frame().strips,0)
 }
 s.sky.fog=.28;
 assert.ok(frame().strips>100);
 frame();const cache=frame().backdrop;
 Scene.reset();assert.equal(cache.width,1);
 assert.ok(frame().strips>100);
 s.reverse=1;
 assert.ok(frame().strips>100);
 for(const reverse of [0,1])for(let i=0;i<32;i++){
   Object.assign(s,{reverse,z:i/32});
   assert.ok(frame().strips>100)
 }
});
