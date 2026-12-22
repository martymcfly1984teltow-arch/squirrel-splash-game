import {buildSectionPlan,validateSectionPlan,createSafeFallbackSection} from '../v23/track-sections.js';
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
// Validate at BOTH base and full-boost speed since the player can press boost
// after a section spawns. Fall back to the existing safe track generator
// if either speed has no reachable route. Optional pickups do not affect either.
export function chooseRouteSection({difficulty,sectionNumber,activeHazards=[],validationOptions={},random=Math.random,drawBonus}){
 const options={...validationOptions};
 const valid=plan=>[14,28].every(worldSpeed=>validateSectionPlan(plan,activeHazards,{...options,worldSpeed}));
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
 return decorateSection(plan,sectionNumber,drawBonus);
}
