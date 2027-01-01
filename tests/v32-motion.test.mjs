import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {camera,pose,project} from '../dist/follow.js';
import {limb} from '../dist/forest.js';
import {lens,chaseLens} from '../dist/bough.js';

const quiet=()=>{};
const near=(x,y,e=.00001)=>assert.ok(Math.abs(x-y)<e,x+' / '+y);
const perch=(tree,band,u=0)=>T.create({v:1,length:T.LENGTH,realm:'wild',mode:'top',
 tree:tree.id,x:tree.x,z:tree.z,side:tree.side,alt:4*(band+1),band,
 inset:u*T.limbLength(tree,band),found:[]});
function advance(s,n,x=0,z=0){
 for(let i=0;i<n;i++)T.step(s,1/120,{x,z},quiet)
}

test('Diagonal grips travel along the wood while the brush turns against the roll',()=>{
 for(const sign of [-1,1]){
   let saved;
   for(const hz of [30,60,120]){
     const s=perch(T.trees[5],1,.6),start=s.inset;
     for(let i=0;i<hz/2;i++)T.navigate(s,1/hz,{x:sign,z:.45},quiet);
     assert.ok(s.inset<start-.2&&s.wrap*sign>1.5&&s.plume*sign<-.23);
     if(saved){
       near(s.inset,saved.inset);near(s.wrap,saved.wrap);near(s.plume,saved.plume,.01)
     }
     saved=s
   }
   advance(saved,1400,sign,.45);
   near(saved.wrap,0);near(saved.inset,0);assert.equal(saved.mode,'top')
 }
});

test('Approaching the thin tip from underneath eases into and out of the roll',()=>{
 const s=perch(T.trees[5],1,.6),samples=[];
 advance(s,120,-1);near(s.wrap,-Math.PI);
 for(let i=0;i<600;i++){
   const start=s.wrap;
   advance(s,1,0,1);
   if(start<s.wrap&&s.wrap)samples.push(s.speed)
 }
 assert.ok(samples.length>90&&samples[0]<.07&&samples.at(-1)<.07);
 assert.ok(samples[Math.floor(samples.length/2)]>.73);
 near(s.wrap,0);near(s.inset,0)
});

test('Launch pressure peaks late, then the wood rebounds freely under the arc',()=>{
 const s=perch(T.trees[5],1);
 assert.ok(T.jumpTo(s,1,quiet));
 const phase=t=>{s.elapsed=s.launch+(t-1)*T.LOAD;return pose(s)};
 near(phase(0).load,0);near(phase(.57).load,1,.0001);
 assert.ok(phase(.74).load>phase(.26).load);
 near(phase(1).twig[3],0);
 const flight=phase(1.2);
 assert.ok(flight.twig[3]>0&&flight.origin[1]>flight.twig[1]+flight.twig[3]);
 const catchOn=perch(T.partner(s.tree),1);
 catchOn.catchForce=.91;
 const bend=t=>{catchOn.impact=T.SETTLE-t;return T.branchSpring(catchOn)};
 near(bend(0),0);assert.ok(bend(.1)<-.05&&bend(.29)>0);
 for(let i=60;i<=100;i++)assert.ok(Math.abs(bend(i/100))<.005)
});

test('The bridge crossing opens up before takeoff in both portrait cameras',()=>{
 const w=320,h=740;
 for(const tree of T.trees.filter(T.bridgeOak))for(const k of [1,2]){
   const s=perch(tree,k),next=T.partner(tree);
   assert.ok(T.jumpTo(s,k,quiet));
   const before=camera(s,w/h);
   near(T.crossingRoom(s),0);
   for(const t of [-.16,0,.24,s.duration]){
     s.elapsed=s.launch+t;
     const frame=camera(s,w/h),rig=chaseLens(lens(s,w,h),s,w,h);
     const a=project(frame,limb(next,k),w,h),b=rig.project(tree.span-T.reachFor(next,k),4*(k+1));
     for(const p of [a,b])assert.ok(p.x>w*.21&&p.x<w*.75&&p.y>h*.25&&p.y<h*.74);
     if(t<0)assert.ok(frame.fov>before.fov+1);
     if(t===0)assert.ok(rig.unit<w*.38)
   }
   near(T.crossingRoom(s),0)
 }
});

test('Discovery zoom follows a real find and the platform plan, never the saved lens',()=>{
 const first=T.curios[0],s=Object.assign(T.create(),{x:first.x,z:first.z,openingPose:0});
 advance(s,1);assert.ok(T.owns(s,first));near(T.discoveryZoom(s),0);
 const oak=T.oakClimb(T.create());oak.alt=T.HEIGHT;
 assert.ok(T.takePlan(oak,quiet));
 for(const run of [s,oak]){
   const zoom=run.camera;advance(run,44);
   near(T.discoveryZoom(run),1);
   const frame=camera(run,.46),normal=camera({...run,discovery:null},.46);
   assert.ok(normal.fov-frame.fov>3.5);
   assert.deepEqual(frame.eye,normal.eye);
   for(const control of [{gentle:true},{orbit:{pan:.24}},{photo:{}},{lensZoom:.13},{charging:true}])
     near(T.discoveryZoom({...run,...control}),0);
   assert.ok(!T.snapshot(run).discovery);
   advance(run,96);near(T.discoveryZoom(run),0);
   assert.equal(run.discovery,undefined);assert.equal(run.camera,zoom)
 }
});

test('A quick reversal keeps Sammy in view and eases through the same arc at 30, 60 and 120 Hz',()=>{
 const az=f=>Math.atan2(f.eye[2]-f.hero[2],f.eye[0]-f.hero[0]);
 let sweep;
 for(const hz of [30,60,120]){
   const s=Object.assign(T.create(),{z:25,drive:1,openingPose:0});
   let prev=camera(s,.45),angle=0,speed=0;
   for(let i=0;i<hz;i++){
     T.navigate(s,1/hz,{x:0,z:-1},quiet);
     const next=camera(s,.45,prev,1/hz),hero=project(next,next.hero,1,1);
     const rotation=T.delta(az(next),az(prev));
     assert.ok(hero.x>.31&&hero.x<.61);
     assert.ok(Math.abs(rotation*hz)<7.7&&Math.abs(rotation*hz-speed)*hz<105);
     speed=rotation*hz;angle+=rotation;prev=next
   }
   assert.ok(angle>3&&angle<3.5);
   if(sweep)near(angle,sweep,.01);
   sweep=angle
 }
});

test('Climbing past a plan material reveals it once without disturbing the grip',()=>{
 const s=perch(T.trees[0],0,.56);
 const inset=s.inset;
 advance(s,1);assert.equal(s.discovery,undefined);
 s.album.plan=true;
 advance(s,41);
 const vine=T.kitFinds(s).find(o=>o.key==='vine');
 assert.ok(T.hasFind(s,vine)&&T.discoveryZoom(s)>.95);
 near(s.inset,inset);near(s.wrap,0);
 advance(s,140);assert.equal(s.discovery,undefined)
});

test('Only the plan unlocks a glance towards the log and buried holder, even with a full cabinet',()=>{
 const refs=T.create();refs.album.plan=true;
 for(const item of T.kitFinds(refs).filter(o=>o.band==null)){
   const s=Object.assign(T.create(),{z:item.z-1.6,x:0,openingPose:0});
   s.album.items=(1<<T.GOAL)-1;
   advance(s,26);assert.ok(!s.notice);
   s.album.plan=true;advance(s,13);
   assert.equal(s.notice.item,item);
   assert.ok(s.notice.eyes>.95&&s.notice.head<.25);
   advance(s,47);assert.ok(s.notice.head>.95&&s.notice.lens>.95);
   s.gentle=true;advance(s,1);assert.equal(s.notice,null);
   s.gentle=false;s.album.kit=item.bit;advance(s,1);
   assert.equal(s.notice,null)
 }
});
