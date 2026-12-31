import * as T from '../three.module.js';
import {acornModel} from './acorn.js';
import {addMesh,bakeMeshes} from './geometry.js';
import {createSharkWake,animateShark} from './shark-motion.js';
import {INTRO,WARNING,HIT_RADIUS,onTarget} from './boss-fight.js';

const smooth=(a,b,t)=>T.MathUtils.smoothstep(t,a,b);
const lit=(color,opacity=1)=>new T.MeshBasicMaterial({color,toneMapped:false,
 fog:false,side:T.DoubleSide,transparent:opacity<1,opacity,depthWrite:opacity===1});
const white=lit(0xffffd6),orange=lit(0xff5b0d),gold=lit(0xffca18),red=lit(0xff2e16),aqua=lit(0x74ffec);
const ringGeo=new T.RingGeometry(.9,1,52);
function ring(g,mat,r,y){
 const m=addMesh(g,ringGeo,mat,0,y,0);
 m.scale.setScalar(r);m.rotation.x=-Math.PI*.5;return m;
}
// A centred camera keeps the same steering range on every phone. Recalculate
// depth from the two desired screen positions without changing collision X.
export function arenaLayout(aspect){
 const half=Math.max(11.9,7.36/Math.max(.15,aspect)),angle=.727,zoom=Math.tan(.395);
 const c=Math.cos(angle),s=Math.sin(angle),distance=half/zoom;
 const depth=(.86*half-1.42*(c+.38*zoom*s))/(s-.38*zoom*c);
 return {y:.9+distance*s+.48*half*c,z:6+distance*c-.48*half*s,pitch:angle,
  fov:.79*180/Math.PI,sharkZ:6-depth,size:Math.min(3.62,half*.218+ .24)};
}
export function cameraBlend(t,won,after){
 return won?1-smooth(.68,2.77,after):smooth(0,INTRO,t);
}
function makeFire(){
 const core=new T.Group();
 const skin=new T.MeshStandardMaterial({color:0xff7c0e,emissive:0xff3e05,emissiveIntensity:.75,roughness:.27});
 addMesh(core,new T.SphereGeometry(.62,24,16),skin);
 const flame=new T.ConeGeometry(1,1,9);flame.rotateX(-Math.PI*.5);
 for(let i=0;i<9;i++){
  const a=i*2.39996,r=.35+i%2*.085;
  const f=addMesh(core,flame,i%2?orange:red,Math.sin(a)*r,Math.cos(a)*r,-.56);
  f.scale.set(.24,.24,1.56+(i%3)*.29);
 }
 addMesh(core,new T.SphereGeometry(.49,18,14),gold,0,.142,.204);
 addMesh(core,new T.SphereGeometry(.315,18,14),white,0,.248,.356);
 const sphere=bakeMeshes(core);
 addMesh(sphere,new T.SphereGeometry(.78,18,12),lit(0xff2400,.25));
 return sphere;
}
function makeNut(){
 const g=new T.Group(),nut=acornModel('gold');nut.scale.setScalar(1.53);
 g.add(nut);
 const halo=new T.Group();
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4;
  const ray=addMesh(halo,new T.OctahedronGeometry(1),i%2?gold:white,Math.cos(a)*1.02,Math.sin(a)*1.02,0);
  ray.scale.set(.076,i%2?.13:.24,.066);ray.rotation.z=a-Math.PI/2;
 }
 g.add(bakeMeshes(halo));return g;
}
function makeMarker(ammo){
 const g=new T.Group(),color=ammo?gold:red;
 ring(g,color,1.09,.025);ring(g,white,.88,.023);
 if(ammo)ring(g,aqua,.74,.018);
 else for(const s of [-1,1])addMesh(g,new T.BoxGeometry(.145,.026,1.32),red,0,.029,0).rotation.y=s*.78;
 return bakeMeshes(g);
}
function dottedPath(color){
 const m=new T.InstancedMesh(new T.SphereGeometry(1,6,5),color,11);
 m.frustumCulled=false;return m;
}
const dot=new T.Object3D();
function drawPath(mesh,x1,z1,x2,z2,t){
 for(let i=0;i<mesh.count;i++){
  const u=(i+t%1)/mesh.count;
  dot.position.set(T.MathUtils.lerp(x1,x2,u),.108,T.MathUtils.lerp(z1,z2,u));
  dot.scale.set(.131,.048,.265);dot.rotation.y=Math.atan2(x2-x1,z2-z1);
  dot.updateMatrix();mesh.setMatrixAt(i,dot.matrix);
 }
 mesh.instanceMatrix.needsUpdate=true;
}
export function createArena(model){
 const group=new T.Group(),body=new T.Group(),shark=new T.Group(),wake=createSharkWake();
 group.name='Florida Keys · Der Bomben-Werfer';
 model.name='obstacleVisual';body.add(model);shark.add(body,wake);group.add(shark);
 // Isolate blinking from the normal sharks and all cached templates.
 const colors=new Map();
 model.traverse(o=>{
  if(!o.isMesh||!o.material.emissive)return;
  const mat=o.material=o.material.clone();
  colors.set(mat,{base:mat.emissive.clone(),intensity:mat.emissiveIntensity});
 });
 const jaw=model.getObjectByName('sharkJaw');
 const templates={fire:makeFire(),ammo:makeNut(),red:makeMarker(false),yellow:makeMarker(true)};
 const pools={},used={};
 function get(kind){
  const pool=pools[kind]??=[],i=used[kind]||0;used[kind]=i+1;
  if(!pool[i]){pool[i]=templates[kind].clone(true);group.add(pool[i])}
  const m=pool[i];m.visible=true;return m;
 }
 const hints=[dottedPath(red),dottedPath(red)],aim=dottedPath(aqua);
 group.add(...hints,aim);
 const lock=ring(group,aqua,1,.087);lock.scale.set(HIT_RADIUS,.89,1);
 const fireGlow=addMesh(group,new T.SphereGeometry(1,18,12),lit(0xff380e,.78));
 const flash=new T.Color(0xff613a);
 const mask=[{type:'shark',group:shark,surfaced:.64}];
 let layout;
 function update(s,player,aspect,after,reduced){
  const won=s.mode==='won',t=s.time+after,charge=s.mode==='telegraph'?s.age/WARNING:0;
  const dive=won?smooth(.09,1.63,after):0,appear=smooth(.12,INTRO,s.time);
  const sting=s.mode==='stunned'?1-smooth(.09,.48,s.age):0;
  const l=layout=arenaLayout(aspect),z=l.sharkZ,k=l.size;
  const mouth=z+1.49*k;
  shark.position.set(s.x,.18-(1-appear)*k*2.05-dive*k*2.45,z-sting*.65);
  shark.scale.setScalar(k);shark.visible=dive<1;
  animateShark(model,wake,22,reduced?0:t*(s.phase===2?1.32:1),0,.18,k);
  const lean=s.mode==='move'?smooth(0,.35,s.age):s.mode==='telegraph'?1-smooth(0,.31,s.age):0;
  body.rotation.y=s.dir*(reduced?.06:.32)*lean*smooth(0,1.3,4.12-Math.abs(s.x));
  const snap=s.mode==='attack'?1-smooth(0,.27,s.age):charge;
  body.rotation.x=-.34-.18*snap-.13*sting+.74*dive;
  body.rotation.z=won?.68*dive:(reduced?0:sting*.22);
  if(jaw)jaw.rotation.x=.075+charge*.49+(s.mode==='attack'?.34*(1-s.age/.27):0);
  const pulse=s.mode==='stunned'?(reduced?.34:.24+.40*(.5+.5*Math.cos(s.age*18.85))):0;
  for(const [mat,{base,intensity}] of colors){
   mat.emissive.copy(base).lerp(flash,pulse);mat.emissiveIntensity=intensity+1.1*pulse;
  }
  fireGlow.visible=charge>0;
  if(fireGlow.visible){
   fireGlow.position.set(s.x,.64*k,mouth);
   fireGlow.scale.setScalar(.32+.6*charge);fireGlow.material.color.copy(s.plans[0].kind==='ammo'?gold.color:red.color);
  }
  for(const name in pools){used[name]=0;for(const m of pools[name])m.visible=false}
  hints.forEach((m,i)=>{
   const p=s.plans[i];m.visible=!!p;
   if(p){m.material=p.kind==='fire'?red:gold;drawPath(m,s.x,mouth,p.x,5.08,reduced?0:t*3)}
  });
  for(const p of [...s.plans,...s.shots]){
   const ammo=p.kind==='ammo',marker=get(ammo?'yellow':'red');
   marker.position.set(p.x,.079,5.74);
   const overRider=1-smooth(.94,1.94,Math.abs(p.x-player));
   marker.scale.setScalar(1.14+.52*overRider+(reduced?0:.10*Math.sin(13*t)));
   if(p.t===undefined)continue;
   const obj=get(p.kind),f=p.t;
   obj.position.set(T.MathUtils.lerp(p.start,p.x,f),T.MathUtils.lerp(.64*k,.59,f)+3.9*f*(1-f),T.MathUtils.lerp(mouth,5.74,f));
   obj.rotation.set(ammo?-.5:0,ammo?t*2:Math.atan2(p.x-p.start,5.74-mouth),ammo?.19:reduced?0:t*5.1);
   obj.scale.setScalar(1);
  }
  drawCounters(s,player,t,reduced,mouth,k,aim,lock,get,onTarget(s,player));
  mask[0].surfaced=shark.visible?.64:1;
 }
 return {group,update,shark,mask,aim,get layout(){return layout}};
}

// Both arenas show the same pickup, aiming line and unguided return throw.
export {makeNut,makeMarker,dottedPath};
export function drawCounters(s,player,t,reduced,mouth,k,aim,lock,get,aligned){
  for(const p of s.landed){
   const nut=get('ammo'),m=get('yellow'),remain=p.life-p.age;
   nut.position.set(p.x,.84+(reduced?0:.089*Math.sin(t*5)),5.74);nut.rotation.set(-.57,t*.81,.18);
   nut.scale.setScalar(.82+.18*smooth(0,.64,remain));m.position.set(p.x,.081,5.74);m.scale.setScalar(.76+.56*remain/p.life);
  }
  aim.visible=s.loaded;lock.visible=aligned;
  if(s.loaded){
   const nut=get('ammo');nut.position.set(player,1.0,3.98);nut.rotation.set(-.53,t*.89,.14);nut.scale.setScalar(.78);
   drawPath(aim,player,3.2,player,mouth,reduced?0:t*2);lock.position.set(player,.089,mouth);
  }
  for(const p of s.returns){
   const nut=get('ammo');nut.position.set(p.x,1+(.64*k-1)*p.t+4.4*p.t*(1-p.t),T.MathUtils.lerp(3.98,mouth,p.t));
   nut.rotation.set(-.55,t*2,reduced?.22:p.t*6.28);nut.scale.setScalar(1);
  }
}
