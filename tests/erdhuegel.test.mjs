import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {project,camera,pose} from '../dist/follow.js';
import {Mesh,dot,distance} from '../dist/mesh.js';
import {moving} from '../dist/moving.js';
import {targets,hit} from '../dist/targets.js';
const at=(z,x=0,data={})=>T.create({v:1,realm:'wild',z,x,found:[],...data});
const quiet=()=>{};
function run(s,steps,emit=quiet,x=0,z=0){
 for(let i=0;i<steps;i++)T.step(s,1/120,{x,z},emit)
}
const piles=T.finds.filter(o=>o.kind==='dig');
const hammer=T.treasure;
const cache=T.finds.find(o=>o.den===hammer.den);
const closeTo=(o,dir=1)=>at(o.z-.22*dir,o.x-Math.sign(o.x)*.58,
 {side:o.side,denDir:dir,yaw:dir<0?Math.PI:0});
function pick(s,f,w,h,detail=true){
 const m=new Mesh(38000);
 const spots=moving(m,s,f,detail);
 assert.ok(m.vertices().every(Number.isFinite));
 assert.ok(m.triangles().every(i=>i<m.n));
 return targets(s,f,w,h,spots)
}
test('Seven acorn caches and the buried hammer need five strokes and one reward even on repeated input',()=>{
 assert.equal(piles.length,7);
 for(const o of [...piles,hammer])for(const direction of [1,-1]){
   const s=closeTo(o,direction),events=[],emit=e=>events.push(e);
   assert.ok(o===hammer?T.hammerReach(s):T.near(s)===o);
   T.action(s,'act',emit);run(s,14,emit);
   assert.equal(s.mode,'digging');
   assert.equal(s.dig,o);
   T.action(s,'act',emit);T.action(s,'jump',emit);T.action(s,'groom',emit);
   run(s,175,emit);assert.deepEqual(s.found,[]);assert.ok(!s.hammer);
   assert.ok(T.digging(s).depth>.74);
   const other=T.create(T.snapshot(s));
   assert.equal(other.mode,o===hammer?'den':'walk');
   assert.equal(other.hammer,false);
   assert.ok(!other.dig&&!other.found.length);
   run(s,180,emit);
   assert.equal(events.filter(v=>v==='scratch').length,5);
   assert.equal(events.filter(v=>v===o.kind).length,1);
   assert.equal(s.dig,null);assert.equal(s.mode,other.mode);
   assert.equal(s.hammer,o===hammer);assert.deepEqual(s.found,o===hammer?[]:[o.id]);
   const restored=T.create(T.snapshot(s));
   assert.deepEqual(restored.found,s.found);assert.equal(restored.hammer,s.hammer);
   assert.equal(o===hammer?T.takeHammer(restored,emit):T.pointTo(restored,o,emit),false)
 }
});
test('A tap on the paw works from either side on narrow phones, includes the first cache and clears the marker afterwards',()=>{
 for(const s of [T.create(),at(hammer.z-1.75,0,{found:[cache.id]}),at(hammer.z+1.25,0,{yaw:Math.PI,denDir:-1,found:[cache.id]})]){
   const item=s.den?hammer:piles[0];
   for(const [w,h] of [[320,740],[390,844],[768,1024]]){
     const f=camera(s,w/h),list=pick(s,f,w,h);
     const spot=list.find(q=>q.label==='paw'&&q.item===item);
     assert.ok(spot&&spot.x>21&&spot.x<w-21);
     assert.equal(hit(list,spot.x,spot.y)?.item,item)
   }
   assert.ok(item===hammer?T.takeHammer(s,quiet):T.pointTo(s,item,quiet));
   run(s,460);
   assert.ok(item===hammer?s.hammer:s.found.includes(item.id));
   assert.ok(!pick(s,camera(s,.46),390,844).some(o=>o.item===item))
 }
});
test('Manual steering cancels both the approach and the dig before any prize is awarded',()=>{
 for(const o of [piles[0],hammer]){
   const s=o===hammer?at(hammer.z-2.74):T.create();
   assert.ok(o===hammer?T.takeHammer(s,quiet):T.pointTo(s,o,quiet));
   run(s,5,quiet,-1,0);assert.ok(!s.intent&&!s.dig);
   const w=closeTo(o);
   T.action(w,'act',quiet);run(w,127);
   assert.ok(w.depth>0);run(w,5,quiet,0,1);
   assert.equal(w.dig,null);assert.equal(w.depth,0);assert.ok(!w.hammer&&!w.found.length);
   T.action(w,'act',quiet);run(w,345);
   assert.ok(o===hammer?w.hammer:w.found.includes(o.id))
 }
});
test('The reveal stays in portrait view, neither a jump nor a roof visit can uncover the hammer',()=>{
 const over=at(hammer.z,0,{mode:'roof'});
 assert.ok(!T.takeHammer(over,quiet));
 const jump=at(hammer.z-.35);T.action(jump,'jump',quiet);
 assert.ok(jump.vault&&!T.takeHammer(jump,quiet));run(jump,125);assert.ok(!jump.hammer);
 for(const o of [piles[0],piles.at(-1),hammer])for(const detail of [true,false]){
   const s=closeTo(o);
   T.action(s,'act',quiet);
   let f=camera(s,320/740);
   for(let j=0;j<85;j++){
     run(s,4);
     f=camera(s,320/740,f,1/30);
     const p=project(f,f.hero,320,740);
     assert.ok(p.x>54&&p.x<266&&p.y>174&&p.y<580);
     if([21,37,48,59,68].includes(j))assert.deepEqual(pick(s,f,320,740,detail),[])
   }
 }
});
test('Stepping off any side of a trunk does not flip Sammy or send the camera through the bark',()=>{
 for(const id of [0,6,2,12])for(let a=0;a<12;a++)for(const [x,z] of [[1,0],[0,-1]]){
   const t=T.trees[id];
   const s=at(t.z,t.x,{mode:'top',tree:t.id,side:t.side,band:1,alt:8,azimuth:a*Math.PI/6});
   let f=camera(s,.46);
   for(let j=0;j<(z?205+Math.ceil(t.chord/2*60/2.72):95);j++){
     run(s,2,quiet,j<56?x:0,s.tree?z:0);
     const next=camera(s,.46,f,1/60);
     assert.ok(dot(f.body.z,next.body.z)>.94,'unexpected reversal on '+id);
     assert.ok(distance(f.body.origin,next.body.origin)<.265);
     assert.ok(distance(next.eye,next.focus)>2.43);
     const p=project(next,next.hero,390,844);
     assert.ok(p&&p.x>50&&p.x<340&&p.y>150&&p.y<755);
     f=next
   }
   assert.equal(s.mode,z?'walk':'top')
 }
});
test('Landing and takeoff remain in view with variable display rates',()=>{
 for(const t of T.trees)for(const step of [2,4,6]){
   const s=at(t.z,t.x,{mode:'top',tree:t.id,side:t.side,band:2,alt:12});
   T.jumpTo(s,0,quiet);
   let f=camera(s,390/844);
   for(let j=0;j<343;j+=step){
     run(s,step);
     const next=camera(s,390/844,f,step/120),p=project(next,next.hero,390,844);
     assert.ok(distance(f.eye,next.eye)<step*.26);
     assert.ok(p&&p.x>105&&p.x<257&&p.y>358&&p.y<625);
     assert.ok(Math.abs(dot(next.body.y,next.body.z))<1e-5);
     f=next
   }
   assert.equal(s.mode,'top');assert.equal(s.band,0);
   assert.ok(distance(pose(s).origin,f.body.origin)<.01)
 }
});
test('Starting a drop at the first possible grip does not reapply the previous flight offset',()=>{
 const t=T.trees[0],s=at(t.z,t.x,{mode:'top',tree:t.id,side:t.side,band:2,alt:12});
 T.jumpTo(s,0,quiet);
 for(let i=0;s.mode==='swing'&&i<320;i++)run(s,1);
 T.seekLimb(s,1);
 assert.ok(s.impact>0);
 for(let i=0;T.readyBranch(s)!==1&&i<450;i++)run(s,1);
 assert.equal(T.readyBranch(s),1);
 T.action(s,'drop',quiet);
 assert.equal(s.mode,'drop');
 assert.ok(camera(s,.5).vp.every(Number.isFinite));
 const frames=Math.ceil((s.transit.prep+s.transit.duration+.41)*120);
 run(s,frames);assert.equal(s.mode,'walk')
});
test('Turning on the pond log keeps Sammy in frame before the camera starts leading again',()=>{
 for(const [w,h] of [[320,740],[390,844]]){
   const s=at(T.WATER,0,{mode:'water',bridge:true,waterDir:-1,yaw:Math.PI});
   let frame=camera(s,w/h);
   T.action(s,'jump',quiet);
   for(let j=0;j<20;j++){
     run(s,4,quiet,1,0);frame=camera(s,w/h,frame,1/30);
     const p=project(frame,frame.hero,w,h);
     assert.ok(p.x>w*.24&&p.x<w*.76)
   }
   assert.equal(s.waterDir,1)
 }
});
