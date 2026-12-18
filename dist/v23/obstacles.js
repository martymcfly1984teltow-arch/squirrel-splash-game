import * as THREE from '../three.module.js';
import {addMesh,ellipsoid,block,tube,tapered,bevelBox,material,bakeMeshes} from './geometry.js';

// The camera and player are at +Z. All shark eyes, nostrils, teeth and
// snouts are on +Z; the tapered body and tail point toward -Z.
const palettes=[
 {skin:0x1689e7,fin:0x1558aa,brow:0x194979,belly:0xffeac3,iris:0x267bd9,accent:0x77ddff,width:1.04,headY:.8,eye:.32,angry:0},
 {skin:0x078f9e,fin:0x12627d,brow:0x0c5364,belly:0xd9f5e9,iris:0x62b747,accent:0x8be4dd,width:1.12,headY:.7,eye:.30,angry:1},
 {skin:0x7552cc,fin:0x48329d,brow:0x412b99,belly:0xffddbe,iris:0xde65dc,accent:0x39c4de,width:1.21,headY:.92,eye:.34,angry:1}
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
function makeShark(v){
 const p=palettes[v],g=new THREE.Group();
 const skin=material(p.skin,.27),f=material(p.fin,.34),belly=material(p.belly,.45),brow=material(p.brow,.39),iris=material(p.iris,.2),acc=material(p.accent,.35);
 const w=p.width;
 // Rounded, tapered hydrodynamic body, then a clearly separate broad face.
 ellipsoid(g,skin,0,.46,-.57,w*.91,.72,1.66);
 ellipsoid(g,skin,0,.56,.48,w,.81,.91);
 ellipsoid(g,belly,0,.20,.59,w*.89,.56,.80);
 ellipsoid(g,belly,0,.13,-.39,w*.72,.41,1.31);
 // A big smile laid on the front; dark inner mouth and tongue sit between upper muzzle and jaw.
 const mouthY=v===0?.34:v===1?.37:.36;
 ellipsoid(g,mouthDark,0,mouthY,1.36,w*.72,v===1?.34:.44,.16);
 ellipsoid(g,tongue,0,mouthY-.22,1.50,w*.29,.12,.035);
 ellipsoid(g,belly,0,mouthY-.33,1.31,w*.72,.21,.23);
 ellipsoid(g,belly,0,mouthY+.25,1.33,w*.79,.28,.32);
 for(let i=0;i<5;i++){
  const x=(i-2)*w*.23;
  toothAt(g,x,mouthY+.105+Math.abs(i-2)*.034,1.49-Math.abs(i-2)*.025,v===2?.22:.18,true);
 }
 for(let i=0;i<4;i++){
  const x=(i-1.5)*w*.25;
  toothAt(g,x,mouthY-.20+Math.abs(i-1.5)*.045,1.49-Math.abs(i-1.5)*.022,.15,false);
 }
 for(const side of [-1,1]){
  const ex=side*w*.58,ey=v===1?.92:1.02,ez=1.34;
  ellipsoid(g,eyeWhite,ex,ey,ez,p.eye,.335,.16).rotation.z=side*.09;
  ellipsoid(g,iris,ex-side*.04,ey,ez+.143,p.eye*.67,.235,.055);
  ellipsoid(g,pupil,ex-side*.06,ey,ez+.188,p.eye*.37,.168,.034);
  ellipsoid(g,eyeWhite,ex-side*.09,ey+.093,ez+.217,.065,.067,.022);
  const eyebrow=ellipsoid(g,brow,ex,ey+.28,ez+.035,p.eye*1.10,.091,.115);
  eyebrow.rotation.z=side*(p.angry?.36:-.15);
  ellipsoid(g,brow,side*.18,mouthY+.44,1.66,.052,.034,.022);
  if(v!==0)ellipsoid(g,acc,side*w*.75,1.22,.85,.18,.045,.24).rotation.z=side*.32;
  // Swept pectoral fins and little gill marks.
  const fl=fin(g,f,[[0,.15],[side*.67,.05],[side*1.39,-.23],[side*.92,-.42],[0,-.16]],.20);
  fl.position.set(side*.69,.28,-.38);fl.rotation.y=side*.46;
  for(let i=0;i<3;i++){
   const z=.24-i*.18;
   const line=ellipsoid(g,brow,side*w*.84,.51,z,.035,.15,.035);
   line.rotation.x=-.26;
  }
 }
 // Dorsal fin points upward and back, never obscuring the face.
 const dorsal=fin(g,f,[[0,0],[-.85,0],[-.63,.98],[-.41,1.21],[-.16,.52],[.26,0]],.22);
 dorsal.rotation.y=Math.PI/2;dorsal.position.set(0,1.04,-.36);
 if(v===2){
  const stripe=fin(g,acc,[[-.58,.78],[-.51,.94],[-.38,.83],[-.30,.64]],.24);
  stripe.rotation.y=Math.PI/2;stripe.position.copy(dorsal.position);
 }
 const body=bakeMeshes(g),tailRaw=new THREE.Group();
 ellipsoid(tailRaw,skin,0,0,-.37,.30,.32,.56);
 const tf=fin(tailRaw,f,[[0,0],[-.44,.74],[-.67,.9],[-.65,.18],[-.76,-.55],[-.34,-.39]],.18);
 tf.rotation.y=Math.PI/2;tf.position.z=-.69;
 const tail=bakeMeshes(tailRaw);tail.position.set(0,.39,-1.76);tail.name='sharkTail';body.add(tail);
 return body;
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
 const base=material([0xdb3025,0xf39713,0x972d28][v],.67);
 const board=material([0xf04a35,0xffbb29,0xbb4336][v],.61);
 const dark=material([0x812d27,0x323743,0x662822][v],.74);
 const edge=material([0xe1432c,0x414854,0x239c9c][v],.5);
 const bolt=material(v===0?0x374151:0xf7b63a,.4,.35);
 const cream=material(v===2?0xf0c07c:0xffe7b5,.78);
 const rope=material(0xc69b58,.92);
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
export function obstacleModel(type,variant){
 const v=Math.max(0,Math.min(2,variant|0)),key=type+v;
 if(!models.has(key))models.set(key,type==='shark'?makeShark(v):makeCrate(v));
 return models.get(key).clone(true);
}
export function preloadObstacles(){for(let v=0;v<3;v++)for(const type of ['shark','tnt'])obstacleModel(type,v)}
