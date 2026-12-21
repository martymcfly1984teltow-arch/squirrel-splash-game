import * as THREE from '../three.module.js';

// One reusable group of debris. Hits are >=2 s apart, longer than the
// 0.62 s animation; no per-collision mesh creation or texture loading.
const PALETTES=[[0xc6452f,0xe29b63,0x793f2a],[0xe39c30,0x4c5561,0xf6d16e],[0x9a3e2d,0x398b85,0xc17b4b]];
const DURATION=.62;
export function createCrateBreak(scene){
 const group=new THREE.Group();group.name='TNT crate break';group.visible=false;scene.add(group);
 const palette=PALETTES.map(set=>set.map(color=>new THREE.MeshStandardMaterial({color,roughness:.65,metalness:.1})));
 const box=new THREE.BoxGeometry(1,1,1);
 const parts=Array.from({length:12},(_,i)=>{
  const mesh=new THREE.Mesh(box,palette[0][i%3]);group.add(mesh);
  return {mesh,dx:0,dy:0,dz:0,rx:0,ry:0,rz:0};
 });
 const flash=new THREE.Mesh(new THREE.SphereGeometry(1,14,10),new THREE.MeshBasicMaterial({color:0xffba57,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));
 flash.position.y=.95;group.add(flash);
 const ring=new THREE.Mesh(new THREE.RingGeometry(.76,1,32),new THREE.MeshBasicMaterial({color:0xffedb5,transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false}));
 ring.rotation.x=-Math.PI/2;ring.position.y=.08;group.add(ring);
 let age=DURATION;
 function reset(){age=DURATION;group.visible=false;flash.material.opacity=ring.material.opacity=0;}
 function trigger(position,variant=0,reduced=false){
  group.position.copy(position);age=0;group.visible=true;
  const colors=palette[variant]||palette[0],count=reduced?6:parts.length;
  for(let i=0;i<parts.length;i++){
   const p=parts[i],m=p.mesh,a=i/count*Math.PI*2+.18;
   m.visible=i<count;m.material=colors[i%3];
   m.position.set(Math.cos(a)*.55,.65+(i%3)*.33,Math.sin(a)*.54);
   m.rotation.set(i*.65,i*.44,i*.29);
   m.scale.set(.26+(i%3)*.12,.10+(i%2)*.12,.44+(i%4)*.11);
   const v=2.1+(i%4)*.72;p.dx=Math.cos(a)*v;p.dz=Math.sin(a)*v;p.dy=2.3+(i%4)*.68;p.rx=(i%2?1:-1)*5;p.ry=(i%3-1)*6;p.rz=(i%2?1:-1)*4;
  }
  flash.visible=!reduced;flash.scale.setScalar(.60);flash.material.opacity=.58;
  ring.scale.setScalar(.9);ring.material.opacity=.80;
 }
 function update(dt,travelSpeed=0){
  if(age>=DURATION||dt<=0)return;
  dt=Math.min(.1,dt);age+=dt;group.position.z+=travelSpeed*dt;
  if(age>=DURATION){reset();return;}
  for(const p of parts){
   if(!p.mesh.visible)continue;
   const m=p.mesh;m.position.x+=p.dx*dt;m.position.y+=p.dy*dt;m.position.z+=p.dz*dt;
   p.dy-=12*dt;m.rotation.x+=p.rx*dt;m.rotation.y+=p.ry*dt;m.rotation.z+=p.rz*dt;
   if(m.position.y<-.25)m.visible=false;
   m.scale.multiplyScalar(1-Math.max(0,age-.32)*dt*6);
  }
  flash.scale.setScalar(.7+age*4.5);flash.material.opacity=.58*Math.max(0,1-age/.20);
  ring.scale.setScalar(1+age*4.5);ring.material.opacity=.80*Math.max(0,1-age/.43);
 }
 reset();return {group,trigger,update,reset,get active(){return age<DURATION}};
}
