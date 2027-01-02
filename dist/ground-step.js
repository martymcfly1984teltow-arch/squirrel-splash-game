// The trail measures progress down the centre line. A paw on the inside
// of a bend actually travels less far, especially on the parallel paths.
// Measure ground motion here, on the physics clock. Rendering a frame a
// second time (a photo or a change of detail) must not advance a foot.
import {routePoint,homePoint,bend,offset,clamp,smooth,padPhase,strideLength} from './trail.js';

const {atan2,cos,sin,hypot,min,max}=Math;

function frame(s){
 if(s.region){
   const path=z=>bend(s.region,z,s.secret);
   const slope=(path(s.z+.17)-path(s.z-.17))/.34,len=hypot(slope,1);
   return {x:path(s.z)+s.x,y:-s.z,tx:slope/len,ty:-1/len}
 }
 if(s.homeRun)return homePoint(s.z,s.x);
 const lane=s.x+offset(s)+s.shift,p=routePoint(s.z,s.side,lane);
 // Convert metres along the tangent back to trail stations for the
 // height lookup. The inside lane is much shorter than the outside.
 if(s.side||Math.abs(lane)>.05){
   const a=routePoint(s.z-.5,s.side,lane),b=routePoint(s.z+.5,s.side,lane);
   p.scale=clamp((b.x-a.x)*p.tx+(b.y-a.y)*p.ty,.55,1.45)
 }
 return p
}

// A direction tap can turn the whole animal without advancing its gait.
// Count the turn in radians so an interrupted turn, a full U-turn and
// the same movement at another refresh rate all put weight on a paw.
function redirect(path,s,dt,error){
 const remaining=Math.abs(error),arc=path.arc;
 if(remaining>2.02&&!s.duck&&!s.openingPose&&!arc){
   const sign=remaining>3.105?Math.sign(s.spin||s.steer||1):Math.sign(error);
   path.arc={sign,from:s.yaw,length:remaining,age:0,end:0,rest:!path.flow}
 }
 const a=path.arc;
 if(!a){path.pivot=0;return}
 a.age+=dt;
 if(a.end||remaining<.82||a.age>.37||Math.sign(error)!==a.sign&&remaining<3.08)a.end+=dt;
 path.pivot=smooth(a.age/.068)*(1-smooth(a.end/.127));
 if(a.end>=.127)path.arc=null
}

// Stop at the same spot as before, but give the limbs time to finish
// the last stroke. The ground speed can reach zero before either pair
// of feet has come down. Avoid triggering a stop on a change of pace.
function transfer(path,s,dt,before){
 const arrest=s.speed<before*Math.exp(-dt*23)||s.speed<.023;
 if(path.flow==null)path.flow=s.drive>.5&&before>.1?1:0;
 if(arrest&&!path.stopping){
   path.brace=path.flow*min(1,before/3.5+.25);
   path.stopAge=0;
   for(const pad of path.pads){
     pad.loaded=pad.fixed&&path.stride>.78;
     if(pad.loaded){pad.plantX=pad.x;pad.plantZ=pad.z}
   }
 }
 if(!arrest&&path.flow===0)path.launchAge=0;
 path.stopping=arrest;
 path.flow=clamp(path.flow+dt*(arrest?-5.1:5.5),0,1);
 path.stride=smooth(path.flow)*(1-path.pivot);
 if(path.launchAge!=null)path.launchAge+=dt;
 if(path.stopAge!=null)path.stopAge+=dt;
 path.gather=clamp((path.gather||0)+dt*(arrest&&!path.arc?23:-12),0,1);
 const pulse=(age,start,width)=>age==null?0:sin(Math.PI*clamp((age-start)/width,0,1))**2;
 path.load=pulse(path.launchAge,0,.126)*(1-path.pivot);
 path.push=pulse(path.launchAge,.057,.161)*path.stride;
 path.catch=(path.brace||0)*pulse(path.stopAge,0,.146);
 path.settle=(path.brace||0)*pulse(path.stopAge,.059,.19);
 if(path.launchAge>.22)path.launchAge=null;
 if(path.stopAge>.25)path.stopAge=null
}

export function stepPath(s,dt,before,error){
 const v=s.valley;
 if(s.mode!=='walk'||s.h||s.bound||s.transit||s.ascent||s.assembly||s.groom||s.charging||
    v&&(v.raft||v.climbing||v.swim||v.swing!=null)){
   s.groundGait=null;
   return null
 }
 const path=s.groundGait??={pads:Array.from({length:4},()=>({})),turn:0};
 const prev=path.point,p=path.point=frame(s);
 path.distance=0;
 let rate=0;
 if(prev){
   const d=hypot(p.x-prev.x,p.y-prev.y);
   // A portal or an assisted lane change isn't one giant step.
   if(dt>0&&d<max(.18,dt*9)){
     path.distance=d;
     rate=atan2(prev.tx*p.ty-prev.ty*p.tx,prev.tx*p.tx+prev.ty*p.ty)/dt
   }else for(const pad of path.pads)pad.fixed=false
 }
 path.turn+=(clamp(rate,-3,3)-path.turn)*(1-Math.exp(-dt*20));
 redirect(path,s,dt,error);
 transfer(path,s,dt,before);
 if(!path.launchAge||!path.start)path.start=prev||p;
 return path
}

// Keep the different timing of walk and bound from reversing the free
// pair of legs during a quick acceleration. The right pair sets the beat
// for the footfall sounds. The left pair closes up over several steps.
export function padTiming(gait,front,side,slow,rapid,delay){
 const stagger=delay??(.071+.429*slow);
 const phase=(gait+padPhase(front,slow)+(side<0?stagger:0))%1;
 const contact=(front?.292:.276)*(1-slow)+.535*slow-.066*rapid;
 return {phase,contact}
}

// Five short diagonal steps around the planted pair. Each pair travels
// only on its free half of the stroke. The other turns under the body
// with its toes still facing the same direction on the trail.
function pivotPad(foot,path,front,side,angle){
 const a=path.arc;
 if(!a||!path.pivot){foot.lift=foot.twist=0;foot.support=null;return}
 // Half strokes at the start and end keep both pairs on the same
 // heading when the turn begins and when it comes to rest.
 const u=clamp((angle-a.from)*a.sign/a.length,0,1)*4;
 const step=Math.round(u),t=step===0?2*u:step===4?2*u-7:u-step+.5;
 const free=(side===a.sign)===!!front;
 const swing=free===(step%2===0);
 const from=max(0,step-1),to=min(4,step+1);
 const aim=swing?from+(to-from)*smooth(t):step;
 foot.twist=(aim-u)*a.sign*a.length/4;
 foot.lift=swing?sin(Math.PI*t)**2:0;
 const p=path.point;
 if(!swing||step===0){
   if(!foot.support||foot.support.step!==step)foot.support={x:p.x,z:p.y,step}
 }
 const support=foot.support,grip=swing?1-smooth(t):1;
 const dx=support?support.x-p.x:0,dz=support?support.z-p.y:0;
 const hold=grip*(1-smooth((hypot(dx,dz)-.055)/.144));
 foot.holdX=dx*hold;foot.holdZ=dz*hold
}

export function stepPads(s,path,advance,slope,dt){
 // Retain the outgoing gait during braking. Otherwise the sudden switch
 // from bound to walk can move one wrist by half a stride in one frame.
 const hold=path.stopping&&path.flow>0,rate=dt*7;
 const ease=(last,value)=>last==null||!path.flow?value:hold?last:last+clamp(value-last,-rate,rate);
 const slow=path.slow=ease(path.slow,max(s.crouch,s.creep));
 const rapid=path.rapid=ease(path.rapid,s.rapid);
 const delay=.071+.429*slow;
 if(path.delay==null||!path.flow)path.delay=delay;
 else{
   const gap=(1-path.stride)*dt*2.7;
   path.delay+=clamp(delay-path.delay,-advance*.57-gap,advance*.75+gap)
 }
 const p=path.point,a=atan2(p.ty,p.tx)+s.yaw,f=cos(a),g=sin(a);
 const stride=strideLength(slow,rapid)*s.strideFactor;
 const grade=Math.atan(slope);
 for(let i=0;i<4;i++){
   const foot=path.pads[i],front=i%2,side=i<2?-1:1;
   pivotPad(foot,path,front,side,s.yaw);
   const {phase,contact}=padTiming(s.gait,front,side,slow,rapid,path.delay);
   if(phase<contact&&path.flow>.01&&path.pivot<.5&&!s.openingPose&&!s.duck){
     if(!foot.fixed){
       const x=side*(front?.108:.134);
       const reach=(front?.228:-.213)+stride*(1-side*s.strideTurn)*(contact*.5-phase);
       const z=reach*cos(grade)-.036*sin(grade);
       foot.x=p.x+z*f-x*g;foot.z=p.y+z*g+x*f;
       foot.angle=a;foot.fixed=true
     }
     foot.weight=1
   }else{
     foot.fixed=false;
     // Carry the last few millimetres of correction through toe-off.
     foot.weight=foot.weight?min(foot.weight,1-smooth((phase-contact)/.13)):0
   }
 }
 path.angle=a
}
