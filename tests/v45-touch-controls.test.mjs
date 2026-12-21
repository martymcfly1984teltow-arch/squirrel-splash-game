import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRideControls,steeringVector,TOUCH_RADIUS,TOUCH_DEAD_ZONE} from '../dist/v45/touch-controls.js';

function setup(){
 const input={},hide=new Set(),modes={phase:'regular',state:'playing'};
 const surface=()=>{const active=new Set(),handlers=new Map();return {
  addEventListener:(type,fn)=>handlers.set(type,fn),
  fire(type,id,x=100,y=100,extra={}){handlers.get(type)?.({pointerId:id,clientX:x,clientY:y,pointerType:'touch',button:0,preventDefault(){},...extra})},
  setPointerCapture:id=>active.add(id),hasPointerCapture:id=>active.has(id),releasePointerCapture:id=>active.delete(id),active
 }};
 const field=surface(),boost=surface(),guide={classList:{toggle:(k,on)=>on?hide.add(k):hide.delete(k)},style:{setProperty(){}}};
 const allowed=k=>modes.state==='playing'&&(modes.phase==='dive'?k!=='boost':modes.phase==='regular'?k!=='up'&&k!=='down':false);
 const controls=createRideControls({input,field,boost,guide,allowed});controls.clear();
 return {input,field,boost,guide,hide,modes,controls};
}
const zeros=input=>assert.deepEqual([input.left,input.right,input.up,input.down,input.boost],[0,0,0,0,false]);

test('floating analog steering: neutral tap, dead zone, full speed and ignored vertical motion',()=>{
 assert.deepEqual(steeringVector(0,200,false),{x:0,y:0});
 assert.deepEqual(steeringVector(TOUCH_DEAD_ZONE,0,false),{x:0,y:0});
 assert.deepEqual(steeringVector(TOUCH_RADIUS,200,false),{x:1,y:0});
 const partial=steeringVector((TOUCH_DEAD_ZONE+TOUCH_RADIUS)/2,0,false);assert.equal(partial.x,.5);
 assert.equal(steeringVector(-100,0,false).x,-1);
 const {field,input,hide}=setup();field.fire('pointerdown',1,27,370);zeros(input);assert.ok(!hide.has('hidden'));
 field.fire('pointermove',1,48,600);assert.ok(input.right>0&&input.right<1);assert.equal(input.up,0);assert.equal(input.down,0);
 field.fire('pointermove',1,80,600);assert.equal(input.right,1);field.fire('pointerup',1);zeros(input);assert.ok(hide.has('hidden'));
});
test('hold, floating anchor, reversal and pointer identity',()=>{
 const {field,input}=setup();field.fire('pointerdown',3,150,300);field.fire('pointermove',3,280,300);assert.equal(input.right,1);
 field.fire('pointerdown',4,30,50);field.fire('pointermove',4,10,50);field.fire('pointerup',4);assert.equal(input.right,1);
 // Reverse across the floated neutral point, without crossing original touch origin.
 field.fire('pointermove',3,190,300);assert.equal(input.left,1);assert.equal(input.right,0);
 field.fire('lostpointercapture',3);zeros(input);
});
test('boost and steering use independent simultaneous fingers (either order)',()=>{
 const {field,boost,input}=setup();field.fire('pointerdown',8,180,400);boost.fire('pointerdown',9);field.fire('pointermove',8,225,400);
 assert.equal(input.right,1);assert.equal(input.boost,true);
 boost.fire('pointercancel',9);assert.equal(input.right,1);assert.equal(input.boost,false);
 boost.fire('pointerdown',10);field.fire('pointerup',8);assert.equal(input.right,0);assert.equal(input.boost,true);
 field.fire('pointerdown',11,30,60);field.fire('pointermove',11,10,60);assert.ok(input.left>0&&input.boost);
 boost.fire('pointerup',10);field.fire('pointercancel',11);zeros(input);
});
test('Deep Dive four directions and diagonal magnitude never exceed existing speed',()=>{
 const {field,boost,input,modes}=setup();modes.phase='dive';
 field.fire('pointerdown',1,100,100);field.fire('pointermove',1,100,40);assert.equal(input.up,1);assert.equal(input.down,0);
 field.fire('pointerup',1);field.fire('pointerdown',2,100,100);field.fire('pointermove',2,40,160);
 assert.ok(input.left>0&&input.down>0);assert.ok(Math.abs(Math.hypot(input.left,input.down)-1)<1e-10);
 boost.fire('pointerdown',3);assert.equal(input.boost,false);field.fire('pointercancel',2);zeros(input);
});
test('pause, transition and restart clear captures and forbid stale pointers',()=>{
 const {field,boost,input,modes,controls,hide}=setup();field.fire('pointerdown',1);field.fire('pointermove',1,170,100);boost.fire('pointerdown',2);
 modes.state='paused';controls.clear();zeros(input);assert.equal(field.active.size,0);assert.equal(boost.active.size,0);assert.ok(hide.has('hidden'));
 field.fire('pointermove',1,200,100);boost.fire('pointerdown',3);zeros(input);
 modes.state='playing';field.fire('pointermove',1,170,100);zeros(input);
 modes.phase='dive';controls.clear();field.fire('pointerdown',4);field.fire('pointermove',4,100,40);assert.equal(input.up,1);
 modes.phase='loop';controls.clear();field.fire('pointerdown',5);boost.fire('pointerdown',6);zeros(input);
});
test('keyboard remains independent; release of an alias or pointer does not stop another held input',()=>{
 const {field,boost,input,controls}=setup();
 assert.equal(controls.keyDown('ArrowLeft','left'),true);assert.equal(controls.keyDown('KeyA','left'),true);controls.keyUp('KeyA');assert.equal(input.left,1);
 field.fire('pointerdown',1);field.fire('pointermove',1,50,100);controls.keyUp('ArrowLeft');assert.equal(input.left,1);
 assert.equal(controls.keyDown('Space','boost'),true);boost.fire('pointerdown',2);boost.fire('pointerup',2);assert.equal(input.boost,true);
 controls.keyUp('Space');field.fire('pointerup',1);zeros(input);
});
