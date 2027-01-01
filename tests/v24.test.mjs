import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {camera,project} from '../dist/follow.js';
import {lensView} from '../dist/expedition.js';
import {across,track} from '../dist/forest.js';
import {dot,sub,distance} from '../dist/mesh.js';
import {brookRows,brookStation,droplet,waterHit,stirWater,packWaves,MAX_WAVES} from '../dist/water.js';

const noop=()=>{};
const at=(z,dir=1,extra={})=>Object.assign(T.create(),{z,dz:dir,pathDir:dir,openingPose:0,
 reverse:dir<0?1:0,yaw:dir<0?Math.PI:0,...extra});
const pond=(d,dir,zoom=0)=>at(T.WATER+d,dir,{mode:'water',bridge:true,waterDir:dir,camera:zoom});

test('V24 · long bounds show the extension, damp the horizon and keep the actual landing visible',()=>{
 for(const dir of [-1,1])for(const x of [-.45,0,.45]){
   const s=at(138,dir,{dx:x,charge:.7,takeoff:5.25,lead:.88,speed:5.25});
   const b=T.plan(s),goal=track(b.toZ,b.toX);
   assert.ok(b.range>3);
   for(const aspect of [.39,.46,.61]){
     for(const t of [0,.16,.3,.5,.75,.9,1]){
       const j=Object.assign({},s,T.jumpPoint(b,t),{bound:{...b,t}});
       const f=camera(j,aspect),p=project(f,goal,1,1),h=project(f,f.hero,1,1);
       assert.ok(p.x>.16&&p.x<.84&&p.y>.13&&p.y<.89);
       assert.ok(h.x>.12&&h.x<.88&&h.y>.13&&h.y<.83);
       if(t===.5&&x===0){
         const flat=camera({...j,h:0,bound:null},aspect);
         assert.ok(Math.abs(f.eye[1]-flat.eye[1])<.52*j.h);
         const offset=dot(sub(f.eye,flat.eye),across(j.z))*dir;
         assert.ok(offset>.66);
         const calm=camera({...j,gentle:true},aspect);
         const still=camera({...j,gentle:true,h:0,bound:null},aspect);
         assert.ok(Math.abs(dot(sub(calm.eye,still.eye),across(j.z)))<.02)
       }
     }
   }
 }
});

test('V24 · every stone stays in frame on both crossings at all lens distances and different frame rates',()=>{
 for(const [aspect,stride] of [[.39,5],[.462,2],[.62,4]])for(const zoom of [-.16,0,.177])for(const dir of [1,-1]){
   const s=pond(dir===1?0:T.CHANNEL,dir,zoom);
   let f=camera(s,aspect),landed=0;
   for(let j=0;j<1300&&s.mode==='water';j+=stride){
     for(let k=0;k<stride;k++)T.step(s,1/120,{z:dir,x:0},e=>{if(e==='stone')landed++});
     const last=f;
     f=camera(s,aspect,f,stride/120);
     const q=project(f,f.hero,1,1);
     assert.ok(q.x>.19&&q.x<.81&&q.y>.24&&q.y<.84);
     assert.ok(Math.abs(f.eye[1]-last.eye[1])<2.8*stride/120);
     if(!s.flight)continue;
     const z=s.flight.to,p=project(f,track(z,T.spanX(z),0,T.bridgeY(z-T.WATER)),1,1);
     assert.ok(p.x>.15&&p.x<.85&&p.y>.19&&p.y<.88)
   }
   assert.equal(landed,5);
   assert.equal(s.mode,'walk')
 }
});

test('V24 · quick reversals on the pond stay centred even if the next hop is already live',()=>{
 for(const d of [0,T.LOG_START,3.8,7.5,T.LOG_END,...T.stops.slice(3)])for(const dir of [-1,1])
 for(const zoom of [0,-.16,.177])for(const aspect of [.39,.432,.46,.60])for(const stride of [2,4,5]){
   const s=T.create({v:1,realm:'wild',x:0,z:T.WATER+d,mode:'water',bridge:true,
     found:[],waterDir:dir,yaw:dir<0?Math.PI:0});
   s.camera=zoom;
   let f=camera(s,aspect);
   T.action(s,dir===-1?'jump':'back',noop);
   for(let j=0;j<125;j+=stride){
     for(let k=0;k<stride;k++)T.step(s,1/120,{x:-dir,z:0},noop);
     f=camera(s,aspect,f,stride/120);
     const q=project(f,f.hero,1,1);
     assert.ok(q&&q.x>.24&&q.x<.76&&q.y>.16&&q.y<.85)
   }
 }
});

test('V24 · the creek transports water downhill, accelerates over the steps and loses foam in still pools',()=>{
 const rows=brookRows();
 let drops=0,foamPeaks=0;
 for(let i=1;i<rows.length;i++){
   const a=rows[i-1],b=rows[i];
   assert.ok(b.travel>a.travel&&b.center[1]<=a.center[1]&&b.normal.every(Number.isFinite));
   assert.ok(Math.abs(brookStation((a.travel+b.travel)/2)-(a.z+b.z)/2)<1e-8);
   if(a.center[1]-b.center[1]>.145)assert.ok(b.speed>2);
   if(a.speed<=2&&b.speed>2)drops++;
   if(b.foam>.48&&a.foam<b.foam&&rows[i+1]?.foam<b.foam)foamPeaks++
 }
 assert.equal(drops,7);assert.equal(foamPeaks,7);
 assert.ok(rows.at(-1).foam<.04);
 assert.equal(brookStation(rows.at(-1).travel),T.SOURCE)
});

test('V24 · impact follows fall speed, lateral entrance and ballistic drop height',()=>{
 const s=pond(T.LOG_END,1);
 T.step(s,1/120,{z:1,x:0},noop);
 const f=s.flight;
 const hard=T.waterContact(f),soft=T.waterContact({...f,lift:.3});
 assert.ok(hard.strength>soft.strength&&hard.down>soft.down);
 const side=T.waterContact({side:true,edge:1,from:T.WATER+4,to:T.WATER+5,duration:.64});
 assert.ok(Object.values(side).every(v=>typeof v==='boolean'||Number.isFinite(v)));
 const height=t=>droplet(hard,2,t).y;
 assert.ok(Math.abs((height(.1)-2*height(.13)+height(.16))/.03**2+9.81)<1e-6);
 assert.equal(droplet(hard,2,.75),null);
 while(s.flight)T.step(s,1/120,{z:1,x:0},noop);
 assert.equal(s.splashes[0].strength,hard.strength);
 assert.ok(s.wetPaws>.9&&s.plant>0);
 const packed=new Float32Array(8*MAX_WAVES);
 assert.equal(packWaves(s,packed),1);
 const p=track(f.to,T.spanX(f.to));
 assert.ok(distance([packed[0],p[1],packed[1]],p)<.001);
 assert.ok(packed[4]*hard.dx+packed[5]*hard.dz>0);
 assert.ok(Math.abs(packed[3]-hard.strength)<.001)
});

test('V24 · taps use the presented lens, miss dry surfaces and never wet paws or enter a save',()=>{
 const aspect=.46,buffer=new Float32Array(8*MAX_WAVES);
 for(const dir of [-1,1]){
   const s=pond(9,dir),before=T.snapshot(s);
   s.lensZoom=.081;s.orbit.pan=.07;
   const f=lensView(camera(s,aspect),s,aspect);
   const z=s.z+dir*1.6,p=track(z,3.8,0,-.17),q=project(f,p,1,1);
   const tap=waterHit(s,f,q.x,q.y,aspect);
   assert.equal(tap.kind,'ripple');
   assert.ok(Math.hypot(p[0]-tap.point.x,p[2]-tap.point.y)<.001);
   assert.equal(waterHit(s,f,.5,0,aspect),undefined);
   const stone=T.WATER+T.stops[3],blocked=project(f,track(stone,T.spanX(stone),0,-.17),1,1);
   assert.equal(waterHit(s,f,blocked.x,blocked.y,aspect),undefined);
   for(let i=0;i<15;i++)assert.ok(stirWater(s,tap));
   assert.equal(s.rings.length,4);assert.equal(s.splashes.length,0);
   assert.deepEqual(T.snapshot(s),before);
   assert.equal(packWaves(s,buffer),4);assert.ok(buffer[3]>0);
   assert.equal(s.wetPaws,0);
   for(let i=0;i<174;i++)T.step(s,1/120,{x:0,z:0},noop);
   assert.equal(s.rings.length,0);assert.equal(packWaves(s,buffer),0);assert.equal(buffer[3],0)
 }
 const s=at(66,1,{side:-1}),f=camera(s,aspect);
 const row=brookRows().find(a=>a.z>69.1),q=project(f,row.center,1,1);
 const tap=waterHit(s,f,q.x,q.y,aspect);
 assert.ok(tap.brook&&tap.drift>.25&&stirWater(s,tap));
 assert.equal(packWaves(s,buffer),1);assert.equal(buffer[7],1)
});
