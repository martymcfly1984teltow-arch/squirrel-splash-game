// Independent survival campaign, with no playable missions defined yet.
// A future mission must supply an explicit success validator before advancing.
export const ZOMBIE_SAVE_KEY='squirrel-splash-zombie-progress-v1';
export const ZOMBIE_MISSIONS=Object.freeze({});
export const ZOMBIE_WORLD=Object.freeze({id:'dark-forest',name:'Dunkler Wald',image:'../v54/zombie-maps/dunkler-wald.webp',route:Object.freeze([
 [45,91],[48,82],[59,73],[51,64],[33,55],[48,46],[63,37],[41,28],[53,19],[53,10]
].map(Object.freeze))});
export function zombieLevels(completed=0){
 const n=Number.isFinite(completed)?Math.max(0,Math.min(10,Math.floor(completed))):0;
 return ZOMBIE_WORLD.route.map(([x,y],i)=>({id:i+1,x,y,status:i<n?'completed':i===n?'available':'locked'}));
}
export function zombieRoute(levels){
 return levels.map((p,i)=>{if(!i)return `M ${p.x} ${p.y}`;const a=levels[i-1],m=(a.y+p.y)/2;return `C ${a.x} ${m}, ${p.x} ${m}, ${p.x} ${p.y}`}).join(' ');
}
export function createZombieProgress(storage,missions=ZOMBIE_MISSIONS){
 let done=0;
 try{const saved=JSON.parse(storage?.getItem(ZOMBIE_SAVE_KEY)||'null');
 if(saved&&saved.schema===1&&Number.isInteger(saved.completed)&&saved.completed>=0&&saved.completed<=10){
  while(done<saved.completed&&typeof missions[done+1]?.isSuccess==='function')done++;
 }}catch{}
 function canStart(id){return Number.isInteger(id)&&id>=1&&id<=10&&id<=done+1&&typeof missions[id]?.isSuccess==='function'}
 function complete(id,result){
  if(!canStart(id))return false;
  try{if(missions[id].isSuccess(result)!==true)return false}catch{return false}
  if(id===done+1){done=id;try{storage?.setItem(ZOMBIE_SAVE_KEY,JSON.stringify({schema:1,completed:done}))}catch{}}
  return true;
 }
 return {get completed(){return done},canStart,complete};
}
