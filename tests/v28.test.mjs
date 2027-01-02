import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {camera,pose,project} from '../dist/follow.js';
import {limb} from '../dist/forest.js';
import {chaseLens,lens} from '../dist/bough.js';
import {distance} from '../dist/mesh.js';

const quiet=()=>{};
const perch=(tree,band,fraction=0)=>T.create({v:1,length:T.LENGTH,realm:'wild',mode:'top',
 tree:tree.id,link:tree.link!=null,x:tree.x,z:tree.z,side:tree.side,alt:4*(band+1),band,
 inset:fraction*T.limbLength(tree,band),found:[]});
function advance(s,n=1,emit=quiet){
 for(let i=0;i<n;i++)T.step(s,1/120,{x:0,z:0},emit)
}

test('Both ends of the arc remain in portrait from the trunk to the tip, clear of the gold controls',()=>{
 for(const t of T.boughs)for(const k of [0,1,2])for(let j=0;j<=k;j++){
   const next=T.partner(t),end=limb(next,j),start=limb(t,k);
   for(const ratio of [0,.25,.5,.75,1])for(const zoom of [-.16,0,.177]){
     const s=perch(t,k,ratio);
     assert.ok(T.aimAt(s,j));
     Object.assign(s,{sight:1,depression:k-j,camera:zoom});
     for(const [w,h] of [[320,568],[320,740],[390,844],[768,1024]]){
       const frame=camera(s,w/h),p=project(frame,end,w,h),rig=lens(s,w,h);
       const tip=rig.project(t.span-T.reachFor(next,j),4*(j+1)+T.branchLift(next,j,0));
       for(const q of [p,project(frame,start,w,h),rig.project(rig.reach,4*(k+1)+T.branchLift(t,k,0)),tip]){
         assert.ok(q&&q.x>.1*w&&q.x<.88*w&&q.y>.18*h&&q.y<.81*h)
       }
       assert.ok(tip.x+Math.max(.48*tip.u,15)<w-76);
       for(let row=0;row<=k;row++){
         const gap=Math.hypot(p.x-(w-42),p.y-T.bandRow(h,row));
         assert.ok(gap>(w<360?53:61))
       }
     }
   }
 }
});

test('Stopping a run preserves the exact footing. A second choice brakes at the tip and lands once',()=>{
 for(const t of [T.trees[5],T.trees[11]])for(const k of [0,1,2]){
   const s=perch(t,k,1),events=[],emit=e=>events.push(e);
   const full=T.woodLeft(s);
   assert.ok(T.jumpTo(s,0,emit));advance(s,34,emit);
   assert.ok(T.runningUp(s)&&T.woodLeft(s)>0&&T.woodLeft(s)<full);
   const here=s.inset;
   T.action(s,'act',emit);
   assert.equal(s.mode,'top');assert.equal(s.speed,0);
   assert.equal(T.create(T.snapshot(s)).inset,here);
   advance(s,150,emit);
   assert.equal(s.inset,here);assert.equal(s.tree,t);
   assert.ok(T.jumpTo(s,k,emit));
   const run=T.woodLeft(s),walk=s.walk;
   advance(s,Math.floor((s.runEnd-.15)*120),emit);
   const fast=s.speed;
   advance(s,12,emit);
   assert.ok(s.speed>0&&s.speed<fast);
   advance(s,12,emit);
   assert.equal(s.inset,0);assert.equal(s.speed,0);
   assert.ok(Math.abs((s.walk-walk)-run)<1e-8);
   assert.ok(!T.runningUp(s)&&s.elapsed<s.launch);
   advance(s,Math.ceil((s.launch-s.elapsed)*120)+1,emit);
   T.action(s,'act',emit);assert.equal(s.mode,'swing');
   advance(s,Math.ceil(s.duration*120),emit);
   assert.equal(s.tree,T.partner(t));assert.equal(s.band,k);
   assert.deepEqual(events.filter(e=>e==='halt'||e==='twig'),['halt','twig'])
 }
});

test('A deeper landing loads the branch more, starting with the front pads and settling at rest',()=>{
 for(const t of T.trees){
   const force=[2,1,0].map(j=>T.flightPlan(t,2,j).landingForce);
   assert.ok(force[0]>=0&&force[0]<force[1]&&force[1]<force[2]&&force[2]<=1);
   let last=0;
   for(const catchForce of force){
     const s=perch(t,2);
     Object.assign(s,{impact:T.SETTLE,catchForce});
     assert.equal(T.branchSpring(s),0);
     advance(s,11);
     const body=pose(s),bend=-body.twig[3];
     assert.ok(bend>last);last=bend;
     assert.ok(Math.abs(body.origin[1]+bend-limb(t,2)[1])<1e-8);
     advance(s,24);assert.ok(T.branchSpring(s)>0);
     advance(s,100);assert.equal(T.branchSpring(s),0)
   }
 }
});

test('Queueing a return at touchdown keeps the incoming trajectory, camera and support point',()=>{
 const w=390,h=844;
 const view=s=>chaseLens(lens(s,w,h),s,w,h);
 for(const t of T.trees)for(const k of [0,1,2])for(let j=0;j<=k;j++)for(const wait of [0,11,45]){
   const s=perch(t,k);
   assert.ok(T.jumpTo(s,j,quiet));
   s.elapsed=s.launch+s.duration-1/240;
   advance(s,1+wait);
   assert.equal(s.tree,T.partner(t));assert.ok(s.impact>0);
   const before=camera(s,w/h),canvas=view(s),force=s.catchForce;
   assert.ok(T.jumpTo(s,0,quiet));
   const after=camera(s,w/h),again=view(s);
   assert.equal(s.catchForce,force);
   assert.ok(distance(before.eye,after.eye)<1e-7);
   assert.ok(distance(before.focus,after.focus)<1e-7);
   assert.ok(distance(before.body.origin,after.body.origin)<1e-7);
   assert.deepEqual(canvas.project(0,4),again.project(0,4));
   advance(s,Math.floor(s.launch*120));
   assert.equal(s.impact,0)
 }
});
