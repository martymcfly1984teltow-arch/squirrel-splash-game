import * as T from '../three.module.js';

// A single draw for the storm's sculpted lobes. Thin branches are lit in
// local space only. No full-screen lightning or extra point lights.
const cloudVertex=`
 varying vec3 vNormal,vLocal;
 void main(){
  mat3 basis=mat3(instanceMatrix);
  vNormal=normalize(normalMatrix*basis*(normal/vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2]))));
  vec4 p=instanceMatrix*vec4(position,1.);
  vLocal=p.xyz;
  gl_Position=projectionMatrix*modelViewMatrix*p;
 }`;
const cloudFragment=`
 uniform float pulse;
 varying vec3 vNormal,vLocal;
 void main(){
  vec3 n=normalize(vNormal);
  float l=dot(n,normalize(vec3(-.44,.86,.27)));
  float height=.43+.28*vLocal.y+.26*l+.065*sin(vLocal.x*9.+vLocal.y*7.)*sin(vLocal.z*13.);
  vec3 c=mix(vec3(.021,.017,.081),vec3(.123,.092,.29),smoothstep(.05,.6,height));
  c=mix(c,vec3(.48,.50,.84),smoothstep(.5,.96,height));
  c+=vec3(.38,.47,.77)*pow(1.-clamp(n.z,0.,1.),2.)*smoothstep(.18,.84,height);
  float hot=exp(-2.*length(vLocal.xy+vec2(.04,.44)));
  c+=(.18+pulse)*hot*vec3(.32,.68,1.3);
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
 }`;
const arcVertex=`
 varying vec2 uv0;
 void main(){
  uv0=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`;
const arcFragment=`
 uniform float pulse;
 varying vec2 uv0;
 void main(){
  float d=abs(uv0.x*2.-1.);
  float a=pow(1.-d,2.);
  vec3 c=mix(vec3(.19,.62,1.),vec3(.94,1.,1.),smoothstep(.4,.9,a));
  gl_FragColor=vec4(c,a*(.26+.74*pulse)*uv0.y);
 }`;
function lightning(){
 const pos=[],uv=[],indices=[];
 const twig=(strength,points)=>{
  let old=pos.length/3;
  for(let i=0;i<points.length;i++){
   const [x,y]=points[i],w=(.089+.23*(1-i/points.length))*strength;
   pos.push(x-w,y,.94,x+w,y,.94);uv.push(0,strength,1,strength);
   if(i){indices.push(old,old+1,old+2,old+2,old+1,old+3);old+=2}
  }
 };
 twig(1,[[-.55,-.19],[-.92,-.65],[-.74,-.70],[-1.28,-1.13],[-1.11,-1.17],[-1.62,-1.85]]);
 twig(.6,[[-1.27,-1.13],[-1.62,-1.15],[-1.79,-1.39]]);
 twig(.9,[[.68,-.08],[1.07,-.60],[.89,-.64],[1.35,-1.07],[1.16,-1.09],[1.42,-1.63]]);
 twig(.56,[[1.31,-1.06],[1.63,-1.12],[1.73,-1.42]]);
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);return g;
}
export function makeStorm(){
 const root=new T.Group(),pulse={value:0},uniforms={pulse};
 root.name='Gewitterwolke';
 const lobes=[[0,-.12,0,1.09],[-.98,-.19,0,.68],[1.04,-.2,0,.59],[-.61,.34,-.03,.68],[.32,.42,0,.86],
  [-.29,-.34,.33,.79],[.61,-.24,.34,.64],[-1.29,-.34,.17,.42],[1.31,-.34,.19,.36],[.05,.14,.42,.52]];
 const cloud=new T.InstancedMesh(new T.SphereGeometry(1,16,11),new T.ShaderMaterial({
  uniforms,vertexShader:cloudVertex,fragmentShader:cloudFragment,toneMapped:false}),lobes.length);
 cloud.name='Storm light';
 const node=new T.Object3D();
 for(const [i,[x,y,z,s]] of lobes.entries()){
  node.position.set(x,y,z);node.scale.set(1.1*s,.84*s,.76*s);
  node.updateMatrix();cloud.setMatrixAt(i,node.matrix);
 }
 const path=new T.Shape();
 [[.1,.54],[-.54,-.42],[-.08,-.42],[-.42,-1.39],[.61,-.05],[.16,-.05],[.55,.54]].forEach(([x,y],i)=>i?path.lineTo(x,y):path.moveTo(x,y));path.closePath();
 const warning=new T.Mesh(new T.ExtrudeGeometry(path,{depth:.085,bevelEnabled:true,bevelThickness:.022,bevelSize:.034,bevelSegments:2}),
   new T.MeshBasicMaterial({color:0xffe445,toneMapped:false,fog:false}));
 warning.position.z=1.09;
 const arcs=new T.Mesh(lightning(),new T.ShaderMaterial({uniforms,vertexShader:arcVertex,fragmentShader:arcFragment,
  side:T.DoubleSide,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}));
 arcs.material.forceSinglePass=true;arcs.renderOrder=1;arcs.name='Forks';
 root.add(cloud,arcs,warning);
 // Two soft local pulses per approach. Keep the readable bolt when motion is reduced.
 function animate(remaining,index,quiet){
  const front=(remaining-.46)/.155,early=(remaining-1.42)/.21;
  pulse.value=quiet?0:Math.exp(-front*front)+.63*Math.exp(-early*early);
  arcs.visible=!quiet;
  arcs.scale.x=(index%2?-1:1)*(1+.054*pulse.value);
  warning.material.color.setRGB(1,.72+.26*pulse.value,.035+.51*pulse.value);
 }
 return {root,animate};
}
