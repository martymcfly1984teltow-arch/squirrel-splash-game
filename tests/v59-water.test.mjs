import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/three.module.js';
import {LOOP_SECONDS,LOOP_KICK,LOOP_TAKEOFF,loopProgress,SPECIAL_Z,TUNNEL_Z,dueSpecial,createSchedule} from '../dist/v59/special-rules.js';
import {createTurboLoop,createDiveRamp,loopPose,LOOP_BOUNDS} from '../dist/v59/special-visuals.js';
import {loopPose as previousPose,LOOP_BOUNDS as oldBounds} from '../dist/v58/special-visuals.js';
import {loopProgress as previousProgress} from '../dist/v58/special-rules.js';
import {chooseRouteSection,HORIZON_Z} from '../dist/v59/route-variations.js';
import {diversifyHazards} from '../dist/v59/gameplay-variety.js';
import {chooseRouteSection as originalRoute} from '../dist/v58/route-variations.js';
import {diversifyHazards as originalAnimals} from '../dist/v58/gameplay-variety.js';
import {createRideEffects} from '../dist/v59/effects.js';
import {rideCameraDistance} from '../dist/v59/course-upgrades.js';
import {sharkSurfacePose} from '../dist/v59/shark-motion.js';

test('Early horizon on every course, original normal-speed crossings and tunnel entry after 30 seconds',()=>{
 const s=createSchedule(false);
 assert.equal(dueSpecial(s,15.99,true),null);assert.equal(dueSpecial(s,16,true),'loop');
 s.loopSpawned=true;
 assert.equal(dueSpecial(s,26.99,true),null);assert.equal(dueSpecial(s,27,true),'sky');
 assert.ok(27+(5.6-TUNNEL_Z)/28>30);
 s.skySpawned=true;assert.equal(dueSpecial(s,35.99,true),null);assert.equal(dueSpecial(s,36,true),'dive');
 assert.ok(Math.abs(16+(6-SPECIAL_Z)/14-(20+48/14))<1e-10);
 assert.ok((6-SPECIAL_Z)/28>3.7);
 assert.equal(HORIZON_Z,-100);assert.ok(sharkSurfacePose(110,1).surfaced>.50);
 for(const ratio of [320/720,390/844,1,844/390]){
  const dist=rideCameraDistance(ratio),camera=new T.PerspectiveCamera(54,ratio,.1,220);
  camera.rotation.x=-.318;
  for(const x of [-5.3,5.3]){
   camera.position.set(x*.86,dist*.625,6+dist);camera.updateMatrixWorld(true);
   for(const g of [createTurboLoop(),createDiveRamp()])for(const lane of [-3.8,0,3.8]){
    g.position.set(lane,0,SPECIAL_Z);
    if(g.name.startsWith('Deep'))g.scale.setScalar(1.36);
    else g.scale.x=lane>0?-1:1;
    const box=new T.Box3().setFromObject(g);
    for(const point of [box.min,box.max]){
     const p=point.project(camera);
     assert.ok(Math.abs(p.x)<.9&&p.y>0&&p.y<.96&&Math.abs(p.z)<1);
    }
   }
  }
 }
});
test('Longer ride, quicker 360, tangent continuity and a higher, longer landing arc',()=>{
 assert.ok(LOOP_BOUNDS.radius>=1.5*oldBounds.radius);
 assert.ok(LOOP_SECONDS>2.8&&LOOP_KICK-.34<1.96);
 assert.ok(LOOP_SECONDS-LOOP_TAKEOFF>.9);
 assert.ok(Math.abs(loopProgress(LOOP_KICK)-.80)<1e-8);
 assert.ok(Math.abs(loopProgress(LOOP_TAKEOFF)-.90)<1e-8);
 const at=(s,v)=>loopPose(loopProgress(s,v));
 function point(t,speed){let {x,y,z}=at(t,speed);return new T.Vector3(x,y,z)}
 for(const speed of [14,28]){
  for(const t of [.34,LOOP_KICK,LOOP_TAKEOFF]){
   const h=1e-6,a=point(t,speed).sub(point(t-h,speed)).divideScalar(h),b=point(t+h,speed).sub(point(t,speed)).divideScalar(h);
   assert.ok(a.distanceTo(b)<.005);
  }
  for(const fps of [10,30,60,120]){
   let last=-1,high=0;
   for(let i=0;i<=fps*LOOP_SECONDS;i++){
    const t=i/fps,f=loopProgress(t,speed),p=at(t,speed);
    assert.ok(f>last&&p.y>=.0399);
    if(t>=LOOP_TAKEOFF)high=Math.max(high,p.y);
    last=f;
   }
   assert.equal(last,1);assert.ok(high>8.2);
  }
 }
 const oldPeak=Math.max(...Array.from({length:361},(_,i)=>previousPose(previousProgress(2.44+i*.001)).y));
 assert.ok(at(2.95).y>2*oldPeak);
 assert.ok(at(LOOP_TAKEOFF).z-at(LOOP_SECONDS).z>26);
 assert.ok(Math.abs(at(LOOP_SECONDS).y-.04)<1e-5);
 assert.ok(Math.abs(at(LOOP_SECONDS).z-LOOP_BOUNDS.exitZ)<1e-10);
});
test('Splash has two foam fans, stays inside the pool and respects reduced motion',()=>{
 const fx=createRideEffects(new T.Scene());
 for(const reduced of [false,true]){
  fx.reset();fx.trigger('land',0,.06,6,reduced);fx.trigger('loopSplash',0,.08,6,reduced);
  const a=fx.update({dt:0}),b=fx.update({dt:0});
  assert.equal(a.alive,reduced?58:178);assert.equal(b.alive,a.alive);
  assert.ok(a.alive<=fx.points.geometry.attributes.position.count);
  for(let i=0;i<12;i++)fx.update({dt:.1});
  assert.equal(fx.points.visible,false);
 }
});
function traffic(version,stage,number){
 const choose=version===58?originalRoute:chooseRouteSection,animals=version===58?originalAnimals:diversifyHazards;
 const stats={snake:0,alligator:0,shark:0,tnt:0};let seed=123,active=[];
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let i=1;i<=number;i++){
  const plan=choose({difficulty:stage,sectionNumber:i,random,drawBonus:()=>'',activeHazards:active,validationOptions:{nowMs:i*3000}});
  for(const e of plan.events)if(e.kind==='hazard-coins'){
   const swimmers=animals(e.hazards||[e.hazard],stage,false,random);
   assert.ok(swimmers.length<=2);
   for(const h of swimmers){
    stats[h.type]++;
    active.push({type:h.type==='tnt'?'tnt':'shark',x:h.lane,z:(version===59?HORIZON_Z:-58)-e.offset,speed:.8,phase:2,range:1.3,radius:1.15});
   }
  }
  active=active.map(h=>({...h,z:h.z+42})).filter(h=>h.z<7);
 }
 return stats;
}
test('Seeded comparison of 1,800 Everglades sections and a Miami control',()=>{
 const before=traffic(58,3,1800),after=traffic(59,3,1800),miami=traffic(59,2,90);
 assert.ok(after.snake+after.alligator>(before.snake+before.alligator)*1.25);
 assert.ok(after.snake>2.5*before.snake&&after.alligator>0&&after.shark===0);
 assert.ok(miami.shark>0&&miami.snake===0);
 console.log('Everglades',before,after);
});
