import * as THREE from '../three.module.js';
import {swellGLSL} from './ocean-motion.js';

// A small off-screen camera pass containing ONLY submerged parts of the real
// 3D shark meshes. The ocean shader refracts and tints this texture. It is not
// a screen-space painted oval; the animated tail, fins and body affect the mask.
// No new physics or hazard behavior and no full-scene reflection pass.
const fallback=new THREE.DataTexture(new Uint8Array([0,0,0,0]),1,1,THREE.RGBAFormat);
fallback.needsUpdate=true;
const maskMaterial=new THREE.ShaderMaterial({
 side:THREE.DoubleSide,depthTest:true,depthWrite:true,transparent:false,
 vertexShader:`
 varying vec3 vWorld;
 varying vec3 vNormal;
 void main(){
  vec4 w=modelMatrix*vec4(position,1.);
  vWorld=w.xyz;vNormal=normalize(normalMatrix*normal);
  gl_Position=projectionMatrix*viewMatrix*w;
 }`,
 fragmentShader:`
 varying vec3 vWorld;
 varying vec3 vNormal;
 uniform float uTime,travel,wind,waveStrength;
 ${swellGLSL}
 void main(){
  // Entire exposed portion is excluded. The normal main pass draws it instead.
  float depth=-.055+oceanHeight(vWorld.xz-vec2(0.,travel),uTime,wind,waveStrength)-vWorld.y;
  if(depth<=0.)discard;
  float facing=abs(normalize(vNormal).z);
  float nearSurface=exp(-depth*.79);
  float bodyLight=.28+.64*facing;
  vec3 tint=mix(vec3(.035,.14,.20),vec3(.18,.37,.43),bodyLight)*(.66+.34*nearSurface);
  float alpha=nearSurface*(.59+.32*facing);
  gl_FragColor=vec4(tint,alpha);
 }`
});
export function createUnderwaterView(renderer,waterMat){
 const uniforms=waterMat.uniforms;
 uniforms.sharkMask={value:fallback};uniforms.sharkMaskActive={value:0};
 const supported=typeof renderer.setRenderTarget==='function'&&typeof renderer.getRenderTarget==='function'&&typeof renderer.getClearColor==='function'&&typeof renderer.setClearColor==='function'&&typeof renderer.clear==='function';
 let enabled=supported,target=null,width=0,height=0;
 const scene=new THREE.Scene(),entries=new Map(),active=new Set(),savedColor=new THREE.Color();
 const material=maskMaterial.clone();material.uniforms={uTime:uniforms.uTime||{value:0},travel:uniforms.travel||{value:0},wind:uniforms.wind||{value:.18},waveStrength:uniforms.waveStrength||{value:.68}};
 function resize(w,h,pixelRatio=1.5){
  const quality=Math.max(.65,Math.min(1,pixelRatio/1.5));
  const scale=Math.min(.46,480/Math.max(1,w,h))*quality;width=Math.max(2,Math.round(w*scale));height=Math.max(2,Math.round(h*scale));
  if(!enabled)return;
  if(!target){target=new THREE.WebGLRenderTarget(width,height,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,format:THREE.RGBAFormat,type:THREE.UnsignedByteType,depthBuffer:true,stencilBuffer:false});target.texture.generateMipmaps=false;target.texture.name='submerged shark mask'}
  else target.setSize(width,height);
  uniforms.sharkMask.value=target.texture;
 }
 function remove(o){const entry=entries.get(o);if(entry)scene.remove(entry.clone);entries.delete(o)}
 function reset(){active.clear();for(const key of entries.keys())remove(key);uniforms.sharkMaskActive.value=0}
 function getEntry(o,source){
  let entry=entries.get(o);if(entry?.source===source)return entry;
  if(entry)remove(o);
  const clone=source.clone(true),originals=[],copies=[];
  source.traverse(n=>originals.push(n));clone.traverse(n=>{copies.push(n);if(n.isMesh){n.material=material;n.castShadow=false;n.receiveShadow=false}});
  clone.matrixAutoUpdate=false;clone.name='actual submerged shark geometry';scene.add(clone);
  entry={source,clone,originals,copies};entries.set(o,entry);return entry;
 }
 function render(camera,objects,playerZ=6){
  uniforms.sharkMaskActive.value=0;
  if(!enabled||!target)return false;
  active.clear();
  for(const o of objects){
   if(o.type!=='shark'||!o.group.visible||o.surfaced>=.97)continue;
   const distance=playerZ-o.group.position.z;if(distance< -12||distance>92)continue;
   const source=o.hazardModel||o.group.getObjectByName('obstacleVisual');if(!source)continue;
   active.add(o);const entry=getEntry(o,source);
   source.updateWorldMatrix(true,false);entry.clone.matrix.copy(source.matrixWorld);entry.clone.matrixWorldNeedsUpdate=true;
   for(let i=1;i<entry.copies.length;i++){
    const a=entry.originals[i],b=entry.copies[i];b.position.copy(a.position);b.quaternion.copy(a.quaternion);b.scale.copy(a.scale);b.visible=a.visible;if(a.morphTargetInfluences&&b.morphTargetInfluences)for(let k=0;k<a.morphTargetInfluences.length;k++)b.morphTargetInfluences[k]=a.morphTargetInfluences[k];
   }
  }
  for(const key of entries.keys())if(!active.has(key))remove(key);
  if(!active.size)return false;
  // Save/restore all state touched by the off-screen pass, even on failure.
  const prior=renderer.getRenderTarget(),alpha=renderer.getClearAlpha?.()??1;renderer.getClearColor(savedColor);
  try{
   renderer.setRenderTarget(target);renderer.setClearColor(0x000000,0);renderer.clear(true,true,false);
   camera.updateMatrixWorld(true);renderer.render(scene,camera);
   uniforms.sharkMaskActive.value=1;return true;
  }catch{
   enabled=false;reset();uniforms.sharkMaskActive.value=0;uniforms.sharkMask.value=fallback;return false;
  }finally{renderer.setRenderTarget(prior);renderer.setClearColor(savedColor,alpha)}
 }
 return {resize,render,reset,get enabled(){return enabled},get size(){return {width,height}},get count(){return entries.size},scene};
}
