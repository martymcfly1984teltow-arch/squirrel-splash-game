// The renderers can sample the same pose several times per tick. Move
// handholds and counterweights on the physics clock, never while drawing.
import {branchBend,clamp,smooth,padPhase} from './trail.js';

const {abs,cos,sin,PI,min,max,exp}=Math;
const follow=(a,b,rate,dt)=>a+(b-a)*(1-exp(-rate*dt));

function stance(i,heading){
 const front=i%2,side=i<2?-1:1;
 const reach=front?.262:-.246,width=side*(front?.106:.125);
 return {z:reach*cos(heading)-width*sin(heading),
   angle:clamp((width*cos(heading)+reach*sin(heading))*3.2,-.89,.89),
   heading,lift:0}
}

export function stepCrown(s,dt,inset,wrap,wasHooked,advance){
 // Keep the last grip through the start of a drop. The renderer blends
 // it into the take-off pose while the hocks are still under load.
 if(s.transit?.kind==='bough'&&s.transit.elapsed<.19)return;
 const tree=s.tree;
 if(!tree||s.perch!==1||s.hook||s.impact||s.transit||
    (s.mode!=='top'&&s.mode!=='swing')||s.inset<=0){
   if(s.crownGait)s.crownGait=null;
   return
 }
 const k=s.band,metre=tree.chord/tree.span;
 const dx=(inset-s.inset)*metre;
 const heading=-PI*smooth(s.backing||0);
 let g=s.crownGait;
 if(!g||g.tree!==tree||g.band!==k||wasHooked){
   g=s.crownGait={tree,band:k,heading,brushHeading:heading,pivot:0,phase:s.gait,lean:0,root:0,tip:0,tipSpeed:0,
     pads:Array.from({length:4},(_,i)=>stance(i,heading))}
 }
 // The shoulders anticipate the bend just ahead. Change direction in
 // the branch frame, so the load still faces into a receding curve.
 const ahead=.21/metre;
 const curvature=(branchBend(tree,k,max(0,s.inset-ahead))-branchBend(tree,k,s.inset+ahead))/.42;
 const speed=min(4,s.coast);
 const load=s.gentle?0:clamp(curvature*speed*speed/9.81,-.65,.65);
 g.lean=follow(g.lean,load,14,dt);
 const turn=heading-g.heading;
 g.heading=heading;
 // The brush opposes both the lean and the pivot. The tip follows the
 // thicker root with a damped delay and settles after the last footfall.
 g.brushHeading=follow(g.brushHeading,heading,10,dt);
 g.pivot=follow(g.pivot,min(1,abs(turn)/dt/8),16,dt);
 const sweep=s.gentle?0:clamp(-.59*g.lean-.011*turn/dt,-.39,.39);
 g.root=follow(g.root,sweep,16,dt);
 g.tipSpeed=(g.tipSpeed+(g.root-g.tip)*175*dt)*exp(-15*dt);
 g.tip+=g.tipSpeed*dt;
 if(s.wrap||wrap||wasHooked){
   // A diagonal step can finish well away from its original station.
   // Return to double support under cover of the rolling grip.
   if(abs(s.wrap)>=.56&&abs(wrap)<.56)for(let i=0;i<4;i++)g.pads[i]=stance(i,heading);
   g.phase=s.gait;
   return
 }

 // Keep each support in bark coordinates. Only a paw in its return
 // stroke gets a new axial station, azimuth and heading. During a
 // reversal use short diagonal steps until the body faces along the wood.
 const pivot=smooth(abs(turn)/dt/3);
 const step=max(advance,abs(turn)*.48);
 const slow=max(s.creep,pivot);
 for(const [i,pad] of g.pads.entries()){
   pad.z-=dx;
   if(step<1e-8){
     pad.lift*=exp(-dt*26);
     continue
   }
   const front=i%2;
   const phase=(g.phase+padPhase(front,slow)+(i<2?.071+.429*slow:0))%1;
   const hold=(front?.292:.276)*(1-slow)+.535*slow-.066*s.rapid*(1-slow);
   const from=smooth((phase-hold)/(1-hold));
   const u=clamp((phase+step-hold)/(1-hold),0,1);
   // If the player reverses on a planted paw, unload it early instead
   // of stretching the shoulder past its reach during the pivot.
   const stretch=smooth((abs(pad.z)-.47)/.135);
   const reach=max((smooth(u)-from)/max(.095,1-from),stretch);
   const lead=(1+hold*.5-phase-step)/step;
   const target=stance(i,clamp(heading+turn*lead,-PI,0));
   // Bound retargeting at a sudden stop or reversal near touchdown.
   const slide=dt*(4.8+1.5*s.speed);
   const reachTo=clamp(target.z+lead*dx,-.519,.519);
   pad.z+=clamp((reachTo-pad.z)*reach,-slide,slide);
   pad.angle+=clamp((target.angle-pad.angle)*reach,-slide*2.7,slide*2.7);
   pad.heading+=clamp((target.heading-pad.heading)*reach,-dt*24,dt*24);
   pad.lift=min(pad.lift+dt*13,max(sin(PI*u)**2,.66*stretch))
 }
 g.phase=(g.phase+step)%1
}
