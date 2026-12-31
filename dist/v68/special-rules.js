// Configuration and testable pure state used by V46.
export const STORY_SECONDS=180,MAP_SECONDS=90,TRANSITION_SECONDS=10;
export const DIVE_SECONDS=40,DIVE_BONUS=15;
export const LOOP_SECONDS=3.5,LOOP_KICK=2.2,LOOP_TAKEOFF=2.52,LOOP_BOOST_SECONDS=1.5,DIVE_ENTRY_SECONDS=2.2,DIVE_EXIT_SECONDS=2;
export const LOOP_REWARDS=Object.freeze(['gold','silver','gold','brown','silver','gold']);
export const FREE_ACORN_WEIGHTS=Object.freeze([.75,.20,.05]);
export const STORY_ACORN_WEIGHTS=Object.freeze([.65,.25,.10]);
export function tierForMode(story=false,random=Math.random){const r=random(),w=story?STORY_ACORN_WEIGHTS:FREE_ACORN_WEIGHTS;return r<w[0]?'brown':r<w[0]+w[1]?'silver':'gold';}
export function specialSchedule(story=false,random=Math.random){const loop=story?20+Math.floor(random()*46):20;return {loop,dive:loop+20};}
export function createSchedule(story=false,random=Math.random){return {...specialSchedule(story,random),loopSpawned:false,diveSpawned:false,skySpawned:false}}
// Preview the real structure four seconds farther up the waterway. At
// cruising speed its entrance still reaches the rider at the original time.
export const PREVIEW_SECONDS=4, SPECIAL_Z=-42-14*PREVIEW_SECONDS;
// The tunnel is only on the Keys. Even with full boost the entrance
// cannot reach the rider before 30 seconds.
export const TUNNEL_LEAD=3,TUNNEL_Z=-42-14*TUNNEL_LEAD;
export function dueSpecial(s,mapTime,firstFreeMap=false,lead=PREVIEW_SECONDS){
 if(!s.loopSpawned&&mapTime+1e-8>=s.loop-lead)return 'loop';
 if(firstFreeMap&&!s.skySpawned&&mapTime+1e-8>=30-Math.min(lead,TUNNEL_LEAD)&&mapTime<s.dive)return 'sky';
 if(!s.diveSpawned&&mapTime+1e-8>=s.dive-lead)return 'dive';
 return null;
}
export function startDive(lives){return {entryLives:Math.min(3,Math.max(1,Math.floor(lives))),lives:Math.min(3,Math.max(1,Math.floor(lives))),elapsed:0,invuln:0,ended:false,success:false};}
export function hitDive(d){if(d.ended||d.invuln>0)return false;d.lives--;d.invuln=2;if(d.lives<=0){d.lives=0;d.ended=true;d.success=false}return true}
export function advanceDive(d,dt){if(d.ended)return;d.invuln=Math.max(0,d.invuln-dt);d.elapsed=Math.min(DIVE_SECONDS,d.elapsed+dt);if(d.elapsed>=DIVE_SECONDS-1e-8){d.elapsed=DIVE_SECONDS;d.ended=true;d.success=d.lives>0}}
export function diveResult(d){return d.ended?{success:d.success,mainLives:d.entryLives,bonus:d.success?DIVE_BONUS:0}:null}
export function clampCircle(x,y,r=5.5){let d=Math.hypot(x,y);if(d>r)return {x:x*r/d,y:y*r/d};return {x,y}}
export function radialPosition(angle,radius){return {x:Math.cos(angle)*radius,y:Math.sin(angle)*radius}}

// Independent lane history for the specials, retained across restarts in this session.
const lanes=[-3.8,0,3.8];
export function chooseEntry(previous,random=Math.random){
 const choices=lanes.filter(x=>x!==previous);
 const x=choices[Math.floor(random()*choices.length)];
 return {x,side:x===0?'Mitte':x<0?'links':'rechts',direction:x>0?-1:1};
}
// The rail sweep and simulation use the same normalized path parameter.
// Hermite slopes match entrance speed, vertical-circle tangents and launch.
export const LOOP_RADIUS=6.65, LEAD_IN=6, KICK_LENGTH=8.12, FLIGHT_SPEED=27.5;
const entryTime=.34,arcTime=LOOP_KICK-entryTime,kickTime=LOOP_TAKEOFF-LOOP_KICK;
function hermite(t,a,b){return t*(a+t*(3-2*a-b+t*(a+b-2)))}
export function loopProgress(seconds,entrySpeed=14){
 const t=Math.max(0,Math.min(LOOP_SECONDS,seconds));
 const circle=2*Math.PI*LOOP_RADIUS;
 const start=21.3,exit=23.25;
 if(t<entryTime)return .1*hermite(t/entryTime,entrySpeed*entryTime/LEAD_IN,start*entryTime/LEAD_IN);
 if(t<LOOP_KICK){
  const u=(t-entryTime)/arcTime;
  // Ease over the crest and gain speed on the descent.
  const roll=hermite(u,start*arcTime/circle,exit*arcTime/circle);
  return .1+.7*(roll+.052*Math.sin(2*Math.PI*u)*Math.sin(Math.PI*u)**2);
 }
 if(t<LOOP_TAKEOFF)return .8+.1*hermite((t-LOOP_KICK)/kickTime,exit*kickTime/KICK_LENGTH,FLIGHT_SPEED*kickTime/KICK_LENGTH);
 return t>=LOOP_SECONDS-1e-8?1:.9+.1*(t-LOOP_TAKEOFF)/(LOOP_SECONDS-LOOP_TAKEOFF);
}

// A single line travels from the centre to the outer rim. With one velocity per
// dive, spacing in metres stays constant even when the frame rate changes.
export const DIVE_RIM=6.15,DIVE_GAP=1.48,DANGER_GAP=2.52;
export function divePoint(radius,time,heading,first=false){
 const angle=heading+.275*radius+.20*time;
 const sink=first?0:Math.min(1,Math.max(0,(1.75-radius)/1.75));
 const z=-4.35*sink*sink*(3-2*sink);
 return {x:Math.cos(angle)*radius,y:Math.sin(angle)*radius,z};
}
export function diveItem(index,elapsed,level,random=Math.random){
 // Never replace the first pickups. A hazard gets its own, wider slot.
 const chance=(elapsed<7?.10:.30)+.07*(level-1);
 if(index<7||index%5!==4||random()>=chance)return 'acorn';
 const r=random();
 if(r>=.84)return 'tnt';
 if(level===3)return r<.42?'alligator':'snake';
 return r<.53?'jellyfish':'shark';
}
