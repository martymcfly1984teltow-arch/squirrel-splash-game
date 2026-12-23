import * as THREE from '../three.module.js';
import {bakeMeshes} from './geometry.js';
import {LOOP_RADIUS as R,LEAD_IN,KICK_LENGTH,FLIGHT_SPEED,LOOP_SECONDS,LOOP_TAKEOFF} from './special-rules.js';

// All new shapes are procedural original geometry. A single shared material and
// indexed meshes keep the special sequences reasonably inexpensive on mobile.
const TAU=Math.PI*2;
const mesh=(g,geo,mat,x=0,y=0,z=0)=>{const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);g.add(o);return o};
const matte=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.48,metalness:.08,...extra});
const redDeck=new THREE.MeshPhysicalMaterial({color:0xff1a18,emissive:0xb4030a,emissiveIntensity:.42,fog:false,metalness:.24,roughness:.29,clearcoat:1,clearcoatRoughness:.16,side:THREE.DoubleSide});
const redRail=new THREE.MeshPhysicalMaterial({color:0xfd1322,fog:false,emissive:0xde0810,emissiveIntensity:.66,metalness:.35,roughness:.28,clearcoat:.76});
const whiteArrow=new THREE.MeshStandardMaterial({color:0xfffbef,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,emissive:0xcdbeb8,emissiveIntensity:.21,roughness:.39,side:THREE.DoubleSide});
const blackDeck=matte(0x171c23,{fog:false,metalness:.25,roughness:.31,side:THREE.DoubleSide});
const redGlow=matte(0xb90e21,{metalness:.26,roughness:.29,emissive:0xd90b15,emissiveIntensity:1.04});
const darkRail=matte(0x440813,{roughness:.30,metalness:.27,emissive:0x900711,emissiveIntensity:.45});
const shadowDark=matte(0x26303b);
const clamp01=t=>Math.max(0,Math.min(1,Number(t)||0));
const smooth=t=>t*t*(3-2*t);
const SHIFT=4.2,kickRise=3.35,flightLength=FLIGHT_SPEED*(LOOP_SECONDS-LOOP_TAKEOFF);
const edgeLight=new THREE.MeshBasicMaterial({color:0xffa66c,toneMapped:false,fog:false});
const diveLight=new THREE.MeshBasicMaterial({color:0x50ffff,toneMapped:false,fog:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
const signalBlack=matte(0x0c2134,{fog:false});
export const LOOP_BOUNDS=Object.freeze({entryZ:0,exitZ:-(LEAD_IN+KICK_LENGTH+flightLength),lateralTravel:SHIFT,radius:R,trackStart:0,loopStart:.10,loopEnd:.80,trackEnd:.90,roadHalfWidth:1.65});
export const DIVE_RAMP_BOUNDS=Object.freeze({entryZ:0,exitZ:-6.4,height:2.7});
// The final ramp tangent supplies the vertical velocity for the free flight.
// Local forward points towards -Z. Mirrored entries reverse only X and yaw.

export function loopPose(t){
 t=clamp01(t);let x,y,z,pitch,yaw=0;
 if(t<.10){
  const u=t/.10;x=0;y=.04+.20*smooth(u);z=-LEAD_IN*u||0;
  pitch=Math.atan2(.2*6*u*(1-u),LEAD_IN);
 }else if(t<=.80){
  const u=(t-.10)/.70,a=u*TAU;
  // A gently banked sideways sweep opens up the circle from the front.
  // Its derivative is zero at both joins. The nose follows the 3D tangent.
  const c=Math.cos(a),s=Math.sin(a),spread=(1-c)/(1.58-c),bend=4.25;
  x=SHIFT*smooth(u)-bend*s*spread;y=.24+R*(1-c);z=-LEAD_IN-R*s;
  const dx=SHIFT*6*u*(1-u)-TAU*bend*(c*spread+.58*s*s/((1.58-c)**2));
  pitch=a;yaw=-Math.atan2(dx,R*TAU);
 }else if(t<=.90){
  const u=(t-.80)/.10;x=SHIFT;y=.24+kickRise*u*u;z=-LEAD_IN-KICK_LENGTH*u;
  pitch=TAU+Math.atan2(2*kickRise*u,KICK_LENGTH);
 }else{
  const u=(t-.90)/.10,launch=flightLength*2*kickRise/KICK_LENGTH,fall=launch+kickRise+.20;
  x=SHIFT;y=.24+kickRise+launch*u-fall*u*u;z=-LEAD_IN-KICK_LENGTH-flightLength*u;
  pitch=TAU+Math.atan2(launch-2*fall*u,flightLength)*(1-smooth(clamp01((u-.64)/.36)));
 }
 return {x,y,z,pitch,yaw,t};
}
function rampPose(t){
 const u=clamp01(t);return {x:0,y:.24+2.7*u*u,z:-6.4*u,pitch:Math.atan2(5.4*u,6.4),yaw:0};
}
export function diveRampPose(t){return rampPose(t)}
// Accelerate up the actual mesh, then follow its tangent into a ballistic
// flight. Water drag arrests the plunge underwater before the camera cuts.
export const RAMP_TIME=.34,FLIGHT_TIME=1.06,IMPACT_TIME=RAMP_TIME+FLIGHT_TIME;
const runout=6.4*1.35/RAMP_TIME*FLIGHT_TIME,up=runout*5.4/6.4,fall=up+2.94;
export const IMPACT_DISTANCE=6.4+runout;
export function divePose(seconds){
 const t=clamp01(seconds/RAMP_TIME);
 if(t<1)return rampPose(.65*t+.35*t*t);
 const u=clamp01((seconds-RAMP_TIME)/FLIGHT_TIME);
 if(seconds<=IMPACT_TIME){
  return {x:0,y:2.94+up*u-fall*u*u,z:-6.4-runout*u,pitch:Math.atan2(up-2*fall*u,runout)};
 }
 const dt=seconds-IMPACT_TIME,drag=(1-Math.exp(-4.2*dt))/4.2;
 return {x:0,y:-(2*fall-up)*drag/FLIGHT_TIME,z:-IMPACT_DISTANCE-runout*drag/FLIGHT_TIME,
  pitch:Math.atan2(up-2*fall,runout)*(1-smooth(clamp01(dt/.8)))};
}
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
 const g=new THREE.Group();g.name='Red Turbo Loop | Squirrel Splash';
 const road=sweepRoad(loopPose,.90,180,1.65,redDeck);road.name='loopRoad';g.add(road);
 for(const side of [-1,1]){
  const outer=railPath(loopPose,.90,120,side*1.56,-.055);
  const mid=railPath(loopPose,.90,120,side*1.56,.09);
  mesh(g,new THREE.TubeGeometry(outer,180,.19,7,false),redRail);mesh(g,new THREE.TubeGeometry(mid,180,.085,6,false),edgeLight);
 }
 g.add(makeArrowBatch(loopPose,[.05,.14,.20,.26,.32,.38,.44,.50,.56,.62,.68,.74,.82,.85,.882],1.46,whiteArrow));
 g.userData.bounds=LOOP_BOUNDS;
 return g;
}
export function createDiveRamp(){
 const g=new THREE.Group();g.name='Deep Dive ramp | Squirrel Splash';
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
 // The black launch stays identifiable against dark water and rain.
 // Flank it with two fixed outboard markers, clear of the flight path.
 const beacons=new THREE.Group();
 for(const side of [-1,1]){
  const x=side*2.22;
  mesh(beacons,new THREE.BoxGeometry(.32,4.24,.32),signalBlack,x,2.1,-6.18);
  mesh(beacons,new THREE.BoxGeometry(1.34,2.4,.20),signalBlack,x,4.05,-6.16);
  mesh(beacons,new THREE.BoxGeometry(1.34,.23,.27),diveLight,x,5.19,-6.16);
  mesh(beacons,new THREE.BoxGeometry(.22,2.66,.15),diveLight,x,1.48,-5.98);
  for(const y of [3.48,4.39])for(const dir of [-1,1]){
   const wing=mesh(beacons,new THREE.BoxGeometry(.77,.274,.14),diveLight,x+.248*dir,y,-5.94);
   wing.rotation.z=.74*dir;
  }
 }
 const lights=bakeMeshes(beacons);lights.name='Dive signals';g.add(lights);
 g.add(makeArrowBatch(rampPose,[.20,.43,.66,.85],1.42,diveLight));
 g.userData.bounds=DIVE_RAMP_BOUNDS;
 return g;
}

// The surface foam and the underwater funnel share the same spiral phase.
// The thin translucent layer is seen from below. Real course objects remain
// above it, without colliding with the dive field or being duplicated.
const vortexGeo=new THREE.PlaneGeometry(2,2);
const vortexBubbleGeo=new THREE.SphereGeometry(1,9,6);
const vertexShader=`varying vec2 vUV;void main(){vUV=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
export function createVortex(surface=false){
 const g=new THREE.Group();g.name=surface?'Dive splash':'Deep Dive';
 const uniforms={time:{value:0},intensity:{value:0},surface:{value:surface?1:0},opacity:{value:1}};
 const mat=new THREE.ShaderMaterial({
  uniforms,depthWrite:!surface,transparent:surface,side:THREE.DoubleSide,vertexShader,
  fragmentShader:`varying vec2 vUV;uniform float time,intensity,surface,opacity;
  void main(){
   vec2 p=(vUV-.5)*2.;float r=length(p);
   if(r>1.) discard;
   float a=atan(p.y,p.x+0.00001);
   float twist=a+time*.58-3.8*r+.12*sin(7.*r+2.*time);
   float ripples=sin(49.*r+time*3.4+1.6*sin(3.*twist));
   float wake=.5+.5*sin(5.*twist+.45*sin(9.*a-15.*r+time*5.)+.28*ripples);
   float edge=1.-smoothstep(.955,1.,r);
   float foam=smoothstep(.70,.99,wake)*smoothstep(.24,.91,r)*edge;
   float line=smoothstep(.78,.99,ripples)*(.12+.88*r)*edge;
   float crest=(1.-smoothstep(.015,.07,abs(r-.93)))*.5;
   float spray=intensity*(1.-smoothstep(.04,.31,abs(r-(1.-intensity)*.84)));
   vec3 col=mix(vec3(.006,.054,.105),vec3(.024,.46,.58),smoothstep(.02,.94,r));
   col+=vec3(.035,.18,.21)*line+vec3(.35,.52,.48)*foam+vec3(.29,.64,.67)*crest;
   col+=vec3(.57,.84,.82)*spray+vec3(.03,.13,.16)*intensity;
   float alpha=mix(1.,edge*clamp(.05+.9*foam+.65*line+.6*crest+spray,0.,1.),surface);
   gl_FragColor=vec4(col,alpha*opacity);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`
 });
 const disc=mesh(g,vortexGeo,mat);disc.name='vortexDisc';disc.scale.setScalar(8);disc.renderOrder=surface?1:-2;
 if(!surface){
  const backdrop=mesh(g,vortexGeo,new THREE.MeshBasicMaterial({color:0x062b46,fog:false}),0,-90,-110);
  backdrop.scale.set(250,101,1);
  const ceiling=mesh(g,vortexGeo,new THREE.ShaderMaterial({
   transparent:true,depthWrite:false,side:THREE.BackSide,uniforms,vertexShader,
   fragmentShader:`varying vec2 vUV;uniform float time;
   void main(){
    vec2 p=(vUV-.5)*300.;
    float wave=sin(p.x*.62+time)+sin(p.y*.82-time*.78)+sin((p.x+p.y)*.45+time*.62);
    float shimmer=smoothstep(.7,1.,cos(wave*2.7));
    float haze=smoothstep(20.,82.,length(p));
    gl_FragColor=vec4(mix(vec3(.015,.34,.43)+shimmer*vec3(.09,.24,.21),vec3(.014,.11,.21),haze),.58+.42*haze);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
  }),0,0,5);
  ceiling.name='surfaceFromBelow';ceiling.rotation.x=-Math.PI/2;ceiling.scale.setScalar(150);
 }
 const bubbles=new THREE.InstancedMesh(vortexBubbleGeo,new THREE.MeshBasicMaterial({color:0xb8effb,transparent:true,opacity:.58,depthWrite:false}),40);
 bubbles.instanceMatrix.setUsage(THREE.DynamicDrawUsage);bubbles.frustumCulled=false;g.add(bubbles);
 g.userData.vortexUniforms=uniforms;g.userData.bubbles=bubbles;
 updateVortex(g,0);
 return g;
}
const dummy=new THREE.Object3D();
export function updateVortex(vortex,time,burst=0,reduced=false,opacity=1){
 const u=vortex.userData.vortexUniforms,bubbles=vortex.userData.bubbles;
 const t=(reduced?.24:1)*time;
 u.time.value=t;u.intensity.value=burst*(reduced?.3:1);u.opacity.value=opacity;
 bubbles.material.opacity=.58*opacity;
 for(let i=0;i<bubbles.count;i++){
  const phase=(i*.618+t*.25)%1,near=i%3===0;
  const a=i*TAU/bubbles.count-.64*t+.15*Math.sin(i+2*t);
  const r=7.68-1.22*phase-(near?4.7*burst:0),size=(.07+.16*(i%7)/6)*Math.sin(Math.PI*phase);
  const depth=.18+.15*Math.sin(i+t)+burst*(near?6:1.9)*phase;
  dummy.position.set(Math.cos(a)*r,Math.sin(a)*r,depth);
  dummy.scale.set(size,size,size*.84);dummy.updateMatrix();bubbles.setMatrixAt(i,dummy.matrix);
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
 const g=new THREE.Group();g.name='Feuerqualle | Squirrel Splash';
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

const lowSphere=new THREE.SphereGeometry(1,15,10);
function ell(g,mat,x,y,z,sx,sy,sz){const o=mesh(g,lowSphere,mat,x,y,z);o.scale.set(sx,sy,sz);return o}
const ufoMetal=new THREE.MeshPhysicalMaterial({color:0x8db6ce,roughness:.26,metalness:.6,clearcoat:.75});
const ufoDark=matte(0x2b405e,{metalness:.49,roughness:.31});
const ufoLamp=new THREE.MeshBasicMaterial({color:0x7dfff2});
export function createUFO(){
 const g=new THREE.Group();g.name='UFO Easter Egg | Squirrel Splash';
 ell(g,ufoMetal,0,.06,0,1.22,.21,1.22);
 ell(g,ufoDark,0,-.10,0,.86,.21,.86);
 const dome=mesh(g,new THREE.SphereGeometry(.57,20,12,0,TAU,0,Math.PI*.55),new THREE.MeshPhysicalMaterial({color:0x8af5df,clearcoat:1,roughness:.20,metalness:.18,transparent:true,opacity:.77}),0,.13,0);dome.scale.y=.74;
 const ring=mesh(g,new THREE.TorusGeometry(1.03,.045,7,32),ufoLamp,0,.00,0);ring.rotation.x=Math.PI/2;
 const lights=new THREE.InstancedMesh(lowSphere,ufoLamp,12);
 for(let i=0;i<lights.count;i++){const a=i*TAU/lights.count;dummy.position.set(Math.cos(a)*.94,-.09,Math.sin(a)*.94);dummy.scale.set(.07,.043,.07);dummy.updateMatrix();lights.setMatrixAt(i,dummy.matrix)}
 lights.instanceMatrix.needsUpdate=true;g.add(lights);
 return g;
}
