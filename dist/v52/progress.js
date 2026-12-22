// Device-local progression only. No account, external requests or gameplay
// advantage. Record mutations are independently persisted and never replayed
// on restart/restore. Invalid/unavailable storage is harmless.
const KEY='squirrel-splash-progress-v31';
const fields=['rounds','acorns','silver','gold','jumps','bestScore','bestTime','bestStreak','bestStage'];
const number=v=>Number.isFinite(Number(v))?Math.max(0,Math.min(1e9,Math.floor(Number(v)))):0;
export const SKINS=Object.freeze([
 {id:'sunny',name:'Sunny Splash',description:'Original · Koralle & Gold',a:0xd94e33,b:0xbd2826,c:0xf6b41a,d:0xffcd48,field:null,target:0,goal:'Verfügbar'},
 {id:'lagoon',name:'Lagoon Racer',description:'Türkis & Perlmutt',a:0x079a9a,b:0x08717b,c:0xbcecff,d:0xe9f9ff,field:'acorns',target:25,goal:'25 Eicheln sammeln'},
 {id:'sunrise',name:'Sunrise GT',description:'Orange & Mitternachtsblau',a:0xf99621,b:0xcf5614,c:0x233d72,d:0x354e93,field:'jumps',target:5,goal:'5 sichere Sprünge landen'},
 {id:'midnight',name:'Midnight Pearl',description:'Violett & Roségold',a:0x5450a8,b:0x292a66,c:0xf0af86,d:0xffd5a5,field:'bestTime',target:180,goal:'180 Sekunden in einer Runde'}
]);
export function createProgress(storage,legacyBest=0){
 let saved={};try{saved=JSON.parse(storage?.getItem(KEY)||'{}')||{}}catch{}
 const data=Object.fromEntries(fields.map(k=>[k,number(saved[k])]));
 data.bestScore=Math.max(data.bestScore,number(legacyBest));
 data.selected=SKINS.some(s=>s.id===saved.selected)?saved.selected:'sunny';
 const isUnlocked=id=>{const s=SKINS.find(s=>s.id===id);return Boolean(s&&(!s.field||data[s.field]>=s.target))};
 if(!isUnlocked(data.selected))data.selected='sunny';
 let dirty=true,unlocked=new Set(SKINS.filter(s=>isUnlocked(s.id)).map(s=>s.id));
 function save(){if(!dirty)return;try{storage?.setItem(KEY,JSON.stringify(data));dirty=false}catch{}}
 function change(fn){fn();dirty=true;const entries=SKINS.filter(s=>isUnlocked(s.id)&&!unlocked.has(s.id));for(const s of entries)unlocked.add(s.id);return entries}
 function begin(){const out=change(()=>data.rounds++);save();return out}
 function acorn(tier,count=1){const out=change(()=>{data.acorns+=count;if(tier==='silver')data.silver+=count;if(tier==='gold')data.gold+=count});save();return out}
 function jump(){const out=change(()=>data.jumps++);save();return out}
 function observe({score=0,elapsed=0,streak=0,stage=1}={}){
  const values={bestScore:number(score),bestTime:number(elapsed),bestStreak:number(streak),bestStage:Math.min(4,number(stage))};
  const updates=Object.keys(values).filter(k=>values[k]>data[k]);
  if(!updates.length)return [];
  const out=change(()=>{for(const k of updates)data[k]=values[k]});return out;
 }
 function select(id){if(!isUnlocked(id))return false;change(()=>data.selected=id);save();return true}
 const status=()=>SKINS.map(s=>({...s,unlocked:isUnlocked(s.id),selected:s.id===data.selected,current:s.field?Math.min(data[s.field],s.target):0}));
 return {begin,acorn,jump,observe,select,save,status,get snapshot(){return {...data}}};
}
