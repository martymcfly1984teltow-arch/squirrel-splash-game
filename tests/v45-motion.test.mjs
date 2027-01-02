import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {ActorMesh,dot,sub,unit,distance} from '../dist/mesh.js';
import {base,trunkAt,trunkWidth,branchSection} from '../dist/forest.js';
import {camera,pose,project} from '../dist/follow.js';
import {sammy} from '../dist/animal.js';
import {lens} from '../dist/bough.js';

const silent=()=>{},mesh=new ActorMesh(),idle={x:0,z:0};
function hang(tree,band,sign,metres=1.15){
 return T.create({v:1,realm:'wild',length:T.LENGTH,tree:tree.id,side:tree.side,
   x:tree.x,z:tree.z,band,alt:T.branchHeight(tree,band),mode:'top',found:[],
   inset:T.reachFor(tree,band)-metres*tree.span/tree.chord,wrap:sign*Math.PI})
}
function joints(s,body,detail){
 const j=new Float32Array(27);
 sammy(mesh.clear(),s,body,detail,j);
 assert.ok(j.every(Number.isFinite));
 return Array.from({length:9},(_,i)=>j.subarray(i*3,i*3+3))
}

test('V45 · walking, sprinting and reversing keep loaded hands and feet fixed in world space',()=>{
 for(const sign of [-1,1]){
   const s=hang(T.trees[5],1,sign,2.1);
   const contacts=[0,0,0,0],swings=[0,0,0,0];
   let previous;
   for(let i=0;i<96;i++){
     const z=i<36?1:i<70?-1:0;
     T.navigate(s,1/60,{x:0,z,sprint:i<48},silent);
     const b=pose(s),ring=branchSection(s.tree,s.band,s.inset);
     assert.ok(dot(b.z,ring.axis)>.999);
     const paws=joints(s,b,sign>0).slice(5);
     if(previous){
       const fixed=paws.map((p,j)=>{
         const travel=distance(p,previous[j]);
         assert.ok(travel<.126,'paw moved '+travel+' m in one frame');
         if(travel<.00005)contacts[j]++;
         if(travel>.022)swings[j]++;
         return travel<.00005
       });
       assert.ok(fixed[0]||fixed[2],'supporting hind paw at '+i);
       assert.ok(fixed[1]||fixed[3],'supporting wrist at '+i)
     }
     previous=paws
   }
   assert.ok(contacts.every(n=>n>45)&&swings.every(n=>n>6));
   assert.equal(s.backing,0);
   assert.equal(s.speed,0);
   assert.equal(s.wrap,sign*Math.PI)
 }
});

test('V45 · a pull transfers weight around the bark without advancing along it',()=>{
 for(const sign of [-1,1])for(const hz of [30,60,120]){
   const s=hang(T.trees[7],1,sign),start=s.inset;
   T.action(s,'grasp',silent);
   let previous,first;
   for(let i=0;i<hz*1.2;i++){
     T.navigate(s,1/hz,idle,silent);
     assert.equal(s.inset,start);
     if(Math.abs(s.wrap)<.56)continue;
     const pads=s.boughGait.pads;
     const planted=pads.map(p=>p.lift<1e-8);
     assert.ok(planted[0]||planted[2]);
     assert.ok(planted[1]||planted[3]);
     const reaching=pads.findIndex(p=>p.lift>.01);
     if(reaching>=0)first??=reaching;
     const angles=pads.map(p=>p.angle+s.wrap);
     if(previous)for(let j=0;j<4;j++)if(planted[j]&&previous.planted[j])
       assert.ok(Math.abs(angles[j]-previous.angles[j])<1e-7);
     previous={angles,planted}
   }
   assert.equal(first%2,1);
   assert.equal(Math.abs(s.wrap),0);
   assert.equal(s.pullUp,null);
   assert.ok(!s.boughGait);
   assert.equal(s.mode,'top')
 }
});

test('V45 · the brush clears the stem and the portrait lens keeps the full pull in view',()=>{
 const w=320,h=740,dt=1/60;
 for(const [id,k,at] of [[7,1,1.15],[15,2,1.15],[5,0,4.5]])for(const sign of [-1,1]){
   const s=Object.assign(hang(T.trees[id],k,sign,at),{camera:.177,gentle:sign>0});
   const root=base(s.tree);
   let frame=camera(s,w/h),view=lens(s,w,h),last;
   T.action(s,'grasp',silent);
   for(let i=0;i<98;i++){
     T.navigate(s,dt,idle,silent);
     const next=camera(s,w/h,frame,dt),canvas=lens(s,w,h);
     const gaze=f=>unit(sub(f.focus,f.eye));
     assert.ok(dot(gaze(next),gaze(frame))>Math.cos(.041));
     assert.equal(next.roll,0);
     assert.ok(Math.abs(view.cy-canvas.cy)<.019*h);
     view=canvas;frame=next;
     if(i%3)continue;
     const points=joints(s,frame.body,false);
     for(const j of [3,4]){
       const p=points[j],y=p[1]-root[1];
       assert.ok(distance(p,trunkAt(s.tree,y,root))>trunkWidth(y)+.12);
       if(last)assert.ok(distance(p,last[j])<.64);
     }
     for(const point of points){
       const p=project(frame,point,w,h);
       assert.ok(p.x>.05*w&&p.x<.95*w&&p.y>.18*h&&p.y<.72*h)
     }
     last=points
   }
 }
});

test('V45 · a last-moment reversal retraces the free step at each simulation rate',()=>{
 for(const hz of [30,60,120]){
   for(let stop=1;stop<=hz*.6;stop++){
     const s=hang(T.trees[5],1,-1,2.1);
     for(let i=0;i<stop;i++)T.navigate(s,1/hz,{x:0,z:1},silent);
     const z=s.boughGait.pads.map(p=>p.z),inset=s.inset;
     T.navigate(s,1/hz,{x:0,z:-1},silent);
     const dx=(inset-s.inset)*s.tree.chord/s.tree.span;
     for(const [j,pad] of s.boughGait.pads.entries())
       assert.ok(Math.abs(dx+pad.z-z[j])*hz<6.2)
   }
 }
});
