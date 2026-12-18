import * as THREE from '../three.module.js';
import {addMesh,ellipsoid,tapered,material,bakeMeshes} from '../v23/geometry.js';

const feathers=material(0xf1eddd,.9,0,{side:THREE.DoubleSide}),tips=material(0x5b6570,.91,0,{side:THREE.DoubleSide}),beak=material(0xc8934b,.72);
function wing(sign){
 const g=new THREE.Group(),pos=[0,0,0, sign*.66,.14,-.34, sign*1.35,.04,-.5, sign*1.0,-.04,.02, sign*.18,-.02,.25];
 const geom=new THREE.BufferGeometry();geom.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geom.setIndex([0,1,3,1,2,3,0,3,4]);geom.computeVertexNormals();
 addMesh(g,geom,feathers);
 const tip=new THREE.BufferGeometry();tip.setAttribute('position',new THREE.Float32BufferAttribute([sign*1.02,.07,-.29,sign*1.45,.035,-.56,sign*1.05,-.015,.02],3));tip.computeVertexNormals();addMesh(g,tip,tips);
 g.name=sign<0?'leftWing':'rightWing';return g;
}
function birdModel(){
 const body=new THREE.Group();
 ellipsoid(body,feathers,0,0,0,.24,.20,.53);
 ellipsoid(body,feathers,0,.12,.43,.13,.14,.20);
 ellipsoid(body,beak,0,.07,.63,.075,.05,.22);
 return [bakeMeshes(body),wing(-1),wing(1)];
}
function boat(){
 const g=new THREE.Group(),hull=material(0xe4ddcd,.48,.12),dark=material(0x2d4d62,.52),sail=material(0xf3ebda,.83,0,{side:THREE.DoubleSide});
 ellipsoid(g,hull,0,.33,0,.86,.46,2.45);ellipsoid(g,dark,0,.56,.05,.72,.10,2.09);
 tapered(g,dark,[0,.56,-.1],[0,5.25,-.1],.047,.034,7);
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute([0,.70,-.06,0,5.15,-.06,.08,.72,2.12],3));geo.computeVertexNormals();addMesh(g,geo,sail);
 return bakeMeshes(g);
}
export function createCoastalLife(scene){
 const birds=[],[body,l,r]=birdModel();
 for(let i=0;i<5;i++){
  const g=new THREE.Group(),left=l.clone(true),right=r.clone(true);g.add(body.clone(true),left,right);g.scale.setScalar(.85+i%2*.13);g.name='coastal bird';scene.add(g);birds.push({g,left,right});
 }
 const vessel=boat();vessel.name='distant sailboat';scene.add(vessel);
 function update(t,stage,reduced){
  const time=reduced?0:t;
  for(let i=0;i<birds.length;i++){
   const {g,left,right}=birds[i],phase=time*.31+i*.36;
   const side=Math.sin(phase),velocity=Math.cos(phase);
   g.position.set(side*24+i*1.9,11.0+Math.sin(phase*1.7)*1.2+i*.45,-58-i*5);
   g.rotation.y=velocity>0?Math.PI/2:-Math.PI/2;
   const flap=reduced?.10:.17+.32*Math.sin(time*4.6+i*.78);
   left.rotation.z=flap;right.rotation.z=-flap;
   g.visible=stage!==3||i<3;
  }
  vessel.visible=stage!==3;vessel.position.set(stage===2?14:-15,.035*Math.sin(time*1.6),-55+(time*.42%28));
  vessel.rotation.y=.35;vessel.rotation.z=reduced?0:Math.sin(time*1.5)*.045;
 }
 update(0,1,false);return {birds,vessel,update};
}
