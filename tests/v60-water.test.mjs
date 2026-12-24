import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/three.module.js';
import {createRainbow,rainbowModel,RAINBOW_SECONDS,RAINBOW_SPEED,BOOST,CRUISE} from '../dist/v60/rainbow.js';
import {HORIZON_Z} from '../dist/v60/route-variations.js';
import {createWaterReflection} from '../dist/v60/water-reflection.js';
import {createRenderBudget} from '../dist/v60/course-upgrades.js';
import {acornModel,createCourseNuts} from '../dist/v60/acorn.js';

test('2 independent windows on water, separated by the specials, with time to finish even at cruise',()=>{
 const r=createRainbow();assert.equal((6-HORIZON_Z)/CRUISE,6);
 assert.equal(BOOST*2,RAINBOW_SPEED);
 for(const duration of [90,180]){
  for(const sample of [0,.5,.999999]){
   r.plan(duration,false,()=>sample);
   const [a,b]=r.times;
   assert.ok(a>=1&&a+6<16);
   assert.ok(b>= (duration===90?48:100));assert.ok(b+6+RAINBOW_SECONDS<duration);
   assert.equal(r.spawn(a-.01,[],HORIZON_Z),null);
   assert.equal(r.spawn(a,[],HORIZON_Z,()=>sample),[-3.8,0,3.8][Math.floor(sample*3)]);
   assert.equal(r.spawn(a+1,[],HORIZON_Z),null);
   const blocker={type:'snake',x:0,radius:1.15,range:1.3,group:{position:{z:HORIZON_Z}}};
   assert.notEqual(r.spawn(b,[blocker],HORIZON_Z,()=>.5),0);
   assert.equal(r.spawn(duration*3,[],HORIZON_Z),null);assert.equal(r.spawned,2);
  }
 }
});
test('20 seconds of protection tick once at every frame rate',()=>{
 for(const fps of [10,25,30,60,90,120]){
  const r=createRainbow();r.activate();let signals=0;
  for(let i=0;i<20*fps;i++){assert.ok(r.active);if(r.advance(1/fps))signals++}
  assert.equal(r.active,false);assert.equal(signals,1);
  assert.equal(r.advance(.1),false);assert.equal(r.remaining,0);
 }
});
test('Prism has an independent coloured mesh and no mutation of the regular shell',()=>{
 const brown=acornModel(),m=brown.children[0].material;
 const a=rainbowModel(),b=rainbowModel();
 assert.ok(a.getObjectByName('Glanz'));assert.notEqual(a,b);
 assert.equal(a.children[0].geometry,b.children[0].geometry);
 const c=a.children[0].geometry.getAttribute('color');
 for(let i=0;i<3;i++)assert.ok(c.array.some((x,k)=>k%3===i&&x>.9));
 assert.ok(!m.vertexColors);assert.equal(acornModel().children[0].material,m);
});
test('48 surface ripples of mixed tiers use one instanced draw, including after a pool resize',()=>{
 const scene=new T.Scene(),batch=createCourseNuts(scene,()=>{}),items=[];
 for(let i=0;i<48;i++){
  const tier=['gold','silver','brown'][i%3],nut=batch.pose(tier),group=new T.Group();
  group.position.set(i%3,0,-i);group.add(nut);
  items.push({type:'acorn',tier,group,nut,ripple:true});
  if(i===5)batch.sync(items);
 }
 batch.sync(items);
 const pools=scene.getObjectsByProperty('name','acornRipple');assert.equal(pools.length,1);
 assert.equal(pools[0].count,48);assert.ok(pools[0].isInstancedMesh);
 const matrix=new T.Matrix4();pools[0].getMatrixAt(47,matrix);
 assert.equal(matrix.elements[14],-47);
 items[0].group.visible=false;items[2].ripple=false;batch.sync(items);assert.equal(pools[0].count,46);
 batch.clear();assert.equal(pools[0].count,0);
});
test('Resolution recovers under stable load without penalising pause or a single slow frame',()=>{
 const b=createRenderBudget(3);
 assert.equal(b.ratio,1.7);
 for(let i=0;i<100;i++)b.update(.05,false);assert.equal(b.ratio,1.7);
 b.update(.05,true);assert.equal(b.ratio,1.7);
 for(let i=0;i<40;i++)b.update(1/30,true);assert.equal(b.ratio,1.5);
 for(let i=0;i<1200;i++)b.update(1/60,true);assert.equal(b.ratio,1.7);
 for(let i=0;i<420;i++)b.update(.05,true);assert.equal(b.ratio,1);
});
test('Real water mirror capped at 12 Hz on high refresh screens, static during pause',()=>{
 for(const fps of [60,90,120]){
  const scene=new T.Scene(),ocean=new T.Group(),water={uniforms:{}};
  const renderer={isWebGLRenderer:true,rt:null,setRenderTarget(t){this.rt=t},getRenderTarget(){return this.rt},getClearColor(c){c.set(0x121212)},setClearColor(){},clear(){},render(){assert.ok(!ocean.visible)}};
  scene.add(ocean);
  const mirror=createWaterReflection(renderer,scene,ocean,water);mirror.resize(390,844);
  const cam=new T.PerspectiveCamera(54,.5,.1,220);cam.position.set(0,5,16);cam.lookAt(0,0,0);
  for(let i=0;i<fps*3;i++)mirror.update(cam,1/fps,true);
  const before=mirror.passes;
  for(let i=0;i<fps*2;i++)mirror.update(cam,1/fps,true);
  assert.equal(mirror.passes-before,24);
  for(let i=0;i<fps;i++)mirror.update(cam,1/fps,false);
  assert.equal(mirror.passes-before,24);assert.equal(renderer.rt,null);
  assert.equal(water.uniforms.mirrorStrength.value,0);assert.ok(ocean.visible);
 }
});
