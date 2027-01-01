import * as T from './trail.js';
import {U,add,sub,cross,dot,unit} from './mesh.js';

// Each resting place is a real pad, outside the take-off and drinking
// lanes. Its centre is shared by the plant, flying insect and 2D view.
export const lilyPads=[[4.02,4.24],[8.46,6.21],[11.52,4.14],[13.62,8.06]]
 .map(([d,x],i)=>({x,z:T.WATER+d,phase:i+17}));
export const frogPad={x:7.13,z:T.WATER+10.16};
export function padPose(s,pad,phase,shy=0){
 const o=T.routePoint(pad.z,0,pad.x);
 const t=s.gentle?0:s.time;
 const wave=3.4*t-4*o.x+2.7*o.y;
 const age=(t+phase*2.37)%7.6;
 const rest=T.smooth((age-2.8)/.93)*T.smooth((6.29-age)/.77)*(1-shy);
 return {rest,dx:s.gentle?0:.021*Math.sin(wave*.37),dz:s.gentle?0:.016*Math.cos(wave*.37),
   height:-.145+(s.gentle?0:(.005+.008*s.sky.rain)*Math.sin(wave))}
}
// Three alternating sprays follow the last lap. Keep individual droplets
// on short ballistic arcs, entirely separate from the pond impulses.
export function muzzleDrop(s,i){
 if(!s.drink||s.gentle||s.mode!=='water')return null;
 const t=s.drink.time-2.945-.097*(i%3)-.009*Math.floor(i/3);
 if(t<0||t>=.294)return null;
 const sign=i%3===1?-1:1;
 const size=(.011+.005*Math.cos(4*i)**2)*(1-T.smooth((t-.186)/.108));
 return {x:sign*(.019+t*(.87+.62*Math.sin(5.2*i)**2)),y:t*(.63+.73*Math.sin(7*i)-4.905*t),
   z:t*(.22+.41*Math.cos(3.77*i)),size}
}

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

// Find the same two rows for foam, leaves and the water surface.
function brookIndex(seconds){
 const table=brookRows();
 let lo=0,hi=BROOK_STEPS;
 const t=seconds%table[hi].travel;
 while(hi-lo>1){
   const i=(lo+hi)>>1;
   if(table[i].travel<=t)lo=i;else hi=i
 }
 const a=table[lo],b=table[hi];
 return lo+(t-a.travel)/(b.travel-a.travel)
}
export function brookStation(seconds){
 return T.SOURCE+(T.SINK-T.SOURCE)*brookIndex(seconds)/BROOK_STEPS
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
 return {kind:'ripple',point:{x:pos[0],y:pos[2]},x:(pos[2]-a.y)*a.tx-(pos[0]-a.x)*a.ty,z,dx:a.tx,dz:a.ty,
   strength:.79,radius:0,drift,brook:!!brook}
}
export function stirWater(s,item){
 if(item?.kind!=='ripple'||!item.point||!s?.rings)return false;
 if(s.rings.length>=4)s.rings.shift();
 s.rings.push({...item,at:s.time});
 return true
}

// Each pair feeds on one side of the crossing. Evaluate the escape from
// the position at the instant of impact, so turning around never reverses
// a fish mid-dart. Both renderers consume metres in pond coordinates.
const pools=[
 [3.8,1,1.26,1.74],[6.48,-1,1.15,1.11],[8.46,1,1.16,1.75],
 [10.33,-1,1.48,1.17],[12.33,-1,2.06,1.37],[13.32,1,1.22,1.12]
];
export const FISH=pools.length;
const {sin,cos,hypot}=Math;
export function sampleShoal(s,out){
 const t=s.gentle?0:s.time;
 const hero=s.mode==='water'&&!s.gentle,playerX=hero?T.offset(s):0;
 for(let i=0;i<FISH;i++){
   const [center,side,radius,span]=pools[i],rate=.395+.049*i,phase=t*rate+2.37*i;
   let z=T.WATER+center+span*sin(phase);
   let x=T.spanX(z)+side*(radius+.44*cos(phase));
   let vx=-side*.44*rate*sin(phase),vz=span*rate*cos(phase);
   if(hero){
     const gap=hypot(x-playerX,z-s.z);
     x+=side*.41*T.smooth((2.52-gap)/1.52)*(1-T.smooth(s.h/.95))
   }
   if(!s.gentle)for(const events of [s.splashes,s.rings])for(const e of events){
     const age=t-e.at;
     if(e.brook||age<=0||age>=T.WAVE_LIFE||Math.abs(e.z-z)>3.6||!Number.isFinite(e.x))continue;
     const a=phase-age*rate,at=T.WATER+center+span*sin(a);
     const dz=at-e.z,dx=T.spanX(at)+side*(radius+.44*cos(a))-e.x;
     const reach=e.sip?1.64:2.86,dist=hypot(dx,dz);
     if(dist>=reach)continue;
     const start=.23+.053*dist,attack=T.clamp(age/start,0,1);
     const release=T.clamp((T.WAVE_LIFE-age)/(T.WAVE_LIFE-start),0,1);
     const power=(e.sip?.47:1.04)*T.smooth(1-dist/reach)*Math.min(1.16,.41+e.strength);
     const push=power*T.smooth(attack)*T.smooth(release);
     const rush=power*6*(attack*(1-attack)/start-release*(1-release)/(T.WAVE_LIFE-start));
     const angle=Math.atan2(dz+.109*sin(i*7),dx+.12*side);
     x+=cos(angle)*push;z+=sin(angle)*push;
     vx+=cos(angle)*rush;vz+=sin(angle)*rush
   }
   z=T.clamp(z,T.WATER+1.12,T.BANK-.81);
   const edge=T.spanX(z),gap=.6+.484*T.smooth((z-T.WATER-8.57)/.79);
   x=side<0?T.clamp(x,1.91,edge-gap):T.clamp(x,edge+gap,8.48);
   const k=i*4;
   out[k]=x;out[k+1]=z;out[k+2]=vx+T.spanSlope(z)*vz;out[k+3]=vz
 }
 return out
}

// Recirculate in the sheltered side channels of the pond. In the
// creek use the bed's actual travel time, not a constant scroll rate.
const colours=[0xc98129,0xae4922,0x928931,0xd3a239,0x8e5325];
export function floatingLeaves(s,creek,visit){
 const t=s.gentle?0:s.time;
 const rows=creek?brookRows():null,count=creek?18:16;
 const duration=creek?rows[BROOK_STEPS].travel:89;
 for(let i=0;i<count;i++){
   const seed=i*7.317,phase=(t+duration*(i+.33*sin(seed))/count)%duration;
   let x,z,y,normal=U,fade,spin=.18;
   if(creek){
     const k=brookIndex(phase),j=Math.min(BROOK_STEPS-1,Math.floor(k)),u=k-j;
     const a=rows[j],b=rows[j+1];
     z=a.z+u*(b.z-a.z);
     const width=a.width+u*(b.width-a.width);
     x=a.x+u*(b.x-a.x)+width*(.49*sin(seed)+.16*cos(phase*.89+seed));
     y=a.center[1]+u*(b.center[1]-a.center[1]);
     normal=unit(add(a.normal,sub(b.normal,a.normal),u));
     spin+=.26*a.speed;
     fade=T.smooth(Math.min(z-T.SOURCE,T.SINK-z)/.76)
   }else{
     const left=i%2===0,start=left?5.67:1.75;
     z=T.WATER+start+(15.26-start)*phase/duration;
     const edge=T.spanX(z),w=.5+.36*sin(seed+.19*t)+.115*cos(t*.62+seed);
     x=left?2.08+(edge-3.23)*w:edge+1.16+(7.28-edge)*w;
     y=-.17;
     fade=T.smooth(Math.min(phase,duration-phase)/4.6)
   }
   if(Math.abs(z-s.z)>14||fade<.04)continue;
   const size=fade*(.099+.032*cos(seed));
   const bob=.004*sin(t*3+seed);
   let wake=0;
   if(!s.gentle)for(const e of s.rings){
     if(!!e.brook!==creek||Math.abs(e.z-z)>3||!Number.isFinite(e.x))continue;
     const gap=hypot(z-e.z,x-e.x)-1.54*(t-e.at);
     wake+=e.strength*Math.exp(-13*Math.abs(gap))*cos(23*gap)
   }
   visit({x,y:y+.017+bob+.026*wake,z,normal,size,angle:seed+.18*t+spin*sin(seed+t*1.14)+.46*wake,
     colour:colours[i%colours.length]})
 }
}
