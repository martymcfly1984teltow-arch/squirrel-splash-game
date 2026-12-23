import {INTRO,PICKUP_RADIUS,STUN} from './boss-fight.js';

// Screen X coordinates are shared by the rider, the lit target and the wave.
export const CRAB_HP=10, CLAW_X=4.18, HIT_X=1.19;
const EPS=1e-8,FLIGHT=.58;
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
export function crabAim(s,x){
 return s.mode==='exposed'&&s.loaded&&Math.abs(s.x-x)<HIT_X-.05;
}
export function createCrabFight(){
 let age=0,time=0,hp=CRAB_HP,mode='rise',duration=INTRO,round=0;
 let center=0,from=0,to=0,gap=0,half=0,second=false;
 let plans=[],returns=[],landed=[],loaded=false;
 const phase=()=>hp>7?1:hp>4?2:3;
 const side=()=>phase()===1?-1:phase()===2?1:0;
 const target=()=>center+side()*CLAW_X;
 const state=()=>({boss:'crab',mode,age,time,hp,duration,round,center,x:target(),
  phase:phase(),side:side(),gap,half,second,plans,returns,landed,loaded});
 function change(m,t=0){mode=m;age=0;duration=t}
 function finish(m){plans=[];returns=[];landed=[];loaded=false;change(m)}
 function lose(){finish('lost')}
 function launch(x){
  if(mode!=='exposed'||!loaded||returns.length)return false;
  returns=[{x,t:0}];loaded=false;return true;
 }
 function prepare(){
  from=center;second=false;
  to=side()?side()*[.12,-.32,.27,-.23][round%4]:[2.05,-2.14,1.56,-1.92][round%4];
  change('brace',phase()===3?.48:.64);
 }
 function warn(player,emit,repeat){
  second=repeat;
  // Do not chase the player with the opening. Guarantee a reaction margin
  // even when a rider starts on the opposite edge at maximum steering range.
  gap=repeat?-gap:phase()===3?Math.sign(to)*2.22:
   -side()*[2.57,1.74,2.88,2.28,1.89][round%5];
  half=phase()===1?2.01:phase()===2?1.64:1.46;
  const travel=Math.abs(gap-player)/5.2;
  change('wave',Math.max(travel+.39,repeat?1.43:phase()===1?1.91:1.72));
  plans=[{x:gap,half,kind:'tide'}];emit('crabWarn',plans[0]);
 }
 function advance(dt,player,emit){
  if(mode==='lost'||mode==='won')return;
  time+=dt;age+=dt;const ready=age+EPS>=duration;
  switch(mode){
   case 'rise':case 'stunned':
    if(ready)prepare();
    break;
   case 'brace':
    center=from+(to-from)*smooth(age/duration);
    if(ready)warn(player,emit,false);
    break;
   case 'wave':
    if(ready){
     plans=[];change('wash',phase()===3&&!second?.28:.32);
     emit('crash',{x:gap,half});
     if(Math.abs(player-gap)>half+EPS)emit('damage',{x:player,kind:'tide'});
    }
    break;
   case 'wash':
    if(ready){
     if(phase()===3&&!second){warn(player,emit,true);break}
     round++;change('exposed',phase()===1?3.75:phase()===2?3.25:2.88);
     if(!loaded){
      const p={x:gap,age:0,life:duration};
      landed=[p];emit('float',p);
     }
    }
    break;
   case 'exposed':{
    const shot=returns[0];
    if(shot){
     shot.t=Math.min(1,shot.t+dt/FLIGHT);
     if(shot.t>=1-EPS){
      returns=[];
      if(Math.abs(shot.x-target())<=HIT_X){
       hp--;
       if(!hp){finish('won');emit('win');return}
       const broken=hp===7||hp===4;
       change('stunned',broken?1.45:STUN);emit(broken?'rage':'hit',{x:shot.x});return;
      }
      emit('miss',shot);
     }
    }
    // A last-moment throw stays valid until it reaches the target.
    if(ready&&!returns.length){landed=[];prepare();return}
    break;
   }
  }
  const p=landed[0];
  if(p){
   p.age=age;
   if(Math.abs(player-p.x)<=PICKUP_RADIUS){
    landed=[];loaded=true;emit('pickup',p);
   }
  }
 }
 return {state,advance,lose,launch};
}
