// The kingfisher uses the same local coordinates as the pond. Its entire
// circuit stays between the banks, on the near side of the stepping stones.
import {smooth,clamp,WATER,DIVE_LENGTH as diveLength,DIVE_CONTACT as skim} from './trail.js';
import {track,along,across} from './forest.js';
import {outside} from './follow.js';
import {U,MAT as M,add,sub,cross,unit,times,distance,mix,TAU} from './mesh.js';

const {sin,cos,PI}=Math;
export const fisher={kind:'wildlife',species:'kingfisher',id:'kingfisher',z:WATER+5.65,x:1.72};
const point=(x,y,z)=>track(fisher.z+z,fisher.x+x,0,y);
const perch=point(0,.914,0);
const w=across(fisher.z),f=along(fisher.z);
function path(t){
 const phase=TAU*smooth((t-.05)/.91);
 const air=smooth((t-.04)/.21)*smooth((.97-t)/.22);
 const plunge=Math.exp(-(((t-skim)/.097)**2));
 const crouch=Math.sin(PI*smooth(t/.118));
 const y=1.04+.56*air-1.719*plunge*air-.063*crouch;
 return point(1.12*(1-cos(phase)),y,1.84*sin(phase))
}
export function kingfisherFlight(age){
 const t=clamp(age/diveLength,0,1);
 const pos=path(t),air=smooth((t-.025)/.15)*smooth((.992-t)/.162);
 const v=unit(sub(path(t+.0003),path(t-.0003)));
 const bias=smooth((t-.08)/.082)*smooth((.91-t)/.092);
 const nose=unit(mix(unit(add(w,f,-.36)),v,bias));
 const wing=air*(1-.88*Math.exp(-(((t-skim)/.075)**2)));
 return {pos,air,nose,wing,splash:age-diveLength*skim}
}
const contact=path(skim);
contact[1]=track(fisher.z,0,0,-.153)[1];
const rest=kingfisherFlight(0);
export function kingfisher(m,s,frame,detail,pick,ripple){
 if(Math.abs(s.z-fisher.z)>11)return;
 // On the uphill run the roost and idle bird lie behind the camera.
 // A dive has a much wider footprint, including its trailing ripples.
 const age=s.time-s.diveAt;
 if(frame.vp&&!(age>=0&&age<diveLength)&&outside(frame.vp,perch,[.88,1.42,.88]))return;
 // A forked willow snag holds both feet above the reeds.
 const at=(x,y,z)=>add(add(add(perch,w,x),U,y),f,z);
 const foot=at(.43,-1.34,.2),fork=at(.23,-.27,.072);
 m.tube([foot,at(.34,-.67,.07),fork,at(.085,-.054,0),at(-.12,-.033,0)],
   [.083,.066,.049,.036,.023],0x835229,M.wood,7);
 m.tube([fork,at(.31,-.13,.14),at(.37,.16,.12)],[.035,.022,.005],0x9c6a37,M.wood,6);
 for(let j=0;j<4;j++){
   const p=at(.31+.018*j,-.076+.067*j,.14);
   const v=unit(add(times(w,j%2?-1:1),U,.65));
   m.ell(add(p,v,.068),[.04,.008,.084],j%2?0xa9bf42:0x708731,M.wing,6,f,cross(f,v),v)
 }
 const now=age>=0&&age<diveLength?kingfisherFlight(age):rest;
 const {pos,nose,wing,air,splash}=now;
 if(splash>=0&&splash<1.04){
   if(splash<.81)ripple(m,contact,splash/.81,1.12);
   if(splash>.23)ripple(m,contact,(splash-.23)/.81,.78);
   const u=splash/.44;
   if(u<1)for(let i=0;i<(detail?12:6);i++){
     const a=i*2.4,r=.43*u+.08;
     const p=add(contact,[cos(a)*r,4*u*(1-u)*(.16+.174*cos(a*3)**2),sin(a)*r]);
     m.ell(p,[.011,.023,.011],0xb8ecee,M.gloss,5)
   }
 }
 if(distance(pos,frame.eye)<.83)return;
 const side=unit(cross(nose,U)),up=cross(side,nose),t=s.time;
 const off=(x,y,z)=>add(add(add(pos,side,x),up,y),nose,z);
 const body=(p,a,b,d,c,k=8,mat=M.wing)=>m.ell(p,[a,b,d],c,mat,k,side,up,nose);
 const restWeight=1-air;
 const peek=restWeight*(s.gentle?0:smooth((sin(t*1.52)-.24)/.76));
 const head=off(0,.126*restWeight+.036-.021*peek,.075+.115*air);
 const axis=unit(add(add(nose,side,.49*restWeight-.58*peek),up,-.08-.42*peek));
 const right=unit(cross(axis,up)),crown=cross(right,axis);
 const face=(x,y,z)=>add(add(add(head,right,x),crown,y),axis,z);
 const spot=(p,a,b,d,c,k=8,mat=M.wing)=>m.ell(p,[a,b,d],c,mat,k,right,crown,axis);
 body(pos,.113,.132,.178+.04*air,0x106693,12);
 body(off(0,-.025,.072),.104,.118,.145,0xe87826,11);
 body(off(0,.093,-.061),.064,.05,.158,0x32d4db);
 m.tube([off(0,.021,-.11),off(0,.026,-.197),off(0,.05,-.31)],[.076,.065,.037],0x14558c,M.wing,7);
 spot(head,.123,.114,.137,0x0b6586,12);
 spot(face(0,-.065,.044),.092,.069,.101,0xffefd0,10);
 m.tube([face(0,-.005,.084),face(0,-.012,.186),face(0,-.022,.374)],[.048,.029,.002],0x192331,M.gloss,7);
 for(const j of [-1,1]){
   spot(face(.098*j,-.022,-.006),.035,.054,.084,0xf38b25);
   spot(face(.088*j,-.055,-.062),.033,.048,.045,0xfff0d7);
   spot(face(.098*j,.012,.042),.028,.032,.062,0x0a3344);
   spot(face(.12*j,.018,.052),.016,.02,.02,0x100c0f,7,M.eye);
   spot(face(.135*j,.024,.059),.004,.005,.005,0xffffff,5,M.light);
   for(let i=0;i<4;i++)spot(face(j*(.044+i*.018),.099-.012*i,.041-.031*i),.012,.01,.038,0x45d6df,5);
   const claw=off(j*.045,-.126,-.007-.08*air);
   m.tube([off(j*.042,-.067,0),claw,add(claw,nose,.054)],[.015,.009,.006],0xe8561d,M.wing,5);
   // The wrist leads the outer primaries. Fold along the dark back
   // just before entering the water and as the feet meet the twig.
   const beat=age>=0?age*TAU*5.4:0;
   const stroke=wing*(.19+sin(beat)*.92);
   const span=add(times(side,j*cos(stroke)),up,sin(stroke));
   const hinge=off(j*.082,.037,.014);
   const wrist=add(add(hinge,span,.025+.146*wing),nose,-.096+.145*wing);
   const axisWing=unit(sub(wrist,hinge)),normal=unit(cross(span,nose));
   m.ell(mix(hinge,wrist,.52),[.065,.039,.127],0x157caa,M.wing,8,unit(cross(normal,axisWing)),normal,axisWing);
   const n=detail?7:4;
   for(let i=0;i<n;i++){
     const u=i/(n-1),tip=add(add(add(wrist,span,wing*(.25-.092*u)),up,-.066*wing*cos(beat-.43*u)),nose,-.12+wing*(.178-.202*u));
     const root=add(wrist,nose,-.134*u*wing);
     const dir=unit(sub(tip,root));
     m.ell(mix(root,tip,.5),[.038,.017,.5*distance(root,tip)],i%2?0x124572:0x146ba5,M.wing,
       6,unit(cross(normal,dir)),normal,dir);
     if(detail)body(add(root,up,.017),.009,.008,.014,0x5cd2d7,5)
   }
 }
 if(!air&&distance(pos,frame.hero)<10.3)pick.push([add(pos,U,.083),fisher])
}
