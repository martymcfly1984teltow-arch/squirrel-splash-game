import * as T from '../three.module.js';
import {addMesh,block,bakeMeshes,material} from './geometry.js';
import {createAir} from './flight-sky.js';
import {createChase} from './sky-chase.js';
import {createCourseNuts} from './acorn.js';

export const SKY_SECONDS=30, ASCENT=2.1, DESCENT=1.85, SKY_HEIGHT=52;
const clamp=T.MathUtils.clamp;
const smooth=(a,b,t)=>T.MathUtils.smoothstep(t,a,b);
const lit=color=>new T.MeshBasicMaterial({color,toneMapped:false});
const navy=material(0x123160,.36,.25),ice=material(0xe1f8ff,.32,.28);
const orange=material(0xff4a17,.31,.16),aqua=lit(0x45fff2),gold=lit(0xffd12c);

// The lane stays open at water level. Each glass section recedes as
// the camera passes over it, keeping the rider visible through the roof.
export function rocketTunnel(){
 const course=new T.Group(),base=new T.Group();course.name='Rocket tunnel';
 const glass=new T.MeshPhysicalMaterial({color:0x00bcd7,transparent:true,opacity:.30,
  roughness:.23,side:T.DoubleSide,depthWrite:false,metalness:.18});
 for(const sign of [-1,1]){
  block(base,navy,sign*2.62,.26,-3.45,.69,1.3,7.85);
  block(base,ice,sign*2.62,.90,-3.45,.70,.19,7.85);
  block(base,orange,sign*2.62,.45,-3.45,.74,.36,7.86);
  block(base,aqua,sign*2.23,.69,-3.45,.09,.075,7.80);
  for(let i=0;i<5;i++){
   const z=-i*1.52;
   block(base,orange,sign*2.56,1.15,z,.48,.73,.36);
   block(base,ice,sign*2.56,1.40,z,.50,.16,.38);
  }
  for(const z of [-1,-3.4,-5.8]){
   const chevron=block(base,gold,sign*.59,.147,z,1.52,.07,.29);
   chevron.rotation.y=-sign*.51;
  }
 }
 course.add(bakeMeshes(base));
 const panel=new T.CylinderGeometry(2.56,2.56,1.51,36,1,true,-Math.PI/2,Math.PI);
 panel.rotateX(-Math.PI/2);
 for(let i=0;i<5;i++){
  const hoop=new T.Group();hoop.name='Arch '+i;hoop.position.set(0,1.35,-1.52*i);
  if(i<4)addMesh(hoop,panel,glass,0,0,-.76);
  const arc=(r,d,m,z=0)=>addMesh(hoop,new T.TorusGeometry(r,d,9,38,Math.PI),m,0,0,z);
  arc(2.56,i===0||i===4?.31:.16,i===0||i===4?orange:navy);
  arc(2.52,.059,i===0?gold:aqua,i===0||i===4?.32:.16);
  if(!i){
   arc(2.83,.065,ice,.13);
   // Lit rocket badge on the entrance arch.
   const badge=new T.Group();badge.position.set(0,2.96,.464);badge.rotation.x=-.19;
   addMesh(badge,new T.CircleGeometry(.97,40),navy);
   addMesh(badge,new T.TorusGeometry(.912,.065,8,36),gold,0,0,.03);
   const fuselage=addMesh(badge,new T.SphereGeometry(1,18,14),ice,0,.10,.08);
   fuselage.scale.set(.25,.55,.13);
   addMesh(badge,new T.ConeGeometry(.202,.28,18),orange,0,.533,.10);
   addMesh(badge,new T.CircleGeometry(.139,18),navy,0,.17,.221);
   addMesh(badge,new T.CircleGeometry(.103,18),aqua,0,.17,.225);
   for(const side of [-1,1])addMesh(badge,new T.ConeGeometry(.16,.53,12),orange,.25*side,-.16,.077).rotation.z=side*.45;
   addMesh(badge,new T.ConeGeometry(.148,.358,16),gold,0,-.542,.099).rotation.x=Math.PI;
   hoop.add(badge);
  }
  course.add(hoop);
 }
 return course;
}

export function passArches(tunnel){
 for(let i=0;i<5;i++){
  const arch=tunnel.getObjectByName('Arch '+i);
  arch.visible=tunnel.position.z+arch.position.z<6.45;
 }
}

export function skyBounds(aspect){
 const halfH=Math.max(8,7.45/Math.max(.15,aspect));
 const wide=aspect>1;
 return {distance:halfH/Math.tan(Math.PI*.15),offset:halfH*(wide?.295:.216),
  width:Math.min(8.7,halfH*aspect-1.63),height:Math.min(8.65,halfH*(wide?.445:.512))};
}

// The deck accelerates the craft through the tube first. After clearing the
// last hoop the jets swing its nose up and level off above the cloud layer.
export function liftPose(seconds){
 const t=clamp((seconds-.43)/(ASCENT-.43),0,1);
 return {travel:seconds*14+Math.min(seconds,.43)**2*4,
  altitude:.04+(SKY_HEIGHT-1.04)*smooth(0,1,t),
  pitch:1.04*smooth(.0,.32,t)*(1-smooth(.59,1,t)),
  spread:smooth(.14,1,t),blend:smooth(.04,1,t)};
}
export function approachPose(seconds){
 const t=clamp(seconds/DESCENT,0,1);
 return {blend:1-smooth(.02,1,t),pitch:-.61*smooth(0,.37,t)*(1-smooth(.55,.93,t))+.15*Math.sin(Math.PI*smooth(.78,1,t))};
}

function enginePack(){
 const pack=new T.Group();pack.name='Twin jets';
 for(const side of [-1,1]){
  const engine=new T.Group();engine.position.set(1.095*side,.455,.46);pack.add(engine);
  const wing=block(engine,orange,side*.14,.005,0,.98,.12,.8);
  wing.rotation.y=-side*.43;
  const tip=block(engine,ice,side*.524,.136,.204,.12,.41,.69);
  tip.rotation.z=-side*.43;tip.rotation.x=.19;
  block(engine,aqua,side*.565,.306,.23,.13,.082,.658).rotation.x=.19;
  const part=(material,a,b,length,z)=>{
   const m=addMesh(engine,new T.CylinderGeometry(a,b,length,18),material,0,0,z);
   m.rotation.x=Math.PI/2;return m;
  };
  part(ice,.243,.242,1.18,0);part(orange,.242,.008,.45,-.813);
  part(orange,.259,.259,.17,.30);part(navy,.29,.211,.23,.639);
  part(aqua,.25,.25,.084,.775);
  const plume=new T.Group();plume.name='Thrust';plume.position.z=.815;plume.rotation.x=.60;plume.rotation.y=side*.09;engine.add(plume);
  for(const [color,r,length] of [[0xff6921,.222,2.15],[0xffde33,.18,1.52],[0xffffdc,.145,1.03]]){
   const mat=lit(color);mat.transparent=true;mat.opacity=.85;mat.depthWrite=false;
   const cone=addMesh(plume,new T.ConeGeometry(r,length,15),mat,0,0,length/2);
   cone.rotation.x=Math.PI/2;
  }
 }
 return pack;
}

// Seven pickups share a nine-cell lattice. Once collected, an acorn can
// only return in a vacant cell away from Sammy. No timer awards a pickup.
export function createFlight(reflect=()=>{}){
 const view=createAir(),{air}=view,jets=enginePack();
 const group=new T.Group();group.name='Rocket flight';group.position.set(0,SKY_HEIGHT,6);group.add(air);
 const field=new T.Group();field.name='Sky acorns';group.add(field);
 // Flight targets keep their individual poses and hit tests. Only five
 // instanced parts go to the renderer across all seven brown acorns.
 const batch=createCourseNuts(field,reflect),origin=new T.Object3D();
 const items=Array.from({length:7},(_,i)=>{
  const model=batch.pose('brown');field.add(model);
  return {type:'acorn',tier:'brown',group:origin,nut:model,model,phase:i*2.399,cell:-1,u:0,v:0,age:0};
 });
 const chase=createChase(group);reflect(chase.target);reflect(jets);
 let x=0,y=0,caught=0,bounds,wind=0;
 function place(o,initial=false){
  const pool=[];
  for(let n=0;n<9;n++){
   if(n===o.cell||items.some(q=>q.cell===n))continue;
   const u=(n%3-1)*.81,v=(Math.floor(n/3)-1)*.82;
   if(Math.hypot(u*bounds.width-x,v*bounds.height-y)>2.04)pool.push({cell:n,u,v});
  }
  if(!pool.length)return false;
  const p=pool[Math.floor(Math.random()*pool.length)];
  Object.assign(o,p);o.u+=.19*(Math.random()-.5);o.v+=.18*(Math.random()-.5);
  o.model.visible=true;o.age=initial?.4:0;return true;
 }
 function layout(aspect){
  const next={...skyBounds(aspect),aspect};
  if(bounds){x*=next.width/bounds.width;y*=next.height/bounds.height}
  bounds=next;
 }
 function begin(scene,craft,aspect){
  x=y=caught=wind=0;chase.reset();view.start();layout(aspect);
  for(const o of items)o.cell=-1;
  for(const o of items)place(o,true);
  scene.add(group);craft.add(jets);
  jets.visible=false;air.visible=false;field.visible=false;
 }
 function steer(input,dt,aspect){
  if(bounds.aspect!==aspect)layout(aspect);
  const vx=input.right-input.left,vy=input.up-input.down,rate=chase.speed*dt/Math.max(1,Math.hypot(vx,vy));
  x=clamp(x+vx*rate,-bounds.width,bounds.width);y=clamp(y+vy*rate,-bounds.height,bounds.height);
  return {x,y,vx,vy};
 }
 function collect(dt,seconds,reduced,onPickup,notify){
  wind+=dt*chase.surge;
  for(const o of items){
   o.age+=dt;
   if(!o.model.visible){if(o.age<.42||!place(o))continue}
   const t=o.phase+seconds*2.45;
   const px=o.u*bounds.width,py=o.v*bounds.height+(reduced?0:.118*Math.sin(t));
   o.model.position.set(px,py,0);
   o.model.rotation.set(.06,t*.38,reduced?0:.16*Math.sin(t*.57));
   o.model.scale.setScalar(1.09*smooth(0,.21,o.age));
   if(Math.hypot(px-x,py-y)<1.17){
    caught++;chase.add(1);o.model.visible=false;o.age=0;onPickup(px,SKY_HEIGHT+py);
   }
  }
  batch.sync(items);
  chase.update(dt,seconds,x,y,bounds,reduced,notify);
  return caught;
 }
 function animate(time,blend,engine,reduced){
  jets.visible=engine>.01;
  jets.scale.setScalar(engine);
  for(const e of jets.children)e.getObjectByName('Thrust').scale.z=(reduced?.65:.93+.17*Math.sin(time*41))*engine*(1+.52*chase.surge);
  view.update(time+wind,blend,bounds,chase.surge,reduced,x,y);
 }
 // Draw just the flight and its lighting once the sky fills the frame.
 // Restore original visibility before the next game update, even on a failed draw.
 const hidden=[];
 function render(renderer,scene,camera,craft){
  try{
   for(const node of scene.children){
    if(!node.visible||node.isLight||node===craft||node===group||node.name==='ride effects')continue;
    hidden.push(node);node.visible=false;
   }
   renderer.render(scene,camera);
  }finally{
   for(const node of hidden)node.visible=true;
   hidden.length=0;
  }
 }
 function end(){group.removeFromParent();jets.removeFromParent();field.visible=false;batch.clear()}
 return {begin,end,render,steer,collect,animate,chase,view,field,items,group,jets,get caught(){return caught},get bounds(){return bounds}};
}
