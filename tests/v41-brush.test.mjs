import test from 'node:test';
import assert from 'node:assert/strict';
import {ActorMesh,distance,MAT,X,U} from '../dist/mesh.js';
import {create} from '../dist/trail.js';
import {sammy} from '../dist/animal.js';

const mesh=new ActorMesh(24000);
const flat={origin:[0,0,0],x:X,y:U,z:[0,0,-1],scale:1,tree:0,air:0,angle:0,pivot:0,load:0,arcTime:-1};
// Measure the rendered profile from its UVs. Skip the repeated seam
// vertex so that the estimate is independent of the number of facets.
function brush(detail,state,pose={}){
 const run=Object.assign(create(),{openingPose:0,time:1.75},state);
 sammy(mesh.clear(),run,{...flat,...pose},detail);
 const rings=Array.from({length:23},()=>[]);
 for(let i=0;i<mesh.n*12;i+=12)if(mesh.v[i+11]===MAT.plume)
   rings[Math.round(22*mesh.v[i+10])].push(mesh.v.subarray(i,i+3));
 const line=rings.map(points=>{
   points.pop();
   return [0,1,2].map(k=>points.reduce((sum,p)=>sum+p[k],0)/points.length)
 });
 const width=rings[11].reduce((sum,p)=>sum+2*distance(p,line[11]),0)/rings[11].length;
 const length=line.slice(1).reduce((sum,v,j)=>sum+distance(v,line[j]),0);
 return {width,length,tip:line.at(-1),crest:line[11]}
}

test('V41 · the running plume clears the hind feet without stretching at every bound',()=>{
 for(const detail of [true,false]){
   const still=brush(detail,{poise:1});
   const cycle=Array.from({length:17},(_,i)=>brush(detail,{drive:1,rapid:1,gait:i/16}));
   for(const {tip,width} of cycle){
     assert.ok(tip[0]<-.34);
     assert.ok(width<.89*still.width&&width>.79*still.width)
   }
   const lengths=cycle.map(p=>p.length);
   assert.ok(Math.max(...lengths)-Math.min(...lengths)<.15);
   assert.ok(distance(cycle[0].tip,cycle.at(-1).tip)<1e-5)
 }
});

test('V41 · the brush streams from the hips in flight, then counterbalances a climb',()=>{
 for(const detail of [true,false]){
   const fly=t=>brush(detail,{mode:'swing',drive:1},{air:1,arcTime:t});
   const apex=fly(.45),brake=fly(.82);
   assert.ok(apex.width<.86*brake.width);
   assert.ok(apex.crest[1]>apex.tip[1]+.19);
   assert.ok(brake.tip[1]>apex.tip[1]+.18);
   for(const rise of [1,-1]){
     const grip=gait=>brush(detail,{mode:'climb',drive:1,rise,gait},{tree:1});
     const a=grip(.02),b=grip(.48);
     assert.ok(a.tip[0]-b.tip[0]>.25);
     assert.ok(Math.abs(a.length-b.length)<.12);
     assert.ok(a.tip[1]>.08&&b.tip[1]>.08)
   }
 }
});
