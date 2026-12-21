import * as THREE from '../three.module.js';
import {addMesh,ellipsoid,tapered,block,tube,bevelBox,material,bakeMeshes} from './geometry.js';

const feathers=material(0xf1eddd,.9,0,{side:THREE.DoubleSide}),tips=material(0x5b6570,.91,0,{side:THREE.DoubleSide}),beak=material(0xc8934b,.72);
function wing(sign){
 const g=new THREE.Group(),pos=[0,0,0, sign*.66,.14,-.34, sign*1.35,.04,-.5, sign*1.0,-.04,.02, sign*.18,-.02,.25];
 const geom=new THREE.BufferGeometry();geom.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geom.setIndex([0,1,3,1,2,3,0,3,4]);geom.computeVertexNormals();
 addMesh(g,geom,feathers);
 const tip=new THREE.BufferGeometry();tip.setAttribute('position',new THREE.Float32BufferAttribute([sign*1.02,.07,-.29,sign*1.45,.035,-.56,sign*1.05,-.015,.02],3));tip.computeVertexNormals();addMesh(g,tip,tips);
 g.name=sign<0?'leftWing':'rightWing';return g;
}
function birdModel(){
 const body=new THREE.Group();ellipsoid(body,feathers,0,0,0,.24,.20,.53);
 ellipsoid(body,feathers,0,.12,.43,.13,.14,.20);ellipsoid(body,beak,0,.07,.63,.075,.05,.22);
 return [bakeMeshes(body),wing(-1),wing(1)];
}
const hull=material(0xe4ddcd,.40,.12),dark=material(0x2d4d62,.45),glass=material(0x315e79,.26,.23),deck=material(0x967753,.73),steel=material(0xb9cbd0,.24,.60);
function sailShape(g,color,height=4.8,length=2.2,offset=0){
 const mat=material(color,.80,0,{side:THREE.DoubleSide}),p=[],indices=[],steps=10;
 // Cloth camber; panel narrows continuously toward the head.
 for(let y=0;y<=steps;y++){
  const t=y/steps,span=length*(1-t);
  for(let j=0;j<=steps;j++){const v=j/steps;p.push(.32*Math.sin(Math.PI*v)*Math.sin(Math.PI*(t*.8+.1)),.74+t*height,offset+v*span)}
  for(let j=0;j<steps&&y<steps;j++){const a=y*(steps+1)+j,b=a+steps+1;indices.push(a,b,a+1,a+1,b,b+1)}
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geo.setIndex(indices);geo.computeVertexNormals();addMesh(g,geo,mat);
}
function boat(color){
 const g=new THREE.Group();
 ellipsoid(g,hull,0,.36,0,.85,.46,2.45);ellipsoid(g,dark,0,.54,.05,.76,.14,2.16);ellipsoid(g,deck,0,.63,.05,.65,.10,1.96);
 tapered(g,steel,[0,.64,-.10],[0,5.25,-.10],.05,.036,10);
 tapered(g,dark,[0,.74,-.10],[0,.74,2.16],.042,.035,8);sailShape(g,color,4.52,2.15,-.10);
 sailShape(g,0xfff1d8,3.54,-1.92,-.13);
 tube(g,dark,[[0,5.2,-.10],[0,2.55,-1.05],[0,.67,-2.16]],.026,10,5);
 for(const side of [-1,1])tube(g,steel,[[side*.62,.70,-1.5],[side*.80,.66,0],[side*.60,.67,1.53]],.025,14,5);
 const out=bakeMeshes(g);out.name='coastal sailing yacht';return out;
}
function motorYacht(){
 const g=new THREE.Group();ellipsoid(g,hull,0,.50,0,1.23,.57,3.25);
 ellipsoid(g,dark,0,.57,.10,1.24,.15,3.18);ellipsoid(g,deck,0,1.0,.2,1.03,.12,2.45);
 bevelBox(g,hull,0,1.36,-.45,1.64,.77,2.35,.13);
 bevelBox(g,glass,0,1.58,-.63,1.55,.47,1.95,.09);
 bevelBox(g,hull,0,1.91,-.45,1.88,.17,2.55,.06);
 for(const side of [-1,1]){
  for(let k=0;k<4;k++)bevelBox(g,glass,side*1.14,.58,-1+k*.62,.08,.23,.44,.017);
  tube(g,steel,[[side*.92,1.16,-2.30],[side*1.11,1.18,.1],[side*.94,1.17,2.35]],.036,14,6);
 }
 tapered(g,steel,[0,2.0,-.45],[0,2.82,-.45],.055,.035,8);
 ellipsoid(g,hull,0,2.85,-.45,.19,.09,.19);
 const out=bakeMeshes(g);out.name='luxury motor yacht';return out;
}
// Keep the full hull, rigging and mast clear of the actual rendered coast.
const SHORE_CLEARANCE=.28;
function localBounds(mesh){
 mesh.updateMatrixWorld(true);
 return new THREE.Box3().setFromObject(mesh).applyMatrix4(mesh.matrixWorld.clone().invert());
}
function overlapsCoast(boatBounds,coast){
 for(const {root,mesh,bounds} of coast){
  if(!root.visible)continue;
  // Environment chunks/horizons translate only; their shared root is fixed.
  const {x,z}=mesh.position;
  if(boatBounds.min.x<=bounds.max.x+x&&boatBounds.max.x>=bounds.min.x+x&&
     boatBounds.min.z<=bounds.max.z+z&&boatBounds.max.z>=bounds.min.z+z)return true;
 }
 return false;
}
export function createCoastalLife(scene,worlds=[]){
 const birds=[],[body,l,r]=birdModel();
 for(let i=0;i<5;i++){
  const g=new THREE.Group(),left=l.clone(true),right=r.clone(true);g.add(body.clone(true),left,right);g.scale.setScalar(.85+i%2*.13);g.name='coastal bird';scene.add(g);birds.push({g,left,right});
 }
 const vessel=boat(0xffefd6),second=boat(0xdce9f7),yacht=motorYacht();
 const vessels=[vessel,second,yacht];
 // Cache terrain/boat bounds once; no geometry traversal or allocations per frame.
 const coast=worlds.flatMap(w=>[...w.chunks,...w.horizons].map(({mesh})=>({root:w.root,mesh,bounds:localBounds(mesh)})));
 const boatBounds=vessels.map(localBounds),worldBounds=new THREE.Box3();
 for(const v of vessels)scene.add(v);
 vessel.scale.setScalar(.90);second.scale.setScalar(.84);yacht.scale.setScalar(.78);
 function update(t,stage,reduced){
  const time=reduced?0:t;
  for(let i=0;i<birds.length;i++){
   const {g,left,right}=birds[i],phase=time*.31+i*.36,side=Math.sin(phase),velocity=Math.cos(phase);
   g.position.set(side*24+i*1.9,11.0+Math.sin(phase*1.7)*1.2+i*.45,-58-i*5);
   g.rotation.y=velocity>0?Math.PI/2:-Math.PI/2;const flap=reduced?.10:.17+.32*Math.sin(time*4.6+i*.78);
   left.rotation.z=flap;right.rotation.z=-flap;g.visible=stage!==3||i<3;
  }
  for(let i=0;i<vessels.length;i++){
   const v=vessels[i],side=i===1?1:-1;
   // Reserved offshore strips beyond the steering lanes and marker-buoy spawn.
   // Slow continuous drifting avoids the original modulo jump through scenery.
   v.position.set(side*(8.4+.12*Math.sin(time*.12+i)),.055*Math.sin(time*1.65+i),-89-i*16+4*Math.sin(time*(.09+i*.017)+i));
   v.rotation.y=side*.10+.035*Math.sin(time*.23+i);v.rotation.z=reduced?0:Math.sin(time*1.5+i)*.047;v.rotation.x=reduced?0:.026*Math.cos(time*1.2+i);
   v.updateMatrixWorld(true);
   worldBounds.copy(boatBounds[i]).applyMatrix4(v.matrixWorld).expandByScalar(SHORE_CLEARANCE);
   // Also guard the outgoing coast during world transitions (and future scenery changes).
   v.visible=stage!==3&&(i!==2||stage===2||stage===4)&&!overlapsCoast(worldBounds,coast);
  }
 }
 update(0,1,false);return {birds,vessel,vessels,update};
}
