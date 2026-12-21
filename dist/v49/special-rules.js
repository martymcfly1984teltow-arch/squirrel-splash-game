// Configuration and testable pure state used by V46.
export const STORY_SECONDS=180,MAP_SECONDS=90,TRANSITION_SECONDS=10;
export const DIVE_SECONDS=40,DIVE_BONUS=15;
export const LOOP_SECONDS=2.8,LOOP_BOOST_SECONDS=1.5,DIVE_ENTRY_SECONDS=2.2,DIVE_EXIT_SECONDS=2;
export const LOOP_REWARDS=Object.freeze(['gold','silver','gold','brown','silver','gold']);
export const FREE_ACORN_WEIGHTS=Object.freeze([.75,.20,.05]);
export const STORY_ACORN_WEIGHTS=Object.freeze([.65,.25,.10]);
export function tierForMode(story=false,random=Math.random){const r=random(),w=story?STORY_ACORN_WEIGHTS:FREE_ACORN_WEIGHTS;return r<w[0]?'brown':r<w[0]+w[1]?'silver':'gold';}
export function specialSchedule(story=false,random=Math.random){const loop=story?20+Math.floor(random()*46):20;return {loop,dive:loop+20};}
export function createSchedule(story=false,random=Math.random){return {...specialSchedule(story,random),loopSpawned:false,diveSpawned:false,skySpawned:false}}
export function dueSpecial(s,mapTime,firstFreeMap=false){
 if(!s.loopSpawned&&mapTime+1e-8>=s.loop)return 'loop';
 if(firstFreeMap&&!s.skySpawned&&mapTime+1e-8>=30&&mapTime<s.dive)return 'sky';
 if(!s.diveSpawned&&mapTime+1e-8>=s.dive)return 'dive';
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
export function loopProgress(seconds){
 // Same timing as V43 at double speed to the foot of the loop. The faster
 // exit ramp leaves 360 ms for flight within the 2.8 second total.
 const t=Math.max(0,Math.min(LOOP_SECONDS,seconds)),base=.8*LOOP_SECONDS;
 if(t<=base)return t/LOOP_SECONDS;
 if(t<base+.20)return .8+.1*(t-base)/.20;
 return t>=LOOP_SECONDS-1e-8?1:.9+.1*(t-base-.20)/.36;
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
