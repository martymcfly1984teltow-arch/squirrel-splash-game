import {movingGrove} from './groves.js';
import * as T from './trail.js';
import {Mesh,X,Z,MAT as M,add,times,mix,U,unit,cross,random,TAU,distance} from './mesh.js';
import {doorPanel,oakVisitor} from './homestead.js';
import {track,along,across,cachePoint,toolPoint,capPoint,homeTree,nectar} from './forest.js';
import {collectionView,dust,hearth} from './cabinet.js';
import {sammy} from './animal.js';
import {materials,worksite} from './carpentry.js';
import {placeKit} from './sling-wood.js';
import {limb} from './forest.js';
import {cacheBasket} from './basket.js';
import {discoveries,outdoors,pawprints} from './undergrowth.js';
import {outside} from './follow.js';
import {LOG,logX,logHeight,chopPose} from './windfall.js';
const {cos,sin,abs}=Math;
const prizes=T.finds.map(cachePoint),tools=T.denTools.map(toolPoint);
// The terrain is fixed. Keep the lane basis and height for each flight
// path, including those near the other arm of the figure-eight crossing.
const paths=[];
for(let j=0;j*2.95+.7<T.LENGTH;j++){
 const z=j*2.95+.7;
 if(T.dens.some(o=>z>=o.z&&z<=o.end))continue;
 const {x,y,tx,ty}=T.routePoint(z);
 const side=z>T.FORK&&z<T.JOIN?(j%2?1:-1):0;
 paths[j]={x,y,z,j,axis:[tx,0,ty],right:[-ty,0,tx],lane:side*T.split(z),
   height:T.elevation(z),blossom:nectar.find(o=>o.index===j)?.tip}
}
const bounds=[.61,.87,.61],flutterBox=[.23,.23,.23],dustBox=[.034,.034,.034];
function acorn(m,at,gold,time,scale=1){
 const cap=add(at,U,.083*scale);
 m.ell(at,[.103,.144,.103].map(v=>v*scale),gold?0xffbe24:0xdd781d,M.gold,12);
 m.ell(cap,[.123,.067,.123].map(v=>v*scale),gold?0xfa9321:0x9d541d,M.leather,12);
 m.tube([cap,add(cap,[.035,.13,.01],scale)],[.019*scale,.012*scale],0xefad5e,M.wood,6);
 for(let i=0;i<3;i++){
   const a=time+i*2.1,h=cos(time*2.5+i*2.4);
   m.ell(add(at,[.153*cos(a),.16+.111*h,.153*sin(a)],scale),[.012,.025,.012].map(v=>v*scale),0xffed94,M.light,5)
 }
}
function keepsake(m,q,x,f,r){
 const handle=add(add(q,x,-.16*r),U,-.19*r),end=add(add(q,x,.075*r),U,.09*r);
 const head=unit(add(x,U,-.71));
 m.tube([handle,q,end],[.039*r,.028*r,.034*r],0xc16e34,M.wood,9);
 m.tube([handle,mix(handle,q,.31)],[.04*r,.034*r],0x764023,M.leather,9);
 m.ell(end,[.175*r,.075*r,.09*r],0x819098,M.gloss,12,head,unit(cross(head,f)),f);
 for(const a of [-1,1]){
   m.tube([add(end,head,.091*r*a),add(end,head,.142*r*a)],[.081*r,.077*r],0xf3b754,M.gold,9);
   m.ell(add(end,f,.091*r*a),[.029*r,.029*r,.018*r],0xffdf8d,M.gold,7,x,U,f)
 }
}
// The blade fans out from a reinforced eye to a curved, polished edge.
// Both faces are modelled since the log can be entered from either end.
let axeMesh;
function hatchet(m,q,x,f,r,up=U,angle=Math.atan(.68)){
 const shaft=add(times(up,cos(angle)),x,sin(angle)),across=add(times(x,cos(angle)),up,-sin(angle));
 // Reuse a single rigid head and handle across discovery and every swing.
 m.place(axeMesh??=makeAxe(),q,across,shaft,f,r)
}
function makeAxe(){
 const m=new Mesh(550),across=X,shaft=U,f=Z;
 const at=(a,b,c=0)=>[a,b,c];
 const wood=[at(.016,-.284),at(-.008,-.18),at(0,-.074),at(0,.204)];
 m.tube(wood,[.038,.029,.026,.032],0xe8943f,M.wood,9);
 m.tube(wood.slice(0,2),[.041,.034],0x77321f,M.leather,9);
 for(let i=0;i<4;i++){
   const a=mix(wood[0],wood[1],.09+.23*i);
   m.tube([a,add(a,shaft,.012)],[.042,.041],0xc56a38,M.leather,9)
 }
 m.tube([at(0,.069),at(0,.092)],[.037,.037],0xfec360,M.gold,10);
 m.tube([at(-.104,.14),at(.052,.14)],[.057,.062],0x52667c,M.gloss,8);
 for(const side of [-1,1]){
   m.ell(at(0,.14,.054*side),[.022,.022,.009],0xffc054,M.gold,7,across,shaft,f);
   m.grid(8,8,(u,v)=>{
     const a=side>0?1-u:u,b=2*v-1,flare=a*a;
     const pos=at(.017+a*(.188-.026*b*b),.14+.055*b+flare*(.068*b-.027),
       side*(.047*(1-a)+.003));
     const normal=unit(add(unit(add(f,across,side*.26)),shaft,b*.14*side));
     m.vertex(pos,times(normal,side),a>=.875?0xe1f8ff:0x708ba1,a,v,M.gloss)
   });
 }
 for(const b of [-1,1]){
   const rim=[0,.25,.5,.75,1].map(a=>at(.017+a*.162,.14+.055*b+a*a*(.068*b-.027)));
   m.tube(rim,[.046,.037,.026,.015,.004],0x637b8c,M.gloss,6)
 }
 return m
}
// A broad, partly split billet. The bark wraps the underside. Its top
// fibres and the slanting end grain catch the light from both approaches.
let billet;
function splitBillet(){
 const m=new Mesh(370),n=20;
 const rim=(u,v)=>{
   const a=u*TAU,r=(.197-.021*v)*(1+.045*cos(6*a+v)-.03*sin(9*a-v));
   const x=r*cos(a),y=Math.min(r*sin(a),.089+.008*cos(11*a+v)-.12*x);
   return [x+.039+.055*v,y+.067+.112*v,.042+.633*v+(.29*y-.17*x)*(1-2*v)+.009*sin(a*7+v)]
 };
 // Split the edges at the bark seam so the flat face keeps its own
 // normals, warm sapwood and fine longitudinal ripples.
 for(const cut of [false,true]){
   const width=cut?6:14,first=cut?2:8;
   m.grid(width,4,(u,v,i)=>{
     const t=(first+i)/n,a=t*TAU;
     const normal=cut?unit([.12+.17*sin(a*7+v),1,-.18]):[cos(a),sin(a),0];
     const tint=cut?(i%3===0?0xffcc79:0xffe6aa):(i%3===1?0xd39b69:0xffd5a1);
     m.vertex(rim(t,v),normal,tint,cut?v:u,cut?u:v*.57,cut?M.joinery:M.pondLog)
   })
 }
 for(const end of [0,1]){
   const center=[.029+.055*end,.062+.112*end,.043+.633*end];
   const normal=unit([-.17,.29,end?1:-1]);
   m.grid(n,5,(u,v)=>{
     const p=mix(center,rim(u,end),v);
     m.vertex(p,normal,v===1?0xc38647:[1.49,1.34,1.19],u,.84*v,M.pondCap)
   })
 }
 return m
}
// Leave a pale split on the branch after harvesting. The detached piece
// follows an arc into the satchel and is replaced by the saved inventory.
function chopWood(m,s,frame,hands){
 const t=s.mode==='log'?s.chop?.t:null;
 const done=T.hasTimber(s,LOG.id),cut=done||t>=.56;
 const z=LOG.cut,axis=along(z),side=across(z);
 const stub=track(z,logX(z)+.358,0,logHeight(z)-.098);
 const root=add(add(stub,side,-.17),U,-.16);
 m.tube([root,stub],[.178,.133],0xbe884b,M.bark,9);
 m.ell(stub,[.132,.027,.128],cut?0xffcd83:0xbd884e,M.wood,9,side,U,axis);
 if(done)return;
 const body=frame.body;
 if(t!=null&&hands){
   const {angle,weight}=chopPose(t);
   const up=unit(cross(body.x,body.z)),forward=body.z;
   const grip=add(add(hands,forward,-.044),up,-.061);
   const r=.93*weight*(1-T.smooth((t-.615)/.18));
   const turn=Math.max(.083,angle);
   const shaft=add(times(up,cos(turn)),forward,sin(turn));
   if(r>.018)hatchet(m,add(grip,shaft,.186*r),forward,body.x,r,up,turn)
 }
 const v=cut?T.smooth((t-.56)/.37):0;
 const bag=add(add(body.origin,body.x,.237),U,.32);
 // Guide the wood around the cheek towards the near-side pouch.
 const arc=4*v*(1-v);
 const a=add(add(mix(stub,bag,v),U,.43*arc),body.x,.32*arc);
 const r=1-T.smooth(v);
 if(r>.02){
   m.place(billet??=splitBillet(),a,side,U,axis,r);
   if(t==null&&s.z>=LOG.start-4&&s.z<LOG.heel+2){
     // Keep the glint legible from either side. An unequipped player
     // can still spot the resource and return when carrying the axe.
     const x=unit([frame.vp[0],0,frame.vp[8]]),facing=cross(x,U);
     for(let j=0;j<(s.axe?2:1);j++){
       const phase=s.gentle?0:sin(4*s.time+j*2.7),scale=(j?.67:1)*(1+.28*phase);
       const q=add(add(add(a,axis,.29+.23*j),side,.155-.193*j),U,.43+.044*j+.028*phase);
       m.ell(q,[.052*scale,.011,.01],0xffce65,M.light,6,x,U,facing);
       m.ell(q,[.014,.078*scale,.014],0xfff3b2,M.light,6)
     }
   }
 }
 if(cut&&t<.84&&!s.gentle)for(let j=0;j<9;j++){
   const u=(t-.56)/.28,a=j*2.4;
   const chip=add(add(add(stub,axis,.34*cos(a)*u),side,u*(.35+.32*sin(a))),U,(1.17+.19*cos(j)-1.51*u)*u);
   m.ell(chip,[.013,.028,.009],j%2?0xe8a04a:0xffdd94,M.wood,4)
 }
}
// The outline of a mound is shared even during digging. Depth varies
// along the radius, so height, grade and soil tint update once per row.
const patchRings=[19,29].map(steps=>Array.from({length:steps+1},(_,i)=>{
 const a=i/steps*TAU;
 return {c:cos(a),b:sin(a),width:1+.084*sin(a*5)+.059*cos(a*7)+.094*sin(11*a)}
}));
// Build the crown, rim, clods and a shallow, dark hollow on the local slope.
// The same five pulls drive contact, dirt trajectories and the uncovered prize.
function patch(m,s,frame,o,done,detail,hands){
 const active=o===s.dig?T.digging(s):null;
 const depth=done?1:active?.depth||0,rare=T.denTools.includes(o);
 const x=across(o.z),f=along(o.z),p=track(o.z,o.x,rare?0:o.side,.019);
 const slope=(T.elevation(o.z+.18)-T.elevation(o.z-.18))/.36;
 const tangent=add(f,U,slope),normal=unit(add(U,f,-slope));
 const soil=(a,b,c)=>add(add(add(p,x,a),U,b),tangent,c);
 const r=random(641+(o.id||0));
 const h=v=>.011+(1-depth)*.149*(1-v*v)+depth*.076*Math.exp(-((v-.67)**2)*39);
 const tones=[0x643a20,0x985e31,0xb67542,0x764924,0x885631];
 const ring=patchRings[detail?1:0];
 let height,rim,grade,ink;
 m.grid(ring.length-1,7,(u,v,i)=>{
   if(i===0){
     height=h(v);rim=.061*T.smooth((v-.69)*3.2);grade=(h(v-.05)-h(v+.05))*31;
     ink=mix([.57,.34,.18],[.133,.075,.05],depth*(1-T.smooth((v-.31)*3.7)))
   }
   const {c,b,width}=ring[i],radius=v*width;
   const n=unit(add(normal,add(times(x,c),f,b),grade));
   m.vertex(soil(.405*c*radius,height+.023*r()-rim,.327*b*radius),n,
     times(ink,.78+.4*r()),c*radius*1.72,b*radius*1.82,M.stone)
 });
 for(let i=0;i<(detail?58:32);i++){
   const a=TAU*(i+r())/21;
   const rad=.12+r()*.999,v=rad+depth*Math.max(0,.61-rad),w=.015+.046*r();
   const q=soil(cos(a)*v*.39,h(v)*.86,sin(a)*v*.332);
   m.ell(q,[w,w*.78,w*1.14],tones[i%5],M.stone,5);
   if(i%6===1){
     const dir=unit(add(times(x,cos(a)),f,sin(a)));
     const l=add(q,U,w*.65);
     m.ell(l,[.031,.009,.071],i%2?0xc28736:0x939141,M.wood,6,cross(dir,U),U,dir);
     m.tube([l,add(l,dir,-.091)],[.006,.002],0xffbc65,M.wood,4)
   }
 }
 if(!active)return;
 const {cycle,lift,stow}=active;
 for(let j=0;j<T.STROKES;j++){
   const t=s.elapsed-T.RAKE-(j+.42)*T.SCOOP;
   if(t<0||t>.46)continue;
   const rand=random(377+j);
   for(let i=0;i<(detail?12:6);i++){
     const v=t/(.23+.206*rand());
     const a=-s.dx*(.043+v*(.26+rand()*.32));
     const c=s.dx*(j%2?1:-1)*(.083+v*(.13+.34*rand()));
     const b=(.11+.42*v*(1+rand()*.84))*(1-v);
     const w=(.012+rand()*.022)*(1-v*.57);
     if(v<1)m.ell(soil(a,b,c),[w,w*.86,w],tones[i%5],M.stone,5)
   }
 }
 if(cycle<3.86||stow>=.997)return;
 const grow=T.smooth((cycle-3.86)/1.14);
 const base=soil(0,-.013+.127*grow,0);
 const q=mix(mix(base,hands,lift),add(frame.hero,frame.body.x,.19),stow);
 const scale=(1-stow)*(.18+.82*grow);
 if(o.kind==='kit')placeKit(m,'holder',q,x,U,f,scale*2.35);
 else if(o===T.axe)hatchet(m,q,x,f,scale);
 else if(rare)keepsake(m,q,x,f,scale*.98);
 else acorn(m,q,false,s.time,.9*scale);
 for(let i=0;i<7;i++){
   const a=i*TAU/7+s.time*1.8,b=.24+.05*sin(3*a);
   const v=add(add(add(q,x,b*cos(a)),f,b*sin(a)),U,.13+.14*sin(i*7+s.time*6));
   m.ell(v,[.008,.022,.008].map(e=>e*scale),0xffedaa,M.light,4)
 }
}
let embedded,roomKey;
function innerOak(m,s,space){
 const {aspect,scale,zero,front,right,eye}=space;
 const key=[aspect,s.album.items].join('/');
 if(!embedded||roomKey!==key){
   // The doorway is placed as a single mesh. Its decorations must be
   // baked into it, rather than queued in the live instance batches.
   embedded=hearth(new Mesh(4000),s,aspect);roomKey=key;
   // Replace the screen-aligned backdrop with a world-space rear wall.
   const v=T.hearthView(aspect),d=5.45,span=v.span*d/3.8;
   for(let i=0;i<4;i++){
     const j=12*i;
     embedded.v[j]=v.eye[0]+embedded.v[j]*.5*span*aspect;
     embedded.v[j+1]=v.eye[1]+embedded.v[j+1]*.5*span;
     embedded.v[j+2]=v.eye[2]-d;embedded.v[j+11]=M.roomWall
   }
 }
 m.place(embedded,zero,right,U,front,scale);
 // Join the round jamb to all four edges of the back wall. A continuous
 // lining hides the back of the trunk, including on narrow screens.
 const v=T.hearthView(aspect),span=.5*v.span*5.45/3.8*scale;
 const back=add(eye,front,-5.45*scale);
 m.grid(56,8,(u,w)=>{
   const a=TAU*u,c=Math.cos(a),d=Math.sin(a);
   const div=Math.max(Math.abs(c),Math.abs(d));
   const rim=homeTree.at(.58*c,1.474+.767*d,1.15);
   const q=add(add(back,right,span*aspect*c/div),U,span*d/div);
   const p=mix(rim,q,w);
   const n=unit(add(add(times(right,-c),U,-d),front,.25));
   m.vertex(p,n,[.73,.46,.28],u*3,w*1.4,M.inner)
 });
 m.grid(56,3,(u,w)=>{
   const a=TAU*u,c=Math.cos(a),d=Math.sin(a);
   m.vertex(homeTree.at((.55+.485*w)*c,1.474+(.739+.59*w)*d,1.154-.016*w),
     front,[.63,.37,.22],u*3,w*.42,M.inner)
 });
 // The last boards meet the painted rug at the foot of the wall.
 m.grid(6,5,(u,w)=>m.vertex(homeTree.at((u-.5)*(1.12+.55*w),.688-.11*w,1.38-w*(.22+1.84*T.smooth((s.doorRoute.t-.43)/.74))),U,[.68,.46,.31],u*1.6,w*2,M.wood))
}
// Resolve the target once, before posing the face. The wing animation and
// the glance use the same positions, including perched and flushed insects.
export function meadow(s,p){
 const time=s.time,visitors=[];
 const shoo=s.dig?T.smooth(s.elapsed/.43)*T.smooth((T.DIG_TIME-s.elapsed)/.5):T.attention(s);
 for(const path of paths){
   if(!path)continue;
   const {x,y,z,j,right,height,blossom}=path;
   if(abs(p[0]-x)>10.2+abs(path.lane)||abs(p[2]-y)>10.2+abs(path.lane))continue;
   const lane=path.lane+1.19*sin(j*9+time*.94);
   let q=[x+right[0]*lane,height+(.68+.31*sin(j+time*1.12)),y+right[2]*lane];
   const range=distance(p,q);
   if(range>9)continue;
   // The flutter of the forepaws sends butterflies off toward the verge,
   // keeping the face and the find in view in the close-up.
   const stir=T.smooth((3.45-range)/2.12);
   const startle=s.flushed?.id===j?T.smooth((time-s.flushed.at)/.37)*T.smooth((2.88-time+s.flushed.at)/1.46):0;
   const sit=blossom?T.smooth((sin(time*.88+j)+.48)*1.81)*T.smooth((distance(p,blossom)-1.48)/1.44)*(1-startle):0;
   if(sit)q=mix(q,add(blossom,U,.028),sit);
   const lift=(stir*(.35+shoo)+startle)*(1-sit);
   q=add(add(q,U,lift*1.28),right,lift*(j%2?1:-1)*1.3);

   visitors.push({q,sit,j,z})
 }
 return visitors
}
function workshopFinds(m,s,frame,detail,pick,hands){
 const sparkle=(center,r)=>{
   for(let j=0;j<6;j++){
     const a=j*TAU/6+(s.gentle?0:s.time*1.52);
     const q=add(center,[r*cos(a),.12+.071*sin(2*a+j),r*sin(a)]);
     m.ell(q,[.014,.028,.014],0xffdd66,M.light,4)
   }
 };
 if(s.ascent&&s.alt>9&&!T.hasPlan(s)){
   const p=homeTree.at(1.05,12.25,-.68);
   placeKit(m,'plan',p,homeTree.right,U,homeTree.front,1.14);
   sparkle(p,.45);
   if(T.canTakePlan(s))pick.push([p,{kind:'plan'}])
 }
 if(s.homeRun||s.bridge)return;
 for(const o of T.kitFinds(s)){
   if(T.hasFind(s,o)||Math.abs(s.z-o.z)>11||s.side!==o.side)continue;
   const x=across(o.z),f=along(o.z);
   if(o.band!=null){
     const tree=T.trees[o.tree],p=add(limb(tree,o.band,T.limbLength(tree,o.band)*.73),U,.26);
     placeKit(m,o.key,p,x,U,f);sparkle(p,.31)
   }else if(!T.high(s)){
     const p=track(o.z,o.x,0,.15);
     if(o.buried)patch(m,s,frame,o,false,detail,hands);
     else placeKit(m,o.key,p,x,U,f);
     if(o!==s.dig){sparkle(p,.36);pick.push([p,o])}
   }
 }
}
export function moving(m,s,frame,detail=true,effects=[]){
 const pick=[],p=frame.body.origin,time=s.time;
 const shade=frame.joints=s.exhibit?null:new Float32Array(27);
 const head=frame.wetHead=s.mode==='water'?new Float32Array(6):null;
 const animal=visitors=>sammy(m,frame.hearth?{...s,atHearth:true}:s,frame.body,detail,shade,visitors,head);
 if(frame.porch){
   cacheBasket(m,s,frame);
   worksite(m,s,frame);
   if(frame.portal)innerOak(m,s,frame.portal);
   doorPanel(m,homeTree,s.entering||s.doorRoute?s.doorTime:0);
   animal();
   return pick
 }
 if(frame.room){
   if(detail)dust(m,s);
   if(s.exhibit)collectionView(m,s);
   else animal();
   return pick
 }
 if(frame.region){animal();movingGrove(m,s);return pick}
 if(distance(p,homeTree.door)<18){
   doorPanel(m,homeTree,0);
   if(s.ascent?s.alt>7:s.homeRun&&!s.region)oakVisitor(m,homeTree,s)
 }
 const butterflies=s.homeRun?[]:meadow(s,p);
 const hands=animal(butterflies);
 workshopFinds(m,s,frame,detail,pick,hands);
 cacheBasket(m,s,frame);
 worksite(m,s,frame);
 if(s.homeRun){pawprints(m,s);return pick}
 if(s.z>LOG.start-8&&s.z<LOG.heel+7&&!s.bridge)chopWood(m,s,frame,hands);
 materials(m,s,pick);
 discoveries(m,s,frame,pick);
 outdoors(m,s,frame,detail,pick);
 for(const o of T.finds){
   const q=s.bridge&&o.kind==='nut'&&o.z>T.BANK&&o.z<T.MERGE?
     add(prizes[o.id],across(o.z),T.spanX(o.z)):prizes[o.id];
   if(distance(q,p)>12)continue;
   if(o!==s.dig&&outside(frame.vp,q,bounds)){
     // Keep the edge-of-screen paw prompt available as the lens turns.
     if(o.kind==='dig'&&!s.found.includes(o.id))pick.push([add(q,U,.14),o]);
     continue
   }
   const done=s.found.includes(o.id);
   if(o.kind==='dig'){
     patch(m,s,frame,o,done,detail,hands);
     if(!done)pick.push([add(q,U,.14),o])
   }else if(!done){
     const gold=o.kind==='gold';
     // A resting acorn sits directly on its patch of ground. Follow
     // the grade onto steeper sections instead of hovering over the dirt.
     const resting=o.kind==='nut'||o.kind==='secret';
     if(resting){
       const grade=(T.elevation(o.z+.09)-T.elevation(o.z-.09))/.18;
       const x=across(o.z),f=unit(add(along(o.z),U,grade));
       m.ell(add(q,U,-.193),[.112,.012,.09],0x512d15,M.stone,7,x,cross(x,f),f)
     }
     acorn(m,gold?add(q,U,sin(time*3)*.07):resting?add(q,U,-.053):q,gold,time);
     if(o.kind==='nut')pick.push([q,o])
   }
 }
 for(let i=0;i<T.denTools.length;i++){
   const o=T.denTools[i],spot=tools[i];
   if(distance(spot,p)>=11)continue;
   patch(m,s,frame,o,s[o.kind],detail,hands);
   if(T.reachableTool(s)===o)pick.push([spot,o]);
   if(o===T.treasure)for(let j=0;j<10;j++)pick.push([capPoint(T.dens[o.den],j),{kind:'cap'}])
 }
 // Independent hinged wings and rising pollen in lit patches.
 for(const {q,sit,j} of butterflies){
   const {axis:a,right}=paths[j];
   const item={kind:'meadow',id:j};
   if(distance(q,frame.eye)<.96||outside(frame.vp,q,flutterBox))continue;
   const ink=0x3e291b,blue=j%3===0;
   const flap=(sin(time*17+j)*1.06+.42)*(1-sit)+sit*(1.1+.19*sin(time*2.5+j));
   for(const dir of [-1,1]){
     const w=add(times(right,dir*cos(flap)),U,sin(flap)),n=unit(cross(w,a));
     const front=add(add(q,w,.058),a,.018),back=add(add(q,w,.04),a,-.046);
     m.ell(front,[.069,.005,.047],ink,M.wing,8,w,n,a);
     m.ell(back,[.043,.005,.033],ink,M.wing,7,w,n,a);
     const pigment=blue?0x57cde4:0xffaf21;
     m.ell(add(front,w,-.006),[.055,.0068,.039],pigment,M.wing,8,w,n,a);
     m.ell(back,[.033,.0068,.026],blue?0x3886b6:0xec7224,M.wing,7,w,n,a);
     if(detail){
       const spot=add(add(front,w,.046),a,.012);
       m.ell(spot,[.006,.007,.008],0xfff0a3,M.light,5,w,n,a)
     }
   }
   m.ell(q,[.009,.011,.057],ink,M.wing,6,right,U,a);
   pick.push([q,item])
 }
 // Fixed nine-metre cells keep pollen in place as Sammy crosses an
 // invisible boundary. In the evening glow-worms pulse above the ferns.
 const night=Math.max(s.sky.dusk,s.sky.night)*(1-.83*s.sky.rain);
 const clock=s.gentle?0:time,cell=Math.floor(s.z/9);
 for(let c=cell-1;c<=cell+1;c++){
   const rng=random(83831+c*5727);
   for(let j=0;j<(detail?47:25);j++){
     const z=(c+rng())*9,lane=(rng()-.5)*7,seed=rng(),size=rng();
     if(abs(s.z-z)>8)continue;
     const glow=j%3===0?night:0;
     const wave=clock*.87+seed*TAU;
     const y=(seed*5+clock*.097)%5;
     const alt=y*(1-glow)+glow*(.62+.49*seed+.21*sin(wave*1.41));
     const wind=s.sky.wind*(1-glow)*.38;
     const q=track(z+.14*sin(.7*wave),lane+(.22+wind)*sin(wave)+glow*.23*cos(2*wave),s.side,alt+.058*cos(wave*1.5));
     if(outside(frame.vp,q,dustBox)||distance(p,q)>8||distance(frame.eye,q)<1.17)continue;
     const pulse=glow*(.25+.75*(.5+.5*sin(wave*2.7))**2);
     const h=(.004+size*.009)*(1-.81*night)*(1-.79*s.sky.rain)+.019*pulse;
     m.ell(q,[h,1.25*h,h],glow>.25?0xecff8a:0xffefb8,glow>.25?M.light:M.pollen,4)
   }
 }
 for(const effect of effects){
   const a=(time-effect.time)/.82;
   if(a<0||a>=1)continue;
   for(let j=0;j<14;j++){
     const rad=.016*(1-a);
     const v=j*2.4;
     const q=add(effect.p,[cos(v),1.2+sin(v*3)-a*2,sin(v)],a*.61);
     m.ell(q,[rad,rad*1.56,rad],effect.color,M.light,4)
   }
 }
 return pick
}
