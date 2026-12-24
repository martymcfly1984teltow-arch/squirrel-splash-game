import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createCounter,createMeter} from '../dist/v60/diagnostics.js';
import {readFile} from 'node:fs/promises';

test('Local opt-in, no storage, remote calls or automatic reporting',async()=>{
 const html=await readFile(new URL('../dist/v60/index.html',import.meta.url),'utf8');
 const js=await readFile(new URL('../dist/v60/diagnostics.js',import.meta.url),'utf8');
 assert.match(html,/get\('debug'\)==='1'\)\{\s+try\{meter=\(await import\('\.\/diagnostics.js'\)/);
 assert.doesNotMatch(js,/sendBeacon|storage|fetch\(|XMLHttpRequest|location\.|userAgent|WebSocket/i);
});
test('Use real frames, discard pauses and include slow frames without simulation clamping',()=>{
 for(const hz of [30,60,90,120]){
  const m=createCounter();for(let i=0;i<=hz;i++)m.frame(i*1000/hz);
  assert.equal(m.read().fps,hz);assert.equal(m.read().average,hz);
  m.pause();m.frame(32000);m.frame(32700);
  assert.equal(m.read().worst,700);assert.equal(m.read().slow,1);
  assert.ok(Math.abs(m.read().seconds-1.7)<1e-6);
  m.reset();assert.equal(m.read().fps,null);assert.equal(m.read().slow,0);
 }
});
test('Meter isolates the active flight, can pause, reports context loss and handles missing WebGL',()=>{
 const handlers={},nothing=()=>{},btn={},close={focus:nothing},area={};
 const elem={style:{},setAttribute:nothing,querySelectorAll:()=>[btn,close],querySelector:()=>area,
  addEventListener:(k,fn)=>{handlers[k]=fn},showModal:nothing};
 let badge,paused=false;
 globalThis.document={createElement:()=>({...elem}),body:{append:b=>{badge=b}},addEventListener:elem.addEventListener};
 globalThis.addEventListener=elem.addEventListener;
 const m=createMeter();m.connect({...elem,domElement:{...elem,width:750,height:1440},info:{render:{calls:34,triangles:18165}}},()=>{paused=true});
 for(let i=0;i<=120;i++)m.frame(i*1000/60,true,i>=60,i<=30);
 assert.match(m.report(),/Raketenflug · 1.0 s\nØ 60 FPS/);assert.match(m.report(),/Lauf · 2.0 s/);
 assert.match(m.report(),/Regenbogen-Boost · 0.5 s/);
 assert.equal(badge.textContent,'60 FPS');badge.onclick();assert.ok(paused&&area.value===m.report());
 m.frame(20000,true,false);m.frame(20016,true,false);assert.doesNotMatch(m.report(),/18000 ms/);
 handlers.webglcontextlost();assert.match(m.report(),/3D-Kontext verloren/);
 handlers.webglcontextrestored();assert.match(m.report(),/WebGL · 750 × 1440/);
 m.reset();assert.match(m.report(),/noch keine Messung/);
 const n=createMeter();n.unavailable();badge.onclick();assert.match(area.value,/Kein WebGL/);
 assert.doesNotMatch(area.value,/0 FPS/);
});
