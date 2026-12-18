// Story saves are independent from free-play records; the schema survives releases.
export const STORY_SAVE_KEY='squirrel-splash-story-v1';
export const MISSIONS=Object.freeze({
 1:Object.freeze({id:1,world:0,acorns:50,jumps:0}),
 2:Object.freeze({id:2,world:0,acorns:100,jumps:3})
});
export function createStoryProgress(storage){
 let scores={};
 try{
  const saved=JSON.parse(storage?.getItem(STORY_SAVE_KEY)||'{}');
  for(let id=1;MISSIONS[id]&&Number.isSafeInteger(saved?.scores?.[id])&&saved.scores[id]>=0;id++)scores[id]=saved.scores[id];
 }catch{}
 const completed=()=>Object.keys(scores).length;
 const canStart=id=>Number.isInteger(id)&&Boolean(MISSIONS[id])&&id<=completed()+1;
 function complete(id,{acorns,jumps,score}){
  const m=MISSIONS[id];
  if(!canStart(id)||!Number.isSafeInteger(acorns)||!Number.isSafeInteger(jumps)||acorns<m.acorns||jumps<m.jumps||!Number.isSafeInteger(score)||score<0)return false;
  scores[id]=Math.max(scores[id]??0,score);
  try{storage?.setItem(STORY_SAVE_KEY,JSON.stringify({scores}))}catch{}
  return true;
 }
 return {get completed(){return completed()},best:id=>scores[id]??null,canStart,complete};
}
