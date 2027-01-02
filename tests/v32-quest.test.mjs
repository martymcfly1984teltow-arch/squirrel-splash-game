import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import * as B from '../dist/backup.js';
import * as Z from '../dist/zwille.js';

const noop=()=>{};
function run(s,secs,z=0,emit=noop){
 for(let i=0;i<120*secs;i++)T.step(s,1/120,{x:0,z},emit)
}
function plan(){
 const s=T.oakClimb(T.create());run(s,6,1);
 assert.ok(T.takePlan(s,noop));
 return T.backToRun(s)
}
const path=(s,o,offset=0)=>Object.assign(T.create({...T.snapshot(T.create()),album:s.album}),
  {openingPose:0,x:o.x,z:o.z-offset});
const restore=s=>T.create(B.decode(B.encode(T.snapshot(s),s.album,!!s.hammer,false)).checkpoint);

test('Only taking the plan on the home platform unlocks the kit, once',()=>{
 const ref=plan(),s=T.create();
 assert.equal(Z.blueprint(s),'');
 for(const o of T.kitFinds(ref)){
   const spot=path(s,o);
   assert.equal(T.kitFinds(spot).length,0);
   assert.ok(!T.pointTo(spot,o,noop));assert.ok(!T.markFind(spot,o));
   assert.ok(!T.nearbyKit(spot));assert.ok(!T.takePlan(spot,noop))
 }
 const tree=T.oakClimb(s);
 run(tree,2,1);assert.ok(!T.takePlan(tree,noop));
 run(tree,4,1);assert.ok(!T.hasPlan(tree));assert.equal(T.kitFinds(tree).length,0);
 assert.ok(T.takePlan(tree,noop));assert.ok(!T.takePlan(tree,noop));
 assert.equal(T.kitFinds(restore(tree)).length,4);
 assert.ok(!T.hasPlan(T.oakClimb(T.create())));
 assert.ok(!T.archive({kit:15,sling:true,delivered:31,built:true}).sling)
});

test('A complete path through the tree, log, soil, workbench, backup and restart',()=>{
 let s=plan();const [log,vine,resin,holder]=T.kitFinds(s);
 const events=[],emit=(k,o)=>{if(k==='material')events.push(o.key)};
 s=path(s,vine);T.markFind(s,vine);T.action(s,'act',emit);
 assert.equal(s.mode,'climb');run(s,2.85,1,emit);
 assert.equal(Math.abs(s.wrap),Math.PI);
 assert.deepEqual(events,['vine']);
 T.action(s,'next',emit);run(s,4,0,emit);
 assert.equal(s.band,1);assert.equal(s.mode,'top');
 assert.deepEqual(events,['vine','resin']);assert.ok(!T.mapTarget(s));
 assert.equal(T.kitCount(s),2);assert.equal(vine.tree,resin.tree);
 run(s,6,-1,emit);assert.deepEqual(events,['vine','resin']);
 s=path(restore(s),log,2.1);assert.ok(T.pointTo(s,log,emit));
 run(s,2,0,emit);assert.ok(T.hasFind(s,log));assert.ok(!T.pointTo(s,log,emit));
 assert.equal(T.kitCount(s),3);
 s=path(restore(s),holder);assert.equal(T.workAction(s),'unearth');
 T.action(s,'act',emit);assert.equal(s.mode,'digging');
 run(s,.3,0,emit);run(s,.1,1,emit);assert.equal(s.mode,'walk');
 assert.equal(T.kitCount(s),3);assert.ok(!T.hasFind(s,holder));
 T.markFind(s,holder);s=restore(s);assert.equal(T.mapTarget(s),holder);
 T.action(s,'act',emit);run(s,T.DIG_TIME-.1,0,emit);assert.ok(!T.hasFind(s,holder));
 run(s,.2,0,emit);assert.deepEqual(events,['vine','resin','log','holder']);
 assert.ok(!T.mapTarget(s));assert.equal(s.album.kit,15);
 s=T.workshop(s);assert.ok(!T.craftSling(s,noop));assert.ok(!T.canShoot(s));
 Object.assign(s.album,{delivered:31,pantry:19});s.hammer=true;
 assert.equal(T.workAction(s),'build');
 T.action(s,'act',noop);run(s,T.BUILD_TIME+1,0);
 assert.ok(s.album.built);assert.ok(!T.craftSling(T.backToRun(s),noop));
 assert.equal(T.workAction(s),'sling');T.action(s,'act',noop);
 assert.ok(T.canShoot(s));assert.ok(!T.craftSling(s,noop));
 assert.match(Z.blueprint(s),/an Sammys Gurt/);
 s=restore(s);assert.ok(T.hasSling(s));assert.ok(T.canShoot(s));
 assert.ok(!T.canShoot(T.oakClimb(s)));
 const clean=B.restart(null,s.album,false,1);
 assert.equal(clean.album.pantry,19);
 assert.equal(T.kitFinds(clean).length,0);assert.ok(!T.hasSling(clean))
});

test('The recipe needs each one of the four finds and the built workbench',()=>{
 const base=plan();Object.assign(base.album,{delivered:31,built:true});
 for(let i=0;i<4;i++){
   const s=T.workshop(base);s.album.kit=15^(1<<i);
   assert.ok(!T.canCraft(s));assert.ok(!T.craftSling(s,noop));assert.ok(!T.canShoot(s));
   assert.throws(()=>B.decode(B.encode(T.snapshot(s),{...s.album,sling:true},true,false)),/kit/)
 }
});

test('The range handles misses, repeat hits, motion settings and replay at portrait sizes',()=>{
 for(const [w,h] of [[320,404],[390,645],[560,770]])for(const calm of [true,false]){
   const r=Z.newRound(calm);
   const launch=(x,y)=>{
     assert.ok(Z.fire(r,x,y));assert.ok(!Z.fire(r,x,y));
     assert.equal(Z.advance(r,.29,w,h),null);
     return Z.advance(r,.14,w,h)
   };
   assert.equal(launch(.07,.77),false);
   for(const i of [1,1,2,0]){
     const t=Z.targets(r,w,h)[i];
     assert.equal(launch(t.x/w,t.y/h),!t.done)
   }
   assert.equal(r.shots,5);assert.equal(r.hits,3);assert.ok(!Z.fire(r,0,0));
   assert.equal(Z.newRound(calm).hits,0)
 }
});
