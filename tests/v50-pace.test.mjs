import test from 'node:test';
import assert from 'node:assert/strict';
import {thumb,readPad} from '../dist/controls.js';
import * as T from '../dist/trail.js';

const quiet=()=>{};
const start=()=>T.create({v:1,length:T.LENGTH,realm:'wild',z:14,x:0,found:[]});
const near=(actual,expected,tolerance=.01)=>
  assert.ok(Math.abs(actual-expected)<tolerance,`${actual} ≈ ${expected}`);
function drag(pull,free=false,angle=0,r=36){
 const dead=free?8:r*.086,length=dead+(r-dead)*pull;
 return {...thumb(length*Math.sin(angle),-length*Math.cos(angle),r,free,false),analog:true}
}
function pad(amount){
 return {...readPad({mapping:'standard',axes:[0,-(.15+.82*amount)],buttons:[]}),analog:true}
}
function hold(s,i,n=80,hz=120){
 for(let j=0;j<n;j++)s=T.navigate(s,1/hz,i,quiet);
 return s
}

test('V50 · a steady middle band on the joystick and a free drag leaves room for a faster push',()=>{
 for(const r of [27.26,36,43.5])for(const free of [false,true]){
   for(const [amount,speed] of [[.5,1.24],[.84,2.78],[1,2.78],[1.24,2.78],[1.65,5.25]]){
     const i=drag(amount,free,0,r);
     near(i.pull,amount);
     const s=hold(start(),i);
     near(s.speed,speed);
     if(speed===2.78)assert.equal(s.creep+s.rapid,0)
   }
 }
});

test('V50 · both ramps are monotone, reversible and smooth on touch and gamepad',()=>{
 // Sample the flat roof, where the full displacement is applied in a
 // single step without the chase velocity or a change in terrain slope.
 const roof=()=>Object.assign(start(),{mode:'roof',den:T.dens[1],z:T.dens[1].z+2});
 for(const [source,edge] of [[drag,1.72],[pad,1]]){
   let last=0;
   const s=roof();
   for(let j=0;j<=200;j++){
     hold(s,source(edge*j/200),1);
     assert.ok(s.speed>=last-1e-8&&s.speed-last<.108);
     last=s.speed
   }
   near(last,5.25);
   for(let j=200;j>=0;j--){
     hold(s,source(edge*j/200),1);
     assert.ok(s.speed<=last+1e-8&&last-s.speed<.108);
     last=s.speed
   }
   near(last,0)
 }
});

test('V50 · stay in the relaxed run while steering and while easing off a sprint',()=>{
 for(const hz of [30,60,120]){
   // Use the long dry stretch beyond both guided turns on the bank.
   const s=hold(Object.assign(start(),{z:150}),drag(1.7),hz*.7,hz);
   near(s.speed,5.25);
   assert.ok(s.rapid>.99);
   hold(s,drag(1.1),Math.ceil(hz*.5),hz);
   for(let j=0;j<hz*2;j++){
     hold(s,drag(1.04+.19*Math.sin(13*j/hz),false,.35*Math.sin(8*j/hz)),1,hz);
     near(s.speed,2.78,.06);assert.equal(s.rapid,0)
   }
   hold(s,drag(.5),Math.ceil(hz*.5),hz);
   near(s.speed,1.24);assert.equal(s.creep,1);
   hold(s,{x:0,z:0},Math.ceil(hz*.24),hz);
   assert.equal(s.speed,0)
 }
});

test('V50 · stride weights change smoothly and the feet keep their phase through both transitions',()=>{
 const s=Object.assign(start(),{z:150});
 let walkBlend=0,fastBlend=0;
 for(let j=0;j<=480;j++){
   const pull=.5+1.15*(1-Math.abs(j/240-1));
   const {creep,rapid,gait}=s;
   hold(s,drag(pull),1);
   assert.ok(Math.abs(s.creep-creep)<=9.5/120+1e-8);
   assert.ok(Math.abs(s.rapid-rapid)<=8/120+1e-8);
   assert.ok((s.gait-gait+1)%1<.065);
   if(s.creep>.05&&s.creep<.95)walkBlend++;
   if(s.rapid>.05&&s.rapid<.95)fastBlend++
 }
 assert.ok(walkBlend>15&&fastBlend>15)
});

test('V50 · relaxed run and sprint share one control across paths, wood, bridge and canopy',()=>{
 const d=T.dens[1],t=T.trees[5];
 const surfaces=[
   [start,T.speeds],
   [()=>T.aroundHome(start()),T.speeds],
   [()=>T.journey(start(),1),T.speeds],
   [()=>Object.assign(start(),{mode:'den',den:d,z:d.z+.8}),T.speeds.map(v=>.92*v)],
   [()=>Object.assign(start(),{mode:'roof',den:d,z:d.z+.8}),T.speeds],
   [()=>Object.assign(start(),{mode:'water',z:T.WATER+2.6,waterDir:1}),[1.16,2.36,3.54]],
   [()=>Object.assign(start(),{mode:'top',tree:t,band:1,perch:1,perched:true,
     alt:8,inset:T.limbLength(t,1)*.86}),[1.21,2.72,3.8]]
 ];
 for(const [create,rates] of surfaces)for(const inputs of [
   [drag(.5),drag(1.1),drag(1.7)],[pad(.5),pad(.75),pad(1)]
 ]){
   for(const [k,input] of inputs.entries()){
     const s=create();s.paceId=(k+1)%3;
     near(hold(s,input).speed,rates[k]);
     assert.equal(s.paceId,(k+1)%3)
   }
 }
 const log=()=>Object.assign(start(),{mode:'log',z:28.35,x:T.logX(28.35)});
 for(const [i,pull] of [.5,1,1.7].entries()){
   const s=hold(log(),drag(pull),67);
   near(s.speed*Math.hypot(1,T.logSlope(s.z)),T.speeds[i],.025)
 }
});
