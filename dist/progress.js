import {won} from './trail.js';
export const COMPLETED='sammy-waldlauf.completed.1';
export function forestStorage(){
  for(const name of ['localStorage','sessionStorage']){
    try{
      const store=globalThis[name];
      if(store){store.getItem(COMPLETED);return store}
    }catch{}
  }
}
export function createForestProgress(storage){
  let done=false;
  try{done=storage?.getItem(COMPLETED)==='won'}catch{}
  function complete(id,result){
    if(id!==0||!won(result))return false;
    done=true;
    try{storage?.setItem(COMPLETED,'won')}catch{}
    return true
  }
  return {get completed(){return Number(done)},isDone:id=>id===0&&done,canStart:id=>id===0,complete}
}
