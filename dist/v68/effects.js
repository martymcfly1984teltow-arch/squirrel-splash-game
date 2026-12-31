import * as THREE from '../three.module.js';

// A single fixed-size particle buffer; no allocations during a ride.
const N=290;
const colors={
 water:[.65,.96,1],foam:[.94,.99,1],boost:[.15,.88,1],gold:[1,.76,.38],
 hit:[1,.29,.12],amber:[1,.62,.22]
};
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
export function jumpPose(progress){
 const p=clamp(progress,0,1);
 // Positive pitch lifts the -Z nose, dips gently toward landing.
 return .21*Math.sin(p*2*Math.PI)+.035*Math.sin(p*Math.PI);
}
export function createRideEffects(scene){
 const pos=new Float32Array(N*3),color=new Float32Array(N*3),alpha=new Float32Array(N),size=new Float32Array(N);
 const vx=new Float32Array(N),vy=new Float32Array(N),vz=new Float32Array(N),life=new Float32Array(N),age=new Float32Array(N),gravity=new Float32Array(N);
 const geo=new THREE.BufferGeometry();
 for(const [name,arr,width] of [['position',pos,3],['aTint',color,3],['aOpacity',alpha,1],['aSize',size,1]])geo.setAttribute(name,new THREE.BufferAttribute(arr,width).setUsage(THREE.DynamicDrawUsage));
 const mat=new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,blending:THREE.NormalBlending,
  vertexShader:`attribute vec3 aTint;attribute float aOpacity,aSize;varying vec3 tint;varying float opacity;
  void main(){vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(aSize*54./max(1.,-v.z),1.,20.);tint=aTint;opacity=aOpacity;}`,
  fragmentShader:`varying vec3 tint;varying float opacity;void main(){float r=length(gl_PointCoord-.5);float a=1.-smoothstep(.11,.5,r);float light=1.-smoothstep(.0,.23,length(gl_PointCoord-vec2(.36,.35)));gl_FragColor=vec4(mix(tint,vec3(1.),light*.46),opacity*a);}`
 });
 const points=new THREE.Points(geo,mat);points.name='ride effects';points.frustumCulled=false;points.renderOrder=2;scene.add(points);
 let cursor=0,acc=0,blend=0,recoil=0,land=0,launch=0;
 let alive=0,emitted=false;
 points.visible=false;
 function emit(x,y,z,dx,dy,dz,tint,ttl=0.5,s=1,g=8){
  emitted=true;const k=cursor++%N;pos[k*3]=x;pos[k*3+1]=y;pos[k*3+2]=z;
  color.set(tint,k*3);vx[k]=dx;vy[k]=dy;vz[k]=dz;life[k]=ttl;age[k]=0;alpha[k]=1;size[k]=s;gravity[k]=g;
 }
 function trigger(kind,x,y,z,reduced=false){
  if(kind==='hit')recoil=.40;
  if(kind==='land')land=.27;
  if(kind==='launch')launch=.24;
  if(kind==='loopSplash'){
   // Separate fans peel away from the hull, leaving the rider visible.
   const n=reduced?15:58;
   for(let i=0;i<n;i++)for(const side of [-1,1]){
    const f=i/n,u=Math.random(),a=.6+1.35*u;
    emit(x+side*(.58+.28*u),y+.06,z+f*1.65-.81,side*(3.25+3.45*f),
     (reduced?.5:1)*(3.1+4.4*(1-f)+1.4*u),2.6+f*6.3,i%4?colors.foam:colors.water,
     .34+.38*u,1.9+a,18);
   }
   return;
  }
  const amount=kind==='acorn'?12:kind==='hit'?36:kind==='land'?62:kind==='surface'?15:22;
  const count=reduced?Math.ceil(amount*.45):amount;
  for(let i=0;i<count;i++){
   const a=i/count*Math.PI*2+.22*Math.random(),v=1.3+Math.random()*4.1;
   let tint=kind==='acorn'?colors.gold:kind==='hit'?(i%3===0?colors.hit:i%3===1?colors.amber:colors.foam):i%3===0?colors.water:colors.foam;
   const h=kind==='acorn'?.75:kind==='launch'?1.5:kind==='hit'?2.0:kind==='surface'?.48:kind==='land'?1.45:1.0;
   emit(x+Math.cos(a)*.35,y+.10,z+Math.sin(a)*.38,Math.cos(a)*v,h+Math.random()*(kind==='land'?4.5:3),Math.sin(a)*v+2,tint,.35+Math.random()*.45,1.3+Math.random()*(kind==='land'?2.4:1.7),kind==='acorn'?4:10);
  }
 }
 function update({dt=0,active=false,boosting=false,x=0,y=0,z=6,reduced=false}={}){
  dt=clamp(dt,0,.1);const target=active&&boosting?1:0;blend+=(target-blend)*(1-Math.exp(-dt*11));
  recoil=Math.max(0,recoil-dt);land=Math.max(0,land-dt);launch=Math.max(0,launch-dt);
  if(active&&boosting&&y<.38){
   acc+=dt*(reduced?30:82);
   while(acc>=1){acc-=1;const side=Math.random()<.5?-1:1;
    emit(x+side*(.21+Math.random()*.29),.11+Math.random()*.11,z+1.66,side*(.3+Math.random()*1.35),.45+Math.random()*1.4,8+Math.random()*7,Math.random()<.26?colors.gold:Math.random()<.55?colors.foam:colors.boost,.27+Math.random()*.29,1.3+Math.random()*1.6,4.0);
   }
  }else if(dt>0)acc=0;
  // Events may arrive between frames, including immediately before a pause.
  if(!emitted && (alive===0 || dt===0))return {blend,recoil,land,launch,alive};
  alive=0;
  for(let i=0;i<N;i++){
   if(life[i]<=0)continue;
   age[i]+=dt;life[i]-=dt;
   if(life[i]<=0){alpha[i]=0;continue}
   alive++;pos[i*3]+=vx[i]*dt;pos[i*3+1]+=vy[i]*dt;pos[i*3+2]+=vz[i]*dt;vy[i]-=gravity[i]*dt;
   if(pos[i*3+1]<.04){pos[i*3+1]=.04;vy[i]*=-.10}
   alpha[i]=Math.min(1,life[i]*4.3);
  }
  points.visible=alive>0;
  if(points.visible){
   geo.attributes.position.needsUpdate=true;
   geo.attributes.aOpacity.needsUpdate=true;
   // Size and tint are constant over the lifetime of a particle.
   if(emitted){
    geo.attributes.aSize.needsUpdate=true;
    geo.attributes.aTint.needsUpdate=true;
   }
  }
  emitted=false;
  return {blend,recoil,land,launch,alive};
 }
 function reset(){life.fill(0);alpha.fill(0);cursor=0;acc=0;blend=0;recoil=land=launch=0;alive=0;emitted=false;points.visible=false}
 return {trigger,update,reset,points};
}
