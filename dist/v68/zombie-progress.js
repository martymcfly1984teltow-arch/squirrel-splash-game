// Acorn-only completions predate the ten-piece collection. Keep their record intact.
import {won} from './waldlauf/level0/trail.js';
const key='squirrel-splash-waldlauf-level0-v2';
export function forestStorage(){
  for(const name of ['localStorage','sessionStorage']){
    try{
      const store=globalThis[name];
      if(store){store.getItem(key);return store}
    }catch{}
  }
}
export function zombieLevels(isDone){
  return [{id:0,status:isDone?.(0)?'completed':'available'}]
}
export function createZombieProgress(storage){
  let done=false;
  try{done=storage?.getItem(key)==='won'}catch{}
  function complete(id,result){
    if(id!==0||!won(result))return false;
    done=true;
    try{storage?.setItem(key,'won')}catch{}
    return true
  }
  return {get completed(){return Number(done)},isDone:id=>id===0&&done,canStart:id=>id===0,complete}
}
