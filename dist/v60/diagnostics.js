// Opt-in local measurements. Timestamps come from the browser, before
// simulation step splitting. Never infer a device's refresh rate or GPU load.
export function createCounter(){
 let previous,elapsed,count,windowMs,windowCount,worst,slow,fps;
 function reset(){
  elapsed=count=worst=slow=0;pause();fps=null;
 }
 function pause(){previous=null;windowMs=windowCount=0}
 function frame(now){
  const dt=previous===null?0:now-previous;previous=now;
  if(!(dt>0))return false;
  count++;windowCount++;elapsed+=dt;windowMs+=dt;
  if(dt>34)slow++;
  worst=Math.max(worst,dt);
  if(windowMs<500)return false;
  fps=Math.round(1000*windowCount/windowMs);
  windowMs=windowCount=0;return true;
 }
 function read(){return {fps,seconds:elapsed/1000,average:elapsed?Math.round(count*1000/elapsed):null,slow,worst:Math.round(worst)}}
 reset();return {reset,pause,frame,read};
}
export function createMeter(){
 const run=createCounter(),sky=createCounter(),prism=createCounter();
 const badge=document.createElement('button'),sheet=document.createElement('dialog');
 badge.textContent='FPS · –';badge.type='button';
 badge.setAttribute('aria-label','Leistungsbericht öffnen');
 badge.style.cssText='position:fixed;z-index:28;bottom:max(8px,env(safe-area-inset-bottom));right:max(8px,env(safe-area-inset-right));padding:8px 11px;min-height:36px;border-radius:20px;background:#092d47ed;color:#85ffef;font:700 13px system-ui;font-variant-numeric:tabular-nums';
 sheet.style.cssText='background:#072945;color:#e8faff;border:1px solid #90defd;border-radius:20px;width:min(92vw,355px);padding:17px;font:500 14px/1.35 system-ui;touch-action:pan-y;max-height:88vh;overflow:auto';
 sheet.setAttribute('aria-label','Leistungsbericht');
 sheet.innerHTML='<strong style="font-size:18px">Squirrel Splash · V60</strong><p style="margin:5px 0 10px">Die Messwerte bleiben auf diesem Gerät.</p><textarea aria-label="Messwerte" readonly style="display:block;touch-action:pan-y;user-select:text;-webkit-user-select:text;width:100%;height:min(38vh,235px);border:0;border-radius:10px;padding:10px;color:#dcfffa;background:#021e34;resize:none;font:14px/1.4 system-ui"></textarea><div style="display:flex;gap:8px;margin-top:12px"><button type="button" style="flex:1;padding:11px 6px;border-radius:13px;font:700 14px system-ui">Kopieren</button><button type="button" style="flex:1;padding:11px 6px;border-radius:13px;font:700 14px system-ui">Schließen</button></div>';
 const [copy,close]=sheet.querySelectorAll('button'),area=sheet.querySelector('textarea');
 document.body.append(badge,sheet);
 let renderer,onOpen,problem='',lastError='',errors=0,draws=0,triangles=0,active=false;
 function pause(){run.pause();sky.pause();prism.pause();active=false}
 function note(kind){lastError=kind;errors++;badge.textContent=problem||'FPS · !'}
 function unavailable(){problem='Kein WebGL';note('3D-Start fehlgeschlagen')}
 function reset(){pause();run.reset();sky.reset();prism.reset();draws=triangles=0;badge.textContent=problem||'FPS · –'}
 function connect(r,open){
  renderer=r;onOpen=open;
  r.domElement.addEventListener('webglcontextlost',()=>{pause();problem='3D pausiert';note('3D-Kontext verloren')});
  r.domElement.addEventListener('webglcontextrestored',()=>{problem='';pause();badge.textContent='FPS · –'});
 }
 addEventListener('error',()=>{if(!problem)note('Skriptfehler')});
 addEventListener('unhandledrejection',()=>{if(!problem)note('Lade- oder Programmfehler')});
 document.addEventListener('visibilitychange',pause);
 function frame(now,playing,flying,rainbow=false){
  if(!playing||document.hidden||problem){if(active)pause();return}
  active=true;
  const refresh=run.frame(now);
  if(flying)sky.frame(now);else sky.pause();
  if(rainbow)prism.frame(now);else prism.pause();
  const scene=renderer.info.render;
  draws=scene.calls;triangles=scene.triangles;
  if(refresh)badge.textContent=run.read().fps+' FPS'+(errors?' · !':'');
 }
 function describe(name,counter){
  const m=counter.read();
  if(!m.seconds)return name+' · noch keine Messung';
  return name+' · '+m.seconds.toFixed(1)+' s\nØ '+m.average+' FPS · längstes Bild '+m.worst+' ms\nBilder über 34 ms · '+m.slow;
 }
 function report(){
  const gl=renderer?.domElement;
  return ['Squirrel Splash V60',problem||(gl?'WebGL · '+gl.width+' × '+gl.height+' px':'3D-Start'),
   describe('Lauf',run),describe('Regenbogen-Boost',prism),describe('Raketenflug',sky),
   draws?'Letztes Spielbild · '+draws+' Zeichenaufrufe · '+triangles+' Dreiecke':'',
   'Fehler · '+errors+(lastError?' · '+lastError:'')].filter(Boolean).join('\n');
 }
 badge.onclick=()=>{
  onOpen?.();pause();area.value=report();copy.textContent='Kopieren';sheet.showModal();close.focus();
 };
 copy.onclick=async()=>{
  try{await navigator.clipboard.writeText(area.value);copy.textContent='Kopiert!'}
  catch{area.focus();area.select();copy.textContent='Text markiert'}
 };
 close.onclick=()=>sheet.close();
 sheet.addEventListener('keydown',e=>e.stopPropagation());
 return {reset,connect,unavailable,frame,report};
}
