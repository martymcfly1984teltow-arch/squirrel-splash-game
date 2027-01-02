import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {base,trunkAt,trunkWidth,branchSection} from '../dist/forest.js';
import {camera,pose,project} from '../dist/follow.js';
import {ActorMesh,add,sub,dot,distance,unit} from '../dist/mesh.js';
import {sammy} from '../dist/animal.js';

const quiet=()=>{},idle={x:0,z:0};
const trunk=(tree,band,azimuth=0,alt=T.catchHeight(tree,band))=>T.create({
 v:1,realm:'wild',length:T.LENGTH,tree:tree.id,x:tree.x,z:tree.z,side:tree.side,
 mode:'climb',alt,azimuth,band,found:[]
});
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-6,`${x} vs ${y}`);

test('V44 · transfer starts on the stem and ends tangent to all 48 branch undersides',()=>{
 for(const tree of T.trees)for(const k of [0,1,2])for(const angle of [0,Math.PI]){
   const s=trunk(tree,k,angle),before=pose(s);
   T.action(s,'grasp',quiet);
   assert.ok(s.hook);
   const start=pose(s),root=base(tree);
   for(const v of ['origin','x','y','z'])near(distance(start[v],before[v]),0);
   near(start.angle,before.angle);
   const ring=branchSection(tree,k,s.inset);
   let b=start;
   for(let j=0;j<90&&s.hook;j++){
     T.navigate(s,1/30,idle,quiet);
     const next=pose(s);
     near(dot(next.y,next.z),0);near(dot(next.z,next.z),1);near(dot(next.x,next.x),1);
     assert.ok(distance(b.origin,next.origin)<.19&&dot(b.z,next.z)>.97);
     const rib=add(next.origin,next.y,.39*next.scale),h=rib[1]-root[1];
     assert.ok(distance(rib,trunkAt(tree,h,root))>trunkWidth(h)+.21);
     b=next
   }
   assert.equal(s.mode,'top');
   near(distance(b.origin,add(ring.center,ring.up,-ring.radius)),0);
   near(dot(b.y,ring.up),-1);near(dot(b.z,ring.axis),1);near(b.angle,0)
 }
});

test('V44 · the portrait camera keeps a level, continuous view as Sammy passes under a bough',()=>{
 const w=320,h=740;
 for(const id of [0,5,7,10,12,15])for(const angle of [0,Math.PI/2,Math.PI,1.5*Math.PI]){
   const s=trunk(T.trees[id],1,angle);
   let prev=camera(s,w/h);
   T.action(s,'grasp',quiet);
   for(let i=0;i<120&&s.hook;i++){
     T.navigate(s,1/60,idle,quiet);
     const f=camera(s,w/h,prev,1/60),p=project(f,f.hero,w,h);
     assert.ok(p.x>w*.27&&p.x<w*.73&&p.y>h*.38&&p.y<h*.68);
     assert.ok(dot(unit(sub(prev.focus,prev.eye)),unit(sub(f.focus,f.eye)))>.995);
     near(f.roll,0);
     prev=f
   }
 }
});

test('V44 · both rig detail levels grip with four paws and drape the brush clear at 7.1 m',()=>{
 const m=new ActorMesh(),joints=new Float32Array(27),tree=T.trees[7],root=base(tree);
 const s=trunk(tree,1,0,7.1);
 T.action(s,'grasp',quiet);
 for(let i=0;i<110;i++){
   T.navigate(s,1/60,idle,quiet);
   if(i%11===10)for(const detail of [false,true]){
     const b=pose(s);
     sammy(m.clear(),s,b,detail,joints);
     assert.ok(joints.every(Number.isFinite));
     for(const j of [9,12]){
       const point=joints.subarray(j,j+3),h=point[1]-root[1];
       assert.ok(distance(point,trunkAt(tree,h,root))>trunkWidth(h))
     }
   }
 }
 const ring=branchSection(tree,1,s.inset);
 for(const i of [15,18,21,24]){
   const paw=joints.subarray(i,i+3);
   const station=s.inset-dot(sub(paw,ring.center),ring.axis)*Math.hypot(ring.axis[0],ring.axis[2])*tree.span/tree.chord;
   const wood=branchSection(tree,1,station);
   assert.ok(dot(sub(paw,wood.center),wood.up)<0);
   const clearance=distance(paw,wood.center)-wood.radius;
   assert.ok(clearance>.015&&clearance<.066)
 }
});
