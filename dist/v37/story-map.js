import {MISSIONS} from './story-progress.js';
export const LEVELS_PER_WORLD=10;
export const STORY_WORLDS=Object.freeze([
 {name:'Florida Keys',short:'Florida Keys',image:'florida-keys.webp',theme:'#4ce1c4',route:[49,40,59,67,43,35,47,64,53,42]},
 {name:'Miami Beach',short:'Miami Beach',image:'miami-beach.webp',theme:'#64cdf9',route:[45,63,48,36,53,64,48,35,51,59]},
 {name:'Everglades',short:'Everglades',image:'everglades.webp',theme:'#b2e477',route:[47,58,66,55,43,62,70,56,61,54]},
 {name:'Gulf Coast Sunset',short:'Gulf Coast',image:'gulf-coast.webp',theme:'#ffbd85',route:[44,62,49,67,52,41,59,63,48,53]}
].map(w=>Object.freeze({...w,route:Object.freeze(w.route)})));
export const TOTAL_LEVELS=STORY_WORLDS.length*LEVELS_PER_WORLD;
export function storyLevels(worldIndex,completed=0){
 const world=STORY_WORLDS[worldIndex];
 if(!world)throw new RangeError('Unknown story world');
 const done=Math.max(0,Math.min(TOTAL_LEVELS,Math.floor(Number(completed)||0)));
 return world.route.map((x,i)=>{
  const id=worldIndex*LEVELS_PER_WORLD+i+1;
  return {id,number:i+1,x,y:90-i*(80/9),status:id<=done?'completed':id===done+1?'available':'locked'};
 });
}
export function routePath(levels){
 return levels.map((p,i)=>{
  if(i===0)return `M ${p.x} ${p.y}`;
  const prev=levels[i-1],mid=(prev.y+p.y)/2;
  return `C ${prev.x} ${mid}, ${p.x} ${mid}, ${p.x} ${p.y}`;
 }).join(' ');
}
export function createStoryMap(get,{progress,onStart}){
 let worldIndex=0,selected=1;
 function select(index){
  worldIndex=Math.min(STORY_WORLDS.length-1,Math.max(0,index));
  const levels=storyLevels(worldIndex,progress.completed);
  selected=levels.find(l=>l.status==='available')?.id??levels.findLast(l=>l.status==='completed')?.id??null;
  render();
 }
 function choose(id){
  if(!progress.canStart(id)||Math.floor((id-1)/LEVELS_PER_WORLD)!==worldIndex)return false;
  selected=id;render();return true;
 }
 function render(){
  const world=STORY_WORLDS[worldIndex],levels=storyLevels(worldIndex,progress.completed);
  get('storyWorldName').textContent=world.name;
  get('storyWorldCount').textContent=`Welt ${worldIndex+1} von ${STORY_WORLDS.length} · Level ${levels[0].id}–${levels.at(-1).id}`;
  const image=get('storyMapImage');image.src='./story-maps/'+world.image;image.alt='Draufsicht: '+world.name;
  get('storyMap').style.setProperty('--world-accent',world.theme);
  const path=routePath(levels);
  get('storyRouteShadow').setAttribute('d',path);get('storyRouteLine').setAttribute('d',path);
  get('storyNodes').innerHTML=levels.map(l=>{
   const playable=progress.canStart(l.id),chosen=l.id===selected,done=l.status==='completed';
   const label='Level '+l.id+', '+(done?'abgeschlossen':playable?'spielbar':l.status==='available'?'freigeschaltet, Mission folgt':'gesperrt');
   const mark=done?'<span class="storyCheck">✓</span>':l.status==='locked'?'<i class="storyLock" aria-hidden="true"></i>':playable?'<span class="storyStartLabel">START</span>':'';
   const inner=`<span class="storyNodeNumber">${l.number}</span>${mark}`;
   const attrs=`class="storyNode ${l.status}${chosen?' selected':''}" aria-label="${label}" style="--x:${l.x}%;--y:${l.y}%"`;
   return playable?`<button type="button" ${attrs} data-level="${l.id}" aria-pressed="${chosen}">${inner}</button>`:`<span ${attrs}>${inner}</span>`;
  }).join('');
  get('storyPrev').disabled=worldIndex===0;get('storyNext').disabled=worldIndex===STORY_WORLDS.length-1;
  for(let i=0;i<STORY_WORLDS.length;i++)get('storyWorld'+i).setAttribute('aria-pressed',String(i===worldIndex));
  const m=MISSIONS[selected],playable=progress.canStart(selected),best=progress.best(selected);
  get('storyStatus').textContent=playable?`Level ${selected} · ${m.acorns} Eicheln${m.jumps?' + '+m.jumps+' sichere Sprünge':''}${best!==null?' · Rekord: '+best.toLocaleString('de-DE')+' P':''}`:selected?`Level ${selected} freigeschaltet · Mission folgt`:'Freischaltung nach Level '+(levels[0].id-1);
  const play=get('storyPlay');play.disabled=!playable;play.textContent=playable?(best!==null?'ERNEUT SPIELEN':'LEVEL '+selected+' STARTEN'):'MISSION FOLGT';
 }
 const step=dir=>select(worldIndex+dir);
 get('storyPrev').addEventListener('click',()=>step(-1));
 get('storyNext').addEventListener('click',()=>step(1));
 for(let i=0;i<STORY_WORLDS.length;i++)get('storyWorld'+i).addEventListener('click',()=>select(i));
 get('storyNodes').addEventListener('click',e=>{const b=e.target.closest('button[data-level]');if(b)choose(Number(b.dataset.level))});
 get('storyPlay').addEventListener('click',()=>{if(progress.canStart(selected))onStart(selected)});
 return {select,step,choose,get index(){return worldIndex},get selected(){return selected}};
}
