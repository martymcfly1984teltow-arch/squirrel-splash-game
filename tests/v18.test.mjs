import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import * as Backup from '../dist/backup.js';
import {mark,blows,cues,hammerPose,headLength,faceDepth,toolScale,timberPose,builderPose} from '../dist/assembly.js';
import {atBench} from '../dist/carpentry.js';
import {camera,project} from '../dist/follow.js';
import {lensView} from '../dist/expedition.js';
import {Mesh,distance} from '../dist/mesh.js';
import {moving} from '../dist/moving.js';
import {targets} from '../dist/targets.js';

const noop=()=>{},rest={x:0,z:0};
const tick=(s,emit=noop,dt=1/120)=>T.step(s,dt,rest,emit);
const stored=s=>T.create(Backup.decode(Backup.encode(T.snapshot(s),s.album,s.hammer,false)).checkpoint);
function workshop(done=false){
 const run=T.create();run.z=13.42;run.x=.19;run.hammer=true;
 run.album=T.archive({delivered:31,built:done});
 return T.workshop(run)
}

test('Four strikes land on the moving dowel. The plate waits until the frame is complete',()=>{
 assert.equal(T.BUILD_TIME,8);
 assert.equal(blows.length,4);
 for(const t of blows){
   const {pitch,hand,pin,yaw,peg}=hammerPose(t);
   assert.ok(peg>0&&Math.abs(pitch)<1e-8);
   const face=[hand[0]+Math.sin(yaw)*headLength*toolScale,hand[1]-faceDepth*toolScale,
     hand[2]+Math.cos(yaw)*headLength*toolScale];
   assert.ok(distance(face,pin)<1e-7);
   assert.ok(hammerPose(t-.12).hand[1]>hand[1]);
   assert.ok(hammerPose(t+.06).peg<peg);
   assert.deepEqual(hand,builderPose(t).right)
 }
 for(let i=0;i<4;i++)assert.deepEqual(timberPose(i,blows[0]),timberPose(i,8));
 assert.deepEqual(timberPose(4,blows[2]),timberPose(4,0));
 assert.ok(timberPose(4,5.08).y>timberPose(4,8).y+.15);
 assert.deepEqual(timberPose(4,blows[3]),timberPose(4,8));
 assert.deepEqual(hammerPose(6.7),hammerPose(8));
 assert.ok(distance(builderPose(7.5).right,hammerPose(7.5).hand)>.23);
});

test('The construction clock keeps exact cue order at different frame rates, with the axe absent or present',()=>{
 for(const hz of [30,60,120])for(const axe of [false,true]){
   const s=workshop(),log=[];
   s.axe=s.homeRun.axe=axe;
   const emit=k=>{if(cues.some(([,event])=>k===event)||k==='built')log.push(k)};
   T.action(s,'act',emit);
   for(let i=0;i<10*hz&&s.assembly;i++){
     assert.ok(!s.album.built);
     tick(s,emit,1/hz);
     if(s.assembly?.time>1)assert.equal(s.idleGroom,0)
   }
   assert.deepEqual(log,[...cues.map(([,event])=>event),'built']);
   assert.ok(s.album.built&&s.hammer&&!s.assembly);assert.equal(s.axe,axe);
   assert.equal(T.cargo(s),null);
 }
});

test('A replay cannot start early, take an extra part or award a second workbench, even across a reload',()=>{
 const pending=workshop();
 assert.ok(!T.replayBuild(pending));
 pending.hammer=false;pending.axe=true;
 T.action(pending,'act',noop);
 assert.ok(!pending.assembly&&!T.replayBuild(pending));
 const s=workshop(true),log=[];
 assert.equal(T.replayBuild(s.homeRun),false);
 assert.equal(T.replayBuild(s),true);
 assert.equal(T.replayBuild(s),false);
 for(let i=0;i<1100;i++){
   tick(s,k=>log.push(k));
   if([1,300,677,917].includes(i)){
     const copy=stored(s);
     assert.ok(!copy.assembly&&copy.album.built&&T.partCount(copy)===5&&copy.hammer);
     assert.ok(!T.cargo(copy)&&T.parts.every(o=>!T.inForest(copy,o)))
   }
 }
 assert.equal(log.filter(k=>k==='replayed').length,1);
 assert.ok(!log.includes('built')&&!s.assembly);
 assert.equal(T.backToRun(s).z,13.42);
 assert.equal(T.backToRun(s).x,.19)
});

test('Framing keeps the hands, hammer and rotating top in the portrait viewport, including after zooming in',()=>{
 const s=workshop(),mesh=new Mesh(70000);
 s.lensZoom=.88;
 T.action(s,'act',noop);
 for(let i=0;i<122;i++)tick(s);
 assert.ok(s.assembly?.time>.5);
 for(const [w,h] of [[320,740],[390,844],[430,932],[768,1024]]){
   for(let step=8;step<=75;step++){
     const t=s.assembly.time=step/10;
     const frame=lensView(camera(s,w/h),s,w/h);
     assert.ok(distance(atBench(mark.x,-.007,mark.z),frame.body.origin)<.001);
     assert.deepEqual(targets(s,frame,w,h,[]),[]);
     const {left,right,hammer}=builderPose(t),top=timberPose(4,t);
     const {sin,cos}=Math;
     const [x,y,z]=hammer.hand,len=headLength*toolScale;
     const head=[x+sin(hammer.yaw)*cos(hammer.pitch)*len,y+sin(hammer.pitch)*len,z+cos(hammer.yaw)*cos(hammer.pitch)*len];
     const points=[left,right,hammer.hand,head,hammer.pin,[mark.x,1.22,mark.z]];
     for(const a of [-.547,.547])for(const b of [-.231,.231]){
       points.push([top.x+a*cos(top.yaw)+b*sin(top.yaw),top.y,top.z-a*sin(top.yaw)+b*cos(top.yaw)])
     }
     for(const xyz of points){
       const p=project(frame,atBench(...xyz),w,h);
       assert.ok(p&&p.x>0&&p.x<w&&p.y>h*.1&&p.y<h*.87,JSON.stringify({w,t,xyz,p}))
     }
     if(w===390&&[12,20,27,41,46,51,55,62,68,74].includes(step)){
       moving(mesh.clear(),s,frame,step%2===0);
       assert.ok(mesh.vertices().every(Number.isFinite));
       assert.ok(mesh.triangles().every(i=>i<mesh.n))
     }
   }
 }
});
