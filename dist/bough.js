// The camera looks along the diagonal between the oaks. The local coordinate
// reverses at touchdown, but the lens and its projection remain continuous.
import {clamp,smooth,delta,partner,farSide,crossingSide,reachFor,branchLift,branchHeight,branchCurve,HEIGHT,TAU,LOAD,SETTLE,SPAN,crossingRoom,landingView,discoveryZoom} from './trail.js';
const {PI,abs,sin,cos,min,max}=Math;
const mix=(a,b,t)=>a+(b-a)*t;
export {SPAN};
export function lens(s,w,h,reduce=false,floorLine=.64){
 const v=smooth(s.perch),fly=s.mode==='swing',dt=fly?s.elapsed-s.launch:-LOAD;
 const t=fly?clamp(dt/s.duration,0,1):0,load=smooth((dt+LOAD)/LOAD);
 const u=fly?clamp(1+dt/LOAD,0,1):0;
 const rest=s.impact;
 const land=1-clamp(rest/SETTLE,0,1),recovery=clamp(land*SETTLE/.72,0,1);
 // Let the incoming branch disappear edge-on behind the trunk before
 // opening the view towards its neighbour on the other side.
 const entering=s.relay&&!s.relay.crossed;
 const side=entering?s.relay.side:crossingSide(s),next=partner(s.tree),reach=reachFor(s.tree,s.band);
 const dest=fly?s.toBand:s.band,tip=reachFor(next,dest);
 const from=branchHeight(s.tree,s.band),to=branchHeight(next,dest);
 // In a descending crossing the optical centre follows the falling
 // component. The animal still rises from the limb with a positive push.
 const drop=from-to,fall=drop>0;
 const alt=mix(s.hook?.alt??s.alt,mix(from+branchLift(s.tree,s.band,s.inset||0),to+branchLift(next,dest,0),t*t),v);
 const height=(4*s.arc-drop)*t*(1-t);
 const blend=smooth(t);
 const follow=reduce?0:1,view=(entering?s.relay.far:farSide(s))?PI:0;
 const poseAngle=s.relay?view*v:s.azimuth+delta(view,s.azimuth)*v-follow*.094*s.traverse*(1-v);
 // Turning around the trunk closes the gap edge-on, so the far tree
 // can pass behind the near trunk without snapping across the screen.
 const spread=s.relay?v:mix(smooth((abs(cos(s.azimuth))-.018)/.88),1,v);
 // Compress the long crossing into the same portrait field of view.
 const span=s.tree.span,dx=max(3.9,abs(next.x-s.tree.x));
 const bearing=Math.atan2(dx,Math.sqrt(SPAN**2-dx**2));
 const look=bearing+.093,arrive=look+.145*follow;
 const sweep=look+(.41*follow)*smooth(t/.48)-(.265*follow)*smooth((t-.48)/.52);
 const settled=mix(PI-arrive,look,smooth(land));
 const yaw=mix(bearing,rest>0?settled:sweep,v);
 const pan=follow*(PI/2-yaw)*side*spread*(.076+.215*v);
 const pano=((poseAngle+pan)%TAU+TAU)%TAU;
 // Keep two tiers in the forward field of view on phones. The climbing
 // height and heading ease the framing ahead of the paws in either direction.
 const camera=s.camera||0;
 const wide=min(.066*h,.154*w)*(1+.61*camera);
 // At rest every lower tip must remain in the clear area above the controls.
 // On landing, reverse the local axis without changing the lens or the crop.
 const framing=k=>min([.168,.088,.067][k]*h,[.221,.199,.17][k]*w)*(1+.29*camera);
 const jump=mix(framing(s.band),framing(dest),blend);
 const amount=mix(s.band,dest,blend);
 const glide=sin(PI*t)**2;
 const detail=1+.035*follow*discoveryZoom(s);
 // Under a low limb the brush and head occupy the space below the
 // paws. Leave room for both and lift the whole grove above the pad.
 const sideHold=abs(sin(.5*(s.wrap||0)));
 const hanging=s.hook?v:mix(sideHold,abs(s.boughView??sideHold),.71);
 const normal=mix(wide,jump*(1+follow*(.034*load*(1-smooth(t/.37))+.051*glide)),v)*detail;
 const unit=mix(normal,min(normal,h*(floorLine-.3)/1.94,.205*w),hanging);
 const rise=follow*.027*(s.rise||0);
 const anchor=clamp(.596-.205*smooth((alt-.6)/11.4)+rise,.34,floorLine-.022);
 const seat=k=>min([.568,.436,.347][k],floorLine-.048);
 const feet=h*mix(anchor,mix(seat(s.band),seat(dest),blend),v);
 const track=mix(0,mix(reach-(s.inset||0),span-tip,t),v);
 // Ease ahead of takeoff. Let the body pass through the centre in flight.
 // The view holds the landing area while Sammy turns on the planted paws.
 const lead=(.166-.011*amount)*(1-2*blend)+.027*follow*load*(1-smooth(t/.4));
 const cx=w*(.5-side*(mix(.259*spread,lead,v)-.062*hanging));
 const lift=max(0,feet+1.94*unit-h*(floorLine-.02))*hanging;
 const cy=feet-lift+unit*((s.climbFloat||0)*(1-v)+follow*(height*(.18+.16*smooth(t))+.044*glide));
 const focal=mix(11.4,7.92,v),co=cos(yaw),si=sin(yaw);
 let across=mix(clamp(.164*w/wide,1,2.4),max(1,(.184-.009*amount)*w/jump),v);
 // Compress the taller trees to clear the thumb controls. The three
 // close-set branches on a side route need their full vertical spacing.
 const compactRows=branchHeight(s.tree,2)-branchHeight(s.tree,0)<=4;
 const tier=k=>compactRows?1:k===2?.704-.096*smooth((.62-floorLine)/.11):k===1?.76:1;
 const tierScale=mix(1,mix(tier(s.band),tier(dest),blend),v);
 // Keep the opposite tip inside the portrait, even when starting a
 // bridge crossing at the trunk. At the tip the scale is unchanged.
 // Let the longer bridge jump breathe without moving either target
 // under a thumb. The same scale applies from both sides of the gap.
 const gap=span-min(...s.tree.reach)-min(...next.reach);
 const foreshorten=mix(SPAN/span,1/(1+.33*(s.inset||0)+.34*max(0,gap-3.04)),v);
 // Show the real lateral spread of the crowns in the portrait overview.
 // Pivot around the collars and centre the occupied row under the paws.
 // Ease onto the crossing axis as the chase lens takes over.
 const fan=spread*smooth((land-.26)/.57)*(1-smooth(s.sight||0))*(1-load);
 // Project the curved spine in the same frame as the running pads.
 // Drawn bark carries its exact row, even when two collars overlap.
 const seatBend=branchCurve(s.tree,s.band,reach-track);
 function project(l,y,k){
   const near=l<=span*.5,oak=near?s.tree:next,d=near?l:span-l;
   if(k==null)k=y<(branchHeight(oak,0)+branchHeight(oak,1))*.5?0:
     y<(branchHeight(oak,1)+branchHeight(oak,2))*.5?1:2;
   const extent=oak.reach[k],drift=(near?1:-1)*branchCurve(oak,k,extent-d)-seatBend;
   const bend=drift*foreshorten*spread,along=(l-track)*foreshorten,ahead=along*co-bend*si;
   const r=unit*focal/max(2.4,focal+ahead);
   let x=cx+side*r*(along*si*spread+bend*co)*across;
   if(fan>0){
     const offset=oak.stations[k].side-v*oak.stations[s.band].side;
     const f=clamp(d/extent,0,1)*(1-smooth((d-extent-.34)/.75));
     // Limit the angle of the whole limb, never a pixel within a bark
     // strip. Clipping strips at the viewport edge would pinch the wood.
     const limit=.32*extent*foreshorten*si*across*r;
     const shift=clamp(offset*min(r*.30,w*.044),-limit,limit);
     x+=side*(near?1:-1)*shift*f*fan
   }
   return {x,drift,
     y:cy+((alt-y)*tierScale-(.29+.117*v-.32*hanging)*ahead)*r,u:r,depth:ahead}
 }
 // The height buttons stay on the right, whichever way Sammy faces.
 // Frame the farthest available tip once, so changing rows during a
 // drag cannot shift the branches. Ease back out on release.
 if(side>0&&s.sight>0&&v===1&&load<1){
   const far=project(span-min(...next.reach.slice(0,s.band+1)),from);
   const edge=.64*w;
   if(far.x>edge)across*=mix(1,(edge-cx)/(far.x-cx),smooth(s.sight*1.6)*(1-load))
 }
 // Generated by the articulated poses of the original forest model.
 const liftYaw=1.12-.17*load+.56*smooth(t/.39)-.58*smooth((t-.39)/.61);
 const facing=mix(.93,-1.12,smooth((recovery-.25)/.75));
 const angle=v<1?side*yaw:rest>0?-side*facing:side*liftYaw;
 return {side,poseAngle,pano,project,unit,cx,cy,dt,fly,u,t,v,alt,p:alt/HEIGHT,
   reach,height,angle,land,rest,recovery,load,track,yaw,spread,fall,tierScale,dest,reduce,
   pawReach:mix(reach,tip,blend),detail}
}

// The lens tilts down before the fastest part of a fall. The destination
// enters the frame while there is still air under the paws. The final
// orientation and scale are independent of which branch Sammy left.
export function followDrop(rig,s,w,h,reduce=false,floorLine=.64){
 const b=s.transit,t=b.t,load=smooth(1+(b.elapsed-b.prep)/LOAD);
 const r=reduce?0:1,side=rig.side,land=b.land;
 const alt=t===0?rig.alt:s.h+(rig.alt-b.height)*(1-smooth(t));
 const fall=b.height/HEIGHT,shift=smooth(t);
 const open=smooth(t/.54)*(1-smooth((t-.55)/.45));
 const tilt=smooth(t/.56)*(1-smooth((t-.57)/.43));
 // Let the lens follow the take-off arc without inheriting the velocity
 // step at push-off or a second jolt when Sammy passes the branch again.
 const rise=Math.sqrt(2*b.lift/(b.gravity??12.6));
 const lift=sin(PI*clamp(t*b.duration/(2*rise),0,1))**2;
 const foot=mix(rig.cy,h*floorLine,shift)-r*h*(.045*lift+(.113+.074*fall)*tilt)
   +h*r*(.008*sin(PI*land)**2);
 const size=min(w*.219,h*.17)*(1+.52*(s.camera||0));
 const u=mix(rig.unit,size,shift)*(1+r*(.024*load*(1-shift)-(.16+.27*fall)*open));
 const cx=mix(rig.cx,w*.5,shift)+r*side*w*.064*sin(PI*t)**2;
 const project=(x,y,band)=>{
   const q=rig.project(x,y,band),k=u/rig.unit;
   return {x:cx+(q.x-rig.cx)*k-side*u*2.48*shift,
     y:foot+(q.y-rig.cy+(alt-rig.alt)*q.u*rig.tierScale)*k,u:q.u*k,depth:q.depth}
 };
 return {...rig,unit:u,cx,cy:foot,project,alt,p:clamp(alt/HEIGHT,0,1),
   pano:rig.pano+side*r*.141*shift,load:load*(1-smooth(t*4))}
}

// In the Canvas renderer the standing overview remains available to pick a
// limb. During a crossing, project the same two trees along the travel axis.
// Reverse that axis on landing so the outgoing tree stays behind the lens.
export function chaseLens(rig,s,w,h){
 if(!rig.fly&&!rig.rest||s.transit)return rig;
 // Start crossing the larger vertical gap from the 12 m overview as
 // the running stride brakes. A standing launch keeps its original beat.
 const lead=rig.rest?0:min(.16,s.brakeTime||0);
 const outbound=rig.fly&&rig.dt>=-LOAD-lead;
 const weight=outbound?smooth(1+rig.dt/(LOAD+lead)):1-smooth((rig.land*SETTLE-.22)/.63);
 if(weight<=0)return rig;
 const direction=outbound?1:-1;
 const framing=rig.detail*(1-.094*crossingRoom(s))*(1-(rig.reduce?0:.055*landingView(s)));
 const unit=mix(rig.unit,min(.197*h,.406*w)*framing,weight);
 const fall=outbound?s.band-rig.dest:s.arrivalDrop||0;
 const down=fall===2?1.12:fall===1?.93:.54;
 const shoulder=outbound&&!rig.reduce?.21+.134*smooth(rig.t/.48)*smooth((1-rig.t)/.54):.21;
 const altitude=rig.alt+rig.height;
 // On a steep descent the incoming tip otherwise sinks into the phone's
 // controls. Share its projected height with Sammy, fading the correction
 // to zero with zero velocity when the two meet.
 let anchor=h*.661;
 if(outbound&&fall>0){
   const next=partner(s.tree),run=s.tree.span-reachFor(next,rig.dest)-rig.track;
   const drop=altitude-branchHeight(next,rig.dest)-branchLift(next,rig.dest,0);
   const gap=max(0,drop*cos(down)-run*sin(down))*unit*4.8/(4.8+run*cos(down)+drop*sin(down));
   anchor-=.64*gap*gap/(gap+.018*h)
 }
 const cx=mix(rig.cx,w*.465,weight),cy=mix(rig.cy,anchor,weight);
 const project=(x,y,band)=>{
   const flat=(x-rig.track)*direction,rise=y-altitude;
   const depth=flat*cos(down)-rise*sin(down);
   const ratio=unit*4.8/max(1.7,4.8+depth);
   const from=rig.project(x,y,band);
   return {
     x:mix(from.x,w*.465+(flat*shoulder+direction*from.drift)*ratio,weight),
     y:mix(from.y,anchor-(rise*cos(down)+flat*sin(down))*ratio,weight),
     u:mix(from.u,ratio,weight),depth:mix(from.depth,depth,weight)
   }
 };
 return {...rig,project,cx,cy,unit,alt:altitude,height:rig.height*(1-weight),chase:weight}
}
