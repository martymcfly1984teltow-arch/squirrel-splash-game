import {BOSS_HP,INTRO,STUN,PICKUP_RADIUS,HIT_RADIUS} from './boss-fight.js';

export const BITE_RADIUS=1.48;
const EPS=1e-8,FLIGHT=.55;
const clamp=x=>Math.max(-5,Math.min(5,x));
export function kingAim(s,player){
 return s.mode==='surface'&&s.loaded&&Math.abs(player-s.x)<HIT_RADIUS-.13;
}

// A target is frozen as soon as the bubbles appear. The second dive in
// phase two reacquires the rider, never moving a marker already on screen.
export function createKingFight(){
 let age=0,time=0,mode='rise',duration=INTRO,x=0,hp=BOSS_HP,volley=0;
 let from=0,target=0,second=false,loaded=false,plans=[],landed=[],returns=[];
 const fast=()=>hp*2<BOSS_HP;
 const state=()=>({boss:'king',mode,age,time,duration,x,from,target,second,volley,hp,
  phase:fast()?2:1,loaded,plans,landed,returns});
 function change(m,t=0){mode=m;age=0;duration=t}
 function finish(m){plans=[];landed=[];returns=[];loaded=false;change(m)}
 function lose(){finish('lost')}
 function launch(player){
  // Never waste a loaded acorn on a submerged target.
  if(!loaded||mode!=='surface'||returns.length)return false;
  loaded=false;returns.push({x:player,t:0});return true;
 }
 function advance(dt,player,onEvent){
  if(mode==='lost'||mode==='won')return;
  time+=dt;age+=dt;
  const ready=age+EPS>=duration;
  function warn(repeat){
   second=repeat;from=x;target=clamp(player);
   plans=[{x:target,kind:'bite'}];change('dive',repeat?.94:fast()?1.08:1.32);
   onEvent('kingWarn',plans[0]);
  }
  switch(mode){
   case 'rise':case 'stunned':
    if(ready)change('prowl',fast()?.61:1.02);
    break;
   case 'prowl':
    if(ready)warn(false);
    break;
   case 'dive':
    if(ready){
     x=target;plans=[];change('snap',.43);onEvent('snap',{x});
     if(Math.abs(player-x)<BITE_RADIUS)onEvent('damage',{x,kind:'bite'});
     if(mode==='lost')return;
    }
    break;
   case 'snap':
    if(ready){
     if(fast()&&!second)warn(true);
     else{
      from=x;x=[-2.95,2.88,-1.7,2.42,-2.16,.85][volley++%6];
      change('retreat',.77);
     }
    }
    break;
   case 'retreat':
    if(ready){
     change('surface',fast()?3.6:4.3);
     if(!loaded){
      const p={x:target,age:0,life:duration};
      landed=[p];onEvent('float',p);
     }
    }
    break;
   case 'surface':{
    const shot=returns[0];
    if(shot){
     shot.t=Math.min(1,shot.t+dt/FLIGHT);
     if(shot.t>=1-EPS){
      returns=[];if(Math.abs(shot.x-x)<=HIT_RADIUS){
       if(--hp===0){finish('won');onEvent('win');return}
       change('stunned',STUN);onEvent(hp===2?'rage':'hit');return;
      }
      onEvent('miss',shot);
     }
    }
    // A shot released in the final frame completes before the next dive.
    if(ready&&!returns.length){landed=[];change('prowl',fast()?.61:1.02);break}
    const p=landed[0];
    if(p){
     p.age=age;
     if(Math.abs(player-p.x)<=PICKUP_RADIUS){
      landed=[];loaded=true;onEvent('pickup',p);
     }
    }
    break;
   }
  }
 }
 return {state,advance,launch,lose};
}
