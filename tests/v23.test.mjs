import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {ActorMesh,dot,sub,mix,MAT} from '../dist/mesh.js';
import {sammy,watchWings,footfall} from '../dist/animal.js';
import {pose,camera,project} from '../dist/follow.js';
import {along,forest} from '../dist/forest.js';
import {meadow} from '../dist/moving.js';

const at=(z,data={})=>Object.assign(T.create(),{z,openingPose:0,...data});
const run=(s,count,move=0,hz=120)=>{
 for(let i=0;i<count;i++)T.step(s,1/hz,{z:move,x:0,sprint:!!move},()=>{})
};

test('V23 · all four paws extend in flight, then the hocks fold for landing at both detail levels',()=>{
 const s=at(113),m=new ActorMesh();
 const rig={...pose(s),origin:[0,0,0],x:[1,0,0],y:[0,1,0],z:[0,0,-1],air:1,angle:0,scale:1};
 function sample(t,detail){
   const j=new Float32Array(27);
   sammy(m.clear(),s,{...rig,arcTime:t},detail,j);
   assert.ok(j.every(Number.isFinite));
   return j
 }
 for(const t of [.36,.44,.51,.57]){
   const a=sample(t,true),b=sample(t,false);
   assert.deepEqual(a,b);
   assert.ok(a[2]-a[5]>.59);
   for(const k of [15,21]){
     assert.ok(a[k+2]>.73&&a[k+5]<-.81);
     assert.ok(a[k+1]<a[k+4]&&a[k+4]<a[7])
   }
 }
 const landing=sample(.81,false);
 for(const k of [15,21])assert.ok(landing[k+2]-landing[k+5]<.8)
});

test('V23 · the brush lifts from the base, the tip lags, and the coat settles after a stop',()=>{
 for(const hz of [30,60,120]){
   const s=at(107);
   run(s,hz,1,hz);assert.ok(s.furFlow>.57);
   run(s,hz/10,0,hz);
   assert.ok(s.tailBase>s.tailTip+.12&&s.braking>.3);
   run(s,3*hz/10,0,hz);
   assert.ok(s.tailTip>s.tailBase+.09);
   run(s,hz,0,hz);
   assert.ok(Math.abs(s.tailTip)<.14&&Math.abs(s.furFlow)<.32);
   const reduced=at(107,{gentle:true});
   run(reduced,hz,1,hz);run(reduced,hz/5,0,hz);
   assert.equal(reduced.tailBase,0);assert.equal(reduced.tailTip,0);assert.equal(reduced.furFlow,0);
   assert.equal(T.snapshot(s).tailTip,undefined)
 }
});

test('V23 · planted feet follow the actual gradient both ways with no changes to the saved position',()=>{
 const mesh=new ActorMesh(),joints=new Float32Array(27);
 for(const yaw of [0,Math.PI])for(const gait of [.01,.43]){
   const s=at(75,{side:1,drive:1,gait,yaw}),before=T.snapshot(s),b=pose(s);
   sammy(mesh.clear(),s,b,true,joints);
   let planted=0;
   for(const j of [15,18,21,24]){
     if(!footfall(gait,j===18||j===24,j<21?-1:1,0,0).plant)continue;
     const paw=joints.subarray(j,j+3),z=s.z+dot(sub(paw,b.origin),along(s.z));
     assert.ok(Math.abs(paw[1]-T.elevation(z)-.035*b.scale)<.002);
     planted++
   }
   assert.equal(planted,2);
   assert.deepEqual(T.snapshot(s),before)
 }
});

test('V23 · nearby wings lead the gaze, a leap or a deliberate reaction takes priority',()=>{
 const s=at(31.6),b=pose(s),v=meadow(s,b.origin),before=structuredClone(s);
 const glance=watchWings(s,b,v);
 assert.ok(glance.head<0&&glance.eye<glance.head&&glance.ear<0);
 const m=new ActorMesh(),j=new Float32Array(27);
 sammy(m,s,b,true,j,v);
 assert.deepEqual(s,before);
 for(const change of [{gentle:true},{drive:1},{charging:true},{bound:{}},{groom:1},{startled:{at:s.time}}])
   assert.equal(watchWings({...s,...change},b,v),null);
 assert.equal(watchWings(s,b,[]),null)
});

test('V23 · the chase camera clears the inside bank of the brook at portrait widths',()=>{
 for(const aspect of [.43,.46,.54])for(let i=0;i<30;i++){
   const z=T.station(59)+i*.23,s=at(z,{side:1}),f=camera(s,aspect);
   const p=project(f,f.hero,aspect*844,844);
   assert.ok(p.x>0&&p.x<aspect*844&&p.y>240&&p.y<690);
   for(const t of [.12,.2,.29,.4,.55,.72]){
     const [x,y,a]=mix(f.hero,f.eye,t);
     let u=z;
     for(let k=0;k<5;k++){
       const r=T.routePoint(u);u+=(x-r.x)*r.tx+(a-r.y)*r.ty
     }
     assert.ok(y>T.elevation(u)+.04,'bank hides Sammy at '+z)
   }
 }
});

test('V23 · distant oaks share the sky batch, have anchored roots and remain outside the paths',()=>{
 let roots=0,sections=0;
 forest(({m})=>{
   let present=false,sky=false;
   for(let j=0;j<m.n*12;j+=12){
     if(m.v[j+11]===MAT.sky)sky=true;
     if(m.v[j+11]!==MAT.woodland)continue;
     present=true;
     if(m.v[j+4]!==0||m.v[j+3]<0)continue;
     assert.ok(m.v[j+1]<-3.96&&m.v[j+3]<=1);
     for(let z=0;z<T.LENGTH;z+=2.4){
       const r=T.routePoint(z);
       assert.ok(Math.hypot(m.v[j]-r.x,m.v[j+2]-r.y)>6.7+T.split(z))
     }
     roots++
   }
   if(present){assert.ok(sky);sections++}
 });
 assert.equal(sections,1);assert.ok(roots>100)
});
