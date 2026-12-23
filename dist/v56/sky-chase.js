import {makeRing,makeWake,OPENING} from './gold-ring.js';
import * as T from '../three.module.js';
import {acornModel} from './acorn.js';
import {addMesh,bakeMeshes} from './geometry.js';

export const MAX_SPEED=6, SKY_BONUS=50;
export const FINAL_CHASE=26;
export const gates=[
 [3.8,.53,.27],[6.8,-.52,-.30],[9.8,.48,-.41],
 [12.5,.57,.40],[15.2,-.54,.12],[17.9,-.47,-.44],
 [20.45,.54,.07],[23,-.52,.40],[25.5,.46,-.26]
];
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
function makeStorm(){
 const root=new T.Group(),geo=new T.SphereGeometry(1,18,12);
 const colors=[0x34304f,0x514b79,0x716195].map(color=>new T.MeshStandardMaterial({color,roughness:.89,fog:false}));
 for(const [x,y,z,s,i] of [[0,0,0,1.04,1],[-.96,-.13,0,.68,1],[.98,-.21,0,.61,1],[-.58,.28,-.04,.63,2],[.4,.4,0,.82,2],[0,-.34,.31,.94,0]]){
  addMesh(root,geo,colors[i],x,y,z).scale.set(s*1.14,s*.86,s*.78);
 }
 const bolt=new T.Shape();
 [[.02,.52],[-.56,-.39],[-.07,-.39],[-.40,-1.34],[.61,-.04],[.18,-.04],[.58,.52]].forEach(([x,y],i)=>i?bolt.lineTo(x,y):bolt.moveTo(x,y));bolt.closePath();
 addMesh(root,new T.ExtrudeGeometry(bolt,{depth:.07,bevelEnabled:false}),lit(0xffef54),0,0,1.09);
 const g=bakeMeshes(root);g.name='Gewitterwolke';return g;
}
export function createChase(parent){
 const layer=new T.Group(),{target,nut,gleam}=makePrize(),{ring,shine}=makeRing(),storm=makeStorm(),wake=makeWake(layer);
 layer.add(target,ring,storm);parent.add(layer);
 const burst=new T.InstancedMesh(new T.OctahedronGeometry(1),lit(0xffffff),44),node=new T.Object3D();
 for(let i=0;i<burst.count;i++)burst.setColorAt(i,new T.Color([0xffae0d,0xffe251,0xfffdd0][i%3]));
 burst.frustumCulled=false;parent.add(burst);
 let hits=0,charge=0,side=1,won=false,gate=0,brake=0,last=0,age=0,finish=0;
 function reset(){
  wake.reset();hits=charge=gate=brake=last=age=finish=0;side=Math.random()<.5?1:-1;won=false;
  layer.visible=burst.visible=ring.visible=storm.visible=false;target.visible=true;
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
  layer.visible=true;brake=Math.max(0,brake-dt);finish=smooth(22,FINAL_CHASE,t);
  const w=bounds.width,h=bounds.height;
  ring.visible=storm.visible=false;
  // Resolve only the crossing, even if a frame falls just after the gate.
  // Normalised positions survive changes of orientation during the approach.
  while(gate<gates.length){
   const [arrival,u,v]=gates[gate],delta=t-arrival;
   if(delta< -2.02)break;
   const rx=side*u*w,ry=v*h;
   if(delta< -1e-8){
    const approach=smooth(-2.02,-1.73,delta);
    const depth=delta*(reduced?6:14);
    ring.visible=storm.visible=true;
    ring.position.set(rx,ry,depth);storm.position.set(-rx,-ry,depth);
    ring.scale.setScalar(.85+.15*approach);
    storm.scale.setScalar(approach);
    ring.rotation.y=reduced?0:.19*Math.sin(t*2)*smooth(0,1.3,-delta);
    storm.rotation.z=reduced?0:.09*Math.sin(t*5);
    shine(t,0,approach,reduced);break;
   }
   if(last<arrival){
    const hit=Math.hypot(x-rx,y-ry)<=OPENING;
    wake.cross(arrival,side*u,v,hit);
    if(hit){hits++;add(2);notify('ring')}
    else if(Math.hypot(x+rx,y+ry)<=1.52){add(-1);brake=.65;notify('storm')}
   }
   gate++;
  }
  wake.update(t,bounds,reduced);
  last=t;
  if(!won){
   const gap=MAX_SPEED-charge;
   const z=-((31-.85*Math.min(t,22))*(1-finish)+gap*1.44);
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
 return {reset,update,leave,sparkle,add,ring,storm,target,burst,wake,
  get hits(){return hits},get passed(){return gate},
  get charge(){return charge},get won(){return won},get slow(){return brake>0},
  get speed(){return (8.75+.56*charge+finish*1.55)*(brake>0?.60:1)},
  get surge(){return (charge*.072+finish*.55)*(brake>0?.28:1)},
  get tempo(){return 1+finish*.21}};
}
