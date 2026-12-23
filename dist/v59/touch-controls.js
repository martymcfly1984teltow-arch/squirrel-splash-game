// V42: a floating, relative touch joystick with independent hold-to-boost.
// Maximum input is 1, preserving the existing simulation's lateral speed.
export const TOUCH_DEAD_ZONE=6;
export const TOUCH_RADIUS=42;
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
function strength(delta,dead,radius){
 const amount=clamp((Math.abs(delta)-dead)/(radius-dead),0,1);
 return Math.sign(delta)*amount;
}
export function steeringVector(dx,dy,vertical=false,dead=TOUCH_DEAD_ZONE,radius=TOUCH_RADIUS){
 const distance=vertical?Math.hypot(dx,dy):Math.abs(dx);
 if(distance<=dead)return {x:0,y:0};
 if(!vertical)return {x:strength(dx,dead,radius),y:0};
 const power=clamp((distance-dead)/(radius-dead),0,1);
 return {x:dx/distance*power,y:-dy/distance*power};
}
const directions=['left','right','up','down'];
export function createRideControls({input,field,boost,guide,allowed,unlock=()=>{},onAction=()=>{}}){
 let steering=null,boostPointer=null;
 const keys=new Map();
 function capture(el,id){try{el.setPointerCapture?.(id)}catch{}}
 function release(el,id){if(id===null)return;try{if(el.hasPointerCapture?.(id))el.releasePointerCapture(id)}catch{}}
 function showGuide(){
  if(!guide)return;
  const visible=Boolean(steering);
  guide.classList.toggle('hidden',!visible);
  if(!visible)return;
  guide.style.setProperty('--anchor-x',steering.x+'px');guide.style.setProperty('--anchor-y',steering.y+'px');
  guide.style.setProperty('--stick-x',Math.round(steering.dx)+'px');guide.style.setProperty('--stick-y',Math.round(steering.dy)+'px');
 }
 function sync(){
  const v=steering?steeringVector(steering.dx,steering.dy,allowed('up')):{x:0,y:0};
  const axes={left:Math.max(0,-v.x),right:Math.max(0,v.x),up:Math.max(0,v.y),down:Math.max(0,-v.y)};
  const held=new Set(keys.values());
  // An opposing pair of keys still cancels the way it did with the old buttons.
  for(const key of directions)input[key]=allowed(key)?Math.max(axes[key],held.has(key)?1:0):0;
  input.boost=allowed('boost')&&(boostPointer!==null||held.has('boost'));
 }
 function clear(){
  const sid=steering?.id??null,bid=boostPointer;steering=null;boostPointer=null;keys.clear();
  for(const key of directions)input[key]=0;input.boost=false;
  showGuide();release(field,sid);release(boost,bid);
 }
 function start(e){
  if(e.pointerType==='mouse'&&e.button!==0||steering||(!allowed('left')&&!allowed('right')))return;
  e.preventDefault();unlock();steering={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0};capture(field,e.pointerId);sync();showGuide();
 }
 function move(e){
  if(!steering||e.pointerId!==steering.id)return;
  e.preventDefault();
  if(!allowed('left')&&!allowed('right')){end(e);return;}
  const vertical=allowed('up');let dx=e.clientX-steering.x,dy=vertical?e.clientY-steering.y:0;
  if(!vertical)steering.y=e.clientY;
  // Let the neutral point follow long drags rather than requiring the user to
  // cross the entire screen to reverse. Y is ignored throughout the water ride.
  const length=vertical?Math.hypot(dx,dy):Math.abs(dx);
  if(length>TOUCH_RADIUS){const scale=TOUCH_RADIUS/length;dx*=scale;dy*=scale;steering.x=e.clientX-dx;if(vertical)steering.y=e.clientY-dy;}
  steering.dx=dx;steering.dy=dy;sync();showGuide();
 }
 function end(e){
  if(!steering||e.pointerId!==steering.id)return;
  e.preventDefault?.();const id=steering.id;steering=null;sync();showGuide();release(field,id);
 }
 function boostStart(e){
  if(e.pointerType==='mouse'&&e.button!==0||boostPointer!==null||!allowed('boost'))return;
  e.preventDefault();unlock();boostPointer=e.pointerId;capture(boost,e.pointerId);sync();onAction();
 }
 function boostEnd(e){
  if(e.pointerId!==boostPointer)return;
  e.preventDefault?.();const id=boostPointer;boostPointer=null;sync();release(boost,id);
 }
 field.addEventListener('pointerdown',start);
 field.addEventListener('pointermove',move);
 boost.addEventListener('pointerdown',boostStart);
 for(const type of ['pointerup','pointercancel','lostpointercapture']){
  field.addEventListener(type,end);boost.addEventListener(type,boostEnd);
 }
 function keyDown(id,key){if(!allowed(key))return false;const press=key==='boost'&&!keys.has(id);keys.set(id,key);sync();if(press)onAction();return true;}
 function keyUp(id){if(keys.delete(id))sync();}
 // Changing axis permissions must not drop an active finger. Release the
 // boost separately so a hold cannot restart it after resurfacing.
 function changeMode(){
  const bid=boostPointer;boostPointer=null;release(boost,bid);
  for(const [id,key] of keys)if(key==='boost'||!allowed(key))keys.delete(id);
  if(steering&&!allowed('up')){steering.y+=steering.dy;steering.dy=0}
  sync();showGuide();
 }
 return {clear,keyDown,keyUp,changeMode};
}
