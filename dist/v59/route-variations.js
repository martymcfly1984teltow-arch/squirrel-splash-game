import {buildSectionPlan,validateSectionPlan,createSafeFallbackSection} from '../v23/track-sections.js';
import {SECTION_SPAWN_Z} from '../v23/stages.js';
import {decorateSection} from './course-upgrades.js';
function acorns(lane,offset){return {kind:'coins',offset,coins:[{lane,value:1},{lane,value:1,delta:2.8},{lane,value:1,delta:5.6}]}}
function hazard(lane,offset,type,safeLane){return {kind:'hazard-coins',offset,hazards:[{type,lane}],coins:[{lane:safeLane,value:1}]}}
function ramp(lane,offset,medium){return {kind:'ramp',offset,lane,medium}}
// New authored patterns complement (not replace) the proven weighted procedural
// section generator. All have a readable approach and at most two single hazards.
export const specialNames=['reef-sweep','harbor-chicane','island-flight','mangrove-bend','open-water-recovery'];
export function buildSpecialSection(index,difficulty=1,random=Math.random){
 const name=specialNames[((index%specialNames.length)+specialNames.length)%specialNames.length];
 const side=random()<.5?-3.8:3.8,other=-side,type=random()<.28?'tnt':'shark';
 const safeName=difficulty===1&&name==='mangrove-bend'?'reef-sweep':name;
 let events;
 switch(safeName){
  case 'reef-sweep':
   events=[acorns(side,0),hazard(other,14,type,side),acorns(0,28)];break;
  case 'harbor-chicane':
   events=[hazard(side,0,type,0),acorns(0,14),hazard(other,28,'shark',0)];break;
  case 'island-flight':
   events=[acorns(side,0),ramp(side,14,true),acorns(side,28)];break;
  case 'mangrove-bend':
   events=[hazard(side,0,'tnt',other),acorns(0,14),ramp(other,28,difficulty>2)];break;
  default:events=[acorns(side,0),acorns(0,14),acorns(other,28)];break;
 }
 return {template:safeName,length:42,difficulty,events,special:true,marker:safeName==='island-flight'?'amber':safeName==='harbor-chicane'?'red':'green'};
}
// Build the next 42 m of water one section farther out. Account for
// the exact origin in the reachability test without moving live hazards.
export const HORIZON_Z=SECTION_SPAWN_Z-42;
function atOrigin(plan,startZ){
 if(startZ===SECTION_SPAWN_Z)return plan;
 return {...plan,events:plan.events.map(e=>({...e,offset:e.offset+SECTION_SPAWN_Z-startZ}))};
}
// Only the Everglades water course gets more wildlife. Trade some crates
// for swimmers, then occasionally add one patrol opposite a coin line.
// Keep the original coin and bonus formation and validate the entire result.
function riverTraffic(plan,random,valid){
 let replaced=false;
 const events=plan.events.map(e=>{
  if(e.kind!=='hazard-coins')return e;
  const hazards=(e.hazards||[e.hazard]).map(h=>{
   if(h.type!=='tnt'||random()>=.63)return h;
   replaced=true;return {...h,type:'shark'};
  });
  return {...e,hazards};
 });
 const result=replaced?{...plan,events}:plan;
 if(replaced&&!valid(result))return plan;
 const patrol=events.filter(e=>e.kind==='hazard-coins').length;
 if(patrol>1||random()>.56||plan.template==='open-water-recovery')return result;
 for(const e of events){
  if(e.kind!=='coins'||events.some(q=>q.kind==='ramp'&&Math.abs(q.offset-e.offset)<=14))continue;
  const lane=e.coins[0].lane;
  const side=lane<0?3.8:lane>0?-3.8:random()<.5?-3.8:3.8;
  const extra={kind:'hazard-coins',hazards:[{type:'shark',lane:side}],coins:[],offset:e.offset};
  const proposed={...result,events:[...events,extra]};
  if(valid(proposed))return proposed;
 }
 return result;
}
// Validate at BOTH base and full-boost speed since the player can press boost
// after a section spawns. Fall back to the existing safe track generator
// if either speed has no reachable route. Optional pickups do not affect either.
export function chooseRouteSection({difficulty,sectionNumber,activeHazards=[],validationOptions={},random=Math.random,drawBonus,startZ=HORIZON_Z}){
 const options={...validationOptions};
 const valid=plan=>{
  const placed=atOrigin(plan,startZ);
  return [14,28].every(worldSpeed=>validateSectionPlan(placed,activeHazards,{...options,worldSpeed}));
 };
 let plan;
 if(sectionNumber>0&&sectionNumber%3===0){
  const special=buildSpecialSection(Math.floor(sectionNumber/3)-1,difficulty,random);
  if(valid(special))plan=special;
 }
 if(!plan){
  for(let i=0;i<4;i++){const candidate=buildSectionPlan({difficulty,sectionLength:42,random});if(valid(candidate)){plan=candidate;break}}
 }
 // Original fallback at the current speed; a coin-only fallback avoids adding
 // anything dangerous if an active hazard set already blocks one speed.
 if(!plan){
  const candidate=createSafeFallbackSection({sectionLength:42,activeHazards,validationOptions:options,random});
  plan=valid(candidate)?candidate:{template:'open-water-recovery',length:42,difficulty,events:[acorns(0,0),acorns(0,14),acorns(0,28)]};
 }
 if(difficulty===3&&plan.difficulty===3&&plan.template!=='open-water-recovery')plan=riverTraffic(plan,random,valid);
 return decorateSection(plan,sectionNumber,drawBonus);
}
