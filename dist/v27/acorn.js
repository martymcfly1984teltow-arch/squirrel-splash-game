import * as THREE from '../three.module.js';
import {bakeMeshes,tube} from '../v23/geometry.js';
import {detail} from './surface-materials.js';

// Recognisable sculpted oak acorn: tapered warm brown nut, overlapping cap scales,
// and a little curved stem. Shared material/geometry batches for every pickup.
const nut=detail(new THREE.MeshStandardMaterial({color:0xb76a2b,roughness:.43,metalness:.035,emissive:0x5d2c0c,emissiveIntensity:.17}),'nut',.025);
const cap=detail(new THREE.MeshStandardMaterial({color:0x70442a,roughness:.85}),'cap',.045);
const scaleLight=new THREE.MeshStandardMaterial({color:0x9a6b40,roughness:.87});
const scaleDark=new THREE.MeshStandardMaterial({color:0x67452d,roughness:.9});
const stem=detail(new THREE.MeshStandardMaterial({color:0x87663c,roughness:.91}),'bark',.025);
const points=p=>p.map(([x,y])=>new THREE.Vector2(x,y));
let template;
const scaleGeo=new THREE.SphereGeometry(1,8,5);
function make(){
 const root=new THREE.Group();
 const n=new THREE.Mesh(new THREE.LatheGeometry(points([[0,-.56],[.09,-.54],[.23,-.43],[.37,-.26],[.43,-.02],[.42,.19],[.32,.36],[.10,.42],[0,.42]]),30),nut);root.add(n);
 const cup=new THREE.Mesh(new THREE.LatheGeometry(points([[0,.10],[.32,.10],[.465,.13],[.49,.21],[.46,.36],[.36,.49],[.19,.55],[0,.57]]),30),cap);root.add(cup);
 for(let row=0;row<3;row++){
  const count=[18,16,11][row],r=[.455,.405,.278][row],y=[.21,.36,.48][row];
  for(let i=0;i<count;i++){
   const a=(i+.5*(row%2))*Math.PI*2/count;
   const o=new THREE.Mesh(scaleGeo,(i+row)%3?scaleLight:scaleDark);o.position.set(Math.sin(a)*r,y,Math.cos(a)*r);o.scale.set(.080-row*.012,.082,.030);root.add(o);
   o.rotation.y=a;o.rotation.x=-.26-row*.20;
  }
 }
 tube(root,stem,[[0,.54,0],[.035,.66,-.02],[.085,.76,-.065]],.058,10,7);
 const out=bakeMeshes(root);out.name='3D oak acorn';return out;
}
export function acornModel(){if(!template)template=make();return template.clone(true)}
const rippleGeo=new THREE.PlaneGeometry(1,1);rippleGeo.rotateX(-Math.PI/2);
const rippleMaterial=new THREE.ShaderMaterial({transparent:true,depthWrite:false,
 vertexShader:'varying vec2 vUV;void main(){vUV=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec2 vUV;void main(){float r=length(vUV-.5);float a=(r-.31)*35.,b=(r-.43)*46.;float rings=exp(-a*a)*.19+exp(-b*b)*.10;gl_FragColor=vec4(.83,.97,.99,rings);}'
});
export function createAcornRipple(){
 const m=new THREE.Mesh(rippleGeo,rippleMaterial);m.name='acornRipple';m.scale.set(2.15,1,1.78);m.renderOrder=2;return m;
}
export function acornMotion(airborne,phase,time){
 const t=time+phase;
 return airborne?{y:2.35+.08*Math.sin(t*3),roll:.19*Math.sin(t*1.9),yaw:t*.65}
 :{y:.43+.055*Math.sin(t*2.7),roll:.15*Math.sin(t*2.3),yaw:phase+.22*Math.sin(t*1.4)};
}
export function canCollectAcorn({airborne=false,x,z,y},{playerX,playerZ,playerY,jumping}){
 if(Math.abs(x-playerX)>=1.08||Math.abs(z-playerZ)>=1.6)return false;
 return airborne?jumping&&playerY>.55&&Math.abs(playerY-y)<1.75:Math.abs(playerY-y)<1.62;
}
