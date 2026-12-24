import * as THREE from '../three.module.js';

// A low-resolution, throttled actual mirror of the 3D scene. The normal
// shader/sky reflection remains the quality-independent base. Only activate
// when measured frames have been fast for ~2 seconds; disable on slowdown.
// Never affects gameplay, render size or the underwater mask.
const fallback=new THREE.DataTexture(new Uint8Array([0,0,0,255]),1,1,THREE.RGBAFormat);
fallback.needsUpdate=true;
export function createWaterReflection(renderer,scene,ocean,waterMat){
 const u=waterMat.uniforms;
 u.mirrorMap={value:fallback};u.mirrorMatrix={value:new THREE.Matrix4()};u.mirrorStrength={value:0};
 const supported=Boolean(renderer.isWebGLRenderer&&renderer.setRenderTarget&&renderer.getRenderTarget&&renderer.getClearColor&&renderer.setClearColor);
 const mirror=new THREE.PerspectiveCamera(),look=new THREE.Vector3(),plane=new THREE.Plane(new THREE.Vector3(0,1,0),.055),clip=new THREE.Vector4(),q=new THREE.Vector4(),savedColor=new THREE.Color();
 const viewPlane=new THREE.Plane(),hidden=[];
 let target=null,w=1,h=1,failed=false,fast=0,slow=0,cooldown=0,tick=0,enabled=false,valid=false,passes=0;
 function resize(width,height){
  const scale=Math.min(.40,340/Math.max(1,width,height));
  w=Math.max(2,Math.round(width*scale));h=Math.max(2,Math.round(height*scale));
  if(target)target.setSize(w,h);valid=false;u.mirrorStrength.value=0;
 }
 function render(camera){
  if(!target){target=new THREE.WebGLRenderTarget(w,h,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:true,stencilBuffer:false});target.texture.generateMipmaps=false;target.texture.name='adaptive coast and craft mirror';u.mirrorMap.value=target.texture}
  camera.updateMatrixWorld(true);camera.getWorldDirection(look);
  const surface=-.055;
  mirror.position.copy(camera.position);mirror.position.y=surface*2-camera.position.y;
  look.y=-look.y;look.add(mirror.position);
  mirror.up.set(0,1,0);mirror.lookAt(look);mirror.fov=camera.fov;mirror.aspect=camera.aspect;mirror.near=camera.near;mirror.far=camera.far;
  mirror.updateProjectionMatrix();mirror.updateMatrixWorld(true);
  // Oblique near-plane clipping, so below-water geometry is not reflected.
  // X/Y/W projection rows are preserved for correct texture reprojection.
  viewPlane.copy(plane).applyMatrix4(mirror.matrixWorldInverse);
  clip.set(viewPlane.normal.x,viewPlane.normal.y,viewPlane.normal.z,viewPlane.constant);
  const p=mirror.projectionMatrix.elements;
  q.set((Math.sign(clip.x)+p[8])/p[0],(Math.sign(clip.y)+p[9])/p[5],-1,(1+p[10])/p[14]);
  const dot=clip.dot(q);if(Math.abs(dot)>.0001){clip.multiplyScalar(2/dot);p[2]=clip.x;p[6]=clip.y;p[10]=clip.z+1-.003;p[14]=clip.w;}
  mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();
  u.mirrorMatrix.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
  const prior=renderer.getRenderTarget(),alpha=renderer.getClearAlpha?.()??1;renderer.getClearColor(savedColor);
  hidden.length=0;
  scene.traverseVisible(o=>{if(o===ocean||o.isPoints||o.name==='waterContactShadow'||o.name==='acornRipple'||o.name==='sharkSurfaceWake'){hidden.push(o);o.visible=false}});
  try{
   renderer.setRenderTarget(target);renderer.setClearColor(0x82c4d2,1);renderer.clear(true,true,false);renderer.render(scene,mirror);passes++;valid=true;
  }finally{for(const o of hidden)o.visible=true;hidden.length=0;renderer.setRenderTarget(prior);renderer.setClearColor(savedColor,alpha)}
 }
 function update(camera,dt,active,reduced=false){
  if(!supported||failed||reduced||!active){u.mirrorStrength.value=0;return false}
  dt=Math.max(0,Math.min(.1,dt));cooldown=Math.max(0,cooldown-dt);
  if(dt>0&&dt<.020){fast+=dt;slow=Math.max(0,slow-dt)}
  else if(dt>.024){slow+=dt;fast=Math.max(0,fast-dt*3)}
  if(slow>.35){enabled=false;valid=false;fast=slow=0;cooldown=5;}
  if(!enabled&&cooldown===0&&fast>1.8){enabled=true;tick=0}
  if(!enabled){u.mirrorStrength.value=Math.max(0,u.mirrorStrength.value-dt*5);return false;}
  try{
   // Same maximum 12 Hz on 60, 90 and 120 Hz screens.
   tick+=dt;
   if(!valid||tick>=1/12-1e-8){
    tick=valid?Math.max(0,tick-1/12):0;
    render(camera);
   }
   u.mirrorStrength.value=valid?Math.min(1,u.mirrorStrength.value+dt*2):0;
   return valid;
  }catch{failed=true;enabled=false;valid=false;u.mirrorStrength.value=0;u.mirrorMap.value=fallback;return false}
 }
 function reset(){fast=slow=tick=0;enabled=valid=false;u.mirrorStrength.value=0}
 return {resize,update,reset,get active(){return enabled&&valid&&!failed},get passes(){return passes},get size(){return {width:w,height:h}}};
}
