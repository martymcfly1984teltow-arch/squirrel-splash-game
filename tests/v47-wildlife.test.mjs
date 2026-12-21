import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/three.module.js';
import {makeBonusVisual,waterSnake,swimSnake,animateBonus} from '../dist/v47/wildlife.js';
import {applyBonus} from '../dist/v47/course-upgrades.js';
import {diveItem,divePoint,DIVE_RIM} from '../dist/v47/special-rules.js';
import {isHazardType,isSwimmingHazard,validatorHazard,diversifyHazards,hazardLabel,resolveJumpLanding} from '../dist/v47/gameplay-variety.js';

test('Everglades converts every planned shark into a gator or snake and retains TNT',()=>{
 const orig=[{type:'shark',lane:-3.8},{type:'tnt',lane:0},{type:'shark',lane:3.8}];
 const seen=new Set(),under=new Set();
 for(let i=0;i<1000;i++){
  const r=i/1000,chosen=diversifyHazards(orig,3,false,()=>r);
  assert.deepEqual(chosen.map(o=>o.lane),[-3.8,0,3.8]);assert.equal(chosen[1].type,'tnt');
  seen.add(chosen[0].type);seen.add(chosen[2].type);
  const values=[0,r];under.add(diveItem(9,10,3,()=>values.shift()));
  for(const lvl of [1,2,4])assert.ok(!diversifyHazards(orig,lvl,false,()=>r).some(h=>h.type==='snake'));
 }
 assert.deepEqual([...seen].sort(),['alligator','snake']);
 assert.deepEqual([...under].sort(),['alligator','snake','tnt']);
 assert.equal(orig[0].type,'shark');
});
test('Snake has a real swimming collision envelope and a single landing hit',()=>{
 assert.ok(isSwimmingHazard('snake')&&isHazardType('snake'));assert.equal(hazardLabel('snake'),'WASSERSCHLANGE!');
 const enemy={type:'snake',x:0,group:new T.Group(),speed:1,phase:0,range:1.3,hit:false};
 enemy.group.position.z=6;
 const check=validatorHazard(enemy);assert.equal(check.type,'shark');assert.equal(check.range,1.3);
 let n=0,safe=0;
 for(let i=0;i<2;i++)resolveJumpLanding([enemy],6,0,14,.01,0,()=>0,()=>n++,()=>safe++);
 assert.equal(n,1);assert.equal(safe,0);
});
test('Travelling body wave follows the head, instances animate independently with shared geometry',()=>{
 const a=waterSnake(),b=waterSnake(),body=a.getObjectByName('Serpentine body'),second=b.getObjectByName(body.name);
 assert.equal(body.geometry,second.geometry);assert.notEqual(body.morphTargetInfluences,second.morphTargetInfluences);
 const untouched=[...second.morphTargetInfluences];
 const get=i=>body.getVertexPosition(i*16+4,new T.Vector3());
 // Compare excursions over a complete cycle, since a sinusoid can revisit
 // the same point twice without the tail being stationary.
 for(const ring of [30,50]){
  const values=Array.from({length:60},(_,i)=>{swimSnake(a,i*2*Math.PI/(60*4.7),.4);return get(ring).x});
  assert.ok(Math.max(...values)-Math.min(...values)>1.05);
 }
 assert.deepEqual(second.morphTargetInfluences,untouched);
 for(let i=0;i<65;i++){
  swimSnake(a,i/30,1);
  const head=a.getObjectByName('Snake head').position;
  assert.ok(Math.abs(get(0).x-head.x)<1e-5);
  const xs=Array.from({length:61},(_,n)=>get(n).x);
  assert.ok(Math.max(...xs)>.24&&Math.min(...xs)<-.24);
 }
});
test('Red heart shares a tip and two lobes, baby turtle has a visible bolt and animated flippers',()=>{
 const heart=makeBonusVisual('heart'),mesh=heart.getObjectByName('Two fused acorns'),p=mesh.geometry.attributes.position;
 const colors=mesh.geometry.attributes.color;let topL=false,topR=false;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i);
  if(y<-.70)assert.ok(Math.abs(x)<.24);
  if(y>.71){if(x<-.30)topL=true;if(x>.30)topR=true}
  assert.ok(colors.getX(i)>colors.getY(i)*1.5);
 }
 assert.ok(topL&&topR);
 const group=new T.Group(),turtle=makeBonusVisual('energy');group.add(turtle);
 const bolt=turtle.getObjectByName('Shell lightning');
 assert.ok(bolt.material.color.r>.95&&bolt.material.color.g>.65);
 const left=turtle.getObjectByName('paddleL'),right=turtle.getObjectByName('paddleR');
 for(let i=0;i<36;i++){
  animateBonus(group,'energy',i*.05,1,false);group.updateMatrixWorld(true);
  assert.equal(left.rotation.z,-right.rotation.z);
  const target=bolt.localToWorld(new T.Vector3(0,.224,0));
  const camera=new T.Vector3(0,group.position.y+6.6,12);const ray=new T.Raycaster(camera,target.sub(camera).normalize());
  assert.equal(ray.intersectObject(group,true)[0].object.name,bolt.name);
 }
 const heartReward=applyBonus('heart',{energy:20,lives:2,score:50});
 assert.equal(heartReward.lives,3);assert.equal(applyBonus('heart',heartReward).lives,3);
 assert.equal(applyBonus('energy',heartReward).energy,60);
});
test('Outward path rises from the depth and avoids automatic collection by idle players',()=>{
 for(let r=.01;r<=DIVE_RIM;r+=.01){
  const v=divePoint(r,0,0);
  assert.ok(Math.abs(Math.hypot(v.x,v.y)-r)<1e-8);
  assert.ok(Math.hypot(v.x,v.y,v.z)>1.12);
 }
});

test('Rounded heart has a wide curved base and no split or triangular point',()=>{
 const mesh=makeBonusVisual('heart').getObjectByName('Two fused acorns');
 const a=mesh.geometry.attributes.position,ns=mesh.geometry.attributes.normal;
 const bottom=new Set();let width=0;
 for(let i=0;i<a.count;i++){
  const y=a.getY(i),x=a.getX(i);
  if(y<-.60)bottom.add(y.toFixed(5));
  if(y<-.70)width=Math.max(width,Math.abs(x));
  if(y<-.763)assert.ok(ns.getY(i)<-.98);
 }
 assert.ok(bottom.size>=9&&width>.16);
});
test('V46 snake geometry, colours and swimming animation are retained',async()=>{
 const {readFile}=await import('node:fs/promises');
 const snakeCode=async v=>(await readFile(new URL('../dist/'+v+'/wildlife.js',import.meta.url),'utf8')).split('function serpentBody()')[1];
 assert.equal(await snakeCode('v47'),await snakeCode('v46'));
});
