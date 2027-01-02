import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';

const quiet=()=>{};
function run(s,seconds,z=0,hz=60){
 for(let i=0;i<Math.round(seconds*hz);i++)T.navigate(s,1/hz,{x:0,z},quiet)
}
function hang(tree,band,hz=60,azimuth=0){
 const s=T.create({v:1,realm:'wild',length:T.LENGTH,tree:tree.id,x:tree.x,z:tree.z,side:tree.side,
   mode:'climb',alt:T.catchHeight(tree,band),azimuth,found:[1,3],axe:true});
 assert.equal(s.mode,'climb');
 T.action(s,'grasp',quiet);
 assert.ok(s.hook);
 run(s,1.8,0,hz);
 assert.ok(!s.hook&&s.perched);
 assert.equal(s.mode,'top');assert.equal(s.tree,tree);assert.equal(s.band,band);
 assert.equal(Math.abs(s.wrap),Math.PI);
 return s
}

test('V44 · every jump branch supports a stationary grip, a saved hang and a pull-up in place',()=>{
 for(const tree of T.trees)for(const k of [0,1,2]){
   const s=hang(tree,k,60,tree.branch?Math.PI:0);
   const p=T.crownPosition(s);
   run(s,2);
   const resumed=T.create(JSON.parse(JSON.stringify(T.snapshot(s))));
   assert.deepEqual(T.crownPosition(resumed),p);
   assert.equal(resumed.wrap,s.wrap);
   assert.deepEqual(resumed.found,[1,3]);assert.equal(resumed.axe,true);
   T.action(resumed,'grasp',quiet);
   run(resumed,.4);
   assert.ok(Math.abs(resumed.wrap)>0&&Math.abs(resumed.wrap)<Math.PI);
   run(resumed,1.1);
   assert.equal(Math.abs(resumed.wrap),0);
   assert.deepEqual(T.crownPosition(resumed),p);
   assert.equal(T.readyBranch(resumed),k)
 }
});

test('V44 · walk both ways underneath, pull up, run and jump from the same branch',()=>{
 for(const tree of T.trees.filter(T.bridgeOak)){
   let reference;
   for(const hz of [30,60,120]){
     const s=hang(tree,1,hz),start=T.woodLeft(s),angle=s.wrap;
     run(s,.9,1,hz);
     const outward=T.woodLeft(s);
     assert.ok(outward<start-.4);assert.equal(s.wrap,angle);
     run(s,.4,-1,hz);run(s,.2,0,hz);
     const stop=T.woodLeft(s);
     assert.ok(outward<stop&&stop<start);assert.equal(s.wrap,angle);
     if(reference!=null)assert.ok(Math.abs(reference-stop)<.01);
     reference=stop;
     T.action(s,'grasp',quiet);
     run(s,1.5,0,hz);
     assert.equal(Math.abs(s.wrap),0);assert.equal(T.woodLeft(s),stop);
     run(s,.4,1,hz);
     assert.ok(T.woodLeft(s)<stop-.6);
     T.action(s,'jump',quiet);
     assert.equal(s.mode,'swing');
     run(s,s.launch+s.duration+.1,0,hz);
     assert.equal(s.mode,'top');assert.equal(s.tree,T.partner(tree));
     assert.equal(s.band,1);assert.equal(Math.abs(s.wrap),0)
   }
 }
});

test('V44 · the trunk, a higher limb and the trail remain accessible from a hanging grip',()=>{
 const tree=T.trees[0];
 for(const action of ['act','next','drop']){
   const s=hang(tree,1);
   run(s,.24,1);
   T.action(s,action,quiet);
   run(s,5);
   assert.equal(Math.abs(s.wrap),0);
   assert.ok(!s.hook&&!s.transit);
   if(action==='next'){
     assert.equal(s.tree,tree);assert.equal(s.mode,'top');assert.equal(s.band,2)
   }else{
     assert.equal(s.mode,'walk');assert.equal(s.tree,null)
   }
 }
});

test('V44 · at 7.1 m near home the 8 m limb leads to the lower landing on the opposite tree',()=>{
 const tree=T.trees[7];
 const s=T.create({v:1,realm:'wild',length:T.LENGTH,tree:tree.id,x:tree.x,z:tree.z,
   side:tree.side,mode:'climb',alt:7.1,found:[]});
 assert.equal(T.readyBranch(s),1);
 T.action(s,'grasp',quiet);
 run(s,1.8);
 assert.equal(s.band,1);assert.equal(Math.abs(s.wrap),Math.PI);
 run(s,.6,1);
 assert.equal(Math.abs(s.wrap),Math.PI);
 T.action(s,'grasp',quiet);
 run(s,1.5);
 assert.equal(Math.abs(s.wrap),0);
 assert.ok(T.jumpTo(s,0,quiet));
 run(s,s.launch+s.duration+.1);
 assert.equal(s.tree,T.partner(tree));assert.equal(s.band,0);
 assert.equal(s.alt,4)
});

test('V44 · jumping or dropping partway through a pull-up finishes on the requested support',()=>{
 const tree=T.trees[7];
 for(const action of ['jump','drop']){
   const s=hang(tree,1);
   T.action(s,'grasp',quiet);
   run(s,.3);
   assert.ok(s.pullUp&&Math.abs(s.wrap)>0&&Math.abs(s.wrap)<Math.PI);
   T.action(s,action,quiet);
   run(s,5);
   assert.ok(!s.pullUp&&!s.transit&&!s.hook);
   assert.equal(Math.abs(s.wrap),0);
   assert.equal(s.mode,action==='jump'?'top':'walk');
   assert.equal(s.tree,action==='jump'?T.partner(tree):null)
 }
});
