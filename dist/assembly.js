// One clock for the paws, the joinery, the camera and the sound cues.
// Bench coordinates in metres, with Sammy behind the work and +z towards us.
export const BUILD_TIME=8, SIZE=.72;
export const mark={x:.105,z:-.535};
export const blows=[2.68,3.54,4.09,6.17];
export const cues=[[1.24,'liftWood'],[2.34,'fitWood'],[4.56,'liftWood'],[5.51,'fitWood'],[6.68,'putDown'],
 ...blows.map(t=>[t,'knock'])].sort(([a],[b])=>a-b);
const {sin,cos,PI}=Math;
const ease=v=>(v=Math.max(0,Math.min(v,1)),v*v*(3-2*v));
const lerp=(a,b,u)=>a+(b-a)*u;
const mix=(a,b,u)=>a.map((v,i)=>lerp(v,b[i],u));
const ramp=(t,a,b)=>ease((t-a)/(b-a));
export const buildView=t=>ramp(t,0,.69)*ramp(t,BUILD_TIME,7.57);
export const buildTime=s=>s.assembly?.time??(s.album?.built?BUILD_TIME:0);
export function buildLabel(t){
 return t<1.2?'Sammy greift nach dem Holz':t<2.64?'Böcke und Ablage einsetzen':
   t<4.4?'Gestell festklopfen':t<5.55?'Werkplatte auflegen':t<6.68?'Platte befestigen':'Die Werkbank steht!';
}

// Each piece keeps its dimensions throughout. The top waits on the
// right, with its long axis pointing into the clearing. Lift it clear
// of the rails before turning it over the two trestles.
export function timberPose(id,t){
 const side=id===0?-1:1;
 if(id<2){
   const u=id?ramp(t,1.24,2.18):ramp(t,1.71,2.39);
   const roll=side*(1-u)*PI/2;
   return {x:side*lerp(.244,.568*SIZE,u),y:lerp(.057,.246*SIZE,u)+.152*sin(PI*u),
     z:lerp(-.086,0,u),roll,yaw:0}
 }
 if(id===4){
   const lift=ramp(t,4.56,5.04),turn=ramp(t,4.76,5.39),lower=ramp(t,5.06,5.51);
   return {x:.68*(1-turn),y:.055+.535*lift-(.59-.546*SIZE)*lower,
     z:-.018*(1-turn)+.071*sin(PI*turn),roll:.118*(lift-lower),yaw:(1-turn)*PI/2}
 }
 const rail=id===2,u=rail?ramp(t,2.12,2.62):ramp(t,1.91,2.45);
 return {x:0,y:lerp(.049,(rail?.35:.21)*SIZE,u)+(rail?.17:.053)*sin(PI*u),
   z:lerp(rail?.165:.369,rail?-.177*SIZE:0,u),roll:0,yaw:0}
}

export const headLength=.315,faceDepth=.128,toolScale=.84;
const restHeight=.602*SIZE;
// Compute the wrist back from the face at impact. Each tap seats the
// peg a little deeper. Between blows the wrist rises and the head arcs.
export function hammerPose(t){
 const r=(a,b)=>ramp(t,a,b);
 const top=r(4.22,4.55);
 const raise=.54-.27*r(.39,1.1)+.73*r(1.71,2.31)-r(2.42,blows[0])
   +.87*(r(2.7,3.31)-r(3.35,blows[1]))+.83*(r(3.56,3.93)-r(3.94,blows[2]))
   +.42*r(4.11,4.31)-.28*r(4.31,4.62)+.47*r(5.52,5.96)-.61*r(5.98,blows[3]);
 const peg=.032*(1-r(2.68,2.73))+.026*(1-r(3.54,3.59))+.022*(1-r(4.09,4.14))+
   .033*(r(5.5,5.55)-r(6.17,6.22));
 const park=r(6.25,6.68),away=r(4.15,4.54)-r(5.44,5.82);
 const yaw=lerp(-.855,-1.9,park)-.61*away;
 const crouch=r(.38,1.12)-r(1.33,1.96);
 const pitch=1.39*raise+.19*sin(PI*park)+.28*(crouch+away);
 const pin=[-.568*SIZE,lerp(.479*SIZE,restHeight,top)+peg,-.193*SIZE];
 const grip=[pin[0]-sin(-.855)*headLength*toolScale-.061*raise+.095*away+.051*crouch,
   pin[1]+faceDepth*toolScale+.213*raise-.302*crouch-.154*away+.242*r(4.58,5.04)*(1-r(5.42,5.99)),
   pin[2]-cos(-.855)*headLength*toolScale-.049*raise-.061*away+.018*crouch];
 const hand=mix(grip,[-.048,restHeight+.064*toolScale,.022],park);
 hand[1]+=.076*sin(PI*park);
 return {raise,hand,pitch,yaw,roll:park*PI/2,pin,peg,park}
}

export function builderPose(t){
 const r=(a,b)=>ramp(t,a,b);
 const first=r(.53,1.24)-r(1.27,1.98),reach=r(4.03,4.56)-r(4.57,5.07);
 const hit=blows.reduce((v,k)=>v+r(k-.2,k)-r(k+.035,k+.28),0);
 const proud=r(6.75,7.31),clasp=r(6.7,7.23),bend=first+.8*reach;
 const b=timberPose(1,t),top=timberPose(4,t),hammer=hammerPose(t);
 // Fingers follow a point on the moving rail, then the back edge of
 // the plate. The two hands come together only after releasing the tool.
 const rail=[b.x+.154*sin(b.roll),b.y+.205*cos(b.roll)+.073*sin(b.roll),b.z-.132];
 const lift=[top.x+.21*cos(top.yaw)-.184*sin(top.yaw),
   top.y+.074-.21*sin(top.roll),top.z-.21*sin(top.yaw)-.184*cos(top.yaw)];
 const rest=[.305,.419,-.258];
 let left=mix(rest,rail,r(.59,1.23)-r(2.85,3.34));
 left=mix(left,lift,r(4.02,4.56)-r(6.32,6.73));
 const right=mix(hammer.hand,[.052,.513,-.307],clasp);
 right[1]+=.067*sin(PI*clasp);
 return {weight:r(0,.44)*r(BUILD_TIME,7.76),hammer,right,left:mix(left,[.155,.523,-.307],clasp),proud,
   bend,lean:.19*first+.145*reach+.059*hit+.047*(r(5.04,5.53)-r(6.68,7.1)),
   sway:.074*first+.153*reach-.071*(r(2.21,2.68)-r(4.08,4.35))-.042*hit,
   look:.32-.59*r(.52,1.18)+.78*r(1.7,2.49)-1.04*r(3.95,4.5)+.98*r(4.74,5.53)-.577*proud,
   nod:-.146-.205*bend-.071*hit+.221*proud-.124*sin(PI*r(7.21,7.68)),
   lift:.054*hammer.raise-.037*hit+.048*proud-.016*sin(PI*r(7.21,7.68))}
}
