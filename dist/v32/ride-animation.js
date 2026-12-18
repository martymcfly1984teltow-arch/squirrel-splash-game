const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
// Only the model parts move, never the player collision origin.
export function createSammyAnimation({head,tail,rider}){
 const arm=rider.getObjectByName('sammyCelebrationArm');
 const left=head.getObjectByName('sammyEarL'),right=head.getObjectByName('sammyEarR');
 const eyes=['sammyEyeL','sammyEyeR'].map(n=>head.getObjectByName(n)),brows=['sammyBrowL','sammyBrowR'].map(n=>head.getObjectByName(n)),smile=head.getObjectByName('sammySmile');
 const neutral={headY:head.position.y,headZ:head.position.z,tailY:tail.position.y};
 let steer=0,air=0,recoil=0,delight=0,goldGlance=false;
 function react(kind,allowGlance=true){if(kind==='gold'){delight=1.15;goldGlance=Boolean(allowGlance)}}
 function reset(){
  steer=air=recoil=delight=0;goldGlance=false;for(const e of eyes)if(e)e.scale.y=1;for(const b of brows)if(b){b.position.y=.352;b.rotation.z=0}if(smile){smile.scale.set(1,1,1);smile.position.y=-.308}head.position.y=neutral.headY;head.position.z=neutral.headZ;head.rotation.set(0,Math.PI,0);tail.position.y=neutral.tailY;tail.rotation.set(0,0,0);
  rider.rotation.set(0,0,0);if(arm)arm.rotation.set(0,0,0);if(left)left.rotation.set(0,0,0);if(right)right.rotation.set(0,0,0);
 }
 function update({dt=0,time=0,steering=0,flight=0,jumping=false,jumpProgress=0,boost=0,impact=0,landing=0,ready=false,reduced=false,active=true}={}){
  if(!active&&!ready)return;
  const step=Math.min(.09,Math.max(0,dt)),ease=1-Math.exp(-step*9);
  steer+=(clamp(steering,-1,1)-steer)*ease;air+=(clamp(flight,0,1)-air)*ease;
  recoil+=(clamp(impact,0,1)-recoil)*ease;delight=Math.max(0,delight-step);if(jumping||delight===0)goldGlance=false;
  const motion=reduced?0:1,wind=(ready?.15:.34+boost*.5)*motion;
  const breathing=Math.sin(time*2.7)*.017*motion;
  const bob=(breathing+.025*Math.sin(time*6.3)*wind-.045*air-.028*landing)*motion;
  rider.rotation.x=(.020*air-.015*boost+.016*landing)*motion;
  rider.rotation.z=-steer*.022*motion;
  head.position.y=neutral.headY+bob;head.position.z=neutral.headZ-.042*air*motion;
  // Turn over the right shoulder, fully toward the player at the apex.
  // Phase-derived (not frame-derived) pose guarantees neutral on landing.
  const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
  const cheer=jumping&&!ready?smooth(jumpProgress/.23)*smooth((1-jumpProgress)/.23):0;
  const gesture=cheer*(reduced?.65:1);
  const happy=delight>0?Math.sin(Math.PI*(1-delight/1.15)):0;
  const glance=Math.max(gesture,(!jumping&&!ready&&goldGlance?happy*.67:0)*motion);
  head.rotation.y=Math.PI-(Math.PI-.10)*glance+(ready?.14*Math.sin(time*1.3):.16*steer)*(1-cheer)*motion;
  // A brief, non-blocking blink and expressive brow/mouth shapes.
  const blinkCycle=time%3.8,blink=reduced?0:Math.max(0,1-Math.abs(blinkCycle-3.57)/.105);
  for(const eye of eyes)if(eye)eye.scale.y=Math.max(.08,1-.94*blink-.62*recoil);
  for(let i=0;i<brows.length;i++){const brow=brows[i];if(brow){brow.position.y=.352+.075*(happy+cheer)-.055*recoil;brow.rotation.z=(i===0?1:-1)*.25*recoil}}
  if(smile){smile.scale.set(1+.15*happy,1+.32*cheer+.36*happy+.19*recoil,1);smile.position.y=-.308-.025*cheer;}
  if(arm){arm.rotation.x=1.78*gesture;arm.rotation.z=-.38*gesture;arm.rotation.y=.12*gesture;}
  head.rotation.x=(.035*Math.sin(time*3.1)*wind+.10*air-.045*landing)*motion;
  head.rotation.z=(.038*steer+.10*recoil*Math.sin(time*22)+.04*happy)*motion;
  tail.position.y=neutral.tailY+.016*Math.sin(time*2.4)*motion;
  tail.rotation.z=(.045*Math.sin(time*3.8)*wind-.16*steer)*motion;
  tail.rotation.y=(.09*Math.sin(time*3.15)+.15*steer)*motion;
  tail.rotation.x=(.15*air-.05*boost)*motion;
  if(left){left.rotation.x=(.075*boost+.026*Math.sin(time*6.6))*wind;left.rotation.z=(-.035*steer+.21*recoil)*motion}
  if(right){right.rotation.x=(.075*boost+.030*Math.sin(time*6.9+.9))*wind;right.rotation.z=(-.035*steer-.21*recoil)*motion}
 }
 return {reset,update,react};
}
// Small, peripheral water droplets after landing, not a blocking full-screen flash.
export function createLensSplash(node){
 let wet=0,drift=0,shown=-1,lastSlide=-1;
 function paint(opacity,slide){
  const next=Math.round(opacity*100)/100;
  if(next!==shown){node.style.setProperty('--wet',String(next));shown=next}
  const rounded=Math.round(slide);if(rounded!==lastSlide){node.style.setProperty('--drift',rounded+'px');lastSlide=rounded}
 }
 function trigger(reduced=false){if(!reduced){wet=Math.min(1,Math.max(.82,wet+.35));drift=0}}
 function reset(){wet=0;drift=0;paint(0,0)}
 function update(dt,active,reduced){
  if(reduced){reset();return {wet:0,drift:0}}
  if(!active){paint(0,drift);return {wet,drift}}
  if(wet<=0){paint(0,0);drift=0;return {wet:0,drift:0}}
  const step=Math.max(0,Math.min(dt,.1));wet=Math.max(0,wet-step*.63);drift+=step*16;
  paint(wet*.67,Math.min(26,drift));return {wet,drift};
 }
 reset();return {trigger,reset,update};
}
