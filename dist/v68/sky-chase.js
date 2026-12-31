import {makeStorm} from './storm.js';
import {makeRing,makeWake,OPENING} from './gold-ring.js';
import * as T from '../three.module.js';
import {acornModel} from './acorn.js';
import {addMesh,bakeMeshes} from './geometry.js';

export const MAX_SPEED=6, SKY_BONUS=50;
export const SKY_SECONDS=40, FINAL_CHASE=SKY_SECONDS-4;
export const PERFECT=OPENING*.55;
// Mirrored S-curves, then a short slalom and a sprint. All coordinates
// are fractions of the movable field, including during orientation changes.
export const gates=[
 [3.4,.51,.22],[6.1,-.46,-.27],[8.7,-.59,.39],[11.1,.39,.48],
 [13.4,.62,-.13],[15.65,.21,-.51],[17.85,-.56,-.21],[19.96,-.38,.49],
 [22,.51,.36],[24.04,.61,-.3],[26.06,-.31,-.49],[28,-.61,.12],
 [29.9,.26,.54],[31.72,.56,-.18],[33.48,-.42,-.33],[35.18,-.34,.46]
];
// The first two gates introduce the course. Leave recovery gaps before
// sharp changes of direction and a clear last approach to the prize.
const paired=new Set([2,3,5,6,8,9,10,12,13,14]);
const gustScale=.83;
export function gustPosition(index,side,w,h){
 if(!paired.has(index))return null;
 const [,u,v]=gates[index];
 return {x:side*Math.sign(u)*.79*w,y:-Math.sign(v)*.79*h};
}
const smooth=(a,b,t)=>T.MathUtils.smoothstep(t,a,b);
const lit=color=>new T.MeshBasicMaterial({color,toneMapped:false,fog:false});
function makePrize(){
 const target=new T.Group(),nut=acornModel('gold');
 target.name='Goldene Eichel';nut.scale.setScalar(2.42);
 nut.traverse(o=>{
  if(!o.isMesh||!o.material.emissive)return;
  // The gold pickups on the water retain their original finish.
  const mat=o.material=o.material.clone();mat.fog=false;
  mat.metalness=.36;mat.emissive.copy(mat.color);mat.emissiveIntensity=.44;
 });
 target.add(nut);
 const halo=new T.Group();target.add(halo);
 const shine=lit(0xfff49e),amber=lit(0xffbf22);
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6,large=i%3===0;
  const ray=addMesh(halo,new T.OctahedronGeometry(1),large?shine:amber,1.90*Math.cos(a),1.90*Math.sin(a),-.19);
  ray.scale.set(large?.13:.07,large?.47:.19,.08);ray.rotation.z=a-Math.PI/2;
 }
 const gleam=bakeMeshes(halo);halo.removeFromParent();target.add(gleam);
 return {target,nut,gleam};
}
export function createChase(parent){
 const layer=new T.Group(),{target,nut,gleam}=makePrize(),{ring,shine}=makeRing(),{root:storm,animate:lightning}=makeStorm(),wake=makeWake(layer);
 const {root:gust,animate:flicker}=makeStorm();
 gust.name='Gewitterflanke';
 const guide=new T.Mesh(new T.TorusGeometry(2.115,.13,7,48),
   new T.MeshBasicMaterial({color:0xffcb29,fog:false,transparent:true,opacity:.6,depthWrite:false,toneMapped:false}));
 guide.name='Next ring';guide.renderOrder=-1;
 layer.add(target,ring,storm,gust,guide);parent.add(layer);
 const burst=new T.InstancedMesh(new T.OctahedronGeometry(1),lit(0xffffff),44),node=new T.Object3D();
 for(let i=0;i<burst.count;i++)burst.setColorAt(i,new T.Color([0xffae0d,0xffe251,0xfffdd0][i%3]));
 burst.frustumCulled=false;parent.add(burst);
 let hits=0,charge=0,side=1,won=false,gate=0,brake=0,last=0,age=0,finish=0;
 let chain=0,best=0,perfect=false,power=0,turbo=0,accel=0,px=0,py=0;
 function reset(){
  chain=best=power=turbo=accel=px=py=0;perfect=guide.visible=false;
  wake.reset();hits=charge=gate=brake=last=age=finish=0;side=Math.random()<.5?1:-1;won=false;
  layer.visible=burst.visible=ring.visible=storm.visible=gust.visible=false;target.visible=true;
 }
 reset();
 function add(n){charge=T.MathUtils.clamp(charge+n,0,MAX_SPEED)}
 function sparkle(dt,reduced){
  if(!burst.visible)return;
  age+=dt;
  const f=Math.min(1,age/.97);
  if(f>=1){burst.visible=false;return}
  for(let i=0;i<burst.count;i++){
   const a=i*2.39996,r=(reduced?1.8:5.7)*(1-(1-f)**3)*(.39+.61*(i%9)/8);
   node.position.set(Math.sin(a)*r,Math.cos(a)*r-(reduced?0:f*f*2),.45+(i%6)*.31*f);
   node.rotation.z=a+f*3;node.scale.set(.135,.34,.11).multiplyScalar(1-f*f);
   node.updateMatrix();burst.setMatrixAt(i,node.matrix);
  }
  burst.instanceMatrix.needsUpdate=true;
 }
 function update(dt,t,x,y,bounds,reduced,notify){
  layer.visible=true;brake=Math.max(0,brake-dt);finish=smooth(FINAL_CHASE-4,FINAL_CHASE,t);
  turbo=Math.max(0,turbo-dt);
  const w=bounds.width,h=bounds.height;
  ring.visible=storm.visible=gust.visible=guide.visible=false;
  // Resolve at the exact crossing time. Interpolate in normalised coordinates
  // so a late frame or rotation cannot score a ring twice.
  while(gate<gates.length&&t+1e-8>=gates[gate][0]){
   const [arrival,u,v]=gates[gate++],rx=side*u*w,ry=v*h;
   const mix=t>last?T.MathUtils.clamp((arrival-last)/(t-last),0,1):1;
   const cx=T.MathUtils.lerp(px*w,x,mix),cy=T.MathUtils.lerp(py*h,y,mix);
   const distance=Math.hypot(cx-rx,cy-ry),hit=distance<=OPENING;
   wake.cross(arrival,side*u,v,hit);
   if(hit){
    hits++;chain++;best=Math.max(best,chain);add(2);
    perfect=distance<=PERFECT;
    power=(perfect?.9:.62)+.05*Math.min(2,chain-1);
    turbo=Math.max(0,(perfect?1.65:1.15)-(t-arrival));
    notify('ring');
   }else{
    chain=0;perfect=false;
    const q=gustPosition(gate-1,side,w,h);
    if(Math.hypot(cx+rx,cy+ry)<=1.52||(q&&Math.hypot(cx-q.x,cy-q.y)<=1.52*gustScale)){
     add(-1);turbo=power=0;brake=Math.max(0,.65-(t-arrival));notify('storm');
    }
   }
  }
  px=x/w;py=y/h;
  const thrust=power*smooth(0,.43,turbo);
  accel+=(thrust-accel)*(1-Math.exp(-dt*(thrust>accel?15:9)));
  if(accel<.001)accel=0;
  if(gate<gates.length){
   const [arrival,u,v]=gates[gate],remaining=arrival-t;
   const approach=1-smooth(2.54,3.2,remaining);
   const depth=reduced?6:14;
   if(approach>0){
    ring.visible=storm.visible=true;
    ring.position.set(side*u*w,v*h,-remaining*depth);
    storm.position.set(-side*u*w,-v*h,-remaining*depth);
    ring.scale.setScalar(.82+.18*approach);
    storm.scale.setScalar(approach);
    ring.rotation.y=reduced?0:.19*Math.sin(t*2)*smooth(0,1.3,remaining);
    storm.rotation.z=reduced?0:.082*Math.sin(t*4.2);
    lightning(remaining,gate,reduced);
    const q=gustPosition(gate,side,w,h);
    if(q){
     gust.visible=true;
     gust.position.set(q.x,q.y,-remaining*depth);
     gust.scale.setScalar(gustScale*approach);
     gust.rotation.z=reduced?0:-.07*Math.sin(t*3.4);
     flicker(remaining-.37,gate+1,reduced);
    }
    shine(t,0,.49+.51*approach,reduced);
   }
   if(gate+1<gates.length&&remaining<1.38){
    const [next,a,b]=gates[gate+1];
    guide.position.set(side*a*w,b*h,-(next-t)*depth);
    guide.visible=true;guide.material.opacity=.66*(1-smooth(.64,1.38,remaining));
   }
  }
  wake.update(t,bounds,reduced);
  last=t;
  if(!won){
   const gap=MAX_SPEED-charge;
   const z=-((31-.59*Math.min(t,FINAL_CHASE-4))*(1-finish)+gap*1.44);
   // Keep the prize offset from the initial rider, then bring it onto the pickup plane.
   const tx=side*w*(.44*Math.sin(.82*t+.92)),ty=h*(.51+.16*Math.cos(t*1.27));
   target.position.set(tx,ty,z);
   nut.rotation.set(.02,reduced?.22:t*1.41,reduced?-.16:.18*Math.sin(t*2.5));
   gleam.rotation.z=reduced?0:-t*.76;
   if(t>=FINAL_CHASE-1e-8&&gap===0&&Math.hypot(x-tx,y-ty)<1.62){
    won=true;target.visible=false;burst.visible=true;burst.position.set(tx,ty,0);notify('win');
   }
  }
  sparkle(dt,reduced);
 }
 function leave(){layer.visible=false;wake.reset()}
 return {reset,update,leave,sparkle,add,ring,storm,gust,target,burst,wake,
  get hits(){return hits},get passed(){return gate},
  get charge(){return charge},get won(){return won},get slow(){return brake>0},
  get turbo(){return accel},get chain(){return chain},get best(){return best},get perfect(){return perfect},
  get speed(){return (8.75+.56*charge+finish*1.55+accel*4.7)*(brake>0?.60:1)},
  get surge(){return Math.min(1,charge*.068+finish*.54+accel*.68)*(brake>0?.28:1)},
  get tempo(){return 1+finish*.21+accel*.15}};
}
