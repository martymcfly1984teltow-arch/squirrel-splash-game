import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSectionPlan,validateSectionPlan,createSafeFallbackSection} from './track-sections.js';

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
 assert.equal(validateSectionPlan(plan),false);
});
test('section validator preserves a path through a timed slalom',()=>{
 const plan={length:42,events:[{kind:'hazard-coins',offset:0,hazard:{type:'tnt',lane:-3.8},coins:[]},{kind:'hazard-coins',offset:18,hazard:{type:'tnt',lane:3.8},coins:[]}]};
 assert.equal(validateSectionPlan(plan),true);
});
test('fallback section contains only safe coin events',()=>{
 const plan=createSafeFallbackSection({random:fixed(.2)});
 assert.equal(plan.events.length,3);
 assert.ok(plan.events.every(e=>e.kind==='coins'));
 assert.equal(validateSectionPlan(plan),true);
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
