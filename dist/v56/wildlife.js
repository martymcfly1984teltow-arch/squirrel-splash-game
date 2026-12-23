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
 const baked=bakeMeshes(root,false),geom=new THREE.BufferGeometry();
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
 // One continuous glossy lower surface. A cubic rolls the two shoulders
 // into a round, horizontal tangent at the bottom, without a join at the tip.
 const profile=[];
 for(let i=0;i<=36;i++){
  const t=i/36,u=1-t;
  const r=3*u*u*t*.305+3*u*t*t*.915+t*t*t*.916;
  const y=-.765*u*u*u-3*.765*u*u*t-3*.225*u*t*t+.117*t*t*t;
  profile.push([r,y]);
 }
 profile.push([.896,.20],[.828,.244],[.59,.32],[0,.37]);
 const body=new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),64);
 const p=body.attributes.position;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),f=THREE.MathUtils.smoothstep(y,-.72,.24);
  // A soft crease below the notch opens into the two separate oak caps.
  const groove=Math.exp(-x*x/.055)*.20*f*f;
  p.setZ(i,p.getZ(i)*(.66-.18*f-groove+.17*f*x*x));
 }
 body.computeVertexNormals();
 // Close the normal seam on the front meridian of the lathe.
 const n=body.attributes.normal;
 for(let i=0;i<profile.length;i++){
  const j=i+64*profile.length;
  const v=new THREE.Vector3().fromBufferAttribute(n,i).add(new THREE.Vector3().fromBufferAttribute(n,j)).normalize();
  n.setXYZ(i,v.x,v.y,v.z);n.setXYZ(j,v.x,v.y,v.z);
 }
 addMesh(g,body,paint(0xf01830));
 for(const side of [-1,1]){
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
  oval(g,0xff8678,side*.631,-.042,.388,.044,.089,.022).rotation.z=-side*.33;
 }
 root.add(solid(g,'Two fused acorns',polished));root.rotation.x=-.19;
 return root;
}

function hatchling(){
 const root=new THREE.Group(),g=new THREE.Group();
 root.name='Baby boost turtle';
 // The carapace slopes down into the water. The neck, face and four
 // fins hinge about separate pivots, independent of the shell's pitch.
 const shell=new THREE.Group();shell.name='Shell';root.add(shell);
 shell.rotation.x=-.914;shell.position.set(0,.157,-.235);
 oval(g,0x114d48,0,0,0,.79,.90,.295);
 oval(g,0xffdb76,0,0,.05,.762,.865,.293);
 oval(g,0x084d54,0,0,.112,.699,.808,.294);
 for(let i=0;i<10;i++){
  const a=i*tau/10,o=oval(g,i%2?0x0aa68c:0x28c382,.53*Math.sin(a),.613*Math.cos(a),.272,.165,.178,.085);
  o.rotation.z=-a;
 }
 oval(g,0x085e67,0,.125,.311,.464,.553,.14);
 const path=new THREE.Shape();
 [[.064,.546],[.268,.546],[.082,.26],[.293,.26],[-.158,-.168],[-.065,.104],[-.277,.104]].forEach(([x,y],i)=>i?path.lineTo(x,y):path.moveTo(x,y));
 path.closePath();
 addMesh(g,new THREE.ExtrudeGeometry(path,{depth:.021,bevelThickness:.013,bevelSize:.042,bevelSegments:2}),paint(0x072943),0,0,.452);
 const bolt=new THREE.Mesh(new THREE.ShapeGeometry(path),new THREE.MeshBasicMaterial({color:0xffec39,side:THREE.DoubleSide,toneMapped:false}));
 bolt.name='Shell lightning';bolt.position.z=.497;shell.add(bolt,solid(g,'Carapace'));
 const head=new THREE.Group(),face=new THREE.Group(),eyes=new THREE.Group();
 head.name='Hatchling head';head.position.set(0,.30,.79);root.add(head);
 oval(face,0x67d896,0,-.045,-.265,.365,.327,.43);
 oval(face,0x67dc96,0,0,0,.544,.454,.466);
 oval(face,0xffedb5,0,-.176,.189,.434,.269,.32);
 oval(face,0x8bef9e,0,-.047,.286,.413,.18,.232);
 for(const side of [-1,1]){
  const rear=new THREE.Group(),fin=new THREE.Group();
  oval(rear,0x44bc8a,.14*side,0,-.25,.182,.093,.37).rotation.y=-side*.44;
  const foot=solid(rear,side<0?'footL':'footR');
  foot.position.set(side*.412,.016,-.68);root.add(foot);
  oval(fin,0x28aa82,.35*side,-.024,.07,.494,.112,.238).rotation.y=-side*.23;
  oval(fin,0x52d88f,.31*side,.02,.065,.462,.093,.224).rotation.y=-side*.23;
  for(let j=0;j<3;j++)oval(fin,0xb0f59b,side*(.29+.126*j),.11-j*.012,.025+j*.038,.051,.014,.053);
  const blade=solid(fin,side<0?'paddleL':'paddleR');
  blade.position.set(side*.507,.081,.19);root.add(blade);
  oval(eyes,0x176354,side*.26,.036,.34,.166,.196,.118);
  oval(eyes,0xfffae7,side*.26,.034,.365,.154,.181,.113);
  oval(eyes,0x073449,side*.254,.043,.402,.132,.16,.108);
  oval(eyes,0x091b32,side*.248,.067,.441,.112,.128,.081);
  oval(eyes,0xffffff,side*.24-.037,.118,.511,.048,.05,.023);
  oval(eyes,0xa0f9ff,side*.266+.032,.006,.492,.022,.021,.013);
  oval(face,0xff958b,side*.342,-.118,.378,.084,.046,.037);
  oval(face,0x2d7255,side*.058,-.064,.514,.017,.021,.012);
  for(let i=0;i<2;i++)oval(face,0x2bb98b,side*(.148+i*.09),.376-.035*i,.155,.05,.031,.053);
 }
 oval(face,0x27b588,0,.42,.127,.067,.032,.069);
 stroke(face,0x34362f,[[-.156,-.155,.471],[-.086,-.199,.507],[0,-.214,.511],[.086,-.199,.507],[.156,-.155,.471]],.017);
 const gaze=solid(eyes,'Shiny eyes');
 head.add(solid(face,'Smiling baby'),gaze);
 return root;
}
export function makeBonusVisual(type){
 const key=type==='heart'?'heart':'energy';
 if(!templates.has(key))templates.set(key,key==='heart'?acornHeart():hatchling());
 return templates.get(key).clone(true);
}
export function animateBonus(group,type,time,phase,reduced,water=0){
 const t=time*2.7+phase;
 if(type==='heart'){
  group.position.y=1.18+(reduced?0:.092*Math.sin(t));
  group.rotation.y=reduced?0:.30*Math.sin(t*.72);
  group.rotation.z=reduced?0:.065*Math.sin(t*.56);
  return;
 }
 group.position.y=water;
 const body=group.getObjectByName('Baby boost turtle'),head=body.getObjectByName('Hatchling head');
 const beat=reduced?0:Math.sin(t*1.65),lift=reduced?0:Math.cos(t*1.65);
 body.position.y=.045+.034*lift;
 body.rotation.set(.032*lift,reduced?0:.195*Math.sin(t*.71),.054*beat);
 for(const [suffix,side] of [['L',-1],['R',1]]){
  body.getObjectByName('paddle'+suffix).rotation.set(.105*beat,side*(.08+.68*beat),side*(.15*lift-.056));
  body.getObjectByName('foot'+suffix).rotation.set(-.26*lift,side*(.13*beat),0);
 }
 head.position.y=.323+.044*beat;
 head.rotation.set(-.20+.052*lift,reduced?0:.115*Math.sin(t),-.077*beat);
 const blink=reduced?1:1-.93*Math.pow(Math.max(0,Math.cos(1.9*time+phase)),175);
 body.getObjectByName('Shiny eyes').scale.y=blink;
 const ripple=group.getObjectByName('acornRipple');
 if(ripple){ripple.scale.set(3.55+.21*beat,1,3.8+.28*beat);ripple.position.set(0,.049,-.27)}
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
