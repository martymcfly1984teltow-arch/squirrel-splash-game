import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {valleyTrail} from '../dist/valley-canvas.js';
import {waterMirror,waterBand,waterTrail} from '../dist/water-art.js';

const noop=()=>{};
function recorder(){
 const ops=[],gradient=()=>({addColorStop:noop});
 let depth=0;
 const c=new Proxy({createLinearGradient:gradient,createRadialGradient:gradient,
   save(){depth++},restore(){assert.ok(depth-->0)},
   drawImage(pic,...args){assert.ok(pic&&args.every(Number.isFinite));ops.push(['image',...args])}
 },{get:(o,k)=>o[k]??((...args)=>{assert.ok(args.every(Number.isFinite),String(k));ops.push([k,...args])})});
 return {c,ops,balanced:()=>assert.equal(depth,0)}
}

test('V39 · reflected atlas slices never sample the submerged part of a pose or a neighbouring cell',()=>{
 const {c,ops,balanced}=recorder();
 const sprite={width:1024,height:1024};
 waterMirror(c,sprite,80,150,90,120,110,1.5,.51,.7,12,16,75,90);
 const samples=ops.filter(op=>op[0]==='image');
 assert.ok(samples.length>1&&samples.length<=8);
 for(const [,sx,sy,sw,sh] of samples){
   assert.equal(sx,12);assert.equal(sw,75);
   assert.ok(sy>=16&&sy+sh<=76.00001)
 }
 assert.equal(samples.at(-1)[2],16);
 const n=ops.length;
 waterMirror(c,sprite,80,252,90,120,110,1.5,.51);
 assert.equal(ops.length,n);balanced()
});

test('V39 · shore shadows follow the projected edges while ripples propagate in both quality profiles',()=>{
 const render=(t,compact)=>{
   const {c,ops,balanced}=recorder();
   const point=(x,y)=>({x,y,u:72});
   waterBand(c,point(12,180),point(315,171),point(24,166),point(301,160),32.2,t,false,compact);
   waterTrail(c,160,169,72,t,.85,false,true);
   assert.deepEqual(ops[1],['moveTo',12,180]);
   assert.ok(ops.some(([op])=>op==='arc'));
   balanced();return ops
 };
 const full=render(.32,false),small=render(.32,true);
 assert.ok(small.length<full.length);
 assert.notDeepEqual(small,render(.86,true))
});

test('V39 · reduced motion freezes the river surface, waterfall, crystal lake, swimmer and raft',()=>{
 const sprite={width:1254,height:1254,complete:true,naturalWidth:1254};
 const img=new Proxy({},{get:()=>sprite});
 function render(z,raft,time,quiet){
   const {c,ops,balanced}=recorder(),s=T.journey(T.create(),1);
   Object.assign(s,{z,x:-1.19,time,speed:1.75});
   Object.assign(s.valley,{raft,swim:!raft&&z<34,bridge:1});
   s.album.valley=raft?63:33;
   const tools={landscape:noop,material:()=>sprite,line:noop,oval:noop,
     tri(c,p,a,b,d,v,k){
       assert.ok(v>=0&&v+k<=544);ops.push(['tex',a.x,a.y,v])
     }};
   const art={stamp:noop,shadow:noop,animal:noop,offer:noop,twinkle:noop,quiet,compact:true};
   valleyTrail(s,c,390,816,img,img,art,tools);balanced();
   assert.ok(ops.length>40);return ops
 }
 for(const [z,raft] of [[22,false],[27,true],[95,false],[110,true]]){
   assert.deepEqual(render(z,raft,1,true),render(z,raft,2,true));
   assert.notDeepEqual(render(z,raft,1,false),render(z,raft,2,false))
 }
});
