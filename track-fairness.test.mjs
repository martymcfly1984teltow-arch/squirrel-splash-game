import test from 'node:test';
import assert from 'node:assert/strict';
import { findSafeLandingPosition, isHazardWaveFair, hasRampReservation } from './track-fairness.js';

const hazard = (type, x, z, extra={}) => ({type,x,z,radius:type==='shark'?1.15:1.05,phase:0,speed:0,range:0,...extra});

test('safe landing exists when only one lane is occupied', () => {
  const result = findSafeLandingPosition({
    hazards:[hazard('tnt',0,-36)], playerX:0, worldSpeed:14,
    timeToRamp:1, flightDuration:2, nowMs:0
  });
  assert.notEqual(result,null);
  assert.ok(Math.abs(result)>1.35);
});

test('landing is rejected when every reachable position is covered', () => {
  const hazards=[hazard('tnt',-3.8,-7),hazard('shark',0,-7),hazard('tnt',3.8,-7)];
  const result=findSafeLandingPosition({
    hazards,playerX:0,worldSpeed:14,timeToRamp:0,flightDuration:1,
    lateralSpeed:0,lateralBounds:5.3
  });
  assert.equal(result,null);
});

test('hazard wave remains fair if at least one lane is open', () => {
  assert.equal(isHazardWaveFair([],hazard('shark',0,-36),{worldSpeed:28,horizon:1}),true);
});

test('hazard wave is rejected when all three lanes are blocked', () => {
  const existing=[hazard('tnt',-3.8,-36),hazard('tnt',0,-36)];
  assert.equal(isHazardWaveFair(existing,hazard('shark',3.8,-36),{worldSpeed:28,horizon:1}),false);
});

test('ramp reservation is detected only inside the approach window', () => {
  const near={type:'ramp',group:{position:{z:-20}}};
  const far={type:'ramp',group:{position:{z:-50}}};
  assert.equal(hasRampReservation([near]),true);
  assert.equal(hasRampReservation([far]),false);
});
