import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {camera,project} from '../dist/follow.js';
import {track} from '../dist/forest.js';
import {ActorMesh,sub,unit,distance} from '../dist/mesh.js';
import {sammy} from '../dist/animal.js';
import {lens,followDrop} from '../dist/bough.js';

const w=320,h=740,quiet=()=>{};
const gaze=frame=>unit(sub(frame.focus,frame.eye));
function start(tree,band,inset,zoom=0,gentle=false,back=false){
 const s=T.create({v:1,length:T.LENGTH,realm:'wild',mode:'top',tree:tree.id,link:tree.link!=null,
   x:tree.x,z:tree.z,side:tree.side,alt:T.branchHeight(tree,band),band,
   inset:inset*T.limbLength(tree,band),found:[]});
 assert.equal(s.tree,tree);
 return Object.assign(s,{gentle,camera:zoom,pathDir:back?-1:1})
}
function advance(s,dt){
 for(let i=0;i<120*dt;i++)T.navigate(s,1/120,{x:0,z:0},quiet)
}

test('V47 · the camera glides through lift-off, first contact and return to walking',()=>{
 for(const [i,tree] of T.boughs.entries()){
   const dt=1/[30,60,120][i%3];
   const s=start(tree,i%3,Math.floor(i/3)%3/2,[.177,0,-.16][i%3],i%4===0,i%5===0);
   let prev=camera(s,w/h),velocity;
   T.action(s,'drop',quiet);
   const b=s.transit,goal=track(b.z,b.x,b.side);
   for(let j=1;j*dt<b.prep+b.duration+.52;j++){
     advance(s,dt);
     const f=camera(s,w/h,prev,dt),travel=sub(f.eye,prev.eye);
     const p=project(f,f.hero,w,h);
     assert.ok(p.x>.14*w&&p.x<.86*w&&p.y>.25*h&&p.y<.72*h);
     assert.ok(distance(gaze(f),gaze(prev))<4.2*dt);
     const a=b.elapsed-b.prep,c=a-b.duration;
     if(Math.min(Math.abs(a),Math.abs(c))<.05)assert.ok(distance(travel,velocity)<146*dt*dt);
     if(b.t>.9&&b.land<.12){
       const q=project(f,goal,w,h);
       assert.ok(q.x>.12*w&&q.x<.88*w&&q.y>.28*h&&q.y<.8*h)
     }
     if(!s.transit)assert.ok(distance(f.eye,prev.eye)<5*dt);
     prev=f;velocity=travel
   }
   assert.equal(s.mode,'walk')
 }
});

test('V47 · a drop requested at the instant of a branch catch carries the incoming view',()=>{
 const dt=1/60;
 for(const tree of [T.trees[3],T.trees[11]]){
   const s=start(tree,2,0);
   assert.ok(T.jumpTo(s,0,quiet));
   let frame=camera(s,w/h);
   while(s.mode==='swing'){
     advance(s,dt);frame=camera(s,w/h,frame,dt)
   }
   assert.ok(s.impact>0);
   T.action(s,'drop',quiet);
   assert.equal(s.transit.kind,'bough');
   while(s.transit){
     advance(s,dt);
     const next=camera(s,w/h,frame,dt);
     assert.ok(distance(gaze(frame),gaze(next))<.09);
     frame=next
   }
 }
});

test('V47 · keep the articulated brush and four paws in portrait through recovery',()=>{
 const mesh=new ActorMesh(),joints=new Float32Array(27),dt=1/60;
 for(const args of [[T.trees[3],0,0],[T.trees[11],1,0,.177],[T.trees[5],2,1],
   [T.trees[12],2,0,0,true],[T.boughs.find(t=>t.link!=null&&t.id===4),0,0,.177]]){
   const s=start(...args);
   let frame=camera(s,w/h);
   T.action(s,'drop',quiet);
   for(let i=1;s.transit;i++){
     advance(s,dt);frame=camera(s,w/h,frame,dt);
     if(!s.transit?.t||i%4)continue;
     sammy(mesh.clear(),s,frame.body,false,joints);
     for(const j of [9,12,15,18,21,24]){
       const p=project(frame,joints.subarray(j,j+3),w,h);
       assert.ok(p.x>.02*w&&p.x<.98*w&&p.y>.12*h&&p.y<(j<15?.83:.77)*h)
     }
   }
 }
});

test('V47 · Canvas damps the kick at take-off and tracks the eased height above the path',()=>{
 for(const k of [0,1,2])for(const reduce of [false,true]){
   const s=start(T.trees[5],k,.5);
   T.action(s,'drop',quiet);
   const b=s.transit;
   function view(t){
     b.elapsed=b.prep+t*b.duration;b.t=Math.max(0,t);s.h=T.boughHeight(b,b.t);
     return followDrop(lens(s,w,h,reduce),s,w,h,reduce)
   }
   const before=view(-1e-5),after=view(1e-5);
   for(const key of ['cx','cy','unit'])assert.ok(Math.abs(after[key]-before[key])<1e-4);
   const fall=view(.87);
   assert.ok(Math.abs(fall.alt-s.h)<.05);
   const touch=view(1);
   assert.equal(touch.cx,.5*w);assert.equal(touch.cy,.64*h);
   assert.equal(touch.alt,0)
 }
});
