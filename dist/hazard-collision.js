export function isHazardType(type){return type==='shark'||type==='tnt'}

export function isHazardTouching(hazard,playerZ,playerX,worldSpeed,dt,now,zRadius=2.1,xRadius=1.35){
  const nextZ=hazard.group.position.z+worldSpeed*dt;
  const nextX=hazard.type==='shark'
    ? hazard.x+Math.sin(now*.001*hazard.speed+hazard.phase)*hazard.range
    : hazard.group.position.x;
  return Math.abs(nextZ-playerZ)<zRadius&&Math.abs(nextX-playerX)<xRadius;
}

export function updateHazardContact(hazard,touching,getInvulnerability,onCollision){
  if(touching){
    if(!hazard.hit){
      hazard.hit=true;
      if(getInvulnerability()<=0){onCollision(hazard);return true;}
    }
  }else{
    hazard.hit=false;
  }
  return false;
}

export function resolveJumpLanding(hazards,playerZ,playerX,worldSpeed,dt,now,getInvulnerability,onCollision,onSafeLanding){
  let safe=true;
  for(const hazard of hazards){
    if(!isHazardType(hazard.type))continue;
    const touching=isHazardTouching(hazard,playerZ,playerX,worldSpeed,dt,now);
    if(touching)safe=false;
    updateHazardContact(hazard,touching,getInvulnerability,onCollision);
  }
  if(safe)onSafeLanding();
  return safe;
}

