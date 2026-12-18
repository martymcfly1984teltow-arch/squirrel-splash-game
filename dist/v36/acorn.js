import * as THREE from '../three.module.js';
import {bakeMeshes,tube} from './geometry.js';
import {detail} from './surface-materials.js';

// Recognisable sculpted oak acorn: tapered warm brown nut, overlapping cap scales,
// and a little curved stem. Shared material/geometry batches for every pickup.
const nut=detail(new THREE.MeshStandardMaterial({color:0xb76a2b,roughness:.37,metalness:.045,emissive:0x5d2c0c,emissiveIntensity:.17}),'nut',.025);
const cap=detail(new THREE.MeshStandardMaterial({color:0x70442a,roughness:.82}),'cap',.045);
const scaleLight=new THREE.MeshStandardMaterial({color:0x9a6b40,roughness:.87});
const scaleDark=new THREE.MeshStandardMaterial({color:0x67452d,roughness:.9});
const stem=detail(new THREE.MeshStandardMaterial({color:0x87663c,roughness:.91}),'bark',.025);
const points=p=>p.map(([x,y])=>new THREE.Vector2(x,y));
const templates=new Map();
const scaleGeo=new THREE.SphereGeometry(1,8,5);
function make(tier){
 const root=new THREE.Group();
 const n=new THREE.Mesh(new THREE.LatheGeometry(points([[0,-.56],[.09,-.54],[.23,-.43],[.37,-.26],[.43,-.02],[.42,.19],[.32,.36],[.10,.42],[0,.42]]),38),nut);root.add(n);
 const cup=new THREE.Mesh(new THREE.LatheGeometry(points([[0,.10],[.32,.10],[.465,.13],[.49,.21],[.46,.36],[.36,.49],[.19,.55],[0,.57]]),38),cap);root.add(cup);
 for(let row=0;row<3;row++){
  const count=[18,16,11][row],r=[.455,.405,.278][row],y=[.21,.36,.48][row];
  for(let i=0;i<count;i++){
   const a=(i+.5*(row%2))*Math.PI*2/count;
   const o=new THREE.Mesh(scaleGeo,(i+row)%3?scaleLight:scaleDark);o.position.set(Math.sin(a)*r,y,Math.cos(a)*r);o.scale.set(.080-row*.012,.082,.030);root.add(o);
   o.rotation.y=a;o.rotation.x=-.26-row*.20;
  }
 }
 tube(root,stem,[[0,.54,0],[.035,.66,-.02],[.085,.76,-.065]],.058,10,7);
 const out=bakeMeshes(root);out.name='3D oak acorn '+tier;
 if(tier!=='brown'){
  const gold=tier==='gold',colors=gold?[0xffbf35,0xc68a21,0xffdb63,0x966317,0xe8a838]:[0xd7e9f4,0x829caa,0xf0faff,0x657785,0xc1cfdb];
  const materials=[nut,cap,scaleLight,scaleDark,stem];
  out.traverse(o=>{if(!o.isMesh)return;const i=materials.indexOf(o.material);
   if(i<0)return;
   o.material=new THREE.MeshPhysicalMaterial({color:colors[i],metalness:.70,roughness:i===0?.19:.32,clearcoat:.65,clearcoatRoughness:.17,
    emissive:gold?0x664007:0x263e50,emissiveIntensity:.23});
  });
  // Small geometrical gleam fixed to the pickup, lit independent of sunlight.
  const gleam=new THREE.Mesh(new THREE.OctahedronGeometry(.075,0),new THREE.MeshBasicMaterial({color:gold?0xfff6bb:0xe9fdff}));
  gleam.position.set(.27,.31,.38);gleam.scale.set(.55,1.55,.55);out.add(gleam);const cross=gleam.clone();cross.rotation.z=Math.PI/2;cross.scale.set(.35,1.14,.42);out.add(cross);
 }
 return out;
}
export function acornModel(tier='brown'){if(!templates.has(tier))templates.set(tier,make(tier));return templates.get(tier).clone(true)}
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
