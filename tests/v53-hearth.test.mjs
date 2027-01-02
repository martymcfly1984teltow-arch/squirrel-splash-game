import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from '../dist/trail.js';
import {Mesh} from '../dist/mesh.js';
import {seatOf,hearth,cupboard} from '../dist/cabinet.js';
import {interior,hearthView} from '../dist/hearth.js';
import {roomLife} from '../dist/habitat.js';
import {samplers,textures} from '../dist/light.js';
import {camera,project} from '../dist/follow.js';

function visit(full){
 const s=T.create();
 s.album.items=1023;
 if(full){
   s.album.pantry=64;
   s.found=T.finds.filter(o=>o.kind==='nut'||o.kind==='dig').map(o=>o.id)
 }
 return T.visitor(s)
}

test('V53 · fixed baskets survive empty pockets and a full pantry in the room and portrait',()=>{
 const empty=visit(false),full=visit(true);
 assert.equal(T.stock(empty),0);assert.ok(T.stock(full)>64);
 for(const build of [hearth,cupboard]){
   const make=s=>build(new Mesh(48000),s,390/844);
   const a=make(empty),b=make(full);
   assert.ok(a.n>1000&&a.n===b.n&&a.count===b.count);
   assert.ok(a.vertices().every((n,i)=>n===b.v[i]));
   assert.deepEqual(a.triangles(),b.triangles())
 }
 function paint(s,flat){
   const calls=[];
   const c=new Proxy({globalAlpha:1},{get:(o,k)=>o[k]??((...args)=>{
     calls.push([k,...args]);return {addColorStop:(...v)=>calls.push(v)}
   })});
   roomLife(c,s,390,844,null,flat);
   assert.ok(calls.some(([kind])=>kind==='fillRect'));
   return calls
 }
 for(const flat of [false,true])assert.deepEqual(paint(empty,flat),paint(full,flat))
});

test('V53 · Canvas and WebGL share the furnished room and rest all ten finds on its three carved ledges',async t=>{
 assert.equal(textures[samplers.indexOf('hearth')],interior);
 const image=readFileSync(new URL('../dist/'+interior,import.meta.url));
 assert.equal(image.toString('ascii',8,12),'WEBP');
 assert.deepEqual([image.readUIntLE(24,3)+1,image.readUIntLE(27,3)+1],[941,1672]);
 const w=390,h=844,a=w/h,v=hearthView(a),noop=()=>{},gradient=()=>({addColorStop:noop});
 let images=[];
 class Image{
   set src(url){
     this.key=url.split('?')[0];this.width=this.naturalWidth=1254;this.height=1254;
     this.complete=true;this.onload?.()
   }
 }
 function canvas(){
   const out={width:1,height:1};
   const c=new Proxy({createLinearGradient:gradient,createRadialGradient:gradient,
     drawImage(pic,...args){if(out===game&&pic.key)images.push([pic.key,...args])}
   },{get:(o,k)=>o[k]??noop});
   out.getContext=()=>c;return out
 }
 const game=canvas(),map=canvas();
 const env={Image,matchMedia:()=>({matches:false}),innerWidth:w,innerHeight:h,devicePixelRatio:1,
   addEventListener:noop,document:{getElementById:id=>id==='game'?game:map,createElement:canvas}};
 for(const [key,value] of Object.entries(env)){
   const old=Object.getOwnPropertyDescriptor(globalThis,key);
   t.after(()=>old?Object.defineProperty(globalThis,key,old):delete globalThis[key]);
   Object.defineProperty(globalThis,key,{value,configurable:true})
 }
 const {Scene}=await import('../dist/scene.js');
 await Scene.ready;
 const draw=s=>{images=[];Scene.draw(s,s.time);return images};
 const pet=visit(false),frame=camera(pet,a),layer=draw(pet);
 assert.deepEqual(draw(visit(true)),layer);
 assert.ok(layer.some(([key])=>key===interior));
 const pieces=layer.filter(([key])=>key==='./assets/regal.webp');
 assert.equal(pieces.length,10);
 for(const item of T.curios){
   const [,,,,,left,top,size]=pieces.find(([,x,y])=>(x+5*y)/256===item.id);
   const p=project(frame,seatOf(item,a),w,h);
   assert.ok(Math.abs(left+size/2-p.x)<.01&&Math.abs(top+size*238/256-p.y)<.01);
   const x=(p.x/w-v.left)*941/v.width,y=(p.y/h-v.top)*1672/v.height;
   const ledge=[772,772,490,490,636,636,636,772,490,772][item.id];
   assert.ok(x>535&&x<915&&Math.abs(y-ledge)<=3,item.key);
   // The atlas has transparent margins. Its first visible amber
   // column is 41 and the feather tip starts on row 25.
   const width=size*941/(w*v.width),height=size*1672/(h*v.height);
   if(item.id===2)assert.ok(x-width*(128-41)/256>643,'clear the lamp finial');
   if(item.id===5)assert.ok(y-height*(238-25)/256>536,'clear the carving above the feather')
 }
});
