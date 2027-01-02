import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {camera,project} from '../dist/follow.js';
import {limb,base,trunkAt,trunkWidth} from '../dist/forest.js';
import {sub,distance,unit} from '../dist/mesh.js';

const w=320,h=740,dt=1/60,idle={x:0,z:0},quiet=()=>{};
const gaze=f=>unit(sub(f.focus,f.eye));
function perch(t,k,run=0){
 return T.create({v:1,length:T.LENGTH,realm:'wild',mode:'top',tree:t.id,x:t.x,z:t.z,
   spur:t.spur,side:t.side,band:k,alt:T.branchHeight(t,k),inset:run*T.limbLength(t,k),found:[]})
}
function advance(s,input=idle){
 for(let i=0;i<2;i++)T.step(s,dt/2,input,quiet)
}

test('V49 · aim above the current tier and keep both pads in portrait on the curved approach',()=>{
 let jumps=0;
 for(const t of T.spurs)for(const k of [0,1]){
   if(T.highestLanding(t,k)===k)continue;
   const next=T.partner(t),pad=limb(next,k+1);
   for(const run of [0,1]){
     const s=perch(t,k,run);
     s.camera=.177;s.gentle=!run;
     assert.ok(T.aimAt(s,k+1));
     for(let i=0;i<45;i++)advance(s);
     assert.ok(s.depression<-.99);
     let prev=camera(s,w/h);
     for(const point of [limb(t,k),pad]){
       const p=project(prev,point,w,h);
       assert.ok(p.x>.15*w&&p.x<.85*w&&p.y>.21*h&&p.y<.8*h)
     }
     assert.ok(T.jumpTo(s,k+1,quiet));
     const end=s.launch+s.duration+T.SETTLE;
     for(let i=0;i*dt<end;i++){
       advance(s);
       const frame=camera(s,w/h,prev,dt),p=project(frame,frame.hero,w,h);
       assert.equal(frame.roll,0);
       assert.ok(distance(gaze(prev),gaze(frame))<.075);
       assert.ok(p.x>.28*w&&p.x<.72*w&&p.y>.3*h&&p.y<.73*h);
       if(s.mode==='swing'){
         const q=project(frame,pad,w,h);
         assert.ok(q.x>.12*w&&q.x<.86*w&&q.y>.2*h&&q.y<.78*h)
       }
       prev=frame
     }
     assert.equal(s.tree,next);assert.equal(s.band,k+1);jumps++
   }
 }
 assert.ok(jumps>0)
});

test('V49 · the wider gap opens the lens through the crest and restores the chosen zoom at contact',()=>{
 const flights=[0,5].map(id=>{
   const s=perch(T.trees[id],0);
   s.camera=.13;
   assert.ok(T.jumpTo(s,0,quiet));
   const sample=t=>{
     s.elapsed=s.launch+t*s.duration;
     return camera(s,w/h)
   };
   const crest=sample(.5),contact=sample(1);
   assert.equal(contact.fov,59);
   assert.equal(s.camera,.13);
   return crest
 });
 const [short,long]=flights;
 assert.ok(long.fov>short.fov+1);
 assert.ok(distance(long.eye,long.hero)>distance(short.eye,short.hero)+.4)
});

test('V49 · the climb camera eases through the first pull and braking at different refresh rates',()=>{
 for(const hz of [30,60,120]){
   const t=T.trees[3];
   const s=T.create({v:1,length:T.LENGTH,realm:'wild',mode:'climb',tree:t.id,x:t.x,z:t.z,
     side:t.side,alt:3,band:0,found:[]});
   let prev=camera(s,w/h);
   for(let j=0;j<1.6*hz;j++){
     for(let i=0;i<120/hz;i++)T.step(s,1/120,{z:j<hz?1:0,x:0,sprint:true},quiet);
     const frame=camera(s,w/h,prev,1/hz);
     assert.ok(distance(gaze(prev),gaze(frame))*hz<.65);
     if(j>.7*hz&&j<hz)assert.ok(Math.abs((frame.eye[1]-prev.eye[1])*hz-2.65)<.12);
     prev=frame
   }
 }
});

test('V49 · an obstructed lens swings clear of real bark while photo and manual views stay fixed',()=>{
 const t=T.trees[1],root=base(t);
 function clearance(f){
   let gap=Infinity;
   for(let j=0;j<=96;j++){
     const point=f.eye.map((v,i)=>v+(f.hero[i]-v)*j/96);
     const height=point[1]-root[1];
     gap=Math.min(gap,distance(point,trunkAt(t,height,root))-trunkWidth(height))
   }
   return gap
 }
 for(const hz of [30,60,120]){
   const s=perch(t,0),initial=camera(s,w/h);
   assert.ok(clearance(initial)<-.1);
   let prev=initial;
   for(let i=0;i<hz;i++){
     const frame=camera(s,w/h,prev,1/hz);
     assert.ok(distance(gaze(prev),gaze(frame))*hz<1);
     assert.ok(distance(prev.eye,frame.eye)*hz<5);
     prev=frame
   }
   assert.ok(clearance(prev)>.15);
   const a=project(initial,initial.hero,w,h),b=project(prev,prev.hero,w,h);
   assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<.2)
 }
 for(const mode of ['photo','manual']){
   const s=perch(t,0);
   if(mode==='photo')s.photo=true;
   else s.orbit.pan=.08;
   const initial=camera(s,w/h);
   let frame=initial;
   for(let i=0;i<60;i++)frame=camera(s,w/h,frame,dt);
   assert.ok(distance(initial.eye,frame.eye)<1e-6)
 }
});
