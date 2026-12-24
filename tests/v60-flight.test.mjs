import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Group,PerspectiveCamera,Vector3} from '../dist/three.module.js';
import {createFlight,skyBounds,SKY_SECONDS} from '../dist/v60/rocket-flight.js';
import {createChase,gates,FINAL_CHASE} from '../dist/v60/sky-chase.js';
import {OPENING} from '../dist/v60/gold-ring.js';
const get=path=>readFile(new URL('../dist/'+path,import.meta.url));
test('Sammy, tail joints, steering and the original course schedule are unchanged',async()=>{
 for(const file of ['sammy2.js','sammy2-light.js','ride-animation.js','sunny-player.js','game-models.js','touch-controls.js','special-rules.js']){
  assert.ok((await get('v60/'+file)).equals(await get('v59/'+file)),file);
 }
 const sky=await get('v60/keys-sky.webp');
 assert.ok(sky.length<165000);assert.equal(sky.toString('ascii',8,12),'WEBP');
 assert.ok(sky.equals(await get('v59/keys-sky.webp')));
 assert.equal(SKY_SECONDS,40);assert.equal(FINAL_CHASE,36);assert.equal(gates.length,16);
});
test('Every crossing resolves once at high and low refresh rates, including missed frames',()=>{
 for(const fps of [10,30,60,90,120]){
  const c=createChase(new Group()),b=skyBounds(390/844);
  const hits=[];
  for(let i=0;i<SKY_SECONDS*fps;i++){
   const p=c.passed<16?c.ring.position:{x:0,y:-b.height};c.update(1/fps,i/fps,p.x,p.y,b,false,e=>hits.push(e));
  }
  assert.equal(c.passed,gates.length);assert.equal(c.hits,16);
  assert.deepEqual(hits,Array(16).fill('ring'));assert.equal(c.charge,6);
  assert.ok(!c.wake.ring.visible&&!c.wake.motes.visible);
  c.reset();assert.equal(c.charge,0);assert.equal(c.hits,0);assert.equal(c.passed,0);
 }
});
test('Rim tolerance, animated fly-through, braking and final 50-acorn prize stay independent',()=>{
 const b=skyBounds(390/844),events=[],c=createChase(new Group());
 let t=0;
 function step(next,p={x:0,y:0},off=0){c.update(next-t,next,p.x+off,p.y,b,false,e=>events.push(e));t=next}
 step(2.4);assert.ok(c.ring.visible);assert.ok(c.ring.position.z<0);
 step(3.4,c.ring.position,OPENING-.001);assert.equal(c.hits,1);assert.equal(c.charge,2);
 step(3.6);assert.ok(c.wake.ring.visible&&c.wake.ring.position.z>0&&c.wake.motes.visible);
 step(5);assert.ok(!c.wake.ring.visible);
 step(6.1,c.storm.position);assert.equal(c.charge,1);assert.ok(c.slow);
 step(7.7);step(8.7,c.ring.position,OPENING+.001);assert.equal(c.hits,1);assert.ok(!c.slow);
 for(const [t0] of gates.slice(3))step(t0,{x:0,y:0});
 step(FINAL_CHASE,c.target.position);assert.ok(!c.won);
 c.add(5);step(36.01,{x:0,y:-4});assert.ok(!c.won);
 step(36.02,c.target.position);step(36.04,c.target.position);
 assert.ok(c.won);assert.deepEqual(events,['ring','storm','win']);
 assert.equal(c.passed,16);
});
test('Sixteen rings fit portrait and landscape, have an open centre and can be reached with ordinary movement',()=>{
 for(const a of [320/782,390/844,1,844/390]){
  const b=skyBounds(a),c=createChase(new Group());
  const cam=new PerspectiveCamera(54,a,.1,220);cam.position.set(0,b.offset,b.distance);cam.updateMatrixWorld();
  const torus=c.ring.children[0].geometry.parameters;
  assert.ok(Math.abs(torus.radius-torus.tube-OPENING)<1e-5);
  let last=0,from=new Vector3();
  for(const [t] of gates){
   const span=t-last; c.update(span*.42,t-span*.58,0,0,b,false,()=>{});
   const target=c.ring.position.clone();target.z=0;
   assert.ok(from.distanceTo(target)/8.75<span-.24);
   for(const x of [-2.31,2.31])for(const y of [-2.31,2.31]){
    const p=target.clone().add(new Vector3(x,y,0)).project(cam);
    assert.ok(Math.abs(p.x)<1&&Math.abs(p.y)<1);
   }
   c.update(span*.58,t,target.x,target.y,b,false,()=>{});from=target;last=t;
  }
  assert.equal(c.hits,16);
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
 c.update(.4,3.4,c.ring.position.x,c.ring.position.y,f.bounds,true,()=>{});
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

test('Centre, outer opening and streaks give distinct power even at full charge, then fade',()=>{
 const b=skyBounds(.46);
 function simulate(offset){
  const c=createChase(new Group());c.add(6);
  let t=0;
  const step=(end,p=c.ring.position,d=0)=>{c.update(end-t,end,p.x+d,p.y,b,false,()=>{});t=end};
  step(2.4);step(3.4,c.ring.position,offset);
  const base=c.speed;step(3.7);const peak=c.speed;assert.ok(peak>base);
  step(4.65);const tail=c.speed;step(5.8);assert.ok(c.speed-base<.05);
  step(6.1,c.ring.position,offset);step(6.4);assert.ok(c.speed>peak&&c.chain===2);
  step(8.7,{x:0,y:-b.height});assert.equal(c.chain,0);assert.equal(c.best,2);
  c.reset();assert.equal(c.best,0);assert.equal(c.turbo,0);return {base,peak,tail};
 }
 const rim=simulate(OPENING*.85),centre=simulate(0);
 assert.ok(centre.peak>rim.peak+1&&centre.tail>rim.tail+2.5);
});
test('Staggered next gate, local thunder, twin booster and edge markers support reduced motion',()=>{
 const f=createFlight(),scene=new Group(),craft=new Group();f.begin(scene,craft,390/844);
 const c=f.chase,b=f.bounds,flash=c.storm.getObjectByName('Forks'),next=f.group.getObjectByName('Next ring');
 c.update(1.9,1.9,0,0,b,false,()=>{});assert.ok(!next.visible);
 c.update(1.04,2.94,0,0,b,false,()=>{});
 assert.ok(next.visible&&next.position.z<c.ring.position.z&&c.ring.position.x*next.position.x<0);
 assert.ok(flash.visible&&flash.material.uniforms.pulse.value>.99);
 c.update(.46,3.4,c.ring.position.x,c.ring.position.y,b,false,()=>{});
 c.update(.25,3.65,0,0,b,false,()=>{});f.animate(3.65,1,1,false);
 const {track,banks}=f.view,trail=f.jets.getObjectByName('Twin exhaust');
 assert.ok(trail.material.uniforms.boost.value>.79);
 let draws=0;f.jets.traverse(n=>{if(n.isMesh)draws++});assert.ok(draws<=6);
 assert.equal(track.markers.count,14);assert.ok(track.markers.isInstancedMesh);
 assert.equal(banks.count*banks.geometry.index.count/3,23040);
 for(const aspect of [320/700,390/844,1,844/390]){
  f.steer({left:0,right:0,up:0,down:0},0,aspect);
  const bounds=f.bounds,cam=new PerspectiveCamera(54,aspect,.1,220);
  cam.position.set(0,bounds.offset,bounds.distance);cam.updateMatrixWorld();
  for(let k=0;k<40;k++){
   track.update(k,bounds,1,1,false,Math.sin(k)*bounds.width,0);
   const v=track.rails.geometry.attributes.position;
   for(let i=0;i<v.count;i+=2)assert.ok(Math.abs(new Vector3().fromBufferAttribute(v,i).project(cam).x)>.48);
  }
 }
 c.update(.15,3.8,0,0,f.bounds,true,()=>{});f.animate(3.8,1,1,true);
 assert.equal(trail.material.uniforms.boost.value,0);assert.equal(flash.visible,false);
 assert.equal(flash.material.uniforms.pulse.value,0);assert.ok(c.storm.visible);
 f.end();
});

test('The ten extra thunderclouds have readable gaps on every screen and cost only one speed charge',()=>{
 for(const a of [320/760,390/844,.71,1,1.01,844/390,2.4])for(const reduced of [false,true]){
  const c=createChase(new Group()),b=skyBounds(a);
  let paired=0,events=[],last=0;
  function step(next,x=0,y=0){c.update(next-last,next,x,y,b,reduced,e=>events.push(e));last=next}
  for(const [arrival] of gates){
   step(arrival-.65);
   assert.ok(c.storm.visible);
   if(!c.gust.visible){step(arrival,c.ring.position.x,c.ring.position.y);continue}
   ++paired;
   const q=c.gust.position;
   assert.ok(q.distanceTo(c.ring.position)>OPENING+1.52*.83);
   assert.ok(q.distanceTo(c.storm.position)>1.52*1.83);
   assert.ok(Math.abs(q.x)<=b.width&&Math.abs(q.y)<=b.height);
   assert.equal(c.gust.getObjectByName('Forks').visible,!reduced);
   c.add(6);events=[];step(arrival,q.x,q.y);
   assert.deepEqual(events,['storm']);assert.equal(c.charge,5);assert.ok(c.slow);
   step(arrival+.01,q.x,q.y);assert.equal(c.charge,5);
  }
  assert.equal(paired,10);step(36);
  assert.ok(!c.gust.visible&&!c.storm.visible);
  c.reset();assert.equal(c.gust.visible,false);
 }
});
