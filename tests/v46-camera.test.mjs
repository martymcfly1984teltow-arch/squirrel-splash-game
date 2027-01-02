import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {camera,project} from '../dist/follow.js';
import {lens,chaseLens} from '../dist/bough.js';
import {limb} from '../dist/forest.js';
import {ActorMesh,sub,unit,distance} from '../dist/mesh.js';
import {sammy} from '../dist/animal.js';

const w=320,h=740,dt=1/60,quiet=()=>{};
function advance(s,z=0){
 for(let i=0;i<2;i++)T.navigate(s,dt/2,{x:0,z},quiet)
}
function run(id,band,target,zoom=0,gentle=false){
 const t=T.trees[id];
 const s=T.create({v:1,length:T.LENGTH,realm:'wild',mode:'top',tree:id,x:t.x,z:t.z,
   side:t.side,alt:T.branchHeight(t,band),band,inset:.76*T.limbLength(t,band),found:[]});
 Object.assign(s,{camera:zoom,gentle});
 for(let i=0;i<6;i++)advance(s,1);
 assert.ok(s.speed>0&&T.jumpTo(s,target,quiet));
 return s
}

test('V46 · the lens coasts through push-off and touchdown before turning back',()=>{
 for(const route of [[3,0,0],[5,2,2],[11,2,1],[10,2,0],[12,2,0]]){
   for(const [zoom,gentle] of [[0,false],[.177,false],[-.16,false],[0,true]]){
     const s=run(...route,zoom,gentle),tip=limb(T.partner(s.tree),s.toBand);
     const {launch,duration}=s,gaze=f=>unit(sub(f.focus,f.eye));
     let prev=camera(s,w/h),eyeStep,lookStep;
     for(let i=1;i*dt<launch+duration+T.SETTLE;i++){
       advance(s);
       const f=camera(s,w/h,prev,dt),travel=sub(f.eye,prev.eye),turn=sub(gaze(f),gaze(prev));
       const elapsed=i*dt-launch;
       assert.equal(f.roll,0);
       assert.ok(distance(gaze(f),gaze(prev))<.065);
       if(Math.min(Math.abs(elapsed),Math.abs(elapsed-duration))<.05){
         // A non-integral flight duration must not drop part of the last tick.
         assert.ok(distance(travel,eyeStep)<.016);
         assert.ok(distance(turn,lookStep)<.0025)
       }
       if(elapsed>=0&&elapsed<=duration){
         const q=project(f,tip,w,h);
         assert.ok(q.x>.17*w&&q.x<.83*w&&q.y>.2*h&&q.y<.74*h)
       }
       prev=f;eyeStep=travel;lookStep=turn
     }
   }
 }
});

test('V46 · paws and brush stay in the portrait during the approach, leap and recovery',()=>{
 const mesh=new ActorMesh(),joints=new Float32Array(27);
 for(const args of [[0,1,1,.177],[5,2,2],[11,1,0,.177],[12,2,0,0,true]]){
   const s=run(...args),stop=s.launch+s.duration+T.SETTLE;
   let frame=camera(s,w/h);
   for(let i=1;i*dt<stop;i++){
     advance(s);frame=camera(s,w/h,frame,dt);
     if(i%4)continue;
     sammy(mesh.clear(),s,frame.body,false,joints);
     for(const j of [9,12,15,18,21,24]){
       const p=project(frame,joints.subarray(j,j+3),w,h);
       assert.ok(p.x>.025*w&&p.x<.975*w&&p.y>.16*h&&p.y<(j<15?.89:.77)*h)
     }
   }
 }
});

test('V46 · Canvas eases into the chase during braking, reaching full weight at lift-off',()=>{
 const s=run(5,2,2),view=()=>chaseLens(lens(s,w,h),s,w,h);
 let prev=view(),early=false;
 while(s.mode==='swing'){
   advance(s);
   const v=view();
   if(v.dt<-T.LOAD&&v.chase>0)early=true;
   if(v.dt>=0)assert.equal(v.chase,1);
   assert.ok(Math.hypot(v.cx-prev.cx,v.cy-prev.cy)<.018*h);
   prev=v
 }
 assert.ok(early);
 assert.equal(prev.chase,1)
});
