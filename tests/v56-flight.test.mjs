import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Group,PerspectiveCamera,Vector3} from '../dist/three.module.js';
import {createFlight,skyBounds,SKY_SECONDS} from '../dist/v56/rocket-flight.js';
import {createChase,gates,FINAL_CHASE} from '../dist/v56/sky-chase.js';
import {OPENING} from '../dist/v56/gold-ring.js';
const get=path=>readFile(new URL('../dist/'+path,import.meta.url));
test('Sammy, tail joints, steering, water and the original course schedule are unchanged',async()=>{
 for(const file of ['sammy2.js','sammy2-light.js','ride-animation.js','sunny-player.js','game-models.js','touch-controls.js','environment.js','special-rules.js']){
  assert.ok((await get('v56/'+file)).equals(await get('v55/'+file)),file);
 }
 const sky=await get('v56/keys-sky.webp');
 assert.ok(sky.length<165000);assert.equal(sky.toString('ascii',8,12),'WEBP');
 assert.equal(SKY_SECONDS,30);
});
test('Every crossing resolves once at high and low refresh rates, including missed frames',()=>{
 for(const fps of [10,30,60,90,120]){
  const c=createChase(new Group()),b=skyBounds(390/844);
  const hits=[];
  for(let i=0;i<SKY_SECONDS*fps;i++){
   const p=c.ring.position;c.update(1/fps,i/fps,p.x,p.y,b,false,e=>hits.push(e));
  }
  assert.equal(c.passed,gates.length);assert.equal(c.hits,9);
  assert.deepEqual(hits,Array(9).fill('ring'));assert.equal(c.charge,6);
  assert.ok(!c.wake.ring.visible&&!c.wake.motes.visible);
  c.reset();assert.equal(c.charge,0);assert.equal(c.hits,0);assert.equal(c.passed,0);
 }
});
test('Rim tolerance, animated fly-through, braking and final 50-acorn prize stay independent',()=>{
 const b=skyBounds(390/844),events=[],c=createChase(new Group());
 let t=0;
 function step(next,p={x:0,y:0},off=0){c.update(next-t,next,p.x+off,p.y,b,false,e=>events.push(e));t=next}
 step(2.4);assert.ok(c.ring.visible);assert.ok(c.ring.position.z<0);
 step(3.8,c.ring.position,OPENING-.001);assert.equal(c.hits,1);assert.equal(c.charge,2);
 step(4);assert.ok(c.wake.ring.visible&&c.wake.ring.position.z>0&&c.wake.motes.visible);
 step(5);assert.ok(!c.wake.ring.visible);
 step(6.8,c.storm.position);assert.equal(c.charge,1);assert.ok(c.slow);
 step(8.7);step(9.8,c.ring.position,OPENING+.001);assert.equal(c.hits,1);assert.ok(!c.slow);
 for(const [t0] of gates.slice(3))step(t0,{x:0,y:0});
 step(FINAL_CHASE,c.target.position);assert.ok(!c.won);
 c.add(5);step(26.01,{x:0,y:-4});assert.ok(!c.won);
 step(26.02,c.target.position);step(26.04,c.target.position);
 assert.ok(c.won);assert.deepEqual(events,['ring','storm','win']);
 assert.equal(c.passed,9);
});
test('Nine rings fit portrait and landscape, have an open centre and can be reached with ordinary movement',()=>{
 for(const a of [320/782,390/844,1,844/390]){
  const b=skyBounds(a),c=createChase(new Group());
  const cam=new PerspectiveCamera(54,a,.1,220);cam.position.set(0,b.offset,b.distance);cam.updateMatrixWorld();
  const torus=c.ring.children[0].geometry.parameters;
  assert.ok(Math.abs(torus.radius-torus.tube-OPENING)<1e-5);
  let last=0,from=new Vector3();
  for(const [t] of gates){
   c.update(t-last-1.9,t-1.9,0,0,b,false,()=>{});
   const target=c.ring.position.clone();target.z=0;
   assert.ok(from.distanceTo(target)/c.speed<1.88);
   for(const x of [-2.31,2.31])for(const y of [-2.31,2.31]){
    const p=target.clone().add(new Vector3(x,y,0)).project(cam);
    assert.ok(Math.abs(p.x)<1&&Math.abs(p.y)<1);
   }
   c.update(1.9,t,target.x,target.y,b,false,()=>{});from=target;last=t;
  }
  assert.equal(c.hits,9);
 }
});
test('Cloud banks advance in depth, freeze during pause and keep reduced motion free of streaks and confetti',()=>{
 const f=createFlight(),scene=new Group(),craft=new Group();f.begin(scene,craft,.47);
 const {banks,sky,streaks}=f.view;
 f.animate(1,1,1,false);const version=banks.instanceMatrix.version;
 assert.equal(sky.material.uniforms.opacity.value,1);assert.equal(streaks.visible,true);
 f.animate(1,1,1,false);assert.equal(banks.instanceMatrix.version,version);
 f.animate(2,1,1,false);assert.ok(banks.instanceMatrix.version>version);
 assert.ok(banks.instanceMatrix.array.every(Number.isFinite));
 f.animate(3,1,1,true);const still=banks.instanceMatrix.version;
 f.animate(4,1,1,true);assert.equal(banks.instanceMatrix.version,still);assert.equal(streaks.visible,false);
 const c=f.chase;c.update(3,3,0,0,f.bounds,true,()=>{});
 c.update(.8,3.8,c.ring.position.x,c.ring.position.y,f.bounds,true,()=>{});
 assert.equal(c.hits,1);assert.ok(!c.wake.motes.visible);
 f.end();assert.equal(f.group.parent,null);
});

test('The flight pass skips the water course and restores visibility even after a render failure',()=>{
 const f=createFlight(),scene=new Group(),craft=new Group(),island=new Group(),hidden=new Group(),fx=new Group();
 hidden.visible=false;fx.name='ride effects';scene.add(craft,island,hidden,fx);f.begin(scene,craft,.52);
 let checked=false;
 const renderer={render(){
  assert.ok(craft.visible&&f.group.visible&&fx.visible);assert.ok(!island.visible&&!hidden.visible);
  checked=true;throw Error('test interruption');
 }};
 assert.throws(()=>f.render(renderer,scene,null,craft),/test interruption/);
 assert.ok(checked&&island.visible&&!hidden.visible&&craft.visible&&fx.visible);
});
