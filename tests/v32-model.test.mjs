import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {camera} from '../dist/follow.js';
import {MAT,Mesh} from '../dist/mesh.js';
import {sammy,scentPulse} from '../dist/animal.js';

function observe(s,detail=false){
 const m=new Mesh(48000),face=new Float32Array(6);
 sammy(m,s,camera(s,.46).body,detail,null,null,face);
 let ears=0,fibres=0,uv=null;
 for(let i=0;i<12*m.n;i+=12){
   const u=m.v[i+9],v=m.v[i+10],kind=m.v[i+11];
   if(kind===MAT.fur&&u>=4&&u<=5)ears++;
   if(kind===MAT.hair)fibres++;
   if(kind===MAT.eye){
     if(!uv)uv=[u,v];
     assert.ok(u>526&&u<672&&v>450&&v<575)
   }
 }
 return {ears,fibres,face,uv,count:m.n}
}

test('Two short sniffs and a quieter breath settle smoothly between pulses',()=>{
 for(const [t,h] of [[0,0],[.51,1],[.755,.77],[1.62,.48],[2.54,0]]){
   assert.ok(Math.abs(scentPulse(t)-h)<1e-8);
   assert.ok(Math.abs(scentPulse(t+2.54)-h)<1e-8)
 }
 let previous=0;
 for(let i=0;i<2540;i++){
   const h=scentPulse(i*.001);
   assert.ok(h>=0&&h<=1&&Math.abs(previous-h)<.021);
   previous=h
 }
});

test('Both detail levels keep the ear nap, face direction and iris on the same portrait',()=>{
 const s=Object.assign(T.visitor(T.create()),{time:1.65,turntable:.299,zoom:1,portrait:true,closeUp:true});
 const mobile=observe(s),close=observe(s,true);
 assert.ok(mobile.ears>550&&close.ears>1000);
 assert.ok(mobile.fibres>15000&&close.fibres>34000);
 assert.ok(mobile.count<24000&&close.count<47000);
 assert.deepEqual(mobile.face,close.face);
 assert.deepEqual(mobile.uv,close.uv);
 assert.ok(Math.abs(Math.hypot(...close.face.slice(0,3))-1)<1e-5)
});

test('The eyes find a nearby object before the head turns, and quiet motion suppresses both',()=>{
 const s=Object.assign(T.create(),{z:63,side:-1,openingPose:0});
 const idle=observe(s);
 s.notice={eyes:1,head:0,bearing:1};
 const lead=observe(s);
 assert.deepEqual(lead.face,idle.face);
 assert.ok(lead.uv[0]>idle.uv[0]+4&&lead.uv[1]<idle.uv[1]-3);
 s.notice.head=1;
 const turned=observe(s);
 assert.ok(turned.face[1]<idle.face[1]-.1);
 s.gentle=true;
 const quiet=observe(s);
 s.notice=null;
 assert.deepEqual(quiet,observe(s))
});

test('Canvas follows the launch orbit and the first paw contact in 18 distinct projections',async()=>{
 const {sheets,rear}=await import('../dist/jump-poses.js');
 assert.equal(rear.length,18);
 assert.equal(new Set(rear.map(row=>row.slice(0,3).join(','))).size,18);
 for(const [index,x,y,w,h,dx,dy] of rear){
   const [,width,height]=sheets[index];
   assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=width&&y+h<=height);
   assert.ok(dx<0&&dx+w>0&&dy<0&&dy+h>0)
 }
});
