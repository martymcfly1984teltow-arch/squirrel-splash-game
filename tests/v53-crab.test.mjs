import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createCrabFight,crabAim,CLAW_X,HIT_X} from '../dist/v53/crab-fight.js';
import {createKingFight} from '../dist/v53/king-fight.js';

function sim(){
 const b=createCrabFight(),events=[];
 function wait(t,x){
  for(let i=0;i<Math.round(100*t);i++)b.advance(.01,x,e=>events.push(e));
 }
 function skip(x){const s=b.state();wait(Math.ceil((s.duration-s.age)*100-1e-6)/100,x)}
 function wave(x=0){skip(x);skip(x);assert.equal(b.state().mode,'wave');return b.state()}
 function expose(){
  const {gap}=wave();skip(gap);skip(gap);
  assert.equal(b.state().mode,'exposed');assert.equal(b.state().loaded,true);
 }
 return {...b,wait,events,wave,expose,skip};
}
test('Both edges have time to reach the central acorn. No damage before a crest reaches the rider',()=>{
 for(const start of [-5.3,5.3]){
  const b=sim(),{gap,duration}=b.wave(start);
  assert.ok(duration>=Math.abs(gap-start)/5.2+.389);
  b.wait(duration-.02,-4.65);assert.equal(b.state().gap,gap);assert.deepEqual(b.events,['crabWarn']);
  b.skip(gap);assert.equal(b.state().mode,'wash');assert.equal(b.state().landed.length,0);
  b.skip(gap);assert.ok(b.state().loaded);
  assert.deepEqual(b.events,['crabWarn','crash','float','pickup']);
 }
});
test('Both sides of the gap match the visual limits, each wave deals damage once at most',()=>{
 for(const d of [-1,1])for(const extra of [0,.001]){
  const b=sim(),{gap,half}=b.wave();
  b.skip(gap+(half+extra)*d);b.wait(.28,0);
  assert.equal(b.events.filter(e=>e==='damage').length,Number(extra>0));
  b.lose();const snapshot=b.state();b.wait(9,1);
  assert.deepEqual(b.state(),snapshot);assert.equal(b.launch(0),false);
 }
});
test('A throw to the shield or other claw misses. A well-aimed last instant return still counts',()=>{
 for(const aim of ['correct','other','shield']){
  const b=sim();b.expose();const s=b.state();
  const x=aim==='correct'?s.x:aim==='other'?s.center+CLAW_X:s.center;
  assert.equal(crabAim(s,x),aim==='correct');
  assert.equal(crabAim(s,s.x+HIT_X+.05),false);
  b.wait(s.duration-.01,x);
  assert.ok(b.launch(x));assert.equal(b.launch(x),false);
  b.wait(.57,s.x);assert.equal(b.state().returns[0].x,x);b.wait(.01,s.x);
  assert.equal(b.state().hp,aim==='correct'?9:10);
  assert.equal(b.events.at(-1),aim==='correct'?'hit':'miss');
 }
});
test('One acorn stays loaded across a closed shield but cannot be thrown until the opening',()=>{
 const b=sim();b.expose();b.skip(1);
 assert.equal(b.state().mode,'brace');assert.ok(b.state().loaded);
 assert.equal(b.launch(1),false);b.skip(1);b.skip(2.2);b.skip(2.2);
 assert.equal(b.state().mode,'exposed');assert.ok(b.state().loaded);
 assert.equal(b.state().landed.length,0);assert.equal(b.events.filter(e=>e==='float').length,1);
});
function pilot(crab,fps){
 const b=crab?createCrabFight():createKingFight(),targets=[],waves=[],events=[];
 let x=0,hits=0;
 for(let f=0;f<fps*100&&b.state().mode!=='won';f++){
  const s=b.state();let dest=x;
  if(s.mode==='wave')dest=s.gap;
  if(s.mode==='dive')dest=s.target+(s.target<0?2.36:-2.36);
  if(s.mode==='exposed'||s.mode==='surface')dest=s.loaded?s.x:crab?s.gap:s.target;
  if(s.loaded&&Math.abs(x-s.x)<.47){
   if(crab)assert.ok(crabAim(s,x));assert.ok(b.launch(x));
   targets.push(s.side);hits++;
  }
  if(Math.abs(x-dest)>.14)x+=Math.sign(dest-x)*5.2/fps;
  b.advance(1/fps,x,ev=>{
   events.push(ev);if(ev==='crabWarn'){
    const a=b.state();assert.ok(Math.abs(a.gap)+a.half<=5.31);
    if(a.second){
     assert.equal(a.phase,3);assert.equal(a.gap,-waves.at(-1));
     assert.equal(a.landed.length,0);
    }
    waves.push(a.gap);
   }
  });
 }
 assert.equal(b.state().mode,'won');assert.equal(b.state().hp,0);
 assert.equal(hits,crab?10:5);assert.ok(!events.includes('damage'));
 if(crab){
  assert.deepEqual(targets,[-1,-1,-1,1,1,1,0,0,0,0]);
  assert.equal(events.filter(e=>e==='rage').length,2);
  assert.equal(events.filter(e=>e==='float').length,10);
  assert.equal(waves.length,14);
 }
 const snapshot=b.state();b.advance(.02,x,()=>assert.fail());assert.deepEqual(b.state(),snapshot);
 return snapshot.time;
}
for(const fps of [20,30,60,90,120]){
 test('Perfect crab run lasts about twice a king run at '+fps+' fps',()=>{
  const king=pilot(false,fps),crab=pilot(true,fps);
  assert.ok(Math.abs(crab/king-2)<.075);
  assert.ok(crab>58&&crab<63);
 });
}
