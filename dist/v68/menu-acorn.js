import * as T from '../three.module.js';
import {addMesh,bakeMeshes,tube} from './geometry.js';
import {swellHeight} from './ocean-motion.js';

// A menu sculpture, separate from the collectable templates and their hit tests.
function gold(color,roughness,metalness=.68){
 return new T.MeshPhysicalMaterial({color,roughness,metalness,clearcoat:.56,
  clearcoatRoughness:.18,emissive:0x7d3904,emissiveIntensity:.13});
}
function turn(g,mat,profile,ribs=0){
 const curve=new T.SplineCurve(profile.map(([r,y])=>new T.Vector2(r,y)));
 const geo=new T.LatheGeometry(curve.getPoints(44),96);
 if(ribs){
  const pos=geo.attributes.position;
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),z=pos.getZ(i),a=Math.atan2(x,z);
   const f=1+.0035*Math.cos(a*ribs+pos.getY(i)*.82);
   pos.setXYZ(i,x*f,pos.getY(i),z*f);
  }
  geo.computeVertexNormals();
 }
 return addMesh(g,geo,mat);
}
function sculpture(){
 const raw=new T.Group();
 const skin=gold(0xffb716,.235,.61),amber=gold(0xb95906,.37),
  honey=gold(0xf9930a,.31),light=gold(0xffd953,.215),stem=gold(0xd67b09,.34);
 turn(raw,skin,[[0,-.655],[.083,-.624],[.221,-.533],[.352,-.401],[.461,-.221],
  [.515,-.036],[.521,.142],[.497,.283],[.408,.365],[0,.39]],16);
 turn(raw,amber,[[0,.165],[.404,.166],[.557,.184],[.581,.246],
  [.55,.372],[.461,.503],[.303,.609],[.137,.663],[0,.669]]);
 // Stagger the overlapping scales along the dome. Each row has its own pitch.
 const scale=new T.SphereGeometry(1,14,10);
 for(const [row,n,r,y,bend,w,h] of [[0,18,.558,.295,.25,.102,.107],
  [1,17,.505,.415,.57,.10,.111],[2,14,.418,.522,.84,.105,.115],
  [3,11,.306,.601,1.08,.099,.108],[4,7,.17,.652,1.29,.092,.093]]){
  for(let i=0;i<n;i++){
   const a=2*Math.PI*(i+row*.5)/n;
   const o=addMesh(raw,scale,(i+2*row)%4?honey:light,r*Math.sin(a),y,r*Math.cos(a));
   o.scale.set(w,h,.044);
   o.rotation.set(-bend,a,.048*Math.sin(i),'YXZ');
  }
 }
 for(const [y,r,w,m] of [[.171,.548,.02,amber],[.207,.568,.033,light],[.242,.573,.011,amber]]){
  addMesh(raw,new T.TorusGeometry(r,w,10,80),m,0,y,0).rotation.x=Math.PI*.5;
 }
 tube(raw,stem,[[0,.63,0],[.01,.748,0],[.065,.848,-.018],[.151,.917,-.035]],.065,18,14);
 const tip=addMesh(raw,new T.SphereGeometry(1,16,10),light,.15,.917,-.035);
 tip.scale.set(.069,.034,.069);tip.rotation.z=-.84;
 const nut=bakeMeshes(raw);nut.name='Goldene Menünuss';
 return nut;
}
function gleam(nut,x,y,z){
 const raw=new T.Group(),shine=new T.MeshBasicMaterial({color:0xfff9d1,toneMapped:false});
 for(let i=0;i<2;i++){
  const ray=addMesh(raw,new T.OctahedronGeometry(1),shine);
  ray.scale.set(.015,i?.066:.106,.012);ray.rotation.z=i*Math.PI*.5;
 }
 const g=bakeMeshes(raw);g.position.set(x,y,z);nut.add(g);return g;
}

// Fit the visible part between the title and score without moving the coastline
// or the tiles. On short screens the existing menu occupies the left column.
export function menuPlacement(w,h,titleBottom,scoreTop){
 const side=h<=520,aspect=w/h,tan=Math.tan(27*Math.PI/180);
 const dist=Math.max(8,3.8/aspect)*1.06,cy=4.55+dist*.07;
 const pitch=Math.atan2(cy-1.34,dist);
 const top=side?.13:(titleBottom||h*.235)/h;
 const bottom=side?.82:(scoreTop||h*.606)/h;
 const y=(top+bottom)*.5;
 const height=Math.min(side?.58:.397,Math.max(.09,bottom-top)*.80,aspect*(side?.53:.734));
 const theta=pitch-Math.atan((1-2*y)*tan);
 const focal=Math.cos(pitch)/Math.tan(theta)+Math.sin(pitch);
 const ratio=height*2*tan/1.49;
 const depth=(cy+.055)*focal/(1+.685*ratio*focal);
 const size=ratio*depth,z=6+dist-(cy+.055-.685*size)/Math.tan(theta);
 return {x:side?.365*depth*tan*aspect:0,z,size,dist,cy};
}
export function createMenuAcorn(){
 const nut=sculpture(),glints=[gleam(nut,-.367,.229,.478),gleam(nut,.284,.45,.464)];
 let slot;
 function layout(width,height,titleBottom,scoreTop){
  slot=menuPlacement(width,height,titleBottom,scoreTop);nut.scale.setScalar(slot.size);
 }
 function update(t,reduced,uniforms,camera){
  const {size,dist,cy}=slot;
  camera.position.set(0,cy,6+dist);camera.lookAt(0,1.34,6);
  const x=slot.x+(reduced?0:size*.092*Math.sin(t*.64));
  const z=slot.z+(reduced?0:size*.076*Math.sin(t*.81));
  const surface=swellHeight(x,z,t,0,uniforms.wind.value,uniforms.waveStrength.value)-.055;
  const roll=reduced?0:.063*Math.sin(t*1.72+.65)+.016*Math.sin(t*1.13);
  nut.position.set(x,surface+size*(.386+(reduced?0:.014*Math.sin(t*1.63))),z);
  nut.rotation.set(-.083+roll*.37,reduced?0:.105*Math.sin(t*.72),-.293+roll,'ZXY');
  glints.forEach((g,i)=>{
   const glimmer=Math.pow(Math.max(0,Math.cos(1.82*t+i*2.85)),8);
   g.scale.setScalar(reduced?.64:.23+glimmer*.88);
  });
  // The acorn leans to the right, so the waterline sits left of its pivot.
  uniforms.menuNut.value.set(x+size*.386*Math.tan(nut.rotation.z),z,size);
 }
 return {nut,layout,update};
}
