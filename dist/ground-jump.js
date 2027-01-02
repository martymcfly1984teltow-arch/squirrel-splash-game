// The trajectory owns range, height and flight time. Articulation uses
// the incoming pace and seconds either side of the first wrist contact.
import {smooth,clamp,speeds,elevation,routePoint,lowRoots,padClearance} from './trail.js';
const {sin,cos,abs,min,max}=Math;

export function jumpMotion(s){
 const a=s.groundJump;
 if(!a||s.mode!=='walk'||s.tree||s.transit||s.charging||a.landed==null&&!s.bound)return null;
 const t=a.landed==null?s.bound.t:1,elapsed=t*a.duration;
 const age=a.landed??(elapsed-a.duration);
 const [walk,run,fast]=speeds;
 const moving=smooth(a.speed/walk),jog=smooth((a.speed-walk)/(run-walk));
 const sprint=smooth((a.speed-run)/(fast-run));
 const reach=(.22*moving+.36*jog+.42*sprint)*smooth(a.range/1.6);
 const force=clamp(a.lift-.32,0,1);
 const length=.76*reach+.24*force;
 const drive=smooth(elapsed/(.092-.028*reach));
 const flight=drive*(1-smooth((t-.67-.055*length)/.29));
 const tuck=smooth((t-.24-.135*length)/.29)*(1-smooth((t-.6)/.33));
 const push=drive*(1-smooth((t-.18)/.24));
 const stretch=flight*(1-tuck*(.74-.46*length));
 const brace=smooth((age+.125)/.115)*(1-smooth(age/.128));
 const load=smooth(elapsed/.021)*(1-smooth((elapsed-.021)/.064));
 const forward=clamp(Math.hypot(a.vx??s.vx,a.vz??s.vz)/fast,0,1);
 return {a,age,elapsed,t,tuck,push,stretch,brace,load,forward,length,force,
   // A spring from rest is upright. Running keeps the sternum lower.
   pitch:(.114-.185*length)*push-(.081+.046*length)*brace,
   // Advance the ten Canvas poses on the same clock, with a longer
   // mid-air stretch at speed. Both end frames remain exact.
   phase:t*9+(-.28+.74*length)*sin(t*Math.PI*2),
   recover:.155+.045*force-.049*forward}
}

// The feet gather below the belly for a short hop. Carry the rear feet
// behind the hip longer at speed, then swing them past the pelvis.
// The trailing wrist and opposite hock follow on independent clocks.
export function jumpPad(s,m,pose,j,front){
 const {a,t,length,age,elapsed,forward}=m;
 const lead=j*a.lead,late=front?lead<0:lead>0;
 const delay=(front?0:.058-.014*forward)+(late?.017-.005*forward:0);
 const stance=(front?.105:.118)-.058*forward;
 const plant=age-delay;
 const release=smooth((plant-stance)/(.088-.011*forward));
 const open=smooth(elapsed/(front?.068:.007+.038*smooth(a.speed/speeds[0])));
 if(!open||release===1)return null;
 const u=t+(front?lead:-lead)*.014;
 const fold=smooth((u-.24-.12*length)/.26)*(1-smooth((u-.54)/.25));
 const gather=smooth((u-.39-.11*length)/.28);
 const reach=front?.36+.255*length+.09*m.push-fold*(.219-.095*length):
   -.42-(.133+.114*length)*m.push-.151*length+(.34+.161*length)*gather;
 const lift=front?.154+.103*fold+.052*m.push:.079+.155*gather-.03*m.push;
 const width=j*((front?.111:.134)+.026*fold);
 const p=pose.origin;
 const foot=[p[0]+pose.x[0]*width+pose.z[0]*reach,p[1]+lift,p[2]+pose.x[2]*width+pose.z[2]*reach];
 let roll=front?.22+.78*fold:2.41-2.85*gather;
 // Use fixed points on the path over contact, including on bends and
 // low roots. The spine can keep moving while a loaded paw stays put.
 const takeoff=elapsed<.115;
 const ground=takeoff?1-smooth((elapsed-(front?0:.026))/(front?.064:.081)):
   smooth((age+.132)/.132);
 if(ground){
   const b=s.bound;
   const travel=min(delay,max(0,age));
   const z=takeoff?b.z:(a.z??b.toZ)+(a.vz||0)*travel;
   const x=takeoff?b.x:(a.x??b.toX)+(a.vx||0)*travel;
   const q=routePoint(z,s.side,x),angle=takeoff?a.startYaw:(a.yaw??s.yaw);
   const free=takeoff?smooth((elapsed-(front?0:.022))/(front?.038:.061)):1-smooth((plant+.05)/.05);
   const along=takeoff?(front?.228:-.213+.228*a.seated):
     (front?.232+.085*forward:-.201+.096*forward)+(late?-.016:.016);
   const lateral=j*(front?.108:.134);
   const dz=along*cos(angle)-lateral*sin(angle),dx=along*sin(angle)+lateral*cos(angle);
   const root=lowRoots.find(r=>r.side===s.side&&abs(r.z-z)<1.22);
   const h=elevation(z+dz)+(root?padClearance(root,x+dx,z+dz,0):0);
   const offset=takeoff?free*(front?.106:.054):s.h+free*(front?.034:.099);
   const target=[q.x+q.tx*dz-q.ty*dx,h+.035+offset,q.y+q.ty*dz+q.tx*dx];
   for(let i=0;i<3;i++)foot[i]+=(target[i]-foot[i])*ground;
   roll+=(free*(front?.19:.36)-roll)*ground
 }
 return {foot,roll,weight:open*(1-release),pressure:smooth((plant+.003)/.031)*(1-release)}
}

// Travel down the plume from the heavy root to the light tip. Continue
// through contact so the tail brakes after the wrists, then settles.
export function jumpBrush(m,a){
 const {elapsed,age,length,forward}=m;
 const lag=.087*a;
 const sweep=smooth((elapsed-lag)/.134)*(1-smooth((age+.13-lag)/.205));
 const catchUp=smooth((age+.136-lag)/.159)*(1-smooth((age-.023-lag)/.151));
 const settle=smooth((age-lag)/.107)*(1-smooth((age-.107-lag)/.123));
 const tip=a*a;
 return {
   high:tip*((.102-.22*length)*sweep+(.139+.051*length)*catchUp-(.092-.034*forward)*settle),
   rear:a*(-.097*length*sweep+.084*catchUp),
   side:m.a.lead*tip*(.087*sweep-.079*catchUp+.033*settle)
 }
}
