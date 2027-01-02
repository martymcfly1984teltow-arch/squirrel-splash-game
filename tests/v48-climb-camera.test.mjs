import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {project,camera} from '../dist/follow.js';
import {base,trunkAt} from '../dist/forest.js';
import {ActorMesh,sub,unit,distance,add,dot} from '../dist/mesh.js';
import {sammy} from '../dist/animal.js';

const w=320,h=740,idle={x:0,z:0},quiet=()=>{};
const gaze=f=>unit(sub(f.focus,f.eye));
function start(t,distance,dz=0,reverse=false,gentle=false,zoom=.177){
 const dx=Math.sign(t.x)*distance;
 const s=T.create({v:1,length:T.LENGTH,realm:'wild',mode:'walk',x:t.x-dx,z:t.z-dz,side:t.side,
   yaw:Math.atan2(dx,dz),found:[]});
 const length=Math.hypot(dx,dz);
 Object.assign(s,{gentle,camera:zoom,pathDir:reverse?-1:1,reverse:+reverse,dx:dx/length,dz:dz/length});
 if(distance>1.3||dz){
   assert.ok(T.prepare(s));
   T.aimJump(s,{x:s.dx,z:s.dz,power:1});
 }
 return s
}
function jump(s,t){
 if(s.charging)T.release(s,quiet);
 else T.action(s,'jump',quiet);
 assert.equal(s.bound?.oak,t);
 return s.bound
}

test('V48 · the lens turns towards the wrists before contact and follows the first pull at 30, 60 and 120 Hz',()=>{
 for(const t of T.trees)for(const reverse of [false,true]){
   const s=start(t,1.24,0,reverse,t.id%2===0,[.177,0,-.16][t.id%3]);
   const dt=1/[30,60,120][t.id%3],root=base(t);
   let frame=camera(s,w/h);
   const b=jump(s,t),anchor=trunkAt(t,b.rise,root);
   for(let j=0;j*dt<b.duration+.73;j++){
     for(let i=0;i<120*dt;i++)T.step(s,1/120,idle,quiet);
     const f=camera(s,w/h,frame,dt),p=project(f,f.hero,w,h);
     assert.ok(p.x>.23*w&&p.x<.77*w&&p.y>.25*h&&p.y<.72*h);
     assert.ok(distance(gaze(f),gaze(frame))<dt*4.45);
     assert.ok(distance(frame.eye,f.eye)<dt*27);
     const age=s.time-b.duration;
     if(age>-.105&&age<.13){
       const q=project(f,anchor,w,h);
       assert.ok(q.x>.08*w&&q.x<.92*w&&q.y>.2*h&&q.y<.75*h);
       // The shortest distance between the line of sight and the
       // stem must still clear the solid bark on the return trip.
       const ray=sub(f.eye,f.hero);
       const u=T.clamp(dot(sub(anchor,f.hero),ray)/dot(ray,ray),0,1);
       const nearest=add(f.hero,ray,u);
       const height=nearest[1]-root[1];
       assert.ok(distance(nearest,trunkAt(t,height,root))>T.stemWidth(height))
     }
     frame=f
   }
   assert.equal(s.mode,'climb');
   assert.equal(s.transfer,null);
   assert.ok(s.alt>b.rise+.8)
 }
});

test('V48 · four paws and the brush remain in portrait through diagonal catches',()=>{
 const mesh=new ActorMesh(),joints=new Float32Array(27),dt=1/60;
 for(const id of [3,5,10,12])for(const reverse of [true,false]){
   const t=T.trees[id],s=start(t,1.94,1.56,reverse,id===10);
   let frame=camera(s,w/h);
   const b=jump(s,t);
   for(let i=0;i*dt<b.duration+.42;i++){
     T.step(s,dt/2,idle,quiet);T.step(s,dt/2,idle,quiet);
     frame=camera(s,w/h,frame,dt);
     if(s.time<b.duration-.115)continue;
     sammy(mesh.clear(),s,frame.body,false,joints);
     for(const j of [9,12,15,18,21,24]){
       const q=project(frame,joints.subarray(j,j+3),w,h);
       assert.ok(q.x>.02*w&&q.x<.98*w&&q.y>.12*h&&q.y<.95*h,[id,reverse,s.time,j,q.x,q.y].join(' '))
     }
   }
 }
});
