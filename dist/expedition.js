import {matrix} from './camera-math.js';
import {discoveryZoom} from './trail.js';
import {U,add,sub,cross,distance,unit,mix,times} from './mesh.js';
import {groundAt} from './districts.js';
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
