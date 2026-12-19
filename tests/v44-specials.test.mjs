import {test} from 'node:test';
import assert from 'node:assert/strict';
import {LOOP_SECONDS as previous} from '../dist/v43/special-rules.js';
import {chooseEntry,loopProgress,LOOP_SECONDS,LOOP_BOOST_SECONDS,DIVE_ENTRY_SECONDS} from '../dist/v44/special-rules.js';
import {divePose,diveRampPose,IMPACT_TIME,RAMP_TIME,IMPACT_DISTANCE,loopPose,createVortex,updateVortex} from '../dist/v44/special-visuals.js';
import {loopPose as previousPose} from '../dist/v43/special-visuals.js';
const close=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol,a+' vs '+b);
test('All three lanes are reachable, with no consecutive repeat and no out-of-bounds exit',()=>{
 const entries=[.1,.5,.9].map(n=>chooseEntry(null,()=>n));
 assert.deepEqual(entries.map(c=>c.x),[-3.8,0,3.8]);
 for(const {x,direction} of entries){
  for(const n of [0,.49,.5,.9999])assert.notEqual(chooseEntry(x,()=>n).x,x);
  for(let n=0;n<=100;n++)assert.ok(Math.abs(x+direction*loopPose(n/100).x)<=5.3);
 }
});
test('Loop follows the original circle at twice the speed, then a higher, faster kick and clean landing',()=>{
 assert.equal(LOOP_SECONDS,previous/2);assert.equal(LOOP_BOOST_SECONDS,1.5);
 for(let i=0;i<80;i++){
  const t=i/100,p=loopPose(loopProgress(t*previous/2)),q=previousPose(t);
  for(const k of ['x','y','z','pitch','yaw'])close(p[k],q[k]);
 }
 const top=pose=>Math.max(...Array.from({length:101},(_,i)=>pose(.8+i*.002).y));
 assert.ok(top(loopPose)>2*top(previousPose));
 close(loopPose(1).y,.04);close(loopPose(1).pitch,2*Math.PI);
});
test('Jet follows the ramp before free flight, points down at impact and slows underwater',()=>{
 for(let i=0;i<=100;i++){
  const p=divePose(RAMP_TIME*i/100),q=diveRampPose(-p.z/6.4);close(p.y,q.y);close(p.pitch,q.pitch);
 }
 const during=divePose(IMPACT_TIME);
 close(during.y,0);close(during.z,-IMPACT_DISTANCE);assert.ok(during.pitch<-.7);
 let prev=during;
 for(let i=1;i<=80;i++){
  const next=divePose(IMPACT_TIME+i*.01);assert.ok(next.z<prev.z&&next.y<prev.y);prev=next;
 }
 close(divePose(DIVE_ENTRY_SECONDS).pitch,0);
});
test('Vortex bubbles spiral rapidly with reduced-motion option and one reusable instance buffer',()=>{
 const f=createVortex(),{bubbles,vortexUniforms:u}=f.userData;
 const buffer=bubbles.instanceMatrix;
 const pos=()=>Array.from(buffer.array.slice(28,31));
 updateVortex(f,0);const a=pos();updateVortex(f,1);const b=pos();
 assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1])>2.5);
 updateVortex(f,1,1,true);assert.ok(u.time.value<.36);assert.ok(u.intensity.value<.5);
 assert.equal(buffer,bubbles.instanceMatrix);
});
