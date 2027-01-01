import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {lens} from '../dist/bough.js';
const silent=()=>{};
function run(s,frames,x=0,z=0,emit=silent){
 for(let f=0;f<frames;f++)T.step(s,1/120,{x,z},emit)
}
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-5,x+' != '+y);
function start(t,k,azimuth=0){
 return T.create({v:1,length:T.LENGTH,realm:'wild',mode:'top',tree:t.id,x:t.x,z:t.z,
  alt:T.branchHeight(t,k),band:k,side:t.side,found:[0],azimuth})
}
test('Every high-to-low jump commits to the selected neighbour, saves safely and has one continuous arc',()=>{
 let count=0;
 for(const t of T.trees)for(const az of [0,Math.PI])for(const [from,to] of [[2,0],[2,1],[1,0]]){
   const s=start(t,from,az),events=[],emit=e=>events.push(e),b=T.partner(t);
   const p=T.crownPosition(s);
   assert.ok(T.jumpTo(s,to,emit));
   assert.ok(!T.jumpTo(s,from,emit));
   run(s,Math.floor((s.launch+s.duration*.42)*120),0,1,emit);
   const bank=T.create(T.snapshot(s));
   assert.equal(bank.tree,t);assert.equal(bank.band,from);assert.equal(bank.mode,'top');
   const r=lens(s,370,740);
   assert.ok(r.fall);assert.equal(r.dest,to);assert.ok(r.height>0);
   const drop=4*(from-to);
   near(r.alt+r.height,4*(from+1)-drop*r.t+4*s.arc*r.t*(1-r.t));
   run(s,230,0,1,emit);
   assert.equal(s.tree,b);assert.equal(s.mode,'top');
   assert.equal(s.band,to);assert.equal(s.alt,4*(to+1));
   assert.equal(T.farSide(s),!!az);assert.deepEqual(s.found,[0]);
   assert.deepEqual(events,['hop','twig']);
   const q=T.crownPosition(s);
   near(Math.hypot(q.x-p.x,q.z-p.z),t.span-T.reachFor(t,from)-T.reachFor(b,to));
   const again=T.create(T.snapshot(s));
   assert.equal(again.tree,b);assert.equal(again.band,to);assert.equal(again.alt,s.alt);
   assert.equal(T.passageAt(again).height,again.alt);
   run(s,Math.ceil(T.limbLength(b,to)*b.chord/b.span*120/2.72)+24,0,-1);assert.equal(s.mode,'climb');assert.ok(s.alt<again.alt);
   count++
 }
 assert.equal(count,96)
});
test('Landing and the following recovery use identical camera and paw coordinates on both sides',()=>{
 for(const t of T.trees)for(const [from,to] of [[2,0],[2,1],[1,0]])for(const az of [0,Math.PI]){
   const s=start(t,from,az);
   T.jumpTo(s,to,silent);s.elapsed=s.launch+s.duration;
   const before={...s},end=T.crownPosition(s);
   run(s,1);
   const rest=T.crownPosition(s);near(end.x,rest.x);near(end.z,rest.z);
   for(const [w,h,line] of [[320,568,.62],[390,844,.657],[768,1024,.657]])for(const quiet of [true,false]){
     const a=lens(before,w,h,quiet,line),b=lens(s,w,h,quiet,line);
     for(const key of ['cx','cy','unit','angle','alt','pano','tierScale','pawReach'])near(a[key],b[key]);
     for(const [x,y] of [[0,0],[t.span,12],[t.span-T.reachFor(s.tree,to),s.alt]]){
       const p=a.project(x,y),q=b.project(t.span-x,y);
       for(const key of ['x','y','u'])near(p[key],q[key])
     }
   }
 }
});
test('Invalid choices have no effect. After turning around the trunk the selectable branches return',()=>{
 assert.equal(T.jumpTo(T.create(),0,silent),false);
 for(const band of [0,1,2]){
   const s=start(T.trees[0],band),stable=T.snapshot(s);
   for(const x of [undefined,NaN,null,1.3,band+1,-1,'1']){
     assert.equal(T.jumpTo(s,x,silent),false);assert.deepEqual(T.snapshot(s),stable)
   }
   run(s,216,1);assert.ok(!s.perch);run(s,122);
   assert.equal(s.perch,1);assert.ok(T.farSide(s));assert.equal(s.alt,4*(band+1));
   assert.ok(T.jumpTo(s,0,silent));run(s,300);assert.equal(s.alt,4)
 }
});
test('The small hammer requires digging from either direction and cannot be collected in passing',()=>{
 const d=T.dens[T.treasure.den],events=[],emit=e=>events.push(e);
 const inside=(z,dir=1,den=d)=>T.create({v:1,yaw:dir<0?Math.PI:0,realm:'wild',mode:'den',den:den.id,x:den.x,z,denDir:dir,found:[0,1]});
 for(const dir of [1,-1]){
   const z=T.treasure.z-dir*.72;
   const s=inside(z,dir);
   assert.ok(T.takeHammer(s,emit));assert.ok(!T.takeHammer(s,emit));
   assert.ok(!s.hammer);run(s,142,0,0,emit);
   assert.equal(s.mode,'digging');assert.equal(s.hammer,false);
   run(s,260,0,0,emit);assert.equal(s.mode,'den');
   assert.deepEqual(s.found,[0,1]);assert.ok(T.create(T.snapshot(s)).hammer);
   const miss=inside(z,dir),hit=inside(z,dir);
   run(miss,65,0,dir,emit);run(hit,65,1,dir,emit);
   assert.equal(miss.hammer,false);assert.equal(hit.hammer,false);
   T.action(hit,'act',emit);run(hit,442,0,0,emit);assert.equal(hit.hammer,true);
   assert.deepEqual(miss.found,hit.found);
   assert.ok(!T.takeHammer(hit,emit))
 }
 for(const s of [T.create(),inside(d.z),inside(d.end),inside(5,1,T.dens[0])])assert.ok(!T.takeHammer(s,emit));
 assert.equal(events.filter(x=>x==='hammer').length,4)
});
test('Both crossing levels, last old tree, both old tunnels and all previous find IDs survive the expansion',()=>{
 const reenter=(z,more={})=>{
   const value={v:1,realm:'wild',x:0,z,found:Array.from({length:32},(_,i)=>i),...more};
   const saved=T.load({getItem:()=>JSON.stringify(value)});
   assert.equal(saved.length,T.LENGTH);assert.deepEqual(saved.found,value.found);
   assert.deepEqual(T.load({getItem:()=>JSON.stringify(saved)}),saved);
   return T.create(saved)
 };
 for(const [old,z] of [[32,T.UNDER],[95,T.OVER],[99,T.station(114.75)],[112.46,T.station(143.96)],[126,T.LENGTH]])near(reenter(old).z,z);
 for(const t of [T.trees[5],T.trees[11]]){
   const s=reenter(t.oldZ-30-15.75,{mode:'top',x:t.x,tree:t.id,band:2,alt:12});
   assert.equal(s.tree,t);assert.equal(s.mode,'top');near(s.z,t.z)
 }
 for(const d of T.dens)assert.equal(reenter([3.85,74.95][d.id]+1,{mode:'den',den:d.id,x:d.x}).den,d);
 const current=reenter(99,{length:T.LENGTH});near(current.z,99);
 assert.equal(T.trees.length,16);assert.equal(T.finds.length,42);
 assert.equal(T.finds.filter(o=>o.kind==='gold').length,8);
 assert.equal(T.STEPS.length,5);near(T.elevation(T.LINKS[1]),-.9);near(T.elevation(T.STEPS[0]),10);
 for(const t of T.trees)assert.ok(Math.abs(T.elevation(t.z)-T.elevation(T.partner(t).z))<.4*t.chord);
 for(let z=0;z<T.LENGTH;z+=.01)assert.ok(Math.abs(T.elevation(z+.01)-T.elevation(z))<.009)
});

test('Grooming works on a stable perch but never interrupts a landing, climb or targeted transfer',()=>{
 for(const t of T.trees){
   const s=start(t,2);
   T.action(s,'groom',silent);run(s,66);assert.ok(s.groom);
   assert.equal(s.look,T.crossingSide(s));
   run(s,2,1);assert.equal(s.groom,0);run(s,120);
   T.action(s,'groom',silent);assert.ok(s.groom);
   assert.ok(T.jumpTo(s,1,silent));assert.equal(s.groom,0);
   T.action(s,'groom',silent);assert.equal(s.groom,0);
   while(s.mode==='swing')run(s,1);
   T.action(s,'groom',silent);assert.equal(s.groom,0);
   run(s,135);T.action(s,'groom',silent);assert.ok(s.groom);
   run(s,272);assert.equal(s.groom,0);assert.equal(s.alt,8);
   T.action(s,'groom',silent);T.action(s,'next',silent);assert.equal(s.groom,0);run(s,68+Math.ceil(T.limbLength(s.tree,1)*s.tree.chord/s.tree.span*120/2.72));assert.ok(s.alt>8)
 }
});
