import * as T from '../three.module.js';
import {addMesh,material,bakeMeshes,tube,tapered} from './geometry.js';
import {detail} from './surface-materials.js';
import {CLAW_X} from './crab-fight.js';

const ball=new T.SphereGeometry(1,24,16),small=new T.SphereGeometry(1,12,8);
const step=(a,b,t)=>T.MathUtils.smoothstep(t,a,b);
function oval(g,m,x,y,z,w,h,d){
 const o=addMesh(g,w<.16?small:ball,m,x,y,z);o.scale.set(w,h,d);return o;
}
function paints(){
 return {shell:detail(new T.MeshPhysicalMaterial({color:0xf44321,roughness:.36,clearcoat:.32}),'skin',.014),
  bright:material(0xff7025,.36),cheek:material(0xffab68,.46),red:material(0xb31c22,.48),
  cream:material(0xffefb5,.39),mouth:material(0x491731,.4),eye:material(0xfffcf6,.26),
  navy:material(0x1b2451,.41),gold:material(0xffbc22,.27,.39,{emissive:0xff8000,emissiveIntensity:.23}),
  pearl:material(0x72ffeb,.16,.12,{emissive:0x06cfdb,emissiveIntensity:.55}),
  iris:material(0x287a98,.24),black:material(0x100f27,.22),
  white:new T.MeshBasicMaterial({color:0xffffff,toneMapped:false})};
}
function extrude(g,shape,m,depth,r){
 shape.closePath();
 const geo=new T.ExtrudeGeometry(shape,{depth,bevelSegments:3,bevelSize:r,bevelThickness:r,curveSegments:9});
 geo.translate(0,0,-.5*depth);return addMesh(g,geo,m);
}
function hat(m){
 const raw=new T.Group(),s=new T.Shape();
 s.moveTo(-.77,0);s.quadraticCurveTo(-1.06,.51,-.82,.38);
 s.bezierCurveTo(-.47,.23,-.47,.74,0,.74);
 s.bezierCurveTo(.47,.74,.47,.23,.82,.38);
 s.quadraticCurveTo(1.06,.51,.77,0);
 s.quadraticCurveTo(0,-.135,-.77,0);
 const edge=s.getPoints(10).map(p=>[p.x,p.y,.165]);extrude(raw,s,m.navy,.214,.069);
 tube(raw,m.gold,edge,.038,66,8);
 oval(raw,m.red,0,-.042,-.018,.84,.105,.336);
 const gold=m.cream;
 addMesh(raw,new T.TorusGeometry(.061,.026,7,18),gold,0,.539,.204);
 tube(raw,gold,[[0,.48,.21],[0,.32,.21],[0,.128,.21]],.033);
 tube(raw,gold,[[-.128,.37,.21],[0,.37,.21],[.128,.37,.21]],.027);
 tube(raw,gold,[[-.215,.264,.21],[-.141,.163,.21],[0,.116,.21],[.141,.163,.21],[.215,.264,.21]],.034);
 for(const d of [-1,1])tapered(raw,gold,[.177*d,.211,.21],[.23*d,.321,.21],.078,.003);
 const cap=bakeMeshes(raw);cap.name='Kapitänshut';cap.position.set(0,1.091,-.04);cap.rotation.z=.098;
 return cap;
}
function hull(m){
 const raw=new T.Group(),eyes=new T.Group(),hinges=[];
 oval(raw,m.shell,0,.174,0,1.255,.923,.78);
 oval(raw,m.red,0,-.263,.05,1.151,.68,.776);
 oval(raw,m.cream,0,-.324,.286,.985,.548,.585);
 for(const d of [-1,1]){
  oval(raw,m.bright,d*.92,.178,.184,.333,.301,.402);
  oval(raw,m.cheek,d*.702,.212,.611,.183,.095,.082);
  for(let i=0;i<3;i++){
   oval(raw,m.cream,d*(.763+.108*i),.443-.08*i,.551-.037*i,.042,.041,.046);
   tapered(raw,m.bright,[d*.96,.61-i*.273,-.044],[d*(1.26+i*.064),.75-i*.27,-.052],.179,.012);
  }
  tapered(raw,m.red,[d*.395,.376,.24],[d*.527,.877,.376],.157,.19);
  oval(eyes,m.red,d*.505,0,-.027,.426,.445,.316);
  oval(eyes,m.eye,d*.505,0,.045,.381,.408,.306);
  oval(eyes,m.iris,d*.459,.008,.252,.252,.288,.139);
  oval(eyes,m.black,d*.447,-.003,.327,.18,.224,.098);
  oval(eyes,m.white,d*.442-.06,.096,.419,.072,.076,.031);
  oval(eyes,m.white,d*.442+.071,-.059,.417,.027,.028,.017);
  const plate=new T.Group(),path=new T.Shape();
  path.moveTo(.025,.003);path.lineTo(.025,-.75);
  path.bezierCurveTo(.38,-.728,.706,-.486,.731,-.145);
  path.quadraticCurveTo(.466,.031,.025,.003);
  extrude(plate,path,m.bright,.07,.019);
  tube(plate,m.gold,[[.064,-.682,.062],[.355,-.584,.062],[.575,-.38,.062],[.665,-.16,.062]],.039);
  for(let i=0;i<2;i++)oval(plate,m.cream,.138,-.188-i*.27,.077,.046,.046,.035);
  const hatch=bakeMeshes(plate);hatch.scale.x=d;hatch.position.set(0,-.085,1.023);
  hatch.name=d===1?'Panzer rechts':'Panzer links';hinges.push(hatch);
 }
 oval(raw,m.mouth,0,.247,.757,.313,.165,.075);
 oval(raw,m.cheek,0,.185,.809,.169,.086,.041);
 oval(raw,m.cream,0,.351,.807,.233,.044,.032);
 oval(raw,m.gold,0,-.43,.767,.435,.409,.143);
 oval(raw,m.pearl,0,-.43,.829,.319,.313,.173);
 oval(raw,m.white,-.09,-.327,.985,.079,.062,.024);
 const shell=bakeMeshes(raw),look=bakeMeshes(eyes),cap=hat(m);
 look.position.set(0,.747,.472);shell.add(look,cap,...hinges);
 return {shell,look,cap,hinges};
}
function walkingLeg(m,d){
 const raw=new T.Group();
 for(let i=0;i<4;i++){
  const z=.64-i*.49,lead=[d*.832,-.026,z*.45];
  const knee=[d*(1.494+.22*Math.sin(i)),.281,z],heel=[d*(1.888+.188*Math.sin(i)),.026,z*1.35];
  tapered(raw,m.red,lead,knee,.18,.133);oval(raw,m.bright,...knee,.154,.145,.143);
  tapered(raw,m.shell,knee,heel,.134,.097);oval(raw,m.red,...heel,.108,.107,.101);
  tapered(raw,m.bright,heel,[heel[0]+d*.212,-.54,z*1.63],.112,.015);
 }
 return bakeMeshes(raw);
}
function pincer(m,d){
 const pivot=new T.Group(),palm=new T.Group(),tip=new T.Group();
 const skin=m.shell.clone(),hot=m.bright.clone();
 oval(palm,skin,0,-.039,0,.591,.521,.491);
 oval(palm,m.red,.033,-.308,-.022,.506,.308,.404);
 const hook=new T.Shape();
 hook.moveTo(.039,.08);hook.bezierCurveTo(.48,.291,.456,.689,.143,.978);
 hook.bezierCurveTo(.754,.87,.903,.097,.424,-.295);
 hook.lineTo(.266,-.16);hook.lineTo(.205,.012);hook.lineTo(.136,.008);
 extrude(palm,hook,skin,.323,.064);
 const finger=new T.Shape();
 finger.moveTo(-.102,-.017);finger.bezierCurveTo(-.575,.126,-.649,.682,-.22,.943);
 finger.quadraticCurveTo(-.36,.633,-.151,.436);
 finger.lineTo(-.083,.277);finger.lineTo(.043,.266);finger.lineTo(.055,.078);
 extrude(tip,finger,hot,.27,.063);
 for(let i=0;i<3;i++)oval(palm,m.cheek,.247+i*.094,.236-i*.083,.36-i*.045,.048,.045,.034);
 const main=bakeMeshes(palm),jaw=bakeMeshes(tip);
 const crack=new T.Group();
 tube(crack,m.mouth,[[-.235,.34,.306],[-.043,.152,.455],[-.16,.06,.471],[.103,-.113,.489],[.033,-.19,.461],[.208,-.37,.39]],.037,16);
 tube(crack,m.mouth,[[.094,-.104,.48],[.266,-.084,.441],[.403,.044,.362]],.029,9);
 const scar=bakeMeshes(crack);
 pivot.name=d<0?'Linke Schere':'Rechte Schere';pivot.scale.x=d;pivot.add(main,jaw,scar);
 const arm=new T.Group();oval(arm,m.red,0,0,0,.235,.235,.522);
 oval(arm,m.bright,0,0,.287,.236,.241,.131);
 const forearm=bakeMeshes(arm),axis=new T.Vector3(0,0,1),toward=new T.Vector3();
 function move(t,side,k,stun,reduced,s){
  const disabled=d<0?s.hp<=7:s.hp<=4,selected=side===d;
  const u=s.duration?s.age/s.duration:0;
  const raise=s.mode==='brace'?step(0,.72,u):s.mode==='wave'?1-step(0,.19,u):0;
  const recoil=s.mode==='wave'?Math.sin(step(0,.35,u)*Math.PI):0;
  const open=s.mode==='exposed'||s.mode==='stunned'||s.mode==='won';
  const drift=reduced?0:Math.sin(3*t+d)*.059;
  const dip=disabled?.59:0;
  pivot.position.set(d*(disabled?1.38:CLAW_X/k),.89+drift-dip+raise*.55-recoil*.42,1.03+recoil*.57);
  pivot.rotation.set(-.413+dip*.41+recoil*.38,0,d*(disabled?-.89:-.32+.51*raise+stun*.18));
  jaw.rotation.z=disabled?-.086:.13+(open?.21:raise*.52)+drift;
  scar.visible=disabled;
  for(const mat of [skin,hot]){
   mat.color.copy(mat===skin?m.shell.color:m.bright.color).multiplyScalar(disabled?.52:1);
   mat.emissive.setHex(0xff9f28);mat.emissiveIntensity=selected&&open?.28+.36*stun:0;
  }
  forearm.position.set(.936*d,.317,.112);forearm.quaternion.setFromUnitVectors(axis,toward.subVectors(pivot.position,forearm.position).normalize());
  forearm.scale.z=forearm.position.distanceTo(pivot.position);
  forearm.translateZ(forearm.scale.z*.5);
 }
 return {pivot,forearm,move};
}
export function crabModel(){
 const m=paints(),body=new T.Group(),{shell,look,cap,hinges}=hull(m);
 const legs=[-1,1].map(d=>walkingLeg(m,d)),arms=[-1,1].map(d=>pincer(m,d));
 body.name='Käpt’n Knackschere';body.add(shell,...legs);
 for(const a of arms)body.add(a.forearm,a.pivot);
 function pose(s,k,after,reduced){
  const t=s.time+after,wave=reduced?0:Math.sin(3.43*t);
  const open=s.hp<=4?(s.mode==='stunned'&&s.hp===4?step(.03,.81,s.age):1):0;
  const sting=s.mode==='stunned'?1-step(.08,.516,s.age):0;
  shell.position.set(0,.886+wave*.04,0);
  shell.rotation.set(-.531-.151*sting,0,reduced?0:wave*.036);
  look.scale.y=reduced?1:1-.933*Math.sin(Math.PI*Math.min(1,((t+.75)%3.52)/.173));
  cap.rotation.z=.098+.152*sting+wave*.031;
  for(let i=0;i<2;i++){
   const d=i*2-1;
   hinges[i].position.x=d*.655*open;hinges[i].rotation.y=d*.99*open;
   legs[i].rotation.z=d*.095*wave;
   arms[i].move(t,s.side,k,sting,reduced,s);
  }
  m.pearl.emissiveIntensity=s.mode==='exposed'?1.13+.25*wave:.22;
  m.shell.emissive.setHex(0xffc442);m.shell.emissiveIntensity=sting*.67;
 }
 return {body,pose};
}
