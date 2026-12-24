import * as T from '../three.module.js';
import {addMesh,material,bakeMeshes,tube,tapered} from './geometry.js';
import {detail} from './surface-materials.js';

const ball=new T.SphereGeometry(1,24,16),small=new T.SphereGeometry(1,12,8);
function oval(g,m,x,y,z,w,h,d){
 const o=addMesh(g,w<.16?small:ball,m,x,y,z);o.scale.set(w,h,d);return o;
}
function paints(){
 return {green:detail(material(0x429843,.38),'gator',.038),
  lime:detail(material(0x85c743,.43),'gator',.026),ridge:material(0x216344,.54),
  spot:material(0xc9eb60),cream:material(0xffde87,.43),tooth:material(0xfff9d9,.33),
  dark:material(0x163233),mouth:material(0x631c31),pink:material(0xf4696a,.4),
  eye:material(0xfff8d2,.27),amber:material(0xff970e,.27),black:material(0x17142c,.22),
  gold:material(0xffbf22,.28,.41,{emissive:0xea6900,emissiveIntensity:.23}),
  ruby:material(0xe91250,.18,.18,{emissive:0xf20043,emissiveIntensity:.25}),
  glint:new T.MeshBasicMaterial({color:0xffffff,toneMapped:false})};
}
function crown(m){
 const raw=new T.Group();
 addMesh(raw,new T.CylinderGeometry(.50,.45,.25,32),m.gold,0,.12,0);
 for(let i=0;i<7;i++){
  const a=2*Math.PI*i/7,c=Math.cos(a),s=Math.sin(a),h=i===0?.71:.55;
  tapered(raw,m.gold,[.399*s,.17,.399*c],[.56*s,h,.56*c],.196,.03,8);
  oval(raw,m.gold,.56*s,h,.56*c,.079,.079,.079);
  const gem=addMesh(raw,new T.OctahedronGeometry(1),m.ruby,.49*s,.167,.49*c);
  gem.scale.set(.097,.13,.073);gem.rotation.y=a;
 }
 for(const y of [.018,.259])addMesh(raw,new T.TorusGeometry(y>.1?.50:.45,.034,7,32),m.cream,0,y,0).rotation.x=Math.PI/2;
 const g=bakeMeshes(raw);g.name='Goldkrone';g.position.set(0,1.22,-.04);g.rotation.z=-.1;return g;
}
function head(m){
 const face=new T.Group(),lid=new T.Group(),chin=new T.Group();
 oval(face,m.green,0,.51,.04,1.15,.84,.91);
 oval(face,m.green,0,.27,.87,1.02,.52,1.17);
 oval(face,m.lime,0,.228,1.53,1.01,.385,.746);
 oval(face,m.mouth,0,-.013,1.23,.967,.158,1.01);
 oval(chin,m.cream,0,-.26,1.13,1.01,.257,1.14);
 oval(chin,m.mouth,0,-.111,1.178,.958,.155,1.057);
 oval(chin,m.pink,0,-.034,1.52,.68,.119,.637);
 tube(chin,m.mouth,[[0,.087,1.43],[0,.087,1.68],[0,.061,1.8]],.011);
 for(const d of [-1,1]){
  oval(face,m.green,d*.827,.175,.44,.402,.435,.625);
  oval(face,m.green,d*.47,.88,.454,.51,.56,.452);
  oval(lid,m.eye,d*.47,0,.749,.39,.45,.257);
  oval(lid,m.amber,d*.412,0,.928,.255,.316,.125);
  oval(lid,m.black,d*.4,.008,1.006,.166,.251,.084);
  oval(lid,m.glint,d*.4-.057,.134,1.081,.067,.067,.034);
  oval(lid,m.glint,d*.4+.058,-.068,1.084,.028,.028,.017);
  tube(face,m.ridge,[[d*.126,1.18,.893],[d*.476,1.326,.764],[d*.824,1.32,.588]],.081);
  oval(face,m.green,d*.493,.495,1.845,.235,.187,.219);
  oval(face,m.dark,d*.493,.573,1.973,.121,.093,.092).rotation.z=d*.32;
  for(let i=0;i<3;i++){
   oval(face,m.spot,d*(.7+.099*i),.424-.056*i,1.92-i*.119,.059,.046,.054);
   oval(face,m.lime,d*(1.15+.02*i),.37-.083*i,.658+.087*i,.063,.071,.085);
  }
  for(let i=0;i<5;i++){
   const a=.27+i*.314,c=Math.cos(a),s=Math.sin(a);
   tapered(face,m.tooth,[d*.92*s,-.035,1.24+.964*c],[d*.965*s,-(i===1?.423:.297),1.24+1.00*c],.109,.016,12);
   const b=a-.156;
   tapered(chin,m.tooth,[d*.93*Math.sin(b),-.206,1.24+.99*Math.cos(b)],
    [d*1.01*Math.sin(b),i===2?.202:.072,1.24+1.08*Math.cos(b)],.095,.015,12);
  }
 }
 const upper=bakeMeshes(face),lower=bakeMeshes(chin),eyes=bakeMeshes(lid),hat=crown(m);
 upper.name='Sumpfkönig · Schnauze';lower.name='Sumpfkönig · Unterkiefer';
 eyes.position.y=.909;upper.add(eyes,hat);
 return {upper,lower,eyes,hat};
}
function torso(m){
 const raw=new T.Group(),tail=new T.Group();
 oval(raw,m.green,0,.23,-.76,1.003,.668,1.64);
 oval(raw,m.cream,0,.092,-.46,.931,.486,1.35);
 for(const d of [-1,1]){
  for(let i=0;i<5;i++){
   const z=-.43-i*.34,y=.83-.09*i;
   tapered(raw,m.ridge,[.39*d,y-.07,z],[.32*d,y+.34,z-.23],.22,.034);
  }
  oval(raw,m.green,d*1.017,.275,-.33,.435,.296,.495);
  oval(raw,m.lime,d*1.32,.15,.071,.32,.187,.46).rotation.y=d*.39;
  oval(raw,m.green,d*.891,.142,-1.47,.37,.234,.59).rotation.y=-d*.68;
  for(let i=-1;i<=1;i++){
   const x=d*(1.34+.186*i);
   oval(raw,m.green,x,.131,.379-.06*i*i,.116,.108,.237);
   oval(raw,m.cream,x,.134,.582-.065*i*i,.067,.058,.099);
  }
 }
 const pts=[[0,.04,0],[.28,.054,-.62],[.9,.13,-1.15],[1.61,.265,-1.33],[2.12,.477,-1.059],[2.31,.831,-.632]];
 const path=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)));
 const g=new T.TubeGeometry(path,30,1,14,false),pos=g.attributes.position,q=new T.Vector3();
 for(let i=0;i<=30;i++){
  const u=i/30,c=path.getPointAt(u);
  for(let j=0;j<=14;j++){
   const n=15*i+j;q.fromBufferAttribute(pos,n).sub(c).multiplyScalar(.01+.52*(1-u)).add(c);
   pos.setXYZ(n,q.x,q.y,q.z);
  }
  if(i<27&&i%4===0){
   const h=c.y+.414*(1-u);
   tapered(tail,m.ridge,[c.x,h,c.z],[c.x+.1,h+.33*(1-u),c.z-.12],.193*(1-u),.014);
  }
 }
 g.computeVertexNormals();addMesh(tail,g,m.green);
 const back=bakeMeshes(raw),tip=bakeMeshes(tail);
 tip.position.set(0,.27,-1.61);tip.name='Panzerschwanz';back.add(tip);return {back,tip};
}
export function kingModel(){
 const m=paints(),body=new T.Group(),hinge=new T.Group();
 const {upper,lower,eyes,hat}=head(m),{back,tip}=torso(m);
 body.name='Everglades · Sumpfkönig';body.add(back,hinge);
 hinge.position.set(0,.64,.04);hinge.add(upper,lower);
 function pose(t,opening,sting,phase,reduced){
  const wave=reduced?0:Math.sin(t*3.1);
  hinge.rotation.x=-.342-.08*sting;upper.rotation.x=-opening*.225;
  lower.rotation.x=.066+opening*.685;
  eyes.scale.y=reduced?1:1-.94*Math.sin(Math.PI*Math.min(1,((t+.98)%3.52)/.165));
  hat.rotation.z=-.1+wave*.032+sting*.17;tip.rotation.y=wave*.214;
  m.ruby.emissiveIntensity=.33+opening*.57+(phase===2?.63:0);
  for(const mat of [m.green,m.lime,m.cream]){
   mat.emissive.setHex(0xff8a30);
   mat.emissiveIntensity=sting*(reduced?.37:.64+.22*Math.sin(t*18));
  }
 }
 return {body,pose};
}
