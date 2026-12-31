import * as THREE from '../three.module.js';
import {makeAlligator,makeKraken} from './creatures.js';
import {detail} from './surface-materials.js';
import {addMesh,ellipsoid,block,tube,tapered,bevelBox,material,bakeMeshes} from './geometry.js';

// The camera and player are at +Z. All shark eyes, nostrils, teeth and
// snouts are on +Z; the tapered body and tail point toward -Z.
const palettes=[
 {skin:0x517f9c,fin:0x355d78,brow:0x253d50,belly:0xebdfcc,iris:0x447f98,accent:0x9ac4ce,width:1.04,headY:.8,eye:.32,angry:0},
 {skin:0x447c81,fin:0x305b65,brow:0x243f45,belly:0xdce9da,iris:0x5f9a72,accent:0xa2c8bc,width:1.12,headY:.7,eye:.30,angry:1},
 {skin:0x666a90,fin:0x494e6f,brow:0x33394d,belly:0xe9ddd5,iris:0x9b7cb0,accent:0x8aa8bb,width:1.21,headY:.92,eye:.34,angry:1}
];
const eyeWhite=material(0xffffff,.26),pupil=material(0x101a2d,.17),tooth=material(0xfff8e6,.38);
const mouthDark=material(0x34152c,.78),tongue=material(0xdf5576,.6);
function fin(g,m,points,thick=.16){
 const s=new THREE.Shape();s.moveTo(points[0][0],points[0][1]);
 for(const p of points.slice(1))s.lineTo(...p);s.closePath();
 const geo=new THREE.ExtrudeGeometry(s,{depth:thick,bevelEnabled:true,bevelThickness:.045,bevelSize:.05,bevelSegments:2,steps:1,curveSegments:3});
 geo.translate(0,0,-thick/2);
 return addMesh(g,geo,m);
}
function toothAt(g,x,y,z,size,upper=true){
 const o=addMesh(g,new THREE.ConeGeometry(size*.55,size,9),tooth,x,y,z);
 if(upper)o.rotation.z=Math.PI;return o;
}
// A smooth elliptical body with a natural countershaded belly. The model
// points +Z (toward the rider), the tail is on -Z.
function streamlinedBody(p){
 const sections=[[-2.05,.10,.39,.14],[-1.60,.31,.42,.29],[-.75,.71,.46,.61],[.05,.95,.49,.73],[.72,1.0,.52,.73],[1.22,.81,.56,.52],[1.57,.48,.58,.29],[1.72,.05,.60,.045]];
 const pos=[],colors=[],uv=[],idx=[],rows=44,sides=40;
 const cBack=new THREE.Color(p.skin),cBelly=new THREE.Color(p.belly),col=new THREE.Color();
 for(let i=0;i<=rows;i++){
  const t=i/rows*(sections.length-1),k=Math.min(sections.length-2,Math.floor(t)),f=t-k;
  const a=sections[k],b=sections[k+1],lerp=j=>THREE.MathUtils.lerp(a[j],b[j],f);
  const z=lerp(0),w=lerp(1)*p.width,y=lerp(2),h=lerp(3);
  for(let j=0;j<=sides;j++){
   const th=j/sides*Math.PI*2,cos=Math.cos(th),sin=Math.sin(th);
   pos.push(sin*w,y+cos*h,z);uv.push(j/sides,i/rows);
   col.copy(cBack).lerp(cBelly,1-THREE.MathUtils.smoothstep(cos,-.38,-.04));
   col.multiplyScalar(.94+.06*Math.cos(z*2+th*4));colors.push(col.r,col.g,col.b);
   if(i<rows&&j<sides){const q=i*(sides+1)+j,r=q+sides+1;idx.push(q,r,q+1,q+1,r,r+1)}
  }
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();
 return new THREE.Mesh(geo,detail(material(0xffffff,.39,.025,{vertexColors:true,side:THREE.DoubleSide}),'skin',.025));
}
function makeShark(v){
 const p=palettes[v],g=new THREE.Group(),face=new THREE.Group();
 const skin=detail(material(p.skin,.37,.025),'skin',.023),f=detail(material(p.fin,.46),'skin',.016),belly=detail(material(p.belly,.50),'skin',.016),brow=material(p.brow,.47),iris=material(p.iris,.28),acc=material(p.accent,.49);
 const w=p.width;
 g.add(streamlinedBody(p));
 // A wide but less cartoon-like open jaw and deep-set forward-facing eyes.
 const mouthY=v===1?.36:.35,jawRaw=new THREE.Group();
 ellipsoid(face,mouthDark,0,mouthY,1.46,w*.64,.255,.18);
 ellipsoid(jawRaw,belly,0,-.225,.36,w*.63,.145,.29);
 ellipsoid(face,skin,0,mouthY+.23,1.46,w*.68,.18,.27);
 ellipsoid(jawRaw,tongue,0,-.14,.56,w*.25,.055,.025);
 for(let i=0;i<6;i++)toothAt(face,(i-2.5)*w*.19,mouthY+.105,1.61-Math.abs(i-2.5)*.045,v===2?.153:.135,true);
 for(let i=0;i<5;i++)toothAt(jawRaw,(i-2)*w*.20,-.13,.56-Math.abs(i-2)*.046,.10,false);
 for(const side of [-1,1]){
  const ex=side*w*.59,ey=.91,ez=1.19;
  ellipsoid(face,brow,ex,ey,ez,.235,.20,.14);
  ellipsoid(face,eyeWhite,ex-side*.021,ey,ez+.113,.183,.163,.08);
  ellipsoid(face,iris,ex-side*.038,ey,ez+.17,.128,.121,.043);
  ellipsoid(face,pupil,ex-side*.045,ey,ez+.203,.081,.099,.022);
  ellipsoid(face,eyeWhite,ex-side*.079,ey+.043,ez+.219,.031,.03,.012);
  ellipsoid(face,brow,ex,ey+.185,ez+.04,.222,.074,.11).rotation.z=side*(p.angry?.27:-.09);
  ellipsoid(face,brow,side*.20,mouthY+.39,1.675,.045,.025,.02);
  // Scored gill slits, located behind the eyes toward the tail.
  for(let i=0;i<5;i++){
   const z=.35-i*.18,line=ellipsoid(face,brow,side*w*(.91-.022*i),.46,z,.028,.14,.026);
   line.rotation.x=-.26;
  }
  const finRaw=new THREE.Group();
  const fl=fin(finRaw,f,[[0,.10],[side*.48,.04],[side*1.16,-.21],[side*.91,-.38],[side*.37,-.31],[0,-.12]],.16);
  fl.rotation.y=side*.50;const wing=bakeMeshes(finRaw);wing.position.set(side*w*.68,.29,-.46);wing.name=side<0?'sharkFinL':'sharkFinR';g.add(wing);
 }
 const dorsal=fin(face,f,[[0,0],[-.91,0],[-.65,.83],[-.45,1.12],[-.19,.47],[.25,0]],.16);
 dorsal.rotation.y=Math.PI/2;dorsal.position.set(0,1.05,-.36);
 if(v===2){const mark=fin(face,acc,[[-.64,.70],[-.52,.88],[-.42,.77],[-.48,.61]],.17);mark.rotation.y=Math.PI/2;mark.position.copy(dorsal.position)}
 g.add(bakeMeshes(face));const jaw=bakeMeshes(jawRaw);jaw.position.set(0,mouthY,1.04);jaw.name='sharkJaw';g.add(jaw);
 const tailRaw=new THREE.Group();ellipsoid(tailRaw,skin,0,0,-.32,.24,.25,.52);
 const tf=fin(tailRaw,f,[[0,0],[-.43,.68],[-.68,.94],[-.65,.12],[-.80,-.60],[-.38,-.34]],.15);
 tf.rotation.y=Math.PI/2;tf.position.z=-.66;
 const tail=bakeMeshes(tailRaw);tail.position.set(0,.39,-1.77);tail.name='sharkTail';g.add(tail);g.name='Front-facing shark '+v;return g;
}

const labelMaterials=new Map();
function labelMaterial(variant){
 if(labelMaterials.has(variant))return labelMaterials.get(variant);
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;
 const c=canvas.getContext('2d');c.clearRect(0,0,512,256);
 if(variant===1){
  c.fillStyle='#ffcb32';c.fillRect(0,0,512,256);
  c.save();c.beginPath();c.rect(0,0,512,45);c.rect(0,210,512,46);c.clip();c.fillStyle='#303444';
  for(let x=-100;x<650;x+=112){c.beginPath();c.moveTo(x,0);c.lineTo(x+65,0);c.lineTo(x-70,256);c.lineTo(x-135,256);c.closePath();c.fill()}c.restore();
 }else{
  c.fillStyle=variant===0?'#ffe9b6':'#f1bc72';c.beginPath();c.roundRect(2,2,508,252,variant===2?24:5);c.fill();
  c.strokeStyle=variant===2?'#b88149':'#e5bf83';c.lineWidth=7;
  for(const y of [65,194]){c.beginPath();c.moveTo(8,y);c.lineTo(503,y);c.stroke()}
 }
 c.fillStyle=variant===1?'#29292d':'#a41e22';c.font='1000 178px system-ui, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('TNT',256,135,470);
 const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;
 const m=new THREE.MeshStandardMaterial({map:t,transparent:variant===2,roughness:.72});
 labelMaterials.set(variant,m);return m;
}
function makeCrate(v){
 const g=new THREE.Group();
 const base=detail(material([0xc6452f,0xe39c30,0x9a3e2d][v],.68),v===1?'metal':'wood',.045);
 const board=detail(material([0xe55e42,0xf0af42,0xb05b3c][v],.71),v===1?'metal':'wood',.070);
 const dark=material([0x812d27,0x323743,0x662822][v],.74);
 const edge=detail(material([0xc84a35,0x48515a,0x398b85][v],.53,.24),'metal',.024);
 const bolt=material(v===0?0x374151:0xf7b63a,.4,.35);
 const cream=material(v===2?0xf0c07c:0xffe7b5,.78);
 const rope=detail(material(0xc69b58,.92),'bark',.03);
 // Overall silhouette matches the old crate's collision footprint.
 bevelBox(g,base,0,.88,0,2.50,1.96,2.23,.12);
 if(v!==1){
  for(let i=0;i<5;i++){
   const x=(i-2)*.45;
   bevelBox(g,board,x,.87,1.11,.42,1.70,.10,.018);
   bevelBox(g,board,x,1.89,0,.42,.09,1.98,.018);
  }
  for(const side of [-1,1])for(let i=0;i<4;i++)bevelBox(g,board,side*1.26,.86,(i-1.5)*.49,.07,1.70,.45,.014);
 }else{
  for(const side of [-1,1])bevelBox(g,board,side*1.26,.89,0,.13,1.53,1.8,.05);
  bevelBox(g,board,0,1.89,0,2.07,.15,1.78,.045);
  for(let i=0;i<5;i++){
   const sl=block(g,dark,(i-2)*.38,1.982,0,.18,.02,1.4);sl.rotation.y=-.32;
  }
 }
 for(const side of [-1,1])for(const z of [-1.02,1.02])for(const y of [.12,1.67]){
  bevelBox(g,edge,side*1.13,y,z,.42,.42,.46,.085);
  ellipsoid(g,bolt,side*1.13,y,z>0?1.27:-1.27,.078,.078,.035);
 }
 if(v===0){
  for(const y of [.02,1.77])for(const z of [-1.09,1.09])bevelBox(g,edge,0,y,z,2.22,.25,.16,.038);
  for(const side of [-1,1])bevelBox(g,cream,side*1.293,.87,0,.075,.68,2.16,.015);
 }else if(v===2){
  // Raised rope cross on top and wrapped side bands; avoid covering TNT text.
  for(const side of [-1,1]){
   tube(g,rope,[[side*.93,1.93,-.9],[side*.47,2,.0],[-side*.96,1.93,.92]],.085,14,8);
   tube(g,rope,[[side*1.25,1.78,-.77],[side*1.33,1.17,-.35],[side*1.31,.48,.43],[side*1.23,.10,.80]],.09,14,8);
  }
  ellipsoid(g,rope,0,2.015,0,.22,.11,.14);
  bevelBox(g,cream,0,.91,1.19,1.95,.85,.13,.06).rotation.z=.055;
 }
 for(const side of [-1,1]){
  const lab=addMesh(g,new THREE.PlaneGeometry(v===1?2.16:2.22,v===1?1.32:.81),labelMaterial(v),0,.89,side*(v===2?1.265:1.188));
  if(side<0)lab.rotation.y=Math.PI;
  if(v===2&&side>0)lab.rotation.z=.055;
 }
 return bakeMeshes(g);
}
const models=new Map();
function template(type,variant){
 const v=Math.max(0,Math.min(2,variant|0)),key=type+(type==='kraken'?0:v);
 if(!models.has(key))models.set(key,type==='shark'?makeShark(v):type==='alligator'?makeAlligator(v):type==='kraken'?makeKraken():makeCrate(v));
 return models.get(key);
}
export function obstacleModel(type,variant){return template(type,variant).clone(true)}
export function prepareObstacles(stage,variant){
 template('tnt',variant);
 if(stage===4)template('kraken',variant);
}
