import * as THREE from '../three.module.js';
import {addMesh,bakeMeshes,tube} from './geometry.js';

// Opaque painted details share vertex colors. Each rigid part is a single
// draw call, and the animated models share their immutable mesh buffers.
const paints=new Map(),templates=new Map();
const coat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.43,metalness:.035});
const polished=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.29,metalness:.10,emissive:0x5d0001,emissiveIntensity:.21});
const ball=new THREE.SphereGeometry(1,16,11),dot=new THREE.SphereGeometry(1,9,7);
const tau=2*Math.PI;
function paint(color){
 if(!paints.has(color))paints.set(color,new THREE.MeshBasicMaterial({color}));
 return paints.get(color);
}
function oval(g,color,x,y,z,w,h,d){
 const o=addMesh(g,w<.12?dot:ball,paint(color),x,y,z);
 o.scale.set(w,h,d);return o;
}
function stroke(g,color,path,width){
 return tube(g,paint(color),path,width,10,7);
}
function lathe(points){
 return new THREE.LatheGeometry(points.map(([x,y])=>new THREE.Vector2(x,y)),32);
}
function solid(root,name,mat=coat){
 const baked=bakeMeshes(root),geom=new THREE.BufferGeometry();
 const count=baked.children.reduce((sum,m)=>sum+m.geometry.attributes.position.count,0);
 const colors=new Float32Array(count*3),points=new Float32Array(count*3),normals=new Float32Array(count*3);
 let idx=0;
 for(const {geometry,material} of baked.children){
  const a=geometry.attributes;
  points.set(a.position.array,idx);normals.set(a.normal.array,idx);
  for(let j=0;j<a.position.count;j++,idx+=3)material.color.toArray(colors,idx);
  geometry.dispose();
 }
 for(const [key,data] of [['position',points],['normal',normals],['color',colors]])geom.setAttribute(key,new THREE.BufferAttribute(data,3));
 geom.computeBoundingSphere();
 const mesh=new THREE.Mesh(geom,mat);mesh.name=name;return mesh;
}

function acornHeart(){
 const root=new THREE.Group(),g=new THREE.Group();
 root.name='Red acorn heart';
 // The two nuts converge on one red tip. Their upper halves separate below
 // two domed oak caps, leaving a notch which reads at small screen sizes.
 const profile=[[.007,-.80,.002],[.057,-.735,.02],[.235,-.53,.145],[.39,-.29,.29],
  [.475,-.085,.385],[.493,.10,.405],[.472,.215,.435],[.37,.32,.44],[0,.37,.45]];
 for(const side of [-1,1]){
  const body=lathe(profile),p=body.attributes.position;
  for(let i=0;i<p.count;i++){
   const shift=profile[i%profile.length][2];
   p.setX(i,p.getX(i)+side*shift);p.setZ(i,p.getZ(i)*.78);
  }
  body.computeVertexNormals();
  addMesh(g,body,paint(0xf01830));
  const cap=new THREE.Group();cap.position.set(side*.435,.188,0);cap.rotation.z=-side*.20;cap.scale.z=.83;g.add(cap);
  addMesh(cap,lathe([[0,-.085],[.445,-.085],[.505,-.045],[.516,.035],[.48,.20],[.388,.335],[.23,.423],[0,.46]]),paint(0xb10721));
  const lip=addMesh(cap,new THREE.TorusGeometry(.489,.038,7,32),paint(0xff5052),0,-.04,0);
  lip.rotation.x=Math.PI/2;
  for(let row=0;row<3;row++){
   const n=[15,13,9][row],r=[.497,.45,.34][row];
   for(let j=0;j<n;j++){
    const a=tau*(j+.5*(row%2))/n;
    const bead=oval(cap,(row+j)%3?0xdd1630:0xff4146,r*Math.sin(a),.068+row*.126,r*Math.cos(a),.096,.076,.032);
    bead.rotation.order='YXZ';bead.rotation.y=a;bead.rotation.x=-.25-row*.25;
   }
  }
  stroke(cap,0x732119,[[0,.40,0],[side*.008,.50,-.006],[side*.065,.60,0]],.056);
  oval(cap,0xfda447,side*.065,.60,0,.056,.031,.056);
  oval(g,0xff8678,side*.635,-.044,.327,.048,.095,.023).rotation.z=-side*.33;
 }
 root.add(solid(g,'Two fused acorns',polished));root.rotation.x=-.19;
 return root;
}

function hatchling(){
 const root=new THREE.Group(),g=new THREE.Group();
 root.name='Baby boost turtle';
 // A pitched carapace presents the crest to the chase camera. The front
 // flippers hinge separately while the rear pair trails behind the shell.
 oval(g,0x114d48,0,.195,0,.735,.67,.324);
 oval(g,0xffd362,0,.22,.043,.70,.64,.31);
 oval(g,0x054f4b,0,.234,.112,.652,.59,.30);
 for(let i=0;i<9;i++){
  const a=i*tau/9,o=oval(g,i%2?0x0f9386:0x14b894,.48*Math.sin(a),.235+.42*Math.cos(a),.28,.144,.146,.069);
  o.rotation.z=-a;
 }
 oval(g,0x066264,0,.255,.33,.417,.447,.116);
 // Raised golden lightning with a dark bevel, visible above the scutes.
 const path=new THREE.Shape();
 [[.035,.702],[.269,.702],[.080,.383],[.302,.383],[-.158,-.145],[-.052,.207],[-.273,.207]].forEach(([x,y],i)=>i?path.lineTo(x,y):path.moveTo(x,y));
 path.closePath();
 addMesh(g,new THREE.ExtrudeGeometry(path,{depth:.021,bevelThickness:.013,bevelSize:.038,bevelSegments:2}),paint(0x07334c),0,0,.466);
 const bolt=new THREE.Mesh(new THREE.ShapeGeometry(path),new THREE.MeshBasicMaterial({color:0xffec3d,side:THREE.DoubleSide}));
 bolt.name='Shell lightning';bolt.position.z=.509;root.add(bolt);
 for(const side of [-1,1]){
  oval(g,0x50c999,side*.59,.72,-.06,.16,.265,.10).rotation.z=-side*.63;
  const fin=new THREE.Group();
  oval(fin,0x25a879,.25*side,-.125,0,.436,.196,.12).rotation.z=-side*.48;
  for(let j=0;j<3;j++)oval(fin,0x98e39c,side*(.29+.10*j),-.105-j*.055,.111,.044,.036,.014);
  const blade=solid(fin,side<0?'paddleL':'paddleR');
  blade.position.set(side*.515,-.015,.10);root.add(blade);
 }
 oval(g,0xa4db65,0,-.367,.34,.437,.39,.33);
 oval(g,0x61d49a,0,-.404,.438,.455,.379,.335);
 oval(g,0xffe6a3,0,-.567,.6,.317,.194,.182);
 for(const side of [-1,1]){
  oval(g,0xfffbea,side*.221,-.345,.687,.135,.158,.099);
  oval(g,0x103347,side*.218,-.35,.728,.107,.136,.092);
  oval(g,0xffffff,side*.215-.025,-.297,.81,.039,.043,.022);
  oval(g,0xff927e,side*.31,-.496,.66,.075,.038,.03);
  oval(g,0x1e6555,side*.065,-.515,.778,.019,.016,.009);
 }
 stroke(g,0x254338,[[-.112,-.594,.768],[0,-.635,.772],[.112,-.594,.768]],.013);
 root.add(solid(g,'Carapace and hatchling'));root.rotation.x=-.26;return root;
}
export function makeBonusVisual(type){
 const key=type==='heart'?'heart':'energy';
 if(!templates.has(key))templates.set(key,key==='heart'?acornHeart():hatchling());
 return templates.get(key).clone(true);
}
export function animateBonus(group,type,time,phase,reduced){
 const t=time*2.7+phase;
 group.position.y=1.18+(reduced?0:.092*Math.sin(t));
 group.rotation.y=reduced?0:.30*Math.sin(t*.72);
 group.rotation.z=reduced?0:.065*Math.sin(t*.56);
 if(type==='energy'&&!reduced){
  const p=.28*Math.sin(t*1.6);
  group.getObjectByName('paddleL').rotation.z=p;
  group.getObjectByName('paddleR').rotation.z=-p;
 }
}

// Two quadrature morphs form a travelling S-wave along the spine. Dorsal
// markings and belly are vertex colours on the same continuous tapered skin.
function serpentBody(){
 const geo=new THREE.BufferGeometry(),verts=[],colors=[],indices=[],sin=[],cos=[];
 const rings=60,sides=16;
 for(let i=0;i<=rings;i++){
  const t=i/rings,r=.184*(1-.95*Math.pow(t,2.7))*(1+.11*Math.cos(8*t));
  const wave=7.8*t,amp=.105+.58*Math.sin(Math.PI*t*.84);
  const height=.078+.49*Math.exp(-t*16);
  for(let j=0;j<sides;j++){
   const a=tau*j/sides,x=Math.cos(a),y=Math.sin(a);
   verts.push(x*r,height+y*r*.91,.59-2.96*t);
   sin.push(amp*Math.cos(wave),.049*Math.sin(wave),0);
   cos.push(-amp*Math.sin(wave),.049*Math.cos(wave),0);
   const patch=Math.abs((i+4)%9-4)+3.6*Math.abs(x);
   const color=y<-.36?0xd4ed6c:y<.01?0x98d335:patch<2.1?0x9aca30:patch<3.6?0x075737:0x1ba143;
   new THREE.Color(color).toArray(colors,colors.length);
   if(i<rings){
    const l=i*sides+j,h=i*sides+(j+1)%sides;
    indices.push(l,l+sides,h,h,l+sides,h+sides);
   }
  }
 }
 geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
 geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();
 geo.morphTargetsRelative=true;
 geo.morphAttributes.position=[sin,cos].map(a=>new THREE.Float32BufferAttribute(a,3));
 geo.computeBoundingSphere();
 const body=new THREE.Mesh(geo,coat);body.name='Serpentine body';return body;
}
function makeSnake(){
 const root=new THREE.Group(),face=new THREE.Group(),head=new THREE.Group();
 root.name='Green water snake';head.name='Snake head';
 oval(face,0x098847,0,.065,0,.387,.284,.426);
 oval(face,0x4ab537,0,.031,.208,.36,.225,.298);
 oval(face,0xd4ea70,0,-.099,.19,.342,.136,.324);
 stroke(face,0x183932,[[-.298,-.053,.343],[-.206,-.075,.461],[0,-.078,.515],[.206,-.075,.461],[.298,-.053,.343]],.018);
 for(const side of [-1,1]){
  oval(face,0x0b482e,side*.226,.162,.277,.145,.158,.121);
  oval(face,0xffd423,side*.228,.154,.318,.118,.128,.107);
  oval(face,0x112121,side*.219,.151,.407,.031,.10,.03);
  oval(face,0xfffee4,side*.219-.019,.198,.43,.021,.024,.014);
  oval(face,0x5dcc36,side*.212,.276,.29,.166,.057,.105).rotation.z=side*.28;
  oval(face,0x083b29,side*.089,.048,.501,.026,.034,.012);
  for(let j=0;j<3;j++)oval(face,0xa9d942,side*.35,.066-j*.04,.088-j*.08,.033,.026,.043);
 }
 const fork=new THREE.Group();
 stroke(fork,0xf33d58,[[0,0,0],[0,-.014,.14],[0,-.03,.22]],.022);
 for(const side of [-1,1])stroke(fork,0xff4063,[[0,-.03,.21],[side*.044,-.04,.28],[side*.085,-.037,.36]],.013);
 const tongue=solid(fork,'Forked tongue');tongue.position.set(0,-.075,.50);
 head.add(solid(face,'Emerald scales'),tongue);head.position.set(0,.57,.64);
 root.add(serpentBody(),head);return root;
}
export function waterSnake(){
 if(!templates.has('snake'))templates.set('snake',makeSnake());
 const model=templates.get('snake').clone(true);swimSnake(model,0,0,false);return model;
}
export function swimSnake(model,time,phase,reduced=false){
 const t=time*(reduced?1.9:4.7)+phase,s=Math.sin(t),c=Math.cos(t);
 const body=model.getObjectByName('Serpentine body'),head=model.getObjectByName('Snake head');
 body.morphTargetInfluences[0]=s;body.morphTargetInfluences[1]=c;
 head.position.set(.105*s,.57+.049*c,.64);head.rotation.set(.052*s,.20*c,-.082*s);
 const tongue=head.getObjectByName('Forked tongue');
 tongue.scale.z=reduced?.42:.18+.82*Math.pow(.5+.5*Math.sin(2.4*t),3);
}
