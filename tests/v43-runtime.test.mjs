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
const base=new URL('../dist/v43/',import.meta.url);
const html=await readFile(new URL('index.html',base),'utf8');
let source=html.match(/<script type="module">([\s\S]*?)<\/script>/)[1];
source=source.replace("import * as THREE from 'three';",`import * as R from '${new URL('../three.module.js',base).href}';const THREE={...R,WebGLRenderer:class{domElement={};target=null;color=new R.Color();alpha=1;passes=0;setPixelRatio(){}setSize(){}getRenderTarget(){return this.target}setRenderTarget(t){this.target=t}getClearColor(c){return c.copy(this.color)}getClearAlpha(){return this.alpha}setClearColor(c,a){this.color.set(c);this.alpha=a}clear(){}render(s,c){if(this.target)this.passes++}}};`);
source=source.replace(/from '([.][^']+)'/g,(_m,p)=>"from '"+new URL(p,base).href+"'");
source+=`\nexport const run={readInput:()=>({...input}),playerPosition:()=>({x:playerX,y:special?.y}),hud,specialModel,setSpecialStatus,setSpeech,startGame,pauseGame,update,clearObjects,startStory,returnToStory,openStory,closeStory,renderRide,makeObject,collect,collide,resolveLanding,counts,best:id=>storyProgress.best(id),choose:id=>storyMap.choose(id),seek:t=>{elapsed=t;mapTime=t},clearInvulnerability:()=>{invuln=0},protect:()=>{invuln=2},sprayVersion:()=>droplets.version,vortexVersion:()=>diveVisual?.userData.bubbles.instanceMatrix.version,prepare:type=>{schedule={loop:0,dive:0,loopSpawned:type!=='loop',diveSpawned:type!=='dive'};maybeScheduleSpecial();if(!pendingSpecial)throw Error('no pending '+type);pendingSpecial.group.position.z=5.1;playerX=pendingSpecial.x},clearDiveObjects:()=>{for(const o of diveObjects)diveField.remove(o.model);diveObjects=[];diveQueue=[];diveSpawn=999},hitDive:()=>{hitDive(dive)},read:()=>({state,storyOpen,elapsed,mapTime,lives,difficulty,score,energy,acorns,jumps,phase,phaseTime,dive:dive&&{...dive},mission:mission?.id,missionWon,completed:storyProgress.completed,objects:[...objects],counts:{...counts()},invuln})};`;
// Feed the real local gzip files through the game loader in Node.
const savedFetch=globalThis.fetch;
globalThis.fetch=async url=>new Response(await readFile(url));
const {run}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const {preloadMobileModels}=await import('../dist/v43/game-models.js');
const loaded=await preloadMobileModels();
globalThis.fetch=savedFetch;
test('V43 integration loads all eight mobile models',()=>assert.equal(loaded.length,8));
const tick=(sec)=>{for(let i=0;i<Math.round(sec*20);i++)run.update(.05,10000+i*50)};
function startStory(id){if(run.read().state!=='ready')run.returnToStory();if(!run.read().storyOpen)run.openStory();run.startStory(id);run.update(3.01,4000);run.clearObjects()}
function startSpecial(type){run.prepare(type);run.update(.02,4000);run.renderRide(.016)}
test('V43 menu keeps the pending slot inert and routes Zombie Run to its own page',()=>{
 const before=run.read();element('pendingMode').click();assert.equal(globalThis.location.href,undefined);
 assert.equal(run.read().state,before.state);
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
 tick(3);assert.equal(run.read().elapsed,before.elapsed);run.renderRide(.016);tick(2.65);
 const after=run.read();assert.equal(after.phase,'regular');assert.equal(after.acorns-before.acorns,6);assert.equal(after.counts.loops-before.counts.loops,1);assert.equal(after.elapsed,before.elapsed);assert.ok(after.invuln>2);
});
test('Deep Dive: 4 second intro + 40 active, temporary hit, exact entry lives and gold bonus',()=>{
 startStory(1);run.clearInvulnerability();run.collide(run.makeObject('tnt',0,6));assert.equal(run.read().lives,2);
 startSpecial('dive');assert.equal(run.read().phase,'dive-entry');tick(2.25);assert.equal(run.read().phase,'dive-intro');run.renderRide(.016);tick(4);assert.equal(run.read().phase,'dive-active');run.renderRide(.016);
 run.clearDiveObjects();const before=run.read();run.hitDive();assert.equal(run.read().dive.lives,1);
 tick(39.9);assert.equal(run.read().phase,'dive-active');assert.equal(run.read().elapsed,before.elapsed);
 tick(.15);assert.equal(run.read().phase,'dive-exit');assert.equal(run.read().lives,2);assert.equal(run.read().counts.gold-before.counts.gold,15);assert.equal(run.read().counts.diveSuccesses-before.counts.diveSuccesses,1);
 tick(2.05);assert.equal(run.read().phase,'regular');assert.ok(run.read().invuln>2);assert.equal(run.read().lives,2);
});
test('Fatal Deep Dive loses all temporary lives but restores main lives without bonus',()=>{
 startStory(1);run.clearInvulnerability();run.collide(run.makeObject('tnt',0,6));run.clearInvulnerability();run.collide(run.makeObject('tnt',0,6));assert.equal(run.read().lives,1);
 startSpecial('dive');tick(2.25);tick(4);run.clearDiveObjects();const before=run.read();run.hitDive();run.update(.05,9000);assert.equal(run.read().phase,'dive-exit');assert.equal(run.read().counts.gold,before.counts.gold);assert.equal(run.read().counts.diveAttempts,before.counts.diveAttempts+1);
 tick(2.05);assert.equal(run.read().lives,1);assert.equal(run.read().phase,'regular');
});
test('Free play changes world after 90 active seconds, with 10 safe transition seconds',()=>{
 run.returnToStory();run.closeStory();run.startGame();run.update(3.01,5000);run.seek(90);run.update(.05,5000);assert.equal(run.read().phase,'transition');assert.equal(run.read().difficulty,2);assert.equal(run.read().objects.length,0);run.renderRide(.016);tick(9.9);assert.equal(run.read().phase,'transition');tick(.1);assert.equal(run.read().phase,'regular');assert.equal(run.read().mapTime,0);
});

test('V43: cached special model geometry, independent children and instance transforms',()=>{
 for(const type of ['loop','dive','jellyfish']){
  const a=run.specialModel(type),b=run.specialModel(type);assert.notEqual(a,b);assert.equal(a.children.length,b.children.length);
  assert.notEqual(a.children[0],b.children[0]);assert.equal(a.children[0].geometry,b.children[0].geometry);
  a.position.x=9;a.remove(a.children[0]);assert.equal(b.position.x,0);assert.notEqual(a.children.length,b.children.length);
 }
});
test('V43: unchanged HUD and special text generate no further text mutations',()=>{
 run.hud();run.setSpecialStatus('Deep Dive · 40 s');run.setSpeech('Luft');
 const writes=hudWrites;run.hud();run.setSpecialStatus('Deep Dive · 40 s');run.setSpeech('Luft');assert.equal(hudWrites,writes);
 run.setSpecialStatus('Deep Dive · 39 s');assert.equal(hudWrites,writes+1);
});
test('V43: spray array uploads only on actual writes, not paused frames',()=>{
 run.startGame();run.update(3.01,4000);run.renderRide(.016);const active=run.sprayVersion();
 run.renderRide(.016);assert.equal(run.sprayVersion(),active+1);
 run.pauseGame();const paused=run.sprayVersion();run.renderRide(.016);run.renderRide(.016);assert.equal(run.sprayVersion(),paused);run.pauseGame();
});
test('V43: vortex bubble buffer updates only once per changed animation time, pauses intact',()=>{
 run.startGame();run.update(3.01,4000);startSpecial('dive');tick(2.25);assert.equal(run.read().phase,'dive-intro');const initial=run.vortexVersion();
 tick(.25);assert.equal(run.vortexVersion(),initial);run.renderRide(.016);assert.equal(run.vortexVersion(),initial+1);run.renderRide(.016);assert.equal(run.vortexVersion(),initial+1);
 run.pauseGame();const state=run.read();tick(2);run.renderRide(.016);assert.equal(run.vortexVersion(),initial+1);assert.equal(run.read().phaseTime,state.phaseTime);run.pauseGame();
});
test('V43: previously active protection indicator reappears correctly after loop',()=>{
 run.startGame();run.update(3.01,4000);run.protect();run.renderRide(.016);assert.ok(document.body.classList.contains('invulnerable'));
 startSpecial('loop');assert.ok(!document.body.classList.contains('invulnerable'));tick(5.65);assert.equal(run.read().phase,'regular');assert.ok(run.read().invuln>2);run.renderRide(.016);assert.ok(document.body.classList.contains('invulnerable'));
});

function pointer(id,type,pointerId,clientX=100,clientY=100){element(id).listeners[type]?.({pointerId,clientX,clientY,pointerType:'touch',button:0,preventDefault(){}})}
test('V43: free-play continuous drag steering, independent boost, pause resets and no direction buttons',()=>{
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
test('V43: story and Deep Dive use the same surface; vertical is enabled only during active dive',()=>{
 startStory(1);const initial=run.playerPosition().x;
 pointer('steerSurface','pointerdown',30,180,280);pointer('steerSurface','pointermove',30,130,220);run.update(.1,6100);
 assert.ok(run.playerPosition().x<initial);assert.equal(run.readInput().up,0);pointer('steerSurface','pointerup',30);
 startSpecial('dive');tick(2.25);assert.equal(run.read().phase,'dive-intro');pointer('steerSurface','pointerdown',31);pointer('steerSurface','pointermove',31,100,0);assert.equal(run.readInput().up,0);
 tick(4);assert.equal(run.read().phase,'dive-active');run.clearDiveObjects();const before=run.playerPosition().y;
 pointer('steerSurface','pointerdown',32,240,350);pointer('steerSurface','pointermove',32,240,300);run.update(.1,7000);assert.ok(run.playerPosition().y>before);assert.equal(run.readInput().up,1);
 pointer('boost','pointerdown',33);assert.equal(run.readInput().boost,false);
 pointer('steerSurface','pointercancel',32);const y=run.playerPosition().y;run.update(.1,7100);assert.equal(run.playerPosition().y,y);
});
