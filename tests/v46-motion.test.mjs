import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {ActorMesh,sub,distance,dot,U} from '../dist/mesh.js';
import {branchSection,limb,airPoint} from '../dist/forest.js';
import {pose} from '../dist/follow.js';
import {sammy} from '../dist/animal.js';

const mesh=new ActorMesh(),quiet=()=>{};
function start(tree,k,target){
 const s=T.create({v:1,realm:'wild',length:T.LENGTH,tree:tree.id,side:tree.side,
   x:tree.x,z:tree.z,band:k,alt:T.branchHeight(tree,k),mode:'top',found:[],inset:0});
 assert.ok(T.jumpTo(s,target,quiet));
 return s
}
function joints(s,detail=false){
 const j=new Float32Array(27),b=pose(s);
 sammy(mesh.clear(),s,b,detail,j);
 assert.ok(j.every(Number.isFinite));
 const points=Array.from({length:9},(_,i)=>j.slice(3*i,3*i+3));
 // Measure the loaded paws in the branch frame before shader displacement.
 for(const p of points.slice(5))p[1]-=b.twig[3];
 return points
}
function landing(s){
 const tree=T.partner(s.tree),band=s.toBand;
 return {...s,tree,band,alt:T.branchHeight(tree,band),mode:'top',launch:0,elapsed:0,
   catchForce:s.landingForce,arrivalDrop:s.band-band,impact:T.SETTLE,landed:true}
}
// Search the first half metre of wood independently of the animation's
// step timing or choice of contact station.
function clearance(tree,k){
 const rings=Array.from({length:101},(_,i)=>branchSection(tree,k,.005*i*tree.span/tree.chord));
 return p=>Math.min(...rings.map(r=>distance(p,r.center)-r.radius))
}
const planted=d=>d>.034&&d<.046;

test('V46 · the loaded heels and leading palm meet the bark on all 96 crossings',()=>{
 for(const tree of T.trees)for(let k=0;k<3;k++){
   const from=clearance(tree,k);
   for(let target=0;target<=k;target++){
     const s=start(tree,k,target),dest=landing(s),to=clearance(dest.tree,target);
     s.elapsed=s.launch-.15;
     const crouch=joints(s);
     for(const i of [5,7])assert.ok(planted(from(crouch[i])));
     s.elapsed=s.launch;
     const release=joints(s);
     for(const i of [5,7])assert.ok(from(release[i])>from(crouch[i])+.03);
     for(const i of [6,8])assert.ok(from(release[i])>.12);
     const catchOn=joints(dest);
     assert.ok(planted(to(catchOn[8])));
     for(const i of [5,6,7])assert.ok(to(catchOn[i])>.085)
   }
 }
});

test('V46 · the second wrist and then each hock land separately, with support throughout the pivot',()=>{
 for(const [id,k,target] of [[12,0,0],[13,1,1],[5,2,0],[8,2,1]]){
   const s=landing(start(T.trees[id],k,target)),gap=clearance(s.tree,target);
   const at=t=>{s.impact=T.SETTLE-t;return joints(s,id===13).slice(5)};
   const first=at(0),palms=at(.075),third=at(.122),all=at(.18);
   assert.ok(distance(first[3],all[3])<.00002);
   assert.ok(planted(gap(palms[1]))&&distance(palms[1],all[1])<.00002);
   assert.ok(gap(palms[0])>.065&&planted(gap(third[0]))&&!planted(gap(third[2])));
   assert.ok(all.every(p=>planted(gap(p))));
   let previous=all;
   for(let i=12;i<=64;i++){
     const pads=at(i/60);
     assert.ok(pads.filter(p=>planted(gap(p))).length>=2);
     assert.ok(pads.filter((p,j)=>distance(p,previous[j])<.00002).length>=2);
     previous=pads
   }
 }
});

test('V46 · a long flight opens the stance farther without moving the planned arc',()=>{
 const span=(id,k)=>{
   const s=start(T.trees[id],k,k);
   s.elapsed=s.launch+.43*s.duration;
   const body=pose(s),j=joints(s);
   const planned=airPoint(limb(s.tree,k),limb(T.partner(s.tree),k),s.arc,.43);
   assert.ok(distance(body.origin,planned)<1e-6);
   return dot(sub(j[8],j[5]),body.z)
 };
 assert.ok(T.landingDistance(T.trees[5],2)>T.landingDistance(T.trees[0],0)+.25);
 assert.ok(span(5,2)>span(0,0)+.04)
});

test('V46 · the tail continues the incoming sweep when a return is queued at contact',()=>{
 for(const gentle of [true,false]){
   const s=landing(start(T.trees[5],2,0));
   s.gentle=gentle;
   const before=joints(s);
   assert.ok(T.jumpTo(s,0,quiet));
   const after=joints(s);
   for(const i of [3,4,5,6,7,8])assert.ok(distance(before[i],after[i])<.00002);
   assert.ok(dot(sub(after[4],after[0]),U)>.2)
 }
});
