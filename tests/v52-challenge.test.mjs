import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Group} from '../dist/three.module.js';
import {bonusBag,decorateSection,applyBonus} from '../dist/v52/course-upgrades.js';
import {createEagleHunt,attackPlan} from '../dist/v52/eagle.js';
import {createChase} from '../dist/v52/sky-chase.js';
import {createSoundtrack} from '../dist/v52/soundtrack.js';
import {skyBounds} from '../dist/v52/rocket-flight.js';

test('Bonus deck is fair across 300 eligible slots, including skipped course segments',()=>{
 let seed=182;const draw=bonusBag(()=>((seed=seed*16807%2147483647)/2147483647));
 const plan={events:[{kind:'coins',coins:[{lane:0},{lane:1}]}]};
 const orders=new Set();
 for(let i=0;i<100;i++){
  const order=[];
  for(let n=0;n<3;n++){
   decorateSection({events:[]},5,draw);
   assert.equal(decorateSection(plan,3,draw).events[0].bonus,undefined);
   order.push(decorateSection(plan,15*i+5*n+5,draw).events[0].bonus.type);
  }
  orders.add(order.join());assert.deepEqual(order.sort(),['energy','heart','magnet']);
 }
 assert.equal(orders.size,6);
 const {lives,energy,score}=applyBonus('magnet',{lives:1,energy:22,score:125});
 assert.deepEqual([lives,energy,score],[1,22,125]);
});
test('Two eagle encounters per surface map, wait for a clear approach and reset on next map',()=>{
 const e=createEagleHunt(new Group());
 for(const story of [false,true]){
  const early=attackPlan(story,()=>0),late=attackPlan(story,()=>.9999);
  assert.ok(early[0]<late[0]&&early[1]<late[1]&&late[0]+4<early[1]);
  for(let map=0;map<4;map++){
   e.reset(story);assert.equal(e.count,0);
   for(const time of e.plan){
    assert.equal(e.update(.05,{time,x:0,blocked:true}),'');
    assert.equal(e.update(.05,{time,x:0}),'follow');
    assert.equal(e.update(1.65,{time,x:1}),'warning');
    assert.equal(e.target,1);assert.equal(e.remaining,1);
    assert.equal(e.update(.99,{time,x:0}),'');
    assert.equal(e.update(.01,{time,x:-1}),'dodge');
    e.update(1,{time,x:-1});assert.equal(e.bird.visible,false);
   }
   assert.equal(e.count,2);assert.equal(e.update(.05,{time:300,x:0}),'');
  }
 }
});
test('Golden acorn requires pace AND touch. Rings add two, lightning costs one, speed recovers',()=>{
 const c=createChase(new Group()),events=[],bounds=skyBounds(390/844);
 let last=0;
 function step(t,pos={x:0,y:0}){c.update(t-last,t,pos.x,pos.y,bounds,false,e=>events.push(e));last=t}
 step(0);assert.ok(c.target.position.z< -20);assert.equal(c.ring.visible,false);
 const base=c.speed;c.add(1);assert.ok(c.speed>base);
 step(5.5);assert.ok(c.ring.visible&&c.storm.visible);
 step(6.41,c.ring.position);assert.equal(c.charge,3);step(6.46);assert.equal(c.charge,3);
 step(7.7);step(8.13,c.storm.position);assert.equal(c.charge,2);assert.ok(c.slow);
 step(9.4);assert.ok(!c.slow);step(9.8,c.ring.position);
 assert.deepEqual(events,['ring','storm','ring']);assert.equal(c.charge,4);
 step(13);step(13.01,c.target.position);assert.ok(!c.won);
 c.add(3);assert.equal(c.charge,6);step(13.1,{x:0,y:-4});assert.ok(!c.won&&c.tempo>1);
 step(13.12,c.target.position);step(13.15,c.target.position);
 assert.deepEqual(events,['ring','storm','ring','win']);assert.ok(c.won&&c.burst.visible);
 c.leave();c.sparkle(1,false);assert.equal(c.burst.visible,false);
 c.reset();assert.equal(c.charge,0);assert.equal(c.won,false);assert.equal(c.tempo,1);
});
test('Music speeds up and recovers on one audio source, respects disabled music',async()=>{
 const rates=[],sources=[];
 const ctx={currentTime:0,decodeAudioData:async b=>b,
  createBufferSource:()=>({connect(){},start(){sources.push(this)},stop(){},playbackRate:{setTargetAtTime:v=>rates.push(v)}}),
  createGain:()=>({connect(){},gain:{setTargetAtTime(){}}})};
 const player=createSoundtrack({ctx,master:{},fetcher:async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(16)})});
 player.update(1,true);await new Promise(r=>setImmediate(r));
 player.update(1,true,1.21);player.update(1,true,1.21);player.update(1,true);
 assert.deepEqual(rates,[1.21,1]);assert.equal(sources.length,1);
 player.setEnabled(false);player.update(1,true,1.21);assert.equal(player.currentTrack,-1);
});
