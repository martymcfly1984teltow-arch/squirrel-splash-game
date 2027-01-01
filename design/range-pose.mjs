// Offline, articulated projection of Sammy's normal rig for the practice range.
// All anchors are in the seated animal's local space. The left paw and
// wooden fork share one transform. The right paw carries the nut to the cup.
import {add,sub,dot,unit,times,mix,axes,cross,U,Z,MAT as M} from '../dist/mesh.js';
import {placeKit} from '../dist/sling-wood.js';
const {sin,cos,PI,max,min,sqrt}=Math;
const ease=t=>{t=min(1,max(0,t));return t*t*(3-2*t)};
const lerp=(a,b,t)=>a+(b-a)*t;
const arc=(a,b,t,lift)=>add(mix(a,b,t),lift,4*t*(1-t));
const chestnut=0x943e13,gilt=0xffc15d,leather=0x562914;
function seed(m,q){
 const cap=add(q,U,.027);
 m.ell(q,[.037,.044,.037],0xf1a635,M.wood,12);
 m.ell(cap,[.04,.019,.04],0x905027,M.wood,12);
 for(let i=0;i<13;i++){
   const a=2*PI*i/13;
   m.ell(add(cap,[.032*cos(a),0,.032*sin(a)]),[.006,.009,.006],0xb76423,M.wood,5)
 }
 m.tube([add(cap,U,.011),add(cap,[.007,.03,.004])],[.006,.003],leather,M.wood,6);
 m.ell(add(q,[.03,.002,.022]),[.004,.012,.004],gilt,M.gold,6)
}
function carved(m,grip,axis,side,normal,cup){
 const q=(x,y,z=0)=>add(grip,axes(side,axis,normal,x,y,z));
 const line=(path,r,c,t=M.wood,k=10)=>m.tube(path,typeof r==='number'?path.map(()=>r):r,c,t,k);
 const ring=(x,y,r,d,c)=>line(Array.from({length:13},(_,i)=>q(x+cos(i*PI/6)*r,y,sin(i*PI/6)*r)),d,c,M.rope,6);
 line([q(0,-.116),q(0,-.042),q(0,.044),q(0,.086)],[.027,.023,.023,.034],chestnut);
 for(let i=0;i<8;i++)ring(0,-.099+i*.02,.024,.0046,0x602713);
 m.ell(q(0,-.116),[.031,.014,.031],gilt,M.gold,8,side,axis,normal);
 for(const d of [-1,1]){
   const tip=q(d*.114,.258);
   line([q(0,.065),q(.016*d,.099),q(.085*d,.151),q(.109*d,.188),tip],[.031,.037,.026,.026,.024],0xd97a26);
   line([q(.02*d,.09,.028),q(.089*d,.15,.022),q(.11*d,.189,.023)],.003,gilt);
   m.ell(tip,[.024,.006,.024],gilt,M.wood,10,side,axis,normal);
   for(let j=0;j<4;j++)ring(d*(.11+.001*j),.212+j*.011,.025,.0066,j%2?0xaaba45:0x667924);
   m.ell(q(d*.103,.197,.025),[.01,.016,.009],0xff9f22,M.amber,8,side,axis,normal);
   const end=add(cup,side,d*.031);
   line([q(d*.111,.233,.021),end],.008,0xb7bd4b,M.rope,8);
   line([q(d*.117,.229,.024),add(end,U,-.007)],.003,0x687423,M.rope,5)
 }
 m.ell(cup,[.047,.031,.011],leather,M.leather,10,side,axis,normal)
}
function elbow(root,at,pole){
 const delta=sub(at,root),v=unit(delta);
 const bend=unit(add(pole,v,-dot(pole,v)));
 const length2=dot(delta,delta);
 return add(mix(root,at,.48),bend,sqrt(max(.002,.198**2-.25*length2)))
}
export function practicePose(t,aim=0){
 const k=(a,b)=>ease((t-a)/(b-a)),peak=(a,b,c)=>k(a,b)-k(b,c);
 const reach=k(0,8),lift=k(8,16),present=k(13,29);
 const bagReach=k(29,35),pick=k(35,42),feed=k(41,52);
 const flex=k(52,62),loose=k(62,65),tip=flex-loose;
 const kick=peak(62,65,73)-.22*peak(66,72,76),letGo=k(64,76);
 const load=peak(29,36,49),draw=peak(0,9,24),aiming=flex-k(65,76);
 const turn=k(6,29),shoulder=k(36,55)-k(66,76);
 const tension=tip-.146*peak(64,66,69)+.05*peak(66,69,72);
 const yaw=lerp(-1.88,-4.46,turn)-1.144*shoulder;
 const pose={
   open:k(29,35)-k(38,45),
   sway:[-.033*draw+.03*load-.042*shoulder,-.034*draw-.029*load-.026*aiming+.023*kick,.02*draw+.033*load-.047*aiming+.082*kick],
   nod:-.42*draw-.45*load-.13*peak(41,48,53)+.045*aiming+.052*kick,
   look:-.67*draw+.73*load+.16*present-.22*shoulder+.084*aim*aiming,
   camera:{yaw,pitch:.055+.089*shoulder+.06*load,radius:1.88-.29*shoulder,
     focus:[-.087*draw+.078*load+.192*shoulder,.672+.120*shoulder-.011*aiming,-.025-.12*shoulder],lens:625-26*turn+39*shoulder},
   tail:(q,a)=>add(q,[-.34,-.58,.1],ease(a/.64)),
   hands:{},
   gear(m,mid,x,back,spine,bag){
     const belt=add(mid,axes(x,back,spine,-.173,.138,.039));
     const face=unit(add(times(x,-.75),back,.67)),up=unit(add(spine,cross(face,spine),-.25));
     const beltGrip=add(belt,up,-.084);
     placeKit(m,'holder',beltGrip,unit(cross(up,face)),up,face,.82);
     const low=add(beltGrip,up,.049);
     const raised=add(add(low,up,.174),x,-.062);
     const hand=add([-.05+.204*shoulder,.437+.057*shoulder,-.365],[.04+.043*aim,.059-.029*Math.abs(aim),-.026],aiming);
     const grip=arc(mix(low,raised,lift),add(hand,[0,.034,.05],kick),present,[-.17,.085,0]);
     const axis=unit(mix(up,unit([.104+.173*aiming,.96,.175*aiming]),present));
     const aimNormal=unit([-.22-.235*aim*aiming,-.08,1]);
     const side=unit(cross(axis,unit(mix(face,aimNormal,present))));
     const normal=unit(cross(side,axis));
     const cup=add(add(grip,axis,.209+.034*tension),normal,.016+.197*tension);
     carved(m,grip,axis,side,normal,cup);
     const resting=[-.157,.236,-.199];
     const left=arc(resting,add(grip,normal,.008),reach,[-.136,-.022,0]);
     const start=[.153,.234,-.201],lip=add(bag,[.025,.093,.003]);
     const carry=arc(lip,[.371,.598,-.033],pick,[.058,.047,0]);
     const nut=add(cup,normal,-.009);
     const acorn=arc(carry,nut,feed,[.094,.018,-.112]);
     const place=add(acorn,[.021,-.054,.018]);
     const recoil=add([.206,.649,-.127],[.063,-.034,.085],kick);
     const right=mix(arc(start,place,bagReach,[.127,.074,.04]),arc(recoil,start,letGo,[.06,0,.03]),loose);
     if(t>=35&&t<=64)seed(m,acorn);
     pose.acorn=acorn;pose.grip=grip;pose.holder=beltGrip;pose.pocket=lip;
     for(const j of [-1,1]){
       const at=j<0?left:right;
       const root=add(mid,[.13*j,.145,-.057]);
       pose.hands[j]={at,elbow:elbow(root,at,[.64*j,-1,.29]),
         angle:j<0?.45*reach:.21*(1-bagReach)-.79*(bagReach-letGo),
         curl:j<0?.69-.58*reach:.72-.86*bagReach+.86*letGo}
     }
   }
 };
 return pose
}
