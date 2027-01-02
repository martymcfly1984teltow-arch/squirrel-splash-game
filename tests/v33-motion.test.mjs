import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {flightCycle,leapSpan,sammy} from '../dist/animal.js';
import {ActorMesh,dot,sub} from '../dist/mesh.js';
import {camera,pose,project} from '../dist/follow.js';
import {limb} from '../dist/forest.js';
import {lens,chaseLens} from '../dist/bough.js';

const quiet=()=>{};
const near=(x,y,e=.00001)=>assert.ok(Math.abs(x-y)<e,x+' / '+y);
const perched=tree=>T.create({v:1,length:T.LENGTH,realm:'wild',mode:'top',tree:tree.id,
 x:tree.x,z:tree.z,side:tree.side,alt:12,band:2,inset:0,found:[]});
function trunk(alt,sign=1){
 const t=T.trees[0];
 return T.create({v:1,realm:'wild',mode:'climb',alt,tree:t.id,x:t.x,z:t.z,
   side:t.side,grip:sign<0?Math.PI:0,found:[]})
}
function advance(s,n=1,x=0,z=0){
 for(let i=0;i<n;i++)T.step(s,1/120,{x,z},quiet)
}

test('Stride length follows the slope and the inside paw takes the shorter path on a bend',()=>{
 const run=z=>Object.assign(T.create(),{z,openingPose:0});
 const flat=run(23),slope=run(T.station(140.5)+.55);
 for(const s of [flat,slope])advance(s,60,0,1);
 near(flat.speed,slope.speed);
 near(flat.strideFactor,1);
 assert.ok(slope.strideFactor>.98&&slope.strideFactor<.99);
 for(const side of [-1,1]){
   const s=run(23);
   advance(s,60,0,1);advance(s,17,side,1);
   assert.ok(s.strideTurn*side>.08&&s.strideTurn*side<=.18);
   advance(s,130);
   near(s.strideTurn,0,.001)
 }
});

test('The camera glides at steady speed through the alternating pulls on both kinds of trunk',()=>{
 const range=a=>Math.max(...a)-Math.min(...a);
 for(const sign of [-1,1]){
   const oak=Object.assign(T.oakClimb(T.create()),{alt:5});
   for(const s of [oak,trunk(5,sign)]){
     if(s.tree)s.azimuth=-.65; // Climb past the fork on the clear side.
     let prev=camera(s,.46);
     const eye=[],speed=[];
     for(let i=0;i<158;i++){
       const before=s.alt;
       advance(s,1,0,sign);
       const next=camera(s,.46,prev,1/120);
       if(i>82){
         speed.push((s.alt-before)*120);
         eye.push((next.eye[1]-prev.eye[1])*120)
       }
       prev=next
     }
     assert.ok(range(speed)>1&&range(eye)<.04);
     near(eye[0],sign*(s.ascent?2.38:2.65),.03)
   }
 }
});

test('Sammy brakes into a selected branch and comes to an exact stop in either direction',()=>{
 for(const band of [0,1]){
   const s=trunk(5,band?1:-1),speed=[];
   T.seekLimb(s,band);
   for(let i=0;s.mode==='climb'&&i<240;i++){
     const y=s.alt;advance(s);
     speed.push(Math.abs(s.alt-y)*120)
   }
   assert.equal(s.mode,'top');assert.equal(s.band,band);
   assert.equal(s.alt,T.branchHeight(s.tree,band));
   assert.ok(Math.max(...speed)>2.6&&speed.at(-1)<.15);
   for(let i=speed.length-4;i<speed.length;i++)assert.ok(speed[i]<speed[i-1])
 }
});

test('The early kick extends the body. The wrists yield before the haunches, with a delayed brush tip',()=>{
 assert.ok(leapSpan(.245,1)>.96);
 for(const side of [-1,1])assert.ok(flightCycle(.17,side,1).kick>.96);
 const m=new ActorMesh(),joints=new Float32Array(27);
 const land=(band,gentle=false)=>{
   const s=perched(T.trees[0]);s.gentle=gentle;
   assert.ok(T.jumpTo(s,band,quiet));
   for(let i=0;i<360&&s.mode==='swing';i++)advance(s);
   assert.equal(s.impact,T.SETTLE);
   return s
 };
 const s=land(0),reduced=land(0,true);
 const bodyHeight=()=>{
   const b=pose(s);
   sammy(m.clear(),s,b,false,joints);
   return [0,3].map(i=>dot(sub(joints.subarray(i,i+3),b.origin),b.y))
 };
 const atContact=bodyHeight();
 assert.ok(s.tailBase>land(2).tailBase+.18&&s.tailTip<s.tailBase-.2);
 advance(s,14);
 const first=bodyHeight();
 assert.ok(first[1]<atContact[1]-.08&&pose(s).pivot===0);
 advance(s,11);
 const later=bodyHeight();
 assert.ok(later[0]<first[0]-.04&&later[1]>first[1]);
 assert.ok(s.tailTip>s.tailBase+.3);
 advance(s,108);assert.ok(Math.abs(s.tailTip)<.12);
 advance(reduced,25);near(reduced.tailBase,0);near(reduced.tailTip,0)
});

test('The lower tip stays clear of the thumb controls through a dive, without a zoom at contact',()=>{
 const w=320,h=740;
 for(const tree of T.trees.filter(T.bridgeOak))for(const band of [0,1]){
   const s=perched(tree),next=T.partner(tree);
   assert.ok(T.jumpTo(s,band,quiet));
   for(const u of [0,.16,.29,.45,.6,.77,.89,1]){
     s.elapsed=s.launch+s.duration*u;
     const frame=camera(s,w/h),rig=chaseLens(lens(s,w,h),s,w,h);
     const a=project(frame,limb(next,band),w,h);
     const b=rig.project(tree.span-T.reachFor(next,band),T.branchHeight(next,band));
     for(const p of [a,b])assert.ok(p.x>w*.2&&p.x<w*.75&&p.y>h*.25&&p.y<h*.74);
     if(u===1)near(T.landingView(s),0);
     if(u===.45){
       assert.ok(T.landingView(s)>.49);
       near(T.landingView({...s,gentle:true}),0);
       near(T.landingView({...s,orbit:{pan:.41}}),0)
     }
   }
 }
});
