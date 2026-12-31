import * as THREE from '../three.module.js';
import {SKINS} from './progress.js';
import {detail} from './surface-materials.js';
import {addMesh,ellipsoid,block,tube,tapered,bevelBox,material,bakeMeshes} from './geometry.js';

// The selected A+A designs: the jet ski travels toward -Z; +Z is the stern.
// Every sculpted part is genuine 3D geometry with reusable, baked materials.
const lacquer=(color,roughness,metalness)=>new THREE.MeshPhysicalMaterial({color,roughness,metalness,clearcoat:.94,clearcoatRoughness:.12});
const coral=lacquer(0xd94e33,.25,.19),red=lacquer(0xbd2826,.27,.15);
const gold=lacquer(0xf6b41a,.32,.14),yellow=lacquer(0xffcd48,.30,.16);
const navy=material(0x102e4c,.38,.16),dark=detail(material(0x17222a,.79),'seat',.03),seat=detail(material(0x293740,.76),'seat',.045);
const creamPaint=material(0xffefd6,.34),rubber=detail(material(0x1b2530,.85),'seat',.035);
const metal=detail(material(0x9caeb7,.32,.72),'metal',.015),black=material(0x07121c,.9);
const lamp=material(0xfff0b1,.28,.05,{emissive:0xffbc47,emissiveIntensity:.23});
const fur=detail(material(0xb96531,.91),'fur',.035),furShade=detail(material(0x91441f,.88),'fur',.035),furLight=detail(material(0xd98945,.87),'fur',.035);
const cream=detail(material(0xf5dfb9,.90),'fur',.027),pink=material(0xd98978,.80);
const vest=detail(material(0xe24b2d,.72),'seat',.012),vestDark=detail(material(0xb93827,.74),'seat',.012),strap=detail(material(0x172c48,.82),'seat',.018);
const white=material(0xfff6df,.45),eyeWhite=material(0xffffff,.23),iris=material(0x834219,.19);
const pupil=material(0x191318,.14),nose=material(0x5b2b1d,.36),mouth=material(0x451d24,.82),tongue=material(0xe37473,.77);

// Tiny details need far fewer polygons than the main sculpted forms.
const detailSphere=new THREE.SphereGeometry(1,12,8);
function smallEllipsoid(g,mat,x,y,z,sx,sy,sz){const m=addMesh(g,detailSphere,mat,x,y,z);m.scale.set(sx,sy,sz);return m;}
// Smooth cross-section loft. Rings are sampled from a Catmull-Rom spline in
// width/bottom/top, and use rounded cross-sections; the nose and stern close.
function loft(parent,mat,sections,steps=44,sides=40){
 const p=[],indices=[];
 const z0=sections[0][0],z1=sections.at(-1)[0];
 const spline=new THREE.CatmullRomCurve3(sections.map(s=>new THREE.Vector3(s[1],s[2],s[3])));
 for(let i=0;i<=steps;i++){
  const t=i/steps,u=t*(sections.length-1),k=Math.min(sections.length-2,Math.floor(u)),f=u-k;
  const z=THREE.MathUtils.lerp(sections[k][0],sections[k+1][0],f);
  const a=spline.getPoint(t),w=Math.max(.012,a.x),lo=a.y,hi=Math.max(lo+.012,a.z);
  for(let j=0;j<sides;j++){
   const angle=j/sides*Math.PI*2;
   p.push(Math.sin(angle)*w,(hi+lo)/2+Math.cos(angle)*(hi-lo)/2,z);
  }
  if(i<steps)for(let j=0;j<sides;j++){
   const a=i*sides+j,b=i*sides+(j+1)%sides,c=a+sides,d=b+sides;
   indices.push(a,c,b,b,c,d);
  }
 }
 const first=p.length/3;p.push(0,(sections[0][2]+sections[0][3])/2,z0);
 const last=p.length/3;p.push(0,(sections.at(-1)[2]+sections.at(-1)[3])/2,z1);
 for(let j=0;j<sides;j++){const k=(j+1)%sides;indices.push(first,j,k,last,steps*sides+k,steps*sides+j)}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geo.setIndex(indices);geo.computeVertexNormals();
 return addMesh(parent,geo,mat);
}
function ribbon(g,mat,side,points){
 // Broad, slightly raised painted swoosh along the two body sides.
 const c=new THREE.CatmullRomCurve3(points.map(([x,y,z])=>new THREE.Vector3(side*x,y,z)));
 const p=[],idx=[];
 for(let i=0;i<=18;i++){
  const t=i/18,v=c.getPoint(t),w=.20*Math.pow(Math.sin(Math.PI*t),.75)+.018;
  p.push(v.x+side*.013,v.y-w*.55,v.z,v.x+side*.015,v.y+w*.55,v.z);
  if(i<18){const k=i*2;if(side>0)idx.push(k,k+1,k+2,k+1,k+3,k+2);else idx.push(k,k+2,k+1,k+1,k+2,k+3)}
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geo.setIndex(idx);geo.computeVertexNormals();
 return addMesh(g,geo,mat);
}
function buildJet(){
 const g=new THREE.Group();
 // Dark navy lower hull, bright golden rub rail and sculpted red upper body.
 loft(g,navy,[[-2.25,.04,.12,.19],[-1.85,.56,-.11,.40],[-1.05,.88,-.25,.47],[.05,1.02,-.25,.49],[1.14,1.00,-.17,.48],[1.80,.74,-.08,.44],[1.96,.07,.17,.27]],46,44);
 loft(g,gold,[[-2.31,.04,.31,.35],[-1.90,.57,.34,.48],[-1.13,.91,.39,.61],[.06,1.055,.40,.65],[1.22,1.04,.39,.63],[1.82,.79,.38,.55],[1.98,.045,.42,.49]],46,44);
 loft(g,coral,[[-2.26,.035,.43,.48],[-1.84,.53,.45,.82],[-1.06,.87,.49,1.07],[-.25,.88,.51,.90],[.62,.92,.52,.79],[1.47,.90,.48,.69],[1.91,.54,.42,.55],[1.99,.035,.45,.48]],48,44);
 loft(g,red,[[-2.2,.03,.43,.49],[-1.86,.48,.5,.61],[-1.3,.73,.60,.71],[-.7,.76,.58,.67]],20,28);
 // Long gold center cowl with reflective highlights, sporty tapered nose.
 loft(g,yellow,[[-2.15,.025,.56,.58],[-1.90,.21,.66,.79],[-1.48,.39,.76,1.00],[-1.02,.46,.88,1.13],[-.65,.29,.88,1.02]],28,30);
 for(const side of [-1,1]){
  ribbon(g,creamPaint,side,[[.51,.59,-1.7],[.80,.65,-1.02],[.91,.64,-.42],[.94,.62,.34],[.93,.59,1.22]]);
  const foot=ellipsoid(g,dark,side*.73,.70,.48,.23,.06,1.02);foot.rotation.y=side*.035;
  for(let n=0;n<8;n++)block(g,rubber,side*.74,.757,-.25+n*.18,.26,.025,.045);
  // Slim ivory inset lights follow the nose flanks.
  const light=ellipsoid(g,lamp,side*.43,.71,-1.78,.23,.065,.37);light.rotation.y=side*.38;light.rotation.x=-.14;
  tube(g,navy,[[side*.20,.89,-1.02],[side*.54,.90,-.88],[side*.67,.81,-.58]],.045,12,8);
  bevelBox(g,red,side*.61,.52,1.77,.57,.25,.24,.065);
  bevelBox(g,lamp,side*.60,.58,1.91,.32,.105,.065,.023);
  for(const x of [side*.38,side*.80])ellipsoid(g,metal,x,.52,1.91,.042,.042,.027);
  tube(g,navy,[[side*.86,.31,1.62],[side*.99,.28,.31],[side*.87,.24,-.96]],.044,20,10);
  tube(g,gold,[[side*.79,.42,1.67],[side*.965,.46,.64],[side*.90,.44,-.58]],.032,22,10);
  // Visible rear platform trim, recessed deck traction and a secure grab rail.
  tube(g,creamPaint,[[side*.27,.73,1.42],[side*.54,.715,1.46],[side*.73,.63,1.66]],.022,14,7);
  tube(g,navy,[[side*.38,.72,1.78],[side*.52,.84,1.74],[side*.74,.80,1.59]],.052,14,9);
  for(let n=0;n<3;n++)block(g,rubber,side*.54,.722,1.34+n*.11,.23,.023,.052);
  // Four small recessed cooling vents near the rear cowl.
  for(let n=0;n<4;n++){
   const vent=bevelBox(g,navy,side*(.78+n*.025),.72,.87+n*.16,.10,.045,.112,.014);
   vent.rotation.y=side*.16;
  }
 }
 // Black two-piece saddle with rounded seam and raised rear backstop.
 ellipsoid(g,navy,0,.81,.56,.57,.25,1.12);
 ellipsoid(g,seat,0,.94,.33,.51,.19,.69);
 ellipsoid(g,seat,0,1.005,1.00,.54,.22,.52);
 tube(g,dark,[[-.38,1.018,.70],[0,1.045,.72],[.38,1.018,.70]],.027,12,6);
 // Steering column is positioned to meet Sammy's hands.
 tapered(g,navy,[0,.91,-.77],[0,1.51,-.75],.32,.19,12);
 ellipsoid(g,coral,0,1.30,-.76,.29,.34,.27);
 tube(g,metal,[[-.69,1.61,-.65],[-.38,1.63,-.69],[0,1.52,-.83],[.38,1.63,-.69],[.69,1.61,-.65]],.073,20,10);
 bevelBox(g,navy,0,1.58,-.81,.53,.26,.34,.08);bevelBox(g,yellow,0,1.718,-.81,.40,.09,.26,.04);
 // Recessed instrument display, tiny indicators and grip collars.
 bevelBox(g,black,0,1.777,-.81,.27,.027,.175,.012);
 for(let i=0;i<5;i++)block(g,i<3?lamp:creamPaint,(i-2)*.037,1.793,-.81,.022,.008,.072);
 for(const side of [-1,1]){
  const collar=addMesh(g,new THREE.CylinderGeometry(.104,.104,.038,16),metal,side*.515,1.61,-.65);collar.rotation.z=Math.PI/2;
 }
 for(const side of [-1,1]){const grip=addMesh(g,new THREE.CylinderGeometry(.098,.098,.28,14),rubber,side*.67,1.61,-.65);grip.rotation.z=Math.PI/2}
 // Actual rear nozzle with dark center and a beveled metal ring.
 bevelBox(g,navy,0,.34,1.83,.64,.50,.29,.09);
 const pipe=addMesh(g,new THREE.CylinderGeometry(.23,.27,.21,24),metal,0,.31,1.96);pipe.rotation.x=Math.PI/2;
 addMesh(g,new THREE.TorusGeometry(.205,.042,10,26),rubber,0,.31,2.083);
 const opening=addMesh(g,new THREE.CircleGeometry(.17,24),black,0,.31,2.084);
 const out=bakeMeshes(g);out.name='Sunny Splash';return out;
}
function ear(g,side){
 const shape=new THREE.Shape();shape.moveTo(-.20,-.13);shape.quadraticCurveTo(-.29,.15,-.13,.49);shape.quadraticCurveTo(-.04,.68,.045,.50);shape.quadraticCurveTo(.26,.26,.18,-.07);shape.lineTo(-.20,-.13);
 const geo=new THREE.ExtrudeGeometry(shape,{depth:.15,bevelEnabled:true,bevelThickness:.045,bevelSize:.045,bevelSegments:3,curveSegments:12});
 geo.translate(0,0,-.075);
 const e=addMesh(g,geo,fur,side*.47,.45,-.03);e.rotation.z=-side*.22;
 const inner=ellipsoid(g,pink,side*.47,.61,.104,.125,.27,.046);inner.rotation.z=-side*.21;
 // Back-of-ear warm fur and rim remain visible when facing away.
 tube(g,fur,[[side*.41,.48,-.105],[side*.41,.70,-.112],[side*.47,.89,-.075]],.035,12,8);
 smallEllipsoid(g,pink,side*.46,.49,.125,.084,.093,.03);
}
function buildHead(){
 const g=new THREE.Group(),expressions=[];
 ellipsoid(g,fur,0,.0,0,.66,.615,.565);
 ellipsoid(g,furLight,0,.10,.045,.60,.54,.53);
 for(const side of [-1,1]){
  // Large pale cheek pads and naturally curved eye surrounds.
  ellipsoid(g,cream,side*.285,-.177,.46,.325,.228,.255).rotation.z=side*.10;
  ellipsoid(g,cream,side*.253,.075,.438,.23,.32,.155);
  const eye=new THREE.Group();
  ellipsoid(eye,eyeWhite,0,.019,.545,.185,.236,.10);
  ellipsoid(eye,iris,side*.001,0,.635,.117,.161,.044);
  ellipsoid(eye,pupil,side*.001,-.004,.670,.068,.107,.026);
  ellipsoid(eye,eyeWhite,-.031,.065,.690,.038,.045,.012);
  ellipsoid(eye,eyeWhite,.037,-.058,.685,.016,.018,.009);
  const pivot=bakeMeshes(eye);pivot.position.set(side*.252,.077,0);pivot.name=side<0?'sammyEyeL':'sammyEyeR';expressions.push(pivot);
  const browRaw=new THREE.Group();ellipsoid(browRaw,furShade,0,0,0,.185,.052,.082).rotation.z=-side*.13;
  const brow=bakeMeshes(browRaw);brow.position.set(side*.25,.352,.455);brow.name=side<0?'sammyBrowL':'sammyBrowR';expressions.push(brow);
  // Little sculpted cheek tufts give the face a squirrel-specific silhouette.
  ellipsoid(g,furLight,side*.57,-.09,.135,.145,.16,.28).rotation.z=side*.35;
  for(let j=0;j<3;j++){
   const tuft=ellipsoid(g,j%2?fur:furLight,side*(.56-j*.038),-.13-j*.052,.22+j*.045,.095,.105,.17);
   tuft.rotation.z=side*(.50+j*.12);
  }
 }
 const smileRaw=new THREE.Group();
 ellipsoid(smileRaw,mouth,0,0,.566,.237,.153,.102);
 ellipsoid(smileRaw,tongue,0,-.094,.644,.116,.045,.030);
 for(const side of [-1,1])bevelBox(smileRaw,white,side*.057,.063,.662,.10,.115,.045,.025);
 const smile=bakeMeshes(smileRaw);smile.position.y=-.308;smile.name='sammySmile';expressions.push(smile);
 ellipsoid(g,cream,0,-.13,.633,.25,.136,.14);
 ellipsoid(g,nose,0,-.058,.768,.119,.079,.062);
 ellipsoid(g,furShade,-.032,-.035,.810,.036,.016,.011);
 // Swept sculpted tuft rather than expensive individual fur strands.
 for(let i=0;i<6;i++){const tuft=ellipsoid(g,i%2?fur:furLight,-.20+i*.075,.53+i*.012,-.025,.096,.21-i*.016,.14);tuft.rotation.z=-.49;tuft.rotation.x=.22}
 // Small swept crown shapes and softened rear fur contour, using
 // the same materials and baked draw calls as the existing head.
 for(const side of [-1,1]){
  for(let i=0;i<4;i++){
   const tuft=smallEllipsoid(g,i%2?fur:furLight,side*(.21+i*.09),.40-i*.105,-.395-i*.005,.13,.055,.095);
   tuft.rotation.z=side*-.38;
  }
  for(let i=0;i<3;i++)smallEllipsoid(g,furShade,side*(.24+i*.055),-.18+(i%2)*.026,.696-i*.023,.017,.013,.012);
 }
 const noseGlint=smallEllipsoid(g,furLight,-.03,-.028,.821,.037,.014,.006);noseGlint.rotation.z=.12;
 const head=bakeMeshes(g);head.name='Sunny Sammy head';head.add(...expressions);
 for(const side of [-1,1]){
  const raw=new THREE.Group();ear(raw,side);const earMesh=bakeMeshes(raw),pivot=new THREE.Group();
  pivot.name=side<0?'sammyEarL':'sammyEarR';pivot.position.set(side*.47,.45,-.03);
  earMesh.position.copy(pivot.position).multiplyScalar(-1);pivot.add(earMesh);head.add(pivot);
 }
 return head;
}
function buildRider(){
 const g=new THREE.Group(),armRaw=new THREE.Group();
 // Seated torso, slightly leaned forward; paws wrap the handlebar.
 ellipsoid(g,fur,0,1.17,.22,.47,.36,.45);
 ellipsoid(g,fur,0,1.565,.12,.48,.52,.40);
 ellipsoid(g,cream,0,1.50,-.22,.32,.43,.15);
 ellipsoid(g,vest,0,1.59,.18,.49,.48,.42);
 ellipsoid(g,vestDark,0,1.61,.39,.42,.41,.19);
 // Front jacket panels, separated by the dark zipper.
 for(const side of [-1,1]){
  ellipsoid(g,vest,side*.20,1.60,-.20,.26,.43,.17);
  tube(g,strap,[[side*.24,1.98,-.10],[side*.11,1.84,-.35],[side*.12,1.43,-.36]],.038,12,8);
  tube(g,white,[[side*.39,1.75,-.30],[side*.25,1.69,-.38],[side*.10,1.65,-.39]],.029,12,8);
  // Bent thighs and calves; feet rest inside the deck width.
  ellipsoid(g,fur,side*.41,1.12,.14,.245,.31,.38).rotation.x=.38;
  tapered(g,furLight,[side*.47,1.04,.02],[side*.61,.76,-.28],.19,.15,12);
  ellipsoid(g,fur,side*.64,.77,-.27,.20,.14,.31);
  ellipsoid(g,cream,side*.64,.75,-.46,.17,.10,.14);
  // Shoulder, elbow and forearm form a natural bend toward each grip.
  ellipsoid(g,furLight,side*.43,1.78,.06,.15,.18,.18);
  const arm=side===-1?armRaw:g,off=side===-1?[-.43,1.78,.045]:[0,0,0];
  const at=(x,y,z)=>[x-off[0],y-off[1],z-off[2]];
  tube(arm,fur,[at(side*.43,1.78,.045),at(side*.62,1.53,-.23),at(side*.67,1.61,-.65)],.13,22,14);
  ellipsoid(arm,furLight,...at(side*.67,1.61,-.65),.16,.143,.15);
  for(let k=0;k<3;k++)ellipsoid(arm,furShade,...at(side*.67+(k-1)*.067,1.57,-.753),.032,.066,.028);
 }
 // Two navy straps and reflective white stripe remain distinct from rear view.
 for(const y of [1.32,1.54]){
  const band=ellipsoid(g,strap,0,y,.115,.505,.066,.438);
  bevelBox(g,strap,0,y,-.365,.29,.14,.11,.025);
  bevelBox(g,metal,0,y,-.425,.17,.078,.050,.014);
 }
 // Rounded jacket panel seams and shoulder piping on the rear.
 for(const side of [-1,1]){
  tube(g,vestDark,[[side*.34,1.82,.45],[side*.39,1.64,.46],[side*.34,1.42,.45]],.024,14,7);
  tube(g,white,[[side*.30,1.93,.35],[side*.37,1.86,.28],[side*.43,1.77,.16]],.023,12,7);
 }
 tube(g,white,[[-.35,1.81,.416],[-.17,1.78,.55],[0,1.77,.583],[.17,1.78,.55],[.35,1.81,.416]],.040,20,8);
 ellipsoid(g,fur,0,2.00,.07,.27,.23,.25);
 const rider=bakeMeshes(g);rider.name='Sunny Sammy rider';
 const arm=bakeMeshes(armRaw);arm.position.set(-.43,1.78,.045);arm.name='sammyCelebrationArm';rider.add(arm);
 return rider;
}
function buildTail(){
 // Sculpted curl with a cream tip. The pivot stays anchored at the rear.
 const path=new THREE.CatmullRomCurve3([[0,0,0],[-.31,.16,.36],[-.60,.53,.56],[-.73,1.0,.62],[-.61,1.40,.63],[-.33,1.57,.60],[-.06,1.48,.54],[.06,1.23,.48]].map(p=>new THREE.Vector3(...p)));
 const steps=56,sides=24;
 const geo=new THREE.TubeGeometry(path,steps,1,sides,false),pos=geo.attributes.position;
 const colors=[],v=new THREE.Vector3(),base=new THREE.Color(0xb86631),tip=new THREE.Color(0xffe7c2),light=new THREE.Color(0xd69555);
 for(let i=0;i<=steps;i++){
  const u=i/steps,center=path.getPointAt(u);
  const radius=.105*(1-u)+.39*Math.pow(Math.sin(Math.PI*u),.58)+.03;
  const endFade=THREE.MathUtils.smoothstep(u,.59,.81);
  for(let j=0;j<=sides;j++){
   const k=i*(sides+1)+j;
   v.fromBufferAttribute(pos,k).sub(center).multiplyScalar(radius*(1+.045*Math.sin(j*2.88+u*5)+.013*Math.sin(j*5.1+u*12))).add(center);pos.setXYZ(k,v.x,v.y,v.z);
   const c=base.clone().lerp(light,.25+.16*Math.cos(j/sides*Math.PI*2)).lerp(tip,endFade);
   c.multiplyScalar(.96+.035*Math.cos(j*.85+u*13)+.022*Math.sin(u*38+j*.45));colors.push(c.r,c.g,c.b);
  }
 }
 geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
 const group=new THREE.Group();group.name='Sunny Sammy cream-tip tail';
 addMesh(group,geo,detail(material(0xffffff,.9,0,{vertexColors:true}),'fur',.032));return group;
}
const paintMap=new Map([[coral,'a'],[red,'b'],[gold,'c'],[yellow,'d']]);
export const PLAYER_VISUAL_SCALE=.91;
export function setJetSkin(ski,id='sunny'){
 const skin=SKINS.find(s=>s.id===id)||SKINS[0],clones=new Map();
 ski.traverse(o=>{
  if(!o.isMesh)return;
  const key=o.userData.paintKey||paintMap.get(o.material);
  if(!key)return;
  o.userData.paintKey=key;
  if(!o.userData.ownPaint){
   if(!clones.has(key))clones.set(key,o.material.clone());
   o.material=clones.get(key);o.userData.ownPaint=true;
  }
  o.material.color.setHex(skin[key]);
 });
 return skin.id;
}
export function createSunnyPlayer(){
 const craft=new THREE.Group();craft.name='Sunny Sammy / Sunny Splash';
 const ski=buildJet(),rider=buildRider(),head=buildHead(),tail=buildTail();
 craft.add(ski,rider,head,tail);craft.scale.setScalar(PLAYER_VISUAL_SCALE);setJetSkin(ski);
 head.position.set(0,2.43,.04);head.rotation.y=Math.PI;
 tail.position.set(0,1.16,.52);
 return {craft,head,tail,ski,rider};
}
