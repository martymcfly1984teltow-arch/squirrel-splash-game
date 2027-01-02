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

export function stepPath(s,dt){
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
   if(d<max(.18,dt*9)){
     path.distance=d;
     rate=atan2(prev.tx*p.ty-prev.ty*p.tx,prev.tx*p.tx+prev.ty*p.ty)/dt
   }else for(const pad of path.pads)pad.fixed=false
 }
 path.turn+=(clamp(rate,-3,3)-path.turn)*(1-Math.exp(-dt*20));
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

export function stepPads(s,path,advance,slope){
 const slow=max(s.crouch,s.creep),delay=.071+.429*slow;
 if(path.delay==null||s.drive<.9)path.delay=delay;
 else path.delay+=clamp(delay-path.delay,-advance*.57,advance*.75);
 const p=path.point,a=atan2(p.ty,p.tx)+s.yaw,f=cos(a),g=sin(a);
 const stride=strideLength(slow,s.rapid)*s.strideFactor;
 const grade=Math.atan(slope);
 for(let i=0;i<4;i++){
   const foot=path.pads[i],front=i%2,side=i<2?-1:1;
   const {phase,contact}=padTiming(s.gait,front,side,slow,s.rapid,path.delay);
   if(phase<contact&&s.speed>.08&&!s.openingPose&&!s.duck){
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
