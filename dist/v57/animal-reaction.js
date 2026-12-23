// Water collisions, in world space. A normal reaction never owns the input,
// hitbox, invulnerability or course clock. A last hit runs on its own clock.
import * as T from '../three.module.js';
const {sin,cos,PI,max,min}=Math;
const tau=2*PI,clamp=x=>max(0,min(1,x)),lerp=(a,b,t)=>a+(b-a)*t;
const ease=(t,a,b)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)};
const pulse=(t,a,b,c,d)=>ease(t,a,b)*(1-ease(t,c,d));
const timings={shark:[1.04,3.54],alligator:[1.08,3.12],snake:[1.72,4.12],eagle:[1.02,3.68]};
export const reactsTo=kind=>Object.hasOwn(timings,kind);
const neutral={x:0,y:0,z:0,turn:0,tip:0,roll:0,size:1,release:0,glance:0,
 skiX:0,skiY:0,yaw:0,bank:0,pitch:0};
function batch(parent,geometry,count,color,name){
 const material=new T.MeshBasicMaterial({color,toneMapped:false,side:T.DoubleSide});
 const mesh=new T.InstancedMesh(geometry,material,count);
 mesh.name=name;mesh.frustumCulled=false;mesh.visible=false;
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);parent.add(mesh);return mesh;
}
// The star and foam buffers are shared by all impacts and reused on retries.
function makeSpray(root){
 const point=new T.Object3D(),shape=new T.Shape();
 for(let i=0;i<10;i++){
  const r=i%2?.46:1,a=PI/2+i*PI/5;
  if(i)shape.lineTo(cos(a)*r,sin(a)*r);else shape.moveTo(0,1);
 }
 shape.closePath();
 const stars=batch(root,new T.ShapeGeometry(shape),9,0xffffff,'Contact stars');
 const foam=batch(root,new T.SphereGeometry(1,7,5),84,0xffffff,'Foam crown');
 for(let i=0;i<9;i++)stars.setColorAt(i,new T.Color(i%3?0xffde37:0xff9f24));
 for(let i=0;i<84;i++)foam.setColorAt(i,new T.Color(i%4?0xf5ffff:0x96edff));
 function burst(u,x,y,z,scale){
  stars.visible=u>0&&u<1;
  if(!stars.visible)return;
  for(let i=0;i<9;i++){
   const a=tau*i/9+u*.44,r=scale*(.48+1.94*(1-(1-u)**3));
   point.position.set(x+cos(a)*r,y+sin(a)*r*.69+1.3*u-1.6*u*u,z+.6*sin(i*7)+u);
   point.rotation.set(-.42,.22*sin(a),i+u*5);
   point.scale.setScalar(scale*(.16+.058*(i%3))*sin(PI*Math.sqrt(u)));
   point.updateMatrix();stars.setMatrixAt(i,point.matrix);
  }
  stars.instanceMatrix.needsUpdate=true;
 }
 function splash(u,x,z,scale){
  foam.visible=u>0&&u<1;
  if(!foam.visible)return;
  for(let i=0;i<84;i++){
   const a=i*2.39996,drop=i>=54,f=drop?min(1,u*(1.3+.36*cos(i*27))):u;
   const r=(drop?.65+2.6*f:1+2.8*u+.14*sin(i*23))*scale;
   const y=drop?4*f*(1-f)*(.85+1.75*(.5+.5*cos(i*73)))*scale:.04*sin(a*8+9*f);
   point.position.set(x+r*cos(a),.12+y,z+r*sin(a));
   const b=scale*(1-f*f)*(.75+.2*sin(i*47));
   point.rotation.set(0,-a,drop?-.85*(1-f):0);
   if(drop)point.scale.set(.088*b,(.35-.27*f)*b,.09*b);
   else point.scale.set(.195*b,.092*b,.37*b);
   point.updateMatrix();foam.setMatrixAt(i,point.matrix);
  }
  foam.instanceMatrix.needsUpdate=true;
 }
 return {burst,splash};
}

// A travelling helix grows from the water to the handlebars or around the
// hull. Parallel-transport the cross sections so the yellow belly follows
// the bends instead of rolling over at the top of each loop.
function makeCoil(root){
 const n=80,m=12,geo=new T.BufferGeometry(),indices=[];
 const array=()=>new T.BufferAttribute(new Float32Array((n+1)*m*3),3);
 const pos=array(),normal=array(),tint=array(),color=new T.Color();
 for(let i=0;i<=n;i++)for(let j=0;j<m;j++){
  const k=i*m+j,h=i*m+(j+1)%m;
  if(i<n)indices.push(k,h,k+m,h,h+m,k+m);
  const c=cos(tau*j/m);
  color.set(c<-.35?0xdef572:c<.01?0x95d332:(i%8<3&&c>.72)?0x9aca30:(i%8<5&&c>.41)?0x08703b:0x20ae48);
  tint.setXYZ(k,color.r,color.g,color.b);
 }
 geo.setAttribute('position',pos);geo.setAttribute('normal',normal);geo.setAttribute('color',tint);
 geo.setIndex(indices);pos.setUsage(T.DynamicDrawUsage);normal.setUsage(T.DynamicDrawUsage);
 const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.4,side:T.DoubleSide}));
 mesh.name='Snake coils';mesh.visible=false;mesh.frustumCulled=false;root.add(mesh);
 const centers=Array.from({length:n+1},()=>new T.Vector3()),tangent=new T.Vector3();
 const up=new T.Vector3(),across=new T.Vector3(),out=new T.Vector3(),yawAxis=new T.Vector3(0,1,0);
 function wind(t,side,p,fatal,model){
  const reach=ease(t,0,.24),wrap=ease(t,.08,.51),escape=fatal?0:ease(t,.52,.79);
  const sink=fatal?ease(t,.51,.73):ease(t,.76,.9);
  const loops=fatal?2.16:1.04;
  const radius=fatal?1.41-.19*wrap:.55;
  const arc=(1-escape)*wrap*loops*tau;
  const dx=side*(fatal?1.62:1.22),dz=fatal?-.65:-1.55;
  for(let i=0;i<=n;i++){
   const u=i/n,neck=ease(u,.78,1),v=min(1,u/.8),a=arc*(v-1);
   const r=radius*(.86+.14*v)+.08*sin(4*PI*u+10*t);
   const x=side*r*cos(a),z=r*sin(a)*(fatal?1.58:1.22);
   const y=(fatal?.27+1.52*v:.24+.99*ease(v,0,.45))+(fatal?.89:1.08)*neck;
   const c=centers[i].set(x+(fatal?0:-.04),y,z+(fatal?.06:-1.03));
   c.x+=side*(fatal?.15:.11)*neck;c.z+=.38*neck;
   c.applyAxisAngle(yawAxis,p.yaw);
   c.x=lerp(dx+.39*side*sin(8*u-7*t),c.x,wrap);
   c.y=lerp(.05+(.55+1.92*reach)*u**2,c.y,wrap);
   c.z=lerp(dz-1.55*(1-u),c.z,wrap);
   c.x=lerp(c.x,side*(3.25+.32*sin(7*u+12*t)),escape);
   c.y=lerp(c.y,.15+1.26*u+.52*sin(u*tau+12*t),escape)+.46*sin(escape*PI)-sink*3.65;
   c.z=lerp(c.z,2.14*(u-.5),escape);
  }
  up.set(0,1,0);
  for(let i=0;i<=n;i++){
   const c=centers[i];tangent.subVectors(centers[min(n,i+1)],centers[max(0,i-1)]).normalize();
   if(Math.abs(up.dot(tangent))>.999)up.set(1,0,0);
   across.crossVectors(tangent,up).normalize();up.crossVectors(across,tangent).normalize();
   const r=(fatal?.24:.156)*(.17+.83*ease(i,0,20))*(1+.07*sin(i*.36));
   for(let j=0;j<m;j++){
    const a=tau*j/m,k=i*m+j;out.copy(up).multiplyScalar(cos(a)).addScaledVector(across,sin(a));
    pos.setXYZ(k,c.x+out.x*r,c.y+out.y*r,c.z+out.z*r);normal.setXYZ(k,out.x,out.y,out.z);
   }
  }
  normal.needsUpdate=pos.needsUpdate=true;mesh.visible=sink<1;
  model.position.copy(centers[n]);model.scale.setScalar(fatal?1.51:1.37);
  model.rotation.set(.16*sin(17*t),-side*(.56+.52*reach-.81*escape),-.13*side*sin(22*t));
  model.getObjectByName('Forked tongue').scale.z=.45+.55*sin(31*t)**2;
 }
 return {mesh,wind};
}

// Use the separate parts of the low-detail player if its mobile mesh has
// not arrived yet. The course never reads these temporary render matrices.
const move=new T.Matrix4(),pivot=new T.Matrix4(),angle=new T.Euler();
export function fallbackPose(player,p){
 const {ski,rider,head,tail}=player;
 for(const part of [ski,rider,head,tail]){
  part.matrixAutoUpdate=!p;
  part.updateMatrix();
  if(!p)continue;
  if(part===ski){
   move.makeRotationFromEuler(angle.set(p.pitch,p.yaw,p.bank));
   move.setPosition(p.skiX,p.skiY,0);
  }else{
   if(part===head&&p.glance)part.matrix.multiply(pivot.makeRotationY(p.glance));
   move.makeRotationFromEuler(angle.set(p.tip,p.turn,p.roll));
   move.multiply(pivot.makeScale(p.size,p.size,p.size));
   move.setPosition(p.x,p.y+1.12,p.z);move.multiply(pivot.makeTranslation(0,-1.12,0));
  }
  part.matrix.premultiply(move);
 }
}

export function createAnimalReaction(scene,fx,onSplash=()=>{}){
 const root=new T.Group();root.name='Wildlife contact';root.visible=false;scene.add(root);
 const pose={...neutral},target=new T.Vector3(),view=new T.Vector3(),aim=new T.Quaternion(),rig=new T.Object3D();
 let spray,coil,shadow,actor,jaw,tail,wingL,wingR,face;
 let kind='',elapsed=0,duration=0,side=1,last=false,reduced=false,finished=false;
 function reset(){
  if(actor)actor.removeFromParent();
  actor=jaw=tail=wingL=wingR=face=null;
  if(coil)coil.mesh.visible=false;
  if(shadow)shadow.visible=false;
  root.visible=false;kind='';finished=last=false;elapsed=0;
  Object.assign(pose,neutral);
 }
 function begin(type,model,x,dir,fatal,quiet=false){
  reset();
  if(!model||!reactsTo(type))return false;
  kind=type;last=fatal;side=dir<0?-1:1;reduced=quiet;
  duration=timings[kind][Number(last)]*(quiet?.64:1);
  root.visible=true;root.position.set(x,0,6);spray??=makeSpray(root);
  if(kind==='snake'){
   coil??=makeCoil(root);actor=model.getObjectByName('Snake head');
  }else if(kind==='eagle'){
   // The live bird still owns its warning, targeting and escape path.
   actor=model.clone(true);model.visible=false;
   wingL=actor.getObjectByName('Left wing');wingR=actor.getObjectByName('Right wing');
   face=actor.getObjectByName('Eaglet face');
  }else{
   actor=model;
   jaw=actor.getObjectByName(kind+'Jaw');tail=actor.getObjectByName(kind+'Tail');
   if(kind==='shark'&&last&&!shadow){
    shadow=new T.Mesh(new T.CircleGeometry(1,36),new T.MeshBasicMaterial({color:0x03253d,transparent:true,opacity:.56,depthWrite:false,side:T.DoubleSide}));
    shadow.rotation.x=-PI/2;shadow.name='Shark shadow';root.add(shadow);
   }
  }
  actor.visible=true;root.add(actor);paint(x);
  return true;
 }
 function step(dt,x){
  if(!kind||finished)return '';
  const old=elapsed/duration;
  elapsed=min(duration,elapsed+dt);
  const t=elapsed/duration,at=last?(kind==='eagle'?.59:kind==='snake'?.651:kind==='shark'?.56:.4):kind==='snake'?.785:.22;
  if(old<at&&t>=at&&(last||kind!=='eagle')){
   onSplash();
   const dx=last?0:side*(kind==='snake'?3.26:kind==='eagle'?0:1.55);
   fx.trigger(last?'land':'surface',x+dx,.16,6,reduced);
   if(last&&!reduced)fx.trigger('land',x,.57,6,false);
  }
  paint(x);
  if(elapsed+1e-8>=duration){
   if(last){finished=true;return 'finish'}
   reset();return 'recover';
  }
  return last&&old<.74&&t>=.74?'title':'';
 }
 function paint(x){
  const t=elapsed/duration,s=side,p=Object.assign(pose,neutral),motion=reduced?.26:1;
  root.position.x=x;
  const back=ease(t,.54,1);
  const recoil=pulse(t,0,.18,.24,.68),shake=sin(17*t)*(1-back);
  let burst=t/.52,splash=t/.84,foamX=0,size=1,starsY=2.49;
  if(!last){
   p.glance=-s*1.72*pulse(t,.02,.23,.31,.78);
   p.roll=-s*(.23*recoil+.13*shake);p.tip=.24*recoil;
   p.bank=s*(.22*recoil-.1*shake);p.pitch=.13*recoil;
   p.skiY=.15*recoil;p.y=p.skiY;p.release=.46*recoil;
  }
  if(kind==='shark'){
   if(last){
    const out=ease(t,.13,.35),bite=ease(t,.35,.47),fall=ease(t,.45,.62);
    shadow.visible=t<.39;shadow.position.set(0,.09,-.72);shadow.scale.set(1.26+2.44*out,3.7,1);
    shadow.material.opacity=.62*pulse(t,0,.13,.22,.38);
    actor.position.set(s*.29*(1-out),-2.85+4.45*out-5.3*fall,-3.39+1.76*bite-.86*fall);
    actor.rotation.set(-.38+.19*out+.96*fall,.035*s,.1*s*sin(t*13));
    actor.scale.setScalar(1.16+.48*out);
    if(jaw)jaw.rotation.x=.1+.83*out-.89*bite;
    p.glance=-s*2.73*pulse(t,0,.17,.22,.36);
    p.release=ease(t,.2,.34);p.tip=.35*sin(PI*bite);
    p.y=1.29*pulse(t,.22,.39,.39,.56)-4.5*fall;
    p.z=-1.42*ease(t,.298,.42);p.size=1-.999*ease(t,.356,.437);
    p.yaw=-s*.85*ease(t,.35,.74);p.skiX=s*.56*fall;
    p.pitch=.36*pulse(t,.3,.49,.5,.66);p.bank=s*.32*sin(8*PI*fall)*(1-fall);
    burst=(t-.36)/.2;splash=(t-.49)/.51;size=1.24;
   }else{
    const dive=ease(t,.31,.78);
    actor.position.set(s*(.55+1.55*ease(t,0,.39)+1.2*dive),.16+.65*recoil-2.5*dive,-2+5.25*t);
    actor.rotation.set(-.18*recoil+.92*dive,-s*(.25+.63*recoil),s*.25*sin(8*t));actor.scale.setScalar(1.3);
    if(jaw)jaw.rotation.x=.42*(1-ease(t,.11,.29));foamX=s*1.76;splash=(t-.24)/.76;
   }
  }else if(kind==='alligator'){
   const rise=last?ease(t,0,.236):ease(t,0,.17);
   const snap=last?ease(t,.25,.35):ease(t,.15,.25);
   const drop=last?ease(t,.26,.45):ease(t,.31,.77);
   actor.position.set(last?0:s*(.58+1.62*drop),.11+rise*1.08-(last?1.25:3.15)*drop,-2.16+(last?1.49:4.15)*drop);
   actor.rotation.set(-.65*rise+(last?.68:.97)*drop,s*(last?-.07*drop:-.25+.93*drop),s*(last?.075*sin(17*t):1.24*drop));
   actor.scale.setScalar(1.24+(last?.20:.13)*rise);
   if(jaw)jaw.rotation.x=.09+.82*rise-.86*snap;
   if(last){
    p.glance=s*1.39*pulse(t,0,.18,.19,.3);
    p.skiY=p.y=.38*rise-4.1*drop;p.pitch=p.tip=.42*rise-.9*drop;
    p.roll=p.bank=s*.44*drop;p.release=drop;
    burst=(t-.24)/.31;starsY=1.54;splash=(t-.29)/.65;size=1.18;
   }else{
    p.roll=-s*.49*recoil;p.tip=.43*recoil;p.bank=-s*.24*recoil;
    p.release=.8*recoil;burst=(t-.12)/.5;splash=(t-.15)/.85;foamX=s*.66;
   }
  }else if(kind==='snake'){
   if(last){
    const dive=ease(t,.51,.73);
    p.glance=-s*2.47*pulse(t,0,.16,.18,.36);p.release=dive;
    p.y=p.skiY=-4.53*dive;p.bank=p.roll=s*(.12*sin(26*t)+.41*dive);
    p.yaw=p.turn=-s*.46*ease(t,.13,.4);
    burst=-1;splash=(t-.588)/.412;size=1.26;
   }else{
    const catchBar=pulse(t,0,.31,.43,.69),kick=pulse(t,.47,.63,.66,.97);
    p.yaw=p.turn=-s*(.98*catchBar-.32*kick);
    p.bank=p.roll=s*(.13*catchBar+.46*kick-.14*pulse(t,.73,.81,.82,.97));
    p.glance=-s*(.47*catchBar+1.24*kick);p.z=.24*kick;p.x=-s*.32*kick;
    p.tip=.36*kick;p.pitch=.27*kick;p.skiY=p.y=.28*kick;
    p.release=.07*catchBar+.84*kick;
    burst=-1;foamX=s*3.19;splash=(t-.72)/.28;size=.65;
   }
   coil.wind(t,s,p,last,actor);
  }else{
   const lift=last?ease(t,.212,.755):ease(t,.13,.91);
   const grab=last?ease(t,0,.23):0;
   const flap=sin((last?49:16)*t)*motion;
   const sway=s*lift*(last?1.21:4.77);
   actor.scale.setScalar(last?1.25:1.06);
   actor.position.set(sway,(last?3.27-.13*grab:2.99)+lift*(last?8.4:6)+.09*flap,-.28-(last?1.44:4.3)*lift);
   actor.rotation.set(.21*(1-lift),-s*lift*(last?.5:2.64),-s*.24*lift);
   wingL.rotation.set(0,-.17,-.13-.63*flap);wingR.rotation.set(0,.17,.13+.63*flap);
   face.rotation.set(.39*(1-lift),.14*s,.08*sin(10*t));
   if(last){
    p.release=grab;p.x=sway;p.y=8.4*lift+.085*flap;p.z=-1.44*lift;
    p.turn=-s*2.63*ease(t,.14,.395);p.roll=.13*flap;p.tip=.13*grab;
    const sink=ease(t,.54,.73);p.skiY=-3.6*sink;p.skiX=.9*s*grab;
    p.bank=-s*.66*ease(t,.22,.59);p.yaw=.59*s*grab;
    splash=(t-.5)/.5;burst=(t-.53)/.29;starsY=1.3;
   }else{
    p.glance=-s*2.28*pulse(t,.035,.28,.435,.85);
    p.tip=-.42*recoil;p.roll=-s*.44*recoil;p.bank=.24*s*shake;p.y=-.28*recoil;
    starsY=2.85;splash=-1;
   }
  }
  if(tail)tail.rotation.y=.32*sin(17*t);
  if(reduced)for(const k of ['bank','tip','roll','pitch','glance'])p[k]*=motion;
  if(last&&(kind==='eagle'||kind==='alligator')&&t>.68){
   burst=(t-.68)/.32;starsY=1.77;
  }
  spray.burst(reduced?-1:burst,0,starsY,.64,last&&t>.68?1.19:1);
  spray.splash(splash,foamX,0,size*(reduced?.65:1));
 }
 function camera(viewCamera){
  if(!kind||reduced)return;
  const t=elapsed/duration;
  const a=last?ease(t,0,.264):(kind==='snake'?.49:.18)*pulse(t,0,.24,.49,.99);
  if(!a)return;
  const x=root.position.x,d=max(8.7,4.62/viewCamera.aspect);
  const track=last&&kind==='eagle'?3.26*pulse(t,.21,.53,.55,.81):0;
  target.set(x,1.42+track,5.92);
  view.set(x-side*(last?1.12:.79),3.7+track*.44,6+d);
  rig.position.copy(view);rig.lookAt(target);
  // A camera's local -Z points towards the subject.
  rig.rotateY(PI);aim.copy(rig.quaternion);
  viewCamera.position.lerp(view,a);
  viewCamera.quaternion.slerp(aim,a);
 }
 return {begin,step,reset,camera,root,get pose(){return kind?pose:null},get active(){return !!kind},
  get type(){return kind},get last(){return last},get finished(){return finished},get time(){return elapsed},get duration(){return duration}};
}
