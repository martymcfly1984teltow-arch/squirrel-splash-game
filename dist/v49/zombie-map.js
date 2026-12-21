import {createZombieProgress,zombieLevels,zombieRoute} from './zombie-progress.js';
const $=id=>document.getElementById(id);
let storage;try{storage=globalThis.localStorage}catch{}
const progress=createZombieProgress(storage);
function render(){
 const levels=zombieLevels(progress.completed),path=zombieRoute(levels);
 $('zombieRouteShadow').setAttribute('d',path);$('zombieRouteLine').setAttribute('d',path);
 $('completedCount').textContent=progress.completed+' / 10 geschafft';
 $('zombieNodes').innerHTML=levels.map(l=>{
  const label='Level '+l.id+', '+(l.status==='available'?'freigeschaltet, Mission folgt':l.status==='completed'?'abgeschlossen':'gesperrt');
  const attrs=`class="storyNode ${l.status}" aria-label="${label}" style="--x:${l.x}%;--y:${l.y}%"`;
  const content=`<span class="storyNodeNumber">${l.id}</span>${l.status==='locked'?'<i class="storyLock" aria-hidden="true"></i>':l.status==='available'?'<span class="storyStartLabel">START</span>':'<span class="storyCheck">✓</span>'}`;
  return l.status==='available'?`<button type="button" data-level="${l.id}" ${attrs}>${content}</button>`:`<span ${attrs}>${content}</span>`;
 }).join('');
 const next=levels.find(l=>l.status==='available');
 $('zombieStatus').textContent=next?'Level '+next.id+' freigeschaltet':'Alle Level geschafft';
}
$('zombieNodes').addEventListener('click',e=>{const b=e.target.closest('button[data-level]');if(b){const id=Number(b.dataset.level);if(id===progress.completed+1)$('zombieStatus').textContent='Level '+id+' freigeschaltet';}});
render();
