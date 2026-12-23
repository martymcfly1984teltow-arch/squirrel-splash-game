import * as THREE from '../three.module.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};

// Distance = player Z - shark Z. Full head above water before the danger
// is anywhere near the rider (62 world units, >2 seconds even at max boost).
// The collider remains unchanged. The dorsal fin/wake never disappear entirely
// while an upcoming shark is submerged. Sink only behind the rider or far ahead.
export function sharkSurfacePose(distance,elapsed,phase=0){
 const distanceDive=.49*smooth(62,95,distance);
 const afterPass=1-smooth(-12,-4,distance);
 const pulse=.68+.32*Math.sin(elapsed*1.2+phase);
 const dive=Math.max(distanceDive*pulse,afterPass);
 const surfaced=1-dive;
 return {y:-1.16*dive+.055*Math.sin(elapsed*3.2+phase)*surfaced,
  pitch:.13*dive*Math.cos(elapsed*1.2+phase),roll:.058*Math.sin(elapsed*3.15+phase)*(.55+.45*surfaced),
  surfaced,fullyVisible:distance>=-4&&distance<=62};
}
const wakeGeo=new THREE.PlaneGeometry(1,1);wakeGeo.rotateX(-Math.PI/2);
const wakeMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,
 vertexShader:'varying vec2 vUV;void main(){vUV=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec2 vUV;void main(){
 vec2 q=vUV-.5;
 float rear=vUV.y;
 float spread=.07+.30*rear;
 float d=abs(abs(q.x)-spread);
 float white=exp(-d*d*840.)*smoothstep(.0,.24,rear)*(1.-smoothstep(.70,1.,rear));
 float body=length(q*vec2(1.7,1.05));
 float ring=abs(body-.28);white+=exp(-ring*ring*970.)*.29;
 float a=clamp(white*.36,0.,.42)*(1.-smoothstep(.43,.5,abs(q.x)));
 gl_FragColor=vec4(.85,.96,.98,a);
 }`
});
export function createSharkWake(baseY=.15,scale=1.28){
 const mesh=new THREE.Mesh(wakeGeo,wakeMat);mesh.name='sharkSurfaceWake';
 mesh.position.set(0,(.10-baseY)/scale,-.64);mesh.scale.set(3.55,1,6.1);mesh.renderOrder=2;
 return mesh;
}
const joints=new WeakMap();
function sharkJoints(model){
 let rig=joints.get(model);
 if(!rig){
  rig={tail:model.getObjectByName('sharkTail'),left:model.getObjectByName('sharkFinL'),
   right:model.getObjectByName('sharkFinR'),jaw:model.getObjectByName('sharkJaw')};
  joints.set(model,rig);
 }
 return rig;
}
export function animateShark(model,wake,distance,elapsed,phase,baseY=.15,scale=1.28){
 const p=sharkSurfacePose(distance,elapsed,phase);
 model.position.y=p.y;model.rotation.x=p.pitch;model.rotation.z=p.roll;
 const {tail,left,right,jaw}=sharkJoints(model);
 if(tail)tail.rotation.y=(.32+.11*(1-p.surfaced))*Math.sin(elapsed*5.9+phase);
 if(jaw)jaw.rotation.x=.055+.21*Math.max(0,Math.sin(elapsed*2.7+phase))*(.4+.6*p.surfaced);
 if(left)left.rotation.z=.085*Math.sin(elapsed*4+phase);if(right)right.rotation.z=-.085*Math.sin(elapsed*4+phase);
 if(wake){
  wake.position.y=(.105-baseY)/scale;wake.scale.x=3.45+.30*p.surfaced;wake.scale.z=5.8+.65*p.surfaced;
  wake.visible=distance>=-10;
 }
 return p;
}
