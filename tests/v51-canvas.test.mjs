import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import * as motion from '../dist/sammy.js';
import * as wild from '../dist/atlas.js';
import * as jump from '../dist/jump-poses.js';

// Read the projection anchor through both the one-cell and blended paths.
// The patch's crop changes each frame, even when the planted paws do not.
test('V51 · Canvas holds the planted pair and lifts only during suspension',async t=>{
 const sizes=new Map(),cells=new Map();
 for(const atlas of [motion,wild,jump]){
   for(const [key,w,h] of atlas.sheets)sizes.set(key,[w,h]);
   atlas.frames.forEach(([page,x,y,w,,dx,dy],i)=>
     cells.set([atlas.sheets[page][0],x,y].join(),{i,dx,dy}))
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
     clearRect(){out.pose=null},
     drawImage(img,...a){
       if(!result)return;
       if(out===game&&a.length===4&&Math.abs(a[2]/a[3]-.29/.102)<1e-6&&c.globalAlpha>.8)
         result.pads.push(a[0]+a[2]*.5);
       if(a.length!==8)return;
       const [x,y,w,,left,top,width]=a,k=width/w;
       const cell=cells.get([img.key,x,y].join());
       if(cell){
         result.weight+=c.globalAlpha;result.turn+=(cell.i%40)*c.globalAlpha;
         out.pose={x:left-cell.dx*k,y:top-cell.dy*k};
         if(out===game)result.anchor=out.pose
       }else if(out===game&&img.pose)
         result.anchor={x:left+img.pose.x*k,y:top+img.pose.y*k}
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
 const s=Object.assign(T.create(),{z:151,openingPose:0,rest:0,drive:1,yaw:Math.PI/2});
 const draw=gait=>{
   s.gait=gait;
   result={pads:[],turn:0,weight:0};
   Scene.draw(s,s.time);
   assert.ok(result.anchor&&Math.abs(result.weight-1)<1e-6);
   return result
 };
 for(const k of [0,1,2]){
   Object.assign(s,{speed:T.speeds[k],creep:+(k===0),rapid:+(k===2)});
   const a=draw(.96),b=draw(0),c=draw(.72);
   assert.ok(Math.abs(a.anchor.y-b.anchor.y)<1e-5);
   assert.equal(a.pads.length,2);
   assert.equal(b.pads.length,2);
   for(let j=0;j<2;j++)assert.ok(a.pads[j]-b.pads[j]>2);
   const lift=b.anchor.y-c.anchor.y;
   if(k===0)assert.ok(Math.abs(lift)<1e-5);
   else assert.ok(lift>1.5&&lift<4);
   s.gentle=true;
   assert.ok(Math.abs(draw(0).anchor.y-draw(.72).anchor.y)<1e-5);
   s.gentle=false
 }
 // During acceleration the left forepaw can already have landed at
 // the phase that gives a steady run its highest point.
 Object.assign(s,{speed:T.speeds[1],rapid:0,groundGait:{delay:.23}});
 const supported=draw(.72);
 assert.equal(supported.pads.length,1);
 assert.ok(Math.abs(supported.anchor.y-draw(0).anchor.y)<1e-5);
 Object.assign(s,{groundGait:null,spin:2.5,yaw:.25*T.TAU/40});
 const turning=draw(.5);
 assert.ok(turning.turn>.2&&turning.turn<.26);
 s.bank=.65;
 assert.ok(draw(.5).turn>turning.turn+.2);
 Object.assign(s,{h:.4,bound:{t:.43}});
 assert.ok(Math.abs(draw(.5).anchor.y-draw(.72).anchor.y)<1e-5);
 assert.equal(draw(.72).pads.length,0)
});
