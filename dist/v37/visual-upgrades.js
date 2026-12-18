import * as THREE from '../three.module.js';
import {bakeMeshes} from '../v23/geometry.js';
import {detail} from './surface-materials.js';

// A shared soft shadow, anchored to the water surface. No expensive shadow-map pass.
const shadowGeo=new THREE.PlaneGeometry(1,1);
shadowGeo.rotateX(-Math.PI/2);
const shadowMat=new THREE.ShaderMaterial({
 transparent:true,depthWrite:false,
 vertexShader:'varying vec2 vUV;void main(){vUV=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec2 vUV;void main(){float a=1.-smoothstep(.05,.5,length(vUV-.5));gl_FragColor=vec4(.008,.08,.14,a*.34);}'
});
export function addContactShadow(group,width,length,baseY=0){
 const o=new THREE.Mesh(shadowGeo,shadowMat);o.name='waterContactShadow';o.scale.set(width,1,length);o.position.y=.018-baseY;o.renderOrder=1;group.add(o);return o;
}
const rampBody=new THREE.MeshStandardMaterial({color:0xf47d17,metalness:.18,roughness:.36});
const rampBlue=new THREE.MeshStandardMaterial({color:0x14b8da,metalness:.28,roughness:.36});
const rampGold=new THREE.MeshStandardMaterial({color:0xe9a013,metalness:.25,roughness:.3});
const rampTrim=detail(new THREE.MeshStandardMaterial({color:0x15344a,metalness:.13,roughness:.69}),'seat',.030);
const white=new THREE.MeshStandardMaterial({color:0xfff4db,emissive:0x8c6e35,emissiveIntensity:.13,roughness:.32});
const light=new THREE.MeshBasicMaterial({color:0xc9ffff});
const mint=new THREE.MeshStandardMaterial({color:0x13d5a5,metalness:.38,roughness:.24,emissive:0x0c5d40,emissiveIntensity:.28});
const pink=new THREE.MeshStandardMaterial({color:0xff3d65,metalness:.16,roughness:.35,emissive:0xbb1537,emissiveIntensity:.23});
const metal=new THREE.MeshStandardMaterial({color:0xffd85b,metalness:.65,roughness:.26});
function add(group,geo,mat,x=0,y=0,z=0){const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);group.add(o);return o}
export function makeRampVisual(style='sport'){
 const g=new THREE.Group(),panel=style==='wave'?rampBlue:style==='flight'?rampGold:rampBody;
 const length=style==='flight'?3.9:3.25,angle=style==='flight'?.51:.40;
 const base=new THREE.Group();base.rotation.x=angle;base.position.y=.64;g.add(base);
 // Floatation pontoons and sloped deck. Front edge (towards +Z) sits just at the water.
 for(const side of [-1,1]){
  const pontoon=add(g,new THREE.BoxGeometry(.37,.32,length*.88),rampTrim,side*1.47,.10,0);
  pontoon.rotation.y=side*.035;
  add(base,new THREE.BoxGeometry(.16,.29,length),panel,side*1.36,.06,0);
  add(base,new THREE.BoxGeometry(.045,.045,length*.89),light,side*1.32,.23,0);
 }
 add(base,new THREE.BoxGeometry(2.62,.21,length),panel);
 add(base,new THREE.BoxGeometry(2.46,.045,length*.87),rampTrim,0,.113,0);
 for(let i=0;i<3;i++)for(const side of [-1,1]){
  const stripe=add(base,new THREE.BoxGeometry(.94,.047,.22),white,side*.42,.16,.92-i*.85);
  stripe.rotation.y=side*.57;
 }
 for(let i=0;i<4;i++)add(base,new THREE.BoxGeometry(2.48,.018,.032),white,0,.14,-1.30+i*.83);
 // The long gold ramp grants the same previously validated longer flight time.
 return bakeMeshes(g);
}
// Navigation markers are deliberately outside the player's lateral bounds,
// and are never hazards or collectibles.
const buoyMaterials={
 red:new THREE.MeshStandardMaterial({color:0xc43c2d,roughness:.43}),
 green:new THREE.MeshStandardMaterial({color:0x278f68,roughness:.43}),
 amber:new THREE.MeshStandardMaterial({color:0xefad27,roughness:.43})
};
export function makeBuoyVisual(style='amber'){
 const g=new THREE.Group(),paint=buoyMaterials[style]||buoyMaterials.amber;
 add(g,new THREE.CylinderGeometry(.28,.50,.53,14),paint,0,.24,0);
 add(g,new THREE.CylinderGeometry(.23,.28,.22,14),white,0,.60,0);
 add(g,new THREE.CylinderGeometry(.15,.23,.33,12),paint,0,.87,0);
 add(g,new THREE.TorusGeometry(.24,.036,7,18),metal,0,1.08,0).rotation.x=Math.PI/2;
 add(g,new THREE.SphereGeometry(.10,10,7),light,0,1.19,0);
 const model=bakeMeshes(g);model.name='navigation buoy';return model;
}
export function makeBonusVisual(type){
 const g=new THREE.Group(),material=type==='heart'?pink:mint;
 const jewel=add(g,new THREE.OctahedronGeometry(.70,0),material);jewel.scale.set(1,.95,.68);
 add(g,new THREE.TorusGeometry(.78,.055,7,28),metal,0,0,0);
 const shape=new THREE.Shape();
 if(type==='heart'){
  shape.moveTo(0,-.34);shape.bezierCurveTo(-.12,-.20,-.44,.02,-.40,.23);shape.bezierCurveTo(-.37,.43,-.10,.42,0,.22);shape.bezierCurveTo(.10,.42,.37,.43,.40,.23);shape.bezierCurveTo(.44,.02,.12,-.20,0,-.34);
 }else{
  shape.moveTo(.12,.43);shape.lineTo(-.29,-.06);shape.lineTo(-.03,-.06);shape.lineTo(-.16,-.43);shape.lineTo(.32,.08);shape.lineTo(.05,.08);shape.closePath();
 }
 const signGeo=new THREE.ShapeGeometry(shape);
 add(g,signGeo,white,0,0,.51);add(g,signGeo,white,0,0,-.51).rotation.y=Math.PI;
 return bakeMeshes(g);
}
// One line-segment batch. GPU animation uses a fixed seed and never allocates per frame.
export function createRain(scene){
 const n=176,positions=new Float32Array(n*6),seeds=new Float32Array(n*2),ends=new Float32Array(n*2);
 let seed=127;const r=()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)/4294967296};
 for(let i=0;i<n;i++){
  const x=(r()-.5)*27,y=r()*12,z=-58+r()*80,s=r();
  positions.set([x,y,z,x,y,z],i*6);seeds.set([s,s],i*2);ends[i*2+1]=1;
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(positions,3));geo.setAttribute('seed',new THREE.BufferAttribute(seeds,1));geo.setAttribute('endpoint',new THREE.BufferAttribute(ends,1));
 const uniform={time:{value:0},intensity:{value:0}};
 const mat=new THREE.ShaderMaterial({uniforms:uniform,transparent:true,depthWrite:false,
 vertexShader:`attribute float seed,endpoint;uniform float time;varying float fade;void main(){vec3 p=position;float t=time*(9.+seed*4.);p.y=mod(p.y-t+12000.,12.)-endpoint*.70;p.x=mod(p.x-time*1.1+13000.,27.)-13.5;p.z+=.10*p.y;p.x+=endpoint*.13;fade=smoothstep(0.,2.,p.y)*(1.-smoothstep(9.,12.,p.y));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
 fragmentShader:'uniform float intensity;varying float fade;void main(){gl_FragColor=vec4(.78,.92,1.,intensity*fade*.29);}'
 });
 const lines=new THREE.LineSegments(geo,mat);lines.name='weatherRain';lines.frustumCulled=false;lines.visible=false;scene.add(lines);
 return {lines,update(time,intensity,reduced){const v=reduced?0:Math.max(0,Math.min(1,intensity));uniform.time.value=time%1000;uniform.intensity.value=v;lines.visible=v>.015}};
}
