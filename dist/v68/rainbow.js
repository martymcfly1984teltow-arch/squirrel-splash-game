import * as T from '../three.module.js';
import {acornModel} from './acorn.js';
import {bakeMeshes} from './geometry.js';

export const RAINBOW_SECONDS=20,CRUISE=14,BOOST=2*CRUISE,RAINBOW_SPEED=2*BOOST;

// Two independent draws on the surface clock. The last pickup can be
// missed at cruise speed or used in full, even before the boss checkpoint.
export function createRainbow(){
 let slots=[],next=0,remaining=0,refill=0,demo=false;
 function reset(){slots=[];next=remaining=refill=0;demo=false}
 function plan(seconds,trial=false,random=Math.random){
  reset();demo=trial;
  const last=seconds-RAINBOW_SECONDS-8;
  slots=[trial ? .25 : 1+random()*8,last-(seconds>100?52:14)*random()];
 }
 function spawn(time,objects,origin,random=Math.random){
  if(next>=slots.length||time+1e-8<slots[next])return null;
  next++;
  if(demo&&next===1)return 0;
  // Prefer a free corridor. Include the full left/right swim range.
  const lanes=[-3.8,0,3.8],start=Math.floor(random()*3);
  let best=Infinity,lane=0;
  for(let i=0;i<3;i++){
   const x=lanes[(start+i)%3];let cost=0;
   for(const o of objects){
    const dz=Math.abs(o.group.position.z-origin);
    if(dz>6||Math.abs(x-o.x)>1.25+o.radius+(o.range||0))continue;
    cost+=(o.type==='acorn'?1:o.type==='bonus'?3:10)*(7-dz);
   }
   if(cost<best){best=cost;lane=x}
  }
  return lane;
 }
 function activate(){remaining=RAINBOW_SECONDS;refill=0}
 function advance(dt){
  refill=Math.max(0,refill-dt);
  if(!remaining)return false;
  remaining=Math.max(0,remaining-dt);
  if(remaining>1e-8)return false;
  remaining=0;refill=1.6;return true;
 }
 return {reset,plan,spawn,activate,advance,get remaining(){return remaining},get active(){return remaining>0},
  get refill(){return refill},get spawned(){return next},get times(){return [...slots]}};
}

// A tapered, glossy enamel shell. The tilt of the colour bands is baked into
// the vertices so the rainbow turns with the pickup, even in the mirror.
let prototype;
function sculpt(){
 const root=acornModel('brown'),color=new T.Color();
 root.name='Regenbogen-Eichel';
 const enamel=new T.MeshStandardMaterial({vertexColors:true,roughness:.22,metalness:.1,emissive:0x160b20,emissiveIntensity:.42});
 const gold=new T.MeshStandardMaterial({color:0xffc457,metalness:.42,roughness:.26,emissive:0x553009,emissiveIntensity:.52});
 const stops=[[0,-.56],[.09,-.54],[.23,-.43],[.37,-.26],[.43,-.02],[.42,.19],[.32,.36],[.10,.42]];
 const outline=[new T.Vector2(...stops[0])];
 for(let i=1;i<stops.length;i++){
  const a=outline.at(-1),b=new T.Vector2(...stops[i]);
  for(let j=1;j<=6;j++)outline.push(a.clone().lerp(b,j/6));
 }
 for(const part of root.children){
  part.geometry.computeBoundingBox();
  const box=part.geometry.boundingBox;
  if(box.max.y>.7){part.material=gold;continue}
  const shell=box.min.y<0;
  const geometry=part.geometry=shell?new T.LatheGeometry(outline,32):part.geometry.clone();
  const p=geometry.getAttribute('position'),colors=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){
   const level=p.getY(i)-.28*p.getX(i)+.08*p.getZ(i);
   const hue=shell ? .02+.98*(level+.4) : .65+.74*(level-.11);
   color.setHSL(hue,.98,shell ? .52 : (box.min.y<.14 ? .45 : .62),T.SRGBColorSpace).toArray(colors,i*3);
  }
  geometry.setAttribute('color',new T.BufferAttribute(colors,3));part.material=enamel;
 }
 const lip=new T.Mesh(new T.TorusGeometry(.466,.026,6,36),gold);
 lip.rotation.x=Math.PI/2;lip.position.y=.14;root.add(lip);
 const lights=new T.Group(),star=new T.OctahedronGeometry(1),glow=new T.MeshBasicMaterial({color:0xfffee4,toneMapped:false});
 for(const [x,y,r] of [[-.67,.38,.16],[.73,-.08,.12],[.45,.81,.09],[-.35,-.3,.085]]){
  for(const s of [0,1]){
   const ray=new T.Mesh(star,glow);
   ray.scale.set(r*.24,r*(s?.75:1),r*.24);ray.position.set(x,y,.23);ray.rotation.z=s*Math.PI/2;lights.add(ray);
  }
 }
 const glints=bakeMeshes(lights);glints.name='Glanz';root.add(glints);
 return root;
}
export function rainbowModel(){prototype??=sculpt();return prototype.clone(true)}
