// Four original prerecorded instrumental loops, controlled by Web Audio.
// No track plays until the game has unlocked audio from a user gesture.
// One playing source + one fading source; lazy decode and crossfade on worlds.
export const TRACKS=['keys','miami','everglades','sunset'];
const KEY='squirrel-splash-music';
export function createSoundtrack({ctx,master,storage,fetcher=globalThis.fetch}={}){
 let enabled=true;try{enabled=storage?.getItem(KEY)!=='off'}catch{}
 const buffers=new Map(),fetches=new Map();
 let wanted=0,active=false,current=null,generation=0,failed=false,rate=1;
 function load(index){
  if(buffers.has(index))return Promise.resolve(buffers.get(index));
  if(fetches.has(index))return fetches.get(index);
  if(!ctx?.decodeAudioData||typeof fetcher!=='function')return Promise.resolve(null);
  const p=fetcher(new URL('music/'+TRACKS[index]+'.mp3',import.meta.url)).then(r=>r.ok?r.arrayBuffer():null)
   .then(b=>b?ctx.decodeAudioData(b):null).then(b=>{if(b)buffers.set(index,b);return b}).catch(()=>null);
  fetches.set(index,p);return p;
 }
 function gainTo(node,value,duration=.24){
  try{const p=node.gain,t=ctx.currentTime;p.cancelScheduledValues?.(t);p.setTargetAtTime(value,t,duration)}catch{node.gain.value=value}
 }
 function fadeOut(v){
  if(!v)return;gainTo(v.gain,0,.16);
  try{v.source.stop(ctx.currentTime+.85)}catch{}
 }
 function begin(index){
  if(failed||!master||!ctx||!active||!enabled)return;
  if(current?.index===index){gainTo(current.gain,.20);return}
  const serial=++generation;
  load(index).then(buffer=>{
   if(!buffer||serial!==generation||!active||!enabled||wanted!==index||current?.index===index)return;
   try{
    const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=buffer;source.loop=true;gain.gain.value=0;
    source.connect(gain);gain.connect(master);source.onended=()=>{try{source.disconnect();gain.disconnect()}catch{}};
    if(source.playbackRate)source.playbackRate.value=rate;
    source.start();gainTo(gain,.20,.25);fadeOut(current);current={index,source,gain};
   }catch{failed=true}
  });
  if(index<3)void load(index+1);
 }
 function update(stage=1,playing=false,tempo=1){
  if(rate!==tempo){
   rate=tempo;
   const p=current?.source.playbackRate;
   if(p?.setTargetAtTime)p.setTargetAtTime(rate,ctx.currentTime,.12);
   else if(p)p.value=rate;
  }
  const next=Math.min(3,Math.max(0,Math.floor(stage||1)-1));
  const changed=next!==wanted,was=active;wanted=next;active=Boolean(playing);
  if(!active||!enabled){if(was||changed){generation++;fadeOut(current);current=null}return}
  if(changed||!was)begin(next);
 }
 function setEnabled(on){
  enabled=Boolean(on);try{storage?.setItem(KEY,enabled?'on':'off')}catch{}
  if(enabled&&active)begin(wanted);else{generation++;fadeOut(current);current=null}
  return enabled;
 }
 if(enabled)void load(0);
 return {update,setEnabled,get enabled(){return enabled},get currentTrack(){return current?.index??-1}};
}
