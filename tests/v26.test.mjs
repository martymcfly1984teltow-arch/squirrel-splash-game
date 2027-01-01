import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {camera,project} from '../dist/follow.js';
import {forest,along,track} from '../dist/forest.js';
import {MAT,Mesh,dot,sub,distance} from '../dist/mesh.js';
import {sammy} from '../dist/animal.js';
import {lilyPads,frogPad,padPose,openWater,muzzleDrop} from '../dist/water.js';

const noop=()=>{};
const at=(z,dir,side=0)=>Object.assign(T.create(),{z,side,pathDir:dir,dz:dir,openingPose:0,
  reverse:+(dir<0),yaw:dir<0?Math.PI:0});
function wait(s,seconds){
 for(let i=0;i<Math.round(120*seconds);i++)T.step(s,1/120,{x:0,z:0},noop)
}

test('V26 · the new forest floor fits the original static budget and each pad is on open water',()=>{
 const tally=[],pads=[...lilyPads,frogPad],anchors=pads.map(p=>T.routePoint(p.z,0,p.x));
 const present=new Set();
 let vertices=0;
 forest(({m})=>{
   vertices+=m.n;
   for(let i=11;i<m.n*12;i+=12){
     const kind=m.v[i];
     tally[kind]=(tally[kind]||0)+1;
     if(kind===MAT.lily)for(const p of anchors){
       if(Math.hypot(m.v[i-2]-p.x,m.v[i-1]-p.y)<.001)present.add(p)
     }
   }
 });
 assert.ok(vertices<500000);
 assert.ok(tally[MAT.root]>6000&&tally[MAT.oakLeaf]>6000&&tally[MAT.birch]>2500);
 assert.equal(present.size,pads.length);
 for(const p of pads)assert.ok(openWater(p.z,p.x))
});

test('V26 · dragonflies land and depart, disturbance keeps them clear and reduced motion stills the pad',()=>{
 const s=T.create();
 for(const p of lilyPads){
   const pose=(t,shy=0)=>padPose({...s,time:t},p,p.phase,shy);
   const times=Array.from({length:76},(_,j)=>j*.1);
   assert.ok(times.some(t=>pose(t).rest===1));
   assert.ok(times.some(t=>pose(t).rest===0));
   assert.ok(times.every(t=>pose(t,1).rest===0&&Math.abs(pose(t).height+.145)<.015));
   const still=time=>padPose({...s,time,gentle:true},p,p.phase);
   assert.deepEqual(still(0),still(18))
 }
});

test('V26 · the three sips finish before the shake and the actual muzzle stays in view on every stone',()=>{
 const m=new Mesh(),head=new Float32Array(6);
 for(const dir of [-1,1])for(const d of T.stops.slice(3,-1)){
   const z=T.WATER+d,s=Object.assign(at(z,dir),{mode:'water',bridge:true,waterDir:dir});
   s.yaw+=Math.atan(T.spanSlope(z));
   T.action(s,'groom',noop);wait(s,2.4);
   assert.equal(muzzleDrop(s,0),null);
   wait(s,.72);
   const sip=T.drinkPose(s),f=camera(s,.39);
   assert.ok(sip.view>.98&&sip.lower<.03&&Math.abs(sip.shake)>.33);
   assert.ok(muzzleDrop(s,0).x>0&&muzzleDrop(s,1).x<0);
   assert.equal(muzzleDrop({...s,gentle:true},0),null);
   for(const detail of [false,true]){
     sammy(m.clear(),s,f.body,detail,null,null,head);
     const nose=project(f,head.subarray(3),1,1);
     assert.ok(Math.abs(Math.hypot(...head.subarray(0,3))-1)<1e-5);
     assert.ok(nose.x>.12&&nose.x<.88&&nose.y>.33&&nose.y<.69);
     assert.ok(m.n<(detail?47000:24000))
   }
   wait(s,.9);
   assert.ok(T.canDrink(s)&&!muzzleDrop(s,1));
   assert.equal(s.splashes.length,0)
 }
});

test('V26 · eyes lead the head and the lens, then give back the original view in both directions',()=>{
 const item=T.curios[6];
 for(const dir of [-1,1]){
   const s=at(item.z-2.37*dir,dir);
   wait(s,.05);
   assert.ok(s.notice.eyes>s.notice.head&&s.notice.lens===0);
   wait(s,.63);
   const normal=()=>camera({...s,notice:null},.4);
   const frame=camera(s,.4);
   assert.equal(s.notice.item,item);
   assert.ok(s.notice.bearing*dir<0&&s.notice.head>.99&&frame.fov<normal().fov-3);
   const p=project(frame,track(item.z,item.x,item.side,.24),1,1);
   assert.ok(p.x>.1&&p.x<.9);
   assert.ok(!T.snapshot(s).notice);
   for(const extra of [{gentle:true},{photo:true},{orbit:{...s.orbit,pan:.5}}]){
     const manual={...s,...extra};
     assert.deepEqual(camera(manual,.4).eye,camera({...manual,notice:null},.4).eye)
   }
   wait(s,3);
   assert.equal(s.notice.lens,0);
   assert.deepEqual(camera(s,.4).eye,normal().eye);
   s.album.items|=1<<item.id;wait(s,.1);
   assert.ok(!s.notice)
 }
});

test('V26 · the camera clears the high bank on return jumps and frames both paths in portrait',()=>{
 for(const [z,side] of [[126,0],[64,-1],[72,1],[138,0],[154,0],[110,0]])for(const dir of [-1,1]){
   const s=Object.assign(at(z,dir,side),{charge:.7,takeoff:5.25,speed:5.25,lead:.88});
   const b=T.plan(s),goal=track(b.toZ,b.toX,side);
   for(const aspect of [.39,.462,.61])for(const t of [.01,.23,.5,.75,.98]){
     const j={...s,...T.jumpPoint(b,t),bound:{...b,t}},f=camera(j,aspect);
     const run=dot(sub(f.eye,f.body.origin),along(j.z));
     assert.ok(f.eye[1]-T.elevation(j.z+run)>.59);
     for(const p of [f.hero,goal]){
       const point=project(f,p,1,1);
       assert.ok(point.x>.14&&point.x<.86&&point.y>.17&&point.y<.81)
     }
   }
 }
});

test('V26 · the summit opens out once, respects manual panning and stays still with reduced motion',()=>{
 const s=T.oakClimb(T.create());s.alt=12;
 const start=camera(s,.46);
 wait(s,1);
 const partial=s.summitView;
 assert.ok(partial>0&&partial<1);
 s.orbit.pan=.4;wait(s,.6);
 assert.equal(s.summitView,partial);
 s.orbit.pan=0;wait(s,2);
 const end=camera(s,.46);
 assert.equal(s.summitView,1);
 assert.ok(end.fov>start.fov&&distance(end.eye,start.eye)>.5);
 assert.deepEqual(camera({...s,gentle:true},.46).eye,start.eye)
});
