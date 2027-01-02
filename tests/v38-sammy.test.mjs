import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {ActorMesh,add,sub,distance,dot,MAT,U,X} from '../dist/mesh.js';
import {branchSection} from '../dist/forest.js';
import {pose} from '../dist/follow.js';
import {gripOnLimb,sammy} from '../dist/animal.js';

const mesh=new ActorMesh(24000);
const flat={origin:[0,0,0],x:X,y:U,z:[0,0,-1],air:0,tree:0,scale:1,angle:0,pivot:0,load:0,arcTime:-1};
const base=()=>Object.assign(T.create(),{openingPose:0,z:13});
const close=(a,b,tol=1e-5)=>assert.ok(Math.abs(a-b)<tol,a+' vs '+b);
function joints(state,body=flat,detail=false,m=mesh){
 const points=new Float32Array(27);
 sammy(m.clear(),state,body,detail,points);
 assert.ok(points.every(Number.isFinite));
 return points
}

test('V38 · curved boughs retain the pad station and follow the local surface normal',()=>{
 for(const tree of T.trees)for(const band of [0,1,2])for(const fraction of [.38,.64]){
   const inset=fraction*T.limbLength(tree,band);
   const section=branchSection(tree,band,inset);
   const {axis,center,right,up}=section;
   const metre=Math.hypot(axis[0],axis[2])*tree.span/tree.chord;
   for(const advance of [-.21,.2])for(const side of [-1,1]){
     const foot=add(add(add(center,up,section.radius+.04),right,.117*side),axis,advance);
     const {point,normal}=gripOnLimb({tree,band,inset},section,foot,.032);
     const ring=branchSection(tree,band,inset-advance*metre);
     close(dot(sub(point,center),axis),advance);
     close(distance(point,ring.center),ring.radius+.032);
     close(dot(normal,ring.axis),0);
     assert.ok(dot(normal,ring.up)>.62&&side*dot(normal,right)>0)
   }
 }
});

test('V38 · the fingers spread on the bark with four claws in front and five behind',()=>{
 class Pads extends ActorMesh{
   toes=[];
   ell(point,radii,color,kind,...rest){
     if(color===0x9e461e&&kind===MAT.fur)this.toes.push(point);
     super.ell(point,radii,color,kind,...rest)
   }
 }
 for(const detail of [false,true]){
   const m=new Pads(24000);
   const s=Object.assign(base(),{mode:'climb',drive:1,rise:1,gait:.15});
   const j=joints(s,{...flat,tree:1},detail,m);
   assert.equal(m.toes.length,18);
   for(const i of [15,18,21,24]){
     const nearby=m.toes.filter(p=>distance(p,j.subarray(i,i+3))<.115);
     assert.equal(nearby.length,i===15||i===21?5:4);
     assert.ok(distance(nearby[0],nearby.at(-1))>.065)
   }
 }
});

test('V38 · each elbow folds on recovery instead of shortening the foreleg',()=>{
 const s=Object.assign(base(),{drive:1,creep:1});
 for(let i=0;i<24;i++){
   s.gait=i/24;
   const j=joints(s);
   // Read the two actual sleeve transforms, whose local z spans 0…1.
   const arms=mesh.parts.slice(0,mesh.used).map((_,k)=>{
     const b=mesh.bones.subarray(16*k),start=b.slice(12,15);
     return {start,end:add(start,b.subarray(8,11),b[15])}
   });
   for(const paw of [18,24]){
     const wrist=arms.findIndex(a=>distance(a.end,j.subarray(paw,paw+3))<1e-5);
     assert.ok(wrist>0);
     const arm=arms[wrist-1],sleeve=arms[wrist];
     close(distance(arm.end,sleeve.start),0);
     const length=distance(arm.start,arm.end)+distance(sleeve.start,sleeve.end);
     assert.ok(length>.276&&length<.31)
   }
 }
});

test('V38 · the hind heels lift at push-off, the lead wrist plants before its partner',()=>{
 const s=Object.assign(base(),{mode:'swing',band:2,toBand:2,launch:.3,elapsed:.15});
 const crouch=joints(s,{...flat,arcTime:0});
 s.elapsed=s.launch;
 const push=joints(s,{...flat,arcTime:0});
 for(const i of [16,22])assert.ok(push[i]-crouch[i]>.032);
 const land=age=>joints({...s,mode:'top',impact:T.SETTLE-age,catchForce:.78});
 const first=land(0),second=land(.055),both=land(.13);
 assert.ok(first[19]>first[25]+.05&&second[19]<first[19]);
 assert.deepEqual(first.slice(24),second.slice(24));
 close(both[19],both[25]);
 assert.ok(both[4]<first[4]-.095)
});

test('V38 · all nine shadow joints remain continuous at the start and end of a branch jump',()=>{
 const t=T.trees[0],tree=T.partner(t);
 for(const band of [0,1,2])for(const gentle of [true,false]){
   const s=T.create({v:1,length:T.LENGTH,realm:'wild',mode:'top',tree:t.id,x:t.x,z:t.z,
     side:t.side,alt:12,band:2,inset:0,found:[]});
   Object.assign(s,{openingPose:0,poise:0,time:.41,gentle});
   const sample=s=>joints(s,pose(s));
   const rest=sample(s);
   assert.ok(T.jumpTo(s,band,()=>{}));
   assert.deepEqual(sample(s),rest);
   s.elapsed=s.duration+s.launch-.0000001;
   const before=sample(s),contact=sample({...s,tree,alt:T.branchHeight(tree,band),mode:'top',
     arrivalDrop:2-band,band,catchForce:s.landingForce,impact:T.SETTLE,launch:0,elapsed:0});
   for(let i=0;i<27;i++)close(before[i],contact[i])
 }
});

test('V38 · the iris holds a steady course during a run until a target appears',()=>{
 const s=Object.assign(base(),{drive:1,rapid:1});
 function gaze(time){
   s.time=time;
   joints(s);
   for(let i=0;i<mesh.n*12;i+=12)if(mesh.v[i+11]===MAT.eye)return mesh.v[i+9];
   assert.fail('missing eye surface')
 }
 close(gaze(.12),gaze(1.19));
 const idle=gaze(.61);
 s.notice={head:0,eyes:1,bearing:1};
 assert.ok(gaze(.61)>idle+5)
});
