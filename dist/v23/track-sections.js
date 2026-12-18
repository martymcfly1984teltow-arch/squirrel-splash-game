import {SECTION_SPAWN_Z} from './stages.js';
export const TRACK_LANES = Object.freeze([-3.8, 0, 3.8]);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const roundGrid = v => Math.round(v * 10) / 10;

export function getDifficultyProfile(difficulty=1) {
  const level=Math.max(1,Math.floor(Number(difficulty)||1));
  const stage=Math.min(level,3);
  const hardPressure=1-Math.exp(-Math.max(0,level-3)/5);
  const weights=[
    {coin:1.7,calm:1.2,slalom:4.3,ramp:1.8,mixed:2.5,double:1.0},
    {coin:1.2,calm:.8,slalom:3.7,ramp:1.7,mixed:3.1,double:2.3},
    {coin:.8,calm:.6,slalom:3.4,ramp:1.4,mixed:3.8,double:3.4}
  ][stage-1];
  return {
    level,stage,hardPressure,
    coinRiverWeight:Math.max(.8,weights.coin-.35*hardPressure),
    calmRecoveryWeight:Math.max(.65,weights.calm-.25*hardPressure),
    openSlalomWeight:weights.slalom+.35*hardPressure,
    rampFlightWeight:weights.ramp+.15*hardPressure,
    mixedCrossingWeight:weights.mixed+.45*hardPressure,
    doubleCrossingWeight:weights.double+.7*hardPressure,
    doubleHazardChance:[.04,.12,.22][stage-1]+.08*hardPressure,
    mediumRampChance:[.18,.25,.32][stage-1]+.05*hardPressure,
    tntChance:[.2,.25,.3][stage-1]+.04*hardPressure,
    coinWeaveChance:[.05,.2,.35][stage-1]+.08*hardPressure
  };
}
function templatesFor(profile) {
  return [
    {id:'coin-river',weight:profile.coinRiverWeight,events:['coins','coins','coins']},
    {id:'open-slalom',weight:profile.openSlalomWeight,events:['hazard-coins','coins','hazard-coins']},
    {id:'ramp-flight',weight:profile.rampFlightWeight,events:['ramp','coins','coins']},
    {id:'mixed-crossing',weight:profile.mixedCrossingWeight,events:['hazard-coins','ramp','coins']},
    {id:'double-crossing',weight:profile.doubleCrossingWeight,events:['hazard-coins','coins','hazard-coins']},
    {id:'calm-recovery',weight:profile.calmRecoveryWeight,events:['coins','coins','coins']}
  ];
}

function chooseLane(random, exclude=[]) {
  const options=TRACK_LANES.filter(lane=>!exclude.includes(lane));
  return options[Math.floor(random()*options.length)];
}
function makeEvent(kind, offset, random, profile) {
  if(kind==='coins') {
    const lane=chooseLane(random);
    const lanes=random()<profile.coinWeaveChance?TRACK_LANES:[lane,lane,lane];
    return {kind,offset,coins:[
      {lane:lanes[0],value:random()<.1?10:random()<.28?5:1},
      {lane:lanes[1],value:1,delta:2.8},
      {lane:lanes[2],value:1,delta:5.6}
    ]};
  }
  if(kind==='ramp') return {kind,offset,lane:chooseLane(random),medium:random()<profile.mediumRampChance};
  const firstLane=chooseLane(random),lanes=[firstLane];
  if(random()<profile.doubleHazardChance) lanes.push(chooseLane(random,[firstLane]));
  const hazards=lanes.map(lane=>({type:random()<profile.tntChance?'tnt':'shark',lane}));
  const safeLanes=TRACK_LANES.filter(x=>!lanes.includes(x));
  const coins=safeLanes.length?[{lane:safeLanes[Math.floor(random()*safeLanes.length)],value:1}]:[];
  return {kind:'hazard-coins',offset,hazards,coins};
}

/** Weighted, reusable section patterns. Randomness is injectable for deterministic tests. */
export function buildSectionPlan({random=Math.random,difficulty=1,sectionLength=42}={}) {
  const profile=getDifficultyProfile(difficulty),templates=templatesFor(profile);
  const total=templates.reduce((sum,t)=>sum+t.weight,0);
  let roll=random()*total,template=templates[templates.length-1];
  for(const candidate of templates){roll-=candidate.weight;if(roll<0){template=candidate;break}}
  const step=sectionLength/3;
  return {
    template:template.id,difficulty:profile.level,length:sectionLength,
    events:template.events.map((kind,index)=>makeEvent(kind,index*step,random,profile))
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
    const z=SECTION_SPAWN_Z-event.offset;
    const time=(playerZ-z)/worldSpeed;
    const plannedHazards=event.hazards||[event.hazard];
    events.push({time,hazards:plannedHazards.map(h=>({type:h.type,x:h.lane,z,radius:h.type==='shark'?1.15:1.05,phase:0,speed:.8,range:h.type==='shark'?1.3:0}))});
  }
  for(const event of plan.events) {
    if(event.kind!=='ramp')continue;
    const z=SECTION_SPAWN_Z-event.offset;
    const launch=(playerZ-z)/worldSpeed;
    events.push({time:launch,hazards:[],checkpoint:'ramp-launch',requiredX:event.lane});
    events.push({time:launch+(event.medium?2:1),hazards:[],checkpoint:'ramp-landing'});
  }
  const sorted=events.filter(e=>e.time>=0).sort((a,b)=>a.time-b.time);
  const grouped=[];
  for(const event of sorted){
    const previous=grouped[grouped.length-1];
    if(previous&&Math.abs(previous.time-event.time)<1e-8){
      previous.hazards.push(...event.hazards);
      if(event.requiredX!==undefined)previous.requiredX=event.requiredX;
    }else grouped.push({...event,hazards:[...event.hazards]});
  }
  return grouped;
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

export function createSafeFallbackSection({sectionLength=42,random=Math.random,activeHazards=[],validationOptions={}}={}) {
  // First try a reduced, readable pattern: one isolated TNT hazard plus two coin events.
  for(const lane of TRACK_LANES){
    const events=[
      {kind:'coins',offset:0,coins:[{lane:TRACK_LANES[(TRACK_LANES.indexOf(lane)+1)%3],value:1}]},
      {kind:'hazard-coins',offset:sectionLength/3,hazard:{type:'tnt',lane},coins:[{lane:TRACK_LANES[(TRACK_LANES.indexOf(lane)+1)%3],value:1}]},
      {kind:'coins',offset:2*sectionLength/3,coins:[{lane:TRACK_LANES[(TRACK_LANES.indexOf(lane)+2)%3],value:1}]}
    ];
    const candidate={template:'reduced-safe-hazard',length:sectionLength,events};
    if(validateSectionPlan(candidate,activeHazards,validationOptions))return candidate;
  }
  // Coin-only fallback is the last resort, not the normal response to a rejected plan.
  const events=[];
  for(let i=0;i<3;i++){
    const lane=chooseLane(random);
    events.push({kind:'coins',offset:i*sectionLength/3,coins:[{lane,value:1},{lane,value:1,delta:2.8},{lane,value:1,delta:5.6}]});
  }
  return {template:'safe-coin-fallback',length:sectionLength,events};
}

