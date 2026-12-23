import * as T from '../three.module.js';

// A matched pair of air racing lanes. Geometry and buffers are allocated
// once. Both safety rails share one draw, all the flying markers another.
const trackVertex=`
 varying vec2 track;
 void main(){
  track=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`;
const trackFragment=`
 uniform float distanceFlown,boost;
 varying vec2 track;
 void main(){
  float x=track.x,h=track.y;
  float cycle=fract(9.*x-distanceFlown);
  float chevron=abs(fract(cycle*3.+abs(h-.5)*.81)-.5);
  float edge=smoothstep(.22,.38,abs(h-.5));
  vec3 indigo=vec3(.008,.045,.147);
  vec3 ice=vec3(.26,.86,1.);
  vec3 ink=mix(indigo,ice,edge);
  float dashes=(1.-smoothstep(.085,.18,chevron))*smoothstep(.25,.36,cycle);
  ink=mix(ink,mix(vec3(.05,.71,.99),vec3(1.,.62,.06),boost),dashes*(1.-edge));
  ink+=vec3(.84,.72,.48)*pow(abs(h-.5)*2.,9.);
  float a=smoothstep(.0,.24,x)*(.76+.22*edge);
  gl_FragColor=vec4(ink,a);
  #include <colorspace_fragment>
 }`;
const markerVertex=`
 varying vec3 vPaint;
 varying float shade;
 void main(){
  vPaint=color;
  vec3 n=normalize(normalMatrix*mat3(instanceMatrix)*normal);
  shade=.78+.44*dot(normalize(vec3(-.6,.7,.42)),n);
  gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
 }`;
const markerFragment=`
 varying vec3 vPaint;
 varying float shade;
 uniform float boost;
 void main(){
  vec3 c=vPaint*shade;
  if(vPaint.g>.7&&vPaint.r<.25)c=mix(vPaint,vec3(.95,1.,1.),boost*.64);
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
 }`;
// Sculpted hexagonal pylons with an enamel casing and lit timing bands.
function pylon(){
 const pos=[],rgb=[],ink=new T.Color();
 function point(y,r,j){
  const a=j*Math.PI/3;
  pos.push(Math.cos(a)*r+.085*y,y,Math.sin(a)*r);
  rgb.push(ink.r,ink.g,ink.b);
 }
 const rings=[[-1.85,.012,0x0d385b],[-.69,.238,0x00eaff],[-.58,.248,0xfffcdd],[-.52,.25,0x074175],
  [-.21,.29,0xff6314],[-.05,.30,0xf6faff],[.16,.306,0x0a3656],[.26,.28,0x2068ac],
  [.76,.22,0x52ffff],[.91,.198,0xfffcdf],[1.01,.18,0xff6008],[1.53,.095,0x3cffff],[1.68,.016,0xffffff]];
 for(let i=1;i<rings.length;i++){
  const [a,r,c]=rings[i-1],[b,s]=rings[i];ink.set(c);
  for(let j=0;j<6;j++){
   point(a,r,j);point(b,s,j);point(b,s,j+1);
   point(a,r,j);point(b,s,j+1);point(a,r,j+1);
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.computeVertexNormals();
 return g;
}
export function createAirway(air){
 const boost={value:0},distanceFlown={value:0};
 const markers=new T.InstancedMesh(pylon(),new T.ShaderMaterial({vertexShader:markerVertex,
  fragmentShader:markerFragment,uniforms:{boost},vertexColors:true,toneMapped:false}),14);
 markers.name='Air race beacons';markers.frustumCulled=false;
 markers.instanceMatrix.setUsage(T.DynamicDrawUsage);
 const steps=48,vertices=new T.BufferAttribute(new Float32Array(2*(steps+1)*6),3);
 vertices.setUsage(T.DynamicDrawUsage);
 const indices=[],uv=[];
 for(let side=0;side<2;side++)for(let i=0;i<=steps;i++){
  const j=(side*(steps+1)+i)*2;
  uv.push(i/steps,0,i/steps,1);
  if(i<steps)indices.push(j,j+1,j+2,j+2,j+1,j+3);
 }
 const geo=new T.BufferGeometry();geo.setIndex(indices);geo.setAttribute('position',vertices);geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 const rails=new T.Mesh(geo,new T.ShaderMaterial({vertexShader:trackVertex,fragmentShader:trackFragment,
  uniforms:{boost,distanceFlown},side:T.DoubleSide,transparent:true,depthWrite:false,toneMapped:false}));
 rails.material.forceSinglePass=true;rails.frustumCulled=false;rails.renderOrder=-3;rails.name='Light rails';
 air.add(rails,markers);
 const node=new T.Object3D(),v=new T.Vector3();
 let b,clock,bend,bank;
 // The track follows a gentle S-curve out to the screen margins. A change
 // of aspect rebuilds the same course in place, keeping the centre clear.
 function at(f,side){
  const z=-45+f*51,H=(b.distance-z)*.509525;
  const arc=Math.sin(clock*.39+f*4.4);
  const x=side*(.62+.31*f+.43*f*f*f)+(.095*arc+.04*bend)*(1-f);
  const y=-.074-.64*f*f+side*(.174*Math.sin(clock*.57+4.4*f)+.09*bank)*(.52+.48*f);
  return v.set(x*H*b.aspect,b.offset+y*H,z);
 }
 function update(time,bounds,blend,thrust,quiet,x,y){
  rails.visible=markers.visible=blend>.87;
  if(!rails.visible)return;
  b=bounds;clock=quiet?0:time;bend=quiet?0:x/b.width;bank=quiet?0:y/b.height;
  boost.value=quiet?0:Math.min(1,thrust);
  distanceFlown.value=(clock*1.94)%1;
  let j=0;
  const size=Math.min(1.0,b.distance*.045);
  for(let sign=-1;sign<=1;sign+=2){
   for(let i=0;i<=steps;i++){
    const f=i/steps,{x,y,z}=at(f,sign),width=(.155+.315*f)*size;
    vertices.setXYZ(j++,x,y-width,z);vertices.setXYZ(j++,x,y+width,z);
   }
   for(let i=0;i<7;i++){
    const f=(i/7+clock*.21555)%1;
    node.position.copy(at(f,sign));
    node.rotation.set(.24,.47*sign,-.22*sign+.12*Math.sin(clock*.37+f*3.9));
    const s=T.MathUtils.smoothstep(f,0,.24)*size*(1+.29*(i%3===0));
    node.scale.setScalar(Math.max(.0001,s));
    node.updateMatrix();markers.setMatrixAt((sign===1?7:0)+i,node.matrix);
   }
  }
  vertices.needsUpdate=markers.instanceMatrix.needsUpdate=true;
 }
 return {update,rails,markers};
}

// Twin continuous exhaust ribbons. The near-white core stays anchored to
// each nozzle while the ribbon tip curls away from a bank.
const trailVertex=`
 varying vec2 st;
 uniform float tick,boost,bank;
 void main(){
  st=uv;
  vec3 p=position;
  float t=uv.y;
  p.z+=t*(1.9+2.55*boost);
  p.y-=t*(1.1+boost*1.24)+t*t*(.4+boost*1.1);
  p.x+=sign(position.x)*t*.39+t*t*(bank*1.6+.079*sin(16.*t-14.*tick));
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`;
const trailFragment=`
 varying vec2 st;
 uniform float tick,boost;
 void main(){
  float u=abs(2.*st.x-1.);
  float v=st.y;
  float taper=1.-v*.73;
  float core=(1.-smoothstep(.01,.43*taper,u))*(1.-v);
  float glow=pow(1.-u,2.)*(1.-v*v);
  vec3 c=mix(vec3(1.,.24,.014),vec3(.032,.83,1.),smoothstep(.05,.68,boost));
  c=mix(c,vec3(1.,1.,.88),core);
  float wave=.87+.13*cos(26.*v-13.*tick);
  gl_FragColor=vec4(c,min(1.,wave*(core+glow*.84)));
 }`;
export function makeTrails(){
 const g=new T.BufferGeometry(),p=[],uv=[],ix=[];
 for(const sign of [-1,1]){
  for(let i=0;i<=16;i++){
   const k=p.length/3;
   for(const h of [-1,1]){p.push(sign*1.095+.58*h,.455,1.26);uv.push((h+1)*.5,i/16)}
   if(i<16)ix.push(k,k+1,k+2,k+2,k+1,k+3);
  }
 }
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);
 const uniforms={tick:{value:0},boost:{value:0},bank:{value:0}};
 const trail=new T.Mesh(g,new T.ShaderMaterial({vertexShader:trailVertex,fragmentShader:trailFragment,uniforms,
  side:T.DoubleSide,toneMapped:false,transparent:true,depthWrite:false}));
 trail.name='Twin exhaust';trail.frustumCulled=false;trail.material.forceSinglePass=true;
 return trail;
}
