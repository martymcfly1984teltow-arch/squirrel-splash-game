import * as T from '../three.module.js';
import {addMesh, tube, bakeMeshes} from './geometry.js';

// The extra second precedes the original tracking path and locked strike.
export const EAGLE_LEAD=1, EAGLE_WINDOW=1, FOLLOW=1.65, CLEARANCE=1.24;
export function attackPlan(story=false,random=Math.random){
 // Leave the opening, ramps and the end of each leg clear.
 return [7+random()*7,story?93+random()*48:51+random()*27].map(time=>time-EAGLE_LEAD);
}
const smooth=(a,b,t)=>T.MathUtils.smoothstep(t,a,b);
const paints=new Map(),big=new T.SphereGeometry(1,20,14),small=new T.SphereGeometry(1,12,8);
function paint(color){
 if(!paints.has(color))paints.set(color,new T.MeshStandardMaterial({color,roughness:.57}));
 return paints.get(color);
}
function oval(g,c,x,y,z,w,h,d){
 const m=addMesh(g,w>.32?big:small,paint(c),x,y,z);
 m.scale.set(w,h,d);return m;
}
function wing(side){
 const feathers=new T.Group();
 oval(feathers,0x743c26,.51*side,0,0,.76,.178,.50).rotation.z=side*.09;
 // Spread primary feathers like fingers. Each wing pivots at the shoulder.
 for(let i=0;i<6;i++){
  const p=oval(feathers,i%2?0x4c2631:0x552d27,side*(1.25-i*.105),.11-i*.019,.25-i*.171,.72-.026*i,.099,.153);
  p.rotation.y=side*(i*.15-.18);p.rotation.z=side*.13;
  const c=oval(feathers,i%2?0xb76a34:0x99512c,side*(.91-i*.085),.132,.23-i*.129,.44,.105,.133);
  c.rotation.y=side*(i*.13-.21);
 }
 for(let i=0;i<4;i++)oval(feathers,0xd78c47,side*(.27+i*.189),.139,.28,.174,.098,.156);
 const out=bakeMeshes(feathers);out.position.set(side*.315,.02,-.08);
 out.name=side<0?'Left wing':'Right wing';return out;
}
export function createEaglet(){
 const bird=new T.Group(),body=new T.Group(),head=new T.Group();
 bird.name='Young eagle';
 oval(body,0x783c25,0,0,-.12,.548,.502,.748);
 oval(body,0xe19748,0,-.127,.211,.45,.384,.487);
 for(let i=-2;i<=2;i++){
  const feather=oval(body,0xffefcf,i*.141,.026,-.843,.159,.079,.43);
  feather.rotation.y=-i*.19;
 }
 for(const s of [-1,1]){
  oval(body,0xffa516,s*.245,-.386,.331,.17,.126,.154);
  for(let i=-1;i<=1;i++)oval(body,0xffc42c,s*.247+i*.086,-.415,.428,.059,.068,.135);
 }
 // Pearl-white crown with scalloped neck feathers, cheeks and a curved bill.
 oval(head,0xfff9e6,0,0,0,.567,.512,.501);
 for(let i=-3;i<=3;i++){
  const a=i*.457;
  oval(head,0xfff0cc,.395*Math.sin(a),-.305,.343*Math.cos(a),.149,.226,.143).rotation.z=a*.23;
 }
 for(const s of [-1,1]){
  oval(head,0xfff5cc,s*.129,.426,-.063,.118,.185,.102).rotation.z=s*.48;
  oval(head,0x5e3428,s*.22,.013,.397,.158,.187,.119);
  oval(head,0x182439,s*.215,.024,.432,.133,.154,.103);
  oval(head,0xffffff,s*.213-.036,.082,.516,.046,.048,.035);
  oval(head,0x77eeff,s*.232+.028,-.029,.52,.021,.022,.014);
  oval(head,0xff9a73,s*.339,-.129,.351,.098,.044,.045);
 }
 oval(head,0xcf5917,0,-.201,.493,.152,.087,.134);
 oval(head,0xffb416,0,-.12,.511,.178,.119,.172);
 tube(head,paint(0xffc02b),[[0,-.095,.56],[0,-.121,.631],[0,-.17,.668],[0,-.223,.645]],.046,11,9);
 for(const s of [-1,1])oval(head,0x994229,s*.066,-.076,.65,.017,.013,.012);
 const skull=bakeMeshes(head);skull.name='Eaglet face';skull.position.set(0,.271,.412);
 bird.add(bakeMeshes(body),skull,wing(-1),wing(1));
 return bird;
}
function createShadow(){
 const g=new T.Group(),outline=new T.Shape();
 const coords=[[0,.63],[.28,.43],[.37,.21],[1.35,.33],[1.97,.16],[1.58,.015],[1.86,-.14],[1.38,-.16],[1.57,-.39],[.57,-.29],[.21,-.51],[.38,-.94],[0,-.84]];
 const full=[...coords,...coords.slice(1,-1).reverse().map(([x,y])=>[-x,y])];
 full.forEach(([x,y],i)=>i?outline.lineTo(x,y):outline.moveTo(x,y));outline.closePath();
 const ink=new T.MeshBasicMaterial({color:0x031739,side:T.DoubleSide,transparent:true,opacity:.6,depthWrite:false});
 const stamp=addMesh(g,new T.ShapeGeometry(outline),ink);
 stamp.rotation.x=-Math.PI/2;stamp.rotation.z=Math.PI;stamp.renderOrder=3;
 const ring=addMesh(g,new T.RingGeometry(.94,1,48),new T.MeshBasicMaterial({color:0xff372a,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false}),0,.01,0);
 ring.rotation.x=-Math.PI/2;ring.renderOrder=4;
 return {g,stamp,ring};
}
export function createEagleHunt(scene){
 const bird=createEaglet(),shadow=createShadow(),face=bird.getObjectByName('Eaglet face');
 const wings=[bird.getObjectByName('Left wing'),bird.getObjectByName('Right wing')];
 scene.add(bird,shadow.g);
 let plan=[],index=0,mode='waiting',age=0,target=0,side=1,escaped=false,boosted=false;
 function reset(story=false,random=Math.random){
  plan=attackPlan(story,random);index=0;mode='waiting';age=0;bird.visible=shadow.g.visible=false;
 }
 reset();
 function update(dt,{time,x,boost,blocked,reduced,height=0}){
  let event='';
  if(mode==='waiting'){
   if(index>=plan.length||time+1e-8<plan[index]||blocked)return '';
   index++;mode='follow';age=-EAGLE_LEAD;target=x;boosted=escaped=false;
   side=x>0?-1:1;
   bird.visible=shadow.g.visible=true;event='follow';
  }else age+=dt;
  if(mode==='follow'){
   target=x;
   if(age>=FOLLOW-1e-8){
    mode='strike';age=0;event='warning';
   }
  }
  if(mode==='strike'){
   // Save a valid burst even if the player releases before the bird arrives.
   boosted=boosted||boost;
   if(age>=EAGLE_WINDOW-1e-8){
    escaped=boosted||Math.abs(x-target)>=CLEARANCE;
    mode='leave';age=0;event=escaped?'dodge':'hit';shadow.g.visible=false;
   }
  }
  // A safe approach from farther back, joining the old pose at age zero.
  const approach=mode==='follow'&&!reduced?1-smooth(-EAGLE_LEAD,0,age):0;
  const u=mode==='follow'?smooth(0,FOLLOW,age):1;
  const dive=mode==='strike'?smooth(.16,1,age):mode==='leave'?1:0;
  const out=mode==='leave'?smooth(0,.94,age):0;
  const t=mode==='follow'?age:mode==='strike'?FOLLOW+age:FOLLOW+1+age;
  const beat=reduced?.10:Math.sin(t*12);
  for(const [i,w] of wings.entries()){
   const sign=i===0?-1:1;
   w.rotation.z=sign*(.09+.45*beat*(1-dive+out)+.17*dive);
   w.rotation.y=sign*(.57*dive*(1-out)+.09);
  }
  face.rotation.set(.16+.48*dive-.33*out,side*-.22*(1-dive),.10*Math.sin(t*4));
  bird.position.set(target+side*((1-dive)*(1.14+.15*u)+out*7),
    5.55-.9*u-3.54*dive+height*dive*(1-out)+out*8+.10*beat*(1-dive),7.3-1.6*u-.62*dive-5*out-2.1*approach);
  // Finish at helmet height so the talons meet the rider on the hit frame.
  // The target, warning duration, dodge threshold and exit clock stay intact.
  const touch=smooth(.52,1,dive)*(1-out);
  bird.position.y+=1.88*touch;bird.position.z+=.64*touch;
  bird.rotation.set(.11+.61*dive*(1-out)-out*.37,side*(.32-.27*dive+2.42*out),side*(.18*(1-dive)+.49*out));
  bird.scale.setScalar(.78+.14*u+.13*dive);
  shadow.g.position.set(target+side*1.35*(1-u),.063,-3.65+5.73*u+3.26*dive-2.1*approach);
  shadow.stamp.scale.setScalar(.78+.36*u+.15*dive);shadow.stamp.scale.y*=1.68;
  shadow.stamp.material.opacity=.41+.14*u+.17*dive;
  shadow.ring.visible=mode==='strike';shadow.ring.scale.setScalar(2.16-.91*dive);
  if(mode==='leave'&&out>=1){bird.visible=false;mode='waiting';age=0}
  return event;
 }
 return {reset,update,bird,shadow:shadow.g,get plan(){return [...plan]},get mode(){return mode},
  get count(){return index},get target(){return target},get remaining(){return mode==='strike'?Math.max(0,1-age):0},
  get result(){return escaped?'dodge':'hit'}};
}
