// Original Florida Keys time trial. Pure deterministic course and simulation;
// renderer, storage and input are independent from the free-play controller.
export const HALF_WIDTH=10.4, LAPS=3, PACE=.25, MAX_SPEED=30*PACE, BOOST_SPEED=41*PACE;
export const HOP_HEIGHT=.56, HOP_DURATION=.36, DRIFT_WINDOW=1.15, DRIFT_DURATION=2.2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const wrap=(s,l)=>((s%l)+l)%l;
const exp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
export const COURSE_POINTS=Object.freeze([[0,94],[0,41],[-19,-10],[-54,-53],[-54,-108],[-5,-140],[65,-135],[108,-90],[97,-44],[124,1],[126,56],[84,101],[48,122],[14,116]].map(Object.freeze));
function catmull(a,b,c,d,t){
 const t2=t*t,t3=t2*t;
 return .5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t2+(-a+3*b-3*c+d)*t3);
}
export function createTrack(points=COURSE_POINTS,subdivisions=32){
 const n=points.length,raw=[];
 for(let i=0;i<n;i++)for(let j=0;j<subdivisions;j++){
  const p=[points[(i+n-1)%n],points[i],points[(i+1)%n],points[(i+2)%n]],t=j/subdivisions;
  raw.push({x:catmull(...p.map(v=>v[0]),t),z:catmull(...p.map(v=>v[1]),t),s:0});
 }
 raw.push({...raw[0]});
 for(let i=1;i<raw.length;i++)raw[i].s=raw[i-1].s+Math.hypot(raw[i].x-raw[i-1].x,raw[i].z-raw[i-1].z);
 const length=raw.at(-1).s;
 function point(distance){
  const s=wrap(distance,length);let lo=0,hi=raw.length-1;
  while(hi-lo>1){const mid=(lo+hi)>>1;if(raw[mid].s<=s)lo=mid;else hi=mid}
  const a=raw[lo],b=raw[hi],t=(s-a.s)/(b.s-a.s);
  return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t};
 }
 function direction(s){const a=point(s-1.6),b=point(s+1.6),m=Math.hypot(b.x-a.x,b.z-a.z);return {tx:(b.x-a.x)/m,tz:(b.z-a.z)/m}}
 function pose(s,offset=0){
  const p=point(s),t=direction(s),a=direction(s-3),b=direction(s+3);
  const curvature=Math.atan2(a.tx*b.tz-a.tz*b.tx,a.tx*b.tx+a.tz*b.tz)/6;
  return {x:p.x-t.tz*offset,z:p.z+t.tx*offset,...t,rx:-t.tz,rz:t.tx,curvature};
 }
 const samples=Object.freeze(raw.map(Object.freeze));
 const minX=Math.min(...raw.map(p=>p.x)),maxX=Math.max(...raw.map(p=>p.x)),minZ=Math.min(...raw.map(p=>p.z)),maxZ=Math.max(...raw.map(p=>p.z));
 function clearance(x,z){return Math.min(...raw.map(p=>Math.hypot(x-p.x,z-p.z)))}
 return {length,samples,pose,point,clearance,bounds:{minX,maxX,minZ,maxZ}};
}
export const TRACK=createTrack();
const spots=[
 [.065,-5.7,'tnt'],[.115,4.6,'shark'],[.165,0,'ramp'],
 [.225,4.6,'tnt'],[.28,-4.8,'alligator'],[.345,3.8,'ramp'],
 [.405,0,'shark'],[.47,-5.0,'tnt'],[.535,-3.8,'ramp'],
 [.595,4.8,'alligator'],[.655,-4.4,'shark'],[.72,4.8,'ramp'],
 [.78,0,'tnt'],[.845,-4.5,'alligator'],[.905,4.4,'tnt']
];
export const OBJECTS=Object.freeze(spots.map(([f,lane,type],id)=>Object.freeze({id,s:f*TRACK.length,lane,type,radius:type==='ramp'?2.35:type==='tnt'?2.25:2.55})));
export const BEST_KEY='squirrel-splash-race-florida-keys-v2-pace25';
export function formatTime(s){if(!Number.isFinite(s))return '–';const cs=Math.max(0,Math.floor(s*100+1e-6));return `${String(Math.floor(cs/6000)).padStart(2,'0')}:${String(Math.floor(cs/100)%60).padStart(2,'0')}.${String(cs%100).padStart(2,'0')}`}
export function readBest(storage){try{const n=Number(storage?.getItem(BEST_KEY));return Number.isFinite(n)&&n>0?n:null}catch{return null}}
export function saveBest(storage,seconds){const old=readBest(storage);if(!Number.isFinite(seconds)||seconds<=0)return old;const best=old===null?seconds:Math.min(old,seconds);try{storage?.setItem(BEST_KEY,String(best))}catch{}return best}
export function createRace({track=TRACK,objects=OBJECTS}={}){
 let state,events=[],used=new Set();
 function reset(){
  state={phase:'countdown',countdown:3,time:0,travel:0,lap:1,splits:[],speed:0,offset:0,heading:0,steer:0,drift:false,boost:false,boostLocked:false,energy:100,recovery:0,jump:0,jumpLength:1.04,hop:0,hopHeld:false,hopCooldown:0,driftWindow:0,driftRemaining:0,driftDir:0,rampBoost:0,hitCount:0,edge:false};
  events=[];used=new Set();return state;
 }
 reset();
 const emit=(type,extra={})=>events.push({type,...extra});
 function pause(){if(state.phase==='racing'||state.phase==='countdown'){state.resumePhase=state.phase;state.phase='paused';state.boost=false;state.drift=false;state.hopHeld=false;state.driftRemaining=0;state.driftWindow=0;state.driftDir=0}}
 function resume(){if(state.phase==='paused'){state.phase=state.resumePhase||'racing';delete state.resumePhase}}
 function step(dt,control={}){
  if(!(dt>0)||state.phase==='paused'||state.phase==='finished')return;
  dt=Math.min(.05,dt);
  if(state.phase==='countdown'){
   const prev=Math.ceil(state.countdown);state.countdown=Math.max(0,state.countdown-dt);
   if(state.countdown<1e-8){state.countdown=0;state.phase='racing';emit('go');return}
   if(Math.ceil(state.countdown)<prev)emit('count');return;
  }
  const old=state.travel,oldOffset=state.offset,oldTime=state.time;
  state.time+=dt;
  const input=clamp(Number(control.steer)||0,-1,1);
  state.steer=exp(state.steer,input,10,dt);
  const wasBoost=state.boost,previousJump=state.jump;
  state.recovery=Math.max(0,state.recovery-dt);
  state.rampBoost=Math.max(0,state.rampBoost-dt);
  state.jump=Math.max(0,state.jump-dt);
  if(previousJump>0&&state.jump===0)emit('land');
  const brake=Boolean(control.brake),hopPressed=Boolean(control.jump),turn=Math.abs(input)>.2?Math.sign(input):0;
  state.hop=Math.max(0,state.hop-dt);state.hopCooldown=Math.max(0,state.hopCooldown-dt);
  state.driftWindow=Math.max(0,state.driftWindow-dt);state.driftRemaining=Math.max(0,state.driftRemaining-dt);
  // One small independent hop per press. It opens a forgiving steering window,
  // not a ramp boost, invulnerability or life-related effect.
  if(hopPressed&&!state.hopHeld&&state.hopCooldown<=0&&state.jump<=0&&state.recovery<=0&&state.speed>1.1&&!brake){
   state.hop=HOP_DURATION;state.hopCooldown=.85;state.driftWindow=DRIFT_WINDOW;state.driftRemaining=0;state.driftDir=0;emit('hop');
  }
  state.hopHeld=hopPressed;
  if(state.driftWindow>0&&turn&&state.speed>1.1&&!brake&&state.recovery<=0&&state.jump<=0){state.driftWindow=0;state.driftRemaining=DRIFT_DURATION;state.driftDir=turn;emit('drift')}
  if(!turn||turn!==state.driftDir||brake||state.recovery>0||state.jump>0){state.driftRemaining=0;state.driftDir=0}
  state.drift=state.driftRemaining>0;
  if(!control.boost)state.boostLocked=false;
  if(state.energy<=.2&&control.boost)state.boostLocked=true;
  state.boost=state.recovery<=0&&!brake&&(state.rampBoost>0||Boolean(control.boost)&&!state.boostLocked&&state.energy>.2);
  if(state.boost&&!wasBoost)emit('boost');
  if(state.boost&&state.rampBoost<=0){state.energy=Math.max(0,state.energy-dt*28);if(state.energy<=.2)state.boostLocked=true;}
  else state.energy=Math.min(100,state.energy+dt*(state.drift?15:7));
  const energyAvailable=state.energy>.2;
  const limit=state.recovery>0?11*PACE:brake?0:state.boost&&(energyAvailable||state.rampBoost>0)?BOOST_SPEED:state.drift?MAX_SPEED*.95:MAX_SPEED;
  const speedRate=state.recovery>0?5:limit>state.speed?(state.boost?2.45:1.35):brake?2.6:1.5;
  state.speed=exp(state.speed,limit,speedRate,dt);
  if(brake&&state.speed<.18*PACE)state.speed=0;
  const pose=track.pose(old);
  const moving=clamp(state.speed/(12*PACE),0,1);
  // Real continuous steering/heading and lateral travel, with moderate course
  // assistance to make touch controls forgiving; steering can still leave the line.
  const follow=pose.curvature*state.speed*(state.drift?1.00:.86);
  const damping=state.drift?1.27:2.75;
  state.heading=clamp(state.heading+(state.steer*(state.drift?2.70:1.85)*moving-follow-state.heading*damping-state.offset*.068*moving)*dt,-1.05,1.05);
  state.offset+=state.speed*Math.sin(state.heading)*dt;
  state.edge=Math.abs(state.offset)>HALF_WIDTH-1.1;
  if(state.edge){state.speed=Math.max(0,state.speed-dt*17*PACE);state.heading-=Math.sign(state.offset)*dt*.48}
  state.offset=clamp(state.offset,-HALF_WIDTH,HALF_WIDTH);
  const distance=Math.max(0,state.speed*Math.cos(state.heading)*dt);
  state.travel=Math.min(track.length*LAPS,old+distance);
  const fromLap=Math.floor(old/track.length),toLap=Math.floor(state.travel/track.length);
  for(let lap=fromLap;lap<=Math.min(toLap,LAPS-1);lap++)for(const o of objects){
   const at=lap*track.length+o.s,key=lap+':'+o.id;
   if(used.has(key)||at<old||at>state.travel)continue;
   const mix=distance>0?clamp((at-old)/distance,0,1):0,side=oldOffset+(state.offset-oldOffset)*mix;
   if(Math.abs(o.lane-side)>o.radius)continue;
   if(o.type==='ramp'){
    if(state.jump>0)continue;used.add(key);state.jump=state.jumpLength;state.recovery=0;state.rampBoost=2.25;state.energy=Math.min(100,state.energy+30);state.speed=Math.max(state.speed,MAX_SPEED+6*PACE);state.hop=state.driftWindow=state.driftRemaining=0;state.drift=false;state.driftDir=0;emit('launch',{id:o.id});
   }else if(state.jump<=0&&state.recovery<=0){
    used.add(key);state.hitCount++;state.recovery=1.7;state.rampBoost=0;state.boost=false;state.speed=Math.min(state.speed,8.5*PACE);state.hop=state.driftWindow=state.driftRemaining=0;state.drift=false;state.driftDir=0;state.heading*=.45;emit('hit',{hazard:o.type,id:o.id});
   }
  }
  if(toLap>fromLap){
   const crossing=oldTime+dt*clamp((toLap*track.length-old)/Math.max(distance,1e-9),0,1);
   state.splits.push(crossing-(state.splits.reduce((sum,t)=>sum+t,0)));
   if(toLap>=LAPS){state.phase='finished';state.time=crossing;state.lap=LAPS;state.boost=false;state.drift=false;emit('finish')}
   else{state.lap=toLap+1;emit('lap',{lap:state.lap})}
  }
 }
 function advance(dt,input){let remain=Math.min(.25,Math.max(0,dt));while(remain>1e-8){const t=Math.min(remain,1/60);step(t,input);remain-=t}}
 function position(){const p=track.pose(state.travel,state.offset);const a=state.heading,dx=p.tx*Math.cos(a)+p.rx*Math.sin(a),dz=p.tz*Math.cos(a)+p.rz*Math.sin(a);const flight=state.jump>0?1-state.jump/state.jumpLength:0,hopProgress=state.hop>0?1-state.hop/HOP_DURATION:0;return {...p,dx,dz,y:state.jump>0?Math.sin(flight*Math.PI)*2.65:state.hop>0?Math.sin(hopProgress*Math.PI)*HOP_HEIGHT:0,flight,hopProgress}}
 return {get state(){return state},step,advance,reset,pause,resume,position,drainEvents(){const e=events;events=[];return e},track};
}
