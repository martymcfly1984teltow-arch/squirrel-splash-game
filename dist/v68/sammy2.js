// The studio mesh, resampled for the mobile game. Only this visual child
// moves. The original course, collisions, camera and craft transforms are shared.
import * as T from '../three.module.js';
import {fetchGLB} from '../v39/model-loader.js';
import {vertex,fragment} from './sammy2-light.js';

export async function loadSammy(){
 const data=await fetchGLB(new URL('../v54/models/sammy2.bin.gz',import.meta.url));
 const [count,opaque,glass]=new Uint32Array(data,0,3);
 const start=16+count*20;
 if(!count||count>65535||!opaque||!glass||opaque%3||glass%3||start+4*(opaque+glass)!==data.byteLength)
  throw new Error('Sammy 2.0: ungültige Geometrie');
 const geo=new T.BufferGeometry();
 const shorts=new Int16Array(data,16,count*10),bytes=new Uint8Array(data,16,count*20);
 const ns=new Int8Array(data,16,count*20);
 const positions=new Float32Array(count*3),normals=new Int8Array(count*3);
 const tints=new Uint8Array(count*4),info=new Uint8Array(count*4);
 for(let i=0;i<count;i++){
  const a=i*20;
  for(let n=0;n<3;n++){
   positions[3*i+n]=shorts[10*i+n]*.0001;normals[3*i+n]=ns[a+6+n];
   tints[4*i+n]=bytes[a+10+n];info[4*i+n]=bytes[a+13+n];
  }
  if(bytes[a+14]>=14||bytes[a+15]>=14)throw new Error('Ungültiges Gelenk');
  tints[4*i+3]=bytes[a+9];info[4*i+3]=bytes[a+16];
 }
 const src=new Uint32Array(data,start,opaque+glass);
 for(const ix of src)if(ix>=count)throw new Error('Ungültiger Dreiecksindex');
 geo.setAttribute('position',new T.BufferAttribute(positions,3));
 geo.setAttribute('normal',new T.BufferAttribute(normals,3,true));
 geo.setAttribute('tint',new T.BufferAttribute(tints,4,true));
 geo.setAttribute('info',new T.BufferAttribute(info,4));
 geo.setIndex(new T.BufferAttribute(new Uint16Array(src),1));
 geo.addGroup(0,opaque,0);geo.addGroup(opaque,glass,1);
 return geo;
}
const tailPivots=[[0,1.243,-.88],[-.182,1.508,-1.267],[-.364,1.965,-1.443],[-.5,2.334,-1.741],[-.53,2.28,-2.047]];
const {sin,cos,min,max,PI}=Math;
export function createSammy(geometry,player){
 const joint=Array.from({length:14},()=>new T.Matrix4());
 const paint=Array.from({length:4},()=>new T.Vector3());
 const uniforms={joint:{value:joint},cheer:{value:0},releaseGrip:{value:0},customSkin:{value:0},paint:{value:paint}};
 function material(lens){
  return new T.RawShaderMaterial({name:lens?'Schwimmbrille':'Sammy 2.0',uniforms,glslVersion:T.GLSL3,
   vertexShader:vertex,fragmentShader:fragment,toneMapped:false,
   transparent:lens,depthWrite:!lens,side:lens?T.FrontSide:T.DoubleSide});
 }
 const mesh=new T.Mesh(geometry,[material(false),material(true)]);
 mesh.name='Sammy 2.0';mesh.rotation.y=PI;
 mesh.scale.setScalar(1.13);mesh.position.set(0,-.17,-.12);
 // The moving tail can leave the bind box in a bank.
 mesh.frustumCulled=false;
 const arm=player.rider.getObjectByName('sammyCelebrationArm');
 const tmp=new T.Matrix4(),point=new T.Vector3();
 const add=(m,x,y,z)=>m.multiply(tmp.makeTranslation(x,y,z));
 const rx=(m,t)=>m.multiply(tmp.makeRotationX(t));
 const ry=(m,t)=>m.multiply(tmp.makeRotationY(t));
 const rz=(m,t)=>m.multiply(tmp.makeRotationZ(t));
 const movement=new T.Matrix4();
 let visor=0,turn=0,speed=0,first=true;
 function update({dt=0,time=0,steer=0,surge=0,active=true,start=false,reduced=false,reset=false,reaction=null}={}){
  if(reset){visor=turn=speed=0;first=true;start=true}
  if(!active&&!first)return;
  const f=first||reduced?1:1-Math.exp(-min(.1,dt)*10);
  first=false;
  visor+=((start?0:1)-visor)*f;
  turn+=((reduced?0:steer)-turn)*f;
  speed+=((reduced?0:surge)-speed)*f;
  const t=reduced?0:time, gesture=min(1,max(0,(arm?.rotation.x||0)/1.78));
  const idle=1-visor,cheer=gesture;
  uniforms.cheer.value=cheer;
  uniforms.releaseGrip.value=reaction?.release||0;
  const [ski,hips,body,head,goggles,eyeL,eyeR]=joint;
  ski.identity();
  hips.identity();add(hips,0,.73,-.28);rx(hips,.061*speed-.035*cheer);rz(hips,.046*turn);add(hips,0,-.73,.28);
  body.copy(hips);add(body,0,1.176,-.565);
  rx(body,.124*speed-.055*cheer+.014*sin(t*2.2));rz(body,.146*turn);add(body,0,-1.176,.565);
  head.copy(body);add(head,0,2.14,-.2);head.multiply(tmp.makeScale(1.055,1.04,1.055));add(head,0,-2.14,.2);
  // A glance over the shoulder and the gold reaction still follow ride-animation.
  add(head,0,2.15,-.18);ry(head,(reaction?.glance||player.head.rotation.y-PI)+.038*sin(1.46*t));
  rx(head,-.144*speed-player.head.rotation.x+.023*sin(2*t));
  rz(head,-.22*turn-player.head.rotation.z);add(head,0,-2.15,.18);
  goggles.copy(head);add(goggles,0,-.074*idle,-.109*idle-.043);
  add(goggles,0,2.273,-.175);rx(goggles,-.782*idle);add(goggles,0,-2.273,.175);
  const blink=reduced?1:min(1,.052+Math.abs((t+1.452)%3.668-1.837)*13);
  eyeL.copy(head);add(eyeL,0,2.227,.25);eyeL.multiply(tmp.makeScale(1,blink,1));add(eyeL,0,-2.227,-.25);eyeR.copy(eyeL);
  for(let j=7;j<=8;j++){
   const x=j===7?-.302:.302,m=joint[j];
   point.set(x,1.777,-.32).applyMatrix4(body);m.makeTranslation(point.x-x,point.y-1.777,point.z+.32);
   if(j===7){add(m,x,1.777,-.32);rz(m,.42*cheer);rx(m,-1.915*cheer);add(m,-x,-1.777,.32)}
  }
  const sway=reduced?0:(.263*sin(t*2.24+.54)+.088*sin(t*3.48))*(1-.37*speed)*(1-.85*cheer)-.18*turn+.29*cheer;
  for(let j=0;j<5;j++){
   const [x,y,z]=tailPivots[j],m=joint[9+j],a=reduced?0:.119*sin(t*2.24-j*.44)+.054*sin(t*3.48-j*.3);
   m.copy(j?joint[8+j]:hips);add(m,x,y,z);
   rz(m,(j===0?sway*.93:a*.55)+turn*.034);
   rx(m,-speed*(j===0?.119:.018)+(reduced?0:.081*sin(t*2.62-j*.66))-.035*cheer);
   ry(m,a*.36);add(m,-x,-y,-z);
  }
  if(reaction){
   // Joint 0 is the hull. Transform the rider and the ski independently
   // after the normal animation so the five tail joints keep their motion.
   const p=reaction;
   add(ski,-p.skiX,p.skiY,0);rx(ski,-p.pitch);rz(ski,-p.bank);ry(ski,p.yaw);
   const shoulder=p.release;
   for(let j=7;j<=8&&shoulder>0;j++){
    const x=j===7?-.302:.302,m=joint[j];
    add(m,x,1.777,-.32);rz(m,(j===7?1:-1)*.84*shoulder);rx(m,-.55*shoulder);add(m,-x,-1.777,.32);
   }
   movement.makeTranslation(-p.x,p.y+1.12,-p.z);
   rz(movement,-p.roll);rx(movement,-p.tip);ry(movement,p.turn);
   movement.multiply(tmp.makeScale(p.size,p.size,p.size));add(movement,0,-1.12,0);
   for(let i=1;i<joint.length;i++)joint[i].premultiply(movement);
  }
 }
 function setSkin(skin){
  uniforms.customSkin.value=Number(skin.id!=='sunny');
  ['d','a','b','c'].forEach((key,i)=>{const c=skin[key];paint[i].set((c>>16)/255,(c>>8&255)/255,(c&255)/255)});
 }
 update({reset:true});
 return {mesh,update,setSkin};
}
