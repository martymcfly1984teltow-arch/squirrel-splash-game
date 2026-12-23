// Pickups are one collectible each; their existing 1/5/10 scoring tiers now
// have readable, consistent materials. RNG is injectable for deterministic QA.
export const ACORN_TIERS=Object.freeze({
 brown:Object.freeze({value:1,chance:.75}),
 silver:Object.freeze({value:5,chance:.20}),
 gold:Object.freeze({value:10,chance:.05})
});
export function rollAcornTier(random=Math.random){
 const r=random();return r<.75?'brown':r<.95?'silver':'gold';
}
export const isSwimmingHazard=type=>type==='shark'||type==='alligator'||type==='snake';
export const isHazardType=type=>isSwimmingHazard(type)||type==='tnt'||type==='kraken';
export const hazardLabel=type=>({shark:'HAI!',alligator:'ALLIGATOR!',tide:'WELLE!',bite:'BISS!',tentacle:'TENTAKEL!',fireball:'FEUERBALL!',acornBomb:'EICHELBOMBE!',eagle:'ADLER!',snake:'WASSERSCHLANGE!',kraken:'KRAKE!',tnt:'TNT!'})[type]||'GEFAHR!';
// Every replacement occupies an existing shark slot. Kraken are rare, only
// in the final world, never in pairs; alligators appear at all four levels.
export function diversifyHazards(hazards,difficulty,krakenAlreadyOnCourse=false,random=Math.random){
 let hasKraken=krakenAlreadyOnCourse;
 return hazards.map(h=>{
  if(h.type!=='shark')return {...h};
  const r=random();
  if(difficulty===4&&!hasKraken&&hazards.length===1&&r<.10){hasKraken=true;return {...h,type:'kraken'}}
  if(difficulty===3)return {...h,type:r<.56?'alligator':'snake'};
  if(r<.20+(difficulty===4?.10:0))return {...h,type:'alligator'};
  return {...h};
 });
}
export function validatorHazard(h){
 // A shark's existing reachability envelope is conservative for its
 // animal replacements and for the stationary kraken (wider core but no
 // lateral sweep). Preserve the proven path planner and section counts.
 return {...h,type:isSwimmingHazard(h.type)||h.type==='kraken'?'shark':h.type,range:h.type==='kraken'?1.3:h.range};
}
export function isHazardTouching(h,playerZ,playerX,worldSpeed,dt,now,zRadius=2.1,xRadius=1.35){
 const z=h.group.position.z+worldSpeed*dt;
 const x=isSwimmingHazard(h.type)?h.x+Math.sin(now*.001*h.speed+h.phase)*h.range:h.group.position.x;
 return Math.abs(z-playerZ)<zRadius&&Math.abs(x-playerX)<(h.type==='kraken'?1.70:xRadius);
}
export {updateHazardContact} from '../hazard-collision.js';
import {updateHazardContact} from '../hazard-collision.js';
export function resolveJumpLanding(hazards,playerZ,playerX,speed,dt,now,getInvulnerability,onCollision,onSafe){
 let safe=true;
 for(const h of hazards){
  if(!isHazardType(h.type))continue;
  const touching=isHazardTouching(h,playerZ,playerX,speed,dt,now);
  if(touching)safe=false;
  updateHazardContact(h,touching,getInvulnerability,onCollision);
 }
 if(safe)onSafe();
 return safe;
}
