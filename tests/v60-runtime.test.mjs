import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
// Execute the actual inline game module against real Three.js geometry, with
// a minimal DOM and no-op WebGL renderer. No visual or GPU claim is made.
const makeClassList=()=>{const s=new Set();return {add:(...x)=>x.forEach(v=>s.add(v)),remove:(...x)=>x.forEach(v=>s.delete(v)),contains:x=>s.has(x),toggle:(x,force)=>{const on=force===undefined?!s.has(x):force;on?s.add(x):s.delete(x);return on}}};
const noop=()=>{};
let hudWrites=0;
const elements=new Map(),parent={dataset:{}};let focused=null,reloads=0,confirmResult=false;const storage=new Map([['squirrel-splash-best-v31','777']]);
function element(id){
 if(!elements.has(id))elements.set(id,{_text:'',get textContent(){return this._text},set textContent(v){this._text=String(v);hudWrites++},style:{setProperty(k,v){this[k]=v}},classList:makeClassList(),listeners:{},attributes:{},addEventListener(name,fn){this.listeners[name]=fn},click(){this.listeners.click?.()},setAttribute(k,v){this.attributes[k]=v},removeAttribute(k){delete this.attributes[k]},focus(){focused=id},parentElement:parent,offsetWidth:0,inert:false});
 return elements.get(id);
}
globalThis.document={
 getElementById:element,querySelector:element,addEventListener:noop,hidden:false,
 body:{classList:makeClassList(),appendChild:noop},
 createElement(type){return {width:0,height:0,getContext:()=>({clearRect:noop,fillRect:noop,save:noop,restore:noop,beginPath:noop,rect:noop,clip:noop,moveTo:noop,lineTo:noop,closePath:noop,fill:noop,stroke:noop,roundRect:noop,fillText:noop})}}
};
Object.assign(globalThis,{innerWidth:390,innerHeight:844,devicePixelRatio:2,requestAnimationFrame:noop,addEventListener:noop,matchMedia:()=>({matches:false})});
globalThis.location={reload:()=>{reloads++}};globalThis.confirm=()=>confirmResult;globalThis.localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)};
for(const id of ['storyOverlay','mainMenuButton','garageOverlay'])element(id).classList.add('hidden');document.body.classList.add('ready');
const base=new URL('../dist/v60/',import.meta.url);
const html=await readFile(new URL('index.html',base),'utf8');
let source=html.match(/<script type="module">([\s\S]*?)<\/script>/)[1];
source=source.replace("import * as THREE from 'three';",`import * as R from '${new URL('../three.module.js',base).href}';const THREE={...R,WebGLRenderer:class{domElement={};target=null;color=new R.Color();alpha=1;passes=0;setPixelRatio(){}setSize(){}getRenderTarget(){return this.target}setRenderTarget(t){this.target=t}getClearColor(c){return c.copy(this.color)}getClearAlpha(){return this.alpha}setClearColor(c,a){this.color.set(c);this.alpha=a}clear(){}render(s,c){s.updateMatrixWorld();if(this.target)this.passes++}}};`);
source=source.replace(/from '([.][^']+)'/g,(_m,p)=>"from '"+new URL(p,base).href+"'");
source+=`\nexport const run={
 scene,craft,camera,eagle,magnet,reaction,mobileReady,advanceStage:beginTransition,records:()=>progress.snapshot,battle:()=>fight?.state(),arena:()=>arena,sky:()=>flight,schedule:()=>schedule,selectSkyLane:()=>{lastLane.sky=null},spawnTrackSection,collectBonus,createDiveItem,
 courseLevel:n=>{difficulty=n},
 flow:()=>({items:[...diveObjects],line:diveLine,clock:diveVisualClock}),

 reduce:value=>{still.matches=value},
 setEnergy:value=>{energy=value},
 selectLane:(type,lane)=>{lastLane[type]=null;const save=Math.random;
  try{Math.random=()=>lane<0?.12:lane===0?.45:.9;run.prepare(type)}finally{Math.random=save}},

 forceLane:(x)=>{playerX=x;craft.position.x=x},
 approach:type=>{schedule={loop:0,dive:0,loopSpawned:type!=='loop',diveSpawned:type!=='dive'};maybeScheduleSpecial();return pendingSpecial},
 rainbow,waterSpeed,frame,inspect:()=>({worldTravel,boosting,powerTime,special,pendingSpecial,phase,diveVisual,diveField,playerX,surfaceFoam,camera}),
 frameCheck:()=>{
  const target=craft.localToWorld(new THREE.Vector3(0,1.05,0));
  const point=target.clone().project(camera);
  let blocked=false;
  if(special?.group){
   special.group.updateMatrixWorld(true);
   const ray=new THREE.Raycaster(camera.position,target.clone().sub(camera.position).normalize(),0,camera.position.distanceTo(target)-.15);
   blocked=ray.intersectObjects(special.group.children.slice(0,5),true).length>0;
  }
  return {point,blocked};
 },
readInput:()=>({...input}),playerPosition:()=>({x:playerX,y:special?.y}),hud,specialModel,setSpecialStatus,setSpeech,startGame,pauseGame,update,clearObjects,startStory,returnToStory,openStory,closeStory,renderRide,makeObject,collect,collide,resolveLanding,counts,best:id=>storyProgress.best(id),choose:id=>storyMap.choose(id),seek:t=>{elapsed=t;mapTime=t},clearInvulnerability:()=>{invuln=0},protect:()=>{invuln=2},sprayVersion:()=>droplets.version,vortexVersion:()=>diveVisual?.userData.bubbles.instanceMatrix.version,prepare:type=>{schedule={loop:0,dive:0,loopSpawned:type!=='loop',diveSpawned:type!=='dive'};maybeScheduleSpecial();if(!pendingSpecial)throw Error('no pending '+type);pendingSpecial.group.position.z=5.5;playerX=pendingSpecial.x},clearDiveObjects:()=>{for(const o of diveObjects)diveField.remove(o.model);diveObjects=[];diveLine.remaining=Infinity},hitDive:()=>{hitDive(dive)},read:()=>({state,storyOpen,elapsed,mapTime,lives,difficulty,score,energy,acorns,jumps,phase,phaseTime,dive:dive&&{...dive},mission:mission?.id,missionWon,completed:storyProgress.completed,objects:[...objects],counts:{...counts()},invuln})};`;
// Feed the real local gzip files through the game loader in Node.
const savedFetch=globalThis.fetch;
const requests=[];
globalThis.fetch=async url=>{
 requests.push(url.pathname.split('/').pop());return new Response(await readFile(url));
};
const {run}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const animals=()=>requests.filter(item=>item.endsWith('.gz'));
const {prepareAnimals}=await import('../dist/v60/game-models.js');
test('V60 cold menu and genuine map transitions load only the required animals',async()=>{
 assert.deepEqual(animals(),['sammy2.bin.gz']);
 assert.ok(await run.mobileReady);
 run.startGame();
 assert.deepEqual(animals(),['sammy2.bin.gz','shark-a.glb.gz','gator-a.glb.gz']);
 assert.ok((await prepareAnimals(1)).every(Boolean));
 run.update(3.01,4000);
 for(const [stage,added] of [[2,['shark-b.glb.gz','gator-b.glb.gz']],[3,['gator-c.glb.gz']],[4,['shark-d.glb.gz']]]){
  const n=animals().length;
  run.advanceStage();
  assert.deepEqual(animals().slice(n),added);
  assert.ok((await prepareAnimals(stage)).every(Boolean));tick(10);
 }
 run.startGame();assert.equal(animals().length,7);
 assert.equal(new Set(animals()).size,7);
 run.returnToStory();run.closeStory();globalThis.fetch=savedFetch;
});
const tick=(sec)=>{for(let i=0;i<Math.round(sec*20);i++)run.update(.05,10000+i*50)};
function startStory(id){if(run.read().state!=='ready')run.returnToStory();if(!run.read().storyOpen)run.openStory();run.startStory(id);run.update(3.01,4000);run.clearObjects()}
function startSpecial(type){run.prepare(type);run.update(.02,4000);run.renderRide(.016)}
test('A single golden acorn floats in the menu only, including after a return from play',()=>{
 const nuts=run.scene.getObjectsByProperty('name','Goldene Menünuss');
 assert.equal(nuts.length,1);
 const n=nuts[0],water=run.scene.getObjectByName('displacedOcean').material.uniforms.menuNut.value;
 run.renderRide(.016);assert.ok(n.visible);assert.equal(run.craft.visible,false);
 assert.equal(run.read().objects.length,0);assert.ok(water.z>0);
 const start=n.position.clone();run.renderRide(.2);assert.ok(n.position.distanceTo(start)>.01);
 run.reduce(true);run.renderRide(.016);const still=n.position.clone();
 run.renderRide(.2);assert.deepEqual(n.position,still);run.reduce(false);
 run.startGame();run.renderRide(.01);assert.ok(run.craft.visible);assert.equal(n.visible,false);
 assert.equal(water.z,0);assert.equal(run.read().objects.filter(o=>o.type==='acorn').length,7);
 assert.equal(run.read().objects.filter(o=>o.type==='ramp').length,1);
 run.returnToStory();run.closeStory();run.renderRide(.016);
 assert.equal(run.scene.getObjectsByProperty('name','Goldene Menünuss').length,1);
 assert.ok(n.visible&&water.z>0);assert.equal(run.craft.visible,false);
 assert.equal(run.read().objects.length,0);
});
test('V60 menu routes Zombie Run to its own page',()=>{
 element('zombieButton').click();assert.equal(globalThis.location.href,'./zombie.html');
 delete globalThis.location.href;
});
test('Story goals persist across failed runs; level remains locked until exact typed goals',()=>{
 startStory(1);const initial=run.read().counts;assert.equal(initial.brown,0);
 for(let i=0;i<3;i++)run.collect(run.makeObject('acorn',0,6,{tier:'brown'}));
 assert.equal(run.read().counts.brown,3);
 for(let i=0;i<3;i++){run.clearInvulnerability();run.collide(run.makeObject('tnt',0,6))}
 assert.equal(run.read().state,'over');startStory(1);assert.equal(run.read().counts.brown,3);
});
test('Loop automatic trajectory, six rewards, frozen main clock and safe return',()=>{
 startStory(1);startSpecial('loop');assert.equal(run.read().phase,'loop');const before=run.read();
 tick(1.75);assert.equal(run.read().elapsed,before.elapsed);run.renderRide(.016);tick(1.75);
 const after=run.read();assert.equal(after.phase,'regular');assert.equal(after.acorns-before.acorns,6);assert.equal(after.counts.loops-before.counts.loops,1);assert.equal(after.elapsed,before.elapsed);assert.ok(after.invuln>2);
});
test('Deep Dive: instant control + 40 active, temporary hit, exact entry lives and gold bonus',()=>{
 startStory(1);run.clearInvulnerability();run.collide(run.makeObject('tnt',0,6));assert.equal(run.read().lives,2);
 startSpecial('dive');assert.equal(run.read().phase,'dive-entry');tick(2.2);assert.equal(run.read().phase,'dive-active');run.renderRide(.016);
 run.clearDiveObjects();const before=run.read();run.hitDive();assert.equal(run.read().dive.lives,1);
 tick(39.9);assert.equal(run.read().phase,'dive-active');assert.equal(run.read().elapsed,before.elapsed);
 tick(.15);assert.equal(run.read().phase,'dive-exit');assert.equal(run.read().lives,2);assert.equal(run.read().counts.gold-before.counts.gold,15);assert.equal(run.read().counts.diveSuccesses-before.counts.diveSuccesses,1);
 tick(2.05);assert.equal(run.read().phase,'regular');assert.ok(run.read().invuln>2);assert.equal(run.read().lives,2);
});
test('Fatal Deep Dive loses all temporary lives but restores main lives without bonus',()=>{
 startStory(1);run.clearInvulnerability();run.collide(run.makeObject('tnt',0,6));run.clearInvulnerability();run.collide(run.makeObject('tnt',0,6));assert.equal(run.read().lives,1);
 startSpecial('dive');tick(2.2);run.clearDiveObjects();const before=run.read();run.hitDive();run.update(.05,9000);assert.equal(run.read().phase,'dive-exit');assert.equal(run.read().counts.gold,before.counts.gold);assert.equal(run.read().counts.diveAttempts,before.counts.diveAttempts+1);
 tick(2.05);assert.equal(run.read().lives,1);assert.equal(run.read().phase,'regular');
});
test('After 90 seconds of free play in the Everglades the king replaces normal objects',()=>{
 run.returnToStory();run.closeStory();run.startGame();run.update(3.01,5000);
 run.courseLevel(3);run.seek(90);run.update(.05,5000);
 assert.equal(run.read().phase,'boss');assert.equal(run.battle().boss,'king');
 assert.equal(run.read().difficulty,3);assert.equal(run.read().objects.length,0);run.renderRide(.016);
});

test('V60: cached special model geometry, independent children and instance transforms',()=>{
 for(const type of ['loop','dive','jellyfish']){
  const a=run.specialModel(type),b=run.specialModel(type);assert.notEqual(a,b);assert.equal(a.children.length,b.children.length);
  assert.notEqual(a.children[0],b.children[0]);assert.equal(a.children[0].geometry,b.children[0].geometry);
  a.position.x=9;a.remove(a.children[0]);assert.equal(b.position.x,0);assert.notEqual(a.children.length,b.children.length);
 }
});
test('V60: unchanged HUD and special text generate no further text mutations',()=>{
 run.hud();run.setSpecialStatus('Deep Dive · 40 s');run.setSpeech('Luft');
 const writes=hudWrites;run.hud();run.setSpecialStatus('Deep Dive · 40 s');run.setSpeech('Luft');assert.equal(hudWrites,writes);
 run.setSpecialStatus('Deep Dive · 39 s');assert.equal(hudWrites,writes+1);
});
test('V60: spray array uploads only on actual writes, not paused frames',()=>{
 run.startGame();run.update(3.01,4000);run.renderRide(.016);const active=run.sprayVersion();
 run.renderRide(.016);assert.equal(run.sprayVersion(),active+1);
 run.pauseGame();const paused=run.sprayVersion();run.renderRide(.016);run.renderRide(.016);assert.equal(run.sprayVersion(),paused);run.pauseGame();
});
test('V60: vortex bubble buffer updates only once per changed animation time, pauses intact',()=>{
 run.startGame();run.update(3.01,4000);startSpecial('dive');tick(2.25);assert.equal(run.read().phase,'dive-active');const initial=run.vortexVersion();
 tick(.25);assert.equal(run.vortexVersion(),initial);run.renderRide(.016);assert.equal(run.vortexVersion(),initial+1);run.renderRide(.016);assert.equal(run.vortexVersion(),initial+1);
 run.pauseGame();const state=run.read();tick(2);run.renderRide(.016);assert.equal(run.vortexVersion(),initial+1);assert.equal(run.read().phaseTime,state.phaseTime);run.pauseGame();
});
test('V60: previously active protection indicator reappears correctly after loop',()=>{
 run.startGame();run.update(3.01,4000);run.protect();run.renderRide(.016);assert.ok(document.body.classList.contains('invulnerable'));
 startSpecial('loop');assert.ok(!document.body.classList.contains('invulnerable'));tick(3.5);assert.equal(run.read().phase,'regular');assert.ok(run.read().invuln>2);run.renderRide(.016);assert.ok(document.body.classList.contains('invulnerable'));
});

function pointer(id,type,pointerId,clientX=100,clientY=100){element(id).listeners[type]?.({pointerId,clientX,clientY,pointerType:'touch',button:0,preventDefault(){}})}
test('V60: free-play continuous drag steering, independent boost, pause resets and no direction buttons',()=>{
 run.startGame();run.update(3.01,4000);run.clearObjects();const origin=run.playerPosition().x;
 pointer('steerSurface','pointerdown',20,200,400);run.update(.05,5000);assert.equal(run.playerPosition().x,origin);
 pointer('steerSurface','pointermove',20,245,400);pointer('boost','pointerdown',21,10,700);
 const energy=run.read().energy;run.update(.1,5100);assert.ok(run.playerPosition().x>origin);assert.ok(run.read().energy<energy);
 const x=run.playerPosition().x;run.update(.1,5200);assert.ok(run.playerPosition().x>x,'held direction keeps steering without swiping');
 pointer('boost','pointerup',21);assert.equal(run.readInput().boost,false);assert.equal(run.readInput().right,1);
 run.pauseGame();assert.equal(run.readInput().right,0);assert.equal(run.readInput().boost,false);
 run.pauseGame();pointer('steerSurface','pointermove',20,260,400);assert.equal(run.readInput().right,0);
 assert.ok(!/<button[^>]+id="(?:left|right|up|down)"/.test(html));assert.ok(/id="steerSurface"/.test(html));assert.ok(/id="pause"[^>]+aria-label="Pause"/.test(html));
});
test('V60: one held pointer steers the ramp, flight, active dive and resurfacing without a second touch',()=>{
 startStory(1);
 pointer('steerSurface','pointerdown',30,180,280);pointer('steerSurface','pointermove',30,130,220);
 assert.equal(run.readInput().up,0);assert.equal(run.readInput().left,1);
 pointer('boost','pointerdown',33);assert.ok(run.readInput().boost);
 startSpecial('dive');assert.equal(run.readInput().boost,false);
 const x=run.craft.position.x;
 run.update(.04,5000);assert.ok(run.craft.position.x<x);
 assert.ok(!document.body.classList.contains('autoride'));
 pointer('steerSurface','pointermove',30,188,140);assert.ok(run.readInput().up>.8);
 run.update(.06,5060);assert.ok(run.playerPosition().y>0);
 tick(2.1);assert.equal(run.read().phase,'dive-active');assert.ok(run.readInput().up>.8);
 run.clearDiveObjects();const before=run.playerPosition().y;
 pointer('steerSurface','pointermove',30,188,280);run.update(.05,7100);
 assert.ok(run.playerPosition().y<before);
 pointer('steerSurface','pointermove',30,240,280);
 for(let i=0;i<3;i++){run.hitDive();tick(i<2?2.05:.05)}
 assert.equal(run.read().phase,'dive-exit');assert.equal(run.readInput().up,0);
 assert.ok(run.readInput().right>0);
 tick(2);assert.equal(run.read().phase,'regular');assert.ok(run.readInput().right>0);
 assert.equal(run.readInput().boost,false);
 pointer('steerSurface','pointercancel',30);assert.equal(run.readInput().right,0);
});
function free(){
 if(run.read().mission)run.returnToStory();
 if(run.read().storyOpen)run.closeStory();
 run.startGame();run.update(3.01,4000);run.clearObjects();
}
function setView(aspect){run.camera.aspect=aspect;run.camera.updateProjectionMatrix()}
test('Camera projection of the rider and track occlusion on phone and landscape layouts',t=>{
 t.after(()=>{setView(390/844);run.reduce(false)});
 for(const [aspect,reduced] of [[390/844,false],[844/390,false],[375/900,true]])for(const type of ['loop','dive']){
  setView(aspect);run.reduce(reduced);
  for(const lane of [-3.8,0,3.8]){
   free();run.selectLane(type,lane);run.update(.02,4000);
   assert.equal(run.inspect().playerX,lane);
   const x=run.inspect().playerX;
   const occlusion=[],offscreen=[];let maxX=0,maxY=0;
   for(let j=1;j<=(type==='loop'?210:136);j++){
    run.update(1/60,5000+j*1000/60);run.renderRide(1/60);
    const {point,blocked}=run.frameCheck();
    if(blocked)occlusion.push(j);
    maxX=Math.max(maxX,Math.abs(point.x));maxY=Math.max(maxY,Math.abs(point.y));
    if(!Number.isFinite(point.z)||Math.abs(point.z)>1||Math.abs(point.x)>.92||Math.abs(point.y)>.9)offscreen.push(j);
   }
   const context=[aspect,type,x,maxX,maxY].join(' ');
   assert.deepEqual(offscreen,[],context);
   assert.deepEqual(occlusion,[],context);
  }
 }
});
test('Announcement, approach and missed ramps preserve live course objects and ongoing spawns',()=>{
 for(const type of ['loop','dive']){
  free();
  const items=['shark','tnt','ramp','acorn','buoy','alligator','bonus','kraken'].map((kind,i)=>run.makeObject(kind,0,-106-i,{bonusType:'shield'}));
  const pending=run.approach(type);
  assert.deepEqual(run.read().objects,items);
  const side=pending.x<0?'links':pending.x>0?'rechts':'Mitte';
  assert.ok(element('specialStatus').textContent.includes(side));
  run.forceLane(pending.x>0?-5.2:5.2);
  tick(7.2);
  assert.ok(run.inspect().pendingSpecial);
  assert.ok(run.read().objects.length>items.length);
  for(const item of items){
   assert.ok(item.group.visible&&item.group.parent===run.scene);
   assert.ok(item.group.position.z>item.z+100);
  }
  tick(.5);assert.equal(run.inspect().pendingSpecial,null);
  assert.equal(run.read().phase,'regular');
  for(const item of items)assert.ok(item.group.parent===run.scene);
  assert.equal(pending.group.parent,run.scene);
  tick(1.7);assert.equal(pending.group.parent,null);
 }
});
test('Live course keeps animating at entry, under the water and after landing without ghost hits',()=>{
 for(const type of ['loop','dive']){
  free();
  const marker=run.makeObject('shark',-3.8,-140);
  const ramp=run.makeObject('ramp',0,-122);
  const p=run.approach(type);run.forceLane(p.x);
  tick(7.45);assert.equal(run.read().phase,type==='loop'?'loop':'dive-entry');
  const z=marker.group.position.z;
  run.makeObject('tnt',p.x,5.9);const lives=run.read().lives;
  tick(.35);run.renderRide(.016);
  assert.ok(marker.group.position.z>z);assert.equal(run.read().lives,lives);
  assert.ok(ramp.group.parent===run.scene);assert.ok(marker.group.parent===run.scene);
  if(type==='dive'){
   tick(2);run.renderRide(.016);assert.equal(run.read().phase,'dive-active');
   assert.ok(run.camera.position.y<0&&run.craft.position.y<0);
   const overhead=run.makeObject('buoy',1.8,-32);
   tick(4);run.renderRide(.016);
   assert.equal(run.read().phase,'dive-active');assert.ok(overhead.group.visible);
   assert.equal(overhead.group.parent,run.scene);assert.ok(overhead.group.position.z>-32);
   run.clearDiveObjects();for(let i=0;i<3;i++){run.hitDive();tick(2.1)}
   assert.equal(overhead.group.parent,run.scene);
  }else{
   tick(3.2);
   assert.ok(marker.group.visible&&marker.group.parent===run.scene);
  }
  assert.equal(run.read().phase,'regular');assert.equal(run.read().lives,lives);
  assert.ok(run.read().objects.length>0);
 }
});
test('Extended loop, upward kick, untaxed boost, speed and recovery timer',()=>{
 free();run.setEnergy(0);startSpecial('loop');
 const e=run.read().energy+22; // Six fixed loop pickups restore 3×5 + 2×3 + 1.
 tick(2.15);assert.ok(!run.inspect().special.kicked);
 tick(.05);assert.equal(run.inspect().special.kicked,true);
 tick(.75);assert.ok(run.craft.position.y>8);
 tick(.50);assert.equal(run.read().phase,'loop');
 tick(.05);assert.equal(run.read().phase,'regular');
 assert.equal(run.inspect().powerTime,1.5);assert.equal(run.read().energy,e);
 const travel=run.inspect().worldTravel;
 run.pauseGame();tick(.4);assert.equal(run.inspect().powerTime,1.5);run.pauseGame();
 tick(1.5);assert.ok(Math.abs(run.inspect().worldTravel-travel-42)<.001);assert.equal(run.read().energy,e);
 tick(.05);assert.ok(!run.inspect().boosting);assert.ok(run.read().energy>e);
 free();assert.equal(run.inspect().powerTime,0);
});
test('Deep Dive: accelerate, rise, point down, splash and glide into the live vortex',()=>{
 free();run.setEnergy(0);startSpecial('dive');
 const z=run.inspect().worldTravel;
 tick(.15);const first=run.inspect().worldTravel-z;tick(.15);
 assert.ok(run.inspect().worldTravel-z>first*2);assert.ok(run.craft.rotation.x>0);
 tick(.5);assert.ok(run.craft.position.y>7);
 tick(.55);assert.ok(run.craft.position.y>0);assert.ok(run.craft.rotation.x<-.6);
 tick(.1);run.renderRide(.016);assert.ok(run.craft.position.y<0);
 const view=run.inspect();assert.ok(view.diveVisual&&view.surfaceFoam.parent===run.scene);
 assert.ok(view.surfaceFoam.userData.vortexUniforms.intensity.value>.8);
 const time=view.diveVisual.userData.vortexUniforms.time.value;
 run.pauseGame();tick(.6);run.renderRide(.016);assert.equal(view.diveVisual.userData.vortexUniforms.time.value,time);
 run.pauseGame();tick(.75);run.renderRide(.016);assert.ok(run.camera.position.y<0);
 assert.equal(run.read().acorns,1);assert.ok(run.read().energy>=1);assert.equal(run.read().phase,'dive-active');
 assert.equal(view.surfaceFoam.parent,null);assert.ok(view.diveVisual.userData.vortexUniforms.time.value>time);
 free();assert.equal(view.diveField.parent,null);assert.equal(run.inspect().diveVisual,null);
});
test('V60: at the first playable frame there is no pickup exclusion time or minimum radius',()=>{
 free();startSpecial('dive');tick(2.2);
 assert.equal(run.read().phase,'dive-active');assert.equal(run.read().acorns,1);
 assert.equal(run.read().dive.elapsed,0);run.clearDiveObjects();
 const count=run.read().acorns;
 run.createDiveItem('acorn',.71,true);run.update(1/60,0);
 assert.equal(run.read().acorns,count+1);
 pointer('steerSurface','pointerdown',60,145,470);pointer('steerSurface','pointermove',60,195,390);
 const start=run.playerPosition();run.update(1/60,16);
 const next=run.playerPosition();assert.ok(next.x>start.x&&next.y>start.y);
 run.pauseGame();const paused=run.playerPosition();tick(.6);
 assert.deepEqual(run.playerPosition(),paused);
 run.pauseGame();tick(.15);assert.deepEqual(run.playerPosition(),paused);
});
test('V60: the complete 40-second dive keeps a single ordered, spaced line at every difficulty',()=>{
 for(const level of [1,2,3,4]){
  free();run.courseLevel(level);startSpecial('dive');tick(2.2);
  const old=new Map();let total=0;
  for(let i=0;i<1000;i++){
   const {items,clock,line}=run.flow();assert.ok(items.length>=(clock<1?0:1)&&items.length<=5);
   for(let j=0;j<items.length;j++){
    const o=items[j],v=o.model.position,r=Math.hypot(v.x,v.y);
    assert.ok(r<=6.151&&r>=0);
    if(old.has(o))assert.ok(r>old.get(o));else total++;
    old.set(o,r);
    assert.ok(Math.abs(v.x-r*Math.cos(line.heading+.275*r+.20*clock))<1e-5);
    if(level===3)assert.ok(['acorn','snake','alligator','tnt'].includes(o.type));
    if(j){
     const prev=items[j-1],min=o.type==='acorn'&&prev.type==='acorn'?1.479:2.519;
     assert.ok(prev.radius-o.radius>min);
     assert.ok(v.distanceTo(prev.model.position)>min);
    }
   }
   run.update(.04,i*40);
  }
  assert.ok(total>60);
  assert.equal(run.read().phase,'dive-exit');assert.equal(run.read().lives,3);
  assert.equal(run.read().acorns,16,'first pickup + 15 bonus, no automatic collection of the remainder');
 }
});
test('V60: Everglades surface spawns use the snake mesh and real collisions, no shark fallback',()=>{
 free();run.courseLevel(3);
 const snake=run.makeObject('shark',0,5.6,{speed:.5,phase:0,range:0});
 assert.equal(snake.type,'snake');assert.ok(snake.group.getObjectByName('Snake head'));
 run.update(.02,6000);assert.equal(run.read().lives,2);run.update(.03,6030);assert.equal(run.read().lives,2);
 assert.ok(element('hitToast').textContent.includes('WASSERSCHLANGE'));
 const seen=new Set(),save=Math.random;let seed=201;
 try{
  Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<70;i++){
   run.clearObjects();run.spawnTrackSection();
   for(const o of run.read().objects)seen.add(o.type);
  }
 }finally{Math.random=save}
 assert.ok(seen.has('alligator')&&seen.has('snake')&&!seen.has('shark'));
 run.clearObjects();startSpecial('dive');tick(2.2);run.clearDiveObjects();
 run.createDiveItem('snake',4);run.update(.02,60);run.renderRide(.016);
 assert.ok(run.flow().items[0].model.getObjectByName('Serpentine body'));
});
test('V60: collecting the double acorn and turtle applies the original capped rewards',()=>{
 free();run.collide(run.makeObject('tnt',0,5.9));assert.equal(run.read().lives,2);
 const heart=run.makeObject('bonus',0,5.8,{bonusType:'heart'});
 assert.ok(heart.group.getObjectByName('Two fused acorns'));
 run.update(.02,0);assert.equal(heart.group.parent,null);assert.equal(run.read().lives,3);
 run.setEnergy(0);const turtle=run.makeObject('bonus',0,5.8,{bonusType:'energy'});
 assert.ok(turtle.group.getObjectByName('Shell lightning'));
 run.update(.02,20);assert.equal(turtle.group.parent,null);assert.equal(run.read().energy,40.4);
});

// Construct an actual scheduled encounter. All steering remains in the
// production input handlers, including the handoff from water to flight.
function approachTunnel(lane=0){
 free();
 run.schedule().loopSpawned=true;
 run.seek(26.98);
 const save=Math.random;
 try{
  run.selectSkyLane(lane);Math.random=()=>lane<0?.12:lane===0?.45:.9;
  run.update(.02,0);
 }finally{Math.random=save}
 const p=run.inspect().pendingSpecial;
 assert.equal(p?.type,'sky');assert.equal(p.x,lane);
 return p;
}
function enterTunnel(lane=0){
 const p=approachTunnel(lane);
 p.group.position.z=5.52;run.forceLane(lane);run.update(.02,20);
 assert.equal(run.read().phase,'sky-launch');return p;
}
test('Rocket tunnel appears once at 27 s on the first free map, can be missed, then Dive preview at 36',()=>{
 free();run.schedule().loopSpawned=true;run.seek(26.94);run.update(.05,0);
 assert.equal(run.inspect().pendingSpecial,null);
 const p=approachTunnel(-3.8);run.forceLane(3.8);
 assert.equal(p.group.name,'Rocket tunnel');
 assert.ok(p.group.position.z< -83);run.protect();tick(6.65);
 assert.equal(run.read().phase,'regular');assert.equal(run.inspect().pendingSpecial,null);
 assert.ok(run.schedule().skySpawned);
 run.seek(35.99);run.update(.02,0);assert.equal(run.inspect().pendingSpecial.type,'dive');
 for(let i=2;i<=4;i++){
  free();run.courseLevel(i);run.schedule().loopSpawned=true;run.seek(29.98);tick(1.0);assert.equal(run.inspect().pendingSpecial,null);
 }
 startStory(1);run.schedule().loopSpawned=true;run.seek(29.98);tick(1);
 assert.equal(run.inspect().pendingSpecial,null);assert.equal(run.schedule().skySpawned,false);
});
test('Flight gives 40 playing seconds independent of ascent, pause and splashdown',()=>{
 const tunnel=enterTunnel(),before=run.read();tick(.30);assert.ok(run.craft.position.y<.10);
 tick(.75);assert.ok(run.craft.position.y>5&&run.craft.rotation.x>.6);tick(1.05);
 assert.equal(run.read().phase,'sky-active');assert.equal(run.read().phaseTime,0);
 assert.equal(run.craft.position.y,51);assert.equal(run.sky().items.length,7);
 assert.equal(tunnel.group,null);const {jets,group,field}=run.sky();
 assert.equal(jets.parent,run.craft);assert.equal(group.parent,run.scene);
 const parts=field.children.filter(m=>m.isInstancedMesh);assert.equal(parts.length,5);
 assert.ok(parts.every(m=>m.count===7));
 assert.equal(new Set(run.sky().items.map(o=>o.cell)).size,7);
 tick(7.5);run.pauseGame();tick(3.1);run.renderRide(.05);
 assert.ok(Math.abs(run.read().phaseTime-7.5)<.00001);
 run.pauseGame();tick(32.45);assert.equal(run.read().phase,'sky-active');
 tick(.05);assert.equal(run.read().phase,'sky-return');assert.equal(field.visible,false);
 assert.equal(run.read().acorns,before.acorns);
 tick(.95);assert.ok(run.craft.position.y<40&&run.craft.position.y>10&&run.craft.rotation.x<-.3);
 tick(.90);assert.equal(run.read().phase,'regular');assert.ok(run.craft.position.y<.1);
 assert.equal(run.read().mapTime,before.mapTime);assert.equal(run.read().elapsed,before.elapsed);
 assert.ok(run.read().invuln>=2.49);assert.equal(jets.parent,null);assert.equal(group.parent,null);
 assert.equal(run.read().lives,before.lives);
 run.seek(35.99);run.update(.02,0);assert.equal(run.inspect().pendingSpecial.type,'dive');
});
test('Steer continuously into sky, pick up a target by touch, continue sideways on return, clean up on restart',()=>{
 const p=approachTunnel();p.group.position.z=5.52;run.forceLane(0);
 pointer('steerSurface','pointerdown',77,190,360);
 pointer('steerSurface','pointermove',77,220,360);
 run.update(.02,0);assert.ok(run.readInput().right>0);
 pointer('steerSurface','pointermove',77,190,360);tick(2.1);
 const first=run.sky().items.find(q=>q.model.visible),dest=first.model.position.clone(),oldCell=first.cell;
 const before=run.read();
 pointer('steerSurface','pointermove',77,190+dest.x*42/dest.length(),360-dest.y*42/dest.length());
 for(let i=0;i<60&&first.model.visible;i++)run.update(.025,40+i*25);
 assert.equal(first.model.visible,false);assert.ok(run.read().acorns>before.acorns);assert.ok(run.read().score>before.score);
 pointer('steerSurface','pointerup',77);tick(.65);
 assert.ok(first.model.visible);assert.notEqual(oldCell,first.cell);
 pointer('steerSurface','pointerdown',78,130,320);pointer('steerSurface','pointermove',78,178,278);
 tick(.1);assert.ok(run.readInput().right>0&&run.readInput().up>0);
 for(let i=0;i<810&&run.read().phase==='sky-active';i++)run.update(.05,200);
 assert.equal(run.read().phase,'sky-return');assert.equal(run.readInput().up,0);
 tick(1.85);assert.equal(run.read().phase,'regular');assert.ok(run.readInput().right>0);
 assert.ok(Math.abs(run.inspect().playerX)<=5.3);
 pointer('steerSurface','pointerup',78);
 enterTunnel();tick(2.1);free();assert.equal(run.sky().group.parent,null);assert.equal(run.sky().jets.parent,null);
});
test('Flight camera follows all entry lanes and keeps every pickup within the field in portrait and landscape',t=>{
 t.after(()=>{setView(390/844);run.reduce(false)});
 for(const [aspect,reduced] of [[390/844,false],[844/390,false],[375/900,true]]){
  setView(aspect);run.reduce(reduced);
  for(const lane of [-3.8,0,3.8]){
   enterTunnel(lane);
   for(let i=1;i<=126;i++){
    run.update(1/60,i);run.renderRide(1/60);
    const {point}=run.frameCheck();
    assert.ok(Math.abs(point.x)<.95&&Math.abs(point.y)<.91&&Math.abs(point.z)<1,JSON.stringify([point,aspect,lane,i]));
   }
   assert.equal(run.read().phase,'sky-active');
   run.scene.updateMatrixWorld(true);
   for(const {model} of run.sky().items){
    const p=model.getWorldPosition(model.position.clone()).project(run.camera);
    assert.ok(Math.abs(p.x)<.9&&p.y<.41&&p.y>-.84&&p.z<1,JSON.stringify(p));
   }
   pointer('steerSurface','pointerdown',11,150,300);pointer('steerSurface','pointermove',11,100,390);
   tick(40);assert.equal(run.read().phase,'sky-return');
   for(let i=0;i<110;i++){
    run.update(1/60,i);run.renderRide(1/60);
    const {point}=run.frameCheck();
    assert.ok(Math.abs(point.x)<.98&&Math.abs(point.y)<.97&&Math.abs(point.z)<1,JSON.stringify([point,aspect,lane,i]));
   }
   pointer('steerSurface','pointerup',11);
  }
 }
});
test('Swimming turtle follows the water instead of hovering over the heart lane',()=>{
 free();
 const turtle=run.makeObject('bonus',0,-32,{bonusType:'energy',phase:.1});
 const heart=run.makeObject('bonus',0,-29,{bonusType:'heart',phase:.1});
 const o=turtle.group,head=o.getObjectByName('Hatchling head');
 const origin=head.position.y;
 tick(.50);assert.ok(Math.abs(o.position.y)<.4);assert.ok(Math.abs(o.position.x)>.1);
 assert.ok(heart.group.position.y>1);assert.ok(o.getObjectByName('acornRipple'));
 assert.notEqual(origin,head.position.y);
 assert.ok(o.getObjectByName('paddleR').rotation.y!==0);assert.ok(o.getObjectByName('footL').rotation.x!==0);
});
test('The displayed flight countdown ignores pause and the normal HUD resumes after landing',()=>{
 free();enterTunnel();const elapsedBefore=run.read().elapsed;tick(2.1);run.renderRide(.025);
 assert.equal(element('seconds').textContent,'40');assert.ok(document.body.classList.contains('flying'));
 tick(8.15);run.renderRide(.025);assert.equal(element('seconds').textContent,'32');
 run.pauseGame();tick(3.35);run.renderRide(.025);assert.equal(element('seconds').textContent,'32');
 run.pauseGame();tick(31.85);tick(1.85);run.renderRide(.025);
 assert.equal(run.read().elapsed,elapsedBefore);assert.equal(element('seconds').textContent,String(Math.floor(elapsedBefore)));assert.ok(!document.body.classList.contains('flying'));
});
test('Flight target collection is contact based and remains possible across orientation changes',t=>{
 t.after(()=>setView(390/844));
 enterTunnel(-3.8);tick(2.1);
 const first=run.read(),u=run.sky();
 const totals=[];
 for(let frame=0;frame<1200;frame++){
  if(frame===75)setView(844/390);
  if(frame===180)setView(375/890);
  const x=run.craft.position.x,y=run.craft.position.y-51;
  const targets=u.items.filter(q=>q.model.visible).map(q=>q.model.position);
  targets.sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y));
  if(targets.length){
   const [q]=targets,dx=q.x-x,dy=q.y-y,d=Math.hypot(dx,dy)||1;
   pointer('steerSurface','pointerdown',99,140,302);
   pointer('steerSurface','pointermove',99,140+dx/d*42,302-dy/d*42);
  }
  run.update(1/30,3000+frame*33);pointer('steerSurface','pointerup',99);
  totals.push(u.caught);
  assert.equal(first.acorns+u.caught+(u.chase.won?50:0),run.read().acorns);
  assert.equal(first.lives,run.read().lives);
  assert.equal(run.read().mapTime,first.mapTime);
 }
 assert.equal(run.read().phase,'sky-return');assert.ok(u.caught>10);
 assert.ok(totals[400]>totals[100]);
});

test('Surface magnet pulls all nearby tiers and aerial nuts once, excludes other items, stops after three playing seconds',()=>{
 free();
 const outside=run.makeObject('acorn',5.2,-1,{tier:'brown'});
 const avoid=run.makeObject('bonus',4,4,{bonusType:'heart'});
 const magnet=run.makeObject('bonus',0,5.75,{bonusType:'magnet'});
 assert.ok(magnet.group.getObjectByName('Acorn magnet'));
 const start=run.read();
 for(const [tier,x] of [['brown',-3.8],['silver',3.8],['gold',5.1]])run.makeObject('acorn',x,5,{tier,airborne:tier==='gold'});
 run.update(.02,0);
 assert.equal(run.magnet.remaining,3);assert.equal(run.magnet.flying,3);assert.equal(run.read().acorns,start.acorns+3);
 assert.ok(run.read().objects.includes(outside)&&run.read().objects.includes(avoid));
 assert.ok(element('magnetTime').textContent.includes('3,0'));
 run.pauseGame();tick(5);assert.equal(run.magnet.remaining,3);run.pauseGame();
 tick(.35);assert.equal(run.magnet.flying,0);assert.equal(run.read().acorns,start.acorns+4);
 run.clearObjects();tick(2.6);assert.ok(run.magnet.remaining>0);tick(.05);assert.equal(run.magnet.remaining,0);
 const wait=run.makeObject('acorn',3.8,5.70,{tier:'gold'});tick(.05);
 assert.ok(run.read().objects.includes(wait));assert.equal(run.read().acorns,start.acorns+4);
 assert.equal(element('magnetTime').textContent,'');
});
test('Magnet refreshes instead of stacking, only counts water time and resets on restart',()=>{
 free();run.reduce(true);
 const get=()=>{run.makeObject('bonus',0,5.85,{bonusType:'magnet'});tick(.05)};
 get();tick(.6);get();assert.equal(run.magnet.remaining,3);
 run.makeObject('acorn',5,5,{tier:'gold'});tick(.05);assert.equal(run.magnet.flying,0);assert.equal(run.read().acorns,1);
 const left=run.magnet.remaining;startSpecial('loop');tick(3.5);assert.equal(run.magnet.remaining,left);
 tick(.1);assert.ok(run.magnet.remaining<left);free();assert.equal(run.magnet.remaining,0);run.reduce(false);
});
test('No aliens on any shoreline, menu UFO stays out of the ride',async()=>{
 const visuals=await readFile(new URL('special-visuals.js',base),'utf8');
 assert.doesNotMatch(html+visuals,/createAlien|Alien Easter Egg|alienGreen/);
 assert.equal(run.scene.getObjectByName('Alien Easter Egg | Squirrel Splash'),undefined);
 free();run.renderRide(.016);
 assert.equal(run.scene.getObjectByName('UFO Easter Egg | Squirrel Splash').visible,false);
});
test('Bird and shadow are on screen throughout the extra second, and pause freezes the approach',t=>{
 t.after(()=>{setView(390/844);run.reduce(false)});
 for(const [aspect,x,reduced] of [[390/844,0,false],[375/915,5.3,false],[430/864,-5.3,true],[844/390,0,false]]){
  setView(aspect);run.reduce(reduced);free();run.forceLane(x);
  run.seek(run.eagle.plan[0]-.1);tick(.05);assert.equal(run.eagle.bird.visible,false);
  tick(.05);assert.equal(element('eagleCall').textContent,'Adler im Anflug');
  assert.equal(element('eagleCall').classList.contains('danger'),false);
  for(let f=0;f<20;f++){
   run.renderRide(.05);run.camera.updateMatrixWorld(true);
   for(const o of [run.eagle.bird,run.eagle.shadow]){
    assert.ok(o.visible);const pt=o.position.clone().project(run.camera);
    assert.ok(Math.abs(pt.x)<1&&Math.abs(pt.y)<1&&Math.abs(pt.z)<1);
   }
   if(f===8){run.pauseGame();tick(3);run.pauseGame()}
   tick(.05);
  }
  tick(1.6);assert.equal(run.eagle.mode,'follow');
  tick(.05);assert.equal(run.eagle.mode,'strike');assert.equal(run.eagle.remaining,1);
 }
});
function warn(){
 free();run.seek(run.eagle.plan[0]);tick(.05);assert.equal(run.eagle.mode,'follow');
 assert.ok(run.eagle.bird.visible&&run.eagle.shadow.visible);
 tick(2.6);assert.equal(run.eagle.mode,'follow');tick(.05);
 assert.equal(run.eagle.mode,'strike');assert.equal(run.eagle.remaining,1);
 assert.ok(element('eagleCall').classList.contains('danger'));
}
test('Eagle warning stays for one active second, costs one life on a miss, never repeats a hit',()=>{
 warn();tick(.55);run.pauseGame();tick(3.2);run.pauseGame();tick(.4);
 assert.equal(run.read().lives,3);assert.equal(run.eagle.mode,'strike');tick(.05);
 assert.equal(run.read().lives,2);assert.equal(run.eagle.mode,'leave');assert.equal(run.eagle.shadow.visible,false);
 assert.match(element('hitToast').textContent,/ADLER/);tick(1);assert.equal(run.read().lives,2);
});
test('A short boost or a touch steer to either side dodges the locked strike',()=>{
 for(const dir of [-1,1,0]){
  warn();tick(.5);const origin=run.eagle.target;
  if(dir){
   pointer('steerSurface','pointerdown',77,120,350);
   pointer('steerSurface','pointermove',77,120+dir*56,350);tick(.4);
   pointer('steerSurface','pointerup',77);
   assert.ok((run.playerPosition().x-origin)*dir>1.24);assert.equal(run.eagle.target,origin);
  }else{
   pointer('boost','pointerdown',78,10,700);tick(.05);pointer('boost','pointerup',78);tick(.35);
   assert.equal(run.inspect().boosting,false);
  }
  tick(.1);assert.equal(run.eagle.result,'dodge');assert.equal(run.read().lives,3);
  assert.match(element('eagleCall').textContent,/Ausgewichen/);
 }
});
test('A real touch-only flight can catch the prize once in portrait and landscape, gain exactly 50 and land safely',t=>{
 t.after(()=>setView(390/844));
 for(const aspect of [390/844,844/390]){
  setView(aspect);enterTunnel();tick(2.1);
  const first=run.read(),u=run.sky(),c=u.chase;
  assert.ok(!c.won&&c.charge===0);
  let frame=0;
  while(run.read().phase==='sky-active'&&frame++<801){
   const x=run.craft.position.x,y=run.craft.position.y-51;
   const targets=u.items.filter(q=>q.model.visible).map(q=>q.model.position);
   targets.sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y));
   const q=c.charge===6?c.target.position:targets[0];
   if(q){
    const dx=q.x-x,dy=q.y-y,d=Math.hypot(dx,dy)||1;
    pointer('steerSurface','pointerdown',94,140,302);
    pointer('steerSurface','pointermove',94,140+dx/d*50,302-dy/d*50);
   }
   run.update(.05,frame*50);pointer('steerSurface','pointerup',94);
   assert.equal(run.read().acorns,first.acorns+u.caught+(c.won?50:0));assert.equal(run.read().lives,first.lives);
   if(c.won)assert.ok(frame>=720);
  }
  assert.equal(c.won,true);assert.equal(run.read().phase,'sky-return');
  tick(1.85);assert.equal(run.read().phase,'regular');assert.equal(run.read().lives,first.lives);
  assert.equal(run.read().acorns,first.acorns+u.caught+50);
 }
});

test('One continuous touch can link all 16 centres and reach the golden acorn on a phone',t=>{
 t.after(()=>setView(390/844));
 for(const aspect of [320/700,390/844,844/390]){
  setView(aspect);enterTunnel();tick(2.1);
  const c=run.sky().chase,hearts=run.read().lives;
  const x=150,y=180;
  pointer('steerSurface','pointerdown',95,x,y);
  let passed=0;
  for(let i=1;i<=1200;i++){
   // Aim from the visible gate only. Keep the same finger on the screen.
   const p=c.passed<16?c.ring.position:c.target.position;
   const dx=p.x-run.craft.position.x,dy=p.y+51-run.craft.position.y;
   const scale=42/Math.max(1.3,Math.hypot(dx,dy));
   pointer('steerSurface','pointermove',95,x+dx*scale,y-dy*scale);
   run.update(1/30,i*1000/30);
   if(passed<c.passed){passed++;assert.ok(c.perfect);assert.equal(c.chain,passed)}
  }
  pointer('steerSurface','pointerup',95);
  assert.equal(passed,16);assert.equal(c.best,16);assert.equal(c.won,true);
  assert.equal(run.read().lives,hearts);assert.equal(run.read().phase,'sky-return');
  tick(1.85);assert.equal(run.read().phase,'regular');
 }
});

function enterFight(){
 free();run.seek(89.98);run.update(.02,0);
 assert.equal(run.read().phase,'boss');assert.equal(run.read().difficulty,1);
}
test('Only the first free map switches to an empty field and the enlarged original shark, carrying over the current hearts',()=>{
 free();run.seek(89.9);run.collide(run.makeObject('tnt',0,6));
 run.makeObject('acorn',3,1);run.makeObject('bonus',5,0,{bonusType:'heart'});
 run.makeObject('ramp',0,-2);run.makeObject('shark',4,-30);run.setEnergy(37);
 run.schedule().loopSpawned=run.schedule().skySpawned=run.schedule().diveSpawned=true;
 tick(.05);assert.equal(run.read().phase,'regular');tick(.05);
 const current=run.read();assert.equal(current.phase,'boss');assert.equal(current.lives,2);
 assert.equal(current.objects.length,0);assert.equal(run.inspect().pendingSpecial,null);
 assert.equal(run.battle().hp,5);assert.equal(run.eagle.bird.visible,false);
 const model=run.arena().shark.getObjectByName('obstacleVisual');
 assert.equal(model.userData.mobileModelId,'shark-a');assert.ok(run.arena().shark.scale.x>2.56);
 assert.equal(element('boost').textContent,'WERFEN');
 tick(2.6);run.renderRide(.016);assert.equal(run.battle().mode,'telegraph');
 assert.equal(run.read().elapsed,90);assert.equal(run.read().mapTime,90);
 const snapshot=JSON.stringify(run.battle());run.pauseGame();tick(8);run.renderRide(.1);
 assert.equal(JSON.stringify(run.battle()),snapshot);run.pauseGame();
 pointer('steerSurface','pointerdown',84,140,302);pointer('steerSurface','pointermove',84,182,12);
 tick(.15);assert.equal(run.readInput().up,0);assert.ok(run.craft.position.x>0);assert.equal(run.craft.position.z,6);
 pointer('steerSurface','pointerup',84);
 assert.equal(run.read().energy,current.energy);assert.equal(run.read().objects.length,0);
 const old=run.arena().group;free();assert.equal(old.parent,null);assert.equal(run.battle(),undefined);
 assert.equal(element('boost').textContent,'BOOST ϟ');assert.ok(!document.body.classList.contains('inBoss'));
 startStory(1);run.seek(90);tick(.05);assert.equal(run.battle(),undefined);
});
test('Standing still loses three lives. Restart restores all controls, removes weapons and the boss',()=>{
 enterFight();tick(4.25);assert.equal(run.read().lives,3);tick(.1);assert.equal(run.read().lives,2);
 assert.match(element('hitToast').textContent,/FEUERBALL/);tick(12);
 assert.equal(run.read().state,'over');assert.equal(run.read().lives,0);
 assert.equal(run.battle().mode,'lost');assert.equal(run.battle().shots.length,0);
 element('start').click();assert.equal(run.read().state,'countdown');assert.equal(run.read().lives,3);
 assert.equal(run.arena().group.parent,null);assert.equal(run.battle(),undefined);
 assert.ok(!document.body.classList.contains('inBoss'));
});
for(const retry of [false,true])test('Counterthrow with touch, victory, Miami transition. Retry: '+retry,()=>{
 enterFight();
 if(retry){
  tick(23);assert.equal(run.read().state,'over');
  element('start').click();run.update(3,0);
  assert.equal(run.read().phase,'boss');assert.equal(run.read().lives,3);
 }
 const base=run.read();let hits=0,previous=5,seenRage=false,throws=0;
 for(let frame=0;frame<2200&&run.read().phase==='boss'&&run.read().state==='playing';frame++){
  const s=run.battle(),x=run.craft.position.x;
  if(s.hp<previous){hits++;previous=s.hp}
  if(s.phase===2&&s.shots.length>1)seenRage=true;
  const incoming=s.shots.filter(p=>(1-p.t)*p.duration<.60);
  const target=s.loaded?s.x:s.landed.length?s.landed[0].x:x;
  let dest=target;
  if(incoming.length){
   // Move to the nearest safe position, never teleport or modify the fight.
   let cost=Infinity;
   for(let i=-20;i<=20;i++){
    const q=i*.25;
    if(incoming.some(p=>Math.abs(p.x-q)<1.25))continue;
    const c=Math.abs(q-x)+.3*Math.abs(q-target);
    if(c<cost){dest=q;cost=c}
   }
  }
  if(Math.abs(dest-x)>.14){
   pointer('steerSurface','pointerdown',88,150,470);
   pointer('steerSurface','pointermove',88,150+44*Math.sign(dest-x),470);
  }
  if(s.loaded&&Math.abs(x-s.x)<.47&&s.mode!=='stunned'){
   assert.ok(element('boost').classList.contains('armed'));
   pointer('boost','pointerdown',89);pointer('boost','pointerup',89);
   assert.equal(run.battle().returns.at(-1).x,x);
   assert.equal(run.battle().loaded,false);throws++;
  }
  run.update(.05,frame*50);
  if(frame%10===0)run.renderRide(.05);
  pointer('steerSurface','pointerup',88);
  assert.equal(run.read().objects.length,0);assert.equal(run.read().energy,base.energy);
  assert.equal(run.read().elapsed,90);
 }
 assert.equal(run.read().phase,'boss-win');assert.equal(run.battle().hp,0);
 assert.equal(hits,4);assert.ok(seenRage&&throws>=5);
 assert.equal(run.read().lives,3);assert.equal(run.read().acorns,base.acorns);
 tick(1.6);run.pauseGame();tick(3);run.pauseGame();tick(1.35);
 assert.equal(run.read().phase,'boss-win');assert.equal(run.read().difficulty,1);
 tick(.05);assert.equal(run.read().phase,'transition');assert.equal(run.read().difficulty,2);
 assert.equal(run.arena().group.parent,null);assert.equal(run.battle(),undefined);
 assert.equal(element('boost').textContent,'BOOST ϟ');
 assert.ok(element('specialStatus').classList.contains('hidden'));
 assert.equal(element('specialStatus').textContent,'');
 tick(2.6);assert.equal(element('continuation').textContent,'');
 assert.equal(element('specialStatus').textContent,'');
 tick(7.35);assert.equal(run.read().phase,'transition');tick(.05);
 assert.equal(run.read().phase,'regular');assert.equal(run.read().mapTime,0);
 assert.ok(run.read().objects.some(o=>o.type==='acorn'));
 const shark=run.arena().group;
 run.seek(89.98);run.update(.02,0);run.renderRide(.016);
 assert.equal(shark.parent,null);assert.equal(run.battle().boss,'octopus');
 assert.equal(run.battle().hp,5);assert.equal(run.read().objects.length,0);
 assert.equal(run.read().lives,3);
});
test('Portrait, landscape and reduced motion keep both actors and every landing zone in frame',t=>{
 t.after(()=>{setView(390/844);run.reduce(false)});
 for(const [a,reduce] of [[390/844,false],[375/915,true],[844/390,false],[4/3,false]]){
  setView(a);run.reduce(reduce);enterFight();tick(2.7);run.renderRide(.016);
  const {shark}=run.arena(),v=shark.position.clone();v.y+=2.32;v.project(run.camera);
  assert.ok(v.y>.24&&v.y<.60);assert.ok(Math.abs(v.x)<.6);
  for(const x of [-5.3,5.3]){
   const point=shark.position.clone().set(x,.85,6).project(run.camera);
   assert.ok(Math.abs(point.x)<.84&&point.y<-.31&&point.y>-.62);
  }
  assert.ok(shark.getObjectByName('sharkJaw').rotation.x>.18);
 }
});
function enterOctopus(){
 free();run.courseLevel(2);run.seek(89.98);run.update(.02,0);
 assert.equal(run.battle().boss,'octopus');assert.equal(run.read().phase,'boss');
}
test('Miami tentacles pause during warning, punish staying put and leave no weapon on restart',()=>{
 enterOctopus();tick(3.35);run.renderRide(.016);
 assert.equal(run.battle().mode,'wave');assert.equal(run.read().lives,3);
 assert.equal(element('bossTitle').textContent,'RIESENKRAKE');
 const old=run.arena().group;assert.equal(old.getObjectByName('Warnstrudel').visible,true);
 const snapshot=JSON.stringify(run.battle());run.pauseGame();tick(9);run.renderRide(.016);
 assert.equal(JSON.stringify(run.battle()),snapshot);run.pauseGame();
 tick(.55);assert.equal(run.read().lives,2);assert.match(element('hitToast').textContent,/TENTAKEL/);
 tick(16);assert.equal(run.read().state,'over');assert.equal(run.read().lives,0);
 assert.equal(run.battle().mode,'lost');assert.equal(run.battle().loaded,false);
 element('start').click();assert.equal(old.parent,null);assert.equal(run.battle(),undefined);
 assert.ok(!document.body.classList.contains('inBoss'));assert.equal(run.read().lives,3);
});
test('Touch-only Miami duel: save all three hearts, return five acorns, then resume in the Everglades',()=>{
 enterOctopus();const base=run.read();let throws=0,seenDouble=false;
 for(let frame=0;frame<1600&&run.read().phase==='boss'&&run.read().state==='playing';frame++){
  const s=run.battle(),x=run.craft.position.x;
  let dest=x;
  if(s.mode==='wave'&&s.plans.some(p=>!p.struck)){
   let cost=Infinity;
   for(let i=-20;i<=20;i++){
    const q=i*.25;if(s.plans.some(p=>Math.abs(p.x-q)<1.70))continue;
    const c=Math.abs(q-x)+.03*Math.abs(q);
    if(c<cost){dest=q;cost=c}
   }
   if(s.plans.length===2){
    run.renderRide(.05);
    assert.equal(run.arena().group.children.filter(g=>g.name==='Warnstrudel'&&g.visible).length,2);
    seenDouble=true;
   }
  }else if(s.loaded)dest=s.x;
  else if(s.landed.length)dest=s.landed[0].x;
  else if(s.mode==='wave')dest=s.plans[0].x;
  if(Math.abs(dest-x)>.14){
   pointer('steerSurface','pointerdown',88,150,470);
   pointer('steerSurface','pointermove',88,150+44*Math.sign(dest-x),470);
  }
  if(s.loaded&&Math.abs(x-s.x)<.45&&s.mode!=='stunned'){
   assert.ok(element('boost').classList.contains('aimed'));
   pointer('boost','pointerdown',89);pointer('boost','pointerup',89);
   assert.equal(run.battle().returns.at(-1).x,x);throws++;
  }
  run.update(.05,frame*50);
  if(frame%10===0)run.renderRide(.05);
  pointer('steerSurface','pointerup',88);
  assert.equal(run.read().objects.length,0);assert.equal(run.read().energy,base.energy);
  assert.equal(run.read().elapsed,base.elapsed);
 }
 assert.equal(run.read().phase,'boss-win');assert.equal(run.battle().hp,0);
 assert.equal(throws,5);assert.ok(seenDouble);assert.equal(run.read().lives,3);
 assert.equal(run.read().acorns,base.acorns);assert.equal(element('bossTitle').textContent,'KRAKE BESIEGT!');
 tick(2.95);run.renderRide(.016);assert.equal(run.read().phase,'boss-win');
 assert.equal(run.arena().body.parent.visible,false);
 tick(.05);assert.equal(run.read().phase,'transition');assert.equal(run.read().difficulty,3);
 assert.equal(run.arena().group.parent,null);assert.equal(run.battle(),undefined);
 assert.equal(element('boost').textContent,'BOOST ϟ');
 assert.ok(element('specialStatus').classList.contains('hidden'));
 assert.equal(element('specialStatus').textContent,'');
 tick(2.6);assert.equal(element('continuation').textContent,'');
 assert.equal(element('specialStatus').textContent,'');
 tick(7.35);assert.equal(run.read().phase,'transition');tick(.05);
 assert.equal(run.read().phase,'regular');assert.equal(run.read().mapTime,0);
 assert.ok(run.read().objects.some(o=>o.type==='acorn'));
 const octopus=run.arena().group;
 run.seek(89.98);run.update(.02,0);run.renderRide(.016);
 assert.equal(run.battle().boss,'king');assert.equal(octopus.parent,null);assert.equal(run.battle().hp,5);
});
test('The octopus has six swimming arms and two animated tentacles in both orientations',t=>{
 t.after(()=>{setView(390/844);run.reduce(false)});
 for(const [a,reduce] of [[390/844,false],[375/915,true],[844/390,false],[4/3,true]]){
  setView(a);run.reduce(reduce);enterOctopus();tick(3.6);run.renderRide(.016);
  const {group,body}=run.arena(),v=body.position.clone();v.y+=2.32;v.project(run.camera);
  assert.ok(v.y>.24&&v.y<.60&&Math.abs(v.x)<.6);
  assert.equal(body.children.filter(m=>m.name.startsWith('Schwimmarm')).length,6);
  for(const name of ['Tentakel links','Tentakel rechts']){
   const arm=group.getObjectByName(name);
   assert.ok(arm.geometry.attributes.position.array.every(Number.isFinite));
   assert.ok(arm.geometry.attributes.normal.array.every(Number.isFinite));
  }
 }
});
function enterKing(){
 free();run.courseLevel(3);run.seek(89.98);run.update(.02,0);
 assert.equal(run.read().phase,'boss');assert.equal(run.battle().boss,'king');
}
test('Everglades finale keeps remaining hearts and pauses underwater. Restart clears the arena',()=>{
 free();run.courseLevel(3);run.collide(run.makeObject('tnt',0,6));
 run.makeObject('snake',0,1);run.makeObject('acorn',3,2);run.seek(89.95);
 tick(.05);assert.equal(run.read().objects.length,0);
 assert.equal(run.read().lives,2);assert.equal(run.battle().boss,'king');
 assert.equal(element('bossTitle').textContent,'SUMPFKÖNIG');
 const g=run.arena().group;
 tick(3.05);run.renderRide(.016);
 assert.equal(run.battle().mode,'dive');assert.equal(run.arena().body.visible,false);
 assert.equal(g.getObjectByName('Bisszone').visible,true);
 assert.equal(g.getObjectByName('Blasenspur').visible,true);
 const snapshot=JSON.stringify(run.battle());run.pauseGame();tick(8);run.renderRide(.016);
 assert.equal(JSON.stringify(run.battle()),snapshot);run.pauseGame();
 tick(.75);assert.equal(run.read().lives,1);assert.match(element('hitToast').textContent,/BISS!/);
 tick(11);assert.equal(run.read().state,'over');assert.equal(run.read().lives,0);
 assert.equal(run.battle().mode,'lost');element('start').click();
 assert.equal(g.parent,null);assert.equal(run.battle(),undefined);
 assert.ok(!document.body.classList.contains('inBoss'));assert.equal(run.read().lives,3);
});
test('Touch-only king battle: evade seven bites, throw five nuts and carry the score into endless play',()=>{
 enterKing();const base=run.read();let throws=0,attacks=0,prev;
 for(let f=0;f<1450&&run.read().phase==='boss'&&run.read().state==='playing';f++){
  const s=run.battle(),x=run.craft.position.x;
  let dest=x;
  if(s.mode==='dive'){
   if(prev!=='dive'){
    attacks++;assert.ok(Math.abs(s.target-x)<=.31);
    if(s.second)assert.match(element('bossTitle').textContent,/DOPPELBISS/);
   }
   dest=s.target+(s.target<0?2.36:-2.36);
  }else if(s.mode==='surface')dest=s.loaded?s.x:s.target;
  prev=s.mode;
  if(Math.abs(dest-x)>.14){
   pointer('steerSurface','pointerdown',95,150,470);
   pointer('steerSurface','pointermove',95,150+44*Math.sign(dest-x),470);
  }
  if(s.loaded&&Math.abs(x-s.x)<.47){
   assert.ok(element('boost').classList.contains('aimed'));
   pointer('boost','pointerdown',96);pointer('boost','pointerup',96);
   assert.equal(run.battle().returns[0].x,x);throws++;
  }
  run.update(.05,f*50);if(f%6===0)run.renderRide(.05);
  pointer('steerSurface','pointerup',95);
  assert.equal(run.read().energy,base.energy);assert.equal(run.read().objects.length,0);
  assert.equal(run.read().elapsed,base.elapsed);
 }
 assert.equal(run.read().phase,'boss-win');assert.equal(run.battle().hp,0);
 assert.equal(throws,5);assert.equal(attacks,7);assert.equal(run.read().lives,3);
 assert.equal(run.read().acorns,base.acorns);assert.equal(run.read().score,base.score);
 assert.equal(element('bossTitle').textContent,'KÖNIG BESIEGT!');
 tick(1.35);run.pauseGame();tick(8);run.pauseGame();tick(1.6);run.renderRide(.016);
 assert.equal(run.read().phase,'boss-win');assert.equal(run.arena().body.visible,false);
 tick(.05);assert.equal(run.read().phase,'transition');assert.equal(run.read().difficulty,4);
 assert.equal(element('landscapeLabel').textContent,'Gulf Coast Sunset');
 assert.equal(run.arena().group.parent,null);assert.equal(run.battle(),undefined);
 assert.equal(element('boost').textContent,'BOOST ϟ');
 assert.ok(element('specialStatus').classList.contains('hidden'));
 assert.equal(element('specialStatus').textContent,'');
 tick(2.6);assert.equal(element('continuation').textContent,'');
 assert.equal(element('specialStatus').textContent,'');
 tick(7.35);assert.equal(run.read().phase,'transition');tick(.05);
 assert.equal(run.read().phase,'regular');assert.equal(run.read().mapTime,0);
 run.seek(89.9);tick(.05);assert.equal(run.read().phase,'regular');assert.equal(run.battle(),undefined);
 tick(.05);assert.equal(run.battle().boss,'crab');assert.equal(run.battle().hp,10);
});
test('King and bite marker fit mobile views, including reduced motion and edge attacks',t=>{
 t.after(()=>{setView(390/844);run.reduce(false)});
 for(const [a,reduce,x] of [[390/844,false,5.3],[375/915,true,-5.3],[844/390,false,-5.3],[4/3,true,5.3]]){
  setView(a);run.reduce(reduce);enterKing();run.forceLane(x);tick(1.6);run.renderRide(.016);
  const {body,group}=run.arena(),tip=body.getObjectByName('Goldkrone');
  const top=tip.localToWorld(body.position.clone().set(0,.71,0)).project(run.camera);
  assert.ok(top.y>.32&&top.y<.81&&Math.abs(top.x)<.32);
  const lower=body.getObjectByName('Sumpfkönig · Unterkiefer');
  const rest=lower.rotation.x;
  tick(1.4);run.renderRide(.016);const zone=group.getObjectByName('Bisszone');
  assert.equal(zone.visible,true);assert.equal(zone.position.x,Math.sign(x)*5);
  const pt=zone.position.clone().project(run.camera);assert.ok(Math.abs(pt.x)<.84&&pt.y<-.3&&pt.y>-.62);
  tick(.6);run.renderRide(.016);assert.ok(lower.rotation.x>rest+.16);
  tick(.2);run.renderRide(.016);assert.ok(lower.rotation.x<rest);
 }
});
function enterCrab(){
 free();run.courseLevel(4);run.seek(89.98);run.update(.02,0);
 assert.equal(run.read().phase,'boss');assert.equal(run.battle().boss,'crab');
}
test('Big Boss inherits hearts, only waves can hurt, a pause and restart restore control',()=>{
 free();run.courseLevel(4);run.collide(run.makeObject('tnt',0,6));
 run.makeObject('kraken',2,1);run.makeObject('acorn',3,2);run.seek(89.95);
 tick(.05);assert.equal(run.read().objects.length,0);
 assert.equal(run.read().lives,2);assert.equal(run.battle().boss,'crab');
 assert.equal(element('bossHP').textContent,'10 / 10');
 assert.equal(element('bossTitle').textContent,'KÄPT’N KNACKSCHERE');
 assert.ok(element('bossPlate').classList.contains('bigBoss'));
 const g=run.arena().group;
 tick(3.05);run.renderRide(.016);
 assert.equal(run.battle().mode,'wave');assert.equal(g.getObjectByName('Scherenfalle').visible,true);
 const snap=JSON.stringify(run.battle());run.pauseGame();tick(8);run.renderRide(.016);
 assert.equal(JSON.stringify(run.battle()),snap);run.pauseGame();
 tick(1);assert.equal(run.read().lives,1);assert.match(element('hitToast').textContent,/WELLE!/);
 tick(17);assert.equal(run.read().state,'over');assert.equal(run.read().lives,0);
 assert.equal(run.battle().mode,'lost');element('start').click();
 assert.equal(g.parent,null);assert.equal(run.battle(),undefined);
 assert.ok(!document.body.classList.contains('inBoss'));assert.equal(run.read().lives,3);
 enterFight();assert.equal(element('bossHP').textContent,'5 / 5');
 assert.ok(!element('bossPlate').classList.contains('bigBoss'));
});
test('Touch-only Big Boss: break both claws, open the shield, win and resume the same endless coast just once',()=>{
 enterCrab();const base=run.read();let shots=[],waves=0,prev;
 for(let f=0;f<1800&&run.read().phase==='boss'&&run.read().state==='playing';f++){
  const s=run.battle(),x=run.craft.position.x;
  let dest=x;
  if(s.mode==='wave'){
   if(prev!=='wave')waves++;
   dest=s.gap;
  }else if(s.mode==='exposed')dest=s.loaded?s.x:s.gap;
  prev=s.mode;
  if(Math.abs(dest-x)>.14){
   pointer('steerSurface','pointerdown',95,150,470);
   pointer('steerSurface','pointermove',95,150+44*Math.sign(dest-x),470);
  }
  if(s.loaded&&Math.abs(x-s.x)<.47){
   run.renderRide(.016);
   const arena=run.arena().group,ring=arena.getObjectByName('Wurfziel');
   assert.ok(ring.visible);assert.equal(ring.position.x,s.x);
   const opened=arena.getObjectByName('Panzer rechts').position.x>.5;
   assert.equal(opened,s.phase===3);
   assert.equal(element('bigTarget').textContent,'BIG BOSS · '+['LINKE SCHERE','RECHTE SCHERE','PERLE'][s.phase-1]);
   assert.equal(element('bossHP').textContent,(10-shots.length)+' / 10');
   assert.ok(element('boost').classList.contains('aimed'));
   pointer('boost','pointerdown',96);pointer('boost','pointerup',96);
   assert.equal(run.battle().returns[0].x,x);shots.push(s.side);
  }
  run.update(.05,f*50);if(f%6===0)run.renderRide(.05);
  pointer('steerSurface','pointerup',95);
  assert.equal(run.read().energy,base.energy);assert.equal(run.read().objects.length,0);
  assert.equal(run.read().elapsed,base.elapsed);
 }
 assert.equal(run.read().phase,'boss-win');assert.equal(run.battle().hp,0);
 assert.deepEqual(shots,[-1,-1,-1,1,1,1,0,0,0,0]);assert.equal(waves,14);
 assert.ok(run.battle().time>=59&&run.battle().time<=63);
 assert.equal(run.read().lives,3);assert.equal(run.read().acorns,base.acorns);
 assert.equal(run.read().score,base.score);assert.equal(element('bossTitle').textContent,'SIEG!');
 tick(1.35);run.pauseGame();tick(8);run.pauseGame();tick(1.6);run.renderRide(.016);
 assert.equal(run.read().phase,'boss-win');assert.equal(run.arena().body.visible,false);
 tick(.05);assert.equal(run.read().phase,'regular');assert.equal(run.read().difficulty,4);
 assert.equal(run.read().mapTime,90);assert.equal(run.read().invuln,2);
 assert.equal(element('landscapeLabel').textContent,'Gulf Coast Sunset');
 assert.equal(run.arena().group.parent,null);assert.equal(run.battle(),undefined);
 assert.equal(run.read().objects.filter(o=>o.type==='acorn').length,5);
 assert.equal(element('boost').textContent,'BOOST ϟ');
 tick(.35);assert.ok(run.read().mapTime>90);assert.ok(run.read().elapsed>base.elapsed);
 const finale=element('continuation');
 tick(1.6);assert.ok(finale.classList.contains('hidden'));assert.equal(finale.textContent,'');
 tick(.05);assert.equal(finale.textContent,'to be conti-Nut');assert.ok(!finale.classList.contains('hidden'));
 const appeared=Number(finale.style.opacity);tick(1);const opacity=Number(finale.style.opacity);
 assert.ok(opacity>appeared&&opacity<=1);
 run.pauseGame();tick(9);assert.equal(Number(finale.style.opacity),opacity);
 assert.ok(document.body.classList.contains('paused'));
 run.pauseGame();tick(1.95);assert.equal(finale.textContent,'to be conti-Nut');
 assert.ok(Number(finale.style.opacity)<opacity);
 tick(.05);assert.equal(finale.textContent,'');assert.ok(finale.classList.contains('hidden'));
 tick(1);assert.equal(finale.textContent,'');
 run.seek(280);tick(.2);assert.equal(run.read().phase,'regular');assert.equal(run.battle(),undefined);
 exhaustHearts();assert.equal(element('start').textContent,'ENDLOSFAHRT NEU STARTEN');
 element('start').click();tick(3.15);assert.equal(run.read().difficulty,4);
 assert.equal(run.read().lives,3);assert.equal(run.read().phase,'regular');
 assert.equal(run.battle(),undefined);assert.ok(run.read().mapTime>90);
 assert.equal(element('continuation').textContent,'');
 enterCrab();assert.equal(run.battle().hp,10);
});
test('Crab, visible safe corridor and target align in portrait, landscape and reduced motion',t=>{
 t.after(()=>{setView(390/844);run.reduce(false)});
 for(const [a,reduce,x] of [[390/844,false,5.3],[375/915,true,-5.3],[844/390,false,-5.3],[4/3,true,5.3]]){
  setView(a);run.reduce(reduce);enterCrab();run.forceLane(x);tick(2.4);run.renderRide(.016);
  const {body,group}=run.arena(),hat=body.getObjectByName('Kapitänshut');
  const top=hat.localToWorld(body.position.clone().set(0,.74,0)).project(run.camera);
  assert.ok(top.y>.32&&top.y<.81&&Math.abs(top.x)<.32);
  const g=group.getObjectByName('Fahrgasse');assert.equal(g.position.x,run.battle().gap);
  assert.equal(g.scale.x,2*run.battle().half);assert.ok(g.scale.y>10);
  for(const name of ['Linke Schere','Rechte Schere']){
   const p=body.getObjectByName(name).getWorldPosition(body.position.clone()).project(run.camera);
   assert.ok(Math.abs(p.x)<.84&&p.y>.07&&p.y<.76);
  }
  tick(2.1);run.renderRide(.016);
  const aim=group.getObjectByName('Wurfziel');assert.ok(aim.visible);assert.equal(aim.position.x,run.battle().x);
 }
});
function exhaustHearts(){
 for(let i=0;i<3;i++){run.clearInvulnerability();run.collide(run.makeObject('tnt',0,6))}
 assert.equal(run.read().state,'over');assert.equal(run.read().lives,0);
}
test('Sammy 2.0 is installed for riding, the loop, underwater, sky and every arena',()=>{
 free();
 const m=run.craft.getObjectByName('Sammy 2.0');
 assert.ok(m?.isMesh);assert.equal(m.geometry.groups.length,2);
 const pose=()=>m.material[0].uniforms.joint.value.map(x=>x.elements.slice());
 const check=()=>{
  run.renderRide(.05);assert.ok(run.craft.visible&&m.visible);
  assert.ok(pose().flat().every(Number.isFinite));
 };
 check();const start=pose();tick(.4);check();assert.notDeepEqual(pose()[13],start[13]);
 const hold=pose();run.pauseGame();tick(2);run.renderRide(.02);assert.deepEqual(pose(),hold);run.pauseGame();
 for(const special of ['loop','dive','sky']){
  if(special==='sky')enterTunnel();else{free();startSpecial(special)}check();tick(special==='loop'?1:3.2);check();
 }
 for(const enter of [enterFight,enterOctopus,enterKing,enterCrab]){enter();tick(.6);check()}
});
for(const stage of [1,2,3,4]){
 test('Three hearts, correct stage, restored totals and no extra round on map retry '+stage,()=>{
  free();
  for(let i=1;i<stage;i++){
   run.collect(run.makeObject('acorn',0,6));run.advanceStage();tick(10);
  }
  const saved=run.read();assert.equal(saved.difficulty,stage);
  run.collect(run.makeObject('acorn',0,6));
  const all=run.records();
  assert.ok(run.read().score>saved.score);
  run.setEnergy(0);run.forceLane(4);exhaustHearts();
  assert.equal(element('start').textContent,'KARTE NEU STARTEN');
  assert.equal(element('restart').textContent,'NEUE RUNDE');
  element('start').click();element('start').click();run.renderRide(.016);
  assert.equal(run.read().lives,3);assert.equal(run.read().score,saved.score);
  assert.equal(run.read().acorns,saved.acorns);assert.equal(run.read().difficulty,stage);
  assert.equal(run.read().energy,100);assert.equal(run.inspect().playerX,0);
  assert.equal(run.read().state,'countdown');assert.equal(run.inspect().pendingSpecial,null);
  assert.equal(run.magnet.remaining,0);assert.equal(run.battle(),undefined);
  tick(1);run.pauseGame();tick(12);run.pauseGame();tick(2.05);
  assert.equal(run.read().state,'playing');assert.equal(run.read().phase,'regular');
  assert.ok(run.read().mapTime<.1);assert.ok(Math.abs(run.read().elapsed-saved.elapsed)<.1);
  assert.equal(run.records().acorns,all.acorns);assert.equal(run.records().rounds,all.rounds);
  assert.ok(!document.body.classList.contains('canRetry'));
  exhaustHearts();element('restart').click();tick(3.1);
  assert.equal(run.read().difficulty,1);assert.equal(run.read().score,0);
  assert.equal(run.records().rounds,all.rounds+1);
 });
 test('Repeated defeats resume boss '+stage+' from a clean first attack with three hearts',()=>{
  free();run.courseLevel(stage);run.collect(run.makeObject('acorn',0,6));run.seek(89.98);tick(.05);
  const saved=run.read(),boss=run.battle().boss,rounds=run.records().rounds;
  for(let attempt=0;attempt<2;attempt++){
   tick(40);assert.equal(run.read().state,'over');assert.equal(run.battle().mode,'lost');
   assert.equal(element('start').textContent,'BOSS NEU STARTEN');
   element('start').click();tick(1.5);run.renderRide(.01);
   assert.equal(run.read().difficulty,stage);assert.equal(run.read().lives,3);
   assert.equal(run.read().objects.length,0);assert.equal(run.battle(),undefined);
   tick(1.55);run.renderRide(.02);
   const s=run.read(),f=run.battle();assert.equal(s.state,'playing');assert.equal(s.phase,'boss');
   assert.equal(f.boss,boss);assert.equal(f.hp,stage===4?10:5);assert.equal(f.phase,1);
   assert.equal(f.loaded,false);assert.equal(f.returns.length,0);assert.equal(f.landed.length,0);
   assert.equal(s.lives,3);assert.equal(s.score,saved.score);assert.equal(s.acorns,saved.acorns);
   assert.equal(s.mapTime,90);assert.equal(s.elapsed,saved.elapsed);assert.equal(s.objects.length,0);
   assert.equal(run.records().rounds,rounds);assert.equal(element('boost').textContent,'WERFEN');
   assert.ok(!document.body.classList.contains('bossOver'));assert.ok(document.body.classList.contains('inBoss'));
  }
 });
}


// Drive the same gameplay path that receives contacts on the phone.
const kinds=['shark','alligator','snake','eagle'];
function collideAnimal(kind){
 if(kind==='eagle'){
  run.seek(run.eagle.plan[0]);tick(3.7);
 }else{
  const o=run.makeObject(kind,0,3.8,{phase:0,range:0});
  run.update(.02,6000);
  assert.ok(o.destroyed&&!run.read().objects.includes(o));
 }
}
for(const kind of kinds){
 test('V60 '+kind+' hit costs one heart and steering, boost and collection continue',()=>{
  free();collideAnimal(kind);
  assert.equal(run.reaction.type,kind);
  assert.equal(run.read().state,'playing');assert.equal(run.read().lives,2);
  assert.ok(!run.reaction.last&&run.read().invuln>1.8);
  assert.equal(run.collide(run.makeObject('tnt',0,6)),false);assert.equal(run.read().lives,2);
  const a=run.read().acorns;
  run.makeObject('acorn',0,5.57,{tier:'brown'});
  pointer('steerSurface','pointerdown',45,90,480);
  pointer('steerSurface','pointermove',45,193,480);
  pointer('boost','pointerdown',46,80,480);
  tick(.1);run.renderRide(.05);
  assert.ok(run.playerPosition().x>0&&run.read().energy<100);
  assert.equal(run.read().acorns,a+1);
  const t=run.reaction.time;
  run.pauseGame();tick(.75);run.renderRide(.1);assert.equal(run.reaction.time,t);
  run.pauseGame();tick(1.7);run.renderRide(.05);
  assert.equal(run.reaction.active,false);assert.equal(run.reaction.root.visible,false);
  assert.equal(run.read().lives,2);assert.ok(run.read().invuln>0);
  assert.ok(run.craft.getObjectByName('Sammy 2.0').material[0].uniforms.joint.value[0].equals(new (run.craft.matrix.constructor)()));
 });
 test('V60 '+kind+' last heart stops the course, plays once and restarts the same map with three hearts',()=>{
  free();
  for(let i=0;i<2;i++){run.collide(run.makeObject('tnt',0,6));run.clearInvulnerability()}
  collideAnimal(kind);run.renderRide(.016);
  assert.equal(run.read().state,'over');assert.equal(run.read().lives,0);
  assert.ok(run.reaction.last&&run.reaction.type===kind);
  assert.ok(element('overlay').classList.contains('hidden'));
  const {elapsed,score,mapTime}=run.read(),u=run.craft.getObjectByName('Sammy 2.0').material[0].uniforms;
  document.hidden=true;tick(3);assert.ok(run.reaction.time<.08);document.hidden=false;
  tick(.75);run.renderRide(.016);
  assert.ok(u.joint.value.every(m=>m.elements.every(Number.isFinite)));
  assert.equal(element('finishWords').classList.contains('hidden'),true);
  assert.ok(run.camera.quaternion.toArray().every(Number.isFinite));
  if(kind==='snake'){
   const coil=run.reaction.root.getObjectByName('Snake coils');
   assert.ok(coil.visible&&coil.geometry.attributes.position.array.every(Number.isFinite));
  }
  while(run.reaction.time<run.reaction.duration*.8)tick(.05);
  run.renderRide(.016);
  assert.equal(element('finishWords').classList.contains('hidden'),false);
  assert.ok(element('overlay').classList.contains('hidden'));
  if(kind==='eagle')assert.ok(u.joint.value[1].elements[13]>4);
  if(kind==='shark')assert.ok(u.joint.value[1].determinant()<.001);
  if(kind==='snake'||kind==='alligator')assert.ok(u.joint.value[0].elements[13]<-3);
  tick(4);run.renderRide(.016);
  assert.equal(run.read().elapsed,elapsed);assert.equal(run.read().mapTime,mapTime);
  assert.equal(run.read().score,score);assert.equal(run.read().lives,0);
  assert.equal(element('overlay').classList.contains('hidden'),false);
  assert.equal(element('finishWords').classList.contains('hidden'),true);
  assert.equal(element('start').textContent,'KARTE NEU STARTEN');
  element('start').click();run.renderRide(.016);
  assert.equal(run.read().state,'countdown');assert.equal(run.read().lives,3);
  assert.equal(run.reaction.active,false);assert.equal(u.releaseGrip.value,0);
  assert.equal(run.read().difficulty,1);
 });
}
test('V60 snake in Story uses a shorter ending with reduced motion and retains mission retry',()=>{
 run.reduce(true);startStory(1);
 for(let i=0;i<2;i++){run.collide(run.makeObject('tnt',0,6));run.clearInvulnerability()}
 collideAnimal('snake');assert.ok(run.reaction.duration<3);
 tick(.55);run.renderRide(.016);assert.equal(run.camera.position.x,0);
 tick(3);assert.match(element('overlayTitle').textContent,/LEVEL 1 NICHT GESCHAFFT/);
 element('start').click();assert.equal(run.read().lives,3);assert.equal(run.read().mission,1);
 run.reduce(false);run.returnToStory();run.closeStory();
});
test('V60 no stale presentation during a special, on a fresh start or after a protected landing',()=>{
 free();collideAnimal('snake');startSpecial('dive');assert.equal(run.reaction.active,false);
 free();const safe=run.makeObject('alligator',0,5.5,{phase:0,range:0});
 run.protect();run.resolveLanding(14,.03,6050);assert.ok(!run.reaction.active&&safe.hit);
 run.clearInvulnerability();run.update(.01,6070);assert.equal(run.read().lives,3);
 free();collideAnimal('alligator');run.startGame();assert.equal(run.reaction.active,false);
});


test('Direct boss link starts with three hearts, bypasses the route and never writes to saved progress',async()=>{
 const snapshot=[...storage.entries()];
 globalThis.location.search='?boss=1';document.body.classList.add('ready');
 const trial=(await import('data:text/javascript;base64,'+Buffer.from(source+'\n//direct trial').toString('base64'))).run;
 assert.equal(element('start').textContent,'HAI TESTEN');
 element('start').click();trial.update(3.01,4000);trial.renderRide(.016);
 assert.equal(trial.read().phase,'boss');assert.equal(trial.read().lives,3);
 assert.equal(trial.read().objects.length,0);assert.equal(trial.battle().hp,5);
 for(let i=0;i<350;i++)trial.update(.05,5000+i*50);
 assert.equal(trial.read().state,'over');assert.deepEqual([...storage.entries()],snapshot);
 const before=trial.read().difficulty;
 element('start').click();trial.update(3.01,4000);
 assert.equal(trial.read().phase,'boss');assert.equal(trial.read().difficulty,before);assert.equal(trial.read().lives,3);
 for(let i=0;i<800;i++)trial.update(.05,5000+i*50);
 assert.equal(trial.read().state,'over');assert.deepEqual([...storage.entries()],snapshot);
 element('mainMenuButton').click();assert.equal(globalThis.location.href,'./');
 delete globalThis.location.search;
});
test('Direct octopus link starts with three hearts, bypasses the route and never writes to saved progress',async()=>{
 const snapshot=[...storage.entries()];
 globalThis.location.search='?boss=2';document.body.classList.add('ready');
 const trial=(await import('data:text/javascript;base64,'+Buffer.from(source+'\n//direct octopus').toString('base64'))).run;
 assert.equal(element('start').textContent,'KRAKE TESTEN');
 element('start').click();trial.update(3.01,4000);trial.renderRide(.016);
 assert.equal(trial.read().phase,'boss');assert.equal(trial.read().lives,3);
 assert.equal(trial.read().objects.length,0);assert.equal(trial.battle().hp,5);
 assert.equal(trial.read().difficulty,2);assert.equal(trial.battle().boss,'octopus');
 assert.equal(trial.read().elapsed,180);
 for(let i=0;i<470;i++)trial.update(.05,5000+i*50);
 assert.equal(trial.read().state,'over');assert.deepEqual([...storage.entries()],snapshot);
 const before=trial.read().difficulty;
 element('start').click();trial.update(3.01,4000);
 assert.equal(trial.read().phase,'boss');assert.equal(trial.read().difficulty,before);assert.equal(trial.read().lives,3);
 for(let i=0;i<800;i++)trial.update(.05,5000+i*50);
 assert.equal(trial.read().state,'over');assert.deepEqual([...storage.entries()],snapshot);
 element('mainMenuButton').click();assert.equal(globalThis.location.href,'./');
 delete globalThis.location.search;
});
test('Direct king link starts with three hearts, bypasses the route and never writes to saved progress',async()=>{
 const snapshot=[...storage.entries()];
 globalThis.location.search='?boss=3';document.body.classList.add('ready');
 const trial=(await import('data:text/javascript;base64,'+Buffer.from(source+'\n//direct king').toString('base64'))).run;
 assert.equal(element('start').textContent,'KÖNIG TESTEN');
 element('start').click();trial.update(3.01,4000);trial.renderRide(.016);
 assert.equal(trial.read().phase,'boss');assert.equal(trial.read().lives,3);
 assert.equal(trial.read().objects.length,0);assert.equal(trial.battle().hp,5);
 assert.equal(trial.read().difficulty,3);assert.equal(trial.battle().boss,'king');
 assert.equal(trial.read().elapsed,270);
 for(let i=0;i<590;i++)trial.update(.05,5000+i*50);
 assert.equal(trial.read().state,'over');assert.deepEqual([...storage.entries()],snapshot);
 const before=trial.read().difficulty;
 element('start').click();trial.update(3.01,4000);
 assert.equal(trial.read().phase,'boss');assert.equal(trial.read().difficulty,before);assert.equal(trial.read().lives,3);
 for(let i=0;i<800;i++)trial.update(.05,5000+i*50);
 assert.equal(trial.read().state,'over');assert.deepEqual([...storage.entries()],snapshot);
 element('mainMenuButton').click();assert.equal(globalThis.location.href,'./');
 delete globalThis.location.search;
});
test('Direct crab link starts with three hearts, bypasses the route and never writes to saved progress',async()=>{
 const snapshot=[...storage.entries()];
 globalThis.location.search='?boss=4';document.body.classList.add('ready');
 const trial=(await import('data:text/javascript;base64,'+Buffer.from(source+'\n//direct crab').toString('base64'))).run;
 assert.equal(element('start').textContent,'KRABBE TESTEN');
 element('start').click();trial.update(3.01,4000);trial.renderRide(.016);
 assert.equal(trial.read().phase,'boss');assert.equal(trial.read().lives,3);
 assert.equal(trial.read().objects.length,0);assert.equal(trial.battle().hp,10);
 assert.equal(trial.read().difficulty,4);assert.equal(trial.battle().boss,'crab');
 assert.equal(trial.read().elapsed,360);
 for(let i=0;i<850;i++)trial.update(.05,5000+i*50);
 assert.equal(trial.read().state,'over');assert.deepEqual([...storage.entries()],snapshot);
 const before=trial.read().difficulty;
 element('start').click();trial.update(3.01,4000);
 assert.equal(trial.read().phase,'boss');assert.equal(trial.read().difficulty,before);assert.equal(trial.read().lives,3);
 for(let i=0;i<800;i++)trial.update(.05,5000+i*50);
 assert.equal(trial.read().state,'over');assert.deepEqual([...storage.entries()],snapshot);
 element('mainMenuButton').click();assert.equal(globalThis.location.href,'./');
 delete globalThis.location.search;
});

test('Everglades preview uses the same water course, leads into loop then dive, preserves saves',async()=>{
 const snapshot=[...storage.entries()];
 globalThis.location.search='?strecke=1';document.body.classList.add('ready');
 const trial=(await import('data:text/javascript;base64,'+Buffer.from(source+'\n//river trial').toString('base64'))).run;
 assert.equal(element('start').textContent,'EVERGLADES TESTEN');
 element('start').click();trial.update(3.01,4000);
 assert.equal(trial.read().difficulty,3);
 assert.ok(trial.read().objects.some(o=>o.group.position.z<=-77));
 for(let k=1;k<=40;k++)trial.update(.05,4000+k*50);
 const ramp=trial.inspect().pendingSpecial;
 assert.ok(ramp.type==='loop'&&ramp.group.position.z< -97);
 trial.forceLane(ramp.x);trial.clearObjects();
 for(let k=1;k<=149;k++)trial.update(.05,6000+k*50);
 assert.equal(trial.read().phase,'loop');
 for(let k=1;k<=70;k++)trial.update(.05,14000+k*50);
 assert.equal(trial.read().phase,'regular');
 trial.seek(35.99);trial.update(.02,18000);
 assert.equal(trial.inspect().pendingSpecial.type,'dive');
 trial.pauseGame();confirmResult=true;element('mainMenuButton').click();
 assert.equal(globalThis.location.href,'./');assert.deepEqual([...storage.entries()],snapshot);
 delete globalThis.location.search;
});

test('Dedicated rocket trial launches, lands, replays and exits without writing any records',async()=>{
 const snapshot=[...storage.entries()];
 globalThis.location.search='?flug=1';document.body.classList.add('ready');
 const trial=(await import('data:text/javascript;base64,'+Buffer.from(source+'\n//direct flight').toString('base64'))).run;
 assert.equal(element('start').textContent,'RAKETENFLUG');
 for(let repeat=0;repeat<2;repeat++){
  element('start').click();trial.update(3.01,4000);trial.renderRide(.016);
  assert.equal(trial.read().phase,'sky-launch');assert.equal(trial.read().objects.length,0);
  for(let i=0;i<42;i++)trial.update(.05,5000+i*50);
  assert.equal(trial.read().phase,'sky-active');assert.equal(element('skyClock').textContent,'40 s');
  assert.equal(element('skyHits').textContent,'0/16');
  for(let i=0;i<800;i++){
   trial.update(.05,7100+i*50);
   if(i%3===0)trial.renderRide(.05);
   if(i===399){
    assert.equal(element('skyClock').textContent,'20 s');
    trial.pauseGame();trial.update(.1,50);trial.renderRide(.05);
    assert.equal(element('skyClock').textContent,'20 s');trial.pauseGame();
   }
   assert.equal(trial.read().lives,3);
  }
  assert.equal(trial.read().phase,'sky-return');assert.equal(trial.sky().chase.passed,16);
  for(let i=0;i<37;i++)trial.update(.05,47100+i*50);
  assert.equal(trial.read().state,'over');assert.equal(element('start').textContent,'NOCH MAL FLIEGEN');
  assert.equal(trial.sky().group.parent,null);assert.equal(trial.sky().jets.parent,null);
  assert.deepEqual([...storage.entries()],snapshot);
 }
 element('mainMenuButton').click();assert.equal(globalThis.location.href,'./');
 delete globalThis.location.search;
});

test('V60 all eight buttons play real collisions and return to the selector without saving',async()=>{
 const snapshot=[...storage.entries()];globalThis.location.search='?tiere=1';
 document.body.classList.add('ready');
 const trial=(await import('data:text/javascript;base64,'+Buffer.from(source+'\n//wildlife').toString('base64'))).run;
 for(const kind of kinds)for(const last of [false,true]){
  assert.ok(document.body.classList.contains('picking'));
  element((last?'end-':'hit-')+kind).click();
  assert.equal(trial.read().lives,last?1:3);
  assert.equal(trial.read().state,'countdown');
  assert.equal(trial.read().difficulty,kind==='snake'||kind==='alligator'?3:1);
  let title=false,reacted=false,scored=false;
  for(let i=0;i<295&&!document.body.classList.contains('picking');i++){
   trial.update(.04,i*40);trial.renderRide(.04);
   if(trial.reaction.active){
    reacted=true;assert.equal(trial.reaction.type,kind);
    assert.equal(trial.reaction.last,last);
    assert.equal(trial.read().lives,last?0:2);
   }
   if(!element('finishWords').classList.contains('hidden'))title=true;
   if(trial.read().acorns>0)scored=true;
  }
  assert.ok(reacted,kind);assert.equal(title,last);
  assert.equal(scored,!last);
  assert.ok(document.body.classList.contains('picking'),kind);
  assert.ok(!trial.reaction.active);
  assert.deepEqual([...storage.entries()],snapshot);
 }
 element('exitAnimals').click();assert.equal(globalThis.location.href,'./');
 delete globalThis.location.search;
});

test('Impact clocks, splash events and cleanup at ten to 120 frames per second',async()=>{
 const {createAnimalReaction,fallbackPose}=await import('../dist/v60/animal-reaction.js');
 const {Scene,Group}=await import('../dist/three.module.js');
 const {waterSnake}=await import('../dist/v60/wildlife.js');
 const {createEaglet}=await import('../dist/v60/eagle.js');
 const {mobileObstacleModel}=await import('../dist/v60/game-models.js');
 const {createSunnyPlayer}=await import('../dist/v60/sunny-player.js');
 const scene=new Scene(),fallback=createSunnyPlayer();
 let sounds=0;
 const r=createAnimalReaction(scene,{trigger:noop},()=>sounds++);
 const cache=[false,true];
 for(const kind of kinds)for(const last of cache)for(const reduced of cache)for(const fps of [10,30,60,120]){
  sounds=0;
  const actor=kind==='eagle'?createEaglet():kind==='snake'?waterSnake():mobileObstacleModel(kind,0,()=>new Group());
  r.begin(kind,actor,-4,-1,last,reduced);const duration=r.duration;
  let transitions=[],time=0;
  do{
   time+=1/fps;const event=r.step(1/fps,-4);
   if(event)transitions.push(event);
   if(r.active){
    fallbackPose(fallback,r.pose);
    for(const o of fallback.craft.children)assert.ok(o.matrix.elements.every(Number.isFinite));
    fallbackPose(fallback,null);
   }
  }while(r.active&&!r.finished&&time<5);
  assert.deepEqual(transitions,last?['title','finish']:['recover']);
  assert.ok(Math.abs(time-duration)<1/fps+1e-6);
  assert.equal(sounds,!last&&kind==='eagle'?0:1);
  assert.equal(r.step(.1,0),'');assert.ok(fallback.ski.matrixAutoUpdate);
  r.reset();assert.equal(r.root.visible,false);assert.ok(r.root.children.length<=4);
 }
});

test('Prism takes precedence over hazards, freezes in pause and loop, restores three lives once',()=>{
 free();
 run.collide(run.makeObject('tnt',0,6));run.clearInvulnerability();run.clearObjects();
 assert.equal(run.read().lives,2);
 run.rainbow.reset();
 run.makeObject('shark',0,5.6);
 run.makeObject('rainbow',0,5.6);
 run.update(.02,8200);run.renderRide(.02);
 assert.equal(run.rainbow.remaining,20);assert.equal(run.waterSpeed(),56);
 assert.equal(element('velocity').textContent,'202');
 assert.match(element('boost').textContent,/Schutz 20 s/);
 for(const type of ['alligator','shark','snake','eagle','tnt'])assert.equal(run.collide({type}),false);
 assert.equal(run.read().lives,2);run.clearObjects();
 const z=run.inspect().worldTravel;
 run.setEnergy(52);tick(.5);assert.ok(run.read().energy>=52);
 assert.ok(Math.abs(run.inspect().worldTravel-z-28)<1e-6);
 run.pauseGame();const left=run.rainbow.remaining;tick(2);assert.equal(run.rainbow.remaining,left);
 run.pauseGame();startSpecial('loop');
 const frozen=run.rainbow.remaining;
 tick(3.5);assert.equal(run.rainbow.remaining,frozen);
 assert.equal(run.read().phase,'regular');run.schedule().skySpawned=true;run.schedule().diveSpawned=true;
 for(let k=0;k<389;k++){run.clearObjects();run.update(.05,9200+50*k)}
 assert.ok(run.rainbow.active);assert.equal(run.read().lives,2);
 run.clearObjects();run.update(.03,30100);run.renderRide(.03);
 assert.equal(run.rainbow.remaining,0);assert.equal(run.read().lives,3);
 assert.equal(run.waterSpeed(),14);assert.match(element('boost').textContent,/3 ♥/);
 run.clearInvulnerability();run.collide(run.makeObject('tnt',0,6));tick(.05);
 assert.equal(run.read().lives,2);
});
test('Ordinary water objects cross the six-second horizon and share one ripple draw',()=>{
 free();run.rainbow.reset();
 const near=run.makeObject('acorn',0,-78),far=run.makeObject('acorn',1,-79);
 const prize=run.makeObject('rainbow',-3,-33);
 run.makeObject('acorn',0,2,{airborne:true});
 run.update(.03,4050);run.renderRide(.03);
 assert.ok(near.group.visible&&!far.group.visible);
 assert.equal(prize.nut.scale.x,1.34);
 const pools=[];run.scene.traverse(n=>{if(n.isInstancedMesh&&n.name==='acornRipple')pools.push(n)});
 assert.equal(pools.length,1);assert.equal(pools[0].count,1);
 run.update(.05,4100);run.renderRide(.05);
 assert.ok(far.group.visible);assert.equal(pools[0].count,2);
 run.clearObjects();assert.equal(pools[0].count,0);
});
test('Two actual appearances per map even if missed. No third in endless water. Retry resets a live effect',()=>{
 free();
 for(let stage=1;stage<=4;stage++){
  run.courseLevel(stage);run.schedule().loopSpawned=run.schedule().skySpawned=run.schedule().diveSpawned=true;
  const times=run.rainbow.times;assert.equal(times.length,2);
  for(const t of times){
   run.seek(t-.01);run.update(.02,11000);
   const p=run.read().objects.filter(o=>o.type==='rainbow');
   assert.equal(p.length,1);
   run.forceLane(p[0].x>0?-4:4);
   run.clearObjects();
  }
  run.seek(88);run.update(.02,20000);
  assert.equal(run.rainbow.spawned,2);assert.equal(run.rainbow.active,false);
  assert.ok(!run.read().objects.some(o=>o.type==='rainbow'));
  if(stage!==4){run.advanceStage();tick(10);assert.equal(run.rainbow.spawned,0)}
 }
 run.rainbow.activate();run.startGame();
 assert.equal(run.rainbow.active,false);assert.equal(run.rainbow.spawned,0);assert.equal(run.read().lives,3);
});
test('Rainbow trial collects in the centre without steering and never writes a record',async()=>{
 const snapshot=[...storage.entries()];
 globalThis.location.search='?regenbogen=1';document.body.classList.add('ready');
 const trial=(await import('data:text/javascript;base64,'+Buffer.from(source+'\n// rainbow demo').toString('base64'))).run;
 await trial.mobileReady;
 assert.equal(element('start').textContent,'REGENBOGEN TESTEN');
 trial.startGame();trial.update(3.01,4000);
 for(let i=1;i<=128;i++)trial.update(.05,4000+50*i);
 trial.renderRide(.016);
 assert.equal(trial.rainbow.spawned,1);assert.ok(trial.rainbow.remaining>19);
 assert.equal(trial.waterSpeed(),56);trial.pauseGame();
 assert.deepEqual([...storage.entries()],snapshot);
 globalThis.location.search='';
});
