import test from 'node:test';
import assert from 'node:assert/strict';
import {ActorMesh} from '../dist/mesh.js';
import {pose} from '../dist/follow.js';
import {sammy,footfall} from '../dist/animal.js';
import * as T from '../dist/trail.js';

const quiet=()=>{};
const mesh=new ActorMesh(24000),joints=new Float64Array(27);
function frame(s){
 const body=pose(s);
 sammy(mesh.clear(),s,body,false,joints);
 return body.origin[1]
}
const range=xs=>Math.max(...xs)-Math.min(...xs);

test('V51 · the walking steps alternate, the relaxed bound rises from the hips and the head stays level',()=>{
 const s=Object.assign(T.create(),{z:130,openingPose:0,drive:1,walk:10,time:3});
 const cycles=T.speeds.map((speed,k)=>{
   Object.assign(s,{speed,creep:+(k===0),rapid:+(k===2)});
   const hip=[],chest=[],head=[];
   for(let i=0;i<48;i++){
     s.gait=i/48;
     const y=frame(s);
     hip.push(joints[1]-y);chest.push(joints[4]-y);head.push(joints[7]-y)
   }
   return {hip,chest,head}
 });
 const [walk,jog,sprint]=cycles;
 for(const i of [0,24]){
   assert.ok(walk.hip[i]>walk.hip[i+12]+.018);
   assert.ok(walk.chest[i]>walk.chest[i+12]+.018)
   // The chest crests a little before the hips, twice per stride.
   assert.ok(walk.chest[i+2]<walk.chest[i]&&walk.hip[i+2]>walk.hip[i])
 }
 assert.ok(range(walk.hip)<.04);
 assert.ok(range(jog.hip)>.105&&range(jog.hip)<.16);
 assert.ok(range(jog.head)<.4*range(jog.chest));
 assert.ok(range(sprint.hip)>range(jog.hip)+.045);
 // Forelegs absorb the landing first, then the hind pair takes the load.
 assert.ok(jog.chest.indexOf(Math.min(...jog.chest))<4);
 const low=jog.hip.indexOf(Math.min(...jog.hip)),peak=jog.hip.indexOf(Math.max(...jog.hip));
 assert.ok(low>=17&&low<=22&&peak>=32&&peak<=38);
 for(let i=low;i<peak;i++)assert.ok(jog.hip[i+1]>=jog.hip[i]-.001)
});

test('V51 · on both sloping lanes each loaded pad holds its print while the heel lifts',()=>{
 for(const side of [-1,1])for(const paceId of [0,1,2]){
   const s=Object.assign(T.create(),{z:64,x:0,side,openingPose:0,paceId});
   const pads=[null,null,null,null],samples=[0,0,0,0];
   let rise=0;
   for(let tick=0;tick<206;tick++){
     T.navigate(s,1/120,{z:1,x:0},quiet);
     if(tick<56||tick%2)continue;
     frame(s);
     for(let i=0;i<4;i++){
       const q=footfall(s.gait,i%2,i<2?-1:1,s.creep,s.rapid,s.groundGait.delay);
       if(!q.plant){pads[i]=null;continue}
       const p=joints.slice(15+3*i,18+3*i),a=pads[i];
       if(!a){pads[i]=p;continue}
       samples[i]++;
       const d=Math.hypot(p[0]-a[0],p[2]-a[2]);
       assert.ok(d<.006,`lane ${side}, pace ${paceId}, foot ${i} moved ${d} m`);
       if(q.heel<.1)assert.ok(Math.abs(p[1]-a[1])<.009);
       else if(i%2===0)rise=Math.max(rise,p[1]-a[1])
     }
   }
   assert.ok(samples.every(n=>n>3));
   assert.ok(rise>.01&&rise<.035);
   assert.ok(!('groundGait' in T.snapshot(s)))
 }
});

test('V51 · the two loops lean in opposite directions and keep the V50 pace and acceleration',()=>{
 for(const start of [64,162]){
   const sign=start===64?1:-1;
   let lean=0;
   for(const [paceId,metres] of [1.167551894,2.617576020,4.841178592].entries()){
     const s=Object.assign(T.create(),{z:start,openingPose:0,paceId});
     for(let k=0;k<120;k++)T.navigate(s,1/120,{z:1,x:0},quiet);
     assert.ok(Math.abs(s.z-start-metres)<.00001);
     assert.ok(Math.abs(s.speed-[1.24,2.78,5.25][paceId])<.001);
     assert.ok(s.strideTurn*sign>.008);
     assert.ok(s.bank*sign>lean+.006);
     lean=s.bank*sign
   }
 }
});
