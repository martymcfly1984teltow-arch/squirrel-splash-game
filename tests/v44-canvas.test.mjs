import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {lens} from '../dist/bough.js';
import * as motion from '../dist/sammy.js';
import * as wild from '../dist/atlas.js';
import * as jumps from '../dist/jump-poses.js';

const quiet=()=>{};
function start(tree,k,azimuth=0){
 const s=T.create({v:1,length:T.LENGTH,realm:'wild',mode:'climb',tree:tree.id,side:tree.side,
   x:tree.x,z:tree.z,azimuth,alt:T.catchHeight(tree,k),found:[]});
 T.action(s,'grasp',quiet);
 assert.ok(s.hook);
 return s
}
function advance(s,seconds,z=0){
 for(let i=0;i<Math.round(60*seconds);i++)T.navigate(s,1/60,{x:0,z},quiet)
}

test('V44 · Canvas keeps the upside-down body above the pad and the opposite tip in view',()=>{
 for(const tree of T.trees)for(const k of [0,1,2]){
   const s=start(tree,k),other=T.partner(tree);
   advance(s,1.9);
   for(const [w,h,line] of [[320,568,.64],[390,844,.657],[768,1024,.657]])for(const camera of [0,.68]){
     const r=lens({...s,camera},w,h,false,line);
     const tip=r.project(tree.span-T.reachFor(other,k),T.branchHeight(other,k));
     assert.ok(tip.y>.18*h&&tip.y<line*h&&tip.x>.08*w&&tip.x<.92*w);
     const paws=r.cy+2*r.unit*T.woodRadius(tree,k,s.inset);
     assert.ok(paws+1.23*r.unit<line*h);
     assert.ok(r.cx>.29*w&&r.cx<.71*w)
   }
 }
});

// Inspect the pose that reaches the screen, including the final transform
// when several atlas cells have been blended into one reusable patch.
test('V44 · Canvas bends under the wood, walks inverted and climbs onto the same spot',async t=>{
 const sizes=new Map([...motion.sheets,...wild.sheets,...jumps.sheets].map(([key,w,h])=>[key,[w,h]]));
 let delay=false;
 class Image{
   set src(v){
     this.key=v.split('?')[0];
     if(delay&&sizes.has(this.key))return;
     [this.width,this.height]=sizes.get(this.key)||[1254,1254];
     this.complete=true;this.naturalWidth=this.width;this.onload?.()
   }
 }
 const poses=[],gradient=()=>({addColorStop:quiet});
 function canvas(){
   const out={width:1,height:1},stack=[];
   let a=1,b=0,c=0,d=1,x=0,y=0;
   const ctx=new Proxy({createLinearGradient:gradient,createRadialGradient:gradient,
     save(){stack.push([a,b,c,d,x,y])},
     restore(){[a,b,c,d,x,y]=stack.pop()},
     translate(u,v){x+=a*u+c*v;y+=b*u+d*v},
     scale(u,v){a*=u;b*=u;c*=v;d*=v},
     rotate(rad){
       const h=Math.cos(rad),k=Math.sin(rad);
       [a,b,c,d]=[a*h+c*k,b*h+d*k,c*h-a*k,d*h-b*k]
     },
     clearRect(){out.pose=false},
     drawImage(img,...args){
       if(!sizes.has(img.key)&&!img.pose)return;
       if(img.key)assert.ok(img.complete);
       if(out!==game){out.pose=true;return}
       assert.ok([...args,a,b,c,d,x,y].every(Number.isFinite));
       poses.push({x,y,d})
     }
   },{get:(o,k)=>o[k]??quiet});
   out.getContext=()=>ctx;
   return out
 }
 const game=canvas(),map=canvas();
 const env={Image,matchMedia:()=>({matches:false}),innerWidth:390,innerHeight:844,
   devicePixelRatio:1,addEventListener:quiet,
   document:{getElementById:id=>id==='game'?game:map,createElement:canvas}};
 for(const [key,value] of Object.entries(env)){
   const old=Object.getOwnPropertyDescriptor(globalThis,key);
   t.after(()=>old?Object.defineProperty(globalThis,key,old):delete globalThis[key]);
   Object.defineProperty(globalThis,key,{value,configurable:true})
 }
 const {Scene}=await import('../dist/scene.js');
 await Scene.ready;
 for(const pending of [true,false])for(const angle of [0,Math.PI]){
   Scene.reset();delay=pending;
   const s=start(T.trees[7],1,angle);
   function draw(){
     poses.length=0;Scene.draw(s,s.time);
     assert.ok(poses.length>0);
     return poses.at(-1)
   }
   assert.ok(draw().d>0);
   advance(s,.63*s.hook.duration);
   assert.ok(draw().d<0);
   advance(s,1.6);
   for(const drift of [0,1,-1]){
     advance(s,.28,drift);
     const grip=draw(),r=lens(s,390,844),diameter=2*T.woodRadius(s.tree,s.band,s.inset);
     assert.ok(grip.d<-.75);
     assert.ok(Math.abs(grip.x-r.cx)<.01&&Math.abs(grip.y-r.cy-diameter*r.unit)<.05*r.unit)
   }
   const inset=s.inset;
   T.action(s,'grasp',quiet);
   advance(s,1.5);
   assert.equal(s.inset,inset);assert.ok(draw().d>0)
 }
});
