import test from 'node:test';
import assert from 'node:assert/strict';
import {ActorMesh,distance,MAT,U,X} from '../dist/mesh.js';
import {sammy} from '../dist/animal.js';
import * as T from '../dist/trail.js';

const mesh=new ActorMesh(),quiet=()=>{};
const rider={origin:[0,0,0],x:X,y:U,z:[0,0,-1],scale:1,tree:0,air:0,angle:0,pivot:0,load:0,arcTime:-1};
const walker=paceId=>Object.assign(T.create(),{z:120,openingPose:0,paceId});
function step(s,hz,z){
 T.navigate(s,1/hz,{x:0,z},quiet);
 s.sky.wind=0
}

// Measure the rendered brush in the body frame so the camera orbit and
// the animal's own heading do not contribute to the angular lag.
function brush(s){
 sammy(mesh.clear(),s,rider,false);
 const spine=Array.from({length:23},()=>[0,0,0]);
 let count=0,floor=Infinity;
 for(let i=0;i<mesh.n*12;i+=12){
   if(mesh.v[i+11]!==MAT.plume||count++%15===14)continue;
   const ring=spine[Math.round(mesh.v[i+10]*22)];
   for(let j=0;j<3;j++)ring[j]+=mesh.v[i+j]/14;
   floor=Math.min(floor,mesh.v[i+1])
 }
 const [root]=spine;
 const yaw=p=>Math.atan2(p[0]-root[0],p[2]-root[2]);
 const length=spine.slice(1).reduce((total,p,j)=>total+distance(spine[j],p),0);
 return {floor,length,crest:spine[11],tip:spine.at(-1),yaw}
}

test('V52 · first sprint clears the ground and the last walking step releases the brush gradually',()=>{
 for(const hz of [30,60,120]){
   for(const pace of [0,2]){
     const s=walker(pace);
     for(let i=0;i<hz*2;i++)step(s,hz,0);
     let prev=brush(s);
     for(let i=0;i<hz;i++){
       step(s,hz,1);
       if(i>hz*.55)continue;
       const line=brush(s);
       assert.ok(line.floor>.09&&distance(line.tip,prev.tip)*hz<5.7);
       prev=line
     }
     prev=brush(s);
     const crest=[],tip=[];
     for(let i=0;i<hz*.67;i++){
       step(s,hz,0);
       const line=brush(s);
       assert.ok(distance(line.tip,prev.tip)*hz<5.8);
       crest.push(line.crest[1]);tip.push(line.tip[1]);
       prev=line
     }
     const peak=a=>a.indexOf(Math.max(...a))/hz;
     assert.ok(peak(tip)>.18&&peak(tip)<.32);
     if(pace===2)assert.ok(peak(tip)>peak(crest)+.022);
     assert.ok(Math.max(...tip)>tip.at(-1)+.14)
   }
 }
});

test('V52 · a U-turn swings around the hips and the tip catches up after the feet replant',()=>{
 for(const hz of [30,60,120]){
   const left=walker(2),right=walker(2);
   for(let i=0;i<hz;i++){step(left,hz,1);step(right,hz,1)}
   left.steer=-1;right.steer=1;
   let tick=0;
   for(const t of [.22,.42,.84]){
     while(tick<Math.round(hz*t)){
       step(left,hz,-1);step(right,hz,-1);tick++
     }
     const l=brush(left),r=brush(right);
     for(const line of [l,r])assert.ok(line.length>1.43&&line.length<1.73&&line.floor>.08);
     const tip=r.yaw(r.tip)-l.yaw(l.tip),crest=r.yaw(r.crest)-l.yaw(l.crest);
     if(t===.22)assert.ok(tip>.55&&tip>crest+.1);
     if(t===.42)assert.ok(tip<-.12&&tip>-.65);
     if(t===.84)assert.ok(Math.abs(tip)<.08)
   }
   assert.ok(!('groundGait' in T.snapshot(left)))
 }
});
