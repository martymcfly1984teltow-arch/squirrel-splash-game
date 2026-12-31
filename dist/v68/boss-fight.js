// Florida Keys finale. All times are active simulation seconds. Positions use
// the same horizontal world coordinates as the normal water course.
export const BOSS_HP=5, WARNING=.5, STUN=1, VICTORY=3, INTRO=1.35;
export const HIT_RADIUS=2.1, PLAYER_RADIUS=.91, PICKUP_RADIUS=1.13;
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const target=x=>clamp(x,-4.95,4.95);
const EPS=1e-8, FLIGHT=.57, RECOVER=.27, EDGE=4.12;
const fold=x=>Math.abs(x)>EDGE?Math.sign(x)*(2*EDGE-Math.abs(x)):x;
// A guide only. The throw still travels along the exact X of the button press.
// Only highlight a shot if a moving shark will still be in reach at impact.
export function onTarget(s,player){
 if(!s.loaded||s.mode==='stunned')return false;
 const delay=s.mode==='telegraph'?WARNING+RECOVER-s.age:s.mode==='attack'?RECOVER-s.age:0;
 const travel=s.mode==='move'?clamp(s.moveFor-s.age,0,FLIGHT):Math.max(0,FLIGHT-delay);
 const landing=fold(s.x+s.dir*(s.phase===2?3.34:1.78)*travel);
 return Math.abs(player-landing)<=HIT_RADIUS-.15;
}

export function createFight(){
 let age=0,time=0,mode='move',hp=BOSS_HP,x=0,dir=1,volley=0,loaded=false;
 let plans=[],shots=[],landed=[],returns=[];
 let moveFor=INTRO+1.05;
 const second=()=>hp*2<BOSS_HP;
 const state=()=>({age,time,mode,hp,x,dir,volley,loaded,moveFor,plans,shots,landed,returns,phase:second()?2:1});
 function change(next){mode=next;age=0}
 function clear(){plans=[];shots=[];landed=[];returns=[];loaded=false}
 function lose(){clear();change('lost')}
 function launch(player){
  // Read the press itself. A quick tap between frames is a valid throw,
  // but holding the button never fires a newly collected acorn.
  if(!loaded||mode==='lost'||mode==='won')return false;
  loaded=false;returns.push({x:player,t:0});return true;
 }
 function prepare(player){
  const ammo=volley%2===1;
  const side=player>=0?-1:1;
  const main=target(ammo?player+2.35*side:player);
  plans=[{kind:ammo?'ammo':'fire',x:main}];
  if(second()){
   const other=main>0?main-3.68:main+3.68;
   plans.push({kind:'fire',x:target(other)});
  }
  change('telegraph');
 }
 function fire(){
  const fast=second();
  for(let i=0;i<plans.length;i++){
   const p=plans[i];
   shots.push({...p,start:x,t:0,duration:(fast?1.12:1.43)+i*.18,life:fast?3.15:4.65});
  }
  plans=[];volley++;change('attack');
 }
 function move(dt){
  x+=dir*(second()?3.34:1.78)*dt;
  if(Math.abs(x)>EDGE){dir=-Math.sign(x);x=fold(x)}
 }
 function advance(dt,player,onEvent){
  if(mode==='lost'||mode==='won')return;
  time+=dt;age+=dt;
  if(mode==='move'){
   if(time>INTRO)move(Math.min(dt,time-INTRO));
   if(age+EPS>=moveFor){prepare(player);onEvent('warn',plans[0])}
  }else if(mode==='telegraph'){
   if(age+EPS>=WARNING){fire();onEvent('attack')}
  }else if(mode==='attack'){
   if(age+EPS>=RECOVER){moveFor=second()?1.04:1.65;change('move')}
  }else if(mode==='stunned'&&age+EPS>=STUN){
   change('move');moveFor=second()?.85:1.12;
  }
  for(let i=returns.length-1;i>=0;i--){
   const ball=returns[i];ball.t=Math.min(1,ball.t+dt/FLIGHT);
   if(ball.t<1-EPS)continue;
   returns.splice(i,1);
   if(mode==='stunned'||Math.abs(x-ball.x)>HIT_RADIUS){onEvent('miss',ball);continue}
   hp--;plans=[];
   if(hp===0){clear();change('won');onEvent('win');return}
   change('stunned');onEvent(hp===2?'rage':'hit');
  }
  for(let i=landed.length-1;i>=0;i--){
   const p=landed[i];p.age+=dt;
   if(p.age+EPS>=p.life){landed.splice(i,1);continue}
   if(!loaded&&p.age>=.1-EPS&&Math.abs(player-p.x)<=PICKUP_RADIUS){
    landed.splice(i,1);loaded=true;onEvent('pickup',p);
   }
  }
  for(let i=shots.length-1;i>=0;i--){
   const p=shots[i];p.t=Math.min(1,p.t+dt/p.duration);
   if(p.t<1-EPS)continue;
   shots.splice(i,1);
   const direct=Math.abs(player-p.x)<PLAYER_RADIUS;
   if(direct){
    onEvent('damage',p);
    if(mode==='lost')return;
   }else if(p.kind==='ammo'){
    landed.push({x:p.x,life:p.life,age:0});onEvent('float',p);
   }else onEvent('splash',p);
  }
 }
 return {advance,launch,lose,state};
}
