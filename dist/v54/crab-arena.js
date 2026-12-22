import * as T from '../three.module.js';
import {addMesh,bakeMeshes,material} from './geometry.js';
import {arenaLayout,makeNut,makeMarker,dottedPath,drawCounters} from './boss-arena.js';
import {INTRO} from './boss-fight.js';
import {crabModel} from './crab-model.js';
import {crabAim,HIT_X} from './crab-fight.js';

const step=(a,b,t)=>T.MathUtils.smoothstep(t,a,b),mix=T.MathUtils.lerp;
const lit=(color,opacity=1)=>new T.MeshBasicMaterial({color,toneMapped:false,
 fog:false,side:T.DoubleSide,transparent:opacity<1,opacity,depthWrite:false});
const mint=lit(0x5bffe8),white=lit(0xfffee4),gold=lit(0xffd028),red=lit(0xff2736);
const hitZ=5.74;
const sea=(g,w,d,m,y)=>{const a=addMesh(g,new T.PlaneGeometry(w,d),m,0,y,0);a.rotation.x=-Math.PI*.5;return a};
function band(g,m,r,width,h){
 const b=addMesh(g,new T.RingGeometry(r-width,r,56),m,0,h,0);
 b.rotation.x=-Math.PI*.5;b.renderOrder=4;return b;
}
// The red crests have the same endpoints as the collision intervals. The
// luminous corridor and its white arrows stay fixed until the crest passes.
function breakers(){
 const group=new T.Group(),parts=[],marker=new T.Group();
 group.name='Scherenfalle';
 const water=material(0xf33430,.31,.06,{emissive:0xd51630,emissiveIntensity:.39});
 const sphere=new T.SphereGeometry(1,14,9);
 for(const d of [-1,1]){
  const bank=new T.Group(),raw=new T.Group(),lane=new T.Group();
  const base=addMesh(raw,sphere,water,0,.389,0);base.scale.set(.5,.714,.799);
  for(let i=0;i<16;i++){
   const h=.7+.14*Math.sin(i*2.6),x=(i-7.5)/16;
   addMesh(raw,sphere,water,x,h-.231,.041).scale.set(.032,h*.685,.53);
   addMesh(raw,sphere,i%3?white:gold,x,h+.075,.311).scale.set(.033,.162,.247);
   if(i%2)addMesh(raw,sphere,white,x,h+.354,.099).scale.set(.012,.091,.092);
  }
  bank.add(bakeMeshes(raw));group.add(bank,lane);
  sea(lane,1,1,lit(0xff2037,.28),.056);
  sea(lane,1,.025,red,.081).position.z=.5;
  const cross=new T.Group();
  for(const a of [-.79,.79]){
   const stripe=addMesh(cross,new T.BoxGeometry(.128,.051,1.08),white,0,.096,0);stripe.rotation.y=a;
  }
  group.add(cross);parts.push({d,bank,lane,cross});
 }
 const path=sea(group,1,1,lit(0x00ffbb,.25),.07);
 path.name="Fahrgasse";const stripes=[-1,1].map(()=>sea(group,.124,1,mint,.086));
 for(const d of [-1,1])for(let i=0;i<2;i++){
  const bar=addMesh(marker,new T.BoxGeometry(.155,.06,1.02),white,d*.362,.106,i*.86);
  bar.rotation.y=d*.791;
 }
 group.add(marker);
 function update(s,z0,t,reduced){
  const washing=s.mode==='wash';group.visible=washing||s.mode==='wave';
  if(!group.visible)return;
  const u=Math.min(1,s.age/s.duration),distance=hitZ-z0;
  const z=washing?hitZ+u*5:mix(z0,hitZ,u);
  const mid=(hitZ+z0)*.5;
  for(const {d,bank,lane,cross} of parts){
   const edge=s.gap+d*s.half,far=6.13*d,w=Math.abs(edge-far),x=(edge+far)/2;
   bank.position.set(x,washing?-u*1.21:0,z);bank.scale.set(w,.83+(reduced?0:.14*Math.sin(t*9)),1);
   cross.visible=lane.visible=!washing;
   lane.position.set(x,0,mid);lane.scale.set(w,1,distance);
   cross.position.set(x,0,hitZ-.77);cross.scale.setScalar(Math.min(1,w*.77));
  }
  path.position.set(s.gap,0,mid);path.scale.set(s.half*2,distance+2,1);
  stripes.forEach((v,i)=>{v.position.set(s.gap+s.half*(i?1:-1),0,mid);v.scale.y=distance+2});
  marker.position.set(s.gap,0,hitZ-2.61+(reduced?0:.18*Math.sin(t*5)));
 }
 return {group,update};
}
function bullseye(){
 const root=new T.Group(),halo=new T.Group();
 for(let i=0;i<4;i++){
  const a=i*Math.PI*.5;
  const arrow=addMesh(halo,new T.ConeGeometry(.184,.375,3),white,Math.sin(a),Math.cos(a),.019);
  arrow.rotation.z=Math.PI-a;
 }
 const inner=addMesh(halo,new T.RingGeometry(.685,.779,44),gold);
 addMesh(root,new T.RingGeometry(.8,.866,44),white);
 root.name='Wurfziel';root.add(halo);root.rotation.x=-.57;
 function update(s,k,z,t,reduced,aligned){
  root.visible=s.mode==='exposed';
  inner.material=aligned?mint:gold;
  root.position.set(s.x,k*(s.side?1.245:1.196),z+k*(s.side?1.581:1.298));
  const r=k*(s.side?.73:.582);
  root.scale.setScalar(r*(reduced?1:1+.038*Math.cos(t*7)));
  halo.rotation.z=reduced?0:.28*t;
 }
 return {root,update};
}
export function crabMouth(l){return l.sharkZ+l.size*1.46}
export function createCrabArena(){
 const group=new T.Group(),boss=crabModel(),wave=breakers(),target=bullseye();
 const body=boss.body,aim=dottedPath(mint),lock=band(group,mint,1,.087,.078);
 group.name='Gulf Coast · Käpt’n Knackschere';
 group.add(body,wave.group,target.root,aim);lock.scale.set(HIT_X,.73,1);
 const wake=band(group,lit(0xffefd7,.58),1,.031,.083);
 const pool={ammo:[],yellow:[]},prefab={ammo:makeNut(),yellow:makeMarker(true)},used={};
 function get(kind){
  const i=used[kind]++;
  if(!pool[kind][i]){pool[kind][i]=prefab[kind].clone(true);group.add(pool[kind][i])}
  const m=pool[kind][i];m.visible=true;return m;
 }
 let layout;
 function update(s,player,aspect,after,reduced){
  const l=layout=arenaLayout(aspect),t=s.time+after,k=l.size*.756;
  const dive=s.mode==='won'?step(.23,1.88,after):1-step(.045,INTRO,s.time);
  const z=l.sharkZ+.113*l.size,end=crabMouth(l);
  body.visible=dive<.998;
  body.position.set(s.center,.08-k*3.47*dive,z);
  body.scale.setScalar(k);body.rotation.z=s.mode==='won'&&!reduced?.39*dive:0;
  boss.pose(s,k,after,reduced);
  wake.visible=dive<.49;wake.position.set(s.center,.058,z);wake.scale.set(1.86*k,k,1);
  wave.update(s,end,t,reduced);
  const aligned=crabAim(s,player);
  target.update(s,k,z,t,reduced,aligned);
  for(const kind of ['ammo','yellow']){
   used[kind]=0;for(const m of pool[kind])m.visible=false;
  }
  drawCounters(s,player,t,reduced,z+k*(s.side?1.48:1.23),1.772*k,aim,lock,get,aligned);
  if(s.mode!=='exposed')aim.visible=false;
 }
 return {group,body,aim,mask:[],update,get layout(){return layout}};
}
