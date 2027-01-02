import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {lens,chaseLens} from '../dist/bough.js';
import * as motion from '../dist/sammy.js';
import * as wild from '../dist/atlas.js';
import * as jump from '../dist/jump-poses.js';

test('V46 · Canvas keeps the push, first grip and facing continuous across a branch jump',async t=>{
 const sizes=new Map(),cells=new Map(),samples=[];
 for(const [name,atlas] of Object.entries({motion,wild,jump})){
   atlas.sheets.forEach(([key,w,h])=>sizes.set(key,[w,h]));
   atlas.frames.concat(atlas.rear||[]).forEach(([page,x,y,w,,dx],i)=>{
     cells.set([atlas.sheets[page][0],x,y].join(),{name,i,centre:dx+w/2})
   })
 }
 let pending=false,sign,anchor;
 class Image{
   set src(v){
     this.key=v.split('?')[0];
     if(pending&&sizes.has(this.key))return;
     [this.width,this.height]=sizes.get(this.key)||[1254,1254];
     this.complete=true;this.naturalWidth=this.width;this.onload?.()
   }
 }
 const quiet=()=>{},gradient=()=>({addColorStop:quiet});
 function canvas(){
   const out={width:1,height:1},stack=[];
   let scale=1,dy=0;
   const c=new Proxy({createLinearGradient:gradient,createRadialGradient:gradient,
     save(){stack.push([scale,dy])},restore(){[scale,dy]=stack.pop()},
     scale(x){scale*=x},translate(x,y){dy+=y},
     clearRect(){out.pose=false},
     drawImage(img,x,y){
       if(sizes.has(img.key)){
         assert.ok(img.complete);
         samples.push({...cells.get([img.key,x,y].join()),weight:c.globalAlpha});
         out.pose=true
       }
       if(out===game&&(img.pose||sizes.has(img.key))){sign=Math.sign(scale);anchor=dy}
     }
   },{get:(o,k)=>o[k]??quiet});
   out.getContext=()=>c;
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
 for(const delayed of [true,false])for(const tree of [T.trees[5],T.trees[11]])for(const band of [0,2]){
   Scene.reset();pending=delayed;
   const s=T.create({v:1,length:T.LENGTH,realm:'wild',mode:'top',tree:tree.id,side:tree.side,
     x:tree.x,z:tree.z,band:2,alt:12,inset:0,found:[]});
   assert.ok(T.jumpTo(s,band,quiet));
   function draw(){
     sign=null;samples.length=0;Scene.draw(s,s.time);
     assert.ok(sign&&Math.abs(samples.reduce((v,p)=>v+p.weight,0)-1)<1e-6);
     return {sign,cells:samples.slice(),centre:sign*samples.reduce((v,p)=>v+p.weight*p.centre,0)}
   }
   const frame=dt=>{s.elapsed=s.launch+dt;return draw()};
   const push=frame(0);
   assert.deepEqual(frame(1e-8),push);
   const catchPose=frame(s.duration-1e-8);
   T.step(s,1/120,{x:0,z:0},quiet);
   assert.equal(s.tree,T.partner(tree));
   assert.deepEqual(draw(),catchPose);
   if(!pending){
     assert.equal(push.cells[0].i,jump.frames.length+7);
     assert.equal(catchPose.cells[0].i,jump.frames.length+8)
   }
   const rest=age=>{s.impact=T.SETTLE-age;return draw()};
   for(const age of [0,.15]){
     rest(age);
     const rig=chaseLens(lens(s,390,844,false,.657),s,390,844);
     const bark=rig.project(rig.reach,s.alt+T.branchSpring(s)-(age?.035:0));
     assert.ok(Math.abs(anchor-bark.y-.021*bark.u)<.001)
   }
   assert.deepEqual(rest(.32-1e-8).cells.map(p=>p.i),rest(.32+1e-8).cells.map(p=>p.i));
   assert.ok(Math.abs(rest(.849).centre-rest(.851).centre)<5)
 }
});
