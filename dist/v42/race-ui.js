import {TRACK,HALF_WIDTH,LAPS,createRace,formatTime,readBest,saveBest} from './race-core.js';
import {createRaceRenderer} from './race-render.js';
import {createGameAudio} from './audio.js';
import {createProgress} from './progress.js';
const $=id=>document.getElementById(id);
let storage;try{storage=globalThis.localStorage}catch{}
const audio=createGameAudio({storage}),race=createRace();
const orientation=matchMedia('(orientation: portrait)');
let view=null,mode='menu',pending=false,frame=0,last=0,noticeUntil=0,goUntil=0,best=readBest(storage),renderedTime=-1,shownLap=0;
const pointers=new Map(),keys=new Set();let jumpPending=false;
function refreshBest(){$('menuBest').textContent=best===null?'–':formatTime(best);$('bestLine').textContent='BESTZEIT '+(best===null?'–':formatTime(best))}
refreshBest();
function input(){
 const held=id=>[...pointers.values()].includes(id)||keys.has(id);
 return {steer:Number(held('right'))-Number(held('left')),brake:held('brake'),boost:held('boost'),jump:held('jump')||jumpPending};
}
function syncHeld(){for(const id of ['left','right','brake','jump','boost'])$(id).classList.toggle('held',[...pointers.values()].includes(id)||keys.has(id))}
function clearInput(){pointers.clear();keys.clear();jumpPending=false;syncHeld()}
for(const id of ['left','right','brake','jump','boost']){
 const button=$(id);
 button.addEventListener('pointerdown',e=>{if(mode!=='game'||race.state.phase!=='racing')return;e.preventDefault();audio.unlock();pointers.set(e.pointerId,id);if(id==='jump')jumpPending=true;try{button.setPointerCapture(e.pointerId)}catch{}syncHeld()});
 for(const type of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(type,e=>{if(pointers.get(e.pointerId)===id){pointers.delete(e.pointerId);syncHeld()}});
}
const keyMap={ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right',ArrowDown:'brake',s:'brake',' ':'jump',j:'jump',Shift:'boost',ArrowUp:'boost',w:'boost'};
addEventListener('keydown',e=>{if(e.key==='Escape'&&mode==='game'){e.preventDefault();race.state.phase==='paused'?resume():pause();return}const id=keyMap[e.key];if(id&&mode==='game'&&race.state.phase==='racing'){e.preventDefault();if(id==='jump'&&!e.repeat)jumpPending=true;keys.add(id);syncHeld()}});
addEventListener('keyup',e=>{const id=keyMap[e.key];if(id){keys.delete(id);syncHeld()}});
addEventListener('blur',()=>{clearInput();if(mode==='game'&&['racing','countdown'].includes(race.state.phase))pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='game'&&['racing','countdown'].includes(race.state.phase))pause()});
const show=(id,on)=>$(id).classList.toggle('hidden',!on);
function soundLabel(){$('sound').textContent=audio.enabled?'TON AN':'TON AUS';$('sound').setAttribute('aria-pressed',String(audio.enabled));$('sound').disabled=!audio.supported}
soundLabel();
$('sound').addEventListener('click',()=>{audio.setEnabled(!audio.enabled);soundLabel()});
function notice(text){$('notice').textContent=text;$('notice').classList.add('show');noticeUntil=performance.now()+1400}
function stopFrame(){if(frame)cancelAnimationFrame(frame);frame=0;last=0}
function closeLayers(){for(const id of ['rotate','pauseLayer','finish','error'])show(id,false)}
function menu(){
 mode='menu';pending=false;stopFrame();clearInput();audio.drive({active:false});closeLayers();show('game',false);show('raceMenu',true);refreshBest();
}
function requestTraining(){
 audio.unlock();if(!orientation.matches){closeLayers();pending=true;show('rotate',true);return}startTraining();
}
function startTraining(){
 if(!orientation.matches){pending=true;show('rotate',true);return}
 closeLayers();clearInput();show('raceMenu',false);show('game',true);mode='game';pending=false;
 try{if(!view){const skin=createProgress(storage,0).snapshot.selected;view=createRaceRenderer($('viewport'),{skin})}view.resize()}
 catch(e){mode='error';show('error',true);console.warn('Race renderer unavailable',e);return}
 race.reset();view.reset();last=0;renderedTime=-1;shownLap=0;goUntil=0;noticeUntil=0;$('notice').classList.remove('show');$('countdown').textContent='3';show('startHint',true);audio.unlock();audio.event('count');audio.drive({active:false});refreshBest();stopFrame();frame=requestAnimationFrame(loop);
}
function pause(){
 if(mode!=='game'||!['countdown','racing'].includes(race.state.phase))return;
 race.pause();clearInput();audio.drive({active:false});$('pauseTime').textContent='Runde '+race.state.lap+' / '+LAPS+' · '+formatTime(race.state.time);
 show('pauseLayer',true);
}
function resume(){
 if(mode!=='game'||race.state.phase!=='paused'||!orientation.matches)return;
 show('pauseLayer',false);clearInput();audio.unlock();race.resume();last=0;
}
function orientationChange(){
 if(!orientation.matches&&mode==='game'){
  if(['racing','countdown'].includes(race.state.phase))pause();
  if(race.state.phase!=='finished'){show('rotate',true);show('pauseLayer',false)}
 }else if(orientation.matches){
  show('rotate',false);
  if(pending){startTraining();return}
  if(mode==='game'&&race.state.phase==='paused')show('pauseLayer',true);
 }
 if(mode==='game'&&view)view.resize();
}
orientation.addEventListener?.('change',orientationChange);
addEventListener('resize',()=>{if(mode==='game'&&view)view.resize();orientationChange()});
$('training').addEventListener('click',requestTraining);
for(const id of ['rotateBack','backRace','finishBack','errorBack'])$(id).addEventListener('click',menu);
$('pause').addEventListener('click',pause);$('resume').addEventListener('click',resume);
for(const id of ['restart','retry'])$(id).addEventListener('click',requestTraining);
function finish(){
 const s=race.state,old=best;const newRecord=best===null||s.time<best;
 best=saveBest(storage,s.time);if(old!==null)best=Math.min(old,best??s.time);clearInput();audio.drive({active:false});audio.event('unlock');
 $('finalTime').textContent=formatTime(s.time);$('recordNote').textContent=newRecord?'NEUE BESTZEIT!':'Bestzeit: '+formatTime(best);
 $('splits').replaceChildren(...s.splits.map((sec,i)=>{const a=document.createElement('span'),b=document.createElement('b');a.textContent='RUNDE '+(i+1);b.textContent=formatTime(sec);a.appendChild(b);return a}));
 show('finish',true);refreshBest();
}
const map=$('minimap'),ctx=map.getContext('2d');
const bounds=TRACK.bounds,pad=14,scale=Math.min((map.width-2*pad)/(bounds.maxX-bounds.minX),(map.height-2*pad)/(bounds.maxZ-bounds.minZ));
const xy=(x,z)=>[map.width/2+(x-(bounds.minX+bounds.maxX)/2)*scale,map.height/2+(z-(bounds.minZ+bounds.maxZ)/2)*scale];
function drawMap(){
 if(!ctx)return;ctx.clearRect(0,0,map.width,map.height);
 ctx.strokeStyle='#d1f6ed';ctx.lineWidth=7;ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();
 TRACK.samples.forEach((p,i)=>{const [x,y]=xy(p.x,p.z);if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y)});ctx.closePath();ctx.stroke();
 ctx.strokeStyle='#347f91';ctx.lineWidth=3.5;ctx.stroke();
 const p=TRACK.pose(0),[sx,sy]=xy(p.x,p.z);ctx.fillStyle='#ffefcb';ctx.fillRect(sx-3,sy-3,6,6);
 const car=race.position(),[x,y]=xy(car.x,car.z);ctx.beginPath();ctx.arc(x,y,5.5,0,Math.PI*2);ctx.fillStyle='#ffcb48';ctx.fill();ctx.strokeStyle='#15394b';ctx.lineWidth=1.5;ctx.stroke();
}
function hud(now){
 const s=race.state;if(shownLap!==s.lap){$('lap').innerHTML=s.lap+'<small>/3</small>';shownLap=s.lap;}$('time').textContent=formatTime(s.time);$('speed').textContent=Math.round(s.speed*2.9);$('boostFill').style.width=s.energy+'%';$('jump').classList.toggle('drift-ready',s.driftWindow>0||s.drift);
 $('speedFx').style.setProperty('--boost',s.boost?'.85':'0');
 if(s.phase==='countdown')$('countdown').textContent=Math.max(1,Math.ceil(s.countdown));else $('countdown').textContent=now<goUntil?'LOS!':'';
 if(s.time>7)show('startHint',false);
 if(now>noticeUntil)$('notice').classList.remove('show');
 if(now-renderedTime>90){drawMap();renderedTime=now}
}
function loop(now){
 if(mode!=='game'){frame=0;return}
 const dt=last?Math.min(.25,(now-last)/1000):0;last=now;
 if(!orientation.matches&&['racing','countdown'].includes(race.state.phase))orientationChange();
 const active=['racing','countdown'].includes(race.state.phase)&&orientation.matches;
 if(active&&dt>0){race.advance(dt,input());jumpPending=false;}
 for(const e of race.drainEvents()){
  view.event(e);
  if(e.type==='count')audio.event('count');
  else if(e.type==='go'){audio.event('go');goUntil=now+780}
  else if(e.type==='hit'){audio.event(e.hazard);notice('TEMPO REDUZIERT')}
  else if(e.type==='boost')audio.event('boost');
  else if(e.type==='hop')audio.event('land');
  else if(e.type==='drift')notice('DRIFT!');
  else if(e.type==='launch'){audio.event('launch');notice('SPRUNGBOOST!')}
  else if(e.type==='land')audio.event('land');
  else if(e.type==='lap'){audio.event('stage');notice(e.lap===LAPS?'LETZTE RUNDE!':'RUNDE '+e.lap+' / 3')}
  else if(e.type==='finish')finish();
 }
 const running=race.state.phase==='racing'&&orientation.matches;
 audio.drive({active:running&&race.state.speed>1,boost:race.state.boost?1:race.state.speed/90,air:race.position().y/2.65,steer:race.state.steer,stage:1});
 if(active||race.state.phase==='finished'&&dt>0)view.draw(race,dt,active);
 hud(now);
 if(race.state.phase==='finished'){frame=0;return}
 frame=requestAnimationFrame(loop);
}
