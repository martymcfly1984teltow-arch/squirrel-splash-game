import * as THREE from '../three.module.js';
import {detail} from './surface-materials.js';
import {addMesh,ellipsoid,material,bakeMeshes} from './geometry.js';

// Rounded, tapering Catmull-Rom tube, used for crocodilian tail and eight
// tentacles. Ends smoothly close and normals are recalculated.
function sculptedTube(g,mat,points,radii,steps=32,sides=16){
 const path=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
 const geo=new THREE.TubeGeometry(path,steps,1,sides,false),pos=geo.attributes.position;
 const p=new THREE.Vector3();
 for(let i=0;i<=steps;i++){
  const t=i/steps,u=t*(radii.length-1),k=Math.min(radii.length-2,Math.floor(u));
  const r=THREE.MathUtils.lerp(radii[k],radii[k+1],u-k),c=path.getPointAt(t);
  for(let j=0;j<=sides;j++){const v=i*(sides+1)+j;p.fromBufferAttribute(pos,v).sub(c).multiplyScalar(Math.max(.004,r)).add(c);pos.setXYZ(v,p.x,p.y,p.z)}
 }
 geo.computeVertexNormals();geo.computeBoundingSphere();return addMesh(g,geo,mat);
}
const eyeWhite=material(0xfff0ce,.27),pupil=material(0x151b18,.18),shine=material(0xffffff,.17),tooth=material(0xfff3d9,.39),mouth=material(0x3e2427,.71);
function eye(g,x,y,z,skin,iris,scale=1){
 ellipsoid(g,skin,x,y,z,.27*scale,.24*scale,.24*scale);
 ellipsoid(g,eyeWhite,x,y+.015*scale,z+.157*scale,.19*scale,.18*scale,.10*scale);
 ellipsoid(g,iris,x,y+.005*scale,z+.235*scale,.135*scale,.135*scale,.051*scale);
 ellipsoid(g,pupil,x,y+.005*scale,z+.278*scale,.051*scale,.115*scale,.021*scale);
 ellipsoid(g,shine,x-.035*scale,y+.072*scale,z+.293*scale,.031*scale,.036*scale,.013*scale);
}
function teeth(g,x,y,z,len,upper){
 const t=addMesh(g,new THREE.ConeGeometry(len*.38,len,12),tooth,x,y,z);
 if(upper)t.rotation.z=Math.PI;
}
export function makeAlligator(variant=0){
 const raw=new THREE.Group(),g=new THREE.Group(),jawRaw=new THREE.Group();
 const skin=detail(material([0x557c3b,0x446e36,0x68764a][variant],.47,.035),'gator',.043);
 const back=detail(material(0x344c29,.62),'gator',.048),light=detail(material(0x9dae68,.61),'gator',.028);
 const under=material(0xdac28c,.61),iris=material(0xf1ba48,.27,.12),nostril=material(0x263628,.85);
 // Low oval body, broad U-shaped jaws with snout turned toward the driver.
 ellipsoid(raw,skin,0,.37,-.45,.84,.42,1.42);
 ellipsoid(raw,under,0,.13,-.30,.72,.23,1.24);
 ellipsoid(raw,skin,0,.55,.72,.79,.43,.78);
 ellipsoid(raw,mouth,0,.295,1.44,.69,.15,.78);
 ellipsoid(jawRaw,under,0,-.09,.70,.68,.15,.79);
 ellipsoid(raw,skin,0,.47,1.52,.70,.26,.81);
 ellipsoid(raw,light,0,.56,1.70,.57,.17,.51);
 for(const side of [-1,1]){
  eye(raw,side*.54,.76,.80,back,iris,1.02);
  ellipsoid(raw,back,side*.54,.97,.79,.24,.082,.23).rotation.z=side*.16;
  ellipsoid(raw,nostril,side*.26,.60,2.13,.098,.052,.059).rotation.x=.26;
  for(let i=0;i<6;i++)teeth(raw,side*(.56-.024*i),.335,1.0+i*.19,.12+(i%3)*.035,true);
  for(let i=0;i<4;i++)teeth(jawRaw,side*(.59-.035*i),0,.39+i*.24,.12+(i%2)*.025,false);
  // Four swept limbs and dark claws; recognizable alligator silhouette.
  for(const z of [-1.0,.25]){
   const limb=ellipsoid(raw,skin,side*.73,.20,z,.46,.17,.24);limb.rotation.y=side*.27;
   ellipsoid(raw,light,side*1.04,.15,z+.13,.25,.107,.22);
  }
  for(let i=0;i<6;i++){
   const z=.24-i*.39,scute=ellipsoid(raw,back,side*.31,.73-.021*i,z,.20,.125,.19);
   scute.rotation.y=side*.18;
  }
 }
 for(let i=0;i<7;i++)ellipsoid(raw,back,0,.78-.024*i,.39-i*.35,.19,.15,.22);
 g.add(bakeMeshes(raw));const jaw=bakeMeshes(jawRaw);jaw.name='alligatorJaw';jaw.position.set(0,.28,.72);g.add(jaw);
 const tr=new THREE.Group();
 sculptedTube(tr,skin,[[0,.0,0],[.09,.02,-.58],[.18,.05,-1.15],[-.10,.09,-1.71],[-.31,.10,-2.14]],[.38,.29,.19,.085,.006]);
 for(let i=0;i<5;i++)ellipsoid(tr,back,.08*Math.sin(i),.25-i*.037,-.22-i*.34,.13-i*.015,.105-i*.012,.15-i*.014);
 const tail=bakeMeshes(tr);tail.name='alligatorTail';tail.position.set(0,.27,-1.37);g.add(tail);g.name='Front-facing Everglades alligator';return g;
}
export function makeKraken(){
 const g=new THREE.Group(),raw=new THREE.Group();
 const skin=detail(new THREE.MeshPhysicalMaterial({color:0x9b456d,roughness:.38,metalness:.035,clearcoat:.37,clearcoatRoughness:.35}),'octopus',.023);
 const rose=detail(material(0xc67689,.48),'octopus',.019),dark=material(0x603452,.45),sucker=material(0xf3bdad,.55),iris=material(0xffbc47,.30);
 // Large soft mantle, alert eyes and curled eight arms, not a reskinned shark.
 ellipsoid(raw,skin,0,1.01,-.30,1.03,1.12,.87);
 ellipsoid(raw,rose,0,.66,.23,.88,.68,.66);
 const dome=ellipsoid(raw,skin,0,1.70,-.47,.83,.62,.73);dome.rotation.x=-.19;
 for(const side of [-1,1]){
  eye(raw,side*.47,1.12,.48,dark,iris,1.18);
  ellipsoid(raw,dark,side*.48,1.37,.48,.28,.09,.19).rotation.z=side*.22;
  for(let i=0;i<5;i++)ellipsoid(raw,rose,side*(.83+.025*Math.sin(i)),.87+i*.18,-.34+.055*Math.cos(i),.075,.055,.07);
 }
 ellipsoid(raw,mouth,0,.65,.79,.22,.115,.065);
 g.add(bakeMeshes(raw));
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4+.22,cs=Math.cos(a),sn=Math.sin(a);
  const local=(r,y,b=0)=>[cs*r-sn*b,y,sn*r+cs*b];
  const arm=new THREE.Group();
  const pts=[local(.57,.30),local(.99,.16),local(1.43,.10,.08),local(1.76,.18,.20),local(1.84,.63,.36),local(1.57,.79,.48)];
  sculptedTube(arm,skin,pts,[.255,.239,.185,.126,.074,.006],28,14);
  // Rounded suction cups remain visible along the upturned inner arm.
  for(let k=0;k<6;k++){
   const r=.83+k*.15,y=.30-(k<3?k*.028:.09)+(k>3?(k-3)*.16:0),p=local(r,y,.16*Math.max(0,k-2)/3);
   const size=.115-k*.010;
   const cup=ellipsoid(arm,sucker,...p,size,.055,size);cup.rotation.z=.12;
   ellipsoid(arm,dark,p[0],p[1]+.050,p[2],size*.50,.016,size*.50);
  }
  const b=bakeMeshes(arm);b.name='krakenArm'+i;
  // A GPU morph bends the tips with the suction cups attached, instead of
  // merely rotating a stiff limb. Geometry and morph buffers are shared.
  b.traverse(o=>{if(!o.isMesh)return;const pos=o.geometry.attributes.position,d=new Float32Array(pos.count*3);
   for(let j=0;j<pos.count;j++){const x=pos.getX(j),z=pos.getZ(j),r=Math.hypot(x,z),flex=THREE.MathUtils.smoothstep(r,.65,1.90);
    d[j*3]=-cs*.13*flex;d[j*3+1]=.40*flex;d[j*3+2]=-sn*.13*flex;}
   o.geometry.morphAttributes.position=[new THREE.BufferAttribute(d,3)];o.geometry.morphTargetsRelative=true;o.updateMorphTargets();
  });g.add(b);
 }
 g.name='Gulf sunset eight-armed kraken';return g;
}
const joints=new WeakMap();
export function animateCreature(model,type,time,phase){
 if(type==='alligator'){
  if(!joints.has(model))joints.set(model,{tail:model.getObjectByName('alligatorTail'),jaw:model.getObjectByName('alligatorJaw')});
  const {tail,jaw}=joints.get(model);
  if(tail)tail.rotation.y=.35*Math.sin(time*3.4+phase);
  if(jaw)jaw.rotation.x=.035+.17*Math.max(0,Math.sin(time*2.3+phase));
  model.position.y=.045*Math.sin(time*2.6+phase);model.rotation.z=.027*Math.sin(time*2.1+phase);
 }else if(type==='kraken'){
  model.position.y=.055*Math.sin(time*1.8+phase);model.rotation.y=.10*Math.sin(time*1.3+phase);
  if(!joints.has(model))joints.set(model,Array.from({length:8},(_,i)=>model.getObjectByName('krakenArm'+i)));
  const arms=joints.get(model);
  for(let i=0;i<8;i++){const a=arms[i];if(a){a.rotation.y=.105*Math.sin(time*2.2+phase+i*.69);a.rotation.x=.06*Math.sin(time*2.5+i);const curl=.50+.50*Math.sin(time*2.15+phase-i*.85);for(const mesh of a.children)if(mesh.morphTargetInfluences)mesh.morphTargetInfluences[0]=curl}}
 }
}
