import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createOctopusFight,octopusAim,RETRACT,GAP} from '../dist/v53/octopus-fight.js';

function sim(){
 const b=createOctopusFight(),events=[];
 function wait(t,x){
  for(let i=0;i<Math.round(t*100);i++)b.advance(.01,x,(event)=>events.push(event));
 }
 return {...b,wait,events};
}
test('A whirlpool locks the lane once, then only the splash can hurt Sammy',()=>{
 const b=sim();b.wait(2.78,-2);
 const p=b.state().plans[0];assert.equal(p.x,-2);assert.equal(p.at,1.08);
 b.wait(1.07,-2);assert.deepEqual(b.events,['tentacleWarn']);
 b.wait(.01,.6);assert.equal(p.struck,true);assert.equal(p.x,-2);
 b.wait(RETRACT-.01,-2);assert.deepEqual(b.events,['tentacleWarn','slap']);
 b.wait(.01,-2);assert.deepEqual(b.events.slice(-2),['float','pickup']);
 assert.equal(b.state().loaded,true);assert.equal(b.state().plans.length,0);
});
test('Standing on the mark causes exactly one hit. Missing the pickup makes it expire',()=>{
 const b=sim();b.wait(3.86,0);
 assert.deepEqual(b.events,['tentacleWarn','slap','damage']);
 b.wait(RETRACT,2.1);assert.equal(b.state().landed[0].x,0);
 b.wait(4.24,2.1);assert.equal(b.state().landed.length,0);assert.equal(b.launch(0),false);
 assert.equal(b.events.filter(e=>e==='damage').length,1);
 b.lose();const end=b.state();b.wait(4,2);assert.equal(end.mode,'lost');assert.deepEqual(b.state(),end);
});
test('Throwing is vertical, consumes the acorn once and a miss leaves five HP',()=>{
 const b=sim();assert.equal(b.launch(0),false);
 b.wait(2.78,2);b.wait(1.08,-1);b.wait(RETRACT,2);
 assert.ok(octopusAim(b.state(),2));assert.equal(octopusAim(b.state(),-3),false);
 assert.ok(b.launch(-3));assert.equal(b.launch(2),false);b.wait(.56,2);
 assert.equal(b.state().returns[0].x,-3);b.wait(.01,2);
 assert.equal(b.state().hp,5);assert.equal(b.events.at(-1),'miss');
});
for(const fps of [25,30,60,90,120]){
 test('Five precise returns at '+fps+' fps, staggered strikes only after hit three',()=>{
  const b=createOctopusFight(),events=[],waves=[];
  for(let f=0;f<fps*50&&b.state().mode!=='won';f++){
   const s=b.state();
   if(s.loaded){assert.ok(octopusAim(s,s.x));assert.ok(b.launch(s.x))}
   b.advance(1/fps,s.mode==='wave'?2.32:0,(type,p)=>{
    events.push(type);
    if(type==='tentacleWarn'){
     const {plans,hp}=b.state();
     waves.push(plans.length);assert.equal(plans[0].x,0);
     if(hp<=2){
      assert.ok(Math.abs(plans[1].at-p.at-GAP)<1e-8);
      assert.equal(plans[1].arm,-p.arm);assert.ok(plans[1].x<0);
     }
    }
   });
  }
  assert.deepEqual(waves,[1,1,1,2,2]);assert.equal(b.state().hp,0);
  assert.equal(events.filter(e=>e==='slap').length,7);
  assert.equal(events.filter(e=>e==='float').length,5);
  assert.ok(!events.includes('damage'));assert.equal(events.filter(e=>e==='rage').length,1);
  assert.equal(events.at(-1),'win');const end=b.state();
  b.advance(.1,2,()=>assert.fail());assert.deepEqual(b.state(),end);
 });
}
