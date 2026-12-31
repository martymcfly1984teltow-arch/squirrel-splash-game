import * as T from '../three.module.js';
import {addMesh,bakeMeshes} from './geometry.js';
import {arenaLayout,makeNut,makeMarker,dottedPath,drawCounters} from './boss-arena.js';
import {BITE_RADIUS,kingAim} from './king-fight.js';
import {INTRO,HIT_RADIUS} from './boss-fight.js';
import {kingModel} from './king-model.js';

const mix=T.MathUtils.lerp,step=(a,b,t)=>T.MathUtils.smoothstep(t,a,b);
const lit=(color,opacity=1)=>new T.MeshBasicMaterial({color,toneMapped:false,
 fog:false,side:T.DoubleSide,transparent:opacity<1,opacity,depthWrite:false});
const mint=lit(0x56ffe6),foam=lit(0xffffe4),red=lit(0xff293c),blue=lit(0x8ffaff);
const zHit=5.74;
function ring(g,m,r,width,h){
 const b=addMesh(g,new T.RingGeometry(r-width,r,56),m,0,h,0);
 b.rotation.x=-Math.PI*.5;b.renderOrder=4;return b;
}
function biteZone(){
 const raw=new T.Group();
 ring(raw,red,BITE_RADIUS,.187,.063);ring(raw,foam,BITE_RADIUS+.061,.067,.071);
 for(let i=0;i<10;i++){
  const a=i*Math.PI/5;
  const tooth=addMesh(raw,new T.ConeGeometry(.152,.374,3),foam,Math.sin(a)*1.165,.09,Math.cos(a)*1.165);
  tooth.rotation.order='YXZ';tooth.rotation.y=a;tooth.rotation.x=-Math.PI/2;
 }
 const mark=bakeMeshes(raw),group=new T.Group();
 const pool=addMesh(group,new T.CircleGeometry(BITE_RADIUS,48),lit(0x501b3a,.7),0,.049,0);
 pool.rotation.x=-Math.PI/2;
 const countdown=ring(group,red,1,.072,.118);
 const crest=ring(group,foam,1,.055,.12);group.add(mark);
 group.name='Bisszone';
 function pose(s,reduced){
  const bite=s.mode==='snap';
  group.visible=bite||s.mode==='dive';
  if(!group.visible)return;
  group.position.set(s.target,0,zHit);mark.visible=pool.visible=countdown.visible=!bite;
  const remaining=1-s.age/s.duration;
  const r=BITE_RADIUS+.24+.94*remaining;
  countdown.scale.setScalar(reduced?1.87:r);
  crest.scale.setScalar(bite?1.61+1.23*(1-remaining):reduced?2.04:r+.12);
  crest.material=bite?mint:foam;
 }
 return {group,pose};
}
// Foam follows the predator underwater. Two instanced batches, no new
// bubbles or geometries allocated during the chase.
function trail(root){
 const bubble=new T.SphereGeometry(1,9,7),n=38,point=new T.Object3D();
 const dots=[blue,foam].map((mat,i)=>{
  const m=new T.InstancedMesh(bubble,mat,n);m.name=i?'Gischt':'Blasenspur';m.frustumCulled=false;root.add(m);return m;
 });
 const shadow=addMesh(root,new T.CircleGeometry(1,48),lit(0x0b382d,.52));
 shadow.rotation.order='YXZ';shadow.rotation.x=-Math.PI/2;
 function update(active,reduced,t,u,x0,z0,x1,z1){
  for(const m of dots)m.visible=active;
  shadow.visible=active;if(!active)return;
  const angle=Math.atan2(x1-x0,z1-z0),dx=Math.cos(angle),dz=-Math.sin(angle);
  const x=mix(x0,x1,u),z=mix(z0,z1,u);
  shadow.position.set(x,.054,z);shadow.rotation.y=angle;shadow.scale.set(1.09,2.1,1);
  for(let i=0;i<n;i++){
   const k=(i*.618+(reduced?0:t*1.6))%1,lag=Math.max(0,u-k*.54);
   const drift=(i%2?1:-1)*(.44+.58*Math.sin(i*17)+k*.73);
   const r=(.088+.133*((i*23)%17)/17)*(1-k*.7);
   const px=mix(x0,x1,lag)+drift*dx,pz=mix(z0,z1,lag)+drift*dz;
   point.position.set(px,.123+.138*Math.sin(k*3.14),pz);point.scale.setScalar(r);
   point.updateMatrix();dots[0].setMatrixAt(i,point.matrix);
   point.position.addScalar(.038);point.scale.setScalar(.66*r);
   point.updateMatrix();dots[1].setMatrixAt(i,point.matrix);
  }
  for(const m of dots)m.instanceMatrix.needsUpdate=true;
 }
 return update;
}
export function kingMouth(l){return l.sharkZ+1.63*l.size}
export function createKingArena(){
 const group=new T.Group(),king=kingModel(),zone=biteZone(),foamTrail=trail(group);
 const body=king.body,aim=dottedPath(mint),lock=ring(group,mint,1,.091,.073);
 group.name='Everglades · König der Sümpfe';group.add(body,zone.group,aim);lock.scale.set(HIT_RADIUS,.89,1);
 const wake=ring(group,lit(0xc0fff0,.56),1,.033,.061);
 const pool={ammo:[],yellow:[]},prefab={ammo:makeNut(),yellow:makeMarker(true)},used={};
 function get(kind){
  const i=used[kind]++;
  if(!pool[kind][i]){pool[kind][i]=prefab[kind].clone(true);group.add(pool[kind][i])}
  const m=pool[kind][i];m.visible=true;return m;
 }
 let layout;
 function update(s,player,aspect,after,reduced){
  const l=layout=arenaLayout(aspect),t=s.time+after,k=l.size*.842;
  const front=1.69,back=l.sharkZ+.42*l.size,near=zHit-2.06*front;
  const dive=s.mode==='dive',retreat=s.mode==='retreat',biting=s.mode==='snap'||s.mode==='lost';
  const u=s.duration?Math.min(1,s.age/s.duration):0;
  const sting=s.mode==='stunned'?1-step(.09,.64,s.age):0;
  let scale=k,x=s.x,z=back,hide=1-step(.04,INTRO,s.time),jaw=.117;
  if(s.mode==='surface')jaw=.70;
  if(s.mode==='prowl')jaw=.1+.39*step(.2,1,u);
  if(s.mode==='won')hide=step(.24,1.71,after);
  if(dive||retreat){
   const repeat=dive&&s.second,a=s.from,b=dive?s.target:s.x;
   const z0=retreat||repeat?near:back,z1=retreat?back:near;
   // The second warning begins close to Sammy. Curve back under the water
   // before closing the distance to the newly acquired lane.
   const prog=step(.16,retreat?.81:.91,u);
   const bend=repeat?Math.sin(prog*Math.PI)*6.11:0;
   hide=step(0,.27,u)*(1-step(retreat?.63:.654,retreat?1:.964,u));
   x=mix(a,b,prog);z=mix(z0,z1,prog)-bend;
   scale=mix(retreat||repeat?front:k,retreat?k:front,prog);
   jaw=retreat?.7*step(.4,.96,u):(.45+.55*step(.4,.82,u))*(1-step(.914,1,u));
   foamTrail(true,reduced,t,prog,a,z0-bend,b,z1-bend);
  }else foamTrail(false);
  if(biting){x=s.target;scale=front;z=near;jaw=.034+.062*u}
  // The closing jaws lunge onto the locked ring, then recoil before
  // submerging. Pitch the snout down to touch the water on contact.
  const strike=dive?step(.888,1,u):s.mode==='lost'?1:biting?1-step(.22,.96,u):0;
  z+=strike*.765;
  const bob=reduced?0:.042*Math.sin(3.2*t);
  body.visible=hide<.997;
  body.position.set(x,.126+scale*(bob-3.23*hide),z-sting*.51);
  body.scale.setScalar(scale);
  body.rotation.set(s.mode==='won'?hide*.68:.153*strike,reduced||dive||retreat||biting?0:.078*Math.sin(t*2.7),reduced?0:.12*sting);
  king.pose(t,jaw,sting,s.phase,reduced);
  wake.visible=hide<.6;wake.position.set(x,.072,z-.084);
  wake.scale.set(1.23*scale,scale*(1.14+bob),1);
  zone.pose(s,reduced);
  for(const kind of ['ammo','yellow']){
   used[kind]=0;for(const m of pool[kind])m.visible=false;
  }
  drawCounters(s,player,t,reduced,kingMouth(l),k,aim,lock,get,kingAim(s,player));
  if(s.mode!=='surface')aim.visible=false;
 }
 return {group,body,mask:[],aim,update,get layout(){return layout}};
}
