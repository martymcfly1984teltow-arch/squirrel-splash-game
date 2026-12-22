import * as T from '../three.module.js';
import {acornModel} from './acorn.js';
import {addMesh,bakeMeshes} from './geometry.js';

export const MAX_SPEED=6, SKY_BONUS=50;
const gates=[6.4,8.1,9.8];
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
function makeRing(){
 const g=new T.Group();g.name='Temporing';
 const glow=lit(0xffcc18);glow.transparent=true;glow.opacity=.28;glow.depthWrite=false;
 for(const [r,w,mat] of [[1.86,.28,glow],[1.87,.143,lit(0xff9d00)],[1.83,.078,lit(0xfffeae)]]){
  addMesh(g,new T.TorusGeometry(r,w,8,56),mat,0,0,r===1.83?.112:0);
 }
 const white=lit(0xffffff),geo=new T.OctahedronGeometry(.22);
 for(let i=0;i<4;i++){
  const a=i*Math.PI*.5;const spark=addMesh(g,geo,white,1.86*Math.cos(a),1.86*Math.sin(a),.22);
  spark.scale.set(.74,1.5,.74);spark.rotation.z=a;
 }
 return g;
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
 const layer=new T.Group(),{target,nut,gleam}=makePrize(),ring=makeRing(),storm=makeStorm();
 layer.add(target,ring,storm);parent.add(layer);
 const burst=new T.InstancedMesh(new T.OctahedronGeometry(1),lit(0xffffff),44),node=new T.Object3D();
 for(let i=0;i<burst.count;i++)burst.setColorAt(i,new T.Color([0xffae0d,0xffe251,0xfffdd0][i%3]));
 burst.frustumCulled=false;parent.add(burst);
 let charge=0,side=1,won=false,gate=0,brake=0,last=0,age=0,finish=0;
 function reset(){
  charge=gate=brake=last=age=finish=0;side=Math.random()<.5?1:-1;won=false;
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
  layer.visible=true;brake=Math.max(0,brake-dt);finish=smooth(10,12.7,t);
  const w=bounds.width,h=bounds.height;
  ring.visible=storm.visible=false;
  // Each pair passes the rider once. Use the crossing time, not a narrow z interval.
  if(gate<gates.length){
   const arrival=gates[gate],delta=t-arrival;
   if(delta>=-1.4){
    const rx=side*(gate===1?-.53:.53)*w,ry=[.31,-.27,.23][gate]*h;
    ring.visible=storm.visible=true;
    ring.position.set(rx,ry,delta*15);storm.position.set(-rx,-ry,delta*15);
    ring.rotation.z=reduced?0:t*1.7;storm.rotation.z=reduced?0:.09*Math.sin(t*5);
    if(last<arrival&&delta>=-1e-8){
     if(Math.hypot(x-rx,y-ry)<=1.86){add(2);notify('ring')}
     else if(Math.hypot(x+rx,y+ry)<=1.52){add(-1);brake=.65;notify('storm')}
     gate++;ring.visible=storm.visible=false;
    }
   }
  }
  last=t;
  if(!won){
   const gap=MAX_SPEED-charge;
   const z=-((27-1.52*Math.min(t,10))*(1-finish)+gap*1.44);
   // Keep the prize offset from the initial rider, then bring it onto the pickup plane.
   const tx=side*w*(.44*Math.sin(.82*t+.92)),ty=h*(.51+.16*Math.cos(t*1.27));
   target.position.set(tx,ty,z);
   nut.rotation.set(.02,reduced?.22:t*1.41,reduced?-.16:.18*Math.sin(t*2.5));
   gleam.rotation.z=reduced?0:-t*.76;
   if(t>=12.7-1e-8&&gap===0&&Math.hypot(x-tx,y-ty)<1.62){
    won=true;target.visible=false;burst.visible=true;burst.position.set(tx,ty,0);notify('win');
   }
  }
  sparkle(dt,reduced);
 }
 function leave(){layer.visible=false}
 return {reset,update,leave,sparkle,add,ring,storm,target,burst,
  get charge(){return charge},get won(){return won},get slow(){return brake>0},
  get speed(){return (8.75+.56*charge+finish*1.55)*(brake>0?.60:1)},
  get surge(){return (charge*.072+finish*.55)*(brake>0?.28:1)},
  get tempo(){return 1+finish*.21}};
}
