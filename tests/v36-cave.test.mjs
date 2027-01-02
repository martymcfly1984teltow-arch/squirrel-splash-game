import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import * as V from '../dist/valley.js';
import {Mesh} from '../dist/mesh.js';
import {ridgeCamera} from '../dist/expedition.js';
import {growValley,riverMotion} from '../dist/valley-forest.js';
import {movingValley} from '../dist/valley-life.js';
import {caveTips,drip,raftMotion} from '../dist/valley-wildlife.js';
import {valleyTrail} from '../dist/valley-canvas.js';

function visit(z,raft=false){
 const s=T.journey(T.create(),1);
 Object.assign(s,{z,x:0,speed:2,dz:1,time:.4});
 s.album.valley=raft?63:33;
 V.enter(s,{raft});
 return s
}
test('V36 · drops originate on real stone tips, fall under gravity and start one ring on impact',()=>{
 const points=[];
 growValley(m=>{
   for(let j=0;j<m.n*12;j+=12)if(m.v[j+11]===60)points.push(m.v.slice(j,j+3))
 },100,110);
 assert.ok(caveTips.length>=4);
 for(const tip of caveTips){
   const {x,y,z,phase,flight,period}=tip;
   assert.ok(V.swimWater(z)&&Math.abs(x)>1);
   const p=T.groundAt(visit(z).region,z,x,false,y);
   assert.ok(points.some(q=>Math.hypot(...q.map((v,i)=>v-p[i]))<.012));
   const t=period-phase;
   const mid=drip(tip,t+flight/2);
   assert.ok(Math.abs((y-mid.height)/(y-V.waterLevel(z))-.25)<1e-6);
   assert.equal(mid.radius,0);
   const impact=drip(tip,t+flight+.001),later=drip(tip,t+flight+.6);
   assert.equal(impact.height,V.waterLevel(z));
   assert.ok(impact.fade>later.fade&&later.radius>impact.radius);
   assert.equal(drip(tip,t+flight+1.23).fade,0);
 }
 const s=visit(112),m=new Mesh();
 s.gentle=true;riverMotion(m,s);const still=m.vertices().slice();
 s.time=1.94;riverMotion(m.clear(),s);assert.deepEqual(m.vertices(),still);
 s.gentle=false;riverMotion(m.clear(),s);assert.notDeepEqual(m.vertices(),still);
 assert.ok(m.vertices().every(Number.isFinite));
});

test('V36 · the wake follows travel in both directions, disappears at rest and leaves the raft supported',()=>{
 const s=visit(113,true),m=new Mesh();
 const crests=()=>{
   movingValley(m.clear(),s);
   const out=[];
   for(let j=0;j<m.n*12;j+=12)if(m.v[j+11]===62)out.push(m.v[j+2]+s.z);
   assert.ok(m.vertices().every(Number.isFinite));
   assert.ok(m.triangles().every(i=>i<m.n));
   return out
 };
 for(const dir of [1,-1]){
   s.dz=dir;
   const wake=crests();
   assert.ok(wake.length>0&&wake.every(z=>z*dir>.4));
 }
 s.speed=0;assert.equal(crests().length,0);
 assert.ok(Math.abs(raftMotion(s).roll)>.003);
 s.gentle=true;assert.equal(raftMotion(s).roll,0);
 const y=V.bodyOffset(s);
 s.time+=.41;assert.equal(V.bodyOffset(s),y);
 s.sky.rain=1;assert.equal(ridgeCamera(s,.47).sky[0],0);
 s.z=15;assert.equal(ridgeCamera(s,.47).sky[0],1)
});

test('V36 · projected cave has coloured reflections, dripping water and both floating pickups',()=>{
 const noop=()=>{},img=new Proxy({},{get:()=>({width:1254,height:1254})});
 const paint=new Set(),offers=new Set();
 const gradient=()=>({addColorStop:noop});
 const c=new Proxy({createLinearGradient:gradient,createRadialGradient:gradient,stroke(){paint.add(c.strokeStyle)}},
   {get:(o,k)=>o[k]??noop});
 const tools={line:noop,tri:noop,material:noop,landscape:noop,oval(c,x,y,w,h,tint){
   assert.ok([x,y,w,h].every(Number.isFinite));paint.add(tint)
 }};
 const art={animal:noop,stamp:noop,shadow:noop,twinkle:noop,offer:o=>offers.add(o.id)};
 for(const z of [108,111,114,116]){
   const s=visit(z);s.time=.7;
   valleyTrail(s,c,390,844,img,img,art,tools)
 }
 assert.ok(paint.has('#ab85ff6e')&&paint.has('#55eedb65'));
 assert.ok([...paint].some(p=>String(p).startsWith('rgba(185,249,255,')));
 assert.ok(offers.has('wood2')&&offers.has('vine'))
});
