import * as T from '../three.module.js';
import {addMesh,block,bakeMeshes,material} from './geometry.js';
import {createChase} from './sky-chase.js';
import {acornModel} from './acorn.js';

export const SKY_SECONDS=15, ASCENT=2.1, DESCENT=1.85, SKY_HEIGHT=52;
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

function atmosphere(){
 const air=new T.Group();air.name='Over the Keys';
 const plane=new T.PlaneGeometry(340,132,1,16),cols=[];
 for(let i=0;i<plane.attributes.position.count;i++){
  const v=(plane.attributes.position.getY(i)+66)/132;
  const c=new T.Color(0xffefbb).lerp(new T.Color(0x83e7ff),smooth(.14,.46,v))
    .lerp(new T.Color(0x1386ef),smooth(.36,.74,v)).lerp(new T.Color(0x165bd2),smooth(.68,1,v));
  c.toArray(cols,i*3);
 }
 plane.setAttribute('color',new T.Float32BufferAttribute(cols,3));
 const mat=new T.MeshBasicMaterial({vertexColors:true,fog:false,toneMapped:false});
 const sky=addMesh(air,plane,mat,0,0,-52);sky.name='High sky';sky.renderOrder=-5;
 mat.transparent=true;mat.depthWrite=false;
 // Layered cumulus banks in a single draw call. A clear corridor in the
 // middle keeps every pickup visible against the blue.
 const banks=new T.InstancedMesh(new T.SphereGeometry(1,14,10),new T.MeshStandardMaterial({color:0xf4ffff,roughness:1,fog:false}),112);
 const node=new T.Object3D();
 for(let i=0;i<16;i++){
  const side=i%2?1:-1,k=i>>1;
  const x=side*([5,14,25,39,54,30,18,58][k]),y=[-13,-15,-11,-13,-10,11,17,14][k],z=-14-((i*13)%28);
  for(let b=0;b<7;b++){
   const u=b/3-1,r=2.05+1.23*Math.sin((i+1)*42+b*33);
   node.position.set(x+u*7,y+(1-u*u)*2.1,z+r*.56);
   node.scale.set(3.55+r*.58,1.35+r*.79,2+r*.6);node.updateMatrix();
   banks.setMatrixAt(i*7+b,node.matrix);
  }
 }
 air.add(banks);
 const streaks=new T.InstancedMesh(new T.SphereGeometry(1,6,4),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.55,depthWrite:false}),28);
 streaks.frustumCulled=false;air.add(streaks);
 return {air,sky,banks,streaks,node};
}

// Seven pickups share a nine-cell lattice. Once collected, an acorn can
// only return in a vacant cell away from Sammy. No timer awards a pickup.
export function createFlight(){
 const {air,sky,banks,streaks,node}=atmosphere(),jets=enginePack();
 const group=new T.Group();group.name='Rocket flight';group.position.set(0,SKY_HEIGHT,6);group.add(air);
 const field=new T.Group();field.name='Sky acorns';group.add(field);
 const items=Array.from({length:7},(_,i)=>{
  const model=acornModel('brown');field.add(model);
  return {model,phase:i*2.399,cell:-1,u:0,v:0,age:0};
 });
 const chase=createChase(group);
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
  x=y=caught=wind=0;chase.reset();layout(aspect);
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
  chase.update(dt,seconds,x,y,bounds,reduced,notify);
  return caught;
 }
 function animate(time,blend,engine,reduced){
  jets.visible=engine>.01;
  jets.scale.setScalar(engine);
  for(const e of jets.children)e.getObjectByName('Thrust').scale.z=(reduced?.65:.93+.17*Math.sin(time*41))*engine*(1+.52*chase.surge);
  air.visible=blend>.01;
  // Cross the cloud bank on the way up. Fade the distant sky in behind
  // the approaching 3D clouds without a hard edge above the horizon.
  sky.material.opacity=smooth(.27,.82,blend);
  sky.position.y=0;
  banks.position.y=(1-blend)*8;
  banks.position.x=reduced?0:1.75*Math.sin(time*.34);
  streaks.visible=!reduced&&blend>.62;
  if(!reduced)for(let i=0;i<streaks.count;i++){
   const speed=.15+.05*(i%4);
   const f=(i*.618034+(time+wind)*speed)%1;
   node.position.set((i%2?1:-1)*(bounds.width+.74+i%8),24-48*f,-(i%4)*1.13-1.8);
   node.scale.set(.022,(.18+.85*Math.sin(f*Math.PI))*(1+chase.surge),.026);
   node.updateMatrix();streaks.setMatrixAt(i,node.matrix);
  }
  streaks.instanceMatrix.needsUpdate=true;
 }
 function end(){group.removeFromParent();jets.removeFromParent();field.visible=false}
 return {begin,end,steer,collect,animate,chase,field,items,group,jets,get caught(){return caught},get bounds(){return bounds}};
}
