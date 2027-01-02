import test from 'node:test';
import assert from 'node:assert/strict';
import {ActorMesh,distance,MAT,X,U} from '../dist/mesh.js';
import {sammy} from '../dist/animal.js';
import * as T from '../dist/trail.js';

const mesh=new ActorMesh(24000);
const flat={origin:[0,0,0],x:X,y:U,z:[0,0,-1],air:0,tree:0,scale:1,angle:0,pivot:0,load:0,arcTime:-1};
function pose(options={},detail=false,rig={}){
 const state=Object.assign(T.create(),{openingPose:0},options);
 const joints=new Float32Array(27);
 sammy(mesh.clear(),state,{...flat,...rig},detail,joints);
 assert.ok(joints.every(Number.isFinite));
 return joints
}

test('V37 · lids track the target on its own side while the skull stays still',()=>{
 for(const detail of [false,true]){
   const lids=props=>{
     const head=pose(props,detail).slice(6,9),ys=[[],[]];
     for(let i=0;i<mesh.n*12;i+=12){
       if(mesh.v[i+11]===MAT.eye)ys[+(mesh.v[i]>0)].push(mesh.v[i+1])
     }
     return {head,span:ys.map(y=>Math.max(...y)-Math.min(...y))}
   };
   const idle=lids({});
   for(const bearing of [-1,1]){
     const notice={eyes:1,head:0,bearing};
     const {head,span}=lids({notice});
     assert.deepEqual(head,idle.head);
     assert.ok((span[1]-span[0])*bearing>.004);
     assert.deepEqual(lids({notice,gentle:true}),idle)
   }
 }
});

test('V37 · seated weight transfer leaves both heels planted and respects reduced motion',()=>{
 const sit=(time,gentle=false)=>pose({poise:1,time,gentle});
 const a=sit(1),b=sit(3);
 assert.ok(a[3]-b[3]>.03);
 for(const i of [15,21])assert.deepEqual(a.slice(i,i+3),b.slice(i,i+3));
 assert.equal(sit(1,true)[3],sit(3,true)[3])
});

test('V37 · rear paws clear the haunches in recovery and the shoulders alternate on bark',()=>{
 for(const detail of [false,true]){
   const walk=gait=>pose({drive:1,gait,creep:1},detail);
   const step=walk(.16),next=walk(.74);
   assert.ok(step[0]<-.02&&next[0]>.015);
   assert.ok(step[16]<.04&&next[16]>.11);
   const sprint=gait=>pose({drive:1,gait,rapid:1},detail);
   const raised=sprint(.9),landed=sprint(.29);
   assert.ok(raised[15]<landed[15]-.05);
   assert.ok(raised[16]>landed[16]+.11);
   const grip=gait=>pose({mode:'climb',drive:1,rise:1,gait},detail,{tree:1});
   const left=grip(0),right=grip(.29);
   assert.ok(left[3]>.03&&right[3]<-.03);
   assert.ok(left[0]<-.03&&right[0]>.03)
 }
});

test('V37 · the tapered brush and moving paws retain the same joints across quality levels',()=>{
 const running={drive:1,rapid:1,gait:.74};
 for(const detail of [false,true]){
   const a=pose(running,detail);
   const coat=mesh.parts.slice(0,mesh.used);
   const total=coat.reduce((sum,p)=>sum+p.n,mesh.n);
   assert.ok(total<=(detail?46500:23300));
   const span=v=>{
     const row=[];
     for(let i=0;i<12*mesh.n;i+=12)if(mesh.v[i+11]===MAT.plume&&Math.abs(mesh.v[i+10]-v)<1e-5)
       row.push(mesh.v.slice(i,i+3));
     assert.ok(row.length>12);
     return Math.max(...row.map(q=>distance(q,row[0])))
   };
   assert.ok(span(20/22)<.56*span(.5));
   const b=pose(running,detail,{air:1,arcTime:.49});
   assert.ok(coat.every((p,i)=>mesh.parts[i]===p));
   assert.ok(mesh.vertices().every(Number.isFinite));
   assert.deepEqual(a,pose(running,!detail));
   assert.deepEqual(b,pose(running,!detail,{air:1,arcTime:.49}))
 }
});
