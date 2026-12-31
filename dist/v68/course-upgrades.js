// Optional rewards and formations do not change any obstacle or ramp checkpoint.
// The existing reachable-set validator remains authoritative.
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
// A run owns its own bag. A skipped pickup slot never consumes a draw.
export function bonusBag(random=Math.random){
 const bag=[];
 return ()=>{
  if(!bag.length)bag.push('heart','energy','magnet');
  return bag.splice(Math.floor(random()*bag.length),1)[0];
 };
}
export function decorateSection(plan,sectionNumber,drawBonus=bonusBag()){
 const events=plan.events.map((event,index)=>{
  if(event.kind==='ramp')return {...event,style:event.medium?'flight':(sectionNumber+index)%2?'wave':'sport'};
  if(event.kind!=='coins'||!event.coins?.length)return event;
  const lane=event.coins[0].lane;
  const pattern=(sectionNumber+index)%6;
  const side=lane>0?-1:lane<0?1:sectionNumber%2?1:-1;
  let coins;
  if(pattern===0)coins=Array.from({length:5},(_,i)=>({lane,value:i===4?5:1,delta:i*2.15}));
  else if(pattern===1)coins=Array.from({length:5},(_,i)=>({lane:clamp(lane+side*1.30*Math.sin(i*Math.PI/4),-3.8,3.8),value:i===2?5:1,delta:i*2.1}));
  else if(pattern===2)coins=Array.from({length:4},(_,i)=>({lane:clamp(lane+side*.66*i,-3.8,3.8),value:i===3?5:1,delta:i*2.7}));
  else if(pattern===3)coins=Array.from({length:5},(_,i)=>({lane:clamp(lane+side*(.74+.68*Math.sin(i*Math.PI/2)), -3.8,3.8),value:i===4?5:1,delta:i*2.15}));
  else if(pattern===4)coins=Array.from({length:4},(_,i)=>({lane:clamp(lane+side*(i<2?.35:1.55),-3.8,3.8),value:i===3?5:1,delta:i*2.7}));
  else coins=event.coins.map(c=>({...c}));
  return {...event,coins};
 });
 // A rare optional pickup replaces only a coin in an ordinary coin event.
 // It cannot obstruct any safe path. Hearts are capped at the original 3 lives.
 if(sectionNumber>0&&sectionNumber%5===0){
  const event=events.find(e=>e.kind==='coins'&&e.coins?.length>=2);
  if(event){
   const coin=event.coins[event.coins.length-1];
   event.coins=event.coins.slice(0,-1);
   event.bonus={lane:coin.lane,delta:coin.delta||0,type:drawBonus()};
  }
 }
 return {...plan,events};
}
export function applyBonus(type,{lives,energy,score}){
 if(type==='magnet')return {lives,energy,score,message:'Eichelmagnet · 3 s'};
 return type==='heart'
  ?{lives:Math.min(3,lives+1),energy,score:score+(lives>=3?5:0),message:lives>=3?'HERZBONUS  +5 P':'EXTRA-LEBEN  +1'}
  :{lives,energy:Math.min(100,energy+40),score:score+3,message:'TURBO-BONUS  +40 %'};
}
// Seconds are active ride seconds; weather never affects physics or visibility of UI.
export function weatherAt(stage,elapsed){
 const t=Math.max(0,elapsed-(stage-1)*60);
 const pulse=(a,b)=>Math.max(0,Math.min(1,(t-a)/4,(b-t)/4));
 if(stage===2)return {wind:.78,cloud:.38,rain:0};
 if(stage===3){const rain=Math.max(pulse(6,29),pulse(39,57));return {wind:.28+.35*rain,cloud:.35+.4*rain,rain:rain*.8}}
 if(stage===4)return {wind:.38+.11*Math.sin(t*.065),cloud:.18,rain:0};
 return {wind:.18,cloud:.12,rain:0};
}
// Same steering geometry, wider framing. HUD controls are not scaled.
export function rideCameraDistance(aspect){return Math.max(11.5,5.1/Math.max(.15,aspect))*1.21}

// Reduce after sustained slow frames, restore only with consistent headroom. Physics,
// DOM layout, control target sizes and the camera field of view are unaffected.
export function createRenderBudget(deviceRatio=1){
 const floor=Math.min(1,Math.max(.5,deviceRatio||1));
 const max=Math.min(1.7,Math.max(floor,deviceRatio||1));
 let ratio=max,slow=0,stable=0,cooldown=0;
 return {
  get ratio(){return ratio},
  update(dt,active){
   if(!active||!Number.isFinite(dt)||dt>.12||dt<=0){slow=stable=0;return false}
   cooldown=Math.max(0,cooldown-dt);
   if(cooldown>0)return false;
   stable=dt<.019?stable+dt:Math.max(0,stable-dt*4);
   if(stable>=6&&ratio<max-.001){
    ratio=Math.min(max,Math.round((ratio+.1)*100)/100);slow=stable=0;cooldown=1.5;return true;
   }
   slow=dt>.024?slow+dt:Math.max(0,slow-dt*1.7);
   if(slow>=1.1&&ratio>floor+.001){
    ratio=Math.max(floor,Math.round((ratio-.20)*100)/100);slow=stable=0;cooldown=2.2;return true;
   }
   return false;
  }
 };
}
