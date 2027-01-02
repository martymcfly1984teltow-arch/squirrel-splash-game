import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {camera,pose,project} from '../dist/follow.js';
import {distance,MAT} from '../dist/mesh.js';
import {forest,track} from '../dist/forest.js';

const {foot,lip}=T.OAK_RAMP,quiet=()=>{};
const at=(z,x,dir=1,paceId=1,mode='walk')=>T.create({v:1,realm:'wild',portals:1,mode,den:0,
  z,x,paceId,axe:true,found:[],yaw:dir===1?0:Math.PI});

test('V43 · walk the oak limb both ways at all paces without tools or a forced leap',()=>{
 for(const dir of [1,-1])for(const pace of [0,1,2]){
   let s=dir===1?at(foot-.5,-2.13,dir,pace):at(lip+.56,-T.DECK,dir,pace,'roof');
   let f,a=pose(s).origin,steps=0;
   const events=[];
   for(let i=0;i<500;i++){
     s=T.navigate(s,1/120,{z:1,x:0},k=>events.push(k));
     f=camera(s,390/844,f,1/120);
     const p=project(f,f.hero,390,844);
     assert.ok(p.x>45&&p.x<345&&p.y>240&&p.y<610);
     assert.ok(distance(a,f.body.origin)<.08);
     a=f.body.origin;
     if(T.onRamp(s)){
       assert.equal(T.footing(s),'wood');
       assert.ok(!T.reachableTool(s)&&!T.nearLog(s));
       if(++steps%17===0){
         const copy=T.create(T.snapshot(s));
         assert.ok(T.onRamp(copy));
         assert.equal(T.deck(s),T.deck(copy))
       }
     }
     if(dir===1?s.z>lip+.15:s.z<foot-.15)break
   }
   assert.ok(steps>50&&!events.includes('jump')&&!s.vault);
   assert.equal(s.mode,dir===1?'roof':'walk');
   assert.equal(s.found.length,0);assert.equal(s.crossed,0);
   assert.ok(!T.hasTimber(s,T.LOG.id))
 }
});

test('V43 · optional jumps from the small log have continuous takeoff and landing, including saves',()=>{
 for(const dir of [1,-1])for(const z of [1.32,2.38,3.52]){
   const s=at(z,T.rampX(z),dir,1,'roof'),start=pose(s).origin;
   T.action(s,'jump',quiet);
   assert.ok(s.vault);
   let p=start;
   for(let i=0;i<100&&s.vault;i++){
     assert.ok(distance(pose(T.create(T.snapshot(s))).origin,start)<1e-5);
     T.step(s,1/120,{x:0,z:0},quiet);
     const q=pose(s).origin;
     assert.ok(distance(p,q)<.11);p=q
   }
   assert.ok(!s.vault&&!s.h&&!s.chop&&!T.hasTimber(s,T.LOG.id));
   assert.equal(s.mode,s.z>=foot?'roof':'walk')
 }
});

test('V43 · the central passage and the old dig site remain open next to the limb',()=>{
 const dig=T.finds.find(o=>o.kind==='dig');
 const s=at(dig.z,dig.x);
 assert.equal(T.near(s),dig);
 for(let i=0;i<240&&s.mode==='walk';i++)T.step(s,1/120,{x:0,z:1},quiet);
 assert.equal(s.mode,'den');assert.equal(s.den,T.dens[0])
});

test('V43 · the actual bark mesh continues onto the roof, independent of tree clipping',()=>{
 const probes=Array.from({length:29},(_,i)=>{
   const z=foot+(lip-foot)*i/28;
   return track(z,T.rampX(z),0,T.rampHeight(z))
 });
 let roofs=0;
 forest(({m,isHollow})=>{
   if(!isHollow)return;
   let crown=0;
   for(let i=0;i<m.n*12;i+=12){
     if(m.v[i+11]!==MAT.pondLog)continue;
     if(m.v[i+4]>.75)crown++;
     const p=m.v.subarray(i,i+3);
     for(let j=probes.length-1;j>=0;j--)if(distance(p,probes[j])<.0001)probes.splice(j,1)
   }
   assert.ok(crown>240);roofs++
 });
 assert.equal(roofs,2);
 assert.equal(probes.length,0)
});
