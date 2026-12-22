import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createFight,WARNING,STUN,onTarget} from '../dist/v52/boss-fight.js';
import {createRideControls} from '../dist/v52/touch-controls.js';
const eps=1e-6;
function trial(){
 const b=createFight(),events=[];
 let t=0;
 function step(x,dt=.01){
  t+=dt;b.advance(dt,x,(e,p)=>events.push({e,t,p,s:b.state()}));
  return b.state();
 }
 function until(check,x=0){
  for(let i=0;i<1300;i++){const s=step(x);if(check(s))return s}
  assert.fail('Timed out waiting for boss state '+b.state().mode);
 }
 return {b,events,step,until};
}
test('0.5 s locked telegraph at the mouth, alternating fire and acorns. A direct hit cannot be picked up',()=>{
 const {b,events,step,until}=trial();
 let s=until(s=>s.mode==='telegraph',1.8);
 assert.equal(s.hp,5);assert.equal(s.plans[0].kind,'fire');assert.equal(s.plans[0].x,1.8);
 const x=s.x;step(-4,.49);assert.equal(b.state().shots.length,0);
 s=step(-4);assert.equal(s.shots[0].start,x);assert.equal(s.shots[0].x,1.8);
 assert.ok(Math.abs(events[1].t-events[0].t-WARNING)<eps);
 until(s=>!s.shots.length,1.8);assert.equal(events.at(-1).e,'damage');
 s=until(s=>s.mode==='telegraph');assert.equal(s.plans[0].kind,'ammo');
 const pos=s.plans[0].x;
 until(s=>s.shots.length,pos);s=until(s=>!s.shots.length,pos);
 assert.equal(events.at(-1).e,'damage');assert.equal(s.loaded,false);assert.equal(s.landed.length,0);
 assert.equal(b.launch(pos),false);
});
test('A missed acorn floats briefly, expires and never causes contact damage on the surface',()=>{
 const {b,events,until,step}=trial();
 const s=until(s=>s.landed.length),p=s.landed[0];
 assert.equal(p.life,4.65);assert.ok(!b.state().loaded);
 step(p.x,.05);assert.ok(!b.state().loaded);
 for(let i=0;i<460;i++)step(0);
 assert.ok(!b.state().landed.includes(p));assert.equal(b.launch(p.x),false);
 assert.ok(!events.some(a=>a.e==='pickup'));
});
test('Automatic pickup, single shot on a fixed x, a miss and a 1 s hit lock',()=>{
 const {b,until,step,events}=trial();
 const catchOne=()=>{const p=until(s=>s.landed.length).landed[0];return until(s=>s.loaded,p.x)};
 let s=catchOne();const x=s.x>0?-5:5;
 assert.ok(b.launch(x));assert.ok(!b.launch(x));s=step(-x,.35);assert.equal(s.returns[0].x,x);
 step(0,.22);assert.equal(events.at(-1).e,'miss');assert.equal(b.state().hp,5);
 s=catchOne();assert.ok(b.launch(s.x));s=until(s=>s.mode==='stunned');
 const prior=s.x;assert.equal(s.hp,4);step(0,STUN-.01);assert.equal(b.state().mode,'stunned');
 assert.equal(b.state().x,prior);step(0);assert.equal(b.state().mode,'move');
});
test('Five counter-hits at 25–120 Hz. Phase two speeds up, staggers the volley and has a shorter pickup time',()=>{
 for(const fps of [25,30,60,90,120]){
  const b=createFight(),speeds=[0,0,0],events=[];
  let fastAmmo=false,fastFire=false,t=0;
  while(t++<fps*85){
   const prev=b.state();
   let aim=0;
   if(prev.landed.length)aim=prev.landed[0].x;
   if(prev.loaded&&prev.mode!=='stunned')assert.ok(b.launch(prev.x));
   b.advance(1/fps,aim,e=>events.push(e));
   const s=b.state();
   if(s.mode==='won')break;
   assert.equal(s.phase,s.hp>=3?1:2);
   if(s.mode==='move')speeds[s.phase]=Math.max(speeds[s.phase],Math.abs(s.x-prev.x)*fps);
   if(s.phase===2&&s.shots.length===2){
    assert.ok(s.shots[1].duration>s.shots[0].duration);
    assert.ok(Math.abs(s.shots[1].x-s.shots[0].x)>3);
    if(s.shots[0].kind==='ammo'){fastAmmo=true;assert.ok(s.shots[0].life<4.65)}
    else fastFire=true;
   }
  }
  assert.ok(fastAmmo&&fastFire);assert.ok(speeds[2]>speeds[1]*1.6);
  assert.deepEqual(events.filter(e=>['hit','rage','win'].includes(e)),['hit','hit','rage','hit','win']);
  const end=b.state();assert.equal(end.hp,0);assert.equal(end.mode,'won');assert.equal(end.loaded,false);
  for(const key of ['plans','shots','landed','returns'])assert.equal(end[key].length,0);
  b.advance(10,0,()=>assert.fail());assert.deepEqual(b.state(),end);
 }
});
test('Space key is edge-triggered and independent of left/right steering',()=>{
 let presses=0;const el={addEventListener(){}},input={};
 const c=createRideControls({field:el,boost:el,input,allowed:k=>['boost','left','right'].includes(k),onAction:()=>presses++});
 c.keyDown('ArrowLeft','left');c.keyDown('Space','boost');c.keyDown('Space','boost');
 assert.equal(presses,1);assert.equal(input.left,1);c.keyUp('Space');assert.equal(input.boost,false);
 c.keyDown('Space','boost');assert.equal(presses,2);c.clear();
});
test('The turquoise cue accounts for flight time, changes of direction, the windup and a stunned target',()=>{
 const s={loaded:true,x:0,dir:1,phase:2,age:.05,moveFor:1.1,mode:'move'};
 assert.equal(onTarget(s,-1),false);
 assert.equal(onTarget(s,1.9),true);
 assert.equal(onTarget({...s,x:4.08},1.7),true);
 assert.equal(onTarget({...s,mode:'telegraph'},0),true);
 assert.equal(onTarget({...s,mode:'stunned'},0),false);
 assert.equal(onTarget({...s,loaded:false},1.9),false);
});
