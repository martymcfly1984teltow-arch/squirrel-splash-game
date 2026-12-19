import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {relative,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import * as THREE from '../dist/three.module.js';
import {createRideEffects} from '../dist/v43/effects.js';
import {createWaterReflection} from '../dist/v43/water-reflection.js';
import {createRideEffects as oldEffects} from '../dist/v42/effects.js';
import {zombieLevels,createZombieProgress} from '../dist/v43/zombie-progress.js';

const root=new URL('../dist/v43/',import.meta.url);
const file=name=>readFile(new URL(name,root),'utf8');

test('V43 main menu has a disabled placeholder between Story and Zombie Run',async()=>{
 const html=await file('index.html');
 const menu=html.match(/<div id="modeGroup"[^>]*>([\s\S]*?)<\/div>/)[1];
 assert.deepEqual([...menu.matchAll(/<button[^>]*id="([^"]+)"/g)].map(m=>m[1]),['start','storyButton','pendingMode','zombieButton']);
 assert.match(menu,/<button id="pendingMode"[^>]* disabled[^>]*><span[^>]*>\?<\/span><span[^>]*>In Arbeit<\/span><\/button>/);
 assert.doesNotMatch(menu,/race|cup|training|onclick/i);
 assert.doesNotMatch(html,/race\.html|raceButton|\$\('pendingMode'\)/);
 assert.match(html,/TESTVERSION 43/);
 assert.match(html,/<title>Squirrel Splash – Testversion 43<\/title>/);
});
test('V43 direct race URL returns to the main menu without loading any racing assets',async()=>{
 const route=await file('race.html');
 assert.match(route,/http-equiv="refresh" content="0;url=\.\/"/);
 assert.doesNotMatch(route,/<script|race-|training|cup/i);
 assert.deepEqual((await readdir(root)).filter(name=>/^race/.test(name)),['race.html']);
 assert.match(await file('../v42/race.html'),/race-ui\.js/);
});
test('V43 Zombie Run keeps its map, single available level and mission gate',async()=>{
 const page=await file('zombie.html');
 assert.match(page,/TESTVERSION 43/);
 assert.match(page,/href=".\/index.html"/);
 assert.equal(zombieLevels().length,10);
 assert.equal(zombieLevels().filter(l=>l.status==='available').length,1);
 assert.equal(createZombieProgress().canStart(1),false);
});
test('V43 gameplay, local storage, controls, models and assets match V42',async()=>{
 const excluded=new Set(['index.html','effects.js','environment.js','water-reflection.js','race.html','race-core.js','race-render.js','race-ui.js','race.css','zombie.html']);
 const prev=fileURLToPath(new URL('../v42/',root));
 for(const path of await readdir(prev,{recursive:true,withFileTypes:true})){
  if(!path.isFile())continue;
  const rel=relative(prev,join(path.parentPath,path.name));
  if(!excluded.has(rel))assert.deepEqual(await readFile(new URL(rel,root)),await readFile(new URL('../v42/'+rel,root)),rel);
 }
 const game=html=>html.split('<script type="module">')[1].split('</script>')[0];
 assert.equal(game(await file('index.html')),game(await file('../v42/index.html')).split('\n').filter(line=>!line.includes("$('raceButton')")).join('\n'));
});
const versions=fx=>Object.values(fx.points.geometry.attributes).map(attr=>attr.version);
test('V43 no particle updates at idle, during pause or after expiry',()=>{
 const fx=createRideEffects(new THREE.Scene());
 for(let i=0;i<60;i++)fx.update({dt:1/60,active:true});
 assert.deepEqual(versions(fx),[0,0,0,0]);
 fx.trigger('land',0,0,6);fx.update({dt:0});
 assert.deepEqual(versions(fx),[1,1,1,1]);
 assert.equal(fx.update({dt:0}).alive,62);
 assert.deepEqual(versions(fx),[1,1,1,1]);
 fx.update({dt:.016});
 assert.deepEqual(versions(fx),[2,1,2,1]);
 for(let i=0;i<10;i++)fx.update({dt:.1});
 assert.equal(fx.points.visible,false);
 const last=versions(fx);
 fx.update({dt:.05});assert.deepEqual(versions(fx),last);
 fx.trigger('acorn',0,0,6);assert.equal(fx.update({dt:.01}).alive,12);
 assert.deepEqual(versions(fx),last.map(n=>n+1));
 fx.reset();assert.equal(fx.update({dt:.01}).alive,0);assert.equal(fx.points.visible,false);
});
test('V43 matches V42 particle motion and colors across boost, ring wrap, reset and restart',()=>{
 function simulate(create,withPauses=false){
  const fx=create(new THREE.Scene()),out=[];
  let seed=127;
  const random=Math.random;
  try{
   Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   for(let i=0;i<140;i++){
    if(i===90)fx.reset();
    if(i<10 || i===100)fx.trigger(i===100?'hit':'land',1,1,6);
    const step=fx.update({dt:.025,active:true,boosting:i<45});
    // A pause must not damp a particle's velocity at the waterline.
    if(withPauses&&i%8===0)fx.update({dt:0,active:false});
    out.push(step);
    if(step.alive)for(const attr of Object.values(fx.points.geometry.attributes))out.push(attr.array.slice());
   }
  }finally{Math.random=random}
  return out;
 }
 const reference=simulate(oldEffects);
 for(const pauses of [false,true]){
  const actual=simulate(createRideEffects,pauses);
  assert.equal(actual.length,reference.length);
  for(let i=0;i<reference.length;i++)assert.deepEqual(actual[i],reference[i],'particle sample '+i);
 }
});
test('V43 adaptive mirror reuses its plane across passes and restores scene even on failure',()=>{
 const scene=new THREE.Scene(),ocean=new THREE.Group(),spray=new THREE.Points(),hidden=new THREE.Group();
 scene.add(ocean,spray,hidden);hidden.visible=false;
 const camera=new THREE.PerspectiveCamera(54,.5,.1,220);camera.position.set(0,5,16);camera.lookAt(0,0,0);
 const water={uniforms:{}};
 const renderer={isWebGLRenderer:true,rt:null,setRenderTarget(t){this.rt=t},getRenderTarget(){return this.rt},getClearColor(c){c.set(0x121212)},setClearColor(){},clear(){},render(){assert.ok(!ocean.visible&&!spray.visible);if(this.fail)throw Error('test')}};
 const mirror=createWaterReflection(renderer,scene,ocean,water);mirror.resize(390,844);
 for(let i=0;i<135;i++)mirror.update(camera,1/60,true);
 assert.ok(mirror.passes>2);assert.ok(water.uniforms.mirrorMatrix.value.elements.every(Number.isFinite));
 assert.ok(ocean.visible&&spray.visible&&!hidden.visible);assert.equal(renderer.rt,null);
 renderer.fail=true;
 for(let i=0;i<6;i++)mirror.update(camera,1/60,true);
 assert.equal(mirror.active,false);assert.equal(water.uniforms.mirrorStrength.value,0);
 assert.ok(ocean.visible&&spray.visible&&!hidden.visible);assert.equal(renderer.rt,null);
});
