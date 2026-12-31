import {createSoundtrack} from './soundtrack.js';
// Original procedural arcade sound. Nothing is downloaded or played before
// a user gesture. Audio errors and unsupported devices never stop gameplay.
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const PREF='squirrel-splash-sound';
function readPref(storage){try{return storage?.getItem(PREF)!=='off'}catch{return true}}
export function createGameAudio({Context=globalThis.AudioContext||globalThis.webkitAudioContext,storage}={}){
 let enabled=readPref(storage),ctx=null,master=null,engine=null,noise=null,liveVoices=0,ambienceActive=false,cheer=null,music=null,musicEnabled=true;
 try{musicEnabled=storage?.getItem('squirrel-splash-music')!=='off'}catch{}
 function prepareCheer(){const c=ctx;
 const cheerBytes=typeof fetch==='function'?fetch(new URL('../v54/sammy-yippie.wav',import.meta.url)).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null):Promise.resolve(null);
 cheerBytes.then(bytes=>{
  if(bytes&&c?.decodeAudioData)return c.decodeAudioData(bytes.slice(0));
 }).then(buffer=>{if(buffer&&ctx===c)cheer=buffer}).catch(()=>{});}
 function playCheer(){
  if(!allowed()||!cheer)return;
  try{const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=cheer;gain.gain.value=.62;
   source.connect(gain);gain.connect(master);liveVoices++;
   source.onended=()=>{try{source.disconnect();gain.disconnect()}catch{}liveVoices=Math.max(0,liveVoices-1)};
   source.start(ctx.currentTime+.035);
  }catch{}
 }
 function param(p,value,time=.07){if(!p||!ctx)return;try{p.setTargetAtTime(value,ctx.currentTime,time)}catch{p.value=value}}
 function connectNoise(buffer,filterType,freq,gain){
  const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),volume=ctx.createGain();
  source.buffer=buffer;source.loop=true;filter.type=filterType;filter.frequency.value=freq;volume.gain.value=0;
  source.connect(filter);filter.connect(volume);volume.connect(master);source.start();
  return {source,filter,volume,target:gain};
 }
 function setup(){
  if(!Context)return false;
  try{
   ctx=new Context();
   master=ctx.createGain();master.gain.value=enabled?.52:0;
   const safety=ctx.createDynamicsCompressor();safety.threshold.value=-16;safety.knee.value=18;safety.ratio.value=5;safety.attack.value=.006;safety.release.value=.12;
   master.connect(safety);safety.connect(ctx.destination);
   noise=ctx.createBuffer(1,Math.floor(ctx.sampleRate*1.6),ctx.sampleRate);
   const data=noise.getChannelData(0);let seed=92,smooth=0;
   for(let i=0;i<data.length;i++){seed=(Math.imul(seed,1664525)+1013904223)|0;const r=(seed>>>0)/2147483648-1;smooth=.28*smooth+.72*r;data[i]=smooth*.63}
   const vol=ctx.createGain(),filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=520;vol.gain.value=0;filter.Q.value=.7;
   const low=ctx.createOscillator(),high=ctx.createOscillator(),sub=ctx.createOscillator(),highVol=ctx.createGain(),subVol=ctx.createGain();
   low.type='sawtooth';low.frequency.value=52;high.type='triangle';high.frequency.value=104;sub.type='sine';sub.frequency.value=26;highVol.gain.value=.28;subVol.gain.value=.36;
   low.connect(filter);high.connect(highVol);highVol.connect(filter);sub.connect(subVol);subVol.connect(filter);filter.connect(vol);vol.connect(master);
   low.start();high.start();sub.start();
   const water=connectNoise(noise,'bandpass',720,.17);water.filter.Q.value=.55;
   const jet=connectNoise(noise,'highpass',240,.14);
   engine={low,high,sub,filter,vol,water,jet};prepareCheer();music=createSoundtrack({ctx,master,storage});music.setEnabled(musicEnabled);
   return true;
  }catch{ctx=null;master=null;engine=null;return false}
 }
 function unlock(){
  if(!enabled)return false;
  if(!ctx&&!setup())return false;
  try{if(ctx.state!=='running')Promise.resolve(ctx.resume()).catch(()=>{});return true}catch{return false}
 }
 function setEnabled(on){
  enabled=Boolean(on);try{storage?.setItem(PREF,enabled?'on':'off')}catch{}
  if(enabled)unlock();if(master)param(master.gain,enabled?.52:0,.025);if(!enabled)music?.update(1,false);
  return enabled;
 }
 function drive({active=false,boost=0,air=0,steer=0,stage=1,tempo=1}={}){
  ambienceActive=Boolean(active);music?.update(stage,active&&enabled,tempo);
  if(!ctx||!engine)return;
  const b=clamp(boost,0,1),a=clamp(air,0,1),s=clamp(Math.abs(steer),0,1);
  param(engine.low.frequency,49+33*b+13*a+4*s);param(engine.high.frequency,2*(49+33*b+13*a+4*s));param(engine.sub.frequency,(49+33*b+13*a+4*s)*.5);
  param(engine.filter.frequency,470+630*b+180*a);param(engine.vol.gain,active?.16+.085*b:0);
  param(engine.water.filter.frequency,650+900*b+190*s);param(engine.water.volume.gain,active?(.13+.085*b)*(1-.9*a):0);
  param(engine.jet.volume.gain,active?(.032+.14*b)*(1-.6*a):0);
 }
 function allowed(){return enabled&&ctx?.state==='running'&&master&&liveVoices<20}
 function tone(f0,f1,duration,volume,type='sine',delay=0){
  if(!allowed())return;
  try{
   const t=ctx.currentTime+delay,osc=ctx.createOscillator(),gain=ctx.createGain();osc.type=type;
   osc.frequency.setValueAtTime(Math.max(24,f0),t);osc.frequency.exponentialRampToValueAtTime(Math.max(24,f1),t+duration);
   gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(Math.max(.0002,volume),t+.009);gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
   osc.connect(gain);gain.connect(master);liveVoices++;
   osc.onended=()=>{try{osc.disconnect();gain.disconnect()}catch{}liveVoices=Math.max(0,liveVoices-1)};
   osc.start(t);osc.stop(t+duration+.012);
  }catch{}
 }
 function burst(freq,duration,volume,type='lowpass',delay=0){
  if(!allowed()||!noise)return;
  try{
   const t=ctx.currentTime+delay,source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
   source.buffer=noise;filter.type=type;filter.Q.value=.65;filter.frequency.setValueAtTime(freq,t);filter.frequency.exponentialRampToValueAtTime(Math.max(40,freq*.34),t+duration);
   gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(volume,t+.008);gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
   source.connect(filter);filter.connect(gain);gain.connect(master);liveVoices++;
   source.onended=()=>{try{source.disconnect();filter.disconnect();gain.disconnect()}catch{}liveVoices=Math.max(0,liveVoices-1)};
   source.start(t,Math.random()*.6);source.stop(t+duration+.012);
  }catch{}
 }
 function event(name,value=1){
  if(!allowed())return;
  if(name==='acorn'){const pitch=value>=10?760:value>=5?640:510;tone(pitch,pitch*1.30,.10,.16,'triangle');tone(pitch*1.48,pitch*1.62,.12,.10,'sine',.045)}
  else if(name==='eagleCall'){tone(1100,1560,.22,.07);tone(1470,870,.31,.08,'sine',.17)}
  else if(name==='eagleAlert'){tone(880,820,.14,.15,'triangle');tone(1100,1020,.14,.14,'triangle',.17)}
  else if(name==='eagle'){burst(960,.28,.20,'lowpass');tone(210,60,.25,.19,'triangle')}
  else if(name==='rainbow'){for(const [i,n] of [523,659,784,1047].entries())tone(n,n*1.03,.22,.11,'sine',i*.053)}
  else if(name==='refill'){tone(659,659,.16,.12);tone(988,988,.22,.10,'sine',.10)}
  else if(name==='dodge'){burst(1950,.30,.1,'bandpass');tone(395,790,.19,.12)}
  else if(name==='skyRing'){tone(659,988,.22,.13);tone(988,1318,.20,.12,'triangle',.08)}
  else if(name==='skyTurbo'){burst(2400,.41,.13,'highpass');tone(330,830,.34,.082,'triangle');tone(1318,1568,.17,.064,'sine',.162)}
  else if(name==='thunder'){burst(380,.52,.24,'lowpass');tone(110,45,.4,.15,'triangle')}
  else if(name==='skyWin'){[523,659,784,1047,1318,1568].forEach((p,i)=>tone(p,p,.32,.13,'triangle',i*.068));burst(3500,.54,.12,'highpass')}
  else if(name==='captain'){burst(780,.67,.29);[147,196,247,294,392].forEach((p,i)=>tone(p*.9,p,.335,.164,'triangle',i*.123))}
  else if(name==='clack'){[0,.108].forEach(d=>{burst(2300,.092,.147,'bandpass',d);tone(460,129,.108,.13,'triangle',d)})}
  else if(name==='tide'){burst(1220,.38,.204,'lowpass');tone(160,63,.24,.14,'triangle')}
  else if(name==='breakClaw'){burst(920,.47,.23);[196,294,392,587].forEach((p,i)=>tone(p,p,.263,.123,'triangle',i*.084))}
  else if(name==='kingRise'){burst(630,.81,.21,'lowpass');[131,165,196,262].forEach((p,i)=>tone(p*.9,p,.32,.14,'triangle',i*.123))}
  else if(name==='bubbles'){burst(740,.45,.154,'bandpass');[318,398,477,579].forEach((p,i)=>tone(p,p*1.41,.138,.109,'sine',i*.117))}
  else if(name==='jawSnap'){burst(2200,.132,.215,'bandpass');tone(134,49,.189,.19,'triangle');burst(570,.23,.17,'lowpass',.075)}
  else if(name==='krakenRise'){burst(800,.7,.21,'lowpass');[165,247,330,311].forEach((p,i)=>tone(p*.83,p,.37,.135,'triangle',i*.15))}
  else if(name==='whirlpool'){burst(1400,.48,.15,'bandpass');tone(188,542,.42,.13);tone(485,715,.18,.1,'sine',.40)}
  else if(name==='slap'||name==='tentacle'){burst(1760,.32,.18,'bandpass');tone(185,59,.19,.16,'triangle')}
  else if(name==='bossStart'){burst(510,.65,.27,'lowpass');[147,196,220].forEach((p,i)=>tone(p,p*.96,.34,.16,'triangle',i*.18))}
  else if(name==='ammoWarn'){tone(570,880,.22,.11);tone(760,1140,.16,.11,'sine',.22)}
  else if(name==='fireWarn'){tone(260,171,.18,.18,'triangle');tone(255,158,.18,.18,'triangle',.23)}
  else if(name==='bossShot'){burst(1120,.27,.15,'bandpass');tone(220,100,.18,.14)}
  else if(name==='plop'){burst(1540,.16,.12,'bandpass');tone(260,105,.14,.12)}
  else if(name==='catapult'){tone(290,1160,.23,.17,'triangle');burst(2410,.22,.14,'highpass')}
  else if(name==='bossHit'){burst(720,.28,.2,'lowpass');tone(130,53,.28,.18);tone(440,660,.19,.15,'triangle',.14)}
  else if(name==='fireball'||name==='acornBomb'){burst(1100,.29,.2,'bandpass');tone(170,57,.22,.17,'triangle')}
  else if(name==='count'){tone(410,410,.13,.16,'triangle')}
  else if(name==='go'){tone(660,870,.18,.18,'triangle');tone(870,1150,.19,.12,'sine',.09)}
  else if(name==='boost'){burst(2200,.38,.16,'highpass');tone(95,240,.24,.14,'triangle')}
  else if(name==='launch'){burst(2000,.26,.12,'bandpass');tone(240,570,.23,.09,'triangle');playCheer()}
  else if(name==='loopSplash'){burst(640,.48,.21,'lowpass');burst(3100,.52,.16,'highpass',.075);tone(106,45,.24,.14,'sine')}
  else if(name==='land'){burst(1350,.38,.25,'bandpass');tone(145,80,.15,.13,'sine')}
  else if(name==='snake'){burst(4200,.32,.20,'highpass');tone(490,200,.14,.08,'sine')}
  else if(name==='alligator'){burst(630,.29,.19,'lowpass');tone(160,63,.24,.18,'triangle')}
  else if(name==='kraken'){burst(740,.44,.20,'bandpass');tone(115,43,.38,.20,'sine')}
  else if(name==='unlock'){[523,659,784,1047].forEach((p,i)=>tone(p,p,.22,.105,'triangle',i*.075))}
  else if(name==='shark'){burst(900,.26,.22,'lowpass');tone(220,75,.22,.19,'triangle')}
  else if(name==='tnt'){burst(2400,.12,.19,'highpass');burst(720,.32,.23,'lowpass');tone(160,47,.23,.19,'triangle');burst(1300,.12,.075,'bandpass',.075)}
  else if(name==='bonus'){[660,880,1100].forEach((p,i)=>tone(p,p*1.08,.15,.13,'triangle',i*.065))}
  else if(name==='stage'){[494,659,784].forEach((p,i)=>tone(p,p,.20,.12,'triangle',i*.11))}
  else if(name==='over'){[392,330,247].forEach((p,i)=>tone(p,p*.98,.31,.11,'triangle',i*.14))}
 }
 function setMusicEnabled(on){musicEnabled=Boolean(on);try{storage?.setItem('squirrel-splash-music',musicEnabled?'on':'off')}catch{}music?.setEnabled(musicEnabled);return musicEnabled}
 const api={unlock,setEnabled,drive,event,setMusicEnabled,get musicEnabled(){return musicEnabled},get enabled(){return enabled},get active(){return ambienceActive},get supported(){return Boolean(Context)}};
 return api;
}
