import * as THREE from '../three.module.js';

// All new shapes are procedural original geometry. A single shared material and
// indexed meshes keep the special sequences reasonably inexpensive on mobile.
const TAU=Math.PI*2;
const mesh=(g,geo,mat,x=0,y=0,z=0)=>{const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);g.add(o);return o};
const matte=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.48,metalness:.08,...extra});
const redDeck=new THREE.MeshPhysicalMaterial({color:0xff2020,metalness:.24,roughness:.29,clearcoat:1,clearcoatRoughness:.16,side:THREE.DoubleSide});
const redRail=new THREE.MeshPhysicalMaterial({color:0xc01822,metalness:.35,roughness:.28,clearcoat:.76});
const whiteArrow=new THREE.MeshStandardMaterial({color:0xfffbef,emissive:0xcdbeb8,emissiveIntensity:.21,roughness:.39,side:THREE.DoubleSide});
const blackDeck=matte(0x171c23,{metalness:.25,roughness:.31,side:THREE.DoubleSide});
const redGlow=matte(0xb90e21,{metalness:.26,roughness:.29,emissive:0xd90b15,emissiveIntensity:1.04});
const darkRail=matte(0x440813,{roughness:.30,metalness:.27,emissive:0x900711,emissiveIntensity:.45});
const shadowDark=matte(0x26303b);
const clamp01=t=>Math.max(0,Math.min(1,Number(t)||0));
const smooth=t=>t*t*(3-2*t);
const R=4.4, SHIFT=4.2;
export const LOOP_BOUNDS=Object.freeze({entryZ:0,exitZ:-14,lateralTravel:SHIFT,radius:R,trackStart:0,loopStart:.10,loopEnd:.80,trackEnd:.90,roadHalfWidth:1.52});
export const DIVE_RAMP_BOUNDS=Object.freeze({entryZ:0,exitZ:-6.4,height:2.7});
function splineFlight(u){
 // Hermite segment tangent-matches launch, then flattens at the splashdown.
 const y0=1.42,y1=.04,m0=2.09,m1=0,u2=u*u,u3=u2*u;
 return {y:(2*u3-3*u2+1)*y0+(u3-2*u2+u)*m0+(-2*u3+3*u2)*y1+(u3-u2)*m1,
 dy:(6*u2-6*u)*y0+(3*u2-4*u+1)*m0+(-6*u2+6*u)*y1+(3*u2-2*u)*m1};
}
// Local forward is -Z (same as Sammy's V37 craft). Start local (0,.04,0),
// loop 10–80% with smooth lateral separation, ramp exit until 90%, then
// a free jump and water landing at (+4.2,.04,-14).
// pitch is continuous through 2PI, yaw follows the slight lateral movement.
export function loopPose(t){
 t=clamp01(t);let x,y,z,pitch,yaw=0;
 if(t<.10){
  const u=t/.10;x=0;y=.04+.20*smooth(u);z=-4*u||0;
  pitch=Math.atan2(.2*6*u*(1-u),4);
 }else if(t<=.80){
  const u=(t-.10)/.70,a=u*TAU;
  x=SHIFT*smooth(u);y=.24+R*(1-Math.cos(a));z=-4-R*Math.sin(a);
  pitch=a;yaw=-Math.atan2(SHIFT*6*u*(1-u),R*TAU);
 }else if(t<=.90){
  const u=(t-.80)/.10;x=SHIFT;y=.24+1.18*u*u;z=-4-5.3*u;
  pitch=TAU+Math.atan2(2*1.18*u,5.3);
 }else{
  const u=(t-.90)/.10,h=splineFlight(u);
  x=SHIFT;y=h.y;z=-9.3-4.7*u;pitch=TAU+Math.atan2(h.dy,4.7);
 }
 return {x,y,z,pitch,yaw,t};
}
function rampPose(t){
 const u=clamp01(t);return {x:0,y:.24+2.7*u*u,z:-6.4*u,pitch:Math.atan2(5.4*u,6.4),yaw:0};
}
export function diveRampPose(t){return rampPose(t)}
function surfacePoint(p,lateral,up,forward=0){
 // Rotate cross-section and forward direction in the same frame used by craft.
 const s=Math.sin(p.pitch),c=Math.cos(p.pitch),sy=Math.sin(p.yaw||0),cy=Math.cos(p.yaw||0);
 const xx=lateral*cy-forward*sy, zz=-lateral*sy-forward*cy;
 return new THREE.Vector3(p.x+xx,p.y+c*up-s*zz,p.z+s*up+c*zz);
}
// Sweep a rounded rectangular road along the actual gameplay path, with
// underside thickness; runway and loop are contiguous in the generated mesh.
function sweepRoad(pose,maxT,segments,halfWidth,mat){
 const profile=[[-halfWidth+.10,-.23],[halfWidth-.10,-.23],[halfWidth,-.30],[halfWidth,-.45],[halfWidth-.10,-.52],[-halfWidth+.10,-.52],[-halfWidth,-.45],[-halfWidth,-.30]];
 const pos=[],index=[],n=profile.length;
 for(let i=0;i<=segments;i++){
  const p=pose(maxT*i/segments);
  for(const [x,y] of profile)pos.push(...surfacePoint(p,x,y).toArray());
 }
 for(let i=0;i<segments;i++)for(let j=0;j<n;j++){
  const a=i*n+j,b=i*n+(j+1)%n,c=(i+1)*n+j,d=(i+1)*n+(j+1)%n;index.push(a,b,c,b,d,c);
 }
 for(let j=1;j<n-1;j++){index.push(0,j,j+1);const o=segments*n;index.push(o,o+j+1,o+j)}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setIndex(index);geo.computeVertexNormals();geo.computeBoundingSphere();
 return new THREE.Mesh(geo,mat);
}
function railPath(pose,maxT,count,x,y){
 const points=Array.from({length:count+1},(_,i)=>surfacePoint(pose(maxT*i/count),x,y));
 return new THREE.CatmullRomCurve3(points,false,'centripetal');
}
function makeArrowBatch(pose,ts,scale,mat){
 const pos=[],idx=[],points=[[-.62,-.13],[-.62,.10],[0,.66],[.62,.10],[.62,-.13],[0,.34]];
 // Arrow footprint is a wide chevron in local road X/Z, pointed forward.
 for(const t of ts){
  const p=pose(t),o=pos.length/3;
  for(const [x,z] of points)pos.push(...surfacePoint(p,x*scale,-.213,z*scale).toArray());
  idx.push(o,o+1,o+2,o,o+2,o+5,o+2,o+3,o+4,o+2,o+4,o+5);
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();return new THREE.Mesh(geo,mat);
}
export function createTurboLoop(){
 const g=new THREE.Group();g.name='Red Turbo Loop | Original V40';
 const road=sweepRoad(loopPose,.90,144,1.52,redDeck);road.name='loopRoad';g.add(road);
 for(const side of [-1,1]){
  const outer=railPath(loopPose,.90,80,side*1.43,-.055);
  const mid=railPath(loopPose,.90,80,side*1.43,.09);
  mesh(g,new THREE.TubeGeometry(outer,144,.18,7,false),redRail);mesh(g,new THREE.TubeGeometry(mid,144,.10,7,false),redDeck);
 }
 g.add(makeArrowBatch(loopPose,[.05,.14,.20,.26,.32,.38,.44,.50,.56,.62,.68,.74,.84,.885],1.36,whiteArrow));
 g.userData.bounds=LOOP_BOUNDS;
 return g;
}
export function createDiveRamp(){
 const g=new THREE.Group();g.name='Deep Dive ramp | Original V40';
 g.add(sweepRoad(rampPose,1,25,1.58,blackDeck));
 for(const side of [-1,1]){
  const rail=railPath(rampPose,1,24,side*1.47,-.025);
  const accent=railPath(rampPose,1,24,side*1.47,.10);
  mesh(g,new THREE.TubeGeometry(rail,36,.19,7,false),darkRail);
  mesh(g,new THREE.TubeGeometry(accent,36,.085,6,false),redGlow);
  mesh(g,new THREE.BoxGeometry(.37,.26,6.02),shadowDark,side*1.69,.06,-3.18);
  // Open-sided supporting struts only; no protrusions on the riding surface.
  for(const u of [.42,.78,.96]){
   const h=rampPose(u).y-.42;
   if(h>.06)mesh(g,new THREE.BoxGeometry(.16,h,.22),darkRail,side*1.43,h/2,-6.4*u);
  }
 }
 g.add(makeArrowBatch(rampPose,[.20,.43,.66,.85],1.42,redGlow));
 g.userData.bounds=DIVE_RAMP_BOUNDS;
 return g;
}

// The vortex lies in local XY, camera looking toward -Z; place well behind
// the craft and radial gameplay objects. Slow layered water patterns animate
// with one shader uniform. Bubbles are one instanced draw call on the rim.
const vortexGeo=new THREE.PlaneGeometry(2,2);
const vortexBubbleGeo=new THREE.SphereGeometry(1,9,6);
export function createVortex(){
 const g=new THREE.Group();g.name='Circular Deep Dive water vortex | Original V40';
 const uniforms={time:{value:0}};
 const mat=new THREE.ShaderMaterial({
  uniforms,depthWrite:false,side:THREE.DoubleSide,
  vertexShader:`varying vec2 vUV;void main(){vUV=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 vUV;uniform float time;
  void main(){
   vec2 p=(vUV-.5)*2.;float r=length(p);
   float a=atan(p.y,p.x);float t=time*.36;
   if(r>1.) discard;
   float ring=sin(39.*r+2.2*sin(3.*a+t-6.*r)-t*1.7);
   float spiral=.5+.5*sin(5.*a-18.*r+t);
   float foam=smoothstep(.70,.97,spiral)*smoothstep(.72,.97,r)*(1.-smoothstep(.94,1.,r));
   float bands=smoothstep(.50,.96,ring)*(.18+.82*smoothstep(.35,1.,r));
   vec3 center=vec3(.018,.19,.28),outer=vec3(.03,.54,.67);
   vec3 col=mix(center,outer,smoothstep(.0,.94,r));
   col+=vec3(.04,.18,.21)*bands+vec3(.40,.55,.49)*foam*.78;
   col=mix(col,vec3(.48,.91,.93),smoothstep(.965,.99,r)*.65);
   gl_FragColor=vec4(col,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`
 });
 const disc=mesh(g,vortexGeo,mat);disc.name='vortexDisc';disc.scale.setScalar(8);disc.renderOrder=-2;
 const rim=mesh(g,new THREE.TorusGeometry(7.86,.11,8,72),new THREE.MeshBasicMaterial({color:0x65d4e5,transparent:true,opacity:.76}));rim.position.z=.04;
 const bubbles=new THREE.InstancedMesh(vortexBubbleGeo,new THREE.MeshPhysicalMaterial({color:0xb8effb,roughness:.18,metalness:.10,transparent:true,opacity:.53,depthWrite:false}),24);
 bubbles.instanceMatrix.setUsage(THREE.DynamicDrawUsage);bubbles.frustumCulled=false;g.add(bubbles);
 g.userData.vortexUniforms=uniforms;g.userData.bubbles=bubbles;
 updateVortex(g,0);
 return g;
}
const dummy=new THREE.Object3D();
export function updateVortex(vortex,time){
 if(!vortex)return;const t=Number(time)||0, u=vortex.userData.vortexUniforms,bubbles=vortex.userData.bubbles;if(!u||!bubbles)return;
 u.time.value=t;
 for(let i=0;i<bubbles.count;i++){
  const a=i*TAU/bubbles.count-.11*t,phase=(i*1.71+t*.28)%TAU;
  const r=7.17+.37*Math.sin(phase),size=.08+.12*(.5+.5*Math.sin(phase*1.49));
  dummy.position.set(Math.cos(a)*r,Math.sin(a)*r,.13+.06*Math.sin(phase));dummy.scale.set(size,size,size*.68);dummy.updateMatrix();bubbles.setMatrixAt(i,dummy.matrix);
 }
 bubbles.instanceMatrix.needsUpdate=true;
}

// Fire jellyfish has a translucent luminous red dome, clearly visible orange
// scalloped fiery ring and six undulating red tentacles. Local XY silhouette
// is intentionally legible at a distance; origin is collection/hazard centre.
const jellyRed=new THREE.MeshPhysicalMaterial({color:0xf23929,emissive:0xf32d0d,emissiveIntensity:.46,roughness:.37,metalness:.02,transparent:true,opacity:.86,depthWrite:false,side:THREE.DoubleSide});
const jellyHot=matte(0xff9a32,{emissive:0xf95a11,emissiveIntensity:.9});
const jellyTent=matte(0xc22535,{emissive:0xc31a10,emissiveIntensity:.36});
export function createFireJellyfish(){
 const g=new THREE.Group();g.name='Feuerqualle | Original V40';
 const bell=mesh(g,new THREE.SphereGeometry(.70,18,11,0,TAU,0,Math.PI*.61),jellyRed,0,.16,0);bell.scale.set(1,.73,.68);
 const skirt=mesh(g,new THREE.TorusGeometry(.65,.075,6,26),jellyHot,0,.02,0);skirt.rotation.x=Math.PI/2;skirt.scale.set(1,.68,1);
 for(let i=0;i<7;i++){
  const a=i*TAU/7,bx=.49*Math.cos(a),bz=.34*Math.sin(a),dy=i%2?.13:0;
  const points=[new THREE.Vector3(bx,.035,bz),new THREE.Vector3(bx+.10*Math.sin(i),-.27,bz),new THREE.Vector3(bx-.11*Math.cos(i),-.58-dy,bz*.9),new THREE.Vector3(bx+.14*Math.sin(i+1),-.80-dy,bz*.84)];
  const p=new THREE.CatmullRomCurve3(points);mesh(g,new THREE.TubeGeometry(p,9,.047,5,false),i%2?jellyTent:jellyHot);
 }
 // A darkened inner glow remains visible from the same rear-facing game camera.
 const core=mesh(g,new THREE.SphereGeometry(.39,12,8),new THREE.MeshBasicMaterial({color:0xff7240,transparent:true,opacity:.45,depthWrite:false}),0,.23,0);core.scale.set(1,.62,.62);
 g.userData.radius=.85;
 return g;
}

// Tiny original alien, no gameplay attributes; place beyond lateral bounds.
const alienGreen=matte(0xa6df50),alienLime=matte(0xd0f18b),alienSuit=matte(0x224a67,{metalness:.24}),alienEye=new THREE.MeshPhysicalMaterial({color:0x17203c,roughness:.13,clearcoat:1}),alienSpark=matte(0xf6ffff,{emissive:0xcce8ff,emissiveIntensity:.18});
const lowSphere=new THREE.SphereGeometry(1,15,10);
function ell(g,mat,x,y,z,sx,sy,sz){const o=mesh(g,lowSphere,mat,x,y,z);o.scale.set(sx,sy,sz);return o}
export function createAlien(){
 const g=new THREE.Group();g.name='Alien Easter Egg | Original V40';
 ell(g,alienSuit,0,.48,0,.29,.45,.21);
 ell(g,alienGreen,0,1.02,0,.405,.41,.30);
 ell(g,alienLime,0,.82,.16,.28,.16,.17);
 for(const side of [-1,1]){
  const eye=ell(g,alienEye,side*.17,1.075,.245,.126,.159,.05);eye.rotation.z=side*-.20;
  ell(g,alienSpark,side*.155,1.13,.283,.032,.039,.015);
  ell(g,alienGreen,side*.34,.57,.01,.095,.24,.10).rotation.z=side*.51;
  ell(g,alienSuit,side*.145,.10,.045,.12,.19,.15);
  const antenna=new THREE.CatmullRomCurve3([new THREE.Vector3(side*.16,1.31,0),new THREE.Vector3(side*.23,1.48,0),new THREE.Vector3(side*.27,1.54,0)]);
  mesh(g,new THREE.TubeGeometry(antenna,7,.034,5,false),alienGreen);
  ell(g,alienLime,side*.27,1.55,0,.067,.067,.067);
 }
 const grin=new THREE.CatmullRomCurve3([new THREE.Vector3(-.084,.865,.301),new THREE.Vector3(0,.841,.323),new THREE.Vector3(.084,.865,.301)]);
 mesh(g,new THREE.TubeGeometry(grin,9,.019,5,false),alienEye);
 return g;
}
const ufoMetal=new THREE.MeshPhysicalMaterial({color:0x8db6ce,roughness:.26,metalness:.6,clearcoat:.75});
const ufoDark=matte(0x2b405e,{metalness:.49,roughness:.31});
const ufoLamp=new THREE.MeshBasicMaterial({color:0x7dfff2});
export function createUFO(){
 const g=new THREE.Group();g.name='UFO Easter Egg | Original V40';
 ell(g,ufoMetal,0,.06,0,1.22,.21,1.22);
 ell(g,ufoDark,0,-.10,0,.86,.21,.86);
 const dome=mesh(g,new THREE.SphereGeometry(.57,20,12,0,TAU,0,Math.PI*.55),new THREE.MeshPhysicalMaterial({color:0x8af5df,clearcoat:1,roughness:.20,metalness:.18,transparent:true,opacity:.77}),0,.13,0);dome.scale.y=.74;
 const ring=mesh(g,new THREE.TorusGeometry(1.03,.045,7,32),ufoLamp,0,.00,0);ring.rotation.x=Math.PI/2;
 const lights=new THREE.InstancedMesh(lowSphere,ufoLamp,12);
 for(let i=0;i<lights.count;i++){const a=i*TAU/lights.count;dummy.position.set(Math.cos(a)*.94,-.09,Math.sin(a)*.94);dummy.scale.set(.07,.043,.07);dummy.updateMatrix();lights.setMatrixAt(i,dummy.matrix)}
 lights.instanceMatrix.needsUpdate=true;g.add(lights);
 return g;
}
