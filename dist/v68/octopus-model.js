import * as T from '../three.module.js';
import {addMesh,material,bakeMeshes,tube} from './geometry.js';
import {detail} from './surface-materials.js';
import {RETRACT} from './octopus-fight.js';

const smooth=(a,b,t)=>T.MathUtils.smoothstep(t,a,b);
const sphere=new T.SphereGeometry(1,24,16),pearl=new T.SphereGeometry(1,12,8);
function oval(g,m,x,y,z,w,h,d){
 const o=addMesh(g,w<.12?pearl:sphere,m,x,y,z);o.scale.set(w,h,d);return o;
}
function paints(){
 const skin=detail(new T.MeshPhysicalMaterial({color:0x9b50dc,roughness:.38,clearcoat:.32,clearcoatRoughness:.29}),'octopus',.023);
 return {skin,blush:material(0xff83ac,.45),light:material(0xcf8bf3,.48),dark:material(0x37184d,.55),
  white:material(0xfff8ed,.3),pupil:material(0x191437,.18),iris:material(0x17b3d3,.26),
  coral:material(0xff7850,.48),cream:material(0xffd9ac,.41),
  shine:new T.MeshBasicMaterial({color:0xffffff,toneMapped:false}),
  mint:new T.MeshBasicMaterial({color:0x64ffe6,toneMapped:false})};
}
function starfish(m){
 const raw=new T.Group(),shape=new T.Shape();
 for(let i=0;i<10;i++){
  const a=i*Math.PI/5+Math.PI/2,r=i%2?.089:.219;
  if(i)shape.lineTo(Math.cos(a)*r,Math.sin(a)*r);else shape.moveTo(0,r);
  if(i%2===0)oval(raw,m.cream,.115*Math.cos(a),.115*Math.sin(a),.079,.023,.023,.016);
 }
 shape.closePath();
 addMesh(raw,new T.ExtrudeGeometry(shape,{depth:.045,bevelThickness:.03,bevelSize:.034,bevelSegments:3}),m.coral);
 oval(raw,m.cream,0,0,.079,.049,.049,.023);
 const star=bakeMeshes(raw);star.rotation.set(-.37,-.43,.22);
 star.position.set(-.63,1.76,.39);return star;
}
function mantle(m){
 const raw=new T.Group(),face=new T.Group(),eyes=new T.Group();
 oval(raw,m.skin,0,1.14,-.16,.954,1.045,.898);
 oval(raw,m.skin,0,.68,.055,1.07,.685,.852);
 oval(raw,m.light,0,.48,.42,.815,.481,.557);
 for(const side of [-1,1]){
  oval(raw,m.light,side*.88,1.22,-.16,.314,.161,.247).rotation.z=side*.51;
  oval(raw,m.skin,side*.835,1.12,-.15,.269,.132,.224).rotation.z=side*.48;
  const x=side*.385;
  oval(eyes,m.dark,x,.99,.641,.36,.404,.239);
  oval(eyes,m.white,x,.985,.679,.325,.364,.24);
  oval(eyes,m.iris,x-side*.034,.956,.829,.234,.265,.14);
  oval(eyes,m.pupil,x-side*.041,.955,.863,.202,.232,.145);
  oval(eyes,m.shine,x-.095,.103+1,.977,.068,.074,.031);
  oval(eyes,m.mint,x+.051,.886,.997,.031,.033,.016);
  oval(raw,m.dark,x,1.378,.608,.229,.056,.076).rotation.z=side*.29;
  oval(raw,m.blush,side*.669,.626,.76,.151,.078,.049).rotation.y=side*.35;
  for(let i=0;i<3;i++){
   const r=.056-.012*i;
   oval(raw,i===1?m.mint:m.light,side*(.66+i*.106),1.52-i*.179,.287-i*.09,r,r*.79,r);
  }
  for(let i=0;i<3;i++)oval(raw,m.light,side*(.113+i*.16),1.71-i*.057,.596-.03*i,.052,.044,.04);
 }
 oval(raw,m.dark,0,.524,.977,.154,.119,.078);
 oval(raw,m.blush,0,.481,1.028,.105,.048,.036);
 tube(raw,m.dark,[[-.206,.555,.97],[-.16,.533,.99],[0,.49,1.002],[.16,.533,.99],[.206,.555,.97]],.026,15,7);
 const lids=bakeMeshes(eyes);lids.position.y=-1;
 const pivot=new T.Group();pivot.position.y=1;pivot.add(lids);
 face.add(bakeMeshes(raw),pivot,starfish(m));face.name='Miami · Riesenkrake';
 return {face,pivot};
}
// Six short, curled swimming arms. The two front arms have their own
// articulated paths because their tips must arrive at exact gameplay positions.
function curl(m,side,i){
 const raw=new T.Group(),h=[.32,.68,.36][i],z=[-.98,-.10,.73][i],end=[1.43,1.95,1.64][i];
 const pts=[[.46,.25,z*.3],[1,.126,z*.71],[end-.12,.155,z],[end,h*.79,z+.124],[end-.132,h+.173,z+.27],[end-.32,h+.159,z+.314]]
  .map(([x,y,d])=>new T.Vector3(x*side,y,d));
 const path=new T.CatmullRomCurve3(pts),geo=new T.TubeGeometry(path,27,1,12,false),p=new T.Vector3(),v=new T.Vector3();
 const pos=geo.attributes.position;
 for(let j=0;j<=27;j++){
  const t=j/27;path.getPointAt(t,p);
  for(let n=0;n<13;n++){
   const a=j*13+n;v.fromBufferAttribute(pos,a).sub(p).multiplyScalar(.259*(1-t*t)+.012).add(p);pos.setXYZ(a,v.x,v.y,v.z);
  }
 }
 geo.computeVertexNormals();addMesh(raw,geo,m.skin);
 for(let j=0;j<6;j++){
  const t=.31+j*.108,r=.26*(1-t*t);path.getPointAt(t,p);
  oval(raw,j%2?m.cream:m.blush,p.x,p.y+r*.71,p.z+r*.63,r*.41,r*.29,r*.4);
 }
 const mesh=bakeMeshes(raw);mesh.name='Schwimmarm '+side+' '+i;return mesh;
}

// A moving centreline and parallel cross sections keep the arms round over
// the whole stroke. Geometry, instances and temporary vectors are reused.
function longArm(parent,side,m){
 const segments=37,sides=12,geo=new T.BufferGeometry(),indices=[];
 const attr=(name,k)=>{
  const a=new T.BufferAttribute(new Float32Array((segments+1)*(sides+1)*k),k);
  geo.setAttribute(name,a);a.setUsage(T.DynamicDrawUsage);return a;
 };
 const position=attr('position',3),normal=attr('normal',3),uv=attr('uv',2);
 for(let i=0;i<=segments;i++)for(let j=0;j<=sides;j++){
  const a=i*(sides+1)+j,b=a+sides+1;uv.setXY(a,i/segments,j/sides);
  if(i<segments&&j<sides)indices.push(a,a+1,b,b,a+1,b+1);
 }
 geo.setIndex(indices);const arm=addMesh(parent,geo,m.skin);
 arm.frustumCulled=false;arm.name=side<0?'Tentakel links':'Tentakel rechts';
 const cups=new T.InstancedMesh(pearl,m.cream,13),centres=new T.InstancedMesh(pearl,m.blush,13);
 cups.frustumCulled=centres.frustumCulled=false;parent.add(cups,centres);
 const p=Array.from({length:8},()=>new T.Vector3()),curve=new T.CatmullRomCurve3(p);
 const points=Array.from({length:segments+1},()=>new T.Vector3());
 const tan=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3(),offset=new T.Vector3(),ref=new T.Vector3(1,0,0);
 const node=new T.Object3D(),up=new T.Vector3(0,1,0);
 function stroke(s,t,x,y,z,k,reduced){
  const hit=s.plans.find(a=>a.arm===side),clock=hit?s.age-hit.at:-2;
  const pull=hit?1-smooth(.11,RETRACT,clock):0;
  const reach=hit?smooth(-hit.at,-.32,clock)*pull:0;
  const raised=hit?smooth(-.62,-.19,clock)*(1-smooth(-.18,0,clock)):0;
  const swing=reduced?0:.14*Math.sin(t*3.1+side);
  const target=hit?hit.x:x,lat=n=>x+side*k*n,front=d=>z+d*k;
  const path=(i,l,h,d,tx,ty,tz)=>p[i].set(T.MathUtils.lerp(lat(l),tx,reach),T.MathUtils.lerp(y+h*k,ty,reach),T.MathUtils.lerp(front(d),tz,reach));
  const mid=(front(1)+5.74)*.5;
  p[0].set(lat(.39),y+.32*k,front(.41));
  path(1,.7,.21,.87,lat(1.09),.84,front(1.1));
  path(2,.94,.18,1.23,lat(1.34),-.92,front(1.72));
  path(3,.78,.26,1.57,(target+x)*.5+side*2.35,-1.23,mid);
  path(4,.57,.45,1.69,target+side*1.12,-.56,3.04);
  path(5,.37,.59+swing,1.64,target+side*.78,.43+raised*.98,3.72);
  path(6,.25,.71+swing,1.50,target+side*.35,.38+raised*2.55,4.59);
  path(7,.33,.79+swing,1.37,target,.135+raised*3.58,5.74-raised*.48);
  for(let i=0;i<=segments;i++)curve.getPoint(i/segments,points[i]);
  let idx=0;
  for(let i=0;i<=segments;i++){
   const f=i/segments,point=points[i],rad=k*(.213-.093*f)*(1-.96*smooth(.91,1,f));
   tan.subVectors(points[Math.min(i+1,segments)],points[Math.max(i-1,0)]).normalize();
   if(i===0)u.copy(ref);
   u.addScaledVector(tan,-tan.dot(u)).normalize();v.crossVectors(tan,u).normalize();
   for(let j=0;j<=sides;j++){
    const a=2*Math.PI*j/sides,n=i*(sides+1)+j;
    offset.copy(u).multiplyScalar(Math.cos(a)).addScaledVector(v,Math.sin(a));
    position.setXYZ(n,point.x+rad*offset.x,point.y+rad*offset.y,point.z+rad*offset.z);
    normal.setXYZ(n,offset.x,offset.y,offset.z);
   }
   if(i>=9&&i<=33&&i%2){
    offset.set(0,.69,.72);offset.addScaledVector(tan,-tan.dot(offset)).normalize();
    node.quaternion.setFromUnitVectors(up,offset);node.position.copy(point).addScaledVector(offset,rad*.96);
    node.scale.set(rad*.45,rad*.179,rad*.45);node.updateMatrix();cups.setMatrixAt(idx,node.matrix);
    node.position.addScaledVector(offset,rad*.139);node.scale.multiplyScalar(.57);node.updateMatrix();centres.setMatrixAt(idx++,node.matrix);
   }
  }
  position.needsUpdate=normal.needsUpdate=cups.instanceMatrix.needsUpdate=centres.instanceMatrix.needsUpdate=true;
 }
 return stroke;
}
export function octopusModel(){
 const group=new T.Group(),body=new T.Group(),m=paints(),{face,pivot}=mantle(m);
 const legs=[],arms=[];
 group.add(body);body.add(face);
 for(const side of [-1,1]){
  for(let i=0;i<3;i++){const a=curl(m,side,i);body.add(a);legs.push(a)}
  arms.push(longArm(group,side,m));
 }
 function pose(s,t,l,after,reduced){
  const dive=s.mode==='won'?smooth(.29,1.83,after):0;
  const sting=s.mode==='stunned'?1-smooth(.08,.51,s.age):0;
  const k=l.size*.85,x=s.x,z=l.sharkZ;
  const y=.18-k*2.54*(1-smooth(.09,1.32,s.time)+dive);
  group.visible=dive<1;
  body.position.set(x,y,z);body.scale.setScalar(k);
  face.position.y=reduced?0:.054*Math.sin(t*3.26);
  face.rotation.set(-.46-.11*sting,0,reduced?0:.05*Math.sin(t*2.8)+.22*sting+.5*dive);
  const blink=(t+1.4)%3.27;
  pivot.scale.y=reduced?1:1-.93*Math.sin(Math.PI*Math.min(1,blink/.17));
  for(let i=0;i<legs.length;i++){
   const leg=legs[i],wave=reduced?0:Math.sin(t*3.03+1.3*i);
   leg.rotation.x=wave*.119;leg.rotation.z=wave*.091;
  }
  m.skin.emissive.setHex(s.phase===2?0xb1125c:0xf04581);
  m.skin.emissiveIntensity=s.mode==='stunned'?(reduced?.5:.48+.42*Math.cos(18*s.age)):s.phase===2?.32:0;
  for(const arm of arms)arm(s,t,x,y,z,k,reduced);
 }
 return {group,body,face,pose};
}
