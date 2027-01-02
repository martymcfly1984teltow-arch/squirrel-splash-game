import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {encode,decode} from '../dist/backup.js';
import {pose,camera} from '../dist/follow.js';
import {flightCycle,supportCycle} from '../dist/animal.js';
import {distance} from '../dist/mesh.js';

const near=(x,y,e=1e-6)=>assert.ok(Math.abs(x-y)<e,x+' ≠ '+y);
const checkpoint=(z,extra={})=>({...T.snapshot(T.create()),z,...extra});
const quiet=()=>{};

test('Both traversable hollows double in metres and in running time, from either end',()=>{
 for(const d of T.dens)for(const dir of [-1,1])for(const paceId of [0,1,2]){
   const before=[4.18,5.85][d.id];
   near(d.end-d.z,before*2);
   const s=T.create(checkpoint(dir>0?d.z:d.end,{paceId,mode:'den',den:d.id,denDir:dir,yaw:dir>0?0:Math.PI}));
   const dt=1/120,seconds=2*before/(.92*T.speeds[paceId]);
   let n=0,hits=0;
   while(s.mode==='den'&&n*dt<seconds+.1){
     T.step(s,dt,{z:dir,x:0},k=>{if(k==='secret')hits++});n++;
   }
   near(n*dt,seconds,dt+.00001);
   assert.equal(hits,1);assert.equal(s.mode,'walk');assert.equal(s.crossed,1<<d.id)
 }
});

test('The water path reaches the main trail beneath a continuous 16 m bridge',()=>{
 near(T.LENGTH,187.5);near(T.BANK-T.WATER,16);near(T.HALF_DECK*2,16);
 assert.ok(T.MERGE<T.UNDER&&T.UNDER-T.MERGE<1);
 near(T.spanX(T.MERGE),0);near(T.spanSlope(T.MERGE),0,.003);
 for(let z=T.OVER-T.HALF_DECK;z<=T.OVER+T.HALF_DECK;z+=.125){
   near(T.elevation(z),4);
   assert.equal(T.footing(T.create(checkpoint(z+.0001*(T.OVER-z)))),'wood')
 }
 for(const dir of [-1,1]){
   const s=T.create(checkpoint(dir>0?T.WATER-.5:T.MERGE+.9,{yaw:dir>0?0:Math.PI}));
   T.select(s,true,quiet);
   let prev=pose(s).origin,merged=null,steps=0;
   for(let i=0;i<2200;i++){
     T.step(s,1/120,{z:dir,x:0},k=>{if(k==='merge')merged=s.z;if(k==='stone')steps++});
     const body=pose(s);
     assert.ok(distance(prev,body.origin)<.097,'jump in position at '+s.z);
     if(s.flight){
       if(s.flight.t>.21&&s.flight.t<.4)assert.ok(body.angle>0);
       if(s.flight.t>.61&&s.flight.t<.8)assert.ok(body.angle<0)
     }
     if(i%36===0)assert.ok(camera(s,.46).vp.every(Number.isFinite));
     prev=body.origin;
     if(dir>0?s.z>T.UNDER+.35:s.z<T.WATER-.35)break
   }
   assert.equal(steps,5);assert.equal(s.mode,'walk');assert.equal(s.bridge,false);
   if(dir>0){assert.ok(merged>=T.MERGE&&merged<T.UNDER);assert.ok(s.passed)}
   else assert.ok(s.z<T.WATER)
 }
});

test('V08 backups and local saves follow the same landmarks and migrate only once',()=>{
 const legacy=(z,data)=>checkpoint(z,{length:157.5,found:[0,2,7],hammer:true,...data});
 const examples=[
   [legacy(5.94,{mode:'den',den:0}),8.03],
   [legacy(79.14,{mode:'den',den:1}),T.treasure.z],
   [legacy(39,{mode:'fork'}),T.FORK],[legacy(32),T.UNDER],[legacy(110.75),T.OVER],
   [legacy(114.75,{mode:'top',tree:5,alt:8,band:1,x:2.04}),T.trees[5].z],
   [legacy(157.5),T.LENGTH]
 ];
 for(const [z,i] of [[16,0],[17.35,1],[21.3,2],[23.18,3],[24.98,4],[27,6]]){
   examples.push([legacy(z,{mode:'water',bridge:true}),T.WATER+T.stops[i]])
 }
 for(const [old,z] of examples){
   const local=T.load({getItem:()=>JSON.stringify(old)});
   const file=decode(encode(old,old.album,true,false)).checkpoint;
   assert.deepEqual(local,file);near(file.z,z);assert.equal(file.length,T.LENGTH);
   assert.equal(file.mode,old.mode);assert.deepEqual(file.found,old.found);assert.ok(file.hammer);
   assert.deepEqual(T.snapshot(T.create(file)),file)
 }
});

test('The new stone and all older holds allow a restart in both directions',()=>{
 for(const d of T.stops)for(const dir of [-1,1]){
   const z=T.WATER+d;
   let s=T.create(checkpoint(z,{mode:'water',bridge:true,waterDir:dir}));
   for(let j=0;j<20;j++)T.step(s,1/120,{x:0,z:dir},quiet);
   const flying=!!s.flight;
   s=T.create(T.snapshot(s));if(flying)near(s.z,z);
   for(let j=0;j<1320&&s.mode==='water';j++)T.step(s,1/120,{x:0,z:dir},quiet);
   assert.equal(s.mode,'walk');assert.ok(dir>0?s.z>T.BANK:s.z<T.WATER)
 }
});

test('Front and rear loading alternate. Climbing has two surges and is independent of frame rate',()=>{
 const front=supportCycle(0,0,0),rear=supportCycle(.43,0,0);
 assert.ok(front.front>.7&&front.hind===0&&rear.hind>.65&&rear.front===0);
 assert.ok(flightCycle(.87,1,1).catchPad>.98&&flightCycle(.8,-1,1).hock>.98);
 for(const dir of [-1,1]){
   const sim=hz=>{
     const s=T.create(checkpoint(T.trees[0].z,{x:T.trees[0].x,mode:'climb',tree:0,alt:6,azimuth:-.65,grip:dir<0?Math.PI:0}));
     const speeds=[];
     for(let i=0;i<hz;i++){
       T.step(s,1/hz,{z:dir,x:0},quiet);speeds.push(s.speed);
     }
     assert.ok(Math.max(...speeds)>Math.min(...speeds)*1.28);
     near(s.alt,6+dir*2.65,.045);return s.alt
   };
   near(sim(30),sim(120),.00001);
 }
});
