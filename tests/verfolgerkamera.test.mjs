import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {project,camera,pose} from '../dist/follow.js';
import {base,limb} from '../dist/forest.js';
import {dot,sub,distance,unit,add,U,Mesh,MAT} from '../dist/mesh.js';
import {hit,targets} from '../dist/targets.js';
import {sammy} from '../dist/animal.js';
import {chaseLens,lens} from '../dist/bough.js';

const silent=()=>{};
const flat=a=>unit([a[0],0,a[2]]);
const mount=(t,k,azimuth=0,mode='top')=>T.create({v:1,realm:'wild',z:t.z,x:t.x,mode,tree:t.id,
 side:t.side,band:k,alt:4*(k+1),found:[],azimuth});
const phones=[[320,740],[390,844],[768,1024]];
function advance(s,steps=4){
 for(let i=0;i<steps;i++)T.step(s,1/120,{z:0,x:0},silent)
}
function checkFlight(s,to,w,h,prev){
 const t=s.tree,other=T.partner(t),axis=flat(sub(limb(other,to),limb(t,s.band)));
 const tip=limb(other,to);
 assert.ok(T.jumpTo(s,to,silent));
 let samples=0;
 while(s.mode==='swing'){
   advance(s);
   const f=camera(s,w/h,prev,1/30);
   assert.ok(f.vp.every(Number.isFinite));
   assert.ok(distance(prev.eye,f.eye)<.88);
   const p=project(f,f.hero,w,h);
   assert.ok(p&&p.x>.31*w&&p.x<.61*w&&p.y>.46*h&&p.y<.72*h);
   if(s.mode!=='swing'||s.elapsed>=s.launch){
     // Measure along the travel axis, independently of Sammy's animation.
     // A side-on camera has a horizontal dot product of approximately zero.
     assert.ok(dot(axis,flat(sub(f.hero,f.eye)))>.93);
     assert.ok(dot(f.body.z,axis)>.999);
     const target=project(f,tip,w,h);
     assert.ok(target&&target.x>w*.12&&target.x<w*.88&&target.y>h*.17&&target.y<h*.86);
     samples++
   }
   prev=f
 }
 assert.ok(samples>=19);
 assert.equal(s.tree,other);assert.equal(s.band,to);
 return prev
}
test('Both crossing directions, every tier and all three screen shapes keep the camera behind Sammy',()=>{
 for(const t of T.trees)for(const k of [0,1,2])for(let j=0;j<=k;j++)for(const [w,h] of phones){
   const s=mount(t,k,t.id%2?Math.PI:0);
   const f=camera(s,w/h),items=targets(s,f,w,h,[]);
   for(const a of items.filter(a=>a.label)){
     assert.deepEqual(hit(items,a.x,a.y)?.item,a.item)
   }
   const hero=project(f,f.hero,w,h);
   assert.equal(hit(items,hero.x,hero.y)?.item.kind,'sammy');
   const prev=checkFlight(s,j,w,h,f);
   let after=prev;
   // The camera must turn with the animal only after the paws have landed.
   while(s.impact>0){
     advance(s);
     const next=camera(s,w/h,after,1/30);
     assert.ok(distance(next.eye,after.eye)<.8);
     assert.ok(dot(flat(sub(next.hero,next.eye)),next.body.z)>.89);
     after=next
   }
   assert.equal(targets(s,after,w,h,[]).filter(a=>a.label&&a.item.kind==='landing').length,j+1)
 }
});
test('An immediate return stays on the planted footing, then departs facing the other way',()=>{
 for(const t of T.trees)for(const wait of [0,22,56,89]){
   const s=mount(t,2);
   let f=checkFlight(s,1,390,844,camera(s,390/844));
   for(let j=0;j<wait;j++){advance(s,1);f=camera(s,390/844,f,1/120)}
   checkFlight(s,0,390,844,f);
   assert.equal(s.tree,t)
 }
});
test('Bark holds face the destination before lift-off, even after turning around the trunk',()=>{
 for(const t of T.trees)for(const az of [0,1.52,Math.PI,4.7]){
   const s=mount(t,1,az,'climb');
   assert.equal(T.readyBranch(s),1);
   checkFlight(s,0,390,844,camera(s,390/844))
 }
});
test('Tap to climb on the same trunk. The new perch responds to weight and recovers at rest',()=>{
 const t=T.trees[0],s=mount(t,2);
 const list=targets(s,camera(s,.5),390,780,[]),label=list.find(a=>a.item.kind==='height'&&a.item.band===1);
 T.seekLimb(s,hit(list,label.x,label.y).item.band);advance(s,420);
 assert.equal(s.tree,t);assert.equal(s.band,1);assert.equal(s.mode,'top');
 T.jumpTo(s,0,silent);
 advance(s,Math.round((s.launch-T.LOAD*.5)*120));
 const bend=pose(s);
 assert.ok(bend.twig[3]<-.04);
 assert.ok(distance(bend.origin,add(limb(t,1),U,bend.twig[3]))<.00001);
 while(s.mode==='swing')advance(s,1);
 assert.ok(distance(pose(s).origin,limb(s.tree,0))<.00001);
 advance(s,11);
 assert.ok(pose(s).twig[3]<-.02);
 advance(s,138);
 assert.equal(pose(s).twig[3],0)
});
test('The canvas renderer projects the target in front for the whole flight',()=>{
 for(const tree of T.trees)for(const j of [0,1,2]){
   const s=mount(tree,2);
   T.jumpTo(s,j,silent);
   for(const fraction of [0,.16,.51,.84,1]){
     s.elapsed=s.launch+s.duration*fraction;
     const rig=chaseLens(lens(s,390,844),s,390,844);
     const q=rig.project(tree.span-T.reachFor(T.partner(tree),j),4*(j+1));
     assert.equal(rig.chase,1);
     assert.ok(Math.abs(q.x-rig.cx)<.27*390&&q.depth>=-.00001)
   }
 }
});
test('The coat, pupils and whiskers survive a jump at both detail settings',()=>{
 const s=mount(T.trees[2],2),m=new Mesh();
 T.jumpTo(s,0,silent);
 for(const fraction of [0,.25,.68,.94,1]){
   s.elapsed=s.launch+s.duration*fraction;
   for(const detail of [true,false]){
     sammy(m.clear(),s,pose(s),detail);
     assert.ok(m.vertices().every(Number.isFinite));
     assert.ok(m.triangles().every(i=>i<m.n));
     const kinds=new Set();
     for(let j=11;j<m.n*12;j+=12)kinds.add(m.v[j]);
     for(const id of [MAT.hair,MAT.eye,MAT.fur,MAT.leather,MAT.gloss])assert.ok(kinds.has(id))
   }
 }
});
