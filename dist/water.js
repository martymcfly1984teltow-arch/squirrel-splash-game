import * as T from './trail.js';
import {U,add,sub,cross,dot,unit} from './mesh.js';

// Travel time along the centre of the creek. Conserving phase across
// rows lets a streak accelerate over a drop and slow again in the pool.
export const BROOK_STEPS=Math.ceil((T.SINK-T.SOURCE)*8);
let rows;
export function brookRows(){
 if(rows)return rows;
 rows=[];
 const step=(T.SINK-T.SOURCE)/BROOK_STEPS;
 let travel=0,foam=0;
 for(let i=0;i<=BROOK_STEPS;i++){
   const z=i===BROOK_STEPS?T.SINK:T.SOURCE+i*step;
   const {x,width,y}=T.brookAt(z),last=rows[i-1];
   const before=last?last.center[1]:y;
   const fall=Math.max(0,before-y);
   const slope=(before-T.brookAt(Math.min(z+step,T.SINK)).y)/(2*step);
   const rapid=T.smooth(slope/1.26);
   // Gravitational head over the preceding 18 cm of streambed, so the
   // velocity is independent of the sampling resolution.
   const head=Math.max(0,T.brookAt(Math.max(T.SOURCE,z-.18)).y-y);
   const speed=.45+.21/Math.max(.5,width)+Math.sqrt(19.62*head);
   if(last)travel+=2*Math.hypot(step,x-last.x,fall)/(speed+last.speed);
   foam=Math.max(foam*Math.exp(-step/.31),T.smooth(head/.21));
   const a=T.routePoint(z,0,x),f=[a.tx,0,a.ty],side=cross(f,U);
   const center=[a.x,y,a.y],normal=unit(add(U,f,slope));
   rows.push({x,z,center,normal,side,width,travel,speed,foam:foam*(1-.64*rapid),
     left:add(center,side,-width),right:add(center,side,width)})
 }
 return rows
}

// Invert the travel-time table for the moving flecks in the Canvas view.
export function brookStation(seconds){
 const table=brookRows();
 let lo=0,hi=BROOK_STEPS;
 const t=seconds%table[hi].travel;
 while(hi-lo>1){
   const i=(lo+hi)>>1;
   if(table[i].travel<=t)lo=i;else hi=i
 }
 const a=table[lo],b=table[hi];
 return a.z+(b.z-a.z)*(t-a.travel)/(b.travel-a.travel)
}

// One ballistic path per bead. The velocity is biased in the direction
// of the incoming leap. A landing on dry ground only disturbs the wet rim.
export function droplet(e,j,age){
 const t=age-.034*(1+Math.sin(j*5));
 if(t<0||t>.71||e.bank)return null;
 const a=j*2.4,dx=Math.cos(a),dz=Math.sin(a);
 const speed=(1.34+1.43*Math.sin(j*8.15)**2)*Math.sqrt(e.strength);
 const y=t*(speed-4.905*t);
 if(y<=0)return null;
 const reach=e.radius+t*(.414+.68*Math.cos(j*2.57)**2)*e.strength;
 const size=(.011+.008*Math.cos(j*7)**2)*Math.min(1,y*26);
 return {x:dx*reach+e.dx*t*e.drift,y,z:dz*reach+e.dz*t*e.drift,size}
}

// Four contacts and four taps at most. A zero amplitude terminates the
// list, so an idle frame never evaluates a wave. Coordinates stay in the
// world when the lens orbits or turns back along the log.
export const MAX_WAVES=8;
export function packWaves(s,buffer){
 let i=0;
 if(s&&!s.region&&!s.homeRun&&s.mode!=='nest'){
   for(const events of [s.splashes,s.rings])for(const e of events||[]){
     const age=s.time-e.at;
     if(age<0||age>=T.WAVE_LIFE||i>=buffer.length)continue;
     const p=e.point||T.routePoint(e.z,0,e.x);
     buffer[i++]=p.x;buffer[i++]=p.y;buffer[i++]=age;
     buffer[i++]=e.strength*(s.gentle?.35:1);
     buffer[i++]=e.dx*e.drift;buffer[i++]=e.dz*e.drift;
     buffer[i++]=e.radius;buffer[i++]=e.brook?1:0
   }
 }
 if(i<buffer.length)buffer[i+3]=0;
 return i/8
}

// Leave the log, moss stones and bank out of the pond touch area.
export function openWater(z,lane){
 if(z<T.WATER+.16||z>T.BANK-.56||lane<1.66||lane>8.68)return false;
 if(z<T.WATER+T.LOG_END+.61&&Math.abs(lane-T.spanX(z))<.43)return false;
 const q=T.routePoint(z,0,lane);
 for(let i=3;i<T.stops.length;i++){
   const at=T.WATER+T.stops[i],b=T.routePoint(at,0,T.spanX(at));
   if(Math.hypot(q.x-b.x,q.y-b.y)<.8)return false
 }
 return true
}

// Ray against an unperturbed ribbon, only on pointer-down. The two
// triangles omit the apron buried in the bank. Choose the closest hit
// when several steps of the cascade overlap in the view.
function intersect(p,d,a,b,c){
 const u=sub(b,a),v=sub(c,a),h=cross(d,v),det=dot(u,h);
 if(Math.abs(det)<1e-8)return Infinity;
 const s=sub(p,a),x=dot(s,h)/det;
 if(x< -1e-7||x>1.0000001)return Infinity;
 const q=cross(s,u),y=dot(d,q)/det;
 if(y< -1e-7||x+y>1.0000001)return Infinity;
 const t=dot(v,q)/det;
 return t>.05?t:Infinity
}
export function waterHit(s,frame,x,y,aspect){
 if(!s||!frame||s.homeRun||s.region||s.photo||!['walk','water','link'].includes(s.mode))return;
 if(x<0||x>1||y<0||y>1)return;
 const brook=s.side&&s.z>T.SOURCE-5&&s.z<T.SINK+5;
 if(!brook&&(s.z<T.WATER-5||s.z>T.BANK+5))return;
 const p=frame.eye,f=unit(sub(frame.focus,p)),right=unit(cross(f,U)),up=cross(right,f);
 const scale=Math.tan(frame.fov*Math.PI/360);
 const d=add(add(f,right,(2*x-1)*scale*aspect),up,(1-2*y)*scale);
 let z,t,drift=.097;
 if(brook){
   const rows=brookRows();
   t=Infinity;
   for(let i=1;i<rows.length;i++){
     const a=rows[i-1],b=rows[i];
     const hit=Math.min(intersect(p,d,a.left,a.right,b.left),intersect(p,d,a.right,b.right,b.left));
     if(hit<t){t=hit;z=b.z;drift=Math.min(.91,b.speed*.45)}
   }
   if(!Number.isFinite(t)||T.LINKS.some(k=>Math.abs(k-z)<.59))return
 }else{
   if(d[1]>=-.001)return;
   t=(-.17-p[1])/d[1];
   if(t<0||t>14)return;
   const q=add(p,d,t);
   // Invert the curved route in its Frenet frame.
   z=T.clamp(s.z,T.WATER,T.BANK);
   for(let i=0;i<8;i++){
     const a=T.routePoint(z);
     z+=(q[0]-a.x)*a.tx+(q[2]-a.y)*a.ty
   }
   const a=T.routePoint(z),lane=(q[2]-a.y)*a.tx-(q[0]-a.x)*a.ty;
   if(!openWater(z,lane))return
 }
 if(t>14||Math.abs(s.z-z)>10)return;
 const a=T.routePoint(z),pos=add(p,d,t);
 return {kind:'ripple',point:{x:pos[0],y:pos[2]},z,dx:a.tx,dz:a.ty,
   strength:.79,radius:0,drift,brook:!!brook}
}
export function stirWater(s,item){
 if(item?.kind!=='ripple'||!item.point||!s?.rings)return false;
 if(s.rings.length>=4)s.rings.shift();
 s.rings.push({...item,at:s.time});
 return true
}
