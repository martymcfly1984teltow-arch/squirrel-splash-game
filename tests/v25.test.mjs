import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {FISH,sampleShoal,floatingLeaves,openWater,stirWater,packWaves,MAX_WAVES} from '../dist/water.js';
import {camera,project} from '../dist/follow.js';
import {targets,hit} from '../dist/targets.js';
import {ActorMesh,distance,MAT} from '../dist/mesh.js';
import {sammy} from '../dist/animal.js';
import {forest} from '../dist/forest.js';
import {STRIDE,packStatic} from '../dist/static-mesh.js';

const stones=T.stops.slice(3,-1),noop=()=>{};
function pond(d,dir=1){
 const z=T.WATER+d;
 return Object.assign(T.create(),{z,bridge:true,openingPose:0,mode:'water',dz:dir,waterDir:dir,
   yaw:Math.atan(T.spanSlope(z))+(dir<0?Math.PI:0),reverse:+(dir<0),pathDir:dir})
}
function wait(s,seconds,hz=120,emit=noop){
 for(let i=0;i<Math.round(seconds*hz);i++)T.step(s,1/hz,{x:0,z:0},emit)
}

test('V25 · only stationary moss stones offer a drink and keep the original save and heading',()=>{
 for(const d of [0,T.LOG_START,4,T.LOG_END,T.CHANNEL]){
   const s=pond(d);
   T.action(s,'groom',noop);
   assert.ok(!T.canDrink(s)&&!s.drink&&!s.flight)
 }
 for(const d of stones)for(const dir of [-1,1])for(const fps of [30,120]){
   const s=pond(d,dir),events=[],emit=e=>events.push(e);
   for(const flag of ['wait','speed','flight','pace','transit'])assert.ok(!T.canDrink({...s,[flag]:1}));
   assert.ok(T.canDrink(s));
   const start=s.z;
   T.action(s,'groom',emit);wait(s,1.35,fps,emit);T.action(s,'groom',emit);
   assert.ok(!T.canDrink(s)&&s.drink);
   assert.equal(s.rings.length,1);
   const wave=s.rings[0];
   assert.ok(wave.sip&&openWater(wave.z,wave.x));
   const data=new Float32Array(8*MAX_WAVES);
   assert.equal(packWaves(s,data),1);
   assert.ok(Math.abs(data[0]-wave.point.x)<.001&&Math.abs(data[1]-wave.point.y)<.001);
   assert.equal(s.splashes.length,0);
   const save=T.snapshot(s),resume=T.create(save);
   assert.equal(resume.z,start);assert.equal(resume.waterDir,dir);
   assert.ok(!save.drink&&!save.rings&&T.canDrink(resume));
   wait(s,2.7,fps,emit);
   assert.deepEqual(events.filter(e=>e==='sip'||e==='drink'),['drink','sip','sip','sip']);
   assert.equal(s.z,start);assert.equal(s.waterDir,dir);assert.equal(s.rings.length,0);
   assert.equal(s.drink,null);assert.ok(T.canDrink(s))
 }
});

test('V25 · tapping the visible body works on both crossings and the muzzle reaches water at all three heights',()=>{
 const mesh=new ActorMesh(),joints=new Float32Array(27);
 for(const dir of [-1,1])for(const d of stones)for(const aspect of [.39,.462,.61]){
   const s=pond(d,dir);
   wait(s,1.4);
   const f=camera(s,aspect),w=aspect*844,p=project(f,f.hero,w,844);
   assert.equal(hit(targets(s,f,w,844,[]),p.x,p.y).item.kind,'sammy');
   T.action(s,'drink',noop);wait(s,1.21);
   const frame=camera(s,aspect),pose=frame.body;
   const {point}=s.drink;
   const contact=project(frame,[point.x,-.17,point.y],1,1);
   assert.ok(contact.x>.085&&contact.x<.915&&contact.y>.25&&contact.y<.78);
   for(const detail of [true,false]){
     sammy(mesh.clear(),s,pose,detail,joints);
     assert.ok(joints.every(Number.isFinite));
     const vertices=mesh.parts.slice(0,mesh.used).reduce((n,part)=>n+part.n,mesh.n);
     assert.ok(vertices<(detail?47000:24000));
     const a=pose.sip.pitch;
     const height=joints[7]+1.085*(.222*Math.sin(a)-(.112+.76*.023)*Math.cos(a));
     const reach=1.085*(.222*Math.cos(a)+(.112+.76*.023)*Math.sin(a));
     assert.ok(Math.abs(height+.17)<.016);
     assert.ok(Math.hypot(joints[6]+pose.z[0]*reach-point.x,joints[8]+pose.z[2]*reach-point.y)<.074)
   }
 }
});

test('V25 · either direction interrupts a sip before the next beat, without moving the feet off the takeoff',()=>{
 for(const dir of [-1,1])for(const z of [-1,1]){
   const s=pond(12.12,dir);
   T.action(s,'groom',noop);wait(s,1.08);
   const before=camera(s,.46);
   T.navigate(s,1/120,{z,x:0},noop);
   assert.ok(!s.drink&&s.lifting);
   assert.ok(distance(before.body.origin,camera(s,.46).body.origin)<.055);
   const events=[];
   for(let i=0;i<44;i++)T.navigate(s,1/120,{z,x:0},e=>events.push(e));
   assert.ok(s.flight&&!s.lifting);
   assert.equal(Math.sign(s.flight.to-s.flight.from),dir*z);
   assert.ok(!events.includes('sip')&&s.rings.length===0)
 }
});

test('V25 · the shoal flees a nearby tap, responds to Sammy and returns when the wave fades',()=>{
 const s=pond(10.18),idle={...s,mode:'walk',bridge:false};
 const sample=state=>sampleShoal(state,new Float32Array(FISH*4));
 const fish=sample(idle);
 assert.notDeepEqual(sample(s),fish);
 const x=fish[0]-.23,z=fish[1],point=T.routePoint(z,0,x);
 stirWater(idle,{kind:'ripple',point,x,z,dx:0,dz:1,drift:.1,radius:0,strength:.84,brook:false});
 idle.time=.27;
 const calm=sample({...idle,rings:[]}),dart=sample(idle);
 assert.ok(dart[0]>calm[0]+.43);
 assert.deepEqual(dart.slice(-4),calm.slice(-4));
 idle.time=T.WAVE_LIFE;
 assert.deepEqual(sample(idle),sample({...idle,rings:[]}));
 for(let i=0;i<245;i++){
   s.time=i*.37;
   const a=sample(s);
   assert.ok(a.every(Number.isFinite));
   for(let j=0;j<a.length;j+=4)assert.ok(openWater(a[j+1],a[j]))
 }
});

test('V25 · leaves follow the bed through the cascade and stay out of dry areas',()=>{
 const s=pond(12.12);
 let rapids=0,pools=0;
 for(let i=0;i<101;i++){
   s.time=i*.52;s.z=T.WATER+9;
   floatingLeaves(s,false,p=>{assert.ok(openWater(p.z,p.x));pools++});
   s.z=(T.SOURCE+T.SINK)*.5;
   floatingLeaves(s,true,p=>{
     const bed=T.brookAt(p.z);
     assert.ok(Math.abs(p.x-bed.x)+p.size<bed.width);
     assert.ok(Math.abs(bed.y-p.y)<.16);
     if(p.normal[1]<.81)rapids++
   })
 }
 assert.ok(pools>900&&rapids>8);
 const calm=t=>{
   const fixed={...s,gentle:true,time:t},leaves=[];
   floatingLeaves(fixed,true,p=>leaves.push(p));
   return [leaves,sampleShoal(fixed,[])]
 };
 assert.deepEqual(calm(0),calm(40))
});

test('V25 · wind flexes crowns, never the landing mesh, with the original vertex stride',()=>{
 let flexible=0,stable=0;
 forest(({m,crown})=>{
   const data=packStatic(m),signed=new Int8Array(data.buffer);
   assert.equal(data.byteLength,28*m.n);
   for(let i=0;i<m.n;i++){
     const kind=m.v[i*12+11],weight=signed[i*STRIDE+15];
     if(kind===MAT.bark&&weight< -20)flexible++;
     if(!crown&&(kind===MAT.trail||kind===MAT.pondLog||kind===MAT.plank||kind===MAT.oak)){
       assert.equal(weight,0);stable++
     }
   }
 });
 assert.ok(flexible>300&&stable>300)
});

test('V25 · the coat follows a turn, relaxes after braking and stays still with reduced motion',()=>{
 const s=Object.assign(T.create(),{z:110,openingPose:0});
 const calm={...T.create(),z:110,openingPose:0,gentle:true};
 for(const state of [s,calm])for(let i=0;i<21;i++)T.step(state,1/120,{z:0,x:1},noop);
 assert.ok(Math.abs(s.ruffSway)>.2);assert.equal(calm.ruffSway,0);
 wait(s,1.53);
 assert.ok(Math.abs(s.ruffSway)<.28);
 assert.equal(T.snapshot(s).ruffSway,undefined)
});
