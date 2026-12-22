import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createKingFight,kingAim,BITE_RADIUS} from '../dist/v52/king-fight.js';

function sim(){
 const b=createKingFight(),events=[];
 function wait(t,x){
  for(let i=0;i<Math.round(t*100);i++)b.advance(.01,x,(event)=>events.push(event));
 }
 function surface(){
  wait(2.37,0);wait(2.52,2.4);assert.equal(b.state().mode,'surface');
  assert.equal(b.state().landed[0].x,0);
 }
 return {...b,wait,events,surface};
}
test('The bubbles freeze the target once. Only the closing jaws can hit',()=>{
 const b=sim();b.wait(2.37,-3);
 assert.equal(b.state().mode,'dive');assert.equal(b.state().target,-3);
 b.wait(1.31,-3);assert.deepEqual(b.events,['kingWarn']);
 b.wait(.01,-3+BITE_RADIUS+.01);
 assert.deepEqual(b.events,['kingWarn','snap']);assert.equal(b.state().x,-3);
 b.wait(1.19,-3);assert.equal(b.state().landed.length,0);
 b.wait(.01,2);assert.equal(b.state().landed[0].x,-3);
 b.wait(.1,-3);assert.equal(b.state().loaded,true);
 assert.deepEqual(b.events,['kingWarn','snap','float','pickup']);
});
test('Both edges have a reachable escape lane and a collectible nut',()=>{
 for(const side of [-1,1]){
  const b=sim();b.wait(2.37,side*5.3);assert.equal(b.state().target,side*5);
  b.wait(2.52,side*2.9);assert.equal(b.state().landed[0].x,side*5);
  b.wait(.45,side*5.3);assert.ok(b.state().loaded);assert.ok(!b.events.includes('damage'));
 }
});
test('Standing on the ring hurts once. Death stops the encounter, even during a bite',()=>{
 const b=sim();b.wait(4.5,0);
 assert.deepEqual(b.events,['kingWarn','snap','damage']);assert.equal(b.state().mode,'retreat');
 const trial=createKingFight();
 for(let i=0;i<420;i++)trial.advance(.01,0,event=>{if(event==='damage')trial.lose()});
 const end=trial.state();assert.equal(end.mode,'lost');assert.equal(end.landed.length,0);
 trial.advance(.04,1,()=>assert.fail());assert.deepEqual(trial.state(),end);
});
test('Pickup expires, but a loaded acorn survives a dive without automatic firing or duplicates',()=>{
 const b=sim();b.surface();b.wait(4.31,2.2);assert.equal(b.state().landed.length,0);
 assert.equal(b.launch(0),false);
 const a=sim();a.surface();a.wait(.01,0);a.wait(5.5,0);
 assert.equal(a.state().mode,'dive');assert.equal(a.launch(0),false);
 assert.equal(kingAim(a.state(),a.state().x),false);assert.equal(a.state().loaded,true);
 a.wait(2.4,2.2);assert.equal(a.state().mode,'surface');assert.equal(a.state().landed.length,0);
 assert.equal(a.events.filter(e=>e==='float').length,1);
});
test('Counterthrows cannot home in and even a last-frame throw has time to land',()=>{
 for(const hit of [false,true]){
  const b=sim();b.surface();b.wait(4.29,0);
  const x=hit?b.state().x:3;
  assert.equal(kingAim(b.state(),x),hit);
  assert.ok(b.launch(x));assert.equal(b.launch(x),false);
  b.wait(.54,-5);assert.equal(b.state().returns[0].x,x);
  b.wait(.01,-5);assert.equal(b.state().hp,hit?4:5);
  assert.equal(b.events.at(-1),hit?'hit':'miss');
  if(hit){b.wait(.99,0);assert.equal(b.state().mode,'stunned');b.wait(.01,0);assert.equal(b.state().mode,'prowl')}
 }
});
for(const fps of [25,30,60,90,120]){
 test('Fresh second target, five clean throws and seven bites at '+fps+' fps',()=>{
  const b=createKingFight(),events=[],lanes=[];
  for(let frame=0;frame<fps*50&&b.state().mode!=='won';frame++){
   const s=b.state();
   let x=0;
   if(s.mode==='dive'||s.mode==='snap')x=s.second?-1.5:2.55;
   if(s.mode==='surface')x=s.loaded?s.x:s.target;
   if(s.loaded)assert.ok(b.launch(x));
   b.advance(1/fps,x,(e,p)=>{
    events.push(e);
    if(e==='kingWarn'){
     lanes.push(p.x);assert.equal(b.state().target,x);
     if(b.state().second){assert.ok(b.state().hp<=2);assert.equal(b.state().duration,.94)}
    }
   });
  }
  assert.deepEqual(lanes,[0,0,0,0,2.55,0,2.55]);
  assert.equal(events.filter(e=>e==='snap').length,7);
  assert.equal(events.filter(e=>e==='float').length,5);
  assert.equal(events.filter(e=>e==='rage').length,1);
  assert.ok(!events.includes('damage'));assert.equal(events.at(-1),'win');
  assert.equal(b.state().hp,0);assert.equal(b.state().mode,'won');
  assert.equal(b.launch(0),false);b.advance(.05,0,()=>assert.fail());
 });
}
