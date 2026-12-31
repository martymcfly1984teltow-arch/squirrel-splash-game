import * as T from '../three.module.js';

// Match the scoring disc to the inner edge of the torus.
export const OPENING=1.86;
const radius=OPENING+.255;
const smooth=(a,b,t)=>T.MathUtils.smoothstep(t,a,b);
const vertex=`
 varying vec3 vN,vEye;
 varying vec2 vUV;
 void main(){
  vec4 p=modelViewMatrix*vec4(position,1.);
  vN=normalMatrix*normal;vEye=-p.xyz;vUV=uv;
  gl_Position=projectionMatrix*p;
 }`;
const fragment=`
 varying vec3 vN,vEye;
 varying vec2 vUV;
 uniform float time,flash,fade;
 void main(){
  vec3 n=normalize(vN),eye=normalize(vEye),ref=reflect(-eye,n);
  float theta=vUV.x*6.2831853;
  float sun=dot(n,normalize(vec3(-.6,.79,.42)));
  // A warm bevel, two fine polished rails and a reflection of the sky line.
  vec3 bronze=vec3(.39,.060,.005),honey=vec3(1.,.47,.012);
  float sky=smoothstep(-.4,.15,ref.y);
  vec3 metal=mix(bronze,honey,.36+.45*sun+.19*sky);
  metal=mix(metal,vec3(1.,.78,.14),.84*smoothstep(-.05,.42,ref.y));
  metal+=vec3(.76,.6,.23)*pow(max(0.,1.-abs(ref.y-.28)),16.);
  float bevel=abs(vUV.y-.25);
  metal=mix(metal,vec3(.42,.091,.008),.55*(1.-smoothstep(.004,.012,abs(bevel-.113))));
  metal+=vec3(.54,.44,.19)*(1.-smoothstep(.002,.011,abs(bevel-.132)));
  // Chamfered racing stripes travelling in opposite directions.
  float seam=abs(fract(12.*vUV.x-.5)-.5);
  metal*=1.-.53*(1.-smoothstep(.012,.036,seam));
  float lamp=smoothstep(.04,.085,seam)*(1.-smoothstep(.23,.27,seam));
  float stripe=1.-smoothstep(.016,.031,abs(bevel-.071));
  metal=mix(metal,vec3(1.,.98,.49),stripe*lamp*.86);
  float band=cos(8.*theta);
  metal+=vec3(.35,.29,.12)*smoothstep(.946,.99,band);
  float gleam=pow(max(0.,cos(2.*theta-time*1.65)),24.);
  metal+=vec3(1.,.9,.55)*gleam*(.12+pow(max(0.,n.z),12.));
  metal+=vec3(1.,.91,.73)*pow(max(0.,dot(ref,normalize(vec3(-.5,.65,.6)))),26.);
  float edge=smoothstep(.03,.33,dot(eye,n));
  metal=mix(vec3(.34,.075,.005),metal,edge);
  gl_FragColor=vec4(mix(metal,vec3(1.,1.,.64),flash*.84),fade);
  #include <colorspace_fragment>
 }`;
const glowVertex=`
 varying vec2 p;
 void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
`;
const glowFragment=`
 varying vec2 p;
 uniform float fade,flash,time;
 void main(){
  float r=length(p);
  float d=abs(r-2.115);
  float angle=atan(p.y,p.x+.00001);
  float run=cos(6.*angle-time*2.7);
  float guide=smoothstep(.07,.24,run)*(1.-smoothstep(.026,.061,abs(r-2.48)));
  float pin=pow(max(0.,cos(4.*angle+time*2.1)),24.)*exp(-abs(r-2.61)*18.);
  float a=exp(-d*(5.5-2.4*flash))*(.64+.34*flash);
  vec3 c=mix(vec3(1.,.71,.12),vec3(.36,1.,1.),smoothstep(2.36,2.44,r));
  gl_FragColor=vec4(c,fade*min(1.,a+guide*.9+pin));
 }`;
export function makeRing(){
 const ring=new T.Group();ring.name='Goldring';
 const uniforms={time:{value:0},flash:{value:0},fade:{value:1}};
 const gold=new T.Mesh(new T.TorusGeometry(radius,.255,14,80),new T.ShaderMaterial({
  uniforms,vertexShader:vertex,fragmentShader:fragment,transparent:true,depthWrite:false,toneMapped:false}));
 gold.name='Polished gold';gold.renderOrder=1;ring.add(gold);
 const glow=new T.Mesh(new T.PlaneGeometry(6.6,6.6),new T.ShaderMaterial({uniforms,
  vertexShader:glowVertex,fragmentShader:glowFragment,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
 glow.position.z=-.1;ring.add(glow);
 const shape=new T.Shape();
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4,r=i%2?.2:1;
  shape[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r);
 }
 shape.closePath();
 const stars=new T.InstancedMesh(new T.ShapeGeometry(shape),new T.MeshBasicMaterial({
  color:0xfffdee,toneMapped:false,fog:false,transparent:true,depthWrite:false}),4);
 stars.renderOrder=2;stars.frustumCulled=false;ring.add(stars);
 // Four paired turquoise arrowheads point into the actual scoring aperture.
 const chevron=new T.Shape();
 chevron.moveTo(0,-.14);chevron.lineTo(.255,.12);chevron.lineTo(.255,.26);
 chevron.lineTo(0,.039);chevron.lineTo(-.255,.26);chevron.lineTo(-.255,.12);chevron.closePath();
 const arrows=new T.InstancedMesh(new T.ShapeGeometry(chevron),new T.MeshBasicMaterial({
   color:0x46fffb,fog:false,transparent:true,depthWrite:false,toneMapped:false}),8);
 arrows.frustumCulled=false;arrows.renderOrder=2;ring.add(arrows);
 const node=new T.Object3D();
 for(let i=0;i<8;i++){
  const a=2*Math.PI*Math.floor(i/2)/4,r=2.57+.23*(i%2);
  node.position.set(Math.sin(a)*r,Math.cos(a)*r,.06);node.rotation.z=-a;
  node.updateMatrix();arrows.setMatrixAt(i,node.matrix);
 }
 function shine(time,flash,fade,reduced){
  const t=reduced?.6:time;
  arrows.material.opacity=fade*(.84+.16*Math.cos(t*7));
  arrows.rotation.z=.18*Math.sin(t*1.6);
  uniforms.time.value=t;uniforms.flash.value=flash;uniforms.fade.value=stars.material.opacity=fade;
  for(let i=0;i<4;i++){
   const a=t*.825+Math.PI*.5*i,r=.15+.21*Math.pow(.5+.5*Math.sin(t*5+i*2.7),3)+.17*flash;
   node.position.set(Math.cos(a)*radius,Math.sin(a)*radius,.245);
   node.rotation.z=.15*Math.cos(t*2+i);node.scale.set(.73*r,r,1);
   node.updateMatrix();stars.setMatrixAt(i,node.matrix);
  }
  stars.instanceMatrix.needsUpdate=true;
 }
 return {ring,shine};
}

// Keep one receding hoop alive for half a second after the crossing.
// This is visual only, the gate counter always advances on the crossing frame.
export function makeWake(parent){
 const {ring,shine}=makeRing();ring.name='Ring wake';
 const motes=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({
  color:0xffffff,fog:false,toneMapped:false,depthWrite:false,transparent:true}),28);
 const node=new T.Object3D();
 for(let i=0;i<motes.count;i++)motes.setColorAt(i,new T.Color([0xffc324,0xffed81,0xffffef][i%3]));
 motes.frustumCulled=false;motes.renderOrder=3;parent.add(ring,motes);
 let born=-1,u=0,v=0,hit=false;
 function reset(){born=-1;ring.visible=motes.visible=false}
 function cross(time,x,y,success){born=time;u=x;v=y;hit=success}
 function update(t,b,reduced){
  const f=(t-born)/(reduced?.24:.54);
  if(born<0||f>=1){reset();return}
  const fade=1-smooth(.02,hit?1:.64,f);
  ring.visible=fade>0;
  ring.position.set(u*b.width,v*b.height,reduced?0:b.distance*.46*f);
  ring.scale.setScalar(reduced?1:1+f*(hit?1.26:.46));
  shine(t,hit?1-f:0,fade,reduced);
  motes.visible=hit&&!reduced;
  if(!motes.visible)return;
  motes.position.set(u*b.width,v*b.height,0);
  for(let i=0;i<motes.count;i++){
   const a=i*2.39996323,r=radius+f*(1.9+(i%7)*.51);
   node.position.set(Math.cos(a)*r,Math.sin(a)*r-.65*f*f,f*(1+i%4));
   node.rotation.z=a-Math.PI/2;node.scale.set(.075,.24,.085).multiplyScalar(1-f*f);
   node.updateMatrix();motes.setMatrixAt(i,node.matrix);
  }
  motes.instanceMatrix.needsUpdate=true;
 }
 reset();return {ring,motes,cross,update,reset};
}
