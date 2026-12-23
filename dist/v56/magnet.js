import * as T from '../three.module.js';
import {acornModel} from './acorn.js';
import {addMesh,block,bakeMeshes,material} from './geometry.js';
export const MAGNET_SECONDS=3, MAGNET_RANGE=7.5;
export function magnetPickup(){
 const g=new T.Group();
 const enamel=material(0xf41839,.24,.14,{emissive:0x770520,emissiveIntensity:.32});
 const trim=material(0xffbf22,.32,.38),steel=material(0xc0f5ff,.22,.48);
 const electric=new T.MeshBasicMaterial({color:0x73fcff,toneMapped:false});
 const curve=addMesh(g,new T.TorusGeometry(.545,.201,14,32,Math.PI),enamel,0,-.074,0);
 curve.rotation.z=Math.PI;
 for(const side of [-1,1]){
  const x=side*.545;
  addMesh(g,new T.CylinderGeometry(.201,.201,.55,16),enamel,x,.197,0);
  addMesh(g,new T.CylinderGeometry(.225,.225,.083,16),trim,x,.48,0);
  addMesh(g,new T.CylinderGeometry(.198,.198,.237,16),steel,x,.64,0);
  addMesh(g,new T.CylinderGeometry(.207,.207,.062,16),electric,x,.756,0);
  for(let i=0;i<2;i++){
   const spark=block(g,electric,side*(.35+.20*i),.981+.038*i,0,.053,.169,.04);
   spark.rotation.z=side*(.55-.73*i);
  }
 }
 const nut=addMesh(g,new T.SphereGeometry(1,16,10),trim,0,.06,.12);nut.scale.set(.232,.295,.212);
 const cap=addMesh(g,new T.SphereGeometry(1,16,9),enamel,0,.26,.12);cap.scale.set(.265,.129,.232);
 block(g,trim,.02,.405,.12,.064,.148,.054).rotation.z=-.29;
 const model=bakeMeshes(g);model.name='Acorn magnet';model.rotation.x=-.19;return model;
}
export function createMagnet(scene){
 let remaining=0;
 const pulls=[],ring=new T.Group();
 for(let i=0;i<2;i++){
  const band=addMesh(ring,new T.RingGeometry(.963,1,52),new T.MeshBasicMaterial({
   color:i?0x83fffc:0xffd351,side:T.DoubleSide,transparent:true,depthWrite:false,toneMapped:false}));
  band.rotation.x=-Math.PI/2;band.renderOrder=2;
 }
 scene.add(ring);ring.visible=false;
 function reset(){
  remaining=0;ring.visible=false;
  for(const p of pulls)p.mesh.removeFromParent();
  pulls.length=0;
 }
 function activate(){remaining=MAGNET_SECONDS}
 function canPull(o,x,z){
  return remaining>0&&o.type==='acorn'&&Math.hypot(o.group.position.x-x,o.group.position.z-z)<=MAGNET_RANGE;
 }
 // Credit a pickup on entry into range. Animate only the detached visual
 // so neither the normal collision pass nor the next tick can credit it twice.
 function pull(o,reduced){
  if(reduced)return;
  const mesh=acornModel(o.tier);mesh.position.copy(o.nut.position);mesh.quaternion.copy(o.nut.quaternion);
  mesh.position.add(o.group.position);scene.add(mesh);
  pulls.push({mesh,start:mesh.position.clone(),age:0});
 }
 function advance(dt,craft,reduced){
  const {x,y,z}=craft.position;
  remaining=Math.max(0,remaining-dt);
  if(remaining<1e-8)remaining=0;
  ring.visible=remaining>0;
  ring.position.set(x,.097,z);
  for(let i=0;i<2;i++){
   const band=ring.children[i],t=reduced?.28+i*.38:(remaining*1.7+i*.5)%1;
   band.scale.setScalar(1.05+t*2.9);band.material.opacity=.76*Math.sin(Math.PI*t);
  }
  for(let i=pulls.length-1;i>=0;i--){
   const p=pulls[i],u=Math.min(1,(p.age+=dt)/.23);
   p.mesh.position.lerpVectors(p.start,craft.position,u);
   p.mesh.position.y+=1.17*Math.sin(Math.PI*u)+u;
   p.mesh.rotation.y+=dt*8;p.mesh.scale.setScalar(1-u*.74);
   if(u===1){scene.remove(p.mesh);pulls.splice(i,1)}
  }
 }
 function show(visible){ring.visible=visible&&remaining>0;for(const p of pulls)p.mesh.visible=visible}
 return {activate,canPull,pull,advance,reset,show,get remaining(){return remaining},get flying(){return pulls.length}};
}
