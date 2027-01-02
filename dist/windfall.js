// One survey for bark, paws, camera, map and save restoration. Coordinates
// are on the lower path until the landing, which belongs to the upper deck.
import {OVER} from './course.js';
export const LOG=Object.freeze({
 id:0,x:-2.13,start:28.2,cut:30,heel:31.85,tip:39.65,landing:OVER+2.65,
 gravity:9.81,lift:1.96
});
const unit=t=>Math.max(0,Math.min(1,t));
const ease=t=>(t=unit(t),t*t*(3-2*t));
export const logX=z=>LOG.x+.088*Math.sin(.53*(z-LOG.start))-.045*ease((z-LOG.heel)/6);
// A long, almost level saddle at the break for the axe. Round both
// joins into the incline and leave a short flat lip at the high end.
export function logHeight(z){
 const t=unit((z-LOG.heel)/(LOG.tip-LOG.heel));
 return .08+.36*ease((z-LOG.start)/2.42)+3.2*ease(t)
}
export const logSlope=z=>(logHeight(z+.035)-logHeight(z-.035))/.07;
export const onLog=z=>z>=LOG.start&&z<=LOG.tip;
export const atHeel=s=>s.mode==='log'&&s.z<=LOG.heel;
export const atTip=s=>s.mode==='log'&&s.z>=LOG.tip-.38;
export const nearLog=s=>s.mode==='walk'&&!s.bridge&&!s.homeRun&&!s.region&&!s.side&&
 !s.h&&!s.bound&&!s.transit&&!s.intent&&!s.charging&&!s.assembly&&
 s.z>=LOG.start-.86&&s.z<=LOG.heel&&s.x< -1.02;
// The grip, moving blade, chips and award share the same impact clock.
export function chopPose(t){
 const up=ease((t-.05)/.33),strike=ease((t-.385)/.175),lift=ease((t-.635)/.17);
 const weight=ease(t/.18)*(1-ease((t-.8)/.19));
 return {weight,angle:.92-1.17*up+1.86*strike-.78*lift,
   bend:strike-.76*lift,raise:up-strike,grab:lift}
}

// An assisted run and a manual one use identical contacts. Releasing the
// stick stops the manual run. Only an explicit jump can launch the shortcut.
export function boardLog(s,emit){
 const z=Math.max(LOG.start,s.z);
 s.logMount={x:s.x,z:s.z,t:0,to:z,duration:.19+.22*Math.abs(s.x-logX(z))};
 s.mode='log';s.logRun=0;s.pathDir=1;s.pullAction=null;
 s.dx=s.speed=s.vx=s.vz=s.h=s.vy=s.groom=s.crouch=s.buffer=s.shift=s.pref=0;
 s.dz=1;s.duck=false;s.align=null;
 emit('log')
}
export function logAction(s,key,emit,cuttable){
 if(s.chop||s.logCut)return;
 if(key==='jump'||key==='drop'){
   s.logRun=1;s.pathDir=1;
 }else if(key==='act'){
   if(s.logRun){s.logRun=0;s.speed=0;emit('halt')}
   else if(atHeel(s)&&cuttable){s.logCut=true;s.pathDir=1}
   else{s.logRun=-1;s.pathDir=-1}
 }
}
export function stepLog(s,dt,i,emit,harvest,launch,pace){
 if(s.logMount){
   const b=s.logMount;
   b.t=unit(b.t+dt/b.duration);
   const v=ease(b.t);
   s.x=b.x+(logX(b.to)-b.x)*v;s.z=b.z+(b.to-b.z)*v;
   s.speed=0;
   if(b.t===1){s.logMount=null;s.plant=.12}
   return
 }
 if(s.chop){
   const a=s.chop,before=a.t;
   a.t=unit(a.t+dt/1.26);
   if(before<.56&&a.t>=.56)emit('chop');
   if(before<.93&&a.t>=.93&&harvest(s,LOG.id))emit('timber');
   if(a.t===1){s.chop=null;s.dx=0;s.dz=1}
   return
 }
 if(s.logRun*i.z<-.28&&!s.logCut){s.logRun=0;emit('halt')}
 const goal=s.logCut?LOG.cut-.55:s.logRun<0?LOG.start:LOG.tip;
 const axis=s.logCut?Math.sign(goal-s.z):s.logRun||Math.max(-1,Math.min(1,i.z));
 const forward=Math.abs(axis)>.1;
 const dir=forward?Math.sign(axis):s.pathDir||1;
 const slope=logSlope(s.z),rate=s.logCut?2.36:s.logRun?3.77:pace;
 const target=forward?Math.abs(axis)*rate/Math.hypot(1,slope):0;
 const turn=Math.cos(s.yaw)*dir;
 const speed=s.speed+(target*(.13+.87*ease((turn+.83)/1.06))-s.speed)*(1-Math.exp(-dt*(forward?15:36)));
 const old=s.z;
 const delta=dir*dt*Math.max(0,speed);
 s.z=Math.max(LOG.start,Math.min(LOG.tip,old+delta));
 if(s.logCut&&(goal-old)*(goal-s.z)<=0)s.z=goal;
 s.x=logX(s.z);s.speed=Math.abs(s.z-old)/dt;s.walk+=Math.abs(s.z-old);
 s.dx=dir*(logX(s.z+.05)-logX(s.z-.05))*10;s.dz=dir;
 if(s.logCut&&Math.abs(goal-s.z)<.002){
   s.logCut=false;s.chop={t:0};s.speed=0;s.dx=.52;s.dz=.85;emit('chopReady');
 }else if(s.z===LOG.tip&&s.logRun===1&&turn>.97){
   s.logRun=0;s.speed=0;launch(s,emit)
 }else if(s.z===LOG.start&&axis<-.1){
   s.logRun=0;s.mode='walk';s.pathDir=-1;s.z=LOG.start-.03;s.regrip=.44;
   s.speed=0;s.plant=.12;emit('leaveLog')
 }
}
