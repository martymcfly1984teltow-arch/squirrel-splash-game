import {add,sub,cross,unit,U,X,Z,MAT as M,TAU} from './mesh.js';
import {groundAt} from './districts.js';
import {waterLevel} from './valley.js';
const {sin,cos,abs,min,max}=Math;
const clip=t=>min(1,max(0,t));
// Each tip has its own period. The fall starts at rest, and the ring
// starts at impact. Both renderers use the same metre and second units.
export const caveTips=[
 [108.35,1.32,2.24,2.46,.22],[110.2,-1.28,1.94,3.3,1.65],
 [112.15,1.46,2.49,2.83,1.14],[114.37,-1.19,2.16,2.57,.79],
 [116.18,1.41,2.05,3.01,2.47],[118.24,-1.37,2.37,2.74,.44]
].map(([z,x,y,period,phase])=>({z,x,y,period,phase,flight:Math.sqrt((y-waterLevel(z))/4.905)}));
export function drip(tip,t){
 const age=(t+tip.phase)%tip.period,after=age-tip.flight;
 return {height:max(waterLevel(tip.z),tip.y-4.905*age*age),
   radius:after<0?0:.043+.42*after,fade:after<0?0:clip(1-after/1.12)}
}
// A loose binding rolls slightly about the centre of the deck. A wake
// needs actual motion and always trails the stern, also in reverse.
export function raftMotion(s){
 const speed=clip((s.speed-.06)*.58),t=s.gentle?0:s.time;
 const roll=s.gentle?0:(.024+.016*speed)*sin(t*2.08)+.009*sin(t*3.71);
 const dir=s.dz<0?-1:1;
 return {roll,dir,speed,phase:t*.58}
}
// Local x runs between the eyes, local z points towards the nose. Pitch
// follows the tangent to the animal's path, including the trout's jump.
function pose(m,p,axis){
 const f=unit(axis),a=unit(cross(U,f)),b=cross(f,a);
 const at=(x,y,z)=>add(add(add(p,a,x),b,y),f,z);
 const body=(x,y,z,w,h,d,c,mat=M.solid,k=7)=>m.ell(at(x,y,z),[w,h,d],c,mat,k,a,b,f);
 const limb=(points,width,c)=>m.tube(points.map(q=>at(...q)),width,c,M.solid,6);
 const eyes=(x,y,z,r)=>{
   for(const side of [-1,1]){
     body(x*side,y,z,r,r,r,0x15120e,M.gloss);
     body((x+.38*r)*side,y+.42*r,z+.76*r,r*.24,r*.23,r*.22,0xfffcdd,M.light,5)
   }
 };
 return {at,body,limb,eyes}
}
function ring(m,p,r){
 const dots=Array.from({length:13},(_,j)=>add(p,[r*cos(TAU*j/12),0,r*sin(TAU*j/12)]));
 m.tube(dots,dots.map(()=>.007*(1-r)),0xc3eeec,M.gloss,3)
}
function trout(m,water,z,x,t){
 const cycle=t%3.74,air=clip(cycle/.84),dive=sin(Math.PI*air);
 const drift=cycle>.84?(cycle-.84)/2.9:0;
 const arc=3.46*air*(1-air)-.095-.11*sin(drift*Math.PI);
 const p=water(z+air*1.52-1.52*drift,x+.15*sin(t*3),arc);
 const {body,eyes,limb}=pose(m,p,[.24*cos(t*3),cycle<.84?2.27*(1-2*air):0,-1]);
 body(0,0,0,.063,.1,.289,0x7f9b88,M.gloss,9);
 body(0,-.038,.017,.062,.07,.244,0xd1d8b8,M.gloss);
 const swish=sin(21*t)*.08;
 limb([[0,0,-.16],[swish,0,-.28],[swish*1.2,.087,-.37]],[.071,.032,.009],0xab7848);
 limb([[swish,0,-.28],[swish*1.2,-.079,-.364]],[.029,.008],0xc38860);
 for(const side of [-1,1]){
   body(side*.059,0,.005,.009,.023,.173,0xe29276,M.gloss);
   for(let j=0;j<4;j++)body(.054*side,.052+.009*sin(j*4),.088-j*.057,.011,.01,.012,0x32351a,M.solid,5)
 }
 eyes(.038,.03,.19,.018);
 if(cycle<1.53){
   const landing=cycle>.76;
   const o=water(z+(landing?1.52:0),x,.038);
   const v=(landing?cycle-.76:cycle);
   ring(m,o,.12+v*.75);
   for(let j=0;j<9;j++){
     const a=j*2.39,y=v*(2.5+.7*sin(j*5)-5*v);
     if(y>0)m.ell(add(o,[cos(a)*v*.72,y,sin(a)*v*.72]),[.016,.031,.015],0xdafeff,M.gloss,5)
   }
 }
}
function frog(m,p,t){
 const leap=clip((t%6.4-2.2)/.48),k=4*leap*(1-leap);
 const {body,limb,eyes}=pose(m,add(p,U,.09+k*.31),[-Math.sign(p[0]),0,1.3]);
 body(0,0,0,.104,.09+.006*sin(6*t),.148,0x60952f);
 body(0,.05,.074,.121,.078,.107,0x8dbd3f);
 body(0,.016,.115,.104,.047,.075,0xefdf87);
 for(const side of [-1,1]){
   body(.077*side,.114,.11,.041,.045,.049,0xcbc43a);
   limb([[.075*side,0,0],[.17*side,-.04,-.09],[.12*side,-.08,-.03-.23*k]],[.046,.028,.016],0x50852b);
   limb([[.09*side,.04,.06],[.148*side,-.067,.109],[.127*side,-.08,.177]],[.024,.018,.014],0x9dae36)
 }
 eyes(.083,.136,.14,.024)
}
function dragonfly(m,p,t){
 const {at,body,limb}=pose(m,p,[cos(t),.1,sin(t)]);
 limb([[0,0,-.22],[0,.016,-.05],[0,0,.041]],[.009,.014,.028],0x19cbcd);
 body(0,.014,.054,.04,.033,.031,0x145582,M.gloss);
 for(const side of [-1,1])for(const z of [-.06,.02]){
   const wing=unit(sub(at(.185*side,.102*sin(49*t+z),z),p));
   m.ell(add(p,wing,.123),[.116,.005,.031],0xb0ecec,M.gloss,6,wing,U,unit(cross(wing,U)))
 }
}
function kingfisher(m,p,t){
 const a=t*.95,flight=add(p,[1.32*sin(a),.53+.9*cos(a)**2,1.05*cos(a)]);
 const {at,body,limb,eyes}=pose(m,flight,[cos(a),-.56*sin(2*a),-sin(a)]);
 body(0,0,0,.093,.119,.218,0x167595,M.gloss);
 body(0,-.051,.055,.092,.098,.172,0xf68528);
 body(0,.073,.131,.114,.103,.119,0x146ba0);
 body(0,.001,.17,.086,.055,.064,0xffe6bb);
 limb([[0,.062,.2],[0,.041,.417]],[.034,.002],0x23221d);
 eyes(.091,.087,.185,.021);
 for(const side of [-1,1]){
   body(side*.087,.041,.12,.028,.037,.081,0xd76522);
   const up=.27*sin(t*16.1),fwd=.18*cos(t*16.1);
   for(let j=0;j<6;j++){
     const u=j/5;
     limb([[side*.042,.02,.046-u*.16],[side*.21,up*.55+.08,.07+fwd*.6-u*.244],[side*(.42-.104*u),up,-.01+fwd-.23*u]],[.064,.052,.006],j<2?0x16aacc:0x155382)
   }
 }
}
function otter(m,p,t){
 const head=.07+.09*sin(t*1.2);
 const {body,eyes,limb}=pose(m,p,[cos(.8*t),0,sin(.8*t)]);
 const brown=0x66371c;
 body(0,.014,0,.153,.144,.423,brown,M.gloss,10);
 body(0,head,.35,.155,.145,.154,0x88512b,M.gloss,10);
 body(0,head-.054,.438,.137,.089,.092,0xdeb67d);
 body(0,head,.519,.052,.033,.023,0x1e130d,M.gloss);
 for(const d of [-1,1]){
   body(d*.121,head+.095,.29,.04,.051,.035,brown);
   body(d*.055,head-.022,.478,.071,.053,.051,0xf3d5a1);
   for(let i=0;i<3;i++)limb([[.09*d,head-.018,.49],[.221*d,head-.07+.039*i,.54]],[.003,.0009],0xfedebb)
 }
 eyes(.084,head+.047,.448,.025);
 limb([[0,0,-.26],[.14*sin(6*t),.026,-.531],[.15*cos(6*t),-.017,-.75]],[.095,.056,.012],brown)
}
function salamander(m,p,t){
 const {body,eyes,limb}=pose(m,p,[.655,.07,.46]);
 const ink=0x141418;
 body(0,0,0,.086,.06,.22,ink,M.gloss);
 body(0,.012,.191,.1,.053,.108,ink,M.gloss);
 limb([[0,0,-.11],[.041,0,-.27],[.101*sin(t),0,-.43],[.075*cos(t),0,-.58]],[.065,.047,.032,.004],ink);
 for(const d of [-1,1]){
   for(let j=0;j<6;j++)body(d*(.047+.012*sin(8*j)),.045,.207-.066*j,.022,.014,.032,0xf9b813);
   for(const z of [-.1,.135])limb([[.06*d,0,z],[.14*d,.002,z-.063],[.172*d,-.04,z+.013]],[.026,.018,.014],ink)
 }
 eyes(.068,.042,.237,.019)
}
export function wildlife(m,s){
 const near=(z,span=10)=>abs(s.z-z)<span,t=s.time;
 const water=(z,x,h)=>groundAt(s.region,z,x,false,waterLevel(z)+h);
 if(near(24,22)){
   for(const [z,x] of [[17,-1.34],[22.7,1.46],[29.4,-1.29]])if(near(z))trout(m,water,z,x,t+.46*z);
   for(const [z,x] of [[16.9,1.94],[25.4,-1.88],[31,1.83]])if(near(z)){
     const leaf=water(z,x,.046+.01*sin(z+4*t));
     m.ell(leaf,[.364,.024,.293],0x548131,M.solid,10);
     frog(m,leaf,t+z);dragonfly(m,add(leaf,[.72*sin(z+t),.47+.184*sin(4*t),.88*cos(.75*t)]),t+z)
   }
   if(near(20))kingfisher(m,water(20,0,.24),t);
   if(near(32))otter(m,water(32+.86*cos(t*.8),1.25+.78*sin(t*.8),.025),t);
 }
 for(const z of [8.6,64.7,88,102.2,148])if(near(z,8)){
   const p=groundAt(s.region,z,1.24,false,.047);
   m.ell(p,[.54,.21,.4],0x68735a,M.stone);salamander(m,add(p,U,.24),t)
 }
}
