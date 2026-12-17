import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSectionPlan,validateSectionPlan,createSafeFallbackSection,getDifficultyProfile} from './track-sections.js';

const fixed=(value)=>()=>value;
test('builder creates a three-event reusable section',()=>{
 const plan=buildSectionPlan({random:fixed(.01),difficulty:1});
 assert.equal(plan.events.length,3);
 assert.ok(plan.length>0);
});
test('coin-only section is always traversable',()=>{
 const plan={length:42,events:[0,1,2].map(i=>({kind:'coins',offset:i*14,coins:[{lane:0,value:1}]}))};
 assert.equal(validateSectionPlan(plan),true);
});
test('one isolated hazard leaves a reachable route',()=>{
 const plan={length:42,events:[{kind:'hazard-coins',offset:0,hazard:{type:'tnt',lane:0},coins:[]}]};
 assert.equal(validateSectionPlan(plan),true);
});
test('three-lane wall at one arrival time is rejected',()=>{
 const plan={length:42,events:[{kind:'hazard-coins',offset:0,hazard:{type:'tnt',lane:-3.8},coins:[]},{kind:'hazard-coins',offset:0,hazard:{type:'tnt',lane:0},coins:[]},{kind:'hazard-coins',offset:0,hazard:{type:'tnt',lane:3.8},coins:[]}]};
 assert.equal(validateSectionPlan(plan,[],{collisionRadius:2.1}),false);
});
test('section validator preserves a path through a timed slalom',()=>{
 const plan={length:42,events:[{kind:'hazard-coins',offset:0,hazard:{type:'tnt',lane:-3.8},coins:[]},{kind:'hazard-coins',offset:18,hazard:{type:'tnt',lane:3.8},coins:[]}]};
 assert.equal(validateSectionPlan(plan),true);
});
test('fallback prefers a reduced section that still contains a hazard',()=>{
 const plan=createSafeFallbackSection({random:fixed(.2)});
 assert.equal(plan.events.length,3);
 assert.ok(plan.events.some(e=>e.kind==='hazard-coins'));
 assert.equal(validateSectionPlan(plan),true);
});
test('difficulty stages are explicitly light, medium and hard',()=>{
 const light=getDifficultyProfile(1),medium=getDifficultyProfile(2),hard=getDifficultyProfile(3);
 assert.equal(light.stage,1);assert.equal(medium.stage,2);assert.equal(hard.stage,3);
 assert.ok(medium.doubleCrossingWeight>light.doubleCrossingWeight);
 assert.ok(hard.doubleCrossingWeight>medium.doubleCrossingWeight);
 assert.ok(medium.doubleHazardChance>light.doubleHazardChance);
 assert.ok(hard.doubleHazardChance>medium.doubleHazardChance);
});

test('ramp lane must be reachable at launch',()=>{
 const plan={length:42,events:[{kind:'ramp',offset:0,lane:3.8,medium:false}]};
 assert.equal(validateSectionPlan(plan,[],{playerX:0,lateralSpeed:0}),false);
 assert.equal(validateSectionPlan(plan,[],{playerX:0,lateralSpeed:5.2}),true);
});

test('moving shark range is included in the safe-lane margin',()=>{
 const plan={length:42,events:[{kind:'hazard-coins',offset:0,hazard:{type:'shark',lane:0},coins:[]}]};
 assert.equal(validateSectionPlan(plan,[],{playerX:0,lateralSpeed:0}),false);
 assert.equal(validateSectionPlan(plan,[],{playerX:0,lateralSpeed:5.2}),true);
});



test('difficulty profile increases challenge as levels rise',()=>{
 const early=getDifficultyProfile(1),middle=getDifficultyProfile(5),late=getDifficultyProfile(12);
 assert.ok(middle.doubleHazardChance>early.doubleHazardChance);
 assert.ok(late.doubleHazardChance>middle.doubleHazardChance);
 assert.ok(middle.mixedCrossingWeight>early.mixedCrossingWeight);
 assert.ok(middle.calmRecoveryWeight<=early.calmRecoveryWeight);
 assert.equal(early.level,1);
 assert.equal(late.level,12);
});
test('higher difficulty can generate a two-hazard event with a remaining coin lane',()=>{
 const values=[.9,.1,0,.999,0,0,.999,.2,.3,.4,.5,.6];let index=0;
 const plan=buildSectionPlan({random:()=>values[index++%values.length],difficulty:12});
 const hazardEvent=plan.events.find(e=>e.kind==='hazard-coins');
 assert.ok(hazardEvent);
 assert.equal(hazardEvent.hazards.length,2);
 assert.equal(hazardEvent.coins.length,1);
 assert.ok(!hazardEvent.hazards.some(h=>h.lane===hazardEvent.coins[0].lane));
});
