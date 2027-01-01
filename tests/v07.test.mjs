import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {frames,sheets} from '../dist/turn.js';
import {Mesh,distance,MAT} from '../dist/mesh.js';
import {sammy,footfall} from '../dist/animal.js';
import {camera,project} from '../dist/follow.js';
import {moving} from '../dist/moving.js';
import * as T from '../dist/trail.js';

const start=(z=T.station(30),x=0)=>T.create({v:1,realm:'wild',mode:'walk',found:[],z,x});
const tick=(s,z=0,sprint=false)=>T.step(s,1/120,{z,x:0,sprint},()=>{});
const joint=(f,i)=>f.joints.slice(3*i,3*i+3);

test('Nine shadow joints follow the real feet, shoulders and brush through a jump',()=>{
 const s=start(),m=new Mesh(68000);
 for(let i=0;i<42;i++)tick(s,1);
 const visit=()=>{
   const f=camera(s,.46);moving(m.clear(),s,f,false);
   assert.equal(f.joints.length,27);assert.ok(f.joints.every(Number.isFinite));
   assert.ok(distance(joint(f,0),joint(f,4))>.68);
   return f
 };
 const a=visit();
 assert.ok([5,6,7,8].some(i=>Math.abs(joint(a,i)[1]-a.shadow[1])<.13));
 assert.ok(T.prepare(s));T.release(s,()=>{});
 for(let i=0;i<90&&s.h<.38;i++)tick(s,1);
 assert.ok(s.h>.3);
 const b=visit();
 assert.ok([5,6,7,8].every(i=>joint(b,i)[1]>b.shadow[1]+.2));
 assert.notDeepEqual(a.joints,b.joints);
 const visitor=T.visitor(s);visitor.exhibit=T.curios[0];
 const f=camera(visitor,.46);moving(m.clear(),visitor,f);
 assert.equal(f.joints,null)
});

test('Sun dries a damp coat gradually, shelter stops the shower and a night at home dries the coat',()=>{
 const s=start();s.album.weather=2;
 tick(s);assert.ok(s.damp>0&&s.damp<.02);
 for(let i=0;i<710;i++)tick(s);
 assert.ok(s.damp>.95);
 const soaked=s.damp;
 s.album.weather=1;tick(s);
 assert.ok(s.damp<soaked&&s.damp>.9);
 const tunnel=T.create({v:1,realm:'wild',mode:'den',den:0,z:5,x:0,found:[]});
 tunnel.album.weather=2;tunnel.damp=.52;
 for(let i=0;i<120;i++)tick(tunnel);
 assert.ok(tunnel.damp<.52&&tunnel.damp>.4);
 T.newDay(s);assert.equal(s.damp,0);
 assert.ok(Math.abs(T.create(T.snapshot(tunnel)).damp-tunnel.damp)<.001)
});

test('Paw sounds follow actual planted phases at walk, run and sprint, with no footfalls during a leap',()=>{
 for(const speed of [.35,1,1.3]){
   const s=start(29);s.album.weather=2;
   const strikes=[];
   for(let j=0;j<197;j++){
     tick(s,Math.min(1,speed),speed>1);
     if(s.strike?.at!==s.time)continue;
     const {front,surface}=s.strike;
     assert.equal(surface,'mud');
     assert.ok(footfall(s.gait,front,1,Math.max(s.crouch,s.creep),s.rapid).plant);
     assert.ok(s.traces.some(o=>o.at===s.time));strikes.push(s.strike)
   }
   assert.ok(strikes.length>=3);
   T.prepare(s);T.release(s,()=>{});
   let airborne=0;
   for(let j=0;j<110;j++){
     tick(s,1);
     if(s.h>.001){airborne++;assert.notEqual(s.strike?.at,s.time)}
   }
   assert.ok(airborne>20)
 }
});

test('Footing distinguishes the log, stones, bark, moist cave, dry path and leaf litter',()=>{
 const s=start();s.album.weather=1;tick(s);
 assert.equal(T.footing(s),'earth');s.x=1.36;assert.equal(T.footing(s),'leaves');
 s.mode='water';s.z=T.WATER+2.4;assert.equal(T.footing(s),'wood');
 s.z=T.WATER+T.stops[3];assert.equal(T.footing(s),'stone');
 s.mode='climb';assert.equal(T.footing(s),'bark');
 s.mode='den';s.den=T.dens[1];assert.equal(T.footing(s),'cave')
});

test('The portrait follows the head when zoomed and never changes the trail save',()=>{
 const s=start(),before=T.snapshot(s),v=T.visitor(s),mesh=new Mesh(54000);
 v.portrait=true;v.turntable=.29;v.spinAt=Infinity;
 const wide=camera(v,.46);v.closeUp=true;
 for(let i=0;i<60;i++)T.visit(s,v,1/60);
 assert.ok(v.zoom>.99);
 for(let i=0;i<16;i++){
   v.turntable=T.TAU*i/16;
   const f=camera(v,390/844),joints=new Float32Array(27);
   assert.ok(f.fov<wide.fov*.72);
   sammy(mesh.clear(),v,f.body,true,joints);
   const p=project(f,joints.slice(6,9),390,844);
   assert.ok(p.x>86&&p.x<304&&p.y>240&&p.y<560);
   assert.ok(mesh.vertices().some((k,j)=>j%12===11&&k===MAT.eye))
 }
 v.gentle=true;v.closeUp=false;T.visit(s,v,1/60);
 assert.equal(v.zoom,0);assert.deepEqual(T.snapshot(s),before)
});

test('All 64 Canvas views use valid WebP pages with space around the ears, tail and toes',async()=>{
 assert.equal(frames.length,64);
 for(const [key] of sheets){
   const data=await readFile(new URL('../dist/'+key,import.meta.url));
   assert.equal(data.toString('ascii',8,12),'WEBP');assert.ok(data.length<800000)
 }
 for(const [page,x,y,w,h,dx,dy] of frames){
   const [,W,H]=sheets[page];
   assert.ok(x>=1&&y>=1&&x+w<W&&y+h<H);
   assert.ok(dx<0&&dx+w>0&&dy<0&&dy+h>0)
 }
});
