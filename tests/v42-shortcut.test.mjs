import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {LOG,logX,logHeight} from '../dist/windfall.js';
import {camera,pose,project} from '../dist/follow.js';
import {track,across,along} from '../dist/forest.js';
import {dot,distance} from '../dist/mesh.js';
import {sammy} from '../dist/animal.js';
import {ActorMesh} from '../dist/mesh.js';

const fresh=(z,x=-1.87,axe=false)=>T.create({v:1,realm:'wild',length:T.LENGTH,x,z,side:0,found:[],axe});
const idle=()=>{};
function run(s,sec,z=0,x=0,emit=idle,hz=120){
 for(let i=0;i<Math.round(sec*hz);i++)T.navigate(s,1/hz,{z,x},emit)
}
function log(z,axe=false){
 const s=fresh(z,logX(z),axe);
 return T.create({...T.snapshot(s),mode:'log',pathDir:1})
}

test('V42 · middle lane, return trip and the pond crossing stay independent from the windfall',()=>{
 for(const paceId of [0,1,2])for(const x of [-.84,0,.42])for(const dir of [-1,1]){
   const s=fresh(dir>0?24:42,x);s.paceId=paceId;
   s.pathDir=dir;s.dz=dir;s.yaw=dir<0?Math.PI:0;
   run(s,17/T.speeds[paceId],1);
   assert.equal(s.mode,'walk');assert.equal(s.x,x);assert.ok(dir>0?s.z>40:s.z<26);
   assert.ok(!s.transit&&!s.bridge&&!s.album.timber)
 }
 const s=fresh(29,-1.85);
 s.bridge=true;
 assert.ok(!T.nearLog(s));
 const valley=T.journey(T.create(),1);
 valley.z=29;valley.x=-1.85;run(valley,.32,1);
 assert.ok(valley.valley&&!T.nearLog(valley));assert.notEqual(valley.mode,'log')
});

test('V42 · walk on from the left, stop, turn back or run to the very tip without an automatic launch',()=>{
 const s=fresh(27.5);
 run(s,1,1);
 assert.ok(T.atHeel(s));assert.ok(!s.logMount);
 run(s,3,1);run(s,.5);
 const stop=s.z;run(s,.3);assert.ok(Math.abs(s.z-stop)<.001);
 assert.ok(stop>LOG.heel&&stop<LOG.tip);
 run(s,3,1);assert.equal(s.z,LOG.tip);assert.equal(s.mode,'log');
 const saved=T.create(T.snapshot(s));assert.equal(saved.z,LOG.tip);
 assert.equal(pose(saved).origin[1],logHeight(LOG.tip));
 run(saved,.4,-1);run(saved,.06);run(saved,5.5,1);
 assert.equal(saved.mode,'walk');assert.ok(saved.z<LOG.start);
 assert.equal(T.heading(saved),-1)
});

test('V42 · the one axe stroke is optional, idempotent and safe across a mid-action save',()=>{
 const events=[],emit=k=>events.push(k);
 for(const z of [LOG.start,LOG.cut,LOG.heel]){
   const s=log(z,true);
   T.action(s,'act',emit);
   for(let i=0;!s.chop&&i<300;i++)run(s,1/120,0,0,emit);
   assert.ok(s.chop);
   run(s,.76,0,0,emit);
   assert.equal(events.at(-1),'chop');
   const mid=T.create(T.snapshot(s));
   assert.ok(!mid.album.timber&&!mid.chop);
   for(let j=0;j<20;j++)T.action(s,'act',emit);
   run(s,1,0,0,emit);
   const again=T.create(T.snapshot(s));
   assert.equal(again.album.timberCount,1);assert.equal(again.mode,'log');
   assert.ok(!T.canCutLog(again));assert.equal(again.album.kit||0,0);
   T.action(again,'act',emit);run(again,1,0,0,emit);assert.equal(again.mode,'walk');
   assert.equal(again.album.timberCount,1)
 }
 assert.equal(events.filter(x=>x==='timber').length,3);
 assert.equal(events.filter(x=>x==='chop').length,3);
 const bare=log(30,false);T.action(bare,'act',idle);run(bare,1);
 assert.ok(!bare.album.timber&&!bare.chop&&bare.mode==='walk')
});

test('V42 · assisted run can stop, the launch clears the railing, lands on wood and restores on the correct level',()=>{
 for(const hz of [30,60,120]){
   const s=log(29),events=[],emit=e=>events.push(e);
   T.action(s,'jump',emit);run(s,1,0,0,emit,hz);
   assert.ok(s.logRun);T.action(s,'act',emit);const stop=s.z;
   run(s,1,0,0,emit,hz);assert.equal(s.z,stop);
   T.action(s,'jump',emit);
   let last,apex=0,rail=0,frames=0;
   while(s.mode!=='walk'&&++frames<hz*7){
     run(s,1/hz,0,0,emit,hz);
     const body=pose(s),q=body.origin;
     if(last)assert.ok(distance(q,last)<7.8/hz);
     last=q;
     if(!s.transit)continue;
     const restored=T.create(T.snapshot(s));
     assert.equal(restored.mode,s.transit.t===1?'walk':'log');
     assert.equal(restored.z,s.transit.t===1?LOG.landing:LOG.tip);
     assert.equal(s.z,restored.z);assert.equal(s.visited,0);
     if(Math.abs(dot(across(T.OVER),q)+2.17)<.13){
       rail++;assert.ok(q[1]>4.91)
     }
     apex=Math.max(apex,q[1])
   }
   assert.ok(rail>0&&apex>5.3);assert.equal(s.z,LOG.landing);
   assert.equal(s.mode,'walk');assert.equal(T.footing(s),'wood');
   assert.ok(dot(pose(s).z,along(LOG.landing))>.99);
   assert.deepEqual(events.filter(e=>['hop','land','onDeck'].includes(e)),['hop','land','onDeck']);
   assert.ok(!s.axe&&!s.album.timber&&!s.bridge&&!s.round&&!s.transit);
   run(s,.8,1);assert.ok(s.z>LOG.landing+1)
 }
});

test('V42 · portrait tracking keeps the cut, climb, rail and touchdown in the play area',()=>{
 const m=new ActorMesh(24000);
 for(const aspect of [.44,.6,.78])for(const zoom of [-.16,0,.177]){
   const s=log(LOG.cut-.55,true);s.camera=zoom;
   T.action(s,'act',idle);
   let frame;
   for(let i=0;i<440;i++){
     if(i===90)T.action(s,'jump',idle);
     run(s,1/60);
     frame=camera(s,aspect,frame,1/60);
     const foot=project(frame,frame.body.origin,aspect*800,800);
     assert.ok(foot&&foot.y>180&&foot.y<632&&foot.x>.18*aspect*800&&foot.x<.82*aspect*800);
     if(i===42||i===320||i===360){
       const joints=new Float32Array(27);
       sammy(m.clear(),s,frame.body,false,joints);
       assert.ok(joints.every(Number.isFinite));
       if(i===42){
         const cut=project(frame,track(LOG.cut,logX(LOG.cut)+.37,0,.39),800*aspect,800);
         assert.ok(cut.x>0&&cut.x<800*aspect&&cut.y<635)
       }
     }
   }
   assert.equal(s.z,LOG.landing)
 }
});

test('V43 · a save on the missing part of the old log keeps the harvest and returns to the new lip',()=>{
 const s=log(LOG.cut,true);
 T.action(s,'act',idle);run(s,2);
 for(const z of [40.12,41.15])for(const pathDir of [-1,1]){
   const restored=T.create({...T.snapshot(s),z,x:logX(z),pathDir});
   assert.equal(restored.mode,'log');assert.equal(restored.z,LOG.tip);
   assert.equal(restored.x,logX(LOG.tip));assert.equal(T.heading(restored),pathDir);
   assert.ok(T.atTip(restored)&&restored.axe&&!T.canCutLog(restored));
   assert.equal(restored.album.timberCount,1)
 }
});

test('V43 · manual and guided launches share a longer flight with a visible landing on the deck',()=>{
 const landing=track(LOG.landing),dt=1/60;
 for(const manual of [true,false]){
   const s=log(LOG.heel);
   if(manual){
     run(s,4,1);assert.equal(s.mode,'log');assert.ok(T.atTip(s))
   }
   T.action(s,'jump',idle);
   let frame,airborne=0,apex=0,from;
   for(let i=0;i<360&&s.mode!=='walk';i++){
     run(s,dt);
     frame=camera(s,.46,frame,dt);
     if(!s.transit)continue;
     const body=frame.body,target=project(frame,landing,414,900);
     assert.ok(target&&target.x>41&&target.x<373&&target.y>225&&target.y<675);
     if(!s.transit.t){from=body.origin;continue}
     if(s.transit.t<1)airborne+=dt;
     apex=Math.max(apex,body.origin[1]);
     const [x,y,z]=body.origin,t=s.transit.t;
     assert.ok(Math.abs(Math.hypot(x-from[0],z-from[2])-t*4.66)<.02);
     if(Math.abs(dot(across(T.OVER),body.origin)+2.17)<.4)assert.ok(y>5.4)
   }
   // The old cut was 3.18 m from the touchdown and gave 0.98 s of flight.
   const span=Math.hypot(landing[0]-from[0],landing[2]-from[2]);
   assert.ok(span>4.6&&span<4.7&&airborne>1.17&&airborne<1.23);
   assert.ok(apex>5.55&&apex<5.61);
   assert.equal(s.mode,'walk');assert.equal(s.z,LOG.landing)
 }
});
