import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';

const quiet=()=>{};
const stem=(tree,k,azimuth=0)=>T.create({v:1,length:T.LENGTH,realm:'wild',
 mode:'climb',tree:tree.id,x:tree.x,z:tree.z,side:tree.side,found:[],
 azimuth,alt:T.catchHeight(tree,k)-.36});
function hold(s,seconds,z=0,hz=60){
 for(let i=0;i<Math.round(seconds*hz);i++)T.navigate(s,1/hz,{x:0,z},quiet)
}

test('V44 · climbing into each fork catches it from below, even on a short upper limb',()=>{
 for(const tree of T.trees)for(const k of [0,1,2])for(const hz of [30,60,120]){
   const azimuth=hz===60?0:-Math.sign(tree.x)*(hz===30?.68:2.17);
   const s=stem(tree,k,azimuth);
   hold(s,.31,1,hz);
   assert.equal(s.hook?.band,k);
   assert.equal(T.readyBranch(s),-1);
   assert.ok(!T.jumpTo(s,0,quiet));
   const saved=T.create(T.snapshot(s));
   assert.equal(Math.abs(saved.wrap),Math.PI);
   hold(s,1.8,0,hz);
   assert.equal(s.mode,'top');assert.equal(s.band,k);
   assert.equal(s.wrap,T.crossingSide(s)*Math.PI);
   assert.equal(s.inset,saved.inset);
   assert.equal(s.alt,T.branchHeight(tree,k));
   const start=T.woodLeft(s);
   hold(s,.31,1,hz);hold(s,.22,0,hz);
   assert.equal(s.wrap,saved.wrap);
   assert.ok(start-T.woodLeft(s)>.26);
   assert.equal(s.speed,0);
   assert.ok(T.canGrasp(s));
   hold(s,.18,-1,hz);
   assert.ok(start-T.woodLeft(s)<.18);
   assert.equal(s.wrap,saved.wrap)
 }
});

test('V44 · descent, the other side of the trunk and direct height selection bypass the catch',()=>{
 for(const tree of T.trees)for(const k of [0,1,2]){
   const clear=stem(tree,k,Math.sign(tree.x)*1.23);
   hold(clear,.37,1);
   assert.ok(!clear.hook&&clear.alt>T.catchHeight(tree,k));
   const down=stem(tree,k);down.alt+=.6;down.grip=Math.PI;
   hold(down,.31,-1);
   assert.ok(!down.hook&&down.alt<T.catchHeight(tree,k));
   const direct=stem(tree,k);
   T.seekLimb(direct,k);hold(direct,2.4);
   assert.equal(direct.mode,'top');assert.equal(direct.band,k);
   assert.ok(!direct.wrap&&!direct.hook&&direct.perch===1)
 }
});

test('V44 · continuous input carries Sammy to the tip, releasing the stick holds the branch',()=>{
 const tree=T.trees[7],s=stem(tree,1);
 hold(s,2.2,1);
 assert.equal(Math.abs(s.wrap),Math.PI);
 const inset=s.inset;
 hold(s,1.5);
 assert.equal(s.inset,inset);assert.equal(Math.abs(s.wrap),Math.PI);
 hold(s,4.2,1);
 assert.equal(s.inset,0);assert.ok(!s.wrap&&s.mode==='top')
});
