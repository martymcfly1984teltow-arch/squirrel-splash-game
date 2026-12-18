// Configuration and testable pure state used by V40.
export const STORY_SECONDS=180,MAP_SECONDS=90,TRANSITION_SECONDS=10;
export const DIVE_SECONDS=40,DIVE_INTRO_SECONDS=4,DIVE_BONUS=15;
export const LOOP_SECONDS=5.6,DIVE_ENTRY_SECONDS=2.2,DIVE_EXIT_SECONDS=2;
export const LOOP_REWARDS=Object.freeze(['gold','silver','gold','brown','silver','gold']);
export const FREE_ACORN_WEIGHTS=Object.freeze([.75,.20,.05]);
export const STORY_ACORN_WEIGHTS=Object.freeze([.65,.25,.10]);
export function tierForMode(story=false,random=Math.random){const r=random(),w=story?STORY_ACORN_WEIGHTS:FREE_ACORN_WEIGHTS;return r<w[0]?'brown':r<w[0]+w[1]?'silver':'gold';}
export function specialSchedule(story=false,random=Math.random){const loop=story?20+Math.floor(random()*46):20;return {loop,dive:loop+20};}
export function createSchedule(story=false,random=Math.random){return {...specialSchedule(story,random),loopSpawned:false,diveSpawned:false}}
export function dueSpecial(s,mapTime){if(!s.loopSpawned&&mapTime>=s.loop)return 'loop';if(!s.diveSpawned&&mapTime>=s.dive)return 'dive';return null}
export function startDive(lives){return {entryLives:Math.min(3,Math.max(1,Math.floor(lives))),lives:Math.min(3,Math.max(1,Math.floor(lives))),elapsed:0,invuln:0,ended:false,success:false};}
export function hitDive(d){if(d.ended||d.invuln>0)return false;d.lives--;d.invuln=2;if(d.lives<=0){d.lives=0;d.ended=true;d.success=false}return true}
export function advanceDive(d,dt){if(d.ended)return;d.invuln=Math.max(0,d.invuln-dt);d.elapsed=Math.min(DIVE_SECONDS,d.elapsed+dt);if(d.elapsed>=DIVE_SECONDS-1e-8){d.elapsed=DIVE_SECONDS;d.ended=true;d.success=d.lives>0}}
export function diveResult(d){return d.ended?{success:d.success,mainLives:d.entryLives,bonus:d.success?DIVE_BONUS:0}:null}
export function clampCircle(x,y,r=5.5){let d=Math.hypot(x,y);if(d>r)return {x:x*r/d,y:y*r/d};return {x,y}}
export function radialPosition(angle,radius){return {x:Math.cos(angle)*radius,y:Math.sin(angle)*radius}}
