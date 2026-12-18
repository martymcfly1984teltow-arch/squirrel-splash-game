import * as THREE from '../three.module.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
let reflection;
const seen=new WeakSet();
// Small original sky/sea environment for glossy surfaces. Three generates the
// filtered environment once; no dynamic cubemap capture or reflection camera.
export function coastalReflection(){
 if(reflection)return reflection;
 const w=256,h=128,data=new Uint8Array(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const phi=(x+.5)/w*Math.PI*2-Math.PI,theta=(y+.5)/h*Math.PI;
  const sy=-Math.cos(theta),r=Math.sin(theta),dx=Math.cos(phi)*r,dz=Math.sin(phi)*r;
  const sky=Math.max(0,sy),sea=Math.max(0,-sy),horizon=Math.exp(-Math.abs(sy)*6.5);
  const sun=Math.pow(Math.max(0,dx*-.31+sy*.56+dz*.77),18);
  const cloud=Math.max(0,Math.sin(phi*5.2+theta*3.2)*Math.cos(phi*3.1-theta*8.4))*.16*sky;
  const rgb=[.17+.28*sky+.43*horizon+.36*sun+cloud-.08*sea,.28+.30*sky+.37*horizon+.33*sun+cloud-.10*sea,.38+.39*sky+.24*horizon+.23*sun+cloud-.13*sea];
  for(let i=0;i<3;i++)data[(y*w+x)*4+i]=Math.round(clamp(rgb[i],0,1)*255);
  data[(y*w+x)*4+3]=255;
 }
 const m=new THREE.DataTexture(data,w,h,THREE.RGBAFormat);
 // The generated values represent linear radiance. Mapping is compatible with
 // Three's automatic PMREM cache for standard/physical materials.
 m.mapping=THREE.EquirectangularReflectionMapping;m.colorSpace=THREE.LinearSRGBColorSpace;
 m.minFilter=THREE.LinearFilter;m.magFilter=THREE.LinearFilter;m.generateMipmaps=false;m.name='coastal filtered material reflection';m.needsUpdate=true;reflection=m;return m;
}
export function attachPremiumReflections(root,{supported=true}={}){
 if(!supported)return 0;
 let count=0;
 root.traverse(o=>{
  if(!o.isMesh||Array.isArray(o.material))return;const m=o.material;
  if(!m?.isMeshStandardMaterial||seen.has(m))return;
  seen.add(m);
  if(m.roughness>.57&&m.metalness<.18)return;
  m.envMap=coastalReflection();m.envMapIntensity=m.metalness>.35?.78:.47;m.needsUpdate=true;count++;
 });
 return count;
}
// A gradual lighting arc within each existing 60-second stage. It never
// changes weather physics, camera, steering, the clock or collision visibility.
const palette=[
 {sun:[-14,22,10],power:2.95,fill:0xb1e5ff,fillPower:.68,ambient:1.55,near:50,far:184},
 {sun:[-20,25,5],power:3.18,fill:0x9dcfff,fillPower:.77,ambient:1.54,near:51,far:188},
 {sun:[-8,20,12],power:2.78,fill:0x9ddee7,fillPower:.85,ambient:1.67,near:47,far:177},
 {sun:[8,8,2],power:2.70,fill:0x91a9df,fillPower:1.19,ambient:1.64,near:51,far:189}
];
export function cinematicLight(stage,elapsed,weather){
 const index=clamp(Math.floor(stage)-1,0,3),p=palette[index],t=Math.max(0,elapsed-index*60);
 const q=index===3?Math.sin(t*.013):Math.sin(t*.045);
 return {sun:[p.sun[0]+q*2.7,p.sun[1]+q*(index===3?.65:1.4),p.sun[2]-q*.9],
  power:p.power*(1-.27*weather.cloud-.13*weather.rain)*(1+.045*q),
  fill:p.fill,fillPower:p.fillPower*(1+.11*weather.cloud),ambient:p.ambient+.23*weather.cloud,
  near:p.near-4*weather.rain,far:p.far-19*weather.rain};
}
