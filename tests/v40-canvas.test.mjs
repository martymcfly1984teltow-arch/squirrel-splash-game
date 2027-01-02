import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';

const noop=()=>{},gradient=()=>({addColorStop:noop});
function install(t,values){
 for(const [key,value] of Object.entries(values)){
   const before=Object.getOwnPropertyDescriptor(globalThis,key);
   t.after(()=>before?Object.defineProperty(globalThis,key,before):delete globalThis[key]);
   Object.defineProperty(globalThis,key,{configurable:true,value})
 }
}

test('V40 · one shared grass margin replaces the outer terrain on compact screens without leaving gaps',async t=>{
 const buffers=[],rows=new Map();
 let resize,shafts=0;
 class Image{
   set src(v){this.complete=true;this.naturalWidth=this.width=this.height=1254;this.onload?.()}
 }
 function canvas(){
   const out={width:1,height:1};
   const ctx=new Proxy({createLinearGradient:gradient,createRadialGradient:gradient,
     drawImage(img,...args){
       if(out!==game||!img.terrain||args.length!==8)return;
       const [x,y,w,h,left,top,width]=args;
       assert.ok(x>=-1e-6&&y>=0&&w>0&&h>0);
       assert.ok(x+w<=img.width+1e-6&&y+h<=img.height+1e-6);
       const ends=rows.get(top)||[];
       if(ends.length)assert.ok(Math.abs(ends.at(-1)-left)<1e-6);
       ends.push(left+width);rows.set(top,ends)
     }
   },{get:(o,k)=>o[k]??noop});
   out.getContext=()=>{if(out.width===360&&out.height===480)shafts++;return ctx};
   return out
 }
 const game=canvas(),radar=canvas();
 install(t,{Image,innerWidth:390,innerHeight:816,devicePixelRatio:1,
   addEventListener:(k,fn)=>{if(k==='resize')resize=fn},
   matchMedia:q=>({matches:q.includes('coarse')}),
   document:{getElementById:id=>id==='game'?game:radar,createElement:canvas},
   async createImageBitmap(tile){
     const {width,height}=tile;
     const terrain=height===Math.round(T.LENGTH/Math.ceil(T.LENGTH/18)*36)+1;
     if(terrain)buffers.push(width*height);
     return {width,height,terrain}
   }});
 const {Scene}=await import('../dist/scene.js');
 await Scene.ready;
 const total=buffers.reduce((sum,n)=>sum+n,0);
 assert.ok(total>0&&total*4<21*1024*1024);
 const s=Object.assign(T.create(),{camera:-.31,openingPose:0});
 let joins=0;
 for(const reverse of [0,1])for(const z of [1,17,28,44,55,62,70,102,148,185]){
   rows.clear();
   Object.assign(s,{z,reverse,side:z>T.FORK&&z<T.JOIN?-1:0});
   Scene.draw(s,s.time);
   for(const ends of rows.values())if(ends.length>1)joins++
 }
 assert.ok(joins>0);
 Object.defineProperty(globalThis,'innerWidth',{value:430});
 resize();Scene.reset();
 assert.equal(game.width,430);
 assert.equal(shafts,1)
});

test('V40 · valley triangles reuse the same local clipping path with identical fallback geometry',async t=>{
 const clips=[],legacy=[],methods=['moveTo','lineTo','closePath'];
 class Path{
   constructor(){this.ops=[]}
 }
 for(const method of methods)Path.prototype[method]=function(...args){this.ops.push([method,...args])};
 let ops=[];
 const c=new Proxy({createLinearGradient:gradient,createRadialGradient:gradient,
   beginPath(){ops=[]},clip(path){if(path)clips.push(path);else legacy.push(ops)}
 },{get:(o,k)=>o[k]??noop});
 for(const method of methods)c[method]=(...args)=>ops.push([method,...args]);
 const pic={width:1254,height:1254},img=new Proxy({},{get:()=>pic});
 install(t,{Path2D:Path,document:{createElement:()=>({getContext:()=>c})}});
 const modern=await import('../dist/paths-canvas.js?paths');
 delete globalThis.Path2D;
 const plain=await import('../dist/paths-canvas.js?direct');
 const s=T.journey(T.create(),1);
 const art={stamp:noop,shadow:noop,animal:noop,offer:noop,twinkle:noop};
 for(const renderer of [modern,plain]){
   const draw=()=>renderer.hike(s,c,390,816,img,img,art);
   s.z=9;draw();s.z=28;draw()
 }
 assert.ok(clips.length>300);
 assert.equal(new Set(clips).size,1);
 const match=JSON.stringify(clips[0].ops);
 assert.equal(legacy.filter(row=>JSON.stringify(row)===match).length,clips.length)
});
