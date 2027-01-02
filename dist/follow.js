import {jumpLens} from './ground-lens.js';
import {ridgeCamera,oakCamera} from './expedition.js';
import {matrix,interpolateAxes} from './camera-math.js';
import * as T from './trail.js';
import {homeTree,homeTrack,track,base,across,along,limb,limbAxis,branchSection,airPoint,trunkAt,trunkWidth,canopyGrowth} from './forest.js';
import {U,add,sub,times,unit,cross,mix,distance,dot} from './mesh.js';

const {max,min,abs,sin,cos,PI}=Math,{smooth,clamp}=T;
const lerp=(a,b,t)=>a+(b-a)*t;
const rotate=(a,b,t)=>add(times(a,cos(t)),b,sin(t));
const flat=(a,b)=>{const d=sub(b,a);d[1]=0;return unit(d)};
// Integral of a smooth velocity ramp with zero acceleration at both joins.
function exposure(x,radius){
 if(x<=-radius)return 0;
 if(x>=radius)return x;
 const u=.5+.5*x/radius;
 return 2*radius*u*u*u*(1-.5*u)
}
// Smooth a velocity corner over a short exposure. The lens accelerates a
// moment before lift-off, tracks the true parabola and coasts into contact.
function dolly(s){
 const radius=.318,flying=s.mode==='swing'&&!s.impact;
 // A new drop can start before the last turn has finished. Its band
 // already names the new launch point, not the previous landing.
 if(!flying&&(s.transit||s.impact<=T.SETTLE-radius))return [0,0,0];
 const t=flying?s.tree:T.partner(s.tree);
 const start=limb(t,flying?s.band:s.band+(s.arrivalDrop||0));
 const end=limb(T.partner(t),flying?s.toBand:s.band);
 // A queued jump already owns s.duration and s.arc. Reconstruct the
 // incoming trajectory while the lens is still braking on the old one.
 const {duration:span,arc}=flying?s:T.flightPlan(t,s.band+(s.arrivalDrop||0),s.band);
 if(!span)return [0,0,0];
 const dt=flying?s.elapsed-s.launch:span+T.SETTLE-s.impact+(s.lensOverrun||0);
 const a=clamp(dt/span,0,1),b=(exposure(dt,radius)-exposure(dt-span,radius))/span;
 const offset=times(sub(end,start),b-a);
 offset[1]+=4*arc*(b*(1-b)-a*(1-a));
 return offset
}
// A fall of twelve metres stops the paws much faster than the lens.
// Glide along the free arc through both impulses, then let the ordinary
// trail camera take over while the wrists still support the landing.
function descentCoast(s,body){
 const tr=s.transit,elapsed=tr.elapsed-tr.prep,span=tr.duration;
 const u=exposure(elapsed,.247)-exposure(elapsed-span,.254),t=u/span;
 const start=limb(s.tree,s.band,s.inset),end=track(tr.z,tr.x,tr.side);
 const centre=descentPoint(start,end,tr,t,s.tree);
 // Let the branch flex and the landing compress without copying
 // either motion into the camera's reference point.
 centre[1]+=.39*(1+.22*(1-smooth(t))-body.scale);
 return times(sub(centre,body.origin),smooth((elapsed+T.LOAD)/.16))
}
// Ease into a steady orbit while Sammy turns on planted paws. Following
// the faster middle beat of the hips directly whips the entire horizon.
function landingBearing(s,axis,normal,sign,impact=s.impact){
 const planted=.093+.036*(s.catchForce||0);
 // Start easing a fraction early to allow for the follow spring.
 const t=clamp((T.SETTLE-impact-planted+.047)/(T.SETTLE-planted),0,1);
 const ramp=s.gentle?.14:.18,u=min(t,1-t);
 const step=(u<ramp?.5*u*u/ramp:u-.5*ramp)/(1-ramp);
 return rotate(times(axis,-1),times(normal,sign),PI*(t<.5?step:1-step))
}
const slope=z=>Math.atan2(T.elevation(z+.4)-T.elevation(z-.4),.8);
// The pads follow each ridge. Use a longer, weighted footprint for
// the camera to avoid following every change of slope under the paws.
const sightSlope=z=>.5*slope(z)+.25*(slope(z-.53)+slope(z+.53));
// A tangent changes angular speed abruptly at a straight-to-arc join.
// Aim along a chord spanning both sides of the feet, weighted a little
// farther into the bend as speed rises. Sampling the centreline keeps
// the camera independent of stride phase and lateral paw corrections.
function trailBearing(z,look,heading,weight,pace){
 if(!weight)return look;
 const span=1.36+1.36*pace,lead=.31+.79*pace;
 const a=T.routePoint(z+heading*(lead-span)),b=T.routePoint(z+heading*(lead+span));
 return unit(mix(look,unit([b.x-a.x,0,b.y-a.y]),weight))
}
// A quick tap can start and stop a run within one stride. Give the
// lens time to settle on the new speed or heading. Keep this history
// with the view so replaying a pose or taking a photo never moves Sammy.
function trailMotion(s,previous,dt,hop){
 if(s.mode!=='walk'||!hop&&(s.bound||s.charging)||s.transit||s.handoff||s.transfer||s.regrip||s.bridge||
   !hop&&!s.groundGait&&abs(s.dz)<.5||s.gentle||s.photo||s.groom||s.assembly||
   Math.hypot(s.orbit.pan,s.orbit.tilt)>.32)return null;
 const last=dt>0&&previous?.motion;
 const damp=(key,t,rate)=>last?lerp(last[key],t,1-Math.exp(-dt*rate)):t;
 // Integrate two cascaded dampers over one exposure, sampling direction
 // halfway through. A 30 Hz display and a 120 Hz display turn together.
 const goal=smooth(s.reverse),mid=last ? .5*(last.goal+goal) : goal;
 const u=7.4*dt,k=Math.exp(-u),turn=last?lerp(mid,last.turn,k):mid;
 const reverse=last?lerp(mid,last.reverse,k)+u*k*(last.turn-mid):mid;
 // Stay on the shoulder chosen by the first step, even when the feet
 // finish turning before the lens reaches the side of the path.
 const depart=last&&(last.reverse<.003&&s.reverse>.014||last.reverse>.997&&s.reverse<.986);
 const step=s.groundGait?.arc?.sign;
 const dir=depart&&step?step*(last.reverse<.5?1:-1):last?.dir||1;
 const moving=damp('moving',smooth(s.coast/T.speeds[0]),8);
 return {reverse,turn,goal,dir,moving,lead:damp('lead',s.lead,10),
   poise:damp('poise',smooth(s.poise||0),9),
   drive:damp('drive',s.drive,6)}
}
// Join the linear response smoothly to the maximum tracking speed.
// The shoulder near the speed limit avoids a hitch on quick reversals.
function arcStep(angle,limit){
 const t=abs(angle)/limit;
 if(t<.68)return angle;
 const u=min(1,(t-.68)/.64);
 return Math.sign(angle)*limit*(.68+.32*u*(2-u))
}
// Start framing the grip while the hind legs are still extending. The
// incoming bearing gives a clear view of the hands even on the back of an
// oak. Keep the same shoulder until both rear claws have purchase.
function barkView(s,b,aspect,eye,focus,fov,previous){
 const t=b.oak,root=base(t),start=track(b.z,b.x,t.side);
 const out=flat(root,start);
 const flight=s.tree?1:b.t,contact=s.tree?s.time-s.transfer.start:0;
 const release=s.tree?smooth((contact-.054)/(s.transfer.duration-.054)):0;
 const approach=smooth(flight/.55);
 // Save just the framing on the last running step. Never retain the
 // previous frame itself or accumulate parallax from shoulder sway.
 const origin=previous?.grip??{eye:previous?.eye||eye,focus:previous?.focus||focus,fov:previous?.fov||fov};
 const arm=sub(origin.eye,origin.focus);
 const elevated=trunkAt(t,b.rise,root);
 const anchor=add(elevated,out,trunkWidth(b.rise)+.29);
 const path=mix(start,anchor,flight),bow=4*b.lift*flight*(1-flight);
 path[1]+=.44+.45*bow+.12*smooth((contact-.074)/.24);
 const yaw=Math.atan2(arm[2],arm[0]),bearing=Math.atan2(out[2],out[0]);
 const swing=T.delta(bearing,yaw);
 const shoulder=-clamp((s.gentle?.72:.58)*swing,-.81,.81);
 const turn=yaw+(swing+shoulder)*smooth(flight/.94);
 const room=smooth((.78-aspect)/.34);
 const reach=(4.37+1.22*room)*(1-.5*(s.camera||0));
 let span=lerp(Math.hypot(arm[0],arm[2]),reach,approach);
 let height=lerp(arm[1],.51,approach);
 // Carry a held preview in the turning lens plane, so its forward
 // lead cannot become a lateral offset on a reverse approach.
 const offset=sub(origin.focus,add(start,U,.44));
 const rotated=rotate(offset,cross(offset,U),turn-yaw);
 rotated[1]=offset[1];
 const ground=add(path,rotated);
 if(release){
   const aimed=sub(eye,focus);
   height=lerp(height,aimed[1],release);
   span=lerp(span,Math.hypot(aimed[0],aimed[2]),release)
 }
 const angle=turn+release*T.delta(Math.atan2(eye[2]-focus[2],eye[0]-focus[0]),turn);
 focus=mix(mix(ground,path,approach),focus,release);
 eye=add(focus,[span*cos(angle),height,span*sin(angle)]);
 return {eye,focus,fov:lerp(lerp(origin.fov,61+2*room,approach),fov,release),grip:origin}
}
// The footing is discrete. The sightline travels continuously between
// those heights, including the drop from the log to the first stone.
function crossingHeight(z){
 const d=clamp(z-T.WATER,0,T.CHANNEL);
 for(let i=1;i<T.stops.length;i++){
   const a=T.stops[i-1],b=T.stops[i];
   if(d<=b)return lerp(T.bridgeY(a),T.bridgeY(b),(d-a)/(b-a))
 }
 return 0
}
// A trail coordinate is the centre of Sammy's supporting feet. Allow
// room for the muzzle in front and the much wider foot of a mature oak.
function rootRoom(point,root,heading){
 const dx=point[0]-root[0],dz=point[2]-root[2],d=Math.hypot(dx,dz);
 if(d>1.31||d<1e-6)return [0,0,0];
 const normal=[dx/d,0,dz/d];
 const need=.865+.335*smooth((-dot(normal,heading)-.1)/.9)-d;
 return times(normal,need<-.09?0:need>.09?need:(need+.09)**2/.36)
}
// Short hand-over between a horizontal stance and the bark. The support
// point moves around the trunk, never straight through its centre.
function handOver(body,transfer,t){
 const a=pose(transfer.from),b=body,root=base(transfer.tree);
 const age=transfer.duration*t,catching=transfer.height!=null;
 const v=catching?smooth(age/(a.catch?.18:.22)):smooth(t);
 const rot=interpolateAxes(a,b,v);
 const delta=sub(a.origin,root),offset=sub(b.origin,root);
 const rho=o=>Math.atan2(o[2],o[0]);
 const yaw=rho(delta)+v*T.delta(rho(offset),rho(delta));
 const r=lerp(Math.hypot(delta[0],delta[2]),Math.hypot(offset[0],offset[2]),v);
 // Let the shoulders yield against the stationary wrists, then pull
 // into the first normal step. A running catch starts below those holds.
 const rise=a.catch?-.046*sin(PI*v):.088*sin(PI*v);
 const origin=add(root,[r*cos(yaw),lerp(delta[1],offset[1],v)+rise,r*sin(yaw)]);
 const poseAt={...b,origin,x:rot(1,0,0),y:rot(0,1,0),z:rot(0,0,-1),
   load:(a.catch?.23:.38)*sin(PI*v),tree:lerp(a.tree,b.tree,v),scale:lerp(a.scale,b.scale,v)};
 if(catching){
   poseAt.catch={oak:transfer.tree,root,age,height:transfer.height,normal:a.catch?.normal||b.y,jump:!!a.catch};
   if(a.catch){poseAt.air=a.air*(1-v);poseAt.arcTime=1}
 }
 return poseAt
}
// Turn around the bole first. The wrist reaches under the collar while
// the hind paws are still on the stem. Pitch into the inverted grip in
// the plane of the bough, without passing through its upper surface.
function catchBough(s,root,axis,radial,tangent){
 const {t,alt,grip,band}=s.hook;
 const turn=Math.atan2(dot(axis,tangent),dot(axis,radial));
 const settle=.23+.37*abs(turn)/PI;
 const around=smooth(t/settle),bend=smooth((t-settle*.75)/(1-settle*.75));
 const outward=rotate(radial,tangent,turn*around);
 const tip=branchSection(s.tree,band,s.inset);
 // On a falling limb the hip must clear the stem early. On an
 // ascending one the hind claws push higher before moving out.
 const reach=bend*(1-1.14*tip.axis[1]*(1-bend));
 const inset=lerp(T.limbLength(s.tree,band),s.inset,reach);
 const ring=branchSection(s.tree,band,inset);
 const under=add(ring.center,ring.up,-ring.radius);
 const contact=add(tip.center,tip.up,-tip.radius);
 const ready=min(alt,contact[1]-root[1]-.96);
 const h=lerp(lerp(alt,ready,smooth(t/settle)),under[1]-root[1],bend*(1.72-.72*bend));
 const stem=add(trunkAt(s.tree,h,root),outward,trunkWidth(h));
 const origin=mix(stem,contact,reach);
 origin[1]=root[1]+h;
 // Match the exact slope and cross-section used by walkAround at
 // release. Both ends of the arc have zero angular velocity.
 const pitch=(PI*.5-Math.asin(ring.axis[1]))*bend*(1+.19*(1-bend));
 const y=rotate(outward,U,-pitch),along=rotate(U,outward,pitch);
 const heading=T.delta(grip,0)*(1-around);
 const z=rotate(along,cross(U,outward),heading);
 return {origin,x:cross(z,y),y,z,tree:1-bend,air:0,angle:0,arcTime:-1,pivot:0,
   load:0,scale:1+.22*smooth(s.alt/3),twig:[...limb(s.tree,band,inset),0],
   stemNormal:outward}
}
// When the tiers fan out, moving sideways away from the top limb may
// put the paws directly over a lower one. Choose a clear path once at
// take-off, then use that same curve for both the camera and the body.
const drops=new WeakMap();
function dropTrack(start,end,tr,t,push,drift){
 const off=smooth(t/.46)*(1-smooth((t-.72)/.28));
 const kick=smooth(t/.26)*(1-smooth((t-.36)/.31));
 const point=add(add(mix(start,end,t*(1+.68*t*(1-t))),push,kick),drift,off);
 point[1]=end[1]+T.boughHeight(tr,t)+(start[1]-end[1]-tr.height)*(1-smooth(t));
 return point
}
// A lower route on a sloping bank may pass beside, above or below the
// usual first fork. Compare actual pieces of wood instead of tier IDs.
const descentWood=new WeakMap();
function descentRings(tree){
 let rings=descentWood.get(tree);
 if(!rings){
   rings=[];
   for(let k=0;k<3;k++){
     const length=T.limbLength(tree,k),count=Math.ceil(length*tree.chord/tree.span/.16);
     for(let j=0;j<=count;j++)rings.push({...branchSection(tree,k,length*j/count),k})
   }
   descentWood.set(tree,rings)
 }
 return rings
}
function dropRoute(start,end,tr,tree){
 const root=base(tree),forward=limbAxis(tree,tr.band),right=cross(forward,U);
 const side=dot(sub(end,start),right);
 const fork=1-smooth((dot(sub(start,root),forward)-.58)/.94);
 const room=(.94+.155*fork)*(1-smooth((abs(side)-.35)/.78));
 const push=times(forward,.34*fork),preferred=(Math.sign(side)||1)*room;
 const wood=[],main=T.trees[tree.id];
 for(const a of [main,T.oppositeLimb(main),T.spurAt(main)]){
   if(!a)continue;
   for(const ring of descentRings(a)){
     if(a===tree&&ring.k===tr.band||ring.center[1]>start[1]+1.5)continue;
     wood.push(ring)
   }
 }
 function open(drift){
   for(let n=0;n<29;n++){
     const p=dropTrack(start,end,tr,.38+.02*n,push,drift);
     p[1]+=.3;
     if(p[1]>root[1]&&Math.hypot(p[0]-root[0],p[2]-root[2])<trunkWidth(p[1]-root[1])+.24)return false;
     for(const {center,radius} of wood){
       const dy=center[1]-p[1],safe=radius+.32;
       if(abs(dy)<safe&&(center[0]-p[0])**2+(center[2]-p[2])**2+dy*dy<safe*safe)return false
     }
   }
   return true
 }
 for(const x of [preferred,-preferred,.73,-.73,1.1,-1.1,1.56,-1.56]){
   const drift=times(right,x);
   if(open(drift))return {push,drift}
 }
 // Between two spreading lower branches it can be shorter to clear
 // both tips straight ahead than to move further around the trunk.
 for(const z of [.86,1.55,2.1])for(const x of [0,.82,-.82,1.5,-1.5]){
   const drift=add(times(forward,z),right,x);
   if(open(drift))return {push,drift}
 }
 return {push,drift:times(right,preferred)}
}
function descentPoint(start,end,tr,t,tree){
 let route=drops.get(tr);
 if(!route){route=dropRoute(start,end,tr,tree);drops.set(tr,route)}
 return dropTrack(start,end,tr,t,route.push,route.drift)
}
export function pose(s){
 let twig=[0,-50,0,0];
 const tr=s.transit,b=s.vault||s.bound||s.flight;
 const q=s.homeRun?T.homePoint(s.z):null;
 const f=q?[q.tx,0,q.ty]:along(s.z),side=cross(f,U);
 const ringX=s.enterArc!=null&&s.handoff?lerp(s.x,s.enterArc,smooth(s.handoff/.48)):s.x;
 let origin=q?homeTrack(s.z,ringX,.022+s.h):track(s.z,s.x+T.offset(s)+s.shift,s.side,s.h+T.deck(s));
 let y=U,z=rotate(f,side,s.yaw+s.openingPose*2.22);
 // On wood the contact axes already include the inclination. The
 // slope of the trail far below must not pitch the animal a second time.
 let angle=q||s.tree?0:slope(s.z)*cos(s.yaw),tree=0,air=0,load=0,arcTime=-1,pivot=0,catching;
 if(s.mode==='walk'&&!s.homeRun&&!s.region&&!b&&!s.bridge&&!s.transit){
   const oak=T.trees.find(t=>abs(s.z-t.z)<2.1&&abs(s.x-t.x)<1.9&&T.onPath(s,t));
   if(oak)origin=add(origin,rootRoom(origin,base(oak),z))
 }
 if(T.onRamp(s)){
   const dz=.12*cos(s.yaw),dx=.12*sin(s.yaw);
   angle=Math.atan((T.rampHeight(s.z+dz,s.x+dx)-T.rampHeight(s.z-dz,s.x-dx))/.24)
 }
 if(s.mode==='log'){
   const t=s.logMount?.t??1;
   angle=Math.atan(T.logSlope(s.z)*cos(s.yaw))*smooth(t);
   if(t<1){
     arcTime=t;air=.73*sin(PI*t);
     angle+=.27*air*(1-2*t)
   }
 }
 if(b){
   const t=arcTime=b.t;
   air=smooth(t*5)*smooth((1-t)*5);
   const vy=s.flight?4*(1-2*t)*(b.lift??.59)/b.duration:s.vy;
   angle=clamp(vy*.085,-.45,.41)*air;
   if(b.oak){
     const root=base(b.oak),source=track(b.z,b.x,b.oak.side),normal=flat(root,source);
     const dir=along(b.z),heading=rotate(dir,cross(dir,U),b.launchYaw??s.yaw);
     const start=add(source,rootRoom(source,root,heading));
     origin=add(origin,sub(start,source),1-t);
     const radial=times(normal,-1),age=(t-1)*b.duration;
     // Turn into the actual tree while the hind legs are extending.
     // Lift the nose before impact, leaving room for the hocks to swing
     // beneath the shoulders after the two wrists have caught.
     const across=cross(heading,U);
     const turn=Math.atan2(dot(radial,across),dot(radial,heading));
     const forward=rotate(heading,across,turn*smooth(t/.56));
     const pitch=.48*smooth(t/.27)+.86*smooth((t-.35)/.65);
     y=rotate(U,forward,-pitch);z=rotate(forward,U,pitch);
     angle=0;air=smooth(t/.23)*(1-.76*smooth((t-.51)/.49));
     const bend=smooth((t-.53)/.47);
     const contact=add(trunkAt(b.oak,b.rise,root),normal,trunkWidth(b.rise)+.125);
     origin[0]=lerp(origin[0],contact[0],bend*t**4);
     origin[2]=lerp(origin[2],contact[2],bend*t**4);
     origin[1]+=(root[1]-T.elevation(s.z))*bend;
     catching={oak:b.oak,root,normal,age,height:b.rise,jump:true,start,heading}
   }
   if(s.flight){
     const preload=b.prep?smooth(1-b.hold/b.prep):0;
     load=.61*preload*(1-smooth(t/.145));
     const y0=s.flight.side?0:T.bridgeY(s.flight.from-T.WATER);
     origin[1]+=lerp(y0,T.bridgeY(s.flight.to-T.WATER),t)
   }
 }else if(s.mode==='water'){
   origin[1]+=T.bridgeY(s.z-T.WATER);
   if(s.z>T.WATER+T.LOG_START-.02&&s.z<T.WATER+T.LOG_END+.02)
     angle=Math.atan(.049)*Math.cos(s.yaw)
 }
 const sip=T.drinkPose(s);
 if(sip){
   z=rotate(f,side,s.yaw+T.delta(sip.yaw,s.yaw)*sip.move);
   origin=add(origin,z,.414*sip.move);
   origin[1]-=.046*sip.lower;
   angle*=1-sip.move
 }
 if(tr&&!s.tree&&tr.kind!=='link'){
   const a=track(tr.saved.z,tr.saved.x,tr.saved.side),b=track(tr.z,tr.x,tr.side);
   origin=mix(a,b,tr.t);origin[1]=b[1]+s.h;
   z=flat(a,b);
   if(!dot(z,z))z=f;
   arcTime=tr.t;
   air=smooth(tr.t*5)*smooth((1-tr.t)*6);angle=air*clamp(s.vy*.064,-.55,.28)
   if(tr.kind==='shortcut'){
     // The front paws turn into the direction of the boards before
     // the hind feet settle. Stay on the same parabola over the rail.
     const t=tr.t;
     load=T.launchCompression(tr.elapsed-tr.prep);
     // Align while coiling, then bank into the boards over a constant
     // radius. A chord blend would snap through this 101-degree turn.
     if(t===0){
       z=unit(mix(rotate(f,side,tr.saved.yaw),z,smooth(tr.elapsed/tr.prep)))
     }else{
       const turn=cross(z,U),deck=along(tr.z);
       const bearing=Math.atan2(dot(deck,turn),dot(deck,z));
       z=rotate(z,turn,bearing*smooth((t-.47)/.53))
     }
     const speed=Math.hypot(b[0]-a[0],b[2]-a[2])/tr.duration;
     angle=air*clamp(Math.atan2(s.vy,speed)*.79,-.67,.66)
   }
 }
 if(s.tree){
   // The climbing grip stays in one fixed trunk frame. Only the pads
   // stepping onto the wood turn towards this particular branch.
   const a=s.tree,b=T.partner(a),root=base(a),line=flat(root,base(b));
   const axis=limbAxis(a,s.band,s.inset),sign=Math.sign(b.x-a.x);
   const radial=rotate(times(cross(line,U),sign),times(line,sign),s.azimuth);
   const tangential=unit(cross(U,radial));
   if(s.hook)return catchBough(s,root,axis,radial,tangential);
   // Match the flare at the foot and taper above the first fork.
   const radius=trunkWidth(s.alt);
   const stem=trunkAt(a,max(.35,s.alt),root);
   const attach=add(stem,radial,radius);
   const perch=smooth(s.perch),k=s.band;
   let branch=limb(a,k,s.inset);
   // Track the tangent through the bend. Turn towards the landing only
   // over the final steps, while both pairs of paws have room to pivot.
   const lineUp=(1-smooth(T.woodLeft(s)/.82))*perch*(1-smooth(abs(s.wrap||0)/.19));
   let direction=unit(mix(axis,flat(branch,limb(b,k)),lineUp));
   const elapsed=s.mode==='swing'?s.elapsed-s.launch:tr?tr.elapsed-tr.prep:0;
   if(s.mode==='swing'){
     const t=arcTime=clamp(elapsed/s.duration,0,1);
     const target=limb(b,s.toBand),fall=target[1]-branch[1];
     // Push with the hocks, stretch, then lower the chest before the paws
     // arrive. Include the elevation change in the vertical velocity.
     const vy=(fall+4*s.arc*(1-2*t))/s.duration;
     const speed=T.landingDistance(a,k,s.toBand)/s.duration;
     // Turn into the diagonal during push-off, with the wrists
     // reaching for the chosen tier across the gap.
     const flight=flat(branch,target);
     direction=unit(mix(direction,flight,smooth(1+elapsed/T.LOAD)));
     branch=airPoint(branch,target,s.arc,t);
     // Uncoil on a muscle clock. A short gap still gives the wrists
     // time to open, while a deep dive starts levelling out earlier.
     const rise=smooth(elapsed/.145),brake=.153+.071*(s.landingForce||0);
     const left=s.duration-elapsed;
     air=rise*smooth(left/brake);
     const pitch=Math.atan2(vy,2.7+.78*speed);
     const pitchIn=smooth((elapsed+.066)/.219);
     angle=.77*pitch*pitchIn*smooth(left/(brake+.049));
     load=T.launchCompression(elapsed)
   }else if(tr){
     const land=track(tr.z,tr.x,tr.side),t=arcTime=tr.t;
     const across=cross(axis,U),exit=times(along(tr.z),tr.direction);
     // Keep the rear claws facing along the wood until they release.
     // Turn at a bounded rate in the air, even when the path returns
     // in exactly the opposite direction to the take-off branch.
     const bearing=v=>Math.atan2(dot(v,across),dot(v,axis));
     const aim=clamp(bearing(flat(branch,land)),-.84,.84);
     const push=aim*smooth((elapsed+.159)/.485);
     direction=rotate(axis,across,lerp(push,bearing(exit),smooth((t-.18)/.77)));
     const speed=Math.hypot(branch[0]-land[0],branch[2]-land[2])/tr.duration;
     branch=descentPoint(branch,land,tr,t,a);
     // Lead with the shoulders, then level the spine for the grade
     // before landing. The last physics tick already has zero speed.
     const g=tr.gravity??12.6,vy=Math.sqrt(2*g*tr.lift)-g*max(0,elapsed);
     const remaining=tr.duration-elapsed,fall=tr.height/T.HEIGHT;
     const flight=smooth(remaining/(.219+.118*fall));
     const pitch=.69*Math.atan2(vy,4.76+.65*speed)*smooth((elapsed+.057)/.213);
     angle=lerp(slope(tr.z)*tr.direction,pitch,flight);
     air=smooth(elapsed/.151)*smooth(remaining/(.176+.076*fall));
     load=T.launchCompression(elapsed)
   }
   const impact=s.impact;
   if(impact>0){
     // Keep the first beat for the wrist plant. Begin the turn with
     // the haunches, spreading the rotation over the full recovery.
     const planted=.093+.036*(s.catchForce||0);
     const turn=smooth((T.SETTLE-impact-planted)/(T.SETTLE-planted));
     pivot=sin(PI*turn);
     const approach=flat(limb(b,k+(s.arrivalDrop||0)),limb(a,k));
     const pivotAxis=unit(mix(approach,times(direction,-1),turn));
     direction=rotate(pivotAxis,times(cross(pivotAxis,U),-sign),turn*PI)
   }
   // Pressure point for the branch shader. Apply the same offset to the
   // feet as to the supporting wood, with a damped rebound after contact.
   // At first contact the pad is still at its unloaded height. Transfer
   // weight to the wood only once the paw is planted.
   const spring=T.branchSpring(s);
   const flex=T.branchFlex(a,k);
   const bend=(spring-.046*load*flex)*perch;
   const release=T.branchRelease(flex,elapsed);
   twig=[...limb(a,k,s.inset),bend+release];
   branch[1]+=bend;
   origin=mix(attach,branch,perch);
   // Follow the bark around to the crotch instead of cutting through it.
   if(perch>0&&perch<1){
     const a=s.coil?.around??Math.atan2(dot(axis,tangential),dot(axis,radial));
     const rim=rotate(radial,tangential,a*perch);
     const r=lerp(radius,distance([branch[0],root[1],branch[2]],root),perch);
     const n=add(mix(stem,root,perch),rim,r);
     origin=[n[0],origin[1]+.117*sin(PI*perch),n[2]]
   }
   tree=1-perch;
   // Roll the local climbing plane onto the branch, then swivel in
   // that plane. No division by a vanishing cross product on a descent.
   const roll=PI*.5*perch;
   y=rotate(radial,U,roll);
   const tilt=rotate(U,radial,-roll);
   const heading=Math.atan2(dot(direction,tangential),-dot(direction,radial));
   const grip=s.coil?.grip??s.grip;
   const aim=s.coil?s.coil.heading+T.delta(heading,s.coil.heading):grip+T.delta(heading,grip);
   z=rotate(tilt,tangential,lerp(grip,aim,perch));
   if(s.backing&&!impact)z=rotate(z,cross(y,z),PI*smooth(s.backing));
   // On a slope, roll the contact plane with the branch. Ease back to
   // the level landing saddle and preserve the original flight pose.
   if(perch===1&&s.inset>0&&(!tr||elapsed<0)){
     const grade=(T.branchProfile(a,k).grade+T.branchSlope(a,k,s.inset))/Math.hypot(1,T.branchBend(a,k,s.inset));
     const metre=a.chord/a.span;
     // Keep the full tangent under every grip, including on short limbs.
     const ease=T.gripMargin(s);
     const incline=Math.atan(grade)*smooth(s.inset*metre/(ease+.06))*smooth((T.limbLength(a,k)-s.inset)*metre/(ease+.07))*(tr?1-smooth(1+elapsed/T.LOAD):1);
     const rising=rotate(axis,U,incline);
     z=add(z,sub(rising,axis),dot(z,axis));
     y=rotate(U,axis,-incline);
     if(s.wrap){
       // Rotate the pads and the local frame about the same sloped
       // centreline as the branch mesh. Backing up preserves the grip.
       const right=cross(axis,U),normal=rotate(y,right,s.wrap);
       origin=add(origin,sub(normal,y),T.woodRadius(a,k,s.inset));
       z=add(z,sub(rotate(right,y,-s.wrap),right),dot(z,right));
       y=normal
     }
   }
 }
 const height=s.tree&&tr?min(s.alt,s.h):s.alt;
 const x=unit(cross(z,y)),scale=1+.22*smooth(height/3);
 const body={origin,x,y,z,tree,air,angle,load,scale,arcTime,pivot,twig};
 if(catching)body.catch=catching;
 if(sip)body.sip=sip;
 return s.transfer?handOver(body,s.transfer,(s.time-s.transfer.start)/s.transfer.duration):body
}
// A short, interruptible approach on the same sill seen at the end of the loop.
// The first two contacts use the radii of the steps in homestead.js.
function doorstep(s,aspect){
 const {at,right,front,door}=homeTree;
 const time=s.entering?clamp(s.doorTime,0,1.52):0;
 const turn=s.outlook||0,a=smooth((time-.12)/.51),b=smooth((time-.73)/.58);
 const t=time<.69?a:b, arc=4*t*(1-t),back=1-smooth(time/.24);
 const origin=at(-.19+.106*a+.084*b,.435+.133*a+.131*b+.263*arc,2.74-.48*a-.92*b-.205*smooth((time-1.23)/.25));
 const rest=Math.PI-.29+.062*sin(s.time*1.17);
 const heading=s.entering?-.074*(1-b)+(s.turnIn?(rest+.074)*(1-smooth(time/.288)):0):rest;
 const z=rotate(times(front,-1),right,heading),twig=[0,-50,0,0];
 const body={origin,x:cross(z,U),y:U,z,tree:0,air:arc,load:s.entering?.49*(sin(PI*smooth(time/.21))+sin(PI*smooth((time-.56)/.26))):0,
    angle:arc*(.49-.74*t),pivot:0,scale:.91,arcTime:s.entering?t:-1,twig};
 const hero=add(origin,U,.35);
 const advance=smooth(time/1.53);
 const radius=6.236-1.347*advance-.23*smooth((time-.81)/.7);
 const eye=at((.356-.246*advance)+radius*sin(turn),1.641+.22*back+.118*cos(turn)+.065*advance,1.16+radius*cos(turn));
 const focus=at(-.044,1.786-.482*advance,1.42+.156*advance);
 const fov=360/PI*Math.atan(.513*clamp(.467/aspect,.87,1.45));
 const {rain,fog,dusk,wind}=s.sky;
 return {vp:matrix(eye,focus,fov,aspect),porch:true,body,hero,eye,focus,fov,twig,time:s.time,
   sky:[rain,fog*.64,dusk,wind],gate:[...door,-1],shadow:[origin[0],origin[1]-.263*arc,origin[2],.97-.59*arc]}
}
// The furnished room has a camera measured in room metres. Embed that
// volume in the hollow oak so the rug, shelves, paws and projected window
// coincide pixel for pixel when the lens has crossed the threshold.
function passageCamera(s,aspect){
 const r=s.doorRoute,t=r.t,{at,right,front,root,door}=homeTree;
 const v=T.hearthView(aspect),scale=.81,eyeZ=1.89;
 const eyeY=.713+(v.rug-.5)*scale*v.span;
 const zero=at(-v.eye[0]*scale,eyeY-v.eye[1]*scale,eyeZ-3.8*scale);
 const inside=at(0,eyeY,eyeZ),fovIn=360/PI*Math.atan(v.span/7.6);
 const portal={aspect,scale,zero,eye:inside,front,right,root};
 const face=doorstep({...s,outlook:r.look,entering:false},aspect);
 const landing=r.fromRing?r.ring:{...r.ring,drive:s.drive,poise:s.poise,
   yaw:r.back*PI,reverse:r.back,dz:r.back>.5?-1:1};
 const ring=courtyardCamera(landing,aspect,null,0);
 const approach=smooth((t-.05)/2.43),away=smooth((t-T.PORCH)/(T.DOOR_PATH-T.PORCH));
 const endpoint=r.frame||ring;
 const track=(a,b,c)=>mix(mix(a,b,approach),c,away);
 const eye=track(inside,face.eye,endpoint.eye);
 const focus=track(add(inside,front,-3.8*scale),face.focus,endpoint.focus);
 const fov=lerp(lerp(fovIn,face.fov,approach),endpoint.fov,away);
 const stride=smooth(t/1.53);
 const startX=(v.px+r.roomX-.5)*v.span*aspect*scale;
 const startY=.713+r.roomZ*v.span*scale;
 const startZ=eyeZ-scale*3.8;
 const walk=clamp(t/1.5,0,1);
 let height=lerp(startY,.706,smooth(walk*1.52));
 let depth=lerp(startZ,1.763,walk*walk*(2.5-1.5*walk));
 let x=lerp(startX,-.083,stride);
 let air=0,arcTime=-1,load=0;
 // Each small leap has its own takeoff, arc, landing and recovery.
 for(const [a,b,z0,z1,h0,h1,h] of [[1.50,1.91,1.763,2.25,.706,.569,.152],[1.99,2.44,2.25,2.74,.569,.435,.169],
    [2.59,3.04,2.74,3.38,.435,.022,.2]]){
   if(t<a)continue;
   const step=clamp((t-a)/(b-a),0,1),flight=4*step*(1-step);
   depth=lerp(z0,z1,step);height=lerp(h0,h1,step)+flight*h;
   if(t<=b){air=flight;arcTime=r.turn>.5?1-step:step}
   load=max(load,.41*smooth((t-a+.067)/.065)*smooth((a+.105-t)/.107),.32*smooth((t-b+.045)/.05)*smooth((b+.11-t)/.11))
 }
 x=lerp(x,-.19,smooth((t-1.48)/.88));
 const run=smooth((t-3.015)/.765);
 const origin=mix(at(x,height,depth),ring.body.origin,run);
 const forward=ring.body.z,yaw=Math.atan2(dot(forward,right),dot(forward,front));
 const look=smooth(r.turn)*PI,still=.29-.062*sin(s.time*1.17);
 const shoulder=look+T.delta(still,look)*smooth(r.faceStop)*smooth((t-2.11)/.34)*smooth((2.83-t)/.39);
 const toward=r.roomYaw+.043*sin(s.time*1.22);
 const heading=shoulder+T.delta(toward,shoulder)*(1-smooth(t/.44))+T.delta(yaw,shoulder)*smooth((t-2.93)/.85);
 const z=rotate(front,right,heading),twig=[0,-50,0,0];
 const size=lerp(lerp(scale*(1-r.roomZ*.87),.91,stride),1,away);
 const body={origin,x:cross(z,U),y:U,z,tree:0,air,angle:air*(.34-.72*arcTime),load,pivot:0,scale:size,arcTime,twig};
 const hero=add(origin,U,.39*size);
 return {vp:matrix(eye,focus,fov,aspect),porch:true,portal:t<2.22?portal:null,aperture:t,
   eye,focus,fov,hero,body,twig,time:s.time,sky:mixSky(s,approach),gate:[...door,t<2.22?-2:-1],
   shadow:[origin[0],origin[1]-air*.163,origin[2],.97-.59*air]}
}
function mixSky(s,t){
 const {rain,fog,dusk,wind}=s.sky;
 return [rain*t,fog*t,dusk*t,wind*t]
}
function nestCamera(s,aspect){
 if(s.doorRoute)return passageCamera(s,aspect);
 if(s.outside)return doorstep(s,aspect);
 if(!s.portrait&&!s.exhibit){
   const mark=T.roomMark(s),{eye,span,x,y,scale,crop,left,top,width,height}=T.bedside(aspect,mark,s.gentle);
   const focus=[eye[0],eye[1],0],twig=[0,-50,0,0];
   const yaw=(s.roomYaw??.53)+.043*sin(s.time*1.22);
   const resting=yaw+T.delta(1.09,yaw)*mark.nap;
   // Resolve the approach relative to the bed so angles either side
   // of the rear meridian follow the same turn after the jump.
   const toBed=-1.14,start=toBed+T.delta(yaw,toBed);
   const angle=mark.turn?lerp(lerp(start,1.09,mark.nap),toBed,mark.turn):resting;
   const z=[sin(angle),0,cos(angle)];
   const origin=[eye[0]+(x-.5)*span*aspect,eye[1]+(.5-y)*span,0],hero=add(origin,U,(.415-.19*s.sleep)*scale);
   const body={origin,x:cross(z,U),y:U,z,tree:0,air:mark.hop*.56,load:mark.gather*.39,angle:0,pivot:0,scale,arcTime:s.nap>4.4?1-mark.jump:mark.jump,twig};
   // A resting place for the satchel in the same painting coordinates as the bed.
   const ground=top+height*948/1672;
   const packScale=.278*width*span*aspect;
   body.pack={size:packScale,point:[eye[0]+(left+width*292/941-.5)*span*aspect,
     eye[1]+(.5-ground)*span+.114*packScale,0]};
   const fov=360/PI*Math.atan(span/(2*eye[2]));
   return {vp:matrix(eye,focus,fov,aspect),room:true,hearth:aspect,body,hero,eye,focus,fov,twig,time:s.time,
     crop,sky:[0,.9*s.sleep+.49*s.pillow,0,-1-s.veil],gate:[x,y+mark.hop*.062,scale/span/aspect,scale/span],shadow:[...origin,.84]}
 }
 const sleep=s.sleep,angle=.29+(s.portrait?s.turntable:0)+.42*sleep+.018*sin(s.time*1.41);
 const origin=[.036,.112,s.portrait?.43:.053],z=[sin(angle),0,cos(angle)],twig=[0,-50,0,0];
 const body={origin,x:cross(z,U),y:U,z,tree:0,air:0,load:0,angle:0,pivot:0,scale:1.04,arcTime:-1,twig};
 const hero=add(origin,U,.4-.19*sleep);
 const eye=[.11+.045*sin(s.time*.48),1.23+.173*sleep,3.8*clamp(.467/aspect,.87,1.31)-.39*sleep];
 const interest=!s.portrait&&!s.exhibit&&!s.gentle?T.attention(s):0;
 const focus=[0,.663-.227*sleep+.018*interest,0];
 eye[2]-=.28*interest;
 let fov=56;
 if(s.portrait){
   // Give the brush room in profile without shrinking a front view.
   const profile=.943*sin(angle)-.008*cos(angle);
   const rear=smooth((.59-cos(angle)-.36*sin(angle))/1.51);
   const shift=.036-(.476+.085*rear)*profile-.055*rear;
   const detail=s.zoom||0;
   eye[0]=lerp(shift,.036+.057*sin(angle),detail);eye[1]=lerp(1.06,.806,detail);
   eye[2]=5.6;
   // Keep the full tufts, bib and strap crossing in the portrait.
   const full=(3.06+1.76*profile*profile+.55*rear)*clamp(.467/aspect,.86,1.58);
   const width=lerp(full,1.577*clamp(.467/aspect,.923,1.58),detail);
   fov=360/PI*Math.atan(Math.tan(28*PI/180)*width/(eye[2]-.43));
   focus[0]=eye[0];focus[1]=lerp(.612,.767,detail);focus[2]=.43;
 }
 if(s.exhibit){
   const zoom=clamp(.467/aspect,.87,1.44);
   fov=44;eye[0]=0;eye[1]=1.272;eye[2]=1.022+2.32*zoom;
   focus[1]=.864;focus[2]=1.022
 }
 return {vp:matrix(eye,focus,fov,aspect),room:true,body,hero,eye,focus,fov,twig,time:s.time,
   sky:[0,0,s.exhibit?1:s.portrait?.3:0,-1-s.veil],gate:[30,30,30,0],shadow:[...origin,.84]}
}
// Stay on the outside of the bend. Looking into the turn reveals the
// circular path ahead and keeps the trunk out of the way on reversals.
const alongZero=()=>along(0);
// Keep both Sammy and a distant landing inside a narrow portrait frame.
// Translate the lens in its own plane and pull back just enough to fit
// both points. The existing camera damping handles entry and release.
function frameLanding(s,aspect,eye,focus,fov,hero,b){
 if(s.dragAim?.cancel||s.gentle||s.photo||abs(s.orbit.pan)>.04||abs(s.orbit.tilt)>.04)
   return {eye,focus};
 b??=s.bound||T.plan(s);
 const point=s.homeRun?homeTrack(b.toZ,b.toX,.022):
   track(b.toZ,b.toX+(s.bridge?T.spanX(b.toZ):0),s.side,b.rise||0);
 const forward=unit(sub(focus,eye)),right=unit(cross(forward,U)),up=cross(right,forward);
 const dest=sub(point,eye),body=sub(hero,eye);
 const far=dot(dest,forward),near=dot(body,forward);
 const yScale=Math.tan(fov*PI/360),xScale=yScale*aspect;
 // Reserve the bottom quarter for thumbs and the top for directions.
 const dx=dot(dest,right),dy=dot(dest,up),hx=dot(body,right),hy=dot(body,up);
 const edge=s.bound?.63:.74,nearEdge=b.oak?.34:.48;
 const back=clamp(max((abs(dx-hx)/xScale-edge*far-nearEdge*near)/(edge+nearEdge),
   ((dy-hy)/yScale-.57*far-.39*near)/.96),0,b.oak?7.4:3.8);
 const shiftX=dx-clamp(dx,-edge*(far+back)*xScale,edge*(far+back)*xScale);
 const shiftY=dy-clamp(dy,-.42*(far+back)*yScale,.57*(far+back)*yScale);
 const shift=add(add(times(forward,-back),right,shiftX),up,shiftY);
 return {eye:add(eye,shift),focus:add(focus,shift)}
}
function courtyardCamera(s,aspect,previous,dt){
 const body=pose(s),p=body.origin,hero=add(p,U,.39);
 const motion=trailMotion(s,previous,dt);
 const {tx,ty}=T.homePoint(s.z),along=[tx,0,ty],inward=cross(along,U);
 const door=1-smooth((abs(T.homeGap(s.z,T.HOME_GATE))-.58)/2.86);
 const show=door*(1-.82*s.drive);
 const pan=clamp(s.orbit.pan,-1,1);
 // On the move follow the tangent of the oak circuit. At the door,
 // bench and basket the wider view still frames the interaction.
 const running=smooth(((motion?.drive??s.drive)-.04)/.92)*smooth(abs(s.dz)*1.6);
 const auto=s.gentle||s.photo||s.charging?0:1-smooth(Math.hypot(pan,s.orbit.tilt)/.32);
 const ahead=auto*smooth((s.coast||0)/T.speeds[0])*(.12*smooth(s.lead)-.035);
 const bend=lerp(1.124+.31*show+.04*s.lead,.19+ahead,running);
 const yaw=clamp(lerp(bend,PI-bend,motion?.turn??smooth(s.reverse))+pan,-.04,PI+.04);
 const direction=rotate(along,inward,yaw);
 const radius=(4.64+.36*s.lead+1.49*show)*(1-(s.camera||0))*clamp(.467/aspect,.89,1.28);
 let focus=add(add(p,U,.55+.36*show-.36*s.h),direction,.86+.48*show);
 let eye=add(add(p,direction,-radius),U,2.42+.32*s.lead+.13*show-.42*s.h+1.91*s.orbit.tilt);
 const nearShop=1-smooth((abs(T.homeGap(s.z,T.bench.z))-.93)/1.21);
 const view=nearShop*smooth((s.x+.16)/1.04)*(1-smooth(s.h/.64))*(1-.82*s.drive*(s.assembly?0:1));
 if(view){
   const centre=mix(p,homeTrack(T.bench.z,T.bench.x),.49);
   const look=rotate(along,inward,.47+pan*.69);
   focus=mix(focus,add(centre,U,.58),view);
   eye=mix(eye,add(add(centre,look,-radius*.904),U,1.86+1.35*s.orbit.tilt),view)
 }
 // Frame both paws, the end of the handle and the loose top even on a
 // narrow phone. Hold a steady shot during each swing and the final nod.
 const craft=s.assembly?T.buildView(s.assembly.time):0;
 if(craft){
   const {tx,ty}=T.homePoint(T.bench.z),tangent=[tx,0,ty];
   const board=homeTrack(T.bench.z,T.bench.x);
   const wide=1-smooth((s.assembly.time-4.77)/.91);
   const centre=add(add(add(board,tangent,.19),cross(tangent,U),.057+.067*wide),U,.562);
   const range=max(2.64,(1.47+.314*wide)/aspect);
   const dir=rotate(tangent,cross(tangent,U),-.19);
   const shot=add(add(centre,dir,-range),U,.224*range);
   focus=mix(focus,centre,craft);
   eye=mix(eye,shot,craft)
 }
 // At the opening use the same tangent and shoulder as the forest lens.
 // The camera is still free to swing to the outside of the circular path.
 const open=(1-smooth((abs(T.homeGap(s.z,0))-.55)/4.3))*(1-smooth((s.x+.66)/1.94));
 if(open){
   const f=alongZero(),dir=rotate(f,cross(f,U),PI*(motion?.turn??smooth(s.reverse))+pan);
   const shoulder=cross(dir,U);
   const e=add(add(add(p,dir,-radius),shoulder,.42),U,2.1-.29*s.h+1.91*s.orbit.tilt);
   eye=mix(eye,e,.43*open);focus=mix(focus,add(add(p,U,.61),dir,1.14),.43*open)
 }
 // Look past Sammy's shoulder at the basket and its small tally board.
 const pantry=(1-smooth((abs(T.homeGap(s.z,T.basket.z))-1.16)/.99))*
   smooth((s.x+1.22)/1.24)*(1-smooth(s.h/.52))*(1-.93*s.drive);
 if(pantry){
   const {tx,ty}=T.homePoint(T.basket.z),f=[tx,0,ty],r=cross(f,U);
   const q=homeTrack(T.basket.z,T.basket.x,.484);
   const centre=add(add(mix(q,p,.39),f,.21),U,.31);
   const lens=rotate(f,r,1.75+.48*smooth((T.homeGap(s.z,T.basket.z)+.68)/1.77)+pan*.78);
   const reach=max(3.64,(3.03+.36*smooth(.85-s.x))/aspect);
   eye=mix(eye,add(add(centre,lens,-reach),U,2.33+1.31*s.orbit.tilt),pantry);
   focus=mix(focus,centre,pantry)
 }
 if(s.charging)({eye,focus}=frameLanding(s,aspect,eye,focus,57,hero));
 if(previous&&!previous.room&&(!previous.porch||previous.aperture>T.PORCH)&&dt>0){
   const k=1-Math.exp(-dt*(s.handoff?6.3:12.6));
   eye=mix(previous.eye,eye,min(k,dt*26/Math.max(.01,distance(eye,previous.eye))));focus=mix(previous.focus,focus,k)
 }
 const {rain,fog,dusk,wind}=s.sky;
 const framing=57-3.74*T.discoveryZoom(s);
 const fov=previous&&s.handoff?lerp(framing,previous.fov,Math.exp(-dt*8)):framing;
 return {vp:matrix(eye,focus,fov,aspect),circuit:true,motion,craft,body,hero,eye,focus,fov,twig:body.twig,time:s.time,
   sky:[rain,fog,dusk,wind],gate:[...homeTree.door,-1],shadow:[p[0],.022,p[2],1/(1+1.95*s.h)]}
}
// One centreline per physical oak, shared by every route through it.
// The inner crown is a soft obstacle. Individual moving sprays are
// handled by the foliage shader, so the lens never chases the wind.
const oakViews=T.trees.map(t=>{
 const root=base(t),growth=canopyGrowth(t),back=flat(base(T.partner(t)),root);
 const stem=Array.from({length:14},(_,i)=>trunkAt(t,i,root));
 const crown=add(add(root,back,.81),cross(back,U),-.44*growth.lean);
 crown[1]+=14.9+.43*growth.rise;
 return {root,stem,crown,radius:1.96*growth.opening}
});
function oakSidestep(eye,hero,last){
 const dx=eye[0]-hero[0],dy=eye[1]-hero[1],dz=eye[2]-hero[2];
 const span=Math.hypot(dx,dz),length2=span*span+dy*dy;
 if(span<.7)return 0;
 const x=dx/span,z=dz/span;
 let best=0;
 for(let i=0;i<oakViews.length;i++){
   const {root,stem,crown,radius}=oakViews[i];
   let u=root[0]-hero[0],v=root[2]-hero[2],depth=u*x+v*z;
   if(depth< -2||depth>span+3||abs(v*x-u*z)>3.4)continue;
   const h=hero[1]+dy*clamp(depth/span,0,1)-root[1];
   let side=0,push=0;
   if(h>=0&&h<13){
     const j=Math.floor(h),a=stem[j],b=stem[j+1];
     u=lerp(a[0],b[0],h-j)-hero[0];v=lerp(a[2],b[2],h-j)-hero[2];
     depth=u*x+v*z;side=v*x-u*z;
     const clearance=trunkWidth(h)+.32;
     push=max(0,clearance-abs(side))*smooth((depth-.45)/.65)*smooth((span+.53-depth)/.6)*smooth(13-h)
   }
   if(h>11.5){
     u=crown[0]-hero[0];v=crown[2]-hero[2];
     const y=crown[1]-hero[1],t=clamp((u*dx+v*dz+y*dy)/length2,0,1);
     const brush=(radius+.32-Math.hypot(u-t*dx,v-t*dz,y-t*dy))*smooth(t/.48);
     if(brush>push){push=brush;depth=t*span;side=v*x-u*z}
   }
   if(!push)continue;
   // Keep the chosen shoulder across the centre of an obstruction.
   const sign=abs(side)<.16&&abs(last)>.025?Math.sign(last):side>0?-1:1;
   const turn=sign*min(.21,Math.atan2(push,max(.45,depth)));
   if(abs(turn)>abs(best))best=turn
 }
 return best
}
export function camera(s,aspect,previous=null,dt=0){
 if(s.mode==='nest')return nestCamera(s,aspect);
 if(s.region)return ridgeCamera(s,aspect);
 if(s.ascent)return oakCamera(s,aspect,homeTree);
 if(s.homeRun)return courtyardCamera(s,aspect,previous,dt);
 if(previous?.room)previous=null;
 // Keep the walking shoulder through the gather, flight and first step.
 // Otherwise the portrait offset disappears as soon as the feet lift.
 const jump=s.bound||(s.charging&&T.plan(s)),hop=jumpLens(s,jump);
 const motion=trailMotion(s,previous,dt,hop);
 const body=pose(s),p=body.origin,lead=motion?.lead??s.lead;
 let carrier=p;
 const f=along(s.z),right=across(s.z),d=1-(s.camera||0);
 const reverse=motion?.reverse??smooth(s.reverse),bearing=PI*reverse*(motion?.dir||1);
 // Follow the slanting trunk and the bend back under the bridge.
 // The tangent rotates with the camera on the return trip as well.
 // Fade into the diagonal line of the log on the approach. At the far
 // end spanSlope already blends into the bank's tangent.
 const manual=s.photo||s.gentle?0:1-smooth(Math.hypot(s.orbit?.pan||0,s.orbit?.tilt||0)/.32);
 const boarding=!s.bridge&&s.mode==='walk'&&s.z<T.WATER?
   manual*smooth((s.z-T.WATER+3.1)/3.1)*(s.pref?Number(s.pref===1):smooth((s.x-.03)/1.08)):0;
 const rail=(s.bridge?1:boarding)*Math.atan(T.spanSlope(s.z));
 const hero=add(p,body.y,.39*body.scale);
 const den=T.dens.reduce((a,b)=>abs(s.z-a.z)<abs(s.z-b.z)?a:b);
 const center=track((den.z+den.end)*.5);
 const gate=[...center,(den.end-den.z)*.5+.11];
 const overlook=smooth(s.overlook||0);
 const under=s.mode!=='roof'?(1-overlook)*smooth((s.z-den.z+1.6)/1.77)*smooth((den.end+1.62-s.z)/1.8):0;
 const factor=clamp(.46/aspect,.87,1.35);
 // A small speed-dependent pullback keeps the next stretch of path visible.
 // Use the damped speed, independent of the vertical phase of a bound.
 const pace=s.gentle?0:smooth(lead)*(1-under)*(1-s.openingPose);
 const heading=cos(PI*reverse),slopeHere=sightSlope(s.z)*heading;
 const trail=s.mode==='walk'&&!s.bridge&&!s.transfer&&!s.transit&&!s.handoff&&(!s.charging||hop)?
   manual*(1-under)*(1-overlook)*(1-s.openingPose):0;
 const free=trail*heading*heading;
 // A quiet shoulder view at walking pace, a little more room for the
 // trotting paws, then a longer sightline for the extended sprint.
 const stride=free*pace;
 const moving=free*(motion?.moving??smooth((s.coast||0)/T.speeds[0]))*(1-boarding);
 const walk=moving*(1-smooth(lead/.32));
 const jog=(moving-walk)*(1-smooth((lead-.34)/.66));
 const guide=moving*smooth((abs(heading)-.62)/.38);
 // Apply the bend as an offset from the path tangent. Mixing a partial
 // U-turn with the path direction would drag it back at either end.
 const dir=heading<0?-1:1;
 const tangent=motion&&guide?times(trailBearing(s.z,times(f,dir),dir,guide,pace),dir):f;
 const look=motion?rotate(tangent,cross(tangent,U),bearing+rail):
   trailBearing(s.z,rotate(f,right,bearing+rail),heading,guide,pace);
 const side=unit(cross(look,U));
 let range=lerp(3.84+.52*lead+.31*pace-.23*walk,2.93,under)*factor*d;
 const behind=add(p,look,-range);
 let eye=add(behind,side,lerp(.47,.19,under)+s.sway*.22+.13*jog);
 eye[1]+=lerp(1.82+.13*lead,1.12,under)*d-.24*s.h-.78*Math.sin(slopeHere);
 eye[1]=max(eye[1],T.elevation(s.z-range*cos(PI*reverse))+.64);
 let focus=add(add(p,U,.611+.19*Math.sin(slopeHere)),look,1.14);
 if(s.mode==='walk'&&!s.bridge&&(!s.bound||hop)&&!s.transfer){
   const curve=(s.bank||0)*(1-under);
   focus=add(focus,side,.165*curve);
   eye=add(eye,side,-.062*curve);
   focus[1]-=.033*(s.compression||0)
 }
 if(!s.tree&&!s.bridge&&!s.transit&&s.mode!=='roof'&&s.mode!=='log'){
   const ahead=track(s.z+cos(PI*reverse)*2.1,s.x*.5,s.side,.58);
   focus=mix(focus,ahead,.28*(1-sin(PI*reverse)))
 }
 focus[1]-=.13*s.h;
 // Read the tangent and the height on the far side of the bend. The
 // preview reaches farther at running speed, even when travelling back.
 // Drop into a lower chase view only on unobstructed, level ground.
 const lowView=free*(1-smooth(abs(slopeHere)/.42))*(1-smooth(abs(s.x)/1.67));
 eye[1]-=lowView*(.24+.07*pace);focus[1]-=.066*lowView;
 if(trail){
   const reach=3.14+2.42*pace,z=s.z+heading*reach;
   const target=track(z,s.x*.44,s.side);
   const bend=clamp(dot(sub(target,p),side),-1.6,1.6);
   const drop=smooth((T.elevation(s.z)-target[1]-.12)/1.85);
   const lift=free*drop*(.74+.28*pace);
   const rest=free*(motion?.poise??smooth(s.poise||0));
   focus=add(add(focus,side,bend*(.14*free+.15*stride)),look,.18*jog+.39*stride);
   focus[1]-=.45*lift+.06*rest;
   eye=add(add(eye,look,.33*rest-.14*stride),side,-.13*bend*stride+.21*rest);
   eye[1]+=lift-.045*stride-.17*rest-.075*walk;
   // The trailing brush is the closest point to a portrait lens. Frame
   // its resting sweep alongside the head and allow for diagonal steps.
   const portrait=(motion?trail*(1-boarding):guide)*smooth((1.12-aspect)/.59);
   if(portrait){
     const turn=clamp((s.plume||0)-.86*sin(s.yaw-bearing),-.59,.59);
     const pivot=motion ? .64*sin(PI*reverse)+.36*sin(PI*s.reverse) : 0;
     const resting=motion?1-motion.moving:0;
     eye=add(add(eye,side,portrait*(-.56-.1*jog+turn*(1-pivot)-.17*rest)),look,
       -portrait*(.46+.64*Math.hypot(.10,turn)+1.08*pivot+.24*rest+resting*max(0,1-d)));
     // At close zoom a diagonal landing leaves the nose just outside
     // the frame on the far verge. Keep that margin as the feet settle.
     const edge=max(0,1-d)*clamp(s.x*heading,-1,1)*smooth(abs(sin(s.yaw-bearing))/.45);
     focus=add(focus,side,portrait*((-.23-.142*walk-.09*resting)*(1-.73*pivot)+turn*(.44-.22*pivot)+.86*edge))
   }
 }
 // Ease the whole foot of the log into tall screens while Sammy stays
 // on the middle trail. Steering onto it takes over the framing.
 if(free&&s.z>T.WATER&&s.z<T.LOG.heel+1.6){
   const bank=free*smooth(heading)*smooth((s.z-T.WATER)/3.7)*
     smooth((T.LOG.heel+1.6-s.z)/4.3)*smooth((.83-aspect)/.39)*
     smooth((s.x+2.18)/1.62)*smooth((1.37-s.x)/.94);
   eye=add(add(eye,look,-1.23*bank),right,-.18*bank);
   eye[1]+=.22*bank;
   // The portrait shoulder already aims across the log. Counter its
   // lateral bias through a turn so the two offsets cannot accumulate.
   focus=motion?add(focus,side,.32*bank):add(focus,right,-.305*bank)
 }
 // On the last descent pan towards the relocated porch. Rotate around
 // Sammy so he stays centred when the opening first comes into view.
 if(s.mode==='walk'&&s.z>T.LENGTH-12&&(!s.bound||hop)){
   const turn=.54*smooth((s.z-T.LENGTH+11)/8)*smooth((T.LENGTH+.2-s.z)/4)*(1-reverse);
   const swing=v=>add(p,rotate(sub(v,p),cross(sub(v,p),U),turn));
   const y=eye[1],fy=focus[1];eye=swing(eye);focus=swing(focus);eye[1]=y;focus[1]=fy
 }
 if(s.bridge&&s.mode!=='water'){
   // Follow the bend under the wooden bridge. Aim down the shared path
   // as soon as the next two metres reach the junction, in either direction.
   const heading=cos(PI*reverse),ahead=s.z+heading*2.35;
   const turn=smooth((s.z-T.BANK)/1.54)*smooth((T.MERGE-s.z)/2.05);
   const target=track(ahead,T.spanX(ahead)+s.x*.38,0,.62);
   focus=mix(focus,target,.32*turn)
 }
 // Keep a single shoulder throughout a series of hops. Aim along the
 // actual rail, lifting the view before the stepping stones come into
 // range. Neither a direction change nor an individual hop flips sides.
 const crossing=s.mode==='water'?1:s.bridge?1-smooth((s.z-T.BANK)/3.15):boarding;
 if(crossing){
   const stones=smooth((s.z-T.WATER-T.LOG_END+4.4)/4.3);
   const reach=2.66+.48*stones;
   const ahead=clamp(s.z+heading*reach,T.WATER,T.MERGE);
   const target=track(ahead,T.spanX(ahead),0,.39+crossingHeight(ahead));
   const ride=crossing*manual;
   const line=smooth(s.mode==='water'?heading*s.waterDir:abs(heading))*(1-smooth((s.z-T.BANK)/2.95));
   focus=mix(focus,target,crossing*line*(.45+.16*manual));
   const align=smooth((s.z-T.BANK+2.7)/2.7)*smooth(heading);
   focus=add(focus,side,-(.21+.53*stones-.53*align+.22*reverse)*ride);
   eye=add(eye,side,-.28*crossing+ride*(.83+.47*stones));
   // The brush is widest in profile. Give it space even when a hop
   // begins mid-turn, without changing the lens or orbit speed.
   const profile=sin(PI*s.reverse)**2;
   eye=add(eye,look,-ride*(.16+2.42*max(0,1-d)+.92*profile));
   eye[1]+=crossing*.42+ride*(.21+1.01*stones)*d
 }
 if(s.mode==='roof'||overlook){
   const preserve=s.mode==='roof'?1:overlook;
   const after=s.vault?.exit?smooth(s.vault.t):s.mode==='roof'?0:1;
   eye=add(eye,look,after*preserve*1.28);
   eye[1]=lerp(eye[1],max(eye[1],T.elevation(s.z)+3.09+after*.25),preserve);
   focus[1]=lerp(focus[1],p[1]+.47,preserve)
 }
 // Stay inside the lining when Sammy steps into daylight before the lens.
 if(s.mode!=='roof'){
   const z=s.z-range*cos(PI*reverse);
   const through=smooth((z-den.z+1.28)/1.35)*smooth((den.end+1.24-z)/1.32);
   if(through>0){
     const sweep=s.x<-.28?1:-1;
     const safe=track(z,clamp(s.x*.57+.11+sweep*1.35*sin(PI*reverse),-1.16,1.16),0,1.12);
     eye=mix(eye,safe,through*.94*(1-overlook))
   }
 }
 // Keep the frame still across consecutive taps. The hero can turn
 // independently of the camera while the player inspects an expression.
 const reaction=T.attention(s)*(s.gentle?.27:1);
 if(s.mode==='walk'&&reaction){
   const portrait=add(add(add(p,look,-2.13*max(1,factor)),side,.68*s.look),U,1.015);
   eye=mix(eye,portrait,reaction);
   focus=mix(focus,add(add(p,U,.608),side,.036*s.look),reaction)
 }
 // The hole and the nose share the frame. Remain inside the hollow
 // and keep both forepaws clear of the line of sight from either end.
 const work=T.digging(s);
 if(work?.view){
   const axis=times(f,s.reverse>.5?-1:1);
   const close=add(add(add(p,axis,-(s.den?2.16:2.23)),right,s.dx*.65),U,s.den?1.03:1.09);
   eye=mix(eye,close,work.view);
   const centre=add(add(p,U,.316+.084*work.present),right,s.dx*.178);
   focus=mix(focus,centre,work.view)
 }
 // Make room for a leap without mirroring its high frequency motion.
 const leap=manual&&!s.tree&&!s.homeRun&&(s.flight||jump);
 const widen=hop?hop.widen:leap&&!s.charging?smooth(leap.t/.32)*smooth((1-leap.t)/.37):0;
 const vistaDeck=!s.gentle&&!s.tree&&!s.homeRun?smooth((T.HALF_DECK-Math.abs(s.z-T.OVER))/3.12):0;
 if(widen){
   const ease=widen*manual*(s.flight?.47:1);
   eye=add(add(eye,look,-(.49+2*max(0,1-d))*ease),U,.134*ease);
   if(s.flight){
     const goal=s.flight.to;
     const landing=track(goal,T.spanX(goal),0,T.bridgeY(goal-T.WATER)+.42);
     focus=mix(focus,landing,.13*ease)
     focus=add(focus,side,-.52*ease)
   }else if(free&&!leap.oak&&!leap.opening){
     // A shallow arc reveals the extended paws on a long leap. Rotate
     // about the runner and return to the chase line before touchdown.
     const diagonal=smooth((leap.toX-leap.x)*heading/1.49);
     const sideRoom=s.side?.69:1;
     const reveal=hop ? .194*widen : .524*smooth(((leap.range||0)-1.46)/1.85)*sin(PI*leap.t)**2;
     const sweep=sideRoom*free*(1-diagonal)*reveal;
     const arc=v=>{
       const offset=sub(v,p);offset[1]=0;
       return add(v,add(times(offset,cos(sweep)-1),cross(offset,U),-sin(sweep)))
     };
     eye=arc(eye);focus=add(arc(focus),side,-1.21*sweep-.081*ease);
     if(hop){
       // Lead the paws toward the actual destination, reading the ground
       // beyond a crest without pulling focus down with the descending body.
       const goal=track(jump.toZ,jump.toX,s.side),line=sub(goal,p);
       line[1]+=s.h;
       focus=add(focus,line,.12*free*ease);
       // In portrait a diagonal launch can put the end of the brush
       // opposite the aiming mark. Ease back before the legs extend.
       const spread=smooth(abs(jump.toX-jump.x)/1.4)*smooth((.71-aspect)/.3);
       eye=add(eye,look,-spread*(.77+4.4*max(0,1-d))*smooth(ease/.37))
     }
   }
 }
 if(vistaDeck){
   eye=add(add(eye,side,.47*vistaDeck),U,.45*vistaDeck);
   focus=add(focus,side,-.23*vistaDeck)
 }
 let fov=60+(2.25*pace+1.72*stride)*(1-reaction)+manual*(s.flight?.61:2.64)*widen+2.1*vistaDeck-1.15*under,tether=0;
 // On a tall screen a conventional chase camera hides the inside bank.
 // Look diagonally along each trail and blend through the log centre.
 if(s.side&&(s.mode==='walk'||s.mode==='link')){
   const glimpse=smooth((s.z-T.SOURCE+4)/6)*smooth((T.SINK+4-s.z)/6)*(1-reaction);
   const bank=clamp((s.side*T.split(s.z)+s.x)/3.96,-1,1);
   // Carry a little height over the inner bend. With a gradual
   // bank the normal chase distance clears the whole stream.
   const falls=T.brookGrade(s.z);
   const reach=(5.18+.32*pace)*factor*d;
   const from=add(add(add(p,look,-reach),right,bank*1.87),U,3.15-.35*s.h-.87*sin(slopeHere));
   // Keep the morel and birch wood on the outer shoulders within reach.
   let shoulder=0;
   for(const o of T.curios)if(o.side===s.side&&o.x*s.side>1&&!T.owns(s,o)){
     shoulder=max(shoulder,1-smooth((abs(o.z-s.z)-1.9)/2.75))
   }
   const aim=add(add(add(p,look,1.19),right,-(1.23-.67*shoulder)*bank),U,.56-.17*s.h);
   const creek=manual*(1-smooth(abs(s.orbit?.pan||0)*6))*(1-shoulder*.81);
   from[1]+=(.34+.42*falls)*creek;
   const water=add(aim,right,-(.57+.23*falls)*bank*creek);
   eye=mix(eye,from,glimpse);focus=mix(focus,water,glimpse);
   fov+=(4.68+2.74*creek)*glimpse
 }
 // Isolate the flight parabola from the motion of the supporting ground.
 // At either end this correction is exactly zero, also on uneven landings.
 const arc=s.flight||s.bound;
 const bark=s.bound?.oak?s.bound:s.tree&&s.transfer?.from.bound?.oak?s.transfer.from.bound:null;
 const firstGrip=s.mode==='climb'?(bark?.5:max(0,(previous?.firstGrip||0)-dt)):0;
 const bounce=arc&&!s.tree&&!s.transfer&&!arc.opening&&!arc.oak?
   4*arc.t*(1-arc.t)*(arc.lift??.59):0;
 if(bounce){
   eye[1]-=bounce*(s.flight?.61:.52);
   focus[1]-=bounce*(s.flight?.26:.48)
 }
 let climbAdvance=clamp(s.rise,-1,1);
 if(s.tree){
   const t=s.tree,b=T.partner(t),a=base(t),g=base(b);
   const line=flat(a,g),sign=Math.sign(b.x-t.x);
   const out=rotate(times(cross(line,U),sign),times(line,sign),s.azimuth);
   const axis=limbAxis(t,s.band);
   const perched=smooth(s.perch);
   const swing=s.mode==='swing',drop=s.transit;
   const elapsed=swing?s.elapsed-s.launch:drop?drop.elapsed-drop.prep:0;
   const move=swing||drop?smooth(1+elapsed/T.LOAD):0;
   const flight=max(0,body.arcTime),impact=s.impact;
   // Follow a broader arc on long crossings. Carry the turn through
   // mid-flight and ease it out before the wrists reach the next limb.
   const sideArc=swing&&!s.gentle?smooth(flight/.48)*smooth((1-flight)/.54)*
     (.46+.54*smooth((s.duration-.61)/.41)):0;
   // Compose from the actual support point towards the selected tip.
   // Interpolate the look-ahead while dragging through the height rows.
   const k=s.band,station=limb(t,k,s.inset);
   const height=clamp(k-(swing?(s.launchAim||0):s.depression),0,T.levels.length-1),row=Math.floor(height);
   let goal=mix(limb(b,row),limb(b,min(T.levels.length-1,row+1)),height-row);
   if(swing)goal=mix(goal,limb(b,s.toBand),move);
   const nearTip=limb(t,k);
   const run=T.woodLeft(s);
   const bias=.59*smooth(run/1.8)*(1-move)*max(s.sight,smooth(run/2.1));
   const sightline=flat(station,mix(goal,nearTip,bias));
   // Read the bend a stride ahead. Blend into the actual landing
   // bearing before the paws reach the tip, even on a short run-up.
   const stride=smooth(abs(s.speed)/2.7)*(1-move)*(1-s.sight)*(1-smooth(abs(s.wrap||0)/PI))*perched;
   const ahead=max(0,s.inset-.81*t.span/t.chord);
   const guide=stride?unit(mix(axis,limbAxis(t,k,ahead),.58*stride)):axis;
   const toward=max(move,s.sight,1-smooth(run/(1.57+.56*stride)));
   const alignment=perched*toward*(1-(abs(s.wrap||0)/PI)*(1-s.sight));
   let follow=unit(mix(guide,sightline,alignment));
   if(impact>0){
     const from=flat(station,limb(b,k+(s.arrivalDrop||0)));
     const bearing=unit(mix(from,sightline,smooth(1-impact/T.SETTLE)));
     follow=landingBearing(s,bearing,cross(bearing,U),sign)
   }
   if(drop){
     // Keep the eye on one arc around Sammy, including branches where
     // the walking direction is almost opposite to the launch bearing.
     // If the player drops immediately after a crossing, leave from
     // the incoming bearing instead of first racing through a half turn.
     const home=unit(mix(axis,sightline,1-smooth(T.woodLeft(s)/1.57)));
     const arrival=drop.impact?flat(station,limb(b,k+(s.arrivalDrop||0))):home;
     const bearing=unit(mix(arrival,sightline,smooth(1-drop.impact/T.SETTLE)));
     const from=drop.impact?landingBearing(s,bearing,cross(bearing,U),sign,drop.impact):home;
     const lateral=cross(from,U),exit=times(along(drop.z),drop.direction);
     const yaw=Math.atan2(dot(exit,lateral),dot(exit,from));
     const start=.015+.42*smooth((drop.impact||0)/T.SETTLE);
     follow=rotate(from,lateral,yaw*smooth((elapsed+start)/(drop.duration+.015+start)))
   }
   const away=times(follow,-1);
   // Rotate about the trunk when moving up from a climbing hold. Interpolating
   // the two eye positions directly would carry the lens through the trunk.
   const crosswise=cross(out,U);
   const lookAngle=Math.atan2(dot(away,crosswise),dot(away,out));
   // Keep the same side of the ±π seam for the entire transfer. The
   // line from a staggered tip to its landing can cross it mid-stride.
   const branchTurn=s.coil?.orbit??Math.atan2(-dot(axis,crosswise),-dot(axis,out));
   const yaw=branchTurn+T.delta(lookAngle,branchTurn);
   // When leaving an arbitrary grip, distribute the turn over the climb
   // onto the branch and the beginning of the crouch. Avoid doing a
   // half-circle while the tail is still swinging over the bark.
   const orbit=swing&&s.launchPerch<1?
     smooth(lerp(s.launchPerch,1,clamp(s.elapsed/(s.launch-.095),0,1))):
     drop&&drop.perch<1?smooth(lerp(drop.perch,1,clamp(drop.elapsed/(drop.prep-.095),0,1))):perched;
   // Swing out to see past the tail, then lower the lens under the
   // branch. Keep a level horizon and ease back in line when aiming.
   const wrap=s.wrap||0,freeView=1-smooth(s.sight);
   // The grip angle already starts and stops with zero velocity. Spread
   // pitch and distance over that whole arc instead of accelerating both
   // just as the shoulders come over the side.
   const underside=abs(wrap)/PI*freeView;
   const turn=sin(.5*wrap),carry=s.hook?turn:s.boughView??turn;
   const flank=lerp(abs(turn),abs(carry),.71)*freeView;
   const sideAngle=s.gentle?1.03:1.26-.043*(1-smooth(T.woodLeft(s)/1.82));
   const sideView=lerp(wrap/PI,carry,.65)*sideAngle*freeView;
   let orbitAngle=yaw*orbit-sideView;
   if(s.hook){
     // Frame the handhold from the side that Sammy approaches. A
     // shortest arc also works when he starts behind the trunk.
     const end=sideAngle*s.hook.sign;
     orbitAngle=T.delta(lookAngle,end)*perched
   }
   const radial=rotate(out,crosswise,orbitAngle);
   const lateral=cross(U,radial);
   const vista=smooth(s.vista||0);
   // From the trunk the line of sight crosses the full run-up before
   // the gap. Ease towards the steeper tip view as that distance shrinks.
   const approach=run/(run+2.6);
   let pitch=lerp(.56+.065*s.band,.076,vista);
   // Ease through the same tracking angle used in the dive. The residual
   // weight decays on cancellation and while the paws load for take-off.
   // The lower forks are much closer vertically. An uphill crossing
   // can even have a downward label, so read the actual gap at the pads.
   const forkPitch=t.spur?clamp(.46-.81*Math.atan2(goal[1]-nearTip[1],
     Math.hypot(goal[0]-nearTip[0],goal[2]-nearTip[2])),.12,1.06):0;
   const tiltTo=drop=>drop<1?lerp(.56,.965,drop):lerp(.965,1.12,drop-1);
   if(s.sight>.001){
     const below=clamp(s.depression/s.sight,-1,2);
     const grade=clamp((a[1]-g[1])/t.chord,0,.4);
     const descent=tiltTo(below)+(.116+.29*grade)*clamp(below,0,1);
     pitch=lerp(pitch,t.spur?lerp(forkPitch,.35,approach*.59):lerp(descent,.43+.084*below,approach),s.sight);
     // On long, uphill boughs keep both tips below the top of the HUD.
     if(t.link!=null)pitch-=s.sight*smooth((run-2.8)/4.4)*(.04+.058*below)
   }
   if(swing){
     const fall=s.band-s.toBand;
     const diving=smooth(flight/.77);
     const steep=tiltTo(fall);
     // Carry the downhill angle through push-off after a held preview.
     // Otherwise the camera looks back up, then down a second time.
     const held=fall>0?lerp(s.sight,1,move)*(1-diving):0;
     const chase=t.spur?lerp(forkPitch,.58,diving):steep+.116*held+diving*(fall?.12:.07);
     pitch=lerp(pitch,chase,move);
     pitch-=sideArc*(fall?.076:.157)*(1-held)
   }
   if(impact>0){
     const angle=t.spur?.58:s.arrivalDrop===2?1.24:s.arrivalDrop===1?1.085:.63;
     pitch=lerp(pitch,angle,smooth((impact-.36)/.72))
   }
   if(drop){
     const home=smooth((flight-.66)/.38);
     const down=smooth((elapsed+T.LOAD)/(T.LOAD+.094));
     pitch=lerp(pitch,lerp(1.05+.054*s.band,.58,home),down)
   }
   pitch=lerp(pitch,-.253,underside);
   // The shoulder offset is independent of the direction across the path.
   // Preserve the horizon, not the pitch of the squirrel's neck or spine.
   // Keep the arm length continuous when a lower branch becomes home.
   const landing=smooth((flight-.51)/.49);
   const tier=swing?lerp(s.band,s.toBand,landing):s.band;
   const arc=sin(PI*flight)**2;
   // The long arc opens just off the shoulder, then recentres before
   // first contact. The horizontal bearing always follows the landing.
   const sweep=sideArc;
   // Pull back during the crouch and ease in over the second half.
   // Avoid coupling the camera to the very fast wrist extension.
   const reach=T.crossingRoom(s);
   const room=swing?smooth((elapsed+.23)/(.23+.15*s.duration))*smooth((1-flight)/.39):0;
   const widen=approach*(.51+.65*s.sight+1.52*min(1,abs(s.depression||0))*(1-move));
   // Leave room for the tip to settle beside the backpack. Give up the
   // margin before sighting a landing or reaching the launch point.
   const crown=perched*smooth(run/.92)*(1-flank)*(1-move)*(1-s.sight)*(1-reaction);
   const brushRoom=flank*(2.27+.87*smooth((.51-aspect)/.16))+1.01*crown*smooth((.68-aspect)/.24);
   // The brush projects toward the lens on the approach and swings out
   // again after landing. Make room before the crouch and keep it through
   // the turn, including a return queued before the rear paws have landed.
   const recovered=s.landed?(1-smooth(run/.97))*freeView*(1-vista)*(1-reaction)*(drop?1:1-move):0;
   const crossingView=max(drop?move:swing?smooth(s.elapsed/.28):0,smooth(impact/.38),recovered)*perched*(1-flank);
   const portrait=crossingView*smooth((.79-aspect)/.29);
   const splay=smooth(abs(t.stations[k].yaw)/.48);
   const runView=swing&&s.runEnd>0?1-smooth((elapsed+.5)/.39):0;
   const turnView=smooth(impact/.32)*smooth((T.SETTLE-impact)/.32);
   const margin=portrait*(.89+.28*smooth((.5-aspect)/.10)+.42*smooth((1-d)/.18)-.62*room-.32*arc+
     splay*(.36*turnView+1.53*runView));
   const range=(4.02+.094*tier-.126*move*(1-landing)+.24*arc+.21*sweep+.78*room+.32*reach+widen+(.39+.38*manual)*vista*(1-move)+brushRoom+margin)*clamp(.46/aspect,.96,1.22)*lerp(1,d,.56);
   const lensUp=rotate(U,radial,-pitch);
   // Shift just enough to separate the lowest perch from Sammy's
   // silhouette. Centre the lens again before his paws leave the wood.
   const peek=clamp(s.depression||0,0,1)*(1-move)*(t.spur?.45:1);
   const width=range*cos(pitch);
   const offset=lerp(min(.97,.29*width)*(1-.33*crossingView-.38*portrait),width*.341,sweep);
   const shoulder=(1-.68*s.sight*(1-move))*(offset*(1-.48*body.pivot)+(.45+.49*(d-1)+.84*(1-smooth(run/1.04)))*peek*(1-.94*approach)*(1-portrait))*(1-flank);
   const chase=add(add(hero,rotate(radial,U,pitch),range),lateral,shoulder);
   // Ease the line of sight toward the selected landing before launch.
   const aim=swing?lerp(s.sight,1,move)*(1-landing):s.sight;
   // Reserve room beside the landing ring for the fixed height buttons.
   const bridgeRoom=T.bridgeOak(t)?.117*(1-approach)*(1-move)*s.sight:0;
   const clearance=((.065+.19*approach)*peek+bridgeRoom)*(1-smooth((aspect-.45)/.22));
   const tailRoom=.52*flank*cos(PI*smooth(s.backing||0));
   const lift=.49-.47*flank-.14*crown+.055*aim-.139*room-(.19+.13*peek)*portrait;
   const settle=max(landing,smooth(impact/.74));
   const tipRoom=.103*smooth((.65-aspect)/.22)*(1-smooth(run/1.82))*(1-crossingView)*freeView*(1-.25*flank)*perched;
   const centre=(.04+.16*approach)*(1-flank)-.17*crown+clearance*(1-portrait)-.021*peek-.057*sweep-.048*vista-.07*room-tipRoom
     -portrait*(.15-.10*arc+.15*settle+.09*body.pivot+.195*runView*splay*(s.launchPerch??1));
   const stare=add(add(add(hero,lensUp,lift),lateral,centre),follow,.22*aim+.092*sweep-tailRoom);
   stare[1]-=.082*(swing?lerp(s.depression,s.band-s.toBand,move)*(1-landing):s.depression);
   // Lead by a handhold, then hold the horizon still as the feet catch
   // up. The shoulder stays on the same side of the tree throughout.
   if(previous?.onTree&&dt>0)
     climbAdvance=lerp(previous.climbAdvance??climbAdvance,climbAdvance,1-Math.exp(-dt*12));
   const advance=climbAdvance;
   // A three-quarter view separates the near wrist and ankle from the
   // torso. Track part of the stem's bow without copying the gait.
   // Follow the curvature of the bole ahead of the gripping paw. Brake
   // the look-ahead near a selected fork instead of overshooting it.
   const altitude=s.hook?p[1]-a[1]:s.alt;
   const stop=s.mode==='top'?altitude:s.ladder>=0?T.branchHeight(t,s.ladder):advance>0?T.branchHeight(t,2):0;
   const leadIn=advance*smooth(abs(stop-altitude)/1.07)*(s.gentle?.45:1);
   const next=trunkAt(t,altitude+.92*leadIn,a),stem=trunkAt(t,altitude,a);
   const climb=add(mix(a,[hero[0],a[1],hero[2]],.69),U,max(1.04,altitude+(s.climbFloat||0)+.43+.24*advance+.16*leadIn));
   climb[0]+=(next[0]-stem[0])*.42;
   climb[2]+=(next[2]-stem[2])*.42;
   // Look past the gripping paw when moving around a trunk. The shoulder
   // remains on the same side as the next branch, including on reversal.
   const scan=.196*s.traverse*(1-perched);
   climb[0]+=crosswise[0]*scan;climb[2]+=crosswise[2]*scan;
   // Leave the trailing brush clear of the lower controls until the
   // rear feet take the load and Sammy has climbed his first step.
   const gripRoom=smooth(firstGrip/.5)*smooth((.78-aspect)/.34);
   climb[1]-=.43*gripRoom;
   const wide=(4.49+.72*smooth((s.alt+(s.climbFloat||0))/3)+.24*advance*advance+.62*gripRoom)*lerp(1,d,.57);
   const stepIn=smooth(s.perch/.82);
   const tetherPoint=mix(climb,add(hero,U,.48),stepIn);
   // Ease back to the true jump axis before the launch. The turn
   // shrinks continuously as the player rounds the far side of the tree.
   const angle=-.831*dot(line,crosswise)*(1-stepIn)*(s.relay?stepIn:1)*(s.gentle?.56:1);
   const elbow=rotate(radial,cross(radial,U),angle);
   // When looking straight along the branch, stay under its lower
   // lip until the side view has cleared the run of the wood.
   const duck=smooth((dot(out,line)-.9)/.1)*(1-stepIn)*smooth((altitude-.66)/1.07);
   const hook=add(add(tetherPoint,elbow,lerp(wide,3.87,stepIn)),U,.21-.35*advance-1.42*duck);
   eye=mix(hook,chase,perched);
   focus=mix(tetherPoint,stare,perched);
   if(wrap&&s.sight){
     // When sighting from underneath, compose around the actual take-off
     // plane. Pull back along the optical axis to retain the lower paws.
     const top=add(limb(t,s.band,s.inset),U,.39*body.scale);
     const offset=times(sub(top,hero),smooth(s.sight));
     const framing=[.59*offset[0],.39*offset[1],.59*offset[2]];
     focus=add(focus,framing);
     eye=add(eye,framing);
     eye=add(eye,unit(sub(eye,focus)),1.28*Math.hypot(...offset))
   }
   const coast=drop?descentCoast(s,body):dolly(s);
   // The lens rides the smoothed arc. The paws still follow every
   // centimetre of the spring, without transferring it to the horizon.
   if(!drop)coast[1]-=T.branchSpring(s);
   eye=add(eye,coast,.97);focus=add(focus,coast,drop?.93:.73);
   carrier=add(p,coast);
   // The next frame inherits this displacement. Excluding the grip
   // oscillation here keeps it out of the follow spring as well.
   carrier[1]+=(s.climbFloat||0)*(1-stepIn);
   // View the paws from the open side of the bough. Keep the real
   // branch axis for all jump targets and for the next take-off.
   if(reaction&&s.mode==='top'){
     // Travel around the perch on an arc. A straight chord would
     // clip the tail halfway through the turn on a narrow phone.
     const v=sub(eye,p),across=dot(v,lateral),behind=dot(v,radial);
     const offset=3.62*max(1,factor);
     const yaw=lerp(Math.atan2(across,behind),Math.atan2(offset,-1.67),reaction);
     const radius=lerp(Math.hypot(across,behind),Math.hypot(offset,1.67),reaction);
     eye=add(add(p,rotate(radial,lateral,yaw),radius),U,lerp(v[1],1.42,reaction));
     focus=mix(focus,add(add(p,U,.694),follow,-.139),reaction)
   }
   const reveal=T.landingView(s);
   if(reveal)focus=mix(focus,limb(b,s.toBand),.081*reveal);
   fov=59+2.35*reach+1.65*arc+1.26*sweep+2.8*reveal+3.75*manual*vista*(1-move)*(1-reaction);
   if(swing&&!s.photo){
     // Keep the landing in view on wide diagonals. Ease out along the
     // lens axis before takeoff and finish the return before touchdown.
     const gap=T.landingDistance(t,k,s.toBand);
     const open=smooth((elapsed+T.LOAD)/(T.LOAD+.28*s.duration))*smooth((1-flight)/.58);
     const span=smooth((gap-4.9)/2.25)*open;
     const lead=(.049*span*arc+.058*open*Number(s.toBand>k))*manual;
     if(lead)focus=mix(focus,goal,lead);
     eye=add(eye,unit(sub(eye,focus)),span*(.57+.17*manual*arc));
     fov+=1.38*span
   }
   if(drop){
     // Pull back along the optical axis. Keep the steering hand and
     // falling brush visible without moving the player's zoom setting.
     const room=smooth((elapsed+T.LOAD)/.205)*smooth((.78-aspect)/.34);
     const centre=add(add(hero,coast),lensUp,-.065);
     focus=mix(focus,centre,.93*move);
     eye=add(eye,unit(sub(eye,focus)),room*(.48+.56*arc+.53*smooth((1-d)/.18)+(.61+.72*splay)*smooth((.5-flight)/.19)));
     fov+=room*(2.5+1.6*arc)
   }
   tether=perched
 }
 // Glance into the path, retaining both Sammy and the find in portrait.
 // Releasing this weight restores the normal heading without touching
 // the user's orbit or changing the direction of their next input.
 if(free&&s.notice?.lens&&(!s.bound||hop)&&!s.lensZoom){
   const {item,lens}=s.notice;
   const w=free*lens;
   const prize=track(item.z,item.x,item.side,.24);
   focus=mix(focus,prize,.246*w);
   // A turn can reveal a find while the tail still swings across the
   // path. Leave room for both on the narrowest screens.
   const room=motion?smooth((.75-aspect)/.28):0;
   eye=mix(eye,hero,.097*w-.33*room*trail*lens);
   fov-=3.9*w
 }
 // At the edge of a stone look across the water, leaving the muzzle
 // and its reflection together in frame. A manual orbit has priority.
 if(body.sip&&manual){
   const w=body.sip.view*manual;
   const a=sub(eye,p),azimuth=Math.atan2(dot(a,side),-dot(a,look));
   const orbit=rotate(look,side,PI-lerp(azimuth,-1.082*body.sip.dir,w));
   eye=add(add(p,orbit,lerp(Math.hypot(a[0],a[2]),max(3.41,1.96/aspect),w)),U,lerp(a[1],1.51,w));
   focus=mix(focus,add(add(p,U,.178+.229*(1-body.sip.lower)),body.z,-.047),w);
   fov=lerp(fov,54,w)
 }
 if(s.mode==='log'||s.transit?.kind==='shortcut'){
   // Looking downhill needs extra height to clear the bark. Orbit onto
   // the deck around the hero, never across the chord between both eyes.
   const tr=s.transit,t=tr?.t||0,lip=tr?1:smooth((s.z-T.LOG.heel)/(T.LOG.tip-T.LOG.heel));
   const takeoff=along(T.LOG.tip),normal=cross(takeoff,U);
   const end=along(T.LOG.landing),landing=track(T.LOG.landing);
   const jump=flat(track(T.LOG.tip,T.logX(T.LOG.tip)),landing);
   const yaw=v=>Math.atan2(dot(v,normal),dot(v,takeoff));
   const turn=tr?smooth((t-.23+.11*tr.land)/.88):0;
   const head=lerp(tr?yaw(jump):PI*reverse+lip*yaw(jump)*(1-reverse),yaw(end),turn);
   const axis=rotate(takeoff,normal,head),shoulder=cross(axis,U);
   const up=tr?0:T.logSlope(s.z),flight=4*t*(1-t);
   const widen=manual*flight;
   const range=(3.91+.51*lip+.58*widen)*factor*d;
   const height=(1.87+.72*lip+reverse*(.56+up*2.35))*d;
   eye=add(add(add(p,axis,-range),shoulder,.52+.29*lip+.46*widen),U,height-.61*flight);
   focus=add(add(p,axis,1.02),U,.62+.71*up*cos(PI*reverse)-.49*flight);
   if(tr)focus=mix(focus,add(landing,U,.5),.17*flight);
   if(s.chop&&manual){
     const u=smooth(s.chop.t/.29)*smooth((1-s.chop.t)/.24);
     // Keep both the blade and the far end of the split wood in frame.
     const center=add(add(add(p,U,.39),normal,.16),takeoff,.35);
     const close=add(add(add(p,takeoff,-1.9),normal,2.49),U,1.55);
     eye=mix(eye,mix(center,close,max(1,.52/aspect)),u);focus=mix(focus,center,u)
   }
   fov=60+2.6*lip+3*widen
 }
 // Ease the lens to a stop on the landing surface, independently of
 // the much faster compression of the paws.
 const absorb=(s.touchForce||0)*sin(PI*smooth((s.touchTime??1)/.365))**2;
 eye[1]-=.061*absorb;focus[1]-=.024*absorb;
 let grip=null;
 if(bark&&!s.photo)({eye,focus,fov,grip}=barkView(s,bark,aspect,eye,focus,fov,previous));
 // Orbit on the sphere centred at Sammy, preserving the original framing
 // when the finger is released. Limit elevation at the pole and on slopes.
 const pan=s.orbit?.pan||0,tilt=s.orbit?.tilt||0;
 let sidestep=0;
 if(s.tree&&previous?.onTree&&dt>0&&!pan&&!tilt&&!s.orbit?.hold&&!s.photo){
   const last=previous.sidestep||0;
   const free=!s.transit&&!s.transfer&&!s.hook&&!s.relay&&!s.impact;
   // Leave the aim fixed at takeoff and contact. A small correction
   // remains available at the apex of an arc through the crowns.
   const run=s.mode==='swing'?smooth((s.launch-s.elapsed)/.52)+.14*sin(PI*max(0,body.arcTime))**2:1;
   const weight=free?run*(1-s.sight)*(1-smooth(abs(s.wrap||0)))*(s.gentle?.45:1):0;
   const target=weight?weight*oakSidestep(eye,hero,last):0;
   sidestep=last+arcStep((target-last)*(1-Math.exp(-dt*10)),.94*dt);
   if(sidestep){
     // Turn the whole rig around the subject, preserving screen space
     // and range. The regular follow spring eases the final movement.
     const c=cos(sidestep),b=sin(sidestep);
     const ex=eye[0]-hero[0],ez=eye[2]-hero[2],fx=focus[0]-hero[0],fz=focus[2]-hero[2];
     eye[0]=hero[0]+c*ex-b*ez;eye[2]=hero[2]+c*ez+b*ex;
     focus[0]=hero[0]+c*fx-b*fz;focus[2]=hero[2]+c*fz+b*fx
   }
 }
 if(pan||tilt){
   const relative=sub(eye,hero),r=distance(eye,hero),a=Math.atan2(relative[2],relative[0])-pan;
   const pitch=clamp(Math.asin(relative[1]/r)+tilt,.064-.53*(1-cos(s.wrap||0)),1.364);
   const target=add(hero,[cos(a)*cos(pitch),sin(pitch),sin(a)*cos(pitch)],r);
   if(!s.tree)target[1]=max(target[1],p[1]+.58);
   eye=target;
   focus=mix(focus,add(hero,U,.122),smooth(Math.hypot(pan,tilt)*1.8))
 }
 if(!s.tree&&s.mode==='walk'&&!s.homeRun){
   const width=bark?0:T.flare(s.z)*(1-crossing);
   if(width>.01){
     eye=add(add(eye,look,-.43*width),U,.43*width);
     fov+=4.2*width
   }
 }
 if(s.charging||free&&s.bound&&!s.bound.oak&&!s.bound.opening)
   ({eye,focus}=frameLanding(s,aspect,eye,focus,fov,hero,jump));
 fov-=(s.tree?1.86:3.74)*T.discoveryZoom(s);
 let brushReturn=previous?.brushReturn&&s.mode==='walk'?smooth(s.regrip/.56):0;
 if(s.transit?.kind==='bough'&&s.transit.t>.65){
   // Reuse the exact destination framing, including the river, fork,
   // reverse travel and any manual orbit. Finish before control returns.
   const tr=s.transit,reverse=+(tr.direction<0);
   const settle=smooth((tr.elapsed-tr.prep-.65*tr.duration)/(.35*tr.duration+.36));
   const ground=camera({...s,tree:null,transit:null,mode:'walk',regrip:.56,z:tr.z,x:tr.x,side:tr.side,
     perch:0,alt:0,shift:0,h:0,vy:0,reverse,yaw:PI*reverse},aspect);
   const rise=sub(carrier,ground.body.origin);
   eye=mix(eye,add(ground.eye,rise),settle);
   focus=mix(focus,add(ground.focus,rise),settle);
   fov=lerp(fov,ground.fov,settle);
   brushReturn=settle
 }
 if(brushReturn&&!s.photo){
   // The brush rises behind the recovering hips. Reopen the ordinary
   // shoulder view as the runner regains control, not on first contact.
   const hold=brushReturn*smooth((.69-aspect)/.26)*(1-smooth(Math.hypot(pan,tilt)/.32));
   eye=add(eye,body.x,-.41*hold);
   focus=add(focus,body.x,-.25*hold)
 }
 let realign=false,followTurn=false,orbitEye=null;
 if(previous&&dt>0){
   const tracking=lerp(12.1,17.4,smooth((body.air||0)+s.sight+body.pivot));
   const climbRate=lerp(7.5,tracking,tether);
   const settle=bark&&s.tree?smooth((s.time-s.transfer.start)/s.transfer.duration):0;
   const rate=s.handoff?6.3:bark?lerp(10,climbRate,settle):s.tree?climbRate:s.transit||s.vault?13:work?9:11;
   const blend=1-Math.exp(-dt*rate);
   // Carry platform motion into both endpoints. That keeps the framing
   // stable on a long descent while still damping changes of perspective.
   const carriage=bark?(s.tree?.38*settle:.49*smooth((1-bark.t)/.26)):
     s.tree?lerp(.38,.69,tether):s.transit?.kind==='cross'||s.transit?.kind==='shortcut'?.93:.49;
   const delta=times(sub(carrier,previous.carrier||previous.body.origin),previous.onTree!==!!s.tree?0:carriage);
   if(bounce||previous.bounce)delta[1]-=carriage*(bounce-(previous.bounce||0));
   if(motion){
     // The carrier loses its running velocity on a hold and regains it
     // at lift-off. Let the lens coast through both corners, then brake
     // with the planted paws instead of copying their instantaneous stop.
     const last=previous.motion,flow=hop?1:max(0,(last?.flow||0)-dt/.25);
     motion.flow=flow;
     const velocity=times(delta,1/dt);
     motion.travel=flow&&last?.travel?mix(velocity,last.travel,Math.exp(-dt*12)*smooth(flow)):velocity;
     if(flow)for(let k=0;k<3;k++)delta[k]=motion.travel[k]*dt
   }
   const start=add(previous.eye,delta),from=add(previous.focus,delta);
   const changing=!s.tree&&!previous.onTree&&!s.handoff&&!bark&&
     (abs((previous.reverse??reverse)-reverse)>.0001||previous.followTurn);
   if(changing){
     // Carry both eye and focus around the runner before smoothing
     // their relative offsets. A chord would pass through the tail.
     const spin=motion&&previous.motion?T.delta(bearing,PI*previous.motion.reverse*previous.motion.dir):0;
     const c=cos(spin),sn=sin(spin);
     const sweep=v=>spin?[v[0]*c-v[2]*sn,v[1],v[2]*c+v[0]*sn]:v;
     const a=sweep(sub(previous.orbitEye?add(previous.orbitEye,delta):start,hero)),b=sub(eye,hero);
     const yaw=Math.atan2(a[2],a[0]),diff=T.delta(Math.atan2(b[2],b[0]),yaw);
     const turn=yaw+arcStep(diff*blend,7.2*dt);
     const r=lerp(Math.hypot(a[0],a[2]),Math.hypot(b[0],b[2]),blend);
     eye=add(hero,[r*cos(turn),lerp(a[1],b[1],blend),r*sin(turn)]);
     const hold=s.mode==='water'?.77*smooth(abs(diff)/1.06):.38*smooth(abs(diff)/1.4);
     const centre=s.mode==='water'?add(hero,body.z,-.29*manual):hero;
     focus=mix(mix(spin?add(hero,sweep(sub(from,hero))):from,focus,blend),centre,hold);
     // Limit the actual lens, not the underlying arc. Otherwise smoothing
     // can carry the lens through the bark halfway around a narrow hollow.
     const z=s.z+dot(sub(eye,p),f);
     const lining=smooth((z-den.z+1.24)/1.16)*smooth((den.end+1.24-z)/1.16)*(1-overlook);
     if(lining&&s.mode!=='roof'){
       orbitEye=eye;
       const local=sub(eye,track(z));
       eye=mix(eye,track(z,clamp(dot(local,across(z)),-1.23,1.23),0,clamp(local[1],.82,1.13)),lining);
       const close=lining*smooth((3.1-distance(eye,hero))/1.68);
       focus=mix(focus,hero,close);
       fov+=close*(94-fov)
     }
     followTurn=abs(diff)>.11
   }else if(bark||s.handoff||s.transfer||previous.support>0||(s.tree&&previous.onTree&&(tether<1||body.pivot>0||reaction||previous.reaction))||abs(pan)>.02||abs(previous.pan||0)>.02||previous.realign){
     // Orbit the focus when the two eye directions oppose one another.
     // A straight interpolation would pass through Sammy on dismount.
     // Aim at the shoulders until the orbit has caught up with a player
     // who reached the floor on the far side of the tree.
     const stability=s.transfer?1:smooth((previous.support||0)/.34);
     if(!s.tree&&!bark){
       focus=mix(focus,add(hero,U,.242),stability);
       eye=add(eye,look,-.78*stability)
     }
     const a=sub(start,from),b=sub(eye,focus);
     const yaw=Math.atan2(a[2],a[0]);
     const diff=T.delta(Math.atan2(b[2],b[0]),yaw);
     const limit=bark||s.tree&&previous.support>0?(s.gentle?3.7:4.15):6.5;
     const turn=yaw+arcStep(diff*blend,limit*dt);
     realign=abs(diff)>.19&&(abs(pan)>.001||previous.reaction||!!previous.realign||abs(previous.pan||0)>.001);
     const r=lerp(Math.hypot(a[0],a[2]),Math.hypot(b[0],b[2]),blend);
     focus=mix(from,focus,blend);
     eye=add(focus,[r*cos(turn),lerp(a[1],b[1],blend),r*sin(turn)])
   }else{
     eye=mix(start,eye,blend);
     focus=mix(from,focus,blend)
   }
   fov=lerp(previous.fov,fov,blend)
 }
 // The next leap can start before the turn on the log has finished.
 // Ease off horizontal lead at the edge of a narrow display. Adjust
 // only the aim, leaving eye height, zoom and manual inspection intact.
 if(crossing&&!bark&&!pan&&!tilt&&!s.photo){
   const axis=unit(sub(focus,eye)),right=unit(cross(axis,U)),subject=sub(hero,eye);
   const half=aspect*Math.tan(fov*PI/360);
   const dx=dot(subject,right)/max(.2,dot(subject,axis)),excess=abs(dx)/half-.32;
   if(excess>0){
     const correction=half*excess*excess/(excess+.14);
     focus=add(focus,right,Math.sign(dx)*distance(eye,focus)*correction*crossing)
   }
 }
 // The extra pullback for a long jump can put the lens inside an
 // uphill bank. Use the actual eye after orbit and damping. Sample
 // the grade under the sightline as well as right below the camera.
 if(!s.tree&&s.mode==='walk'&&!s.bridge&&!s.transit&&!s.handoff){
   const offset=sub(eye,p),run=dot(offset,f);
   if(abs(run)>1.5){
     const verge=smooth((abs(dot(offset,right)+s.x)-1.77)/1.07);
     const floor=T.elevation(s.z+run);
     const lip=T.elevation(s.z+.68*run);
     eye[1]=max(eye[1],floor+.61+.48*verge,(lip+.39+.21*verge-.32*hero[1])/.68)
   }
 }
 // Avoid cutting through the player when the two tracking directions
 // oppose each other at the foot of the tree.
 if(s.tree||s.transfer||previous?.support>0){
   const arm=sub(eye,focus),length=distance(eye,focus);
   if(length<2.55)eye=add(focus,unit(arm),2.55)
 }
 const shadow=[...p,1];
 if(!s.tree&&s.h>0)shadow[1]-=s.h;
 shadow[3]=1/(1+abs(s.h)*1.95);
 if(s.vault?.exit||s.vault?.roof||s.vault?.base!=null){
   const inSpan=s.z>=s.den.z&&s.z<=s.den.end;
   const limb=s.den===T.dens[0]&&abs(s.x-T.rampX(s.z))<.32;
   shadow[1]=T.elevation(s.z)+(inSpan?T.roofHeight(s.x):limb?T.rampHeight(s.z,s.x):0);
   shadow[3]=1/(1+abs(shadow[1]-p[1])*1.9)
 }
 const {rain,fog,dusk,wind}=s.sky;
 // Let the shoulders bank first. Short steering corrections and a sudden
 // stop should not flick the horizon in the opposite direction.
 const tiltTarget=lowView*.021*s.bank*smooth(s.speed/2.5);
 const roll=lowView&&previous&&dt>0?lerp(previous.roll||0,tiltTarget,1-Math.exp(-dt*9)):tiltTarget;
 return {vp:matrix(eye,focus,fov,aspect,roll),roll,pan,motion,realign,reverse,followTurn,orbitEye,reaction,bounce,brushReturn,grip,firstGrip,climbAdvance,sidestep,sky:[rain,fog,dusk,wind],support:s.transfer ? .51 : max(0,(previous?.support||0)-dt),onTree:!!s.tree,twig:body.twig,body,carrier,eye,hero,shadow,gate,grotto:den.id===1,focus,fov,time:s.time}
}
export function project(frame,p,w,h){
 const a=frame.vp,[x,y,z]=p;
 const q=i=>a[i]*x+a[i+4]*y+a[i+8]*z+a[i+12],depth=q(3);
 if(depth<=.06)return null;
 return {x:(1+q(0)/depth)*w*.5,y:(1-q(1)/depth)*h*.5,depth}
}
// Reject a static section only if its entire padded box lies beyond
// one view plane. The narrow portrait field otherwise draws both verges
// behind the camera and every crown even when facing the forest floor.
export function outside(vp,p,r){
 for(let j=0;j<3;j++)for(let sign=-1;sign<=1;sign+=2){
   const a=vp[3]+sign*vp[j],b=vp[7]+sign*vp[j+4],c=vp[11]+sign*vp[j+8];
   const offset=vp[15]+sign*vp[j+12];
   if(a*p[0]+b*p[1]+c*p[2]+offset+abs(a)*r[0]+abs(b)*r[1]+abs(c)*r[2]<0)return true
 }
 return false
}
export function visible(frame,chunk){
 if(chunk.radius>80)return true;
 if(chunk.middle&&outside(frame.vp,chunk.middle,chunk.extent))return false;
 if(chunk.crown&&frame.onTree&&frame.hero[1]>chunk.origin[1]-2.9){
   const f=flat(frame.eye,frame.hero),toStem=sub(chunk.origin,frame.hero);
   if(dot(f,toStem)<-.08&&Math.hypot(toStem[0],toStem[2])<5.4)return false
 }
 const dir=unit(sub(frame.focus,frame.eye)),d=sub(chunk.origin,frame.eye);
 // Keep decorations attached when the lens backs through a hollow.
 if(chunk.isHollow&&frame.onTree&&frame.hero[1]<chunk.origin[1]+3.54&&
    distance(frame.hero,chunk.origin)<6.4&&dot(dir,sub(chunk.origin,frame.hero))<-.42)return false;
 return dot(d,dir)>-chunk.radius-5&&distance(frame.eye,chunk.origin)<chunk.radius+21
}
