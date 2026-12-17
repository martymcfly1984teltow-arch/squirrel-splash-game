export const TRACK_LANES = Object.freeze([-3.8, 0, 3.8]);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const roundGrid = v => Math.round(v * 10) / 10;

const TEMPLATES = Object.freeze([
  {id:'coin-river', weight:3, events:['coins','coins','coins']},
  {id:'open-slalom', weight:3, events:['hazard-coins','coins','hazard-coins']},
  {id:'ramp-flight', weight:2, events:['ramp','coins','coins']},
  {id:'mixed-crossing', weight:2, events:['hazard-coins','ramp','coins']},
  {id:'double-crossing', weight:1, events:['hazard-coins','coins','hazard-coins']},
  {id:'calm-recovery', weight:2, events:['coins','coins','coins']}
]);

function chooseLane(random, exclude=[]) {
  const options=TRACK_LANES.filter(lane=>!exclude.includes(lane));
  return options[Math.floor(random()*options.length)];
}
function makeEvent(kind, offset, random, difficulty) {
  if(kind==='coins') {
    const lane=chooseLane(random);
    return {kind,offset,coins:[{lane,value:random()<.1?10:random()<.28?5:1},{lane,value:1,delta:2.8},{lane,value:1,delta:5.6}]};
  }
  if(kind==='ramp') return {kind,offset,lane:chooseLane(random),medium:random()<.2};
  const lane=chooseLane(random);
  const event={kind:'hazard-coins',offset,hazard:{type:random()<Math.min(.2+difficulty*.025,.42)?'tnt':'shark',lane},coins:[]};
  const safeLanes=TRACK_LANES.filter(x=>x!==lane);
  event.coins=[{lane:safeLanes[Math.floor(random()*safeLanes.length)],value:1}];
  return event;
}

/** Weighted, reusable section patterns. Randomness is injectable for deterministic tests. */
export function buildSectionPlan({random=Math.random,difficulty=1,sectionLength=42}={}) {
  const total=TEMPLATES.reduce((sum,t)=>sum+t.weight,0);
  let roll=random()*total,template=TEMPLATES[TEMPLATES.length-1];
  for(const candidate of TEMPLATES){roll-=candidate.weight;if(roll<0){template=candidate;break}}
  const step=sectionLength/3;
  return {
    template:template.id,
    length:sectionLength,
    events:template.events.map((kind,index)=>makeEvent(kind,index*step,random,difficulty))
  };
}

function hazardEvents(plan, activeHazards, {playerZ,worldSpeed,nowMs}) {
  const events=[];
  for(const h of activeHazards) {
    if(h.type!=='shark'&&h.type!=='tnt')continue;
    const time=(playerZ-h.z)/worldSpeed;
    if(time>=0)events.push({time,hazards:[h]});
  }
  for(const event of plan.events) {
    if(event.kind!=='hazard-coins')continue;
    const z=-24-event.offset;
    const time=(playerZ-z)/worldSpeed;
    const lane=event.hazard.lane;
    events.push({time,hazards:[{type:event.hazard.type,x:lane,z,radius:event.hazard.type==='shark'?1.15:1.05,phase:0,speed:.8,range:event.hazard.type==='shark'?1.3:0}]});
  }
  for(const event of plan.events) {
    if(event.kind!=='ramp')continue;
    const z=-24-event.offset;
    const launch=(playerZ-z)/worldSpeed;
    events.push({time:launch,hazards:[],checkpoint:'ramp-launch',requiredX:event.lane});
    events.push({time:launch+(event.medium?2:1),hazards:[],checkpoint:'ramp-landing'});
  }
  return events.filter(e=>e.time>=0).sort((a,b)=>a.time-b.time);
}

/**
 * Discrete reachable-set validation. The player can move laterally at the real
 * steering speed; blocked positions are removed at every hazard arrival and
 * at each ramp launch/landing checkpoint. Empty reachable set rejects a section.
 */
export function validateSectionPlan(plan, activeHazards=[], {
  playerX=0,playerZ=6,worldSpeed=14,lateralSpeed=5.2,lateralBounds=5.3,
  collisionRadius=1.55,nowMs=0,step=.2
}={}) {
  const events=hazardEvents(plan,activeHazards,{playerZ,worldSpeed,nowMs});
  let reachable=new Set([roundGrid(clamp(playerX,-lateralBounds,lateralBounds))]);
  let previousTime=0;
  for(const event of events) {
    const dt=Math.max(0,event.time-previousTime);
    const next=new Set();
    const move=Math.floor((lateralSpeed*dt)/step);
    for(const x of reachable) {
      for(let delta=-move;delta<=move;delta++) {
        const candidate=roundGrid(clamp(x+delta*step,-lateralBounds,lateralBounds));
        next.add(candidate);
      }
    }
    const safe=[...next].filter(x=>(event.requiredX===undefined||Math.abs(x-event.requiredX)<=1.55)&&event.hazards.every(h=>{
      const hz=h.z+worldSpeed*event.time;
      if(Math.abs(hz-playerZ)>=2.1+(h.radius||0))return true;
      const hx=h.type==='shark'
        ? h.x+Math.sin((nowMs+event.time*1000)*.001*(h.speed||0)+(h.phase||0))*(h.range||0)
        : h.x;
      return Math.abs(hx-x)>=collisionRadius+(h.radius||0)*.15+(h.type==='shark'?(h.range||1.3):0);
    }));
    reachable=new Set(safe);
    if(!reachable.size)return false;
    previousTime=event.time;
  }
  return reachable.size>0;
}

export function createSafeFallbackSection({sectionLength=42,random=Math.random}={}) {
  const events=[];
  for(let i=0;i<3;i++){
    const lane=chooseLane(random);
    events.push({kind:'coins',offset:i*sectionLength/3,coins:[{lane,value:1},{lane,value:1,delta:2.8},{lane,value:1,delta:5.6}]});
  }
  return {template:'safe-coin-fallback',length:sectionLength,events};
}
