import {matrix} from './camera-math.js';
import {discoveryZoom} from './trail.js';
import {U,add,sub,cross,distance,unit,mix,times} from './mesh.js';
import {groundAt} from './districts.js';
import {bodyOffset,centre,ridge} from './valley.js';
const {sin,cos,min,max,PI}=Math;
const clip=(v,l=0,h=1)=>max(l,min(h,v));
const ease=t=>(t=clip(t),t*t*(3-2*t));
const blend=(a,b,f)=>a+(b-a)*f;
function setup(s,aspect,body,eye,focus,fov,shadow){
 const {rain,fog,dusk,wind}=s.sky;
 return {vp:matrix(eye,focus,fov,aspect),eye,focus,fov,body,shadow,twig:body.twig,time:s.time,
   hero:add(body.origin,body.y,.334),sky:[s.region?.id===3?0:rain,fog*.32,dusk,wind],gate:[80,-80,80,0]}
}
export function ridgeCamera(s,aspect){
 if(s.region.id===1)return fallsCamera(s,aspect);
 const r=s.region,o=s.orbit;
 const root=groundAt(r,s.z,s.x,s.secret,.027);
 const lead=groundAt(r,s.z+.17,s.x,s.secret);
 const behind=groundAt(r,s.z-.17,s.x,s.secret);
 const grade=Math.atan2(lead[1]-behind[1],.34);
 const az=Math.atan2(lead[0]-behind[0],.34);
 const yaw=s.yaw+az,b=s.bound,t=b?.t??-1,air=ease(t*5)*ease((1-t)*5);
 const origin=add(root,U,s.h),z=[sin(yaw),0,-cos(yaw)];
 const body={origin,x:cross(z,U),y:U,z,tree:0,air,angle:grade*cos(s.yaw)*(1-air)+clip(s.vy*.08,-.43,.44)*air,
   load:0,scale:1,arcTime:t,pivot:0,twig:[0,-50,0,0]};
 const a=PI*ease(s.reverse)+az*.57+o.pan;
 const direction=[sin(a),0,-cos(a)];
 const depth=(4.24+.38*s.drive)*(1-(s.camera||0))*clip(.48/aspect,.88,1.27);
 const eye=add(add(origin,direction,-depth),U,2.14+.26*s.drive+1.97*o.tilt-.46*s.h);
 const focus=add(add(origin,direction,1.03),U,.58-.33*s.h+grade*.7*cos(s.yaw));
 const frame=setup(s,aspect,body,eye,focus,56,[...root,1/(1+1.9*s.h)]);
 frame.region=r;
 return frame
}
function fallsCamera(s,aspect){
 const o=s.orbit,v=s.valley,climb=!!v?.climbing,swing=v?.swing!=null;
 const t=s.bound?.t??-1,air=ease(t*5)*ease((1-t)*5);
 const point=k=>groundAt(s.region,k,s.x,s.secret);
 const forward=sub(point(s.z+.17),point(s.z-.17));
 const grade=Math.atan2(forward[1],Math.hypot(forward[0],forward[2]));
 const az=Math.atan2(forward[0],-forward[2]);
 const yaw=swing?(v.dir>0?0:PI):s.yaw+az;
 const z=climb?unit(forward):[sin(yaw),0,-cos(yaw)],x=unit(cross(z,U));
 const y=climb?cross(x,z):U;
 const base=point(s.z),root=add(base,U,bodyOffset(s));
 const origin=add(add(root,U,s.h),y,swing?-.075:.027);
 const angle=climb||swing||v?.swim?0:grade*cos(s.yaw)*(1-air)+clip(s.vy*.08,-.43,.44)*air;
 const body={origin,x,y,z,tree:+climb,air,angle,load:0,scale:1,arcTime:t,pivot:0,twig:[0,-50,0,0]};
 // Frame the tiers on approach, settle closer for the cave and look
 // down at the water on the two crossings. Keep all vertical reactions
 // on the character rather than following the swimmer's stroke.
 const summit=ease((s.z-162)*.17),cliff=ease((s.z-128)/5)*ease((146-s.z)/5);
 const pool=ease((s.z-11)/4)*ease((36-s.z)/4)+ease((s.z-105)/3)*ease((121-s.z)/3);
 const back=ease(s.reverse)*(1-cliff);
 const show=ease((s.z-77)/8)*ease((98-s.z)/7)*(1-back);
 const arc=ease((s.z-62)/5)*ease((80-s.z)/5);
 const bearing=Math.atan2(centre(100)-base[0],max(.5,100-s.z));
 const a=PI*back+blend(az*.5,bearing,.84*show)+o.pan-.187*arc;
 const direction=[sin(a),0,-cos(a)];
 const radius=(3.96+.42*s.drive+.54*show+.49*arc-.54*pool+.93*cliff)*(1-(s.camera||0))*clip(.48/aspect,.9,1.22);
 const floor=add(base,U,(s.h>0?.49:.61)*s.h);
 const depth=2.06-.77*show+.41*pool-.43*arc-.09*summit+1.94*o.tilt;
 const lift=.56+show*.74-.12*cliff-.27*pool+.12*s.h+.36*summit-.94*(v?.dive||0);
 const eye=add(add(floor,direction,-radius),U,depth);
 if(s.z>123&&s.z<148)eye[1]=max(eye[1],ridge(-eye[2],s.secret)+1.04);
 const focus=add(add(floor,direction,1.02),U,lift);
 const fov=57+7.13*show+3.1*pool+3.7*arc+6.6*cliff;
 const weight=v?.swim||swing?0:1/(1+1.9*max(0,s.h));
 const frame=setup(s,aspect,body,eye,focus,fov,[...root,weight]);
 frame.region=s.region;
 frame.valley=[v?.bridge??1,ridge(52),centre(100),v?.swim?1:v?.raft?.67:0];
 if(s.z>=102&&s.z<125)frame.sky[0]=0;
 return frame
}
// Chest and planted paws turn onto a broad lateral branch at the top.
export const lookout=(tree,h)=>{
 const stops=[[0,1.63],[1,1.45],[4.4,1.2],[5.86,1.03],[8.31,.26],[10.48,.33],[12,.24]];
 const i=max(1,stops.findIndex(v=>v[0]>=h)),[a,x]=stops[i-1],[b,y]=stops[i];
 return tree.at(blend(x,y,(h-a)/(b-a)),h,h>5.86?-min(.63,.14*(h-5.86)):0)
};
export function oakCamera(s,aspect,tree){
 const right=tree.right,front=tree.front,top=ease((s.alt-11.27)/.73);
 const rod=lookout(tree,s.alt);
 const root=add(rod,right,.02+1.63*top);
 const axis=unit(mix(U,times(right,-1),top));
 const lateral=unit(cross(U,right)),up=unit(cross(lateral,axis));
 // Pivot in the climbing plane. The front paws lead on the way down.
 const turn=(s.grip||0)*(1-top);
 const z=add(times(axis,cos(turn)),lateral,sin(turn)),x=unit(cross(z,up));
 const body={origin:root,x,y:up,z,tree:1-top,air:0,load:0,scale:1.04,angle:0,pivot:0,arcTime:-1,twig:[...rod,0]};
 // Rise past the fork before turning back across the valley. Keep the
 // horizon in the upper third, with Sammy and the mossy ledge below it.
 // Start rounding the trunk a little earlier to limit angular velocity.
 // Counter the pull of each paw pair without moving the paws off the bark.
 const rise=(s.climbFloat||0)*(1-top),height=s.alt+rise;
 const summit=ease((height-10.38)/1.62);
 const reveal=s.gentle?0:top*ease(s.summitView||0);
 const a=-.64+2.64*ease((height-8.67)/3.33)+s.orbit.pan+.226*reveal;
 const d=add(times(right,cos(a)),front,-sin(a));
 const radius=(3.9+.69*summit+.54*reveal)*(1-(s.camera||0))*clip(.46/aspect,.91,1.2);
 const offset=add(times(right,.26*(1-summit)),cross(U,d),-.28*summit);
 const lift=.31+.845*summit+.119*reveal+rise;
 const focus=add(add(root,offset),U,lift);
 const pitch=blend(-.21,1.04,summit)+s.orbit.tilt*(1.78+1.38*summit)+.45*reveal;
 const eye=add(add(root,d,radius),U,lift+pitch);
 const fov=57+4*summit+3.8*reveal-4.1*top*discoveryZoom(s);
 const frame=setup(s,aspect,body,eye,focus,fov,[...root,top]);
 frame.ascent=true;frame.summit=summit;return frame
}
export function lensView(frame,s,aspect){
 const photo=s.photo,zoom=(s.lensZoom||0)*(photo?1:1-(frame.craft||0));
 if((!photo&&!zoom)||s.mode==='nest')return frame;
 let {eye,focus,fov,hero}=frame;
 if(photo){
   const delta=sub(eye,hero),r=max(.65,distance(eye,hero));
   const a=Math.atan2(delta[2],delta[0])-photo.yaw;
   const pitch=clip(Math.asin(clip(delta[1]/r,-1,1))+photo.pitch,.028,1.4);
   const v=[cos(a)*cos(pitch),sin(pitch),sin(a)*cos(pitch)];
   focus=add(hero,U,.055);eye=add(focus,v,r)
 }
 fov=clip(fov*Math.exp(-zoom),16,82);
 return {...frame,eye,focus,fov,vp:matrix(eye,focus,fov,aspect)}
}
