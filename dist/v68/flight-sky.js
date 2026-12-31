import {createAirway} from './airway.js';
import * as T from '../three.module.js';

// First request on approach. One shared texture across attempts, no decode on menu load.
let panorama;
export function prepareSky(){
 if(panorama||typeof Image==='undefined')return panorama;
 const texture=new T.TextureLoader().load(new URL('./keys-sky.webp',import.meta.url).href,
   ()=>{texture.userData.ready=true},undefined,()=>{panorama=null});
 texture.colorSpace=T.SRGBColorSpace;
 panorama=texture;return panorama;
}
const smooth=(a,b,t)=>T.MathUtils.smoothstep(t,a,b);
const skyVertex=`
 varying vec2 vUV;
 uniform float depth;
 void main(){
  vUV=uv;
  vec4 p=projectionMatrix*vec4(0.,0.,-depth,1.);
  gl_Position=vec4(position.xy*p.w,p.zw);
 }`;
const skyFragment=`
 varying vec2 vUV;
 uniform sampler2D viewMap;
 uniform vec2 crop,offset;
 uniform float opacity,loaded;
 void main(){
  vec2 p=(vUV-.5)*crop+offset;
  vec3 horizon=mix(vec3(.03,.46,.86),vec3(.006,.17,.73),smoothstep(.2,.94,vUV.y));
  horizon=mix(horizon,vec3(.88,.96,1.),exp(-pow(abs(vUV.y-.32)*8.,2.))*.65);
  vec3 sky=mix(horizon,texture2D(viewMap,p).rgb,loaded);
  gl_FragColor=vec4(sky,opacity);
  #include <colorspace_fragment>
 }`;
// 3D cumulus formations. The same sculpted puff is lit from above and left.
// View-angle falloff softens the boundary where the lobes overlap.
const cloudVertex=`
 varying vec3 vNormal,vLocal;
 varying float vFade;
 void main(){
  mat3 basis=mat3(instanceMatrix);
  vNormal=normalize(normalMatrix*basis*(normal/vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2]))));
  vLocal=position;vFade=instanceColor.r;
  gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
 }`;
const cloudFragment=`
 varying vec3 vNormal,vLocal;
 varying float vFade;
 uniform float opacity;
 void main(){
  vec3 n=normalize(vNormal);
  float fuzz=sin(vLocal.x*19.+vLocal.y*5.)*sin(vLocal.y*15.-vLocal.z*9.)*.045;
  float sun=dot(n,vec3(-.57,.79,.22))+fuzz;
  float up=clamp(.42+.43*vLocal.y+.27*sun,0.,1.);
  vec3 c=mix(vec3(.21,.46,.88),vec3(.84,.94,1.),smoothstep(.04,.77,up));
  c=mix(c,vec3(1.,.98,.92),smoothstep(.52,.96,sun));
  float rim=1.-clamp(n.z,0.,1.);
  c+=vec3(.49,.29,.12)*rim*rim*smoothstep(-.4,.74,sun);
  gl_FragColor=vec4(c,opacity*vFade*smoothstep(.04,.63,n.z+fuzz));
  #include <colorspace_fragment>
 }`;
function billow(){
 const g=new T.SphereGeometry(1,16,11),p=g.attributes.position;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  const r=1+.054*Math.sin(x*8+y*3)*Math.cos(y*7-z*2)+.025*Math.cos(z*11+x*13)*Math.cos(y*12);
  p.setXYZ(i,x*r,y*r,z*r);
 }
 g.computeVertexNormals();return g;
}

export function createAir(){
 const air=new T.Group();air.name='Over the Keys';
 const track=createAirway(air);
 const uniforms={viewMap:{value:null},loaded:{value:0},opacity:{value:0},depth:{value:70},
  crop:{value:new T.Vector2()},offset:{value:new T.Vector2()}};
 const sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms,
  vertexShader:skyVertex,fragmentShader:skyFragment,toneMapped:false,transparent:true,depthWrite:false}));
 sky.name='Keys panorama';sky.frustumCulled=false;sky.renderOrder=-6;air.add(sky);
 const shade={value:0};
 const banks=new T.InstancedMesh(billow(),new T.ShaderMaterial({uniforms:{opacity:shade},
  vertexShader:cloudVertex,fragmentShader:cloudFragment,transparent:true,depthWrite:false,toneMapped:false}),72);
 banks.name='Sunlit cloud banks';banks.frustumCulled=false;banks.renderOrder=-4;air.add(banks);
 const streaks=new T.InstancedMesh(new T.SphereGeometry(1,6,4),
  new T.MeshBasicMaterial({color:0xe7ffff,transparent:true,opacity:.58,depthWrite:false,fog:false}),40);
 streaks.frustumCulled=false;streaks.renderOrder=-2;air.add(streaks);
 const node=new T.Object3D(),alpha=new T.Color(),groups=[];
 // Precompute local transforms. During flight the banks only move and
 // change size, so there is no need to re-evaluate 72 rotations per frame.
 const heights=[-.66,.49,-.13,-.78,.74,-.38,.05,.79];
 for(let i=0;i<8;i++){
  const shape=[],lane=i%2?1:-1;
  for(let j=0;j<9;j++){
   const u=j/4-1,s=.76+.21*Math.sin(i*9.2+17*j);
   node.position.set(u*1.48,.55*(1-u*u)+.18*Math.cos(23*j+i),0);
   node.rotation.set(.05*i,.13*j,.09*lane+.16*Math.sin(j));
   node.scale.set(s*1.08,s*(.58+.29*Math.cos(u*2)),s*.88);
   node.updateMatrix();shape.push(node.matrix.clone());
  }
  groups.push({i,t:0,shape,lane});
 }
 const bankTransform=new T.Matrix4(),instance=new T.Matrix4();
 // Back to front within the same draw. Near banks drift out past the edges.
 function clouds(t,b,blend,reduced){

  for(const g of groups)g.t=(g.i*.381966+t*.091)%1;
  groups.sort((a,b)=>a.t-b.t);
  let index=0;
  for(const {i,t:f,shape,lane} of groups){
   const z=-43+f*49,depth=b.distance-z;
   const H=depth*.51,W=H*b.aspect;
   const top=heights[i];
   const horizontal=lane*(.82+.24*f+.39*f*f);
   const cx=W*horizontal,cy=b.offset+H*(top*(.8+.41*f)-.15)+(1-blend)*6;
   const r=Math.min(W*.25,H*.30)*(.65+.85*f);
   alpha.setRGB(smooth(0,.18,f)*(1-smooth(.79,.99,f)),0,0);
   bankTransform.makeScale(r,r,r).setPosition(cx,cy,z);
   for(let j=0;j<9;j++){
    instance.multiplyMatrices(bankTransform,shape[j]);instance.elements[14]+=j*.08;
    banks.setMatrixAt(index,instance);banks.setColorAt(index++,alpha);
   }
  }
  banks.instanceMatrix.needsUpdate=banks.instanceColor.needsUpdate=true;
  streaks.visible=!reduced&&blend>.62;
 }
 let lastTime=-1,lastAspect=-1,lastBlend=-1,lastQuiet=false,image=null;
 function start(){
  image=prepareSky();lastTime=-1;uniforms.loaded.value=0;
 }
 function update(time,blend,bounds,surge,reduced,x,y){
  air.visible=blend>.01;if(!air.visible)return;
  const u=uniforms,t=reduced?0:time,aspect=bounds.aspect;
  const opacity=smooth(.3,.91,blend);
  u.opacity.value=opacity;u.depth.value=bounds.distance+50;
  if(image?.userData.ready){u.viewMap.value=image;u.loaded.value=1}
  // A fixed horizon and a clear central lane in portrait and landscape.
  const cropX=Math.min(.94,Math.pow(aspect,.68)*.94),cropY=Math.min(.94,Math.pow(1/aspect,.64)*.94);
  u.crop.value.set(cropX,cropY);
  u.offset.value.set(.5+(reduced?0:.013*x/bounds.width),.345+.155*cropY+(reduced?0:.012*y/bounds.height)+.03*(1-blend));
  sky.material.transparent=opacity<1;sky.material.depthWrite=opacity===1;
  shade.value=.93*smooth(.16,.76,blend);
  if(t===lastTime&&aspect===lastAspect&&blend===lastBlend&&reduced===lastQuiet)return;
  lastTime=t;lastAspect=aspect;lastBlend=blend;lastQuiet=reduced;
  track.update(t,bounds,blend,surge,reduced,x,y);
  clouds(t,bounds,blend,reduced);
  if(!streaks.visible)return;
  // Perspective lines sweep from the vanishing point towards the rider.
  streaks.material.opacity=.29+.43*surge;
  for(let i=0;i<streaks.count;i++){
   const f=(i*.618034+t*(.4+.12*(i%4)))%1;
   const dx=(i%2?1:-1)*(1.02+.31*(i%5)/4)*bounds.aspect,dy=(((i*19)%41)/20-1)*1.46;
   const scale=(bounds.distance+3)*.51*(.59+.56*f);
   node.position.set(dx*scale,bounds.offset+dy*scale,-3);
   node.rotation.set(0,0,-Math.atan2(dx,dy));
   node.scale.set(.016+.014*surge,(.31+1.57*surge)*Math.sin(f*Math.PI),.016);
   node.updateMatrix();streaks.setMatrixAt(i,node.matrix);
  }
  streaks.instanceMatrix.needsUpdate=true;
 }
 return {air,sky,banks,streaks,start,update,track};
}
