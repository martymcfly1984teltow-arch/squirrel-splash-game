import {BOSS_HP,INTRO,STUN,HIT_RADIUS,PICKUP_RADIUS} from './boss-fight.js';

// The front arms lock a point on the water. Contact happens on the splash,
// never while the vortex is forming or while an arm is withdrawing.
export const SLAP_RADIUS=1.19,RETRACT=.59,GAP=.32;
const TOSS=.57,EPS=1e-8;
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const position=(a,b,t)=>a+(b-a)*ease(t);
export function octopusAim(s,player){
 if(!s.loaded||s.mode==='stunned')return false;
 let x=s.x;
 if(s.mode==='move')x=position(s.from,s.to,(s.age+TOSS)/s.duration);
 if(s.mode==='rest'&&s.age+TOSS>s.duration)
  x=position(s.x,s.next,(s.age+TOSS-s.duration)/(s.phase===2?1.06:1.43));
 return Math.abs(x-player)<HIT_RADIUS-.16;
}
export function createOctopusFight(){
 let age=0,time=0,mode='rise',x=0,hp=BOSS_HP,volley=0,loaded=false;
 let plans=[],landed=[],returns=[],from=0,to=0,duration=INTRO;
 const fast=()=>hp*2<BOSS_HP;
 const nextX=()=>[2.62,-3.15,1.22,-2.14,3.04,-.96][volley%6];
 function state(){
  return {boss:'octopus',age,time,mode,x,hp,volley,loaded,plans,landed,returns,
   from,to,duration,next:nextX(),phase:fast()?2:1};
 }
 function change(next,span=0){mode=next;age=0;duration=span}
 function clear(){plans=[];landed=[];returns=[];loaded=false}
 function lose(){clear();change('lost')}
 function launch(player){
  if(!loaded||mode==='lost'||mode==='won')return false;
  loaded=false;returns.push({x:player,t:0});return true;
 }
 function swim(){
  from=x;to=nextX();change('move',fast()?1.06:1.43);
 }
 function lock(player){
  const first=clamp(player,-4.9,4.9),side=first<x?-1:1;
  const wait=fast()?.81:1.08;
  plans=[{x:first,arm:side,at:wait,struck:false}];
  if(fast()){
   const second=first+(first>=0?-3.88:3.88);
   plans.push({x:second,arm:-side,at:wait+GAP,struck:false});
   // Keep the left arm on the left even when the player starts on the edge.
   plans[0].arm=Math.sign(first-second);plans[1].arm=-plans[0].arm;
  }
  volley++;change('wave',plans.at(-1).at+RETRACT);
 }
 function advance(dt,player,onEvent){
  if(mode==='lost'||mode==='won')return;
  time+=dt;age+=dt;
  if(mode==='rise'||mode==='rest'||mode==='stunned'){
   if(age+EPS>=duration)swim();
  }else if(mode==='move'){
   x=position(from,to,age/duration);
   if(age+EPS>=duration){x=to;lock(player);onEvent('tentacleWarn',plans[0])}
  }else if(mode==='wave'){
   for(const p of plans){
    if(p.struck||age+EPS<p.at)continue;
    p.struck=true;onEvent('slap',p);
    if(Math.abs(player-p.x)<SLAP_RADIUS){
     onEvent('damage',{kind:'tentacle',x:p.x});
     if(mode==='lost')return;
    }
   }
   if(age+EPS>=duration){
    // Each wave leaves exactly one safe acorn in the first marked lane.
    const prize={x:plans[0].x,age:0,life:fast()?3.42:4.24};
    plans=[];landed.push(prize);change('rest',fast()?2.35:2.86);onEvent('float',prize);
   }
  }
  for(let i=returns.length-1;i>=0;i--){
   const ball=returns[i];ball.t=Math.min(1,ball.t+dt/TOSS);
   if(ball.t<1-EPS)continue;
   returns.splice(i,1);
   if(mode==='stunned'||Math.abs(x-ball.x)>HIT_RADIUS){onEvent('miss',ball);continue}
   hp--;plans=[];
   if(!hp){clear();change('won');onEvent('win');return}
   change('stunned',STUN);onEvent(hp===2?'rage':'hit');
  }
  for(let i=landed.length-1;i>=0;i--){
   const p=landed[i];p.age+=dt;
   if(p.age+EPS>=p.life){landed.splice(i,1);continue}
   if(!loaded&&Math.abs(player-p.x)<=PICKUP_RADIUS){
    landed.splice(i,1);loaded=true;onEvent('pickup',p);
   }
  }
 }
 return {state,launch,advance,lose};
}
