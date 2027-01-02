import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {ActorMesh,distance,MAT,U,X} from '../dist/mesh.js';
import {sammy} from '../dist/animal.js';

const mesh=new ActorMesh(24000),quiet=()=>{};
const flat={origin:[0,0,0],x:X,y:U,z:[0,0,-1],scale:1,tree:0,air:0,angle:0,pivot:0,load:0,arcTime:-1};
const walker=paceId=>Object.assign(T.create(),{z:120,openingPose:0,paceId});
function step(s,hz,x=0,z=1){
 T.step(s,1/hz,{x,z},quiet);
 s.sky.wind=0
}

// Sample the rendered rings in the moving body frame. Leave out the
// duplicate seam so a different number of facets does not bias the centre.
function profile(s,detail=false){
 sammy(mesh.clear(),s,flat,detail);
 const centres=Array.from({length:23},()=>[0,0,0]),count=detail?22:14;
 let n=0,floor=Infinity;
 for(let i=0;i<mesh.n*12;i+=12){
   if(mesh.v[i+11]!==MAT.plume||n++%(count+1)===count)continue;
   const ring=centres[Math.round(mesh.v[i+10]*22)];
   for(let k=0;k<3;k++)ring[k]+=mesh.v[i+k]/count;
   floor=Math.min(floor,mesh.v[i+1])
 }
 assert.equal(n,centres.length*(count+1));
 const length=centres.slice(1).reduce((sum,p,j)=>sum+distance(p,centres[j]),0);
 return {crest:centres[11],tip:centres.at(-1),length,floor}
}
const peak=values=>values.indexOf(Math.max(...values));
const mean=values=>values.reduce((a,b)=>a+b)/values.length;

test('V51 · high walking hook, springy running crest and long sprint profile share one stride clock',()=>{
 const cycles=T.speeds.map((speed,k)=>{
   const s=Object.assign(walker(k),{time:1.75,drive:1,coast:speed,creep:+(k===0),rapid:+(k===2)});
   const out=Array.from({length:48},(_,j)=>{
     s.gait=j/48;
     return profile(s)
   });
   const lengths=out.map(p=>p.length);
   assert.ok(Math.max(...lengths)-Math.min(...lengths)<.09);
   assert.ok(out.every(p=>p.floor>.09));
   s.gait=1;
   assert.ok(distance(profile(s,true).tip,out[0].tip)<.004);
   return out
 });
 const [walk,run,sprint]=cycles.map(c=>mean(c.map(p=>p.crest[1])));
 assert.ok(walk>run+.08&&run>sprint+.09);
 assert.ok(mean(cycles[2].map(p=>p.tip[2]))>mean(cycles[1].map(p=>p.tip[2]))+.04);
 const crest=peak(cycles[1].map(p=>p.crest[1]))/48;
 const tip=peak(cycles[1].map(p=>p.tip[1]))/48;
 assert.ok(crest>.72&&tip>crest+.035&&tip<1);
});

test('V51 · the tip balances outside the turn after the torso banks and settles after braking',()=>{
 for(const hz of [30,60,120]){
   const l=walker(1),r=walker(1);
   for(let i=0;i<hz;i++){step(l,hz);step(r,hz)}
   // Mirrored steering removes the permanent bias towards the left hip.
   const bank=[],sweep=[];
   for(let i=0;i<hz*.48;i++){
     const x=i<hz*.3?.54:0;
     step(l,hz,-x);step(r,hz,x);
     bank.push(r.bank-l.bank);
     sweep.push(profile(l).tip[0]-profile(r).tip[0])
   }
   const lag=(peak(sweep)-peak(bank))/hz;
   assert.ok(Math.max(...sweep)>.26&&lag>.04&&lag<.16);
   const s=walker(2);
   for(let i=0;i<hz;i++)step(s,hz);
   const crest=[],tip=[];
   for(let i=0;i<hz*.5;i++){
     step(s,hz,0,0);
     const line=profile(s);
     crest.push(line.crest[1]);tip.push(line.tip[1])
   }
   assert.ok(peak(tip)>peak(crest)&&tip.at(-1)<Math.max(...tip)-.07)
 }
});
