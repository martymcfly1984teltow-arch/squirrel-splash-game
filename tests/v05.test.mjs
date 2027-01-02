import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {expression} from '../dist/reactions.js';
import {camera,project} from '../dist/follow.js';
import {branchGrowth,canopyGrowth} from '../dist/forest.js';
import {sammy} from '../dist/animal.js';
import {Mesh} from '../dist/mesh.js';
import {renderingBudget} from '../dist/quality.js';

const sample=(id,t,side=1,gentle=false)=>expression({groom:T.GROOM-t,gesture:{id,side},gentle});
const step=s=>T.step(s,1/120,{x:0,z:0},()=>{});
const perch=t=>T.create({v:1,realm:'wild',mode:'top',tree:t.id,x:t.x,z:t.z,side:t.side,band:2,alt:12,found:[]});

test('The ten new gestures use independent channels and settle back into a neutral pose',()=>{
 for(const j of [-1,1]){
   const wave=sample('wave',.81,j);
   assert.ok((j>0?wave.right:wave.left)>.99);
   assert.ok(sample('brush',.87,j).wrap*j>.99&&sample('brush',.87,j).comb===1);
   assert.ok(sample('cuddle',1.22,j).lids===1&&sample('cuddle',1.22,j).wrap*j===1);
   assert.ok(sample('stretch',1,j).up>.07&&sample('stretch',1,j).lids>.8);
   assert.equal(sample('pack',1,j).check,1);
   assert.ok(sample('bow',.951,j).lean>.16);
   assert.ok(sample('startle',.66,j).jaw>.03);
   assert.ok(sample('no',.67,j).yaw*sample('no',.91,j).yaw<0);
   assert.ok(sample('watch',.35,j).eye*j>sample('watch',.35,j).yaw*j);
   assert.ok(sample('joy',.882,j).hop>.13&&sample('joy',.882,j,true).hop<.07)
 }
 for(const id of Object.keys(T.reactions)){
   const end=sample(id,T.GROOM-.00001);
   for(const v of ['weight','left','right','wrap','hop','comb','check','lids'])assert.ok(Math.abs(end[v])<.00001,id+' '+v)
 }
});

test('The joy hop never initiates a transfer or changes the save point',()=>{
 const s=perch(T.trees[0]);
 const before=T.snapshot(s);
 s.gesture={id:'joy',side:1};s.groom=T.GROOM;
 for(let i=0;i<275;i++){
   step(s);assert.equal(s.mode,'top');assert.equal(s.alt,12);assert.equal(s.h,0);
   assert.equal(s.transit,null)
 }
 assert.equal(s.groom,0);
 for(const k of ['tree','band','alt','found','x','z'])assert.deepEqual(T.snapshot(s)[k],before[k])
});

test('Distinct crowns and rear branches repeat identically while all jumping tips taper',()=>{
 const shapes=T.trees.map(canopyGrowth);
 assert.equal(new Set(shapes.map(a=>a.lean)).size,16);
 const branches=T.trees.flatMap(t=>[0,1,2].map(k=>branchGrowth(t,k)));
 assert.equal(new Set(branches.map(a=>a.forkAngle)).size,48);
 assert.ok(branches.every(a=>a.end==='taper'));
 assert.deepEqual(T.trees.flatMap(t=>[0,1,2].map(k=>branchGrowth(t,k))),branches);
 assert.deepEqual(T.trees.map(canopyGrowth),shapes)
});

test('A long leap keeps the silhouette and tail inside the default portrait frame',()=>{
 const s=perch(T.trees[0]),m=new Mesh(56000);
 assert.ok(T.jumpTo(s,1,()=>{}));
 let frame=camera(s,375/812);
 for(const at of [.18,.49,.8]){
   while(s.mode==='swing'&&s.elapsed<s.launch+at*s.duration){
     for(let i=0;i<2;i++)step(s);
     frame=camera(s,375/812,frame,1/60)
   }
   sammy(m.clear(),s,frame.body);
   for(let j=0;j<m.n*12;j+=12){
     const q=project(frame,m.v.subarray(j,j+3),375,812);
     if(!q||q.x<0||q.x>375||q.y<0||q.y>812)assert.fail(at+' '+JSON.stringify(q))
   }
 }
});

test('Quality responds to sustained pressure, ignores a single pause and recovers gradually',()=>{
 for(const small of [true,false]){
   const q=renderingBudget(small);
   q.sample(.4);q.sample(.063);
   for(let i=0;i<160;i++)q.sample(1/60);
   assert.equal(q.budget,q.ceiling);
   for(let i=0;i<430;i++)q.sample(.029);
   assert.equal(q.budget,246000);assert.equal(q.fine,false);
   for(let i=0;i<65;i++)q.sample(.0166);
   assert.equal(q.budget,246000);
   for(let i=0;i<1500;i++)q.sample(.0166);
   assert.equal(q.budget,q.ceiling);assert.equal(q.fine,!small)
 }
});

