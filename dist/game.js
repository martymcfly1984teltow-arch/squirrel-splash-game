import * as Photos from './photos.js';
import * as Valley from './valley.js';
import * as Guide from './valley-guide.js';
import * as Backup from './backup.js';
import * as Zwille from './zwille.js';
import * as Atlas from './field-guide.js';
import {readPad,thumb,slideAim,jumpDrag,reachBranch} from './controls.js';
import * as Trail from './trail.js';
import {Scene} from './forest3d.js';
import {createForestProgress,forestStorage} from './progress.js';
(()=>{
 const nodes=Object.create(null),$=id=>nodes[id]??=document.getElementById(id);
 const viewport=window.portraitView;
 const blocked=()=>viewport?.blocked||document.hidden||Scene.recovering;
 let closeGallery=null,fromCollection=false;
 $('retryGraphics').onclick=()=>location.reload();
 let previousSave,previousBook,progress=-1,nextHud=0,loadLabel=-1;
 const stage=$('stage'),sheet=$('sheet'),tools=$('tools');
 const storage=forestStorage();
 let campaign=createForestProgress(storage),candidate=null;
 const key='sammy-waldlauf.sound';
 const get=()=>{try{return storage?.getItem(key)??'on'}catch{return 'on'}};
 const put=(_,value)=>{try{storage?.setItem(key,value)}catch{}};
 let save=Trail.load(storage),mode='title',state=null,loaded=false,error=false,requested=false;
 let keepsake=save?.hammer===true,hasAxe=save?.axe===true;
 let book=Trail.readNest(storage),pet=null,orbitFinger=null,sighting=null,turnFinger=null,padAimLock=false;
 // Old saves already contain the IDs of any gold acorns in this round.
 for(const id of save?.found||[]){
   const o=Trail.finds[id];if(o?.kind==='gold')book.gold|=1<<o.tree
 }
 if(save?.album){
   book.items|=save.album.items;book.gold|=save.album.gold;
   // A previous write may have stopped between the nest and trail keys.
   book=Trail.archive({...book,fernStar:book.fernStar||save.album.fernStar,valley:(book.valley||0)|(save.album.valley||0),gems:(book.gems||0)|(save.album.gems||0),pantry:Math.max(book.pantry,save.album.pantry),delivered:(book.delivered||0)|(save.album.delivered||0),
     timber:(book.timber||0)|(save.album.timber||0),timberCount:Math.max(book.timberCount||0,save.album.timberCount||0),
     plan:book.plan||save.album.plan,kit:(book.kit||0)|(save.album.kit||0),sling:book.sling||save.album.sling,
     built:book.built||save.album.built,cargo:book.cargo||save.album.cargo})
 }
 const keepBook=()=>{
   book=Trail.remember(state);
   const encoded=JSON.stringify(book);
   if(encoded===previousBook)return;
   try{storage?.setItem(Trail.NEST,encoded);previousBook=encoded}catch{}
 };
 try{
   keepsake ||= storage?.getItem(Trail.HAMMER)==='found';
   hasAxe ||= storage?.getItem(Trail.AXE)==='found'
 }catch{}
 const toolNote=()=>(hasAxe?'<p class="keepsake"><i class="axe" aria-hidden="true"></i>Kleine Axt im Rucksack</p>':'')+
   (keepsake?'<p class="keepsake"><i aria-hidden="true"></i>Kleiner Hammer im Rucksack</p>':'')+Trail.timberNote(book);
 let routeOrigin='play',photoDrag=null,photoOrigin=null;
 let last=0,wall=0,nextDrip=0,stepClock=0,expiry=0,notice='',acc=0,redraw=true,nextSave=0;
 const keys=new Set(),stick=$('stick'),knob=$('knob'),act=$('act');
 let finger=null,lastStickTap=-1,held=null,chargingId=null,jumpStart=null,onwardPress=null,ax=0,az=0,pad=readPad(null),padIndex=null;
 let audio=null,bus,wind,noise,creek,waterTone,roar,creekPan,grove,foliage,nextWater=0,enabled=get()==='on';
 function directSound(node,pan){
   if(!pan||!audio.createStereoPanner){node.connect(bus);return}
   const side=audio.createStereoPanner();
   side.pan.value=Trail.clamp(pan,-1,1);node.connect(side);side.connect(bus)
 }
 function tone(freq,end,duration,vol,delay=0,wave='sine',pan=0){
   if(!enabled||!audio||audio.state!=='running')return;
   const o=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime+delay;
   o.type=wave;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(end,t+duration);
   gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(vol,t+.014);
   gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
   o.connect(gain);directSound(gain,pan);o.start(t);o.stop(t+duration+.01)
 }
 function rustle(vol=.05,delay=0,duration=.13,freq=826,pan=0){
   if(!enabled||!noise||audio.state!=='running')return;
   const o=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain(),t=audio.currentTime+delay;
   o.buffer=noise;filter.type='bandpass';filter.frequency.value=freq;filter.Q.value=.83;
   gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(vol,t+.016);
   gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
   o.connect(filter);filter.connect(gain);directSound(gain,pan);o.start(t,Math.random()*1.7,duration)
 }
 // Each surface has a low impact, a short scrape and a different decay.
 // The hind pair is heavier. Crouching softens both parts of the sound.
 const steps={
   earth:[118,64,836,.106],leaves:[105,64,1710,.152],mud:[89,48,610,.131],
   wood:[186,119,535,.096],bark:[146,91,995,.086],stone:[218,126,2070,.081],cave:[194,115,2330,.124]
 };
 function footSound(surface,front,landing=false){
   if(!enabled||!audio||audio.state!=='running')return;
   const [start,end,grain,duration]=steps[surface];
   const pressure=landing?1+4.4*Math.min(.235,state.plant):(state.duck?.42:.67+.089*Math.min(5,state.speed))*(front?.82:1);
   const variation=.95+.1*Math.random();
   tone(start*variation,end,duration,.016*pressure);
   rustle(.034*pressure,0,duration,grain*variation);
   if(surface==='leaves'||surface==='bark')rustle(.018*pressure,.036,.105,2580*variation);
   if(surface==='mud'||surface==='stone'||surface==='cave'){
     rustle(.025*pressure,.032,.126,3240*variation);
     if(surface==='cave')rustle(.013*pressure,.091,.18,1370)
   }
   if(!front&&surface==='wood'&&state.mode==='walk'&&!state.homeRun&&Math.abs(state.z-Trail.OVER)<Trail.HALF_DECK){
     const board=Math.floor((state.z-Trail.OVER+Trail.HALF_DECK)/.4);
     if(landing||board%3===1){
       tone(127*variation,79,.24,.009*pressure,.026,'triangle');
       rustle(.022*pressure,.044,.21,310*variation)
     }
   }
   if(landing)rustle(.025*pressure,.031,.18,455)
 }
 function ambience(){
   if(!audio)return;
   bus.gain.setTargetAtTime(enabled?1:0,audio.currentTime,.025);
   wind.gain.setTargetAtTime(mode==='play'?(grove?.004:.029)+(state?.sky.rain||0)*(state?.valley&&state.z>=102&&state.z<=126?0:state?.den?.013:.076):0,audio.currentTime,.22);
   if(grove){
     const den=state&&Trail.inDen(state)&&state.den;
     grove.gain.setTargetAtTime(mode==='nest'?.24:mode!=='play'?0:den?.32:Trail.high(state)?.65:.52,audio.currentTime,.29);
     foliage.frequency.setTargetAtTime(mode==='nest'?920:den?den.id===0?1140:2210:14900,audio.currentTime,.17)
   }
   const valley=mode==='play'&&state?.valley;
   const curtain=valley?Math.exp(-Math.abs(state.z-100)*.108):0;
   const cave=valley&&state.z>101&&state.z<126;
   const dive=valley?.dive||0;
   roar?.gain.setTargetAtTime(curtain*.14,audio.currentTime,.22);
   waterTone?.frequency.setTargetAtTime(dive?480:cave?1700:14500,audio.currentTime,.22);
   const vol=mode!=='play'||!state?0:state.region?(valley?.53+curtain*1.41+(valley.swim?.55:0):.035):Trail.high(state)?.02:(state.mode==='den'&&state.den.id===1)?.85:state.mode==='water'?1.46:Math.max(.06,1.08-Math.abs((Trail.BANK+Trail.WATER)*.5-state.z)*.05);
   const over=state&&!state.homeRun&&!state.region&&Math.abs(state.z-Trail.OVER)<Trail.HALF_DECK;
   const brook=mode==='play'&&state&&!state.homeRun&&state.side&&state.mode!=='climb'&&state.mode!=='top'?
     Trail.smooth((state.z-Trail.SOURCE+3)/5)*Trail.smooth((Trail.SINK+3-state.z)/5):0;
   const falls=brook?Trail.brookGrade(state.z):0;
   if(creek)creek.gain.setTargetAtTime(over&&mode==='play'?.31:Math.max(vol,(.57+.39*falls)*brook),audio.currentTime,.34);
   if(creekPan){
     const near=state&&!state.homeRun&&!state.region&&state.z>Trail.WATER-9&&state.z<Trail.MERGE+4;
     const pan=near||brook?(brook?-.48*state.side*brook:state.bridge?.13:.49)*Math.cos(state.yaw+state.orbit.pan):0;
     creekPan.pan.setTargetAtTime(pan,audio.currentTime,.22)
   }
 }
 function unlock(){
   if(!enabled)return;
   try{
     if(!audio){
       const A=window.AudioContext||window.webkitAudioContext;if(!A)return;
       audio=new A();bus=audio.createGain();bus.connect(audio.destination);
       wind=audio.createGain();wind.gain.value=0;wind.connect(bus);
       const b=audio.createBuffer(1,audio.sampleRate*3,audio.sampleRate),v=b.getChannelData(0);
       for(let i=0;i<v.length;i++)v[i]=Math.random()*2-1;
       const loop=audio.createBufferSource(),filter=audio.createBiquadFilter();
       noise=b;loop.buffer=b;loop.loop=true;filter.type='lowpass';filter.frequency.value=980;
       loop.connect(filter);filter.connect(wind);loop.start();
       const bass=audio.createBiquadFilter();bass.type='lowpass';bass.frequency.value=355;
       roar=audio.createGain();roar.gain.value=0;loop.connect(bass);bass.connect(roar);roar.connect(bus);
       if(typeof fetch==='function')fetch('./forest-air.mp3').then(r=>r.arrayBuffer()).then(buf=>audio.decodeAudioData(buf)).then(decoded=>{
         const bed=audio.createBufferSource();bed.loop=true;bed.buffer=decoded;
         foliage=audio.createBiquadFilter();foliage.type='lowpass';foliage.Q.value=.49;
         grove=audio.createGain();grove.gain.value=0;
         bed.connect(foliage);foliage.connect(grove);grove.connect(bus);bed.start();ambience()
       }).catch(()=>{});
       if(typeof fetch==='function')fetch('./water.wav').then(r=>r.arrayBuffer()).then(buf=>audio.decodeAudioData(buf)).then(decoded=>{
         const water=audio.createBufferSource();water.loop=true;water.buffer=decoded;
         creek=audio.createGain();creek.gain.value=0;waterTone=audio.createBiquadFilter();waterTone.type='lowpass';waterTone.frequency.value=14500;water.connect(waterTone);waterTone.connect(creek);
         if(audio.createStereoPanner){
           creekPan=audio.createStereoPanner();creek.connect(creekPan);creekPan.connect(bus)
         }else creek.connect(bus);
         water.start();ambience()
       }).catch(()=>{})
     }
     if(audio.state==='suspended')audio.resume().catch(()=>{});
     ambience()
   }catch{}
 }
 function icon(id,key,label){
   const b=$(id);b.querySelector('use').setAttribute('href','#'+key);
   b.setAttribute('aria-label',label);b.title=label
 }
 function soundUI(){icon('sound',enabled?'speaker':'mute',enabled?'Ton ausschalten':'Ton einschalten')}
 soundUI();
 $('sound').onclick=()=>{
   enabled=!enabled;put('sound',enabled?'on':'off');
   if(enabled)unlock();
   else{
     ambience();
     // Stop the audio graph once the short fade has finished. Reuse its
     // decoded loops on unmute, even when the button is tapped twice.
     if(audio)setTimeout(()=>{if(!enabled)audio.suspend?.().catch(()=>{})},140)
   }
   soundUI();tone(600,800,.15,.07)
 };
 const full=()=>document.fullscreenElement||document.webkitFullscreenElement;
 if(!document.fullscreenEnabled&&!document.webkitFullscreenEnabled)$('full').hidden=true;
 $('full').onclick=async()=>{try{
   if(full())await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
   else{
     const root=document.documentElement;
     await (root.requestFullscreen||root.webkitRequestFullscreen).call(root)
   }
 }catch{$('full').hidden=true}};
 for(let name of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(name,()=>icon('full',full()?'shrink':'expand',full()?'Vollbild beenden':'Vollbild'));
 const touchScreen=matchMedia('(pointer:coarse)');
 const stillView=matchMedia('(prefers-reduced-motion: reduce)');
 const coarse=()=>touchScreen.matches;
 const total=Trail.GOAL;
 // Retain the shuffle through menu changes, independently of saved progress.
 const gestures=Trail.repertoire();
 function session(save){
   const s=Trail.create(save);s.repertoire=gestures;s.gentle=stillView.matches;return s
 }
 const distances=[0,.177,-.16],cameraNames=['Folgen','Nah','Weit'];
 const viewKey='sammy-waldlauf.camera';
 const profiles=['Automatisch','Energiesparen','Hohe Qualität'];
 let cameraId=0,quiet=false,profileId=0,nextEco=0;
 try{
   const prefs=JSON.parse(storage?.getItem(viewKey));
   if([0,1,2].includes(prefs?.cameraId))cameraId=prefs.cameraId;
   if([0,1,2].includes(prefs?.graphics))profileId=prefs.graphics;
   quiet=prefs?.quiet===true
 }catch{}
 function viewUI(change=false){
   $('distance').textContent='Kamera · '+cameraNames[cameraId];
   $('overlay').textContent=quiet?'Anzeige · Dezent':'Anzeige · Normal';
   $('overlay').setAttribute('aria-pressed',String(quiet));
   stage.dataset.quiet=String(quiet);
   $('graphics').textContent='Grafik · '+profiles[profileId];
   $('graphics').title=['Passt Schärfe und Details an','Bis zu 30 Bilder pro Sekunde','Mehr Details und höhere Auflösung'][profileId];
   Scene.setQuality?.(profileId);
   if(change)try{storage?.setItem(viewKey,JSON.stringify({cameraId,quiet,graphics:profileId}))}catch{}
 }
 $('graphics').onclick=()=>{profileId=(profileId+1)%profiles.length;nextEco=0;viewUI(true);redraw=true};
 $('distance').onclick=()=>{cameraId=(cameraId+1)%3;viewUI(true)};
 $('overlay').onclick=()=>{quiet=!quiet;viewUI(true)};
 viewUI();
 function center(){
   finger=null;ax=az=0;knob.style.transform='none';stick.dataset.fast='false'
 }
 function clear(){turnFinger=null;sighting=null;onwardPress=null;if(state)state.aimBand=null;keys.clear();orbitFinger=null;center();lastStickTap=-1;held=null;chargingId=null;jumpStart=null;if(state){Trail.cancelCharge(state);state.buffer=0}}
 function set(m){
   if(mode==='photos'&&closeGallery){closeGallery();closeGallery=null}
   nextEco=0;
   if(state&&mode==='play'&&m!=='play'&&m!=='nest'){state.vx=state.vz=0;state.pace=0;state.turn=0;state.intent=state.align=null;state.ladder=-1}
   clear();mode=stage.dataset.state=m;$('cameraBar').hidden=m!=='photo';redraw=true;nextHud=0;sheet.hidden=m==='title'||m==='play'||m==='nest'||m==='photo';
   $('range').hidden=m!=='range';
   if(m==='range')sheet.hidden=true;
   $('nest').hidden=m!=='nest';
   $('compass').setAttribute('aria-expanded',String(m==='map'));
   $('veil').style.opacity='0';
   tools.inert=!sheet.hidden||m==='range';last=0;acc=0;
   if(document.activeElement?.tagName==='BUTTON')document.activeElement.blur();
   ambience()
 }
 function write(){
   if(!state||pet?.portrait)return;
   keepBook();
   save=(state.homeRun||state).status==='won'?null:Trail.snapshot(state);
   const serialized=save?JSON.stringify(save):null;
   if(previousSave===serialized)return;
   try{
     if(save)storage?.setItem(Trail.SAVE,serialized);else storage?.removeItem(Trail.SAVE);
     previousSave=serialized;
   }catch{}
 }
 const instructions=`<div class="instructions">
   <p>Links lenken, rechts umschauen. Tippe auf einen Fund oder die goldene Aktionstaste.</p>
   <details name="help"><summary>Die ersten Schritte</summary>
    <p>Finde <strong>alle zehn Waldschätze</strong> und kehre zur alten Eiche zurück. Du kannst mehrere Runden gehen.</p><p><strong>Goldene Spur</strong> · Hinter der Hohlen Eiche verlaufen goldene Pfotenabdrücke zum Wegrand. Folge ihnen bis zum Farn und wähle „Freilegen“.</p>
    <p><strong>Dein Tempo</strong> · Ziehe am Stick oder links im Bild. Ein kurzer Zug lässt Sammy gehen. Halte den Finger zwischen der Mitte und dem äußeren Rand, bis am Stick „Laufen“ steht. Dort läuft Sammy entspannt weiter. Ziehe zum Sprint bis an den Rand und zum Abbremsen wieder etwas zurück.</p>
    <p><strong>Ziele antippen</strong> · Tippe auf markierte Bäume, Eicheln, Erdhügel oder einen Eingang. Lenke selbst, um den Weg abzubrechen.</p>
    <p><strong>Umdrehen</strong> · Ziehe den Stick einmal nach unten oder drücke ↓ oder S. Die Kamera schwenkt hinter Sammy. Halte die Richtung oder laufe mit ↑ oder W weiter. Zum erneuten Wenden kurz loslassen und wieder nach unten ziehen. Am Fels und am Baum steigst du mit ↓ ab.</p>
    <p><strong>Umschauen</strong> · Wische im 3D-Wald auf der rechten Bildhälfte, auch während du links läufst. Beim Loslassen kehrt die Kamera von selbst zurück. Auf der obersten Plattform der alten Eiche bleibt dein Blick bis zum Abstieg in der gewählten Richtung.</p>
    <p><strong>Springen</strong> · Tippe für einen kurzen Satz oder halte die Taste für mehr Weite. Mit Anlauf geht es weiter.</p>
   </details>
   <details name="help"><summary>Wasserfalltal und Floß</summary>
    <p><strong>Wasserfalltal</strong> · Wähle auf dem Startbild oder unter „Karte“ und „Wege“ das Wasserfalltal. Sammle fünf Bachkiesel auf 168 m. Die Aktionstaste oder E lässt dich tauchen, die Brücke senken und an der Ranke schwingen. Mit deiner Zwille kannst du im Tal auch Früchte und Holzschalter treffen.</p><p>Am Höhlensee öffnest du mit „Tor öffnen“ oder F den Weg zum fünften Kiesel. Alle fünf zusammen lassen im Kobel einen Kristall leuchten. Pfeile zeigen dir die Laufrichtung und die Entfernung zum nächsten Fund. Auf der Talkarte kannst du mit zwei Fingern oder mit + und − die Ansicht vergrößern und verschieben.</p>
    <p><strong>Floß</strong> · Laufe durch den großen Wasserfall. Öffne die Truhe, sammle zweimal Treibholz und eine Ranke und baue am Höhlensee dein Floß. An beiden Gewässern kannst du an Bord gehen. Schau für die Fundorte auf die Karte.</p>
   </details>
   <details name="help"><summary>Schätze, Karte und Wege</summary>
    <p><strong>Waldschätze</strong> · Achte auf Sammys Nase und das Funkeln am Weg. Tippe auf Fundstücke oder laufe zu ihnen. „Suchen“ zeigt dir die Spur zu einem fehlenden Schatz. Wähle im Kobel unter „Schätze“ einen leeren Platz. Die Karte markiert dein Ziel. Im 3D-Wald zeigen dir kleine Lichter den Weg. Tippe auf einen deiner Funde und wische, um ihn von allen Seiten anzusehen. Erst mit allen zehn verschiedenen Schätzen kannst du die Runde an der alten Eiche abschließen.</p>
    <p><strong>Waldkarte</strong> · Tippe auf Karte oder drücke M. Ziehe zwei Finger auseinander, um die Karte zu vergrößern. Mit einem Finger verschiebst du sie. Die Prozentanzeige setzt die Ansicht zurück. Der orange Pfeil zeigt Sammys Blickrichtung.</p>
    <p><strong>Fundorte</strong> · Wähle ein Bild oder eine Nummer aus. Der grüne Wert zeigt die ungefähre Entfernung. Mit „Spur folgen“ markierst du ein Ziel. Tippe auf „Fähnchen“ und dann auf den Waldweg, um dir zusätzlich einen Ort zu merken. Mit dem Kreuz neben dem Fähnchen entfernst du es wieder.</p>
    <p><strong>Waldacht</strong> · Lenke vor der Gabelung zum gewünschten Weg. Sammy läuft ohne Pause weiter. Beim Rückweg tauschen die Wege die Bildschirmseiten. Lenke am Steg zur anderen Seite oder wähle „Zum Steg“, um zwischen Farnweg und Pilzpfad zu wechseln. Oben auf der Holzbrücke geht es mit „Zum Bach“ zurück auf die untere Schleife. Bleib oben und folge dem sanft abfallenden Moosweg zur alten Eiche.</p>
    <p><strong>Entdecken</strong> · Tippe Schmetterlinge an oder streiche mit Sammy durchs Gras. In der Moosgrotte leuchten die Pilze bei Berührung.</p>
    <p><strong>Graben</strong> · Tippe auf die goldene Pfote über einem Erdhügel oder drücke in seiner Nähe E. Sammy schnuppert und gräbt den Fund aus. Wenn du wieder lenkst, bricht er ab. In der Hohlen Eiche und der Moosgrotte sind eine kleine Axt und ein Hammer versteckt. Sammy bewahrt beide Werkzeuge bis zum bestätigten Neustart im Rucksack auf. Die Axt kannst du in einem späteren Abenteuer benutzen.</p>
   </details>
   <details name="help"><summary>Zuhause und Eichenrunde</summary>
    <p><strong>Zu Hause</strong> · Öffne „Zuhause“ oben links. Im Kobel kannst du schlafen und deine Funde im Regal antippen. Wähle „Vor die Tür“ und dann „Rundweg“, um die alte Eiche zu umrunden.</p>
    <p>Wähle auf der Karte <strong>Zum Korb</strong> und dann <strong>Ablegen</strong> oder drücke E. Das Holzschild zählt die eingelagerten Eicheln. Über den Vorplatz erreichst du auch den Kobel und die Werkbank.</p>
    <p><strong>Eichenrunde</strong> · Du erreichst den breiten Rundweg auch am Start über „Rundweg“ (F) oder auf der Karte. Laufe an der Lichtung seitlich auf den Rundweg oder zurück in den Wald. Geradeaus bleibst du auf deinem Weg. Das klappt in beiden Richtungen. Der türkis markierte Abzweig führt ins Wasserfalltal. Am Kobel führt „Klettern“ zum Aussichtspunkt. Über „Zum Wald“ kehrst du an deine letzte Stelle im Wald zurück.</p>
    <p><strong>Wegweiser</strong> · Wähle „Zum Wald“, um den Waldlauf fortzusetzen. Auf dem Rundweg kannst du die alte Eiche umrunden oder zur Aussicht hinaufklettern.</p>
    <p><strong>Im Kobel</strong> · Tippe auf den Boden oder lenke mit den Pfeiltasten. Am Fenster siehst du die Tageszeit und den Regen. Schlafen beginnt einen neuen Spieltag mit einem neuen Auftrag.</p>
   </details>
   <details name="help"><summary>Werkbank und Zwille</summary>
    <p><strong>Werkbank</strong> · Fünf nummerierte Teile liegen auf den Wilden Pfaden. Tippe ein Teil an oder wähle in der Nähe „Mitnehmen“. Sammy trägt immer nur eines auf dem Rücken. Gehe damit zur alten Eiche oder tippe links auf „Bauplatz“. Wähle dort „Ablegen“ und dann „Zum Wald“. Hast du alle fünf Teile abgelegt, brauchst du den Hammer aus der Moosgrotte zum Bauen. Die Karte zeigt die Fundorte und den Baufortschritt. Ist die Werkbank fertig, kannst du dort „Bau noch mal ansehen“ wählen.</p>
    <p><strong>Zwille</strong> · Wähle auf der Karte „Bauen“ und „Eiche erklimmen“. Klettere auf 12 m und nimm den Bauplan mit. Die vier Teile erscheinen dann auf der Karte. Bring sie zur fertigen Werkbank. Über „Zwille“ oder Z kannst du mit Eicheln auf drei Holzscheiben zielen. Ziehe über eine Scheibe und lass los. Nach dem Schuss hängt Sammy die Zwille wieder an den Gurt. Dein Vorrat bleibt erhalten.</p>
   </details>
   <details name="help"><summary>Springen und Klettern</summary>
    <p><strong>Sprungbaum</strong> · Nimm den Uferweg und halte dich auf halber Strecke ganz links. Am flachen Stammende kannst du mit der Axt aus der Hohlen Eiche einmal „Holz hacken“. Sammy verstaut das Scheit im Vorrat. Lauf bis zur Spitze und spring auf die Holzbrücke. „Zur Brücke“ übernimmt auch den Anlauf. Die Abkürzung klappt ohne Axt.</p>
    <p><strong>Mit einem Finger zielen</strong> · Ziehe auf dem Waldweg oder der Eichenrunde von „Springen“ nach oben. Je höher du ziehst, desto weiter springt Sammy. Lenke seitlich, bis der Ring am Ziel liegt. Lass zum Springen los oder ziehe zurück zur Taste. Du kannst auch mit „Abbrechen“, Esc oder B am Controller abbrechen.</p>
    <p><strong>Hohle Eiche und Moosgrotte</strong> · Tippe auf „Hinein“, lauf geradeaus oder spring kurz in die Öffnung. Für den oberen Weg tippe auf das Dach oder halte am Eingang die Sprungtaste, bis „Auf den Stamm“ erscheint. An der Hohlen Eiche führt vom Vorplatz links ein kleiner Stamm aufs Dach. Auf dem Rückweg kannst du rechts hinunterlaufen oder in der Mitte abspringen. Tippe zweimal kurz auf die Mitte des Sticks, um zu schleichen oder wieder aufzustehen.</p>
    <p><strong>Klettern</strong> · Lauf oder spring an einen markierten Stamm. Du kannst ihn auch antippen. Lass los, damit Sammy am nächsten Ast anhält. Tippe auf eine Höhe, um am Stamm dorthin zu klettern. Mit dem Stick kannst du jederzeit selbst steuern und den Stamm umrunden.</p>
    <p><strong>Auf den Ästen</strong> · Schiebe den Stick vor, um zur Astspitze zu laufen. Lass ihn zum Anhalten los. Mit dem Stick nach unten läuft Sammy zum Stamm zurück und klettert dann hinab. Mit „Springen“ nimmt er den Anlauf selbst. Helle grüne Pfeile zeigen den Anlauf, goldene Punkte den Sprung. Bis zur Astspitze kannst du mit „Stopp“, E oder Esc anhalten und neu zielen.</p>
    <p><strong>Kopfüber am Ast</strong> · Klettere mit dem Stick nach oben auf einen dicken Ast zu. Sammy greift von unten zu. Du kannst auch „Festhalten“ antippen oder G drücken. Lass den Stick los, um hängen zu bleiben. Mit ↑ hangelt sich Sammy zur Spitze, mit ↓ zum Stamm. „Auf den Ast“ oder G zieht ihn an Ort und Stelle hoch. Beim Sprung und am dünnen Ende zieht er sich selbst hoch.</p>
    <p><strong>Um den Ast</strong> · Auf dem dicken Teil kannst du mit ← und → selbst um den Ast klettern. Tippe auf die grüne Höhenangabe, um direkt auf einen Ast zu gelangen.</p>
    <p><strong>Die ganze Waldacht hoch oben</strong> · Tippe auf „Weiter“ (V oder B am Controller). Sammy läuft zur Astspitze und springt einen Baum weiter. Halte „Weiter“, um die Stammseite zu wechseln und den Zielast selbst zu wählen.</p>
    <p><strong>Zwischen den Kronen</strong> · „Nebenweg“ (N oder linker Stick-Klick) bringt dich über den Stamm zu einem seitlichen Ast auf 4 m. Wähle links die Höhe am eigenen Baum. Rechts zeigt Gold alle erreichbaren Landungen. Halte ein Ziel für die Vorschau. Auf 2,5 m verläuft der untere Weg, der Pfeil nach oben führt zum höheren Ast. „Waldacht“ bringt dich zur Hauptrunde zurück.</p>
    <p><strong>Zum Nachbarbaum</strong> · Halte „Springen“ und ziehe nach oben zur goldenen Höhe rechts. Der Ring zeigt den Zielast. Lass los, um zu springen. Von 12 m kommst du direkt auf 8 m oder 4 m, von 8 m auf 4 m. Ein kurzer Tipp auf „Springen“ führt auf die gleiche Höhe. Du kannst auch direkt auf eine goldene Höhe tippen. Zum Abbrechen ziehst du nach links zur Bildmitte. Die grünen Höhen am eigenen Baum sind zum Klettern. „Hinunter“ führt zum Boden.</p>
    <p><strong>Zielast wählen</strong> · Halte die Leertaste und wähle mit ↓ oder ↑ einen Ast. Am Controller hältst du A und bewegst den linken Stick einmal pro Ast nach unten oder oben. Lass die Sprungtaste los, wenn der Ring am Ziel liegt. Esc oder B bricht die Auswahl ab.</p>
   </details>
   <details name="help"><summary>Teich und Tiere</summary>
    <p><strong>Am Teich</strong> · Im 3D-Wald sitzt ein blau-oranger Eisvogel auf einem Zweig über dem Wasser. Tippe ihn an und beobachte seinen Sturzflug.</p>
    <p><strong>Sammy</strong> · Tippe Sammy auf dem Waldweg, auf einem Ast oder im Kobel an. Jeder Tipp zeigt eine andere Bewegung. Sobald du losläufst, hört er auf. Unter „Sammy drehen“ kannst du ihn aus der Nähe sehen.</p>
    <p><strong>Am Teich</strong> · Der Ast liegt auf dem Hinweg rechts und auf dem Rückweg links. Halte den Stick nach vorn, damit Sammy über die Moossteine hüpft. Bleib auf einem Moosstein stehen und tippe Sammy an oder drücke K, damit er trinkt. Lenke weiter, um loszuspringen. Der Teichpfad führt unter der Holzbrücke zurück auf den Hauptweg.</p>
    <p><strong>Am Wasser</strong> · Auf dem Rückweg kannst du bis zu den Moossteinen zwischen beiden Wegen wechseln. Lenke nach rechts zum Ufer oder nach links zum Ast. Du kannst auch „Uferweg“ oder „Zum Ast“ antippen und vorwärts laufen.</p>
   </details>
   <details name="help"><summary>Fotos und Spielstand</summary>
    <p><strong>Fotos</strong> · Wähle in der Pause den Fotomodus oder drücke B. Wische, um Sammy zu umkreisen. Mit +, − oder Mausrad zoomst du. Tippe auf „Ausblenden“ und anschließend ins Bild, um die Tasten wieder zu sehen. „Ins Fotoalbum“ speichert das Bild ohne Tasten in diesem Browser. „PNG“ lädt es direkt herunter. Über „Pause“ oder die Schätze im Kobel kannst du Bilder ansehen und herunterladen. Die Fotos bleiben außerhalb deiner Spielstandsicherung.</p>
    <p><strong>Spielstand</strong> · Dein Fortschritt bleibt in diesem Browser. Öffne in der Pause „Spielstand“, um eine Sicherung auf deinem Gerät zu speichern oder auf einem anderen Gerät zu laden.</p>
   </details>
   <details name="help"><summary>Tastatur und Controller</summary>
    <p><strong>Tastatur</strong> · WASD oder Pfeiltasten zum Lenken. Mit R wechselst du zwischen Gehen, Laufen und Sprint. Halte Umschalt für einen kurzen Sprint. Leertaste zum Springen, E für die angezeigte Aktion, Q für das Dach, J zum nächsten Ast hinauf. Mit 1, 2 und 3 wählst du den Zielast auf 4, 8 und 12 Metern. Mit F springst du hinunter oder wechselst den Weg. C duckt Sammy, K löst eine zufällige Reaktion aus. M öffnet die Karte. Mit H kommst du in den Kobel und zurück. P pausiert. In der Pause kannst du den Kameraabstand und die Anzeige wählen.</p>
    <p><strong>Controller</strong> · Neige den linken Stick leicht zum Gehen, etwa drei Viertel zum Laufen und ganz zum Sprinten. Mit dem Steuerkreuz hältst du das gewählte Tempo. A springt, X interagiert, B duckt, Y lässt Sammy reagieren. Die rechte Schultertaste beschleunigt, die linke klettert zum nächsten Ast. LT bringt dich hinunter oder über den Steg.</p>
   </details>
   <details name="help"><summary>Grafik</summary><p>Unter „Pause“ wechselt „Grafik“ zwischen automatischer Anpassung, Energiesparen mit bis zu 30 Bildern pro Sekunde und hoher Qualität mit mehr Details.</p></details>
 </div>`;
 function dialog(m,line,title,content,label){
   set(m);$('overline').textContent=line;$('heading').textContent=title;
   $('copy').innerHTML=content;$('resume').textContent=label;
   $('overview').hidden=m!=='map';
   $('mapPanel').hidden=m!=='map';$('atlasTools').hidden=m!=='map'||!!state?.region&&!state.valley;
   $('flagGroup').hidden=!!state?.region;
   $('closeMap').hidden=m!=='map';$('mapTabs').hidden=m!=='map'||!!state?.region;
   $('copy').scrollTop=0;
   $('saveTools').hidden=m!=='backup';$('restore').hidden=m!=='restore';
   $('visit').hidden=m!=='pause'&&m!=='won';$('viewOptions').hidden=m!=='pause';
   $('again').hidden=!['pause','won','reset'].includes(m);
   $('again').textContent=m==='won'?'Noch eine Runde':m==='reset'?'Alle Funde zurücksetzen':'Neu starten';
   $('home').hidden=['way','reset','map','album','photos','won','backup','restore','blueprint'].includes(m);
   $('home').textContent=m==='help'?'Zurück':'Zum Start';
   sheet.querySelector('section').scrollTop=0;
   $('resume').focus({preventScroll:true})
 }
 const stash=n=>n+(n===1?' Eichel':' Eicheln');
 const missing=n=>n+(n===1?' Waldschatz':' Waldschätze');
 const objective=s=>Trail.completeSet(s)?'Alle zehn gefunden! Kehre zur alten Eiche zurück.':
   'Noch '+missing(total-Trail.collection(s).length)+'. Im Kobel kannst du eine Spur wählen.';
 function home(){
   pet=null;state=null;requested=false;Scene.reset();set('title');
   const n=Trail.collection({album:book}).length;
   $('record').hidden=!save&&!n;$('mission').hidden=!!(save||n);
   $('record').textContent=n+' von '+total+' Waldschätzen · '+(n===total?(save?'Zurück zur alten Eiche':'Sammlung vollständig'):save?stash(book.pantry+Trail.pocket(save))+' im Vorrat':'Suche im Wald weiter');
   const start=$('start'),title=start.querySelector('span');
   start.dataset.continue=String(!!save);
   title.textContent=save?'Weitergehen':campaign.isDone(0)?'Noch eine Runde':'In den Wald';
   if(save){
     const here=Trail.create(save);
     const where=here.valley&&here.z<14?'Wasserfalltal':Trail.place(here);
     if(here.valley)$('record').textContent=Trail.tally({album:book,region:here.region})+' von 5 Bachkieseln · '+stash(book.pantry)+' im Vorrat';
     if(title.append){
       const place=document.createElement('small');place.textContent=where;title.append(place)
     }else title.textContent+=' · '+where
   }
 }
 function loading(){
   const value=Scene.progress??0;
   if(value===loadLabel)return;
   loadLabel=value;
   const msg=(requested==='valley'?'Wasserfalltal lädt':requested==='nest'?'Zuhause lädt':'Wald lädt')+' · '+value+' %';
   $('start').querySelector('span').textContent=msg;
   if(mode==='help')$('resume').textContent=msg
 }
 function start(){
   if(error){location.reload();return}
   if(!blocked())unlock();
   if(!loaded||blocked()){
     if(requested==='nest')loadLabel=-1;
     requested=true;loading();return
   }
   requested=false;progress=-1;
   Scene.reset();state=session(save);state.album=book;state.sky=Trail.sky(book);state.hammer ||= keepsake;state.axe ||= hasAxe;state.camera=distances[cameraId];
   if(state.homeRun)Object.assign(state.homeRun,{album:book,sky:state.sky,gentle:state.gentle,hammer:state.hammer,axe:state.axe});
   set('play');
   stepClock=0;nextDrip=.46;nextSave=1;nextWater=0;expiry=0;
   hud();tone(523,523,.24,.065);tone(784,784,.35,.07,.13)
 }
 function pause(){
   if(mode!=='play')return;
   write();pauseInfo()
 }
 function pauseInfo(){
   $('weather').textContent='Wetter · '+Trail.weatherNames[book.weather];
   const count=state.valley?'Bachkiesel '+Trail.tally(state)+'/5':stash(state.found.length);
   const next=state.valley?Guide.valleyHint(state)||'Alle fünf Bachkiesel gefunden · Dein Kristall leuchtet im Kobel.':
     state.region?state.region.hint:state.ascent?'Lenke nach oben bis zum Aussichtspunkt.':objective(state);
   dialog('pause','Tag '+book.day+(state.sky.phase==='Tag'?'':' · '+state.sky.phase),'Pause',
     toolNote()+'<p><strong>'+Trail.place(state)+' · '+count+'</strong></p><p>'+next+'</p>'+daily(),'Weitergehen')
 }
 // Draw only when the map opens. Sample the same ground curve as the path.
 function profile(s){
   const z=Trail.high(s)?Trail.crownPosition(s).z:s.z;
   const height=Trail.elevation(z);
   const x=(6+308*z/Trail.LENGTH).toFixed(2),y=(47-3.9*height).toFixed(2);
   const format=n=>Number(n.toFixed(1)).toLocaleString('de-DE',{maximumFractionDigits:1});
   const line=Array.from({length:309},(_,j)=>(6+j)+','+(47-3.9*Trail.elevation(Trail.LENGTH*j/308)).toFixed(2)).join(' ');
   return '<div class="profile"><div><strong>Wegprofil</strong><span>'+format(z)+' von '+format(Trail.LENGTH)+' m</span></div>'+
     '<svg viewBox="0 0 320 60" aria-hidden="true"><defs><linearGradient id="heightTint" x2="0" y2="1">'+
     '<stop stop-color="#ffdc80"/><stop offset="1" stop-color="#83e9c2"/></linearGradient></defs>'+
     '<path d="M6 57 L'+line+' L314 57Z" fill="url(#heightTint)" opacity=".21"/>'+
     '<path d="M6 47H314" stroke="#fff5" stroke-dasharray="3 4"/>'+
     '<polyline points="'+line+'" fill="none" stroke="url(#heightTint)" stroke-width="2.5"/>'+
     '<path d="M'+x+' 57V'+y+'" stroke="#fff8d4" stroke-width="2"/>'+
     '<circle cx="'+x+'" cy="'+y+'" r="4.4" fill="white" stroke="#142b24" stroke-width="1.7"/></svg>'+
     '<div><span>Gelände am Weg</span><strong>'+(height<-.05?format(-height)+' m unter':height>.05?format(height)+' m über':'auf')+' Bachhöhe</strong></div></div>'
 }
 // The portrait uses an independent visitor. Never write it to the trail save.
 $('model').onclick=()=>{
   if(mode!=='title'||!loaded||blocked())return;
   state=session();pet=Trail.visitor(state);pet.portrait=true;
   pet.turntable=.29;pet.spinAt=stillView.matches?Infinity:1.75;
   Scene.reset();set('nest');nestInfo();
   $('sleep').focus({preventScroll:true})
 };
 $('zoomSammy').onclick=()=>{
   if(mode!=='nest'||!pet?.portrait)return;
   pet.closeUp=!pet.closeUp;pet.frameFace=pet.closeUp;restTurntable();nestInfo()
 };
 function nestInfo(msg=''){
   const item=pet.exhibit;
   const outside=!!pet.outside;
   $('nest').dataset.outside=String(outside);
   $('nest').setAttribute('aria-labelledby',outside||item||pet.portrait?'exhibitName':'nestTitle');
   $('porch').hidden=!!(outside||item||pet.portrait||pet.nap);
   $('circuit').hidden=$('directions').hidden=!outside||pet.entering;
   $('nest').dataset.hearth=String(!outside&&!item&&!pet.portrait);
   $('album').hidden=!!pet.portrait||outside;
   $('zoomSammy').hidden=!pet.portrait;
   $('zoomSammy').setAttribute('aria-pressed',String(!!pet.closeUp));
   setText('zoomSammy',pet.closeUp?'Ganz anzeigen':'Nahansicht');
   $('nest').dataset.portrait=String(!!pet.portrait);
   $('nest').dataset.closeUp=String(!!pet.portrait&&!!pet.closeUp);
   if(outside){
     $('nestTitle').hidden=true;$('exhibitName').hidden=false;
     $('nest').dataset.inspect='false';$('sleep').hidden=$('sleep').disabled=false;
     setText('daylight','Sammys Zuhause');setText('exhibitName','Die alte Eiche');
     setText('harvest',pet.doorRoute?({forest:'Zum Waldlauf',room:'In den Kobel',porch:'Zur Haustür',ring:'Zum Rundweg'})[pet.doorRoute.destination]:stage.dataset.spatial==='true'?'Wischen zum Umschauen':'Einmal um den Baum laufen');
     setText('night',pet.entering?'Direkt hinein':'Hinein');setText('leaveNest',state.status==='won'?'Zum Ziel':'Zum Wald');
     setText('nestStatus','');return
   }
   if(pet.portrait){
     $('nestTitle').hidden=true;$('exhibitName').hidden=false;
     $('nest').dataset.inspect='false';$('sleep').hidden=$('sleep').disabled=false;
     setText('daylight','Waldlauf · V51');setText('exhibitName','Sammy');
     setText('harvest','Zum Drehen wischen · Sammy antippen');
     setText('night','Überraschung');setText('leaveNest','Zurück');
     setText('nestStatus','');
     return
   }
   $('nestTitle').hidden=!!item;$('exhibitName').hidden=!item;
   $('nest').dataset.inspect=String(!!item);
   if(item){
     const n=Trail.collection(state);
     setText('daylight','Waldschatz '+(n.indexOf(item)+1)+' von '+n.length);
     setText('exhibitName',item.name);
     setText('harvest',landmark(item));
     setText('album','Alle Waldschätze');
     setText('night','Weiter');
     setText('leaveNest','Zum Kobel');
     setText('nestStatus',Trail.observations[item.key]);
     $('sleep').hidden=n.length<2;
     return
   }
   $('sleep').hidden=false;
   setText('daylight',pet.nap?'Gute Nacht':'Tag '+book.day);
   setText('harvest',stash(book.pantry)+' im Wintervorrat'+(Trail.pocket(state)?' · '+Trail.pocket(state)+' in der Tasche':''));
   setText('album','Schätze · '+Trail.collection(state).length+' / '+Trail.curios.length);
   setText('night',pet.nap?'Schläft …':'Schlafen');
   setText('nestStatus',msg);
   $('sleep').disabled=$('album').disabled=!!pet.nap;
   $('leaveNest').textContent=state.status==='won'?'Zum Ziel':'Zum Wald'
 }
 function welcome(){
   const stocked=Trail.collection(state).length;
   if(stocked===total)return 'Alle zehn Schätze sind zu Hause.';
   if(stocked)return 'Tippe auf einen Schatz im Regal.';
   return 'Tippe auf den Boden, damit Sammy dorthin läuft.'
 }
 // A door or an explicit shortcut can lead to a distant saved position.
 // Blend the last composed scene over the live one, keeping input available.
 let lastView;
 function blendView(){
   const source=$('game');
   if(stillView.matches||!source.after||!source.animate||!state||!source.width)return;
   const near=pet&&mode==='nest'?pet:state;
   const gl=document.getElementById('glForest'),snap=document.createElement('canvas');
   snap.width=source.width;snap.height=source.height;
   const c=snap.getContext('2d');
   if(!c)return;
   if(gl&&stage.dataset.spatial==='true'){
     Scene.draw(near,wall);c.drawImage(gl,0,0,snap.width,snap.height)
   }
   c.drawImage(source,0,0);snap.setAttribute('aria-hidden','true');
   snap.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
   lastView?.remove();source.after(snap);lastView=snap;
   const a=snap.animate([{opacity:1},{opacity:0}],{duration:365,easing:'ease-in-out'});
   a.onfinish=a.oncancel=()=>{snap.remove();if(lastView===snap)lastView=null}
 }
 function startDoor(destination,fromRing=false){
   const frame=fromRing?Scene.lastCamera:null;
   Trail.beginWalk(pet,state,destination,fromRing);
   if(frame?.circuit)pet.doorRoute.frame=frame;
   turnFinger=null;nestInfo()
 }
 function outside(entering){
   pet.outside=entering;pet.turnIn=false;pet.entering=false;pet.doorTime=pet.outlook=pet.groom=pet.fade=0;
   if(!stillView.matches)startDoor(entering?'room':'porch');
   else{
     pet.outside=!entering;pet.poise=1;turnFinger=null;Scene.reset();nestInfo()
   }
   $('sleep').focus({preventScroll:true})
 }
 function inside(){
   if(!pet.entering&&!stillView.matches){startDoor('room');return}
   pet.doorRoute=null;pet.outside=pet.entering=pet.turnIn=false;pet.poise=1;turnFinger=null;
   pet.drive=pet.speed=pet.fade=0;
   Scene.reset();nestInfo(welcome());$('sleep').focus({preventScroll:true})
 }
 function visit(arrival=false){
   if(blocked()||state?.assembly)return;
   if(mode==='title'){
     if(!loaded){
       unlock();requested='nest';loadLabel=-1;loading();return
     }
     // Use the ordinary spawn and continuation code, including the album.
     start();arrival=true
   }
   if(!['play','pause','won'].includes(mode))return;
   const close=Trail.nearHomeDoor(state)&&!stillView.matches;
   if(!close&&!arrival&&mode==='play'&&!stillView.matches&&Trail.guideHome(state,'room')){
     say('Zurück zur Haustür',1.56);return
   }
   if(!close&&mode!=='title')blendView();
   write();unlock();pet=Trail.visitor(state);set('nest');
   if(close){startDoor('room',true);$('sleep').focus({preventScroll:true});return}
   if(arrival===true&&!stillView.matches){
     outside(true);return
   }
   nestInfo(welcome());$('sleep').focus({preventScroll:true})
 }
 $('porch').onclick=()=>{
   if(mode==='nest'&&!pet.nap&&!pet.exhibit&&!pet.portrait)outside(false)
 };
 // Keep the entire paused forest state, including in-flight jumps.
 // A portable save stores its normal landing point and the outing separately.
 function takeCircuit(fromDoor){
   if(blocked()||!state)return;
   if(fromDoor&&mode==='nest'&&!stillView.matches){startDoor('ring');return}
   if(!fromDoor&&mode==='play'&&Trail.homeJunction(state)){
     if(!stillView.matches&&Trail.guideHome(state,'ring')){say('Zum Rundweg',1.46);return}
     const next=Trail.crossMeadow(state,true,true);
     if(next!==state){state=next;progress=-1;expiry=0;nextHud=0;write();hud();return}
   }
   blendView();
   const next=fromDoor&&state.homeRun?Trail.aroundHome(Trail.backToRun(state)):Trail.aroundHome(state,fromDoor);
   pet=null;state=next;progress=-1;expiry=0;
   nextSave=state.time+1;nextWater=0;stepClock=0;
   Scene.reset();set('play');write();hud();unlock()
 }
 function returnToForest(){
   if(mode==='play'&&!stillView.matches&&state.homeRun&&Trail.homeJunction(state.homeRun)&&Trail.guideHome(state,'forest')){
     say('Zum Waldlauf',1.46);return
   }
   if(mode==='play'&&Trail.clearing(state)){
     const next=Trail.crossMeadow(state,false,true);
     if(next!==state){state=next;progress=-1;expiry=0;nextHud=0;write();hud();return}
   }
   blendView();state=Trail.backToRun(state);pet=null;progress=-1;
   nextSave=state.time+1;nextWater=0;stepClock=0;expiry=0;
   Scene.reset();write();
   if(state.status==='won'){finish();return}
   set('play');unlock();hud()
 }
 $('circuit').onclick=()=>{if(mode==='nest'&&pet.outside&&!pet.entering)takeCircuit(true)};
 function leaveNest(){
   if(mode!=='nest'||blocked())return;
   if(pet.portrait){home();$('model').focus({preventScroll:true});return}
   if(pet.exhibit){
     pet.exhibit=null;turnFinger=null;Scene.reset();nestInfo('Wähle einen Fund oder ruhe dich aus.');
     $('album').focus({preventScroll:true});return
   }
   if(!stillView.matches&&state.status==='play'){
     if(pet.nap||pet.wake>=0){
       pet.afterNap=true;setText('leaveNest','Danach zum Wald');return
     }
     if(Trail.homeJunction(state)||Trail.nearHomeDoor(state)){
       startDoor('forest');return
     }
   }
   returnToForest()
 }
 $('menuNest').onclick=()=>visit(true);
 $('supply').onclick=$('visit').onclick=()=>visit();
 $('leaveNest').onclick=leaveNest;
 $('sleep').onclick=()=>{
   if(mode!=='nest'||pet.nap)return;
   if(pet.outside){inside();return}
   if(pet.portrait){petSammy();return}
   if(pet.exhibit){
     const found=Trail.collection(state);
     showPiece(found[(found.indexOf(pet.exhibit)+1)%found.length]);return
   }
   pet.groom=0;pet.gesture=pet.releasePose=pet.roomTarget=null;pet.drive=pet.speed=0;pet.poise=1;
   rustle(.03,.13,.29,640);rustle(.033,.8,.44,1190);
   pet.nap=.001;nestInfo('Sammy kuschelt sich in sein Bett.');
   tone(523,440,.64,.04);tone(392,329,.82,.04,.45);tone(330,261,1.3,.04,1.06);
   $('leaveNest').focus({preventScroll:true})
 };
 // The same trail section can contain more than one empty slot.
 const whereabouts={
   hazel:'Vor der hohlen Eiche',walnut:'Am Teichanfang',
   amber:'Hinter dem Teich',morel:'Farnweg am ersten Steg',
   feather:'Ende des Farnwegs',drift:'Am Moosweg'
 };
 const landmark=o=>whereabouts[o.key]||Trail.place({mode:'walk',z:o.z,side:o.side});
 function showPiece(item){
   if(!pet||!Trail.owns(state,item))return;
   turnFinger=null;pet.groom=0;pet.exhibit=item;pet.turntable=-.32;pet.spinAt=stillView.matches?Infinity:pet.time+.33;
   Scene.reset();set('nest');nestInfo();
   $('leaveNest').focus({preventScroll:true});tone(885,985,.21,.019)
 }
 const magnifier='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6.8"/><path d="m15 15 6 6"/></svg>';
 $('album').onclick=()=>{
   if(mode!=='nest'||pet.nap||pet.outside||pet.portrait)return;
   const gold=book.gold.toString(2).split('1').length-1;
   const active=Trail.tracking(state),count=Trail.collection(state).length;
   const rows=Trail.curios.map(o=>{
     const kept=Trail.owns(state,o),activeRow=active===o;
     const color=o.color.toString(16).padStart(6,'0');
     const button=kept?'Ansehen':activeRow?'Spur beenden':'Spur folgen';
     return '<button type="button" class="'+(kept?'kept':activeRow?'tracked':'lost')+'" data-find="'+o.id+'"'+
       (kept?'':' aria-pressed="'+activeRow+'"')+'>'+(kept?'<i style="--tone:#'+color+'"></i>':magnifier)+
       '<span>'+(kept?o.name:landmark(o))+'<small>'+button+'</small></span></button>'
   }).join('');
   const help=count===Trail.curios.length?'Der Kobel ist voll! Wähle einen Fund, um ihn genauer zu betrachten.':
     'Tippe auf einen Ort, um seine Spur zu sehen. Finde alle zehn und kehre zur alten Eiche zurück.';
   const rewards=[Trail.hasCrystal(book)?'Leuchtkristall vom Höhlensee':'',book.fernStar?'Goldener Farnstern':''].filter(Boolean);
   const trophies=rewards.length?'<p class="task">'+rewards.join(' · ')+'</p>':'';
   dialog('album',count+' von '+Trail.curios.length+' im Kobel','Waldschätze','<button class="viewChoice" data-photos>Fotoalbum öffnen</button>'+trophies+'<p>'+help+'</p><div class="stored">'+rows+'</div><p>'+gold+' von 8 goldenen Eicheln aus den Baumkronen</p>'+toolNote(),'Zum Kobel')
 };
 function daily(){
   const a=Trail.dayTask(book);
   return '<p class="task"><strong>Tag '+book.day+' · '+a.title+'</strong><small>'+a.count+' / '+a.goal+' · '+(a.count===a.goal?'3 Eicheln im Vorrat abgelegt':'Belohnung für heute · 3 Eicheln')+'</small></p>'
 }
 function workNotes(){
   const load=Trail.cargo(state),n=Trail.partCount(state);
   const note=book.built?'Deine Werkbank steht an der alten Eiche.':load?load.name+' auf dem Rücken. Lege das Teil am Stamm ab.':
     n<5?'Trage jedes Teil einzeln zum Stamm.':state.hammer?'Alle Teile sind da. Baue die Werkbank mit dem Hammer.':'Grabe den Hammer in der Moosgrotte aus.';
   const rows=Trail.parts.map(o=>'<li class="'+(Trail.delivered(state,o)?'done':load===o?'loaded':'')+'"><b>'+(o.id+1)+'</b>'+o.name+'<span>'+
     (Trail.delivered(state,o)?'✓ Am Stamm':load===o?'Auf dem Rücken':o.place)+'</span></li>').join('');
   return '<div class="buildList"><strong>Werkbank · '+n+'/5</strong><p>'+note+'</p>'+
     (book.built?'':'<ol>'+rows+'</ol>')+'<button class="viewChoice" data-trip="bench">'+(book.built?'Zur Werkbank':'Zum Bauplatz')+'</button>'+
     (book.built&&state.hammer?'<button class="viewChoice" data-trip="replay">Bau noch mal ansehen</button>':'')+Zwille.notes(state)+'</div>'
 }
 function destinations(){
   return '<div class="wayGrid">'+
     (state.valley?'':'<button data-trip="1"><b>Wasserfalltal</b><span>168 m · Fünf Bachkiesel</span></button>')+
     '<button data-trip="forest"><b>Zum Wald</b><span>Wilde Pfade</span></button>'+
     '<button data-trip="ring"><b>Rundweg</b><span>Um die alte Eiche</span></button>'+
     '<button data-trip="tree"><b>Eiche erklimmen</b><span>Ausblick in 12 m Höhe</span></button></div>'+yardNotes()+workNotes()
 }
 function yardNotes(){
   return '<div class="yard"><p>'+stash(Trail.pocket(state))+' in der Tasche · '+book.pantry+' im Korb</p>'+
     '<div class="pathButtons"><button class="viewChoice" data-trip="yard">Vorplatz</button>'+
     '<button class="viewChoice" data-trip="basket">Zum Korb</button></div></div>'
 }
 function wayfinder(){
   if(!state||blocked()||!['play','pause','nest'].includes(mode))return;
   routeOrigin=mode;write();
   dialog('way','Alte Eiche','Wegweiser',destinations()+daily()+'<p>Drei Seitenwege sind noch gesperrt.</p>','Zurück')
 }
 const quickTrip=s=>!s.valley&&!!Trail.cargo(s)&&!Trail.byBench(s)&&!s.ascent&&s.mode==='walk'&&!s.bound&&!s.charging&&!s.transit;
 const shortcut=s=>quickTrip(s)?'bench':s.homeRun||Trail.homeJunction(s)?'':Trail.pocket(s)?'basket':'yard';
 $('waypost').onclick=()=>mode==='play'&&shortcut(state)?go(shortcut(state)):wayfinder();
 $('directions').onclick=$('atlas').onclick=wayfinder;
 function go(id){
   if(['yard','bench','basket'].includes(id)&&!stillView.matches&&
      !(mode==='way'&&routeOrigin==='nest')&&Trail.guideHome(state,id==='yard'?'ring':id)){
     set('play');unlock();expiry=0;
     say(id==='yard'?'Zum Vorplatz':id==='basket'?'Zum Eichelkorb':book.built?'Zur Werkbank':'Zum Bauplatz',1.45);
     hud();return
   }
   if(!stillView.matches&&(id==='forest'||id==='ring')){
     if(mode==='way'&&routeOrigin==='nest'&&pet?.outside){
       set('nest');if(id==='forest')leaveNest();else takeCircuit(true);return
     }
     if(id==='ring'&&Trail.homeJunction(state)){
       set('play');takeCircuit(false);return
     }
     if(id==='forest'&&state.homeRun&&!state.region&&!state.ascent&&Trail.homeJunction(state.homeRun)){
       set('play');returnToForest();return
     }
   }
   if(id==='forest'){returnToForest();return}
   const next=id==='tree'?Trail.oakClimb(state):id==='ring'||id==='yard'?Trail.courtyard(state):
     id==='basket'?Trail.atBasket(state):
     id==='bench'||id==='replay'?Trail.workshop(state):Trail.journey(state,Number(id));
   if(id==='replay'&&!Trail.replayBuild(next))return;
   if(next===state)return;
   blendView();pet=null;state=next;progress=-1;expiry=0;stepClock=nextWater=0;nextSave=1;
   Scene.reset();set('play');unlock();
   if(state.region)say(state.valley?Guide.valleyHint(state)||'Alle fünf Bachkiesel gefunden':state.region.hint,3.8);
   else if(state.ascent)say('Nach oben klettern · 12 m bis zum Ausblick',3.3);
   tone(493,740,.2,.022);write();hud()
 }
 function raftPattern(fresh=false){
   if(!state.valley||!Valley.status(state).plan)return;
   write();dialog('blueprint',fresh?'Bauplan gefunden':'Werkbank am Höhlensee','Floß',Guide.raftCard(state),'Weiter');
   Guide.paintRaft($('copy').querySelector('canvas'))
 }
 function pattern(fresh=false){
   if(!Trail.hasPlan(state))return;
   dialog('blueprint',Trail.hasSling(state)?'Werkbank · Fertig':fresh?'Bauplan gefunden':'Werkbank · Bauplan','Zwille',Zwille.blueprint(state),'Weiter');
   Zwille.paintPlan($('copy').querySelector('canvas'),state)
 }
 function takePlan(){
   if(mode==='play'&&Trail.takePlan(state,event)){hud();pattern(true)}
 }
 let range;
 function shoot(){
   if(!['play','blueprint'].includes(mode)||!Trail.canShoot(state))return;
   write();unlock();set('range');
   const objects=state.valley?Valley.available(state):null;
   $('range').dataset.scene=objects?objects[0].id:'forest';
   range=Zwille.openRange($,stillView.matches,(hit,obj)=>{
     if(hit&&obj)Valley.hit(state,obj.id,event);
     if(hit==null){rustle(.035,0,.1,2640);tone(393,145,.13,.025)}
     else if(hit){tone(655,917,.12,.021);tone(880,1100,.22,.022,.1)}
     else rustle(.034,0,.17,425)
   },finishRange,phase=>{
     if(phase==='belt'||phase==='draw'){rustle(.021,0,.1,640);tone(730,480,.062,.009)}
     else if(phase==='pocket')rustle(.022,0,.17,1400);
     else if(phase==='taut')tone(290,530,.069,.012)
   },objects)
 }
 $('takePlan').onclick=takePlan;
 $('sling').onclick=shoot;
 $('closeRange').onclick=()=>range?.close();
 function finishRange(){
   if(mode!=='range')return;
   range=null;set('play');if(!state.valley)expiry=0;hud();
   ($('sling').hidden?act:$('sling')).focus({preventScroll:true})
 }
 $('copy').onclick=e=>{
   if(mode==='album'&&e.target.closest?.('[data-photos]')){openPhotos();return}
   if(mode==='map'&&e.target.closest?.('[data-raft]')?.dataset.raft==='open'){raftPattern();return}
   const patternAction=e.target.closest?.('[data-pattern]')?.dataset?.pattern;
   if(patternAction==='open'){pattern();return}
   if(patternAction==='shoot'){shoot();return}
   if(patternAction==='map'){resume();overview();showPage(3);return}
   if(mode==='map'&&page){
     if(blocked())return;
     const pin=e.target.closest?.('[data-pin]')?.dataset?.pin;
     const filter=e.target.closest?.('[data-missing]')?.dataset?.missing;
     const follow=e.target.closest?.('[data-follow]')?.dataset?.follow;
     if(pin||filter){
       if(pin)chartControls.focus(pins.find(p=>p.row.number===+pin));
       showPage(page.group,pin?+pin:page.selected?.number,filter?!page.missing:page.missing);
       $('copy').querySelector(filter?'[data-missing]':'[data-follow], [data-missing]')?.focus({preventScroll:true});
       return
     }
     if(follow&&+follow===page.selected?.number){
       const row=page.selected;
       const target=Trail.markFind(state,row.item);
       write();tone(target?785:523,target?1050:392,.21,.028);
       if(state.homeRun&&target)go('forest');else resume();
       say(target?row.name+' · '+row.place:'Spur beendet',2.2);hud();return
     }
   }
   const trip=e.target.closest?.('[data-trip]')?.dataset?.trip;
   if(trip==='continue'&&mode==='reset'&&resetOrigin==='title'&&!save){start();write();return}
   if(trip!=null&&['map','way','blueprint'].includes(mode)){go(trip);return}
   if(mode==='map'&&e.target.closest?.('[data-circuit]')?.dataset.circuit==='yes'){
     if(!stillView.matches&&(Trail.homeJunction(state)||state.homeRun&&!state.region&&!state.ascent&&Trail.homeJunction(state.homeRun))){
       go(state.homeRun?'forest':'ring')
     }else if(state.homeRun)returnToForest();else takeCircuit(true);
     return
   }
   const hit=e.target.closest?.('[data-find]');
   if(!hit||!['album','map'].includes(mode)||blocked())return;
   const item=Trail.curios[Number(hit.dataset.find)];
   if(!item)return;
   if(Trail.owns(state,item)){
     if(mode==='album')showPiece(item);
     return
   }
   const active=Trail.traceItem(state,item.id);
   write();tone(active?785:523,active?1050:392,.21,.028);
   const msg=active?landmark(item)+' · Spur über die Karte beenden':'Spur beendet';
   if(mode==='album'){
     pet.exhibit=null;set('nest');nestInfo();
     if(state.status==='won'){nestInfo(active?'Die Spur wartet in deiner nächsten Runde.':'Spur beendet');return}
     leaveNest()
   }else resume();
   say(msg,2.1);hud()
 };
 $('weather').onclick=()=>{
   book.weather=(book.weather+1)%Trail.weatherNames.length;
   state.sky=Trail.sky(book);write();redraw=true;
   setText('weather','Wetter · '+Trail.weatherNames[book.weather])
 };
 let page=null,pins=[],routes='',mapFromPause=false;
 const chartControls=Atlas.controls($,{
   active:()=>mode==='map'&&!blocked()&&(!state.region||!!state.valley),
   readFlag:()=>state.album.pin,
   saveFlag:pin=>{
     if(pin)state.album.pin=pin;else delete state.album.pin;
     write();redraw=true
   },
   draw:drawChart,select:tapChart
 });
 function overview(){
   if(!['play','pause'].includes(mode)||blocked())return;
   mapFromPause=mode==='pause';
   write();
   const active=Trail.tracking(state);
   const stop=active?'<button class="viewChoice endTrail" data-find="'+active.id+'">'+magnifier+landmark(active)+' · Spur beenden</button>':'';
   const walk=!!state.homeRun;
   const route='<button class="viewChoice ringRoute" data-circuit="yes">'+(walk?'Zum Wald':'Zum Rundweg')+'</button>';
   const oak=state.ascent?'<button class="viewChoice" data-trip="ring">Zum Rundweg</button>':'<button class="viewChoice" data-trip="tree">Eiche erklimmen</button>';
   const metres=(n)=>n.toLocaleString('de-DE',{maximumFractionDigits:1})+' m';
   const line=state.region?metres(state.z)+' von '+metres(state.region.length):state.ascent?'Baumhöhe · 12 m':walk?metres(Math.abs(state.homeDistance))+' von '+metres(Trail.HOME_LENGTH):metres(Trail.HOME_LENGTH)+' um die alte Eiche';
   const valleyLink='<button class="viewChoice valleyLink" data-trip="1">Wasserfalltal · 168 m</button>';
   routes=state.valley?Guide.journal(state):valleyLink+'<div class="toRing">'+route+'<span>'+line+'</span></div>'+yardNotes()+stop+'<div class="pathButtons">'+oak+'</div>'+workNotes()+daily()+(state.region?'<p>'+state.region.hint+' Der gepunktete Weg führt zur Höhle.</p>':profile(state.homeRun||state)+toolNote()+
     '<p>Gestrichelte grüne Linien verbinden die Kletterbäume. Die Zahlen zeigen die Werkbankteile. Tippe auf den Vorplatz, um nach Hause zu gehen.</p><p>Das Farnblatt führt über den Farnweg, der rote Pilz über den Pilzpfad. Die beiden Stege verbinden die Wege über den Bach.</p>');
   dialog('map',state.region?'Wintervorrat · '+stash(Trail.stock(state)):Atlas.progress(state),state.region?.name||'Waldkarte','','Weiter');
   $('overview').setAttribute('aria-label',(state.valley?'Talkarte mit fünf Bachkieseln.':'Waldkarte. Fundorte antippen oder in der Liste auswählen.')+' Mit Plus und Minus zoomen, mit Pfeiltasten verschieben.'+(state.valley?'':' Enter setzt ein aktiviertes Fähnchen in der Kartenmitte.'));
   $('atlasTools').setAttribute('aria-label',state.valley?'Talkarte vergrößern oder verkleinern':'Kartenansicht und eigener Wegpunkt');
   chartControls.open();showPage()
 }
 function showPage(group,number,missing=false){
   page=state.region?null:Atlas.openChart(state,group,number,missing);
   $('mapTabs').innerHTML=page?Atlas.tabs(state,page):'';
   $('copy').innerHTML=page&&page.group!==4?Atlas.indexCard(page):routes;
   Atlas.illustrate($('copy'));
   if(page)setText('overline',page.group===4?'Wintervorrat · '+stash(Trail.stock(state)):Atlas.progress(state));
   $('copy').scrollTop=0;pins=[];
   drawChart(chartControls.view)
 }
 function drawChart(view){
   const map=$('overview'),c=map.getContext('2d');
   c.clearRect(0,0,map.width,map.height);
   if(state.valley){
     c.save();c.scale?.(map.width/720,map.height/438);
     // Keep touch, keyboard and wheel zoom in the same paper coordinates
     // as the forest chart. The smaller compass uses a different height.
     if(view?.k>1){c.translate(360,219);c.scale(view.k,view.k);c.translate(-view.x,-view.y)}
     c.scale?.(1,438/342);Guide.paintValley(c,state);c.restore();return
   }
   if(page&&Scene.chart)pins=Scene.chart(c,state,page,view)||[];
   else{
     c.drawImage($('radar'),0,0,map.width,map.height);
     c.drawImage($('needle'),0,0,map.width,map.height)
   }
 }
 $('mapTabs').onclick=e=>{
   const group=e.target.closest?.('[data-page]')?.dataset.page;
   if(mode!=='map'||blocked()||group==null)return;
   showPage(+group,undefined,page.missing);
   $('mapTabs').querySelector('[aria-pressed="true"]')?.focus({preventScroll:true})
 };
 function tapChart(x,y,scale){
   if(!page)return;
   let hit=null,best=Math.min(32,Math.max(page.group===0||page.group===3?29:21,14/scale));
   for(const p of pins){
     const d=Math.hypot(x-p.x,y-p.y);
     if(d<best){hit=p;best=d}
   }
   if(hit){showPage(page.group,hit.row.number,page.missing);return}
   if(x>=171&&x<=324&&y>=194&&y<=251)go('yard')
 }
 function backupInfo(message=''){
   candidate=null;
   const note=message?'<p role="alert">'+message+'</p>':'';
   dialog('backup','Sammy Waldlauf · V51','Spielstand',
     note+'<p>Tag '+book.day+' · '+Trail.collection(state).length+' von '+total+' Waldschätzen</p>'+
     '<p>Eine Sicherung enthält deinen Weg, den Kobel, den Wintervorrat und deine Funde. Sie bleibt auf deinem Gerät.</p>','Zur Pause')
 }
 $('backup').onclick=()=>{if(mode==='pause')backupInfo()};
 $('export').onclick=()=>{
   if(mode!=='backup')return;
   try{Backup.download(Backup.encode(save,book,keepsake,campaign.isDone(0)))}
   catch{backupInfo('Sichern fehlgeschlagen. Prüfe, ob der Browser Downloads zulässt.')}
 };
 $('import').onclick=()=>{
   if(mode!=='backup')return;
   $('saveFile').value='';$('saveFile').click()
 };
 $('saveFile').onchange=async e=>{
   const file=e.target.files?.[0];
   if(mode!=='backup'||!file)return;
   try{
     if(file.size>65536)throw Error('size');
     const record=Backup.decode(await file.text());
     if(mode!=='backup')return;
     candidate=record;
     dialog('restore','Sicherung prüfen','Spielstand laden?',
       '<p>Tag '+record.album.day+' · '+Trail.collection(record).length+' von '+total+' Waldschätzen · '+stash(record.checkpoint.found.length)+'</p>'+
       '<p>Der Spielstand auf diesem Gerät wird durch die ausgewählte Sicherung ersetzt.</p>','Abbrechen')
   }catch{if(mode==='backup')backupInfo('Diese Datei ist keine gültige Sicherung von Sammy Waldlauf.')}
 };
 $('restore').onclick=()=>{
   if(mode!=='restore'||!candidate)return;
   try{Backup.commit(storage,candidate)}
   catch{backupInfo('Laden fehlgeschlagen. Prüfe den freien Speicher im Browser.');return}
   save=candidate.checkpoint;book=candidate.album;keepsake=candidate.hammer;hasAxe=save.axe;
   previousSave=previousBook=undefined;candidate=null;campaign=createForestProgress(storage);home()
 };
 function resume(){
   if(blocked())return;
   if(mode==='way'){
     if(routeOrigin==='pause')pauseInfo();
     else{set(routeOrigin);if(routeOrigin==='nest')nestInfo();else hud()}
     return
   }
   if(mode==='backup'){pauseInfo();return}
   if(mode==='restore'){backupInfo();return}
   if(mode==='won'){home();return}
   if(mode==='photos'){
     if(fromCollection){set('nest');$('album').onclick()}
     else{pauseInfo();$('photos').focus({preventScroll:true})}
     return
   }
   if(mode==='album'){pet.exhibit=null;set('nest');Scene.reset();nestInfo();$('album').focus();return}
   if(mode==='reset'){
     if(resetOrigin==='title'){home();return}
     if(resetOrigin==='won'){finish();return}
     pauseInfo();return
   }
   if(['pause','map','blueprint'].includes(mode)){unlock();set('play');hud()}
   else start()
 }
 function finish(){
   campaign.complete(0,state);write();
   const hidden=state.crossed===3?'Sammy hat die hohle Eiche und die Moosgrotte durchquert.':state.crossed?'Sammy hat die '+(state.crossed===1?'hohle Eiche':'Moosgrotte')+' durchquert.':'';
   const gold=state.found.filter(i=>Trail.finds[i].kind==='gold').length;
   dialog('won','Waldlauf · Level 0','Wieder zu Hause!',
    toolNote()+'<p><strong>Alle zehn Waldschätze im Kobel!</strong><br>'+stash(state.found.length)+' für den Winter</p><p>Sammy ist '+(state.passed?'über den Ast und ':'über den Uferweg und ')+(state.visited===3?'beide Pfade':state.visited===2?'den Pilzpfad':'den Farnweg')+' zurück zur alten Eiche gekommen.</p>'+(hidden?'<p>'+hidden+'</p>':'')+(gold?'<p>'+gold+(gold===1?' goldene Eichel':' goldene Eicheln')+' aus den Baumkronen</p>':''),'Zum Start');
   [523,659,784,1046].forEach((n,i)=>tone(n,n,.56,.08,i*.155))
 }
 let resetOrigin='pause';
 function askRestart(){
   resetOrigin=mode;
   dialog('reset','Waldlauf · Level 0','Neu anfangen?',
     (mode==='title'&&!save?'<button class="viewChoice" data-trip="continue">Mit allen Funden weiterspielen</button>':'')+
     '<p>Beim Neustart gehen die Werkbank, ihre fünf Teile, der Hammer, die Axt, die zehn Waldschätze und die Eicheln in der Tasche zurück in den Wald. Auch der Farnstern, die Zwille, die Bachkiesel, der Leuchtkristall und der Baufortschritt im Wasserfalltal werden zurückgesetzt.</p><p>Dein bisheriger Abschluss, der Waldtag, das Fotoalbum und der eingelagerte Wintervorrat bleiben erhalten.</p>','Abbrechen')
 }
 function playButton(){
   if(!save&&campaign.isDone(0)&&Trail.completeSet({album:book}))askRestart();
   else start()
 }
 $('start').onclick=playButton;$('resume').onclick=resume;
 $('home').onclick=()=>{write();home()};
 $('again').onclick=()=>{
   if(mode==='pause'||mode==='won'){askRestart();return}
   if(mode!=='reset'||blocked())return;
   let fresh;
   try{fresh=Backup.restart(storage,book,campaign.isDone(0),state?.paceId)}
   catch{
     $('copy').textContent='Der Neustart konnte nicht gespeichert werden. Prüfe den freien Speicher und versuche es erneut.';return
   }
   keepsake=hasAxe=false;previousSave=previousBook=undefined;candidate=pet=null;
   save=fresh.checkpoint;book=fresh.album;state=null;start();write()
 };
 $('pause').onclick=pause;$('compass').onclick=overview;
 $('openMap').onclick=overview;
 function closeMap(){
   if(mode!=='map'||blocked())return;
   if(mapFromPause){pauseInfo();$('openMap').focus({preventScroll:true})}
   else{resume();$('compass').focus({preventScroll:true})}
 }
 $('closeMap').onclick=closeMap;
 $('help').onclick=()=>{
   requested=false;loadLabel=-1;
   dialog('help','Waldlauf · Level 0','So spielst du',instructions,save?'Weitergehen':'In den Wald')
 };
 function say(txt,seconds){notice=txt;expiry=state.time+seconds}
 function event(k,target){
   const achieved=Trail.recordTask(book,k);
   if(k==='crafted'||k==='built'||k==='fernStar')state.cheerAt=state.time;
   switch(k){
    case 'latch':rustle(.025,0,.16,980);tone(215,138,.095,.016);break;
    case 'step':rustle(.018,0,.071,1550);break;
    case 'valley':
      say(target,2.7);tone(528,792,.19,.018);tone(792,960,.16,.012,.09);write();break;
    case 'splash':
      rustle(.083,0,.26,675);rustle(.037,.09,.38,3380);break;
    case 'fernStar':
      say('Farnstern gefunden · Er leuchtet jetzt im Kobel!',3.6);
      Scene.emit('gold');tone(622,831,.26,.025);tone(932,1244,.3,.025,.17);write();break;
    case 'souvenir':{
      const n=Trail.tally(state);
      say(n===5&&state.valley?'5/5 · Leuchtkristall im Kobel · +4 Eicheln':state.region.item+' · '+n+'/5 · +'+(n===5?'4 Eicheln':'1 Eichel'),n===5?4.4:2.1);
      tone(741,1120,.25,.037);Scene.emit('gold');write();break
    }
    case 'lookout':say(Trail.hasPlan(state)?'Aussichtspunkt · 12 m über dem Waldboden':'Ein Bauplan auf der Plattform!',3);break;
    case 'plan':tone(520,880,.22,.023);tone(784,1046,.24,.019,.15);expiry=0;write();break;
    case 'material':{
      const n=Trail.kitCount(state);
      say(target.name+' · '+n+'/4'+(n===4?(book.built?' · Zur Werkbank':' · Werkbank fertigstellen'):
        target.key==='vine'&&!(book.kit&4)?' · Harz auf 8 m':''),3);
      tone(441+66*n,900,.19,.021);write();break
    }
    case 'crafted':
      tone(392,523,.21,.023);tone(660,784,.25,.023,.16);tone(880,1046,.3,.02,.3);
      write();pattern();break;
    case 'edge':say('Sprung halten und loslassen',2.2);break;
    case 'hidden':say('Geheimpfad entdeckt!',2.6);break;
    case 'summit':say('Ziel erreicht · '+Trail.tally(state)+'/5 · Zurück zur Eiche',3.2);write();break;
    case 'homeLap':say('Einmal um die alte Eiche!',2.45);tone(659,784,.2,.018);tone(784,986,.32,.022,.16);write();break;
    case 'birdsong':{
      const side=state.startled&&state.time-state.startled.at<.5?state.startled.bearing:
        .71*Math.sin(.53*state.time-state.yaw-state.orbit.pan);
      state.heardAt=state.time;state.heardSide=side<0?-1:1;
      tone(1740,2430,.125,.02,0,'sine',side);tone(2100,1800,.13,.016,.15,'sine',side*.94);break
    }
    case 'dry':for(let i=0;i<4;i++)rustle(.041-.006*i,i*.14,.128,1560+463*i);break;
    case 'scent':rustle(.018,0,.079,1705);rustle(.018,.138,.079,1980);break;
    case 'curio':
     Scene.emit('curio');tone(682,972,.17,.035);tone(1184,1262,.43,.042,.127);
     say(Trail.completeSet(state)?'10 von 10 · Zurück zur alten Eiche!':target.name+' · '+Trail.collection(state).length+' von '+total+' Waldschätzen',Trail.completeSet(state)?4:2.24);
     write();break;
    case 'pickup':
     Scene.emit('curio');rustle(.06);tone(460,720,.26,.034);
     say(target.name+' auf dem Rücken · Zum Bauplatz',3);write();break;
    case 'store':
     rustle(.042);tone(393,586,.11,.025,.17);tone(659,880,.16,.031,.31);
     say(stash(target)+' abgelegt · '+book.pantry+' im Korb',2.45);write();break;
    case 'deposit':
     tone(156,73,.16,.062);rustle(.044);
     say(target.name+' abgelegt · '+Trail.partCount(state)+' von 5 am Stamm',2.4);write();break;
    case 'liftWood':
     rustle(.042,0,.24,905,.31);rustle(.024,.105,.15,1610,.28);break;
    case 'fitWood':
     tone(199,99,.133,.06);rustle(.048,0,.086,743);tone(302,196,.076,.026,.037);break;
    case 'knock':
     tone(192,97,.112,.088,0,'triangle',-.26);tone(960,614,.071,.023);
     rustle(.051,0,.045,1160,-.27);break;
    case 'putDown':
     tone(238,139,.108,.056);tone(890,822,.114,.012);rustle(.022,0,.065,729);break;
    case 'replayed':expiry=0;break;
    case 'built':
     [523,659,784,1046].forEach((n,i)=>tone(n,n,.45,.05,i*.107));
     Scene.emit('gold');say('Geschafft! Die Werkbank steht.',3.1);write();break;
    case 'axe':case 'hammer':
     if(k==='axe')hasAxe=true;else keepsake=true;
     try{storage?.setItem(k==='axe'?Trail.AXE:Trail.HAMMER,'found')}catch{}
     [659,988,1319].forEach((n,j)=>tone(n,n*.998,.51,.055,.116*j));
     Scene.emit(k);say(k==='axe'?'Axt gefunden! Sammy packt sie für später ein.':'Kleinen Hammer ausgegraben! Er ist im Rucksack.',3.1);write();break;
    case 'secret':case 'nut':case 'dig':case 'gold':
     Scene.emit(k);tone(710+(state.found.length%4)*85,1130,.23,.041);
     if(k==='gold'||k==='secret')tone(1320,1760,.48,.052,.105);
     say(k==='secret'?'Versteckte Eichel gefunden!':k==='gold'?'Goldene Eichel gefunden!':k==='dig'?'Eichel ausgegraben!':'+1 Eichel',1.2);
     write();break;
    case 'tempo':say(Trail.paces[state.paceId]+' · Mit R das Tempo wechseln',1.4);write();break;
    case 'log':case 'leaveLog':expiry=0;rustle(.045);write();break;
    case 'chopReady':clear();expiry=0;rustle(.038,.19,.23,1300);break;
    case 'chop':
     tone(272,94,.12,.064,0,'triangle');tone(134,58,.15,.046);
     rustle(.083,0,.076,2730);rustle(.032,.086,.16,1120);break;
    case 'timber':
     tone(554,739,.17,.028);tone(831,1109,.22,.022,.1);say('+1 Holzscheit im Vorrat',2.45);write();break;
    case 'onDeck':say('Auf der Holzbrücke gelandet!',1.8);write();ambience();break;
    case 'stepping':if(!state.transit?.through)clear();expiry=0;rustle(.07);break;
    case 'duck':expiry=0;rustle(.044);write();break;
    case 'branch':rustle(.03);break;
    case 'drink':expiry=0;rustle(.023,0,.23,840);break;
    case 'sip':rustle(.021,0,.069,2330);tone(618,958,.089,.009,.025);tone(401,338,.08,.006,.136);break;
    case 'groom':expiry=0;stepClock=state.time+.51;rustle(.029,0,.13,1560);break;
    case 'enter':case 'exit':nextDrip=state.time+.32;expiry=0;rustle(.05,0,.26);write();ambience();break;
    case 'sniff':rustle(.037,0,.097,2080);rustle(.032,.16,.09,2540);expiry=0;break;
    case 'scratch':
      rustle(.073,0,.152,811+state.depth*48);rustle(.044,.045,.089,1750);
      tone(107+state.depth*5,54,.126,.023);break;
    case 'stopDig':expiry=0;break;
    case 'hop':case 'jump':{
     if(state.transit)clear();
     // A branch run can be paused or stopped. Sound the leap on the
     // actual take-off frame instead of scheduling it seconds ahead.
     if(state.mode==='swing'){expiry=0;break}
     const delay=state.flight?.hold||state.transit?.prep||0;
     if(delay)rustle(.055,0,.18,557);
     rustle(.07,delay,.22,945);rustle(.039,delay+.045,.106,1914);expiry=0;
     break
    }
    case 'land':case 'stone':
     Scene.emit(k);footSound(Trail.footing(state),false,true);
     if(k==='stone'&&state.mode==='water'){
       const force=state.splashes.at(-1)?.strength??1;
       rustle(.039*force,.013,.08+.08*force,2390+320*force);
       tone(536-63*force,853,.08,.008*force,.055)
     }
     break;
    case 'bark':rustle(.06,0,.24);tone(194,392,.32,.034);ambience();expiry=0;break;
    case 'halt':write();expiry=0;break;
    case 'twig':{
     const force=state.catchForce,delay=.077+.036*force;
     rustle(.048+.044*force,0,.22,1150);
     rustle(.041+.036*force,delay,.24,690);
     tone(132-25*force,74,.16,.017+.015*force,delay);
     write();ambience();expiry=0;break
    }
    case 'blocked':say('Hier geht es seitlich vorbei',1.25);break;
    case 'perch':rustle(.064,0,.24,883);write();expiry=0;break;
    case 'crown':case 'choice':case 'ground':case 'fork':
    case 'turnAround':say('Umgedreht · ↑ Weiterlaufen',1.45);break;
    case 'route':case 'bank':case 'merge':case 'river':case 'shore':case 'join':write();ambience();expiry=0;break;
    case 'more':say(objective(state),4);write();break;
    case 'won':finish();break
   }
   if(achieved){say('Tagesaufgabe geschafft · +3 Eicheln',3);tone(989,1318,.33,.041);write()}
 }
 const setText=(id,msg)=>{const e=$(id);if(e.textContent!==msg)e.textContent=msg};
 function hide(id,value){
   const el=$(id);
   if(el.hidden!==!!value)el.hidden=!!value
 }
 function disable(el,on){if(el.disabled!==on)el.disabled=on}
 function hud(){
   const s=state,o=Trail.near(s),tap=coarse(),count=Trail.collection(s).length;
   const work=Trail.workAction(s),partNear=Trail.nearbyPart(s),load=Trail.cargo(s);
   const building=String(!!s.assembly);
   if(stage.dataset.building!==building)stage.dataset.building=building;
   hide('takePlan',!Trail.canTakePlan(s));
   hide('sling',!Trail.canShoot(s));
   hide('waypost',!!(s.ascent||s.assembly||s.bound||s.charging||s.transit||s.intent||s.mode!=='walk'));
   setText('waypost',({bench:'Bauplatz',basket:'Zum Korb',yard:'Vorplatz'})[shortcut(s)]||'Wegweiser');
   const found=s.region?Trail.tally(s):count,goal=s.region?5:total;
   setText('supplyName',s.valley?'Bachkiesel':'Zuhause');
   setText('score',found+'/'+goal);
   const supply=$('supply'),label=(s.region?s.region.item:'Waldschätze')+' · '+found+' von '+goal;
   if(supply.dataset.found!==label){
     supply.dataset.found=label;
     supply.setAttribute('aria-label','Zuhause öffnen. '+label+' gefunden')
   }
   setText('zone',s.valley?(s.secret?'Geheimweg':s.z<14?'Wasserfalltal':Valley.stage(s).name):Trail.place(s));
   const part=Math.round(s.region?s.z*100/s.region.length:s.ascent?s.alt*100/12:s.homeRun?Math.abs(s.homeDistance)*100/Trail.HOME_LENGTH:s.z*100/Trail.LENGTH);
   if(part!==progress){
     progress=part;
     const bar=$('trailProgress');
     bar.style.setProperty?.('--part',String(part/100));
     bar.setAttribute('aria-label',s.region?.name||(s.ascent?'Aussichtspunkt':s.homeRun?'Eichenrunde':'Waldacht'));
     bar.setAttribute('aria-valuenow',String(part))
   }
   const ground=s.mode==='walk',rung=Trail.rung(s),door=Trail.mouth(s,1.86);
   const path=Trail.passageAt(s);
   const rooftop=door&&!s.intent&&!s.charging&&stage.dataset.spatial!=='true';
   const junction=Trail.homeJunction(s);
   const exit=s.homeRun&&!s.bound&&!s.charging&&Trail.homeBranch(s);
   const route=s.valley?Valley.pathChoice(s):null;
   const branchPath=s.valley?route:Trail.secretGate(s);
   const drop=$('drop'),title=route?route.hint+' (F)':'Hinunterspringen oder den Weg wechseln (F)';
   if(drop.title!==title)drop.title=title;
   const entrance=s.homeRun&&!s.region&&!s.ascent&&!s.bound&&!s.charging&&Math.abs(Trail.homeGap(s.z,Trail.HOME_GATE))<2.1;
   hide('drop',!path&&!rooftop&&!junction&&!entrance&&!exit&&!branchPath);
   if(exit||branchPath)setText('dropText',exit?exit.destination.name:route?route.name:s.secret?'Hauptweg':'Nebenweg');
   if(junction||entrance)setText('dropText',junction?'Rundweg':'Hinein');
   else if(rooftop)setText('dropText','Aufs Dach');
   const grasp=Trail.canGrasp(s)&&!sighting,onward=Trail.canContinue(s)&&!sighting;
   const routeChoice=!!(onward&&Trail.spurAt(s.tree));
   if(path)setText('dropText',routeChoice?'Runter':path.label);
   if(!drop.hidden){
     const link=path?(path.kind==='link'?(path.side*Trail.heading(s)>0?'right':'left'):''):
       junction||entrance?(Trail.heading(s)<0?'left':'right'):rooftop?'up':'left';
     if(drop.dataset.link!==link)drop.dataset.link=link
   }
   hide('grasp',!grasp);
   hide('onward',!onward);
   const options=$('options'),up=s.mode==='top';
   hide('detour',!routeChoice);
   if(options.dataset.route!==String(routeChoice))options.dataset.route=String(routeChoice);
   if(routeChoice)setText('detourText',s.tree.spur?'Waldacht':'Nebenweg');
   const compact=String(grasp||onward);
   if(options.dataset.grip!==compact)options.dataset.grip=compact;
   if(grasp){
     setText('graspText',up?'Auf den Ast':'Festhalten');
     if($('grasp').dataset.up!==String(up))$('grasp').dataset.up=String(up)
   }
   const showBranch=(rung>=0||up&&s.band<2);
   hide('branch',!showBranch&&!entrance);
   if(entrance)setText('branchText','Klettern');else if(showBranch)setText('branchText',grasp||onward?'Höher':'Höher klettern');
   const runUp=Trail.runningUp(s)||!!s.relay||!!s.detour,travel=runUp?'runup':s.mode;
   if(stage.dataset.travel!==travel)stage.dataset.travel=travel;
   const crest=String(Trail.readyBranch(s)>=0);
   if(stage.dataset.crest!==crest)stage.dataset.crest=crest;
   if(stick.dataset.low!==String(s.duck))stick.dataset.low=String(s.duck);
   // Follow the actual gait, including the short easing time after a change.
   const onFoot=ground||up||s.mode==='log'||s.mode==='roof'||Trail.inDen(s)||s.mode==='water';
   const moving=onFoot&&s.speed>.16&&!s.duck&&!s.crawl&&!s.charging&&!s.bound&&!s.transit&&
     !s.vault&&!s.flight&&!s.hook&&!s.wrap&&!runUp&&!s.ascent&&!s.assembly&&
     !(s.valley&&(s.valley.climbing||s.valley.swim||s.valley.raft||s.valley.swing!=null));
   // A narrow overlap keeps the label stable at the two transitions.
   const lastPace=stick.dataset.pace;
   const sprint=s.rapid>(lastPace==='sprint'?.31:.64);
   const walk=s.speed<1.38||s.creep>(lastPace==='walk'?.32:.66);
   const pace=moving?(sprint?'sprint':walk?'walk':'run'):'';
   if(lastPace!==pace){
     stick.dataset.pace=pace;
     setText('paceReadout',moving?Trail.paces[sprint?2:walk?0:1]:'')
   }
   hide('leap',!!s.ascent||!!(s.valley&&(s.valley.raft||s.valley.swing!=null||s.valley.dive||s.valley.climbing)));
   if(stage.dataset.valley!==String(!!s.valley))stage.dataset.valley=String(!!s.valley);
   const tool=Trail.reachableTool(s);
   const hideAct=(Trail.inDen(s)&&!tool)||s.mode==='roof'||(!work&&!junction&&stage.dataset.spatial==='true'&&door&&!s.intent&&!o);
   if(act.hidden!==!!(hideAct&&!s.charging))act.hidden=!!(hideAct&&!s.charging);
   const air=!!s.transit||!!s.hook||s.mode==='swing'||!!s.vault||s.mode==='digging'||!!s.assembly||!!s.chop||!!s.logCut;
   disable(act,!!s.bound||air&&!runUp||s.valley?.swing!=null||!!s.valley?.diveTime);disable($('leap'),air);
   const aiming=s.charging?'1':'0';
   if($('leap').dataset.aim!==aiming||s.charging){
     $('leap').dataset.aim=aiming;
     $('leap').dataset.drag=s.dragAim?.cancel?'cancel':s.dragAim?'aim':'';
     $('leap').querySelector('svg').style.transform=s.dragAim&&!s.dragAim.cancel?'rotate('+s.dragAim.angle+'rad)':'';
     $('power').style.transform='scaleX('+(s.charge/Trail.CHARGE)+')'
   }
   const ring=$('treeDial');
   const hideRing=!Trail.high(s)||s.mode==='swing'||s.perch>.75;
   if(ring.hidden!==hideRing)ring.hidden=hideRing;
   if(!ring.hidden)ring.style.transform='rotate('+(-s.azimuth)+'rad)';
   let txt=s.time<expiry?notice:'',left='Suchen',right='Springen',arrow='',arrow2='';
   switch(s.mode){
     case 'log':{
       const cut=Trail.atHeel(s)&&Trail.canCutLog(s);
       left=s.logRun?'Stopp':cut||s.chop||s.logCut?'Holz hacken':'Absteigen';
       arrow=s.logRun?'still':left==='Absteigen'?'down':'';
       right=Trail.atTip(s)?'Springen':'Zur Brücke';
       if(s.logRun)txt=s.logRun>0?'Anlauf zur Holzbrücke':'Zurück zum Uferweg';
       else if(s.chop||s.logCut){if(!txt)txt='Sammy spaltet ein Holzscheit'}
       else if(!txt){
         if(cut)txt=tap?'Hier kannst du ein Holzscheit abschlagen':'E zum Holzhacken · ↑ Weiter';
         else if(Trail.atHeel(s)&&!s.axe&&!Trail.hasTimber(s,Trail.LOG.id))txt='Die Axt liegt in der Hohlen Eiche. Zur Brücke geht’s auch ohne.';
         else if(Trail.atTip(s))txt=tap?'Spring auf die Holzbrücke!':'Leertaste · Auf die Holzbrücke springen';
         else txt='↑ Zur Spitze · ↓ Zurück zum Uferweg'
       }
       break
     }
     case 'roof':
       left='Weiter';arrow='up';
       if(!s.vault)txt=Trail.onRamp(s)?'Über den kleinen Stamm laufen oder abspringen':
         s.den===Trail.dens[0]&&s.z<s.den.z+3.1&&Trail.heading(s)<0?'Rechts hinunterlaufen oder abspringen':'Zum Rand laufen oder abspringen';
       break;
     case 'den':
       if(tool){
         left='Graben';
         if(s.intent?.obj===tool){left='Stopp';arrow='still';txt='Zum Erdhügel · Lenken zum Abbrechen'}
         else if(!txt)txt=tap?'Lockere Erde · Tippe auf „Graben“':'Lockere Erde · E zum Graben';
         break
       }
       if(!txt&&!s.speed)txt='↑ Weiter · ↓ Umdrehen';
       break;
     case 'fork':
       left=s.entry<0?'Pilzpfad':'Farnweg';right=s.entry<0?'Farnweg':'Pilzpfad';arrow='left';arrow2='right';
       txt='Links zum '+left+' · Rechts zum '+right;break;
     case 'water':
       left='Wenden';right=s.pace===s.waterDir?'Anhalten':'Weiter';
       arrow='down';arrow2=s.pace===s.waterDir?'still':'up';
       if(s.drink)txt='';
       else if(Trail.canDrink(s))txt=padIndex!==null?'Y zum Trinken':tap?'Sammy antippen, um zu trinken':'K zum Trinken · ↑ Weiter';
       else if(!s.speed&&!s.flight&&!s.wait)txt='↑ Zum Ufer · ↓ Umdrehen';
       break;
     case 'digging':left='Graben';txt='';break;
     case 'climb':
       if(s.detour){left='Stopp';arrow='still';txt='Zum Abzweig auf 4 m';break}
       if(s.hook){left='Festhalten';arrow='still';txt='Sammy greift unter den Ast';break}
       left=s.turn===-1?'Anhalten':'Absteigen';right=s.turn===1?'Anhalten':'Klettern';
       arrow=s.turn===-1?'still':'down';arrow2=s.turn===1?'still':'up';
       if(rung>=0){
         right='Springen';arrow2='';
         txt=tap?'Springen oder weiterklettern':'Leertaste für den Astsprung'
       }
       else if(!txt&&Math.abs(s.traverse)<.04)txt=tap?'Höhe antippen · Seitlich drehen':'Höhe anklicken · A und D zum Drehen';
       if(grasp)txt=padIndex!==null?'B zum Festhalten am Ast':tap?'„Festhalten“ zum Hangeln':'G zum Festhalten am Ast';
       break;
     case 'top':case 'swing':
       left='Absteigen';right='Springen';arrow='down';
       if(s.groom)txt=Trail.reactionText(s);
       if(!txt&&s.mode==='top'&&!s.speed&&s.impact<.37){
         const distance=Trail.landingDistance(s.tree,s.band).toFixed(1).replace('.',',')+' m';
         txt=s.band>0?(tap?'Goldene Höhe zum Springen antippen':'Zielast wählen · '+(s.band===2?'1, 2 oder 3':'1 oder 2')):
           tap?'Gold zum Ast · ↓ zum Weg':'Leertaste · '+distance+' oder F zum Weg'
       }
       if(runUp){
         left='Stopp';arrow='still';
         txt=s.detour?'Zum Abzweig auf 4 m':s.relay?(s.relay.next?.spur?'Zum Nebenweg':s.relay.stop?'Auf die andere Stammseite':'Zum nächsten Baum der Waldacht'):'Anlauf zum Ast auf '+Trail.metres(Trail.branchHeight(Trail.partner(s.tree),s.toBand))
       }
       else if(s.mode==='swing')txt='';
       else if(sighting?.cancel){right='Loslassen';txt='Loslassen zum Abbrechen'}
       else if(s.aimBand!=null){
         const span=Trail.landingDistance(s.tree,s.band,s.aimBand).toFixed(1).replace('.',',');
         const height=Trail.branchHeight(Trail.partner(s.tree),s.aimBand);
         right='Ziel '+Trail.metres(height);
         const rise=Trail.landingRise(s.tree,s.band,s.aimBand);
         txt='Ziel auf '+Trail.metres(height)+' · '+span+' m weit · '+(Math.abs(rise)<.05?'Gleiche Höhe':Trail.metres(Math.abs(rise))+(rise>0?' höher':' tiefer'))
       }
       else if(s.perch>.8&&!s.groom&&!s.impact&&s.band>0)
         txt=padIndex!==null?'A halten und mit dem Stick den Zielast wählen':tap?'„Springen“ zur goldenen Höhe ziehen':'Leertaste halten · Mit ↓ zum tieferen Ast';
       if(onward&&s.tree.spur&&!s.groom&&!s.speed&&!s.impact){
         const up=Trail.highestLanding(s.tree,s.band)>s.band;
         txt='Nebenweg · '+Trail.metres(s.alt)+(up?' · ↑ Höherer Zielast erreichbar':' · Goldene Höhe wählen')
       }else if(onward&&s.landed&&!s.groom&&!s.speed&&!s.impact){
         const steps=Math.abs(s.crownSteps||0),key=padIndex!==null?'B':tap?'„Weiter“':'V';
         txt=steps===Trail.circuit.length?'Waldacht geschafft! Alle 16 Eichen ohne Bodenkontakt':
           'Waldacht '+steps+' / '+Trail.circuit.length+' · '+key+' kurz zum Sprung, halten zum Seitenwechsel'
       }
       else if(!runUp&&s.mode==='top'&&s.perched&&!s.groom&&!s.impact&&!sighting&&s.aimBand==null&&Trail.woodLeft(s)>.08)
         txt=s.pullUp?'Sammy zieht sich hoch':s.wrap?(padIndex!==null?'↑ ↓ Hangeln · B zum Hochziehen':tap?'↑ ↓ Hangeln · „Auf den Ast“ zum Hochziehen':'↑ ↓ Hangeln · G zum Hochziehen'):
           Trail.canWrap(s)?'← → Um den Ast · ↑ ↓ Weiterlaufen':
           '↑ Zur Astspitze · '+Trail.woodLeft(s).toFixed(1).replace('.',',')+' m · ↓ Zum Stamm';
       if(sighting){left='Abbrechen';arrow='cancel'}
       break;
     case 'walk':
       if(s.charging){
         left='Abbrechen';arrow='cancel';
         if(s.dragAim?.cancel){
           right='Loslassen';txt='Loslassen zum Abbrechen · Hochziehen zum Zielen';break
         }
         const plan=Trail.plan(s);
         right=plan.range.toFixed(1).replace('.',',')+' m';
         txt=plan.roof?'Auf den Stamm · Loslassen':plan.board?'Auf den Ast springen':plan.oak?'Zum Stamm springen':
           plan.opening?'In die Öffnung springen':plan.range<.4?'Wenig Platz · Ändere die Richtung':
           s.dragAim?'Loslassen zum Springen · Zurückziehen zum Abbrechen':
           jumpStart?'Hochziehen zum Zielen · Loslassen zum Springen':'Lenken zum Zielen · Loslassen zum Springen';
         break
       }
       if(s.seekDoor||s.headToTrail){
         left='Stopp';arrow='still';
         const destination=s.seekDoor==='bench'?(book.built?'Zur Werkbank':'Zum Bauplatz'):
           s.seekDoor==='basket'?'Zum Korb':s.seekDoor==='room'?'Zum Kobel':s.headToTrail?'Zum Wald':'Zum Vorplatz';
         txt=destination+' · Lenken zum Abbrechen';break
       }
       if(s.region||s.ascent){
         left='Zur Eiche';arrow='back';
         if(s.ascent){
           if(!txt)txt=s.alt===12?(Trail.canTakePlan(s)?'Bauplan antippen oder Z drücken':'Wischen zum Umschauen'):'Auf und ab klettern';break
         }
         if(s.valley){
           const item=Valley.point(s);
           if(item&&!['secret','path'].includes(item.id)){left=item.name;arrow=''}
           else if(s.z>2&&s.z<s.region.length-1){left='Talkarte';arrow=''}
           if(!txt)txt=Guide.valleyHint(s);
           break
         }
         if(!txt)txt=branchPath?'Zwischen den Wurzeln führt ein Pfad zur Höhle.':
            s.z>=s.region.length-.1?'Wegende · Zurücklaufen oder zur Eiche':
            Trail.nextGap(s,s.dz)?.length?'Springen halten für einen weiten Satz':
            Trail.slippery(s)?'Vorsicht, Eis!':s.secret&&s.z>16&&s.z<28?'Achte auf das Funkeln im Dunkeln.':'';
         break
       }
       if(s.homeRun){
         left='Zum Wald';arrow='back';
         if(s.assembly){left='Bauen';arrow='';txt=Trail.buildLabel(s.assembly.time);break}
         if(Trail.byBasket(s)&&!s.seekDoor&&!s.headToTrail&&!s.groom){
           if(work==='store'){left='Ablegen';arrow=''}
           if(!txt)txt=work==='store'?stash(Trail.pocket(s))+' in der Tasche · In den Korb legen':
             stash(book.pantry)+' im Korb · Tasche leer';
           break
         }
         if(Trail.byBench(s)&&!s.seekDoor&&!s.headToTrail){
           if(work==='sling'){left='Zwille bauen';arrow='';txt='Bauplan · Alle vier Teile gefunden';break}
           if(Trail.hasPlan(s)&&s.album.built&&!txt)txt=Trail.hasSling(s)?'Zwille am Gurt · Z für die Zielübung':'Zwille · '+Trail.kitCount(s)+'/4 · Karte für Fundorte';
           if(work){left=work==='deposit'?'Ablegen':'Bauen';arrow=''}
           if(!txt)txt=load?load.name+' · Am Stamm ablegen':s.album.built?'Tippe auf die Werkbank, um den Bau noch mal zu sehen.':
             work==='build'?'Alle fünf Teile da · Mit dem Hammer bauen':
             Trail.partCount(s)===5?'Der Hammer liegt in der Moosgrotte.':'Werkbank · '+Trail.partCount(s)+'/5 am Stamm · Karte für Fundorte';
           break
         }
         if(s.groom)txt=Trail.reactionText(s);
         else if(!txt)txt=exit?'Abzweig · '+exit.destination.name:
           s.x<-.92&&Trail.homeGate(s)?'Seitenweg gesperrt · Bleib auf dem Rundweg':
           s.walk<1.46?'↑ Um die Eiche laufen · ↓ Umdrehen':
           entrance?'Zur Tür lenken oder „Hinein“ wählen':Math.abs(Trail.homeGap(s.z,0))<1.6?'Hier beginnt der Waldlauf':'';
         break
       }
       if(Trail.nearLog(s)){
         left='Aufsteigen';arrow='up';txt='Auf dem Stamm zur Holzbrücke';break
       }
       if(!txt&&!s.bridge&&!s.bound&&!s.intent&&s.z>=Trail.LOG.start-3.1&&s.z<Trail.LOG.heel&&Trail.heading(s)>0)
         txt='Links über den Stamm zur Holzbrücke';
       if(work==='log'||work==='unearth'){
         left=work==='log'?'Mitnehmen':'Graben';arrow='';
         txt=work==='log'?'Holzscheit · Für die Zwille':'Hier ist etwas vergraben';break
       }
       if(work==='take'){left='Mitnehmen';txt=partNear.name+' · Teil '+(partNear.id+1)+' der Werkbank';break}
       if(s.intent){
         const name={kit:'Zum Fundort',part:'Zum Werkteil',curio:'Zum Waldschatz',roof:'Auf den Stamm',door:'Zum Eingang',nut:'Zur Eichel',oak:'Zum Baum',dig:'Zum Erdhügel'}[s.intent.obj.kind];
         txt=name+' · Lenken zum Abbrechen';left='Stopp';arrow='still'
       }else if(s.groom||s.bound){
         txt=s.groom?Trail.reactionText(s):txt
       }else if((s.align||door)&&!o){
         const m=s.align||door;
         left='Hinein';arrow=m.dir===Trail.heading(s)?'up':'down';
         if(s.align)txt=m.d.name+(m.dir===Trail.heading(s)?' · Jetzt vorwärts gehen':' · Zum Eingang umdrehen');
         else if(!txt)txt=m.d.name+' · '+(tap?'Dach antippen oder hineinlaufen':'Q aufs Dach · E hinein')
       }else if(Trail.choice(s)&&!o){
         const toward=Trail.choice(s)===1;
         left=Trail.wantsLog(s)?'Uferweg':'Zum Ast';
         arrow=Trail.wantsLog(s)===toward?'left':'right';
         if(!txt&&toward&&s.diveAt==null&&s.still>.56&&s.still<5.6&&Scene.fisherVisible)
           txt=tap?'Tippe den Eisvogel am Teich an':'Klicke auf den Eisvogel am Teich';
         if(!txt)txt=!toward&&Trail.onBank(s.z)?
           s.pref===-1?'Weiter zum Uferweg':s.pref===1?'Weiter zu den Moossteinen':'Rechts zum Uferweg · Links zum Ast':
           Trail.wantsLog(s)?'Zum Ast · Geh weiter nach vorn':toward?'Geradeaus am Ufer · Rechts zum Ast':'Geradeaus am Ufer · Links zum Ast'
       }else if(o?.kind==='dig'){
         left='Graben';if(!txt)txt=tap?'Tippe auf den Hügel oder auf „Graben“':'E zum Graben'
       }else if(o?.kind==='oak'){
         left='Klettern';arrow='up';if(!txt)txt=tap?'Antippen oder anspringen':'Anspringen oder E drücken'
       }else if(!txt&&!s.h){
         if(!s.speed&&s.still>8&&s.still<12&&s.z<1.6)txt=tap?'Zum Zielen „Springen“ nach oben ziehen':'Leertaste halten und mit den Pfeiltasten zielen';
         else if(!s.speed&&s.still>=12&&s.still<16&&s.z<1.6)txt='Über „Zuhause“ kommst du in Sammys Kobel';
         else if(!s.speed&&s.still>3.7&&s.still<8&&s.z<1.6&&!count)txt=tap?'Tippe Sammy an. Was macht er wohl?':'Klicke auf Sammy oder drücke K';
         else if(s.z<1.6&&!s.round&&!count)txt=tap?'↑ Loslaufen · ↓ Umdrehen · Ziel antippen':'WASD oder Pfeiltasten · ↓ zum Umdrehen';
         else if((Trail.heading(s)>0?s.z>Trail.LENGTH-5:s.z<5))txt=count>=total?'Noch ein paar Schritte bis zur alten Eiche':'Noch '+missing(total-count)+' · Du kannst weitersuchen';
         else if(s.z>Trail.dens[0].end&&s.z<Trail.trees[0].z+2&&!s.speed)txt='Lauf auf den markierten Stamm zu'
       }
   }
   if(Trail.canUnearth(s)){left='Freilegen';arrow='';if(!txt)txt='Etwas glitzert unter dem Farn'}
   else if(!txt&&Trail.byGoldenTrail(s))txt='Folge den goldenen Pfoten zum Farn';
   if(s.scent&&s.sniffing>.44&&!txt&&!s.speed&&!s.groom)
     txt='Sammy wittert etwas '+(s.scentSide<0?'links':'rechts')+' von sich';
   if(!s.homeRun&&!txt&&ground&&s.still>9&&s.still<13&&!s.intent&&!s.charging)txt='Über „Zuhause“ kommst du in Sammys Kobel';
   if(!txt&&path&&ground){
     const key=tap?'':'F · ';
     txt=key+(path.kind==='link'?(s.side<0?'Über den Steg zum Pilzpfad':'Über den Steg zum Farnweg'):
       'Zum Bach springen oder oben weiter')
   }
   if($('what').textContent!==left||$('leapText').textContent!==right||act.dataset.arrow!==arrow||$('leap').dataset.arrow!==arrow2){
     const leap=$('leap');
     setText('what',left);setText('leapText',right);
     act.dataset.arrow=arrow;leap.dataset.arrow=arrow2;
     act.dataset.near=left==='Suchen'||s.charging||s.mode==='water'||s.mode==='climb'?'0':'1';
     leap.dataset.gold=['water','fork','climb','top'].includes(s.mode)?'1':'0';
     $('actIcon').setAttribute('href',arrow==='cancel'?'#cancel':arrow==='back'?'#chev':arrow==='still'?'#pausesym':arrow?'#jump':left==='Holz hacken'?'#hatchet':left==='Graben'||left==='Freilegen'?'#paw':left==='Bauen'?'#mallet':work&&work!=='store'?'#board':'#acorn');
     leap.querySelector('use').setAttribute('href',arrow2==='still'?'#pausesym':'#jump')
   }
   const fork=Trail.forkAhead(s),back=Trail.heading(s)<0;
   if(fork&&s.dz*fork>-.01&&!s.vault&&!s.intent&&!s.charging){
     const path=s.wishUntil>s.time?s.wish:0;
     txt=path?(path<0?'Farnweg':'Pilzpfad')+' · Zum Wechseln gegenlenken':
       back?'← Pilzpfad   ·   Farnweg →':'← Farnweg   ·   Pilzpfad →'
   }else if(!s.h&&!s.bound&&!s.charging&&s.mode==='walk'&&s.drive>.1&&Trail.clearing(s)&&!Trail.byBasket(s)&&!s.seekDoor&&!s.headToTrail)
     txt=back?'Geradeaus um die Eiche   ·   Wald →':'← Wald   ·   Geradeaus um die Eiche';
   else if(!s.seekDoor&&Trail.homeJunction(s)&&s.drive>.1)txt=back?'← Rundweg   ·   Geradeaus in den Wald':'Geradeaus in den Wald   ·   Rundweg →';
   const pathHint=!s.homeRun&&!s.seekDoor&&Trail.guide(s);
   if(pathHint&&!work&&!Trail.nearLog(s)&&s.time>=expiry&&!s.charging&&!s.intent&&!s.groom&&!s.bound&&!s.drink&&!Trail.canDrink(s)){
     if((s.mode==='walk'&&!s.align&&o?.kind!=='dig')||(s.mode==='water'&&!s.flight)||(s.mode==='fork'&&pathHint.kind==='fork'))txt=pathHint.text
   }
   if(partNear&&load&&!work)txt='Erst '+load.name+' am Stamm ablegen';
   else if(!txt&&quickTrip(s))txt=load.name+' auf dem Rücken';
   setText('hint',txt)
 }
 // Avoid waking a full controller poll on every refresh when the browser
 // can notify us about connections. Older browsers keep polling normally.
 let scanPad=true;
 const padEvents=typeof window.GamepadEvent==='function';
 if(padEvents){
   const rescan=()=>{scanPad=true};
   window.addEventListener('gamepadconnected',rescan);
   window.addEventListener('gamepaddisconnected',rescan);
   window.addEventListener('focus',rescan)
 }
 function samplePad(){
   if(!scanPad)return;
   if(typeof navigator==='undefined'||!navigator.getGamepads)return;
   let device;
   try{for(const p of navigator.getGamepads())if(p?.connected&&p.mapping==='standard'){device=p;break}}catch{return}
   if(!device&&padIndex===null){scanPad=!padEvents;return}
   if(padIndex!==null&&device?.index!==padIndex){
     endJump('pad',true);pad=readPad(null);padIndex=null;
     if(mode==='play')pause();
     return
   }
   padIndex=device.index;
   const last=pad.buttons;pad=readPad(device);
   const abort=mode==='play'&&(chargingId==='pad'||sighting?.id==='pad')&&pad.buttons.includes('duck')&&!last.includes('duck');
   if(abort)endJump('pad',true);
   else if(last.includes('jump')&&!pad.buttons.includes('jump'))endJump('pad');
   if(last.includes('duck')&&!pad.buttons.includes('duck'))checkOnward('pad');
   for(const name of pad.buttons){
     if(last.includes(name))continue;
     if(abort&&name==='duck')continue;
     if(name==='home'){
       if(mode==='nest')leaveNest();else visit();continue
     }
     if(name==='groom'&&mode==='nest'&&!pet.outside&&!pet.exhibit&&!pet.nap){petSammy();continue}
     if(mode==='nest'&&pet.outside&&!pet.entering&&name==='act'){takeCircuit(true);continue}
     if(mode==='play'){
       if(name==='jump')pressJump('pad');
       else if(name==='pause')pause();
       else if(name==='map')overview();
       else if(name==='duck'&&Trail.canContinue(state))pressOnward('pad');
       else trigger(name==='duck'&&Trail.canGrasp(state)?'grasp':name)
     }else if(name==='jump'||name==='pause'||mode==='map'&&name==='map'){
       if(mode==='title')playButton();
       else if(mode==='nest'){if(pet.outside&&name==='jump')inside();else leaveNest()}
       else if(['pause','map','way','help','album','photos','won','backup','restore'].includes(mode))resume()
     }
   }
 }
 function input(){
   if(padAimLock&&Math.hypot(pad.x,pad.z)<.32)padAimLock=false;
   if(sighting){
     if(sighting.id==='pad'){
       if(Math.abs(pad.z)<.32)sighting.pressed=false;
       if(!sighting.pressed&&Math.abs(pad.z)>.64){
         changeBranch(Math.sign(pad.z));sighting.pressed=true
       }
     }
     return {x:0,z:0}
   }
   const key=(a,b)=>Number(keys.has(a)||keys.has(b));
   const x=key('KeyD','ArrowRight')-key('KeyA','ArrowLeft'),z=key('KeyW','ArrowUp')-key('KeyS','ArrowDown');
   const controller=!padAimLock&&Math.hypot(pad.x,pad.z)>.1;
   const touch=!controller&&!x&&!z&&finger;
   return {analog:!!touch||controller&&!pad.digital&&!x&&!z,pull:touch?finger.pull:undefined,
     x:ax+(padAimLock?0:pad.x)+x,z:az+(padAimLock?0:pad.z)+z,
     hold:held!==null||keys.has('KeyE')||pad.hold,
     sprint:pad.sprint||keys.has('ShiftLeft')||keys.has('ShiftRight')||!!(state?.ascent&&finger?.fast)}
 }
 function trigger(k){
   if(mode!=='play'||state.transit||state.assembly)return;
   if(sighting){
     if(k==='act'||k==='duck')finishSight(true);
     return
   }
   if(k==='act'&&state.charging){endJump(chargingId,true);return}
   if(state.mode==='log'||k==='act'&&Trail.nearLog(state)){
     Trail.action(state,k,event);hud();return
   }
   if(k==='act'&&(state.seekDoor||state.headToTrail)){
     state.seekDoor=null;state.headToTrail=false;expiry=0;hud();return
   }
   if(k==='act'&&Trail.unearth(state,event)){hud();return}
   if(state.valley&&k==='drop'){
     if(Valley.usePath(state,event)){write();hud()}
     return
   }
   if(state.valley&&k==='act'){
     if(state.bound||state.valley.swing!=null||state.valley.diveTime)return;
     const item=Valley.point(state);
     if(item){
       if(item.id==='secret'||item.id==='path'){overview();return}
       expiry=0;
       if(Valley.act(state,event)&&item.id==='built')state.cheerAt=state.time;
       write();hud();
       if(item.id==='plan')raftPattern(true);
     }else if(state.z<=2||state.z>=state.region.length-1)go('ring');
     else overview();
     return
   }
   if(k==='act'&&Trail.workAction(state)){expiry=0;Trail.action(state,k,event);hud();return}
   if(state.ascent){if(k==='act'||k==='drop')go('ring');return}
   if(state.region&&(k==='act'||k==='drop')){
     if(k==='act')go('ring');
     else if(Trail.secretGate(state)){Trail.selectPath(state);say(state.secret?'Zum Geheimpfad':'Zum Hauptweg',1.8);hud()}
     return
   }
   if(state.homeRun&&k==='branch'&&!state.bound&&!state.charging&&Math.abs(Trail.homeGap(state.z,Trail.HOME_GATE))<2.1){go('tree');return}
   if(k==='drop'&&Trail.homeJunction(state)){takeCircuit(false);return}
   if(state.homeRun&&(k==='act'||k==='drop')){
     if(state.bound||state.charging)return;
     if(k==='act')returnToForest();
     else if(Trail.homeBranch(state))go(Trail.homeBranch(state).id);
     else if(Math.abs(Trail.homeGap(state.z,Trail.HOME_GATE))<2.1)visit(true);
     return
   }
   if(k==='act'&&state.intent&&(state.mode==='walk'||Trail.denTools.includes(state.intent.obj))){
     state.intent=state.align=null;state.duck=false;state.vx=state.vz=0;expiry=0;hud();return
   }
   if(k==='branch')k='next';
   if(k==='drop'&&Trail.mouth(state))k='roof';
   if(k==='act'&&state.mode==='walk'&&!Trail.near(state)&&!state.duck){
     const gate=Trail.mouth(state,1.86);
     if(gate&&Trail.pointTo(state,{kind:'door',den:gate.d.id,x:gate.d.x,z:gate.z},event)){
       hud();return
     }
   }
   if(k==='act'&&state.mode==='walk'&&!Trail.near(state)&&!Trail.choice(state)&&!Trail.mouth(state,1.86)&&!state.h&&!state.bound&&!state.charging){
     // The same search action now helps with the required collection.
     // Respect a hand-picked trail, even if a different slot is closer.
     if(!Trail.completeSet(state)||Trail.mapTarget(state)){
       if(!Trail.mapTarget(state)){
         const nearby=Trail.nearestTreasure(state);
         if(nearby){Trail.traceItem(state,nearby.id);write()}
       }
       const hint=Trail.guide(state);
       if(hint){say(hint.text,2.4);hud();return}
     }
     const o=Trail.closestFind(state);
     if(!o){say(objective(state),3);return}
     const dirSign=Trail.heading(state);
     const a=Math.round(Math.atan2(dirSign*(o.x-state.x),dirSign*(o.z-state.z))*4/Math.PI);
     const dir=['oben','rechts oben','rechts','rechts unten','unten','links unten','links','links oben'][(8+a)%8];
     const name={secret:'Durchgang',nut:'Eichel',dig:'Erdhügel',gold:'Baum mit goldener Eichel'}[o.kind];
     say(name+' · '+dir+' · '+Math.ceil(Math.hypot(o.x-state.x,o.z-state.z))+' m',2.55);hud();return
   }
   if(state.mode==='water'&&(k==='act'||k==='jump')){
     const onward=k==='jump'?state.waterDir:-state.waterDir;
     k=onward<0?'back':'jump'
   }else if(state.mode==='fork'&&state.entry<0&&(k==='act'||k==='jump'))k=k==='jump'?'act':'jump';
   Trail.action(state,k,event);hud()
 }
 // A tap continues the circuit on release. A hold switches sides once,
 // leaving the choice of takeoff height to the player.
 function pressOnward(id){
   if(!onwardPress&&mode==='play'&&!sighting&&Trail.canContinue(state))
     onwardPress={id,tree:state.tree,band:state.band,start:wall}
 }
 function checkOnward(id=null,cancel=false){
   const press=onwardPress;
   if(!press||id!==null&&press.id!==id)return;
   const valid=!cancel&&mode==='play'&&!sighting&&state.tree===press.tree&&state.band===press.band&&Trail.canContinue(state);
   const long=wall-press.start>=.4-1e-8;
   if(valid&&id===null&&!long)return;
   onwardPress=null;
   if(valid)trigger(long?'switch':'continue')
 }
 function pressJump(id,pointer){
   if(mode!=='play'||state.ascent||state.relay||state.detour||chargingId!==null||sighting)return;
   if(state.mode==='top'&&!state.transit){
     beginSight(id,pointer,state.band,true);return
   }
   if(state.mode!=='walk'){trigger('jump');return}
   if(state.bound){
     // Remember a second tap just before touchdown. Ignore early taps.
     if((1-state.bound.t)*state.bound.duration<.19)state.buffer=.215;
     return
   }
   if(Trail.prepare(state)){
     chargingId=id;
     // Keep the original direction through a camera turn and repeated
     // adjustments. A drag up is forward relative to Sammy's approach.
     const back=Trail.heading(state)<0;
     jumpStart=pointer?{x:pointer.clientX,y:pointer.clientY,height:viewport?.height||innerHeight,dir:back?-1:1}:null;
     hud()
   }
 }
 function aimPointer(e){
   if(sighting?.button&&sighting.id===e.pointerId){
     moveSight(e);return
   }
   if(e.pointerId!==chargingId||!jumpStart||mode!=='play'||!Number.isFinite(e.clientX)||!Number.isFinite(e.clientY))return;
   const aim=jumpDrag(jumpStart,e.clientX,e.clientY);
   if(!aim)return;
   jumpStart.active=true;jumpStart.cancel=aim.cancel;
   Trail.aimJump(state,aim)
 }
 function endJump(id,cancel=false){
   if(sighting?.button&&sighting.id===id){finishSight(cancel);return}
   if(id!==chargingId||mode!=='play')return;
   chargingId=null;jumpStart=null;
   if(cancel)Trail.cancelCharge(state);else Trail.release(state,event);
   hud()
 }
 // The gold labels, jump button, keyboard and pad share one preview and
 // release. Keep the original branch until the landing is confirmed.
 function beginSight(id,e,band,button){
   sighting={id,button,x:e?.clientX,y:e?.clientY,left:viewport?.left||0,
     width:viewport?.width||innerWidth,height:viewport?.height||innerHeight,
     tree:state.tree,level:state.band,ceiling:Trail.highestLanding(state.tree,state.band),press:state.time,first:band,band,cancel:false};
   hud()
 }
 function changeBranch(by){
   sighting.band=Trail.clamp(sighting.band+by,0,sighting.ceiling)
 }
 function moveSight(e){
   const a=sighting;
   if(!Number.isFinite(e.clientX)||!Number.isFinite(e.clientY))return;
   const step=Trail.bandSpacing(a.height);
   if(a.button)reachBranch(a,e.clientX,e.clientY,Trail.bandRow(a.height,0),step);
   else slideAim(a,e.clientX,e.clientY,step);
   preview()
 }
 function finishSight(cancel){
   const a=sighting;sighting=null;state.aimBand=null;
   // A thumb still pointing down after selecting the lowest limb must
   // return to neutral before it can start a descent on the other oak.
   if(a.id==='pad')padAimLock=Math.hypot(pad.x,pad.z)>.32;
   if(!cancel&&!a.cancel&&mode==='play'&&state.mode==='top'&&a.tree===state.tree&&state.band===a.level)
     Trail.jumpTo(state,a.band,event);
   hud()
 }
 function preview(){
   const a=sighting;
   if(!a)return;
   if(state.mode!=='top'||state.tree!==a.tree||state.band!==a.level){
     state.aimBand=null;sighting=null;return
   }
   if(a.cancel||state.perch<.75){state.aimBand=null;return}
   if(state.time-a.press<.17&&a.band===a.first)return;
   const change=state.aimBand!==a.band;
   if(Trail.aimAt(state,a.band)&&change){
     tone([523,659,784][a.band],659,.114,.022);expiry=0
   }
 }
 function zoomBy(n){
   if(!state||!['play','photo'].includes(mode))return;
   state.lensZoom=Trail.clamp((state.lensZoom||0)+n,-.35,1.08);redraw=true
 }
 $('game').onwheel=e=>{if(['photo','play'].includes(mode)){e.preventDefault();zoomBy(-e.deltaY*.0012)}};
 function startPhoto(){
   if(!state||!['play','pause'].includes(mode))return;
   photoOrigin=mode;write();set('photo');state.photo={yaw:0,pitch:0,startZoom:state.lensZoom||0};
   setText('cameraTip','Wischen zum Drehen · Zum Einblenden tippen');
   Scene.reset();redraw=true
 }
 function finishPhoto(){
   if(!state?.photo)return;
   state.lensZoom=state.photo.startZoom;delete state.photo;photoDrag=null;Scene.reset();
   if(photoOrigin==='pause')pauseInfo();else{set('play');hud()}
 }
 function openPhotos(){
   if(mode!=='pause'&&mode!=='album')return;
   fromCollection=mode==='album';
   dialog('photos','Sammys Erinnerungen','Fotoalbum','',fromCollection?'Zur Sammlung':'Zur Pause');
   closeGallery=Photos.gallery($('copy'))
 }
 $('photos').onclick=openPhotos;
 $('photo').onclick=startPhoto;$('endPhoto').onclick=finishPhoto;
 $('hidePhoto').onclick=()=>{$('cameraBar').hidden=true};
 $('farther').onclick=()=>zoomBy(-.18);$('closer').onclick=()=>zoomBy(.18);
 $('capture').onclick=()=>capturePhoto(false);
 $('downloadPhoto').onclick=()=>capturePhoto(true);
 function capturePhoto(download){
   if(mode!=='photo'||blocked()||$('capture').disabled)return;
   const entry={place:Trail.place(state),day:book.day,date:Date.now()};
   const source=$('game'),gl=document.getElementById('glForest'),snap=document.createElement('canvas');
   snap.width=source.width;snap.height=source.height;
   const c=snap.getContext('2d');
   // Read the GL layer in the same frame, before the compositor discards it.
   Scene.draw(state,wall);
   if(gl&&stage.dataset.spatial==='true')c.drawImage(gl,0,0,snap.width,snap.height);
   c.drawImage(source,0,0);
   $('capture').disabled=$('downloadPhoto').disabled=true;
   const done=message=>{$('capture').disabled=$('downloadPhoto').disabled=false;if(mode==='photo')setText('cameraTip',message)};
   try{
     snap.toBlob(async blob=>{
       if(!blob){done('Foto fehlgeschlagen. Versuche es erneut.');return}
       entry.blob=blob;
       if(!download){
         try{await Photos.save(entry);done('Im Fotoalbum gespeichert · Über die Pause öffnen');return}
         catch{} // Browser storage may be disabled or full. Offer the PNG instead.
       }
       try{Photos.download(entry);done(download?'Download gestartet':'Album nicht verfügbar · Download gestartet')}
       catch{done('Foto nicht gespeichert. Bitte prüfe den freien Speicher.')}
     },'image/png')
   }catch{done('Foto fehlgeschlagen. Versuche es erneut.')}
 }
 function move(e){
   if(photoDrag?.id===e.pointerId){
     const f=photoDrag,dx=e.clientX-f.x,dy=e.clientY-f.y;
     if(!f.dragged&&Math.hypot(dx,dy)<5)return;
     f.dragged=true;f.x=e.clientX;f.y=e.clientY;
     state.photo.yaw-=dx*6.28/(viewport?.width||innerWidth);
     state.photo.pitch=Trail.clamp(state.photo.pitch+dy*3.1/(viewport?.height||innerHeight),-.72,1.1);redraw=true;return
   }
   if(turnFinger?.id===e.pointerId){
     if(pet?.outside){
       const dx=e.clientX-turnFinger.x;
       if(Math.hypot(e.clientX-turnFinger.start,e.clientY-turnFinger.y)>6)turnFinger.dragged=true;
       pet.outlook=Trail.clamp(pet.outlook-dx*1.24/(viewport?.width||innerWidth),-.31,.31);
       turnFinger.x=e.clientX;return
     }
     if(!turnFinger.dragged&&Math.hypot(e.clientX-turnFinger.start,e.clientY-turnFinger.y)<8)return;
     turnFinger.dragged=true;
     pet.frameFace=false;pet.turntable+=(e.clientX-turnFinger.x)*6.28/(viewport?.width||innerWidth);
     turnFinger.x=e.clientX;return
   }
   if(sighting?.id===e.pointerId){
     moveSight(e);return
   }
   if(orbitFinger?.id===e.pointerId){
     const drag=orbitFinger;
     if(!drag.dragged&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<8)return;
     drag.dragged=true;
     Trail.orbit(state,(e.clientX-drag.x)/drag.width,(e.clientY-drag.y)/drag.height);
     drag.x=e.clientX;drag.y=e.clientY;return
   }
   if(!finger||finger.id!==e.pointerId)return;
   const climbing=Trail.high(state);
   const stickInput=thumb(e.clientX-finger.x,e.clientY-finger.y,finger.r,finger.free,finger.fast,climbing);
   if(stickInput.dragged){finger.tap=null;finger.dragged=true;lastStickTap=-1}
   ax=stickInput.x;az=stickInput.z;finger.fast=stickInput.fast;finger.pull=stickInput.pull;
   if(stick.dataset.fast!==String(finger.fast))stick.dataset.fast=String(finger.fast);
   // Leave visible travel between cruising and the sprint ring even after
   // the steering vector has reached unit length.
   const radius=climbing&&!state.perched||state.ascent?finger.r:
     finger.r*Math.min(1,Math.max(1,finger.pull)/Trail.SPRINT_PULL);
   knob.style.transform='translate('+ax*radius+'px,'+(-az*radius)+'px)';
 }
 function target(e){
   const x=e.clientX-(viewport?.left||0),y=e.clientY;
   const item=Scene.pick?.(x,y);
   if(item?.kind==='landing'||item?.kind==='down')return item;
   if(Trail.readyBranch(state)>=0&&Scene.atBranch?.(x,y))return {kind:'bough'};
   if(item&&item.kind!=='ripple')return item;
   if(Trail.choice(state)&&Scene.atLog?.(x,y))return {kind:state.bridge?'shore':'log'};
   return item
 }
 function touchTarget(o){
   if(!o||mode!=='play'||state.assembly)return;
   if(state.valley&&o.kind==='valleyProp'){
     const id=({chest:'plan',lever:'bridge',bench:'built'})[o.id]||o.id;
     if(Valley.point(state)?.id===id)trigger('act');
     else if(id==='built'&&Valley.status(state).plan)raftPattern();
     else say(id==='built'?'Die Truhe steht hinter dem Wasserfall.':'Geh ein Stück näher heran.',1.8);
     return
   }
   if(state.valley&&o.kind==='valleyShot'){shoot();return}
   if(o.kind==='plan'){takePlan();return}
   if(o.kind==='kit'){
     if(Trail.nearbyKit(state)===o)trigger('act');
     else if(!Trail.pointTo(state,o,event))say(o.band==null?'Gehe näher an den Fundort.':o.advice,2);
     hud();return
   }
   if(o.kind==='part'){
     if(Trail.cargo(state))say('Nur ein Teil passt auf den Rücken.',2);
     else if(Trail.nearbyPart(state)===o)trigger('act');
     else if(!Trail.pointTo(state,o,event))say('Gehe näher an das Teil heran.',2);
     hud();return
   }
   if(o.kind==='yard'){go('yard');return}
   if(o.kind==='basket'){
     if(!Trail.byBasket(state))go('basket');
     else if(Trail.workAction(state)==='store')trigger('act');
     else say(stash(book.pantry)+' im Korb',2);
     hud();return
   }
   if(o.kind==='bench'){
     if(!Trail.byBench(state))go('bench');
     else if(Trail.workAction(state))trigger('act');
     else if(Trail.replayBuild(state)){expiry=0;clear();hud()}
     else overview();
     return
   }
   if(o.kind==='wildlife'){
     const lateral=o.x-state.x-Trail.offset(state);
     const bearing=Trail.delta(Math.atan2(lateral,o.z-state.z),state.yaw);
     state.startled={id:o.id,at:state.time,bearing:Trail.clamp(bearing,-1,1)};state.listen=.68;
     if(o.species==='kingfisher'){
       state.diveAt=state.time;
       tone(2620,3830,.158,.021);tone(3470,2330,.094,.018,.14);
       say('Ein Eisvogel!',1.68)
     }else if(o.species==='woodpecker'){
       for(let j=0;j<5;j++){tone(320,135,.049,.04,j*.086);rustle(.036,j*.086,.036,685,state.startled.bearing)}
     }else if(o.species==='bird')event('birdsong');
     else if(o.species==='frog'){tone(167,78,.17,.052);tone(131,89,.103,.034,.137)}
     else rustle(.034,0,.21,1900);
     return
   }
   if(o.kind==='roof'){Trail.pointTo(state,o,event);hud();return}
   if(o.kind==='sammy'){trigger('groom');return}
   if(o.kind==='nest'){visit(true);return}
   if(o.kind==='hammer'||o.kind==='axe'){Trail.takeTool(state,o.kind==='axe'?Trail.axe:Trail.treasure);hud();return}
   if(o.kind==='landing'){Trail.jumpTo(state,o.band,event);hud();return}
   if(o.kind==='height'){Trail.seekLimb(state,o.band);hud();return}
   if(o.kind==='down'){trigger('drop');return}
   if(o.kind==='bough'){if(Trail.readyBranch(state)>=0)trigger('jump');return}
   if(o.kind==='log'||o.kind==='shore'){Trail.select(state,o.kind==='log',event);hud();return}
   if(Scene.stir?.(o)){
     if(o.kind==='meadow'){state.flushed={id:o.id,at:state.time};rustle(.082,0,.24,1900);rustle(.046,.124,.21,2720)}
     else if(o.kind==='cap'){tone(665,984,.54,.041);tone(1328,1521,.42,.03,.066)}
     else{rustle(.098,0,.32,512);tone(293,675,.13,.021)}
     return
   }
   if(Trail.pointTo(state,o,event)){expiry=0;hud()}
 }
 function grab(e,free){
   if(mode==='photo'&&free&&!photoDrag){
     e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);
     photoDrag={id:e.pointerId,x:e.clientX,y:e.clientY,dragged:false};return
   }
   if(mode==='nest'&&free&&!pet.nap){
     if(pet.outside){
       if(!turnFinger){
         e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);
         turnFinger={id:e.pointerId,x:e.clientX,start:e.clientX,y:e.clientY,dragged:false}
       }
       return
     }
     if(pet.exhibit||pet.portrait){
       if(!turnFinger){
         e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);
         turnFinger={id:e.pointerId,x:e.clientX,start:e.clientX,y:e.clientY,dragged:false,
           sammy:pet.portrait&&Scene.pick?.(e.clientX-(viewport?.left||0),e.clientY)?.kind==='sammy'};
         pet.spinAt=Infinity
       }
       return
     }
     const piece=Scene.pick?.(e.clientX-(viewport?.left||0),e.clientY);
     if(piece?.kind==='curio'&&Trail.owns(state,piece)){showPiece(piece);return}
     if(piece?.kind==='sammy')petSammy();
     else{
       const w=viewport?.width||innerWidth,h=viewport?.height||innerHeight;
       const v=Trail.hearthView(w/h);
       pet.roomTarget={x:Trail.clamp((e.clientX-(viewport?.left||0))/w-v.px,-.302,.342),
         z:Trail.clamp(v.rug-e.clientY/h,-.118,.128)}
     }
     return
   }
   if(mode!=='play'||state.transit||e.button!==0)return;
   const tap=free?target(e):null;
   if(sighting)return;
   if(tap?.rail&&tap.kind==='landing'&&state.mode==='top'&&!orbitFinger){
     e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);
     beginSight(e.pointerId,e,tap.band,false);
     return
   }
   if(free&&(stage.dataset.spatial==='true'||state.region||state.ascent||state.homeRun)&&(finger||e.clientX-(viewport?.left||0)>(viewport?.width||innerWidth)*.5)&&!orbitFinger){
     e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);
     orbitFinger={id:e.pointerId,x:e.clientX,y:e.clientY,width:viewport?.width||innerWidth,
       height:viewport?.height||innerHeight,dragged:false,tap};
     return
   }
   if(finger){
     if(tap&&finger.id!==e.pointerId){e.preventDefault();touchTarget(tap)}
     return
   }
   const r=stick.getBoundingClientRect();
   e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);
   finger={id:e.pointerId,tap,free,pressed:state.time,dragged:false,fast:false,x:free?e.clientX:r.left+r.width*.5,y:free?e.clientY:r.top+r.height*.5,r:r.width*.29};
   move(e)
 }
 function petSammy(){
   Trail.react(pet);rustle(.041,0,.12,1730);
   setText('nestStatus',Trail.reactionText(pet));
   if(pet.portrait)restTurntable()
 }
 function restTurntable(){
   turnFinger=null;pet.spinAt=stillView.matches?Infinity:pet.time+Math.max(1.79,pet.groom+.32)
 }
 for(const el of [stick,$('game')]){
   el.onpointerdown=e=>grab(e,el!==stick);el.onpointermove=move;
   el.onpointerup=e=>{
     if(photoDrag?.id===e.pointerId){
       if(!photoDrag.dragged)$('cameraBar').hidden=!$('cameraBar').hidden;
       photoDrag=null;return
     }
     if(turnFinger?.id===e.pointerId){
       if(pet.outside){const tap=!turnFinger.dragged;turnFinger=null;if(tap)inside()}
       else if(turnFinger.sammy&&!turnFinger.dragged)petSammy();
       else restTurntable();
       return
     }
     if(sighting?.id===e.pointerId){
       // Some touch screens deliver the last position only on release.
       moveSight(e);if(sighting)finishSight(false);
       return
     }
     if(orbitFinger?.id===e.pointerId){
       const drag=orbitFinger;orbitFinger=null;
       if(!drag.dragged)touchTarget(drag.tap);return
     }
     if(finger?.id!==e.pointerId)return;
     const tap=!finger.free&&!finger.dragged&&state.time-finger.pressed<.24&&mode==='play'&&
       (state.mode==='walk'||Trail.inDen(state));
     const o=finger.tap;center();
     if(tap){
       if(state.time-lastStickTap<=.34){lastStickTap=-1;trigger('duck')}
       else lastStickTap=state.time;
       return
     }
     lastStickTap=-1;touchTarget(o)
   };
   el.onlostpointercapture=el.onpointercancel=e=>{
     if(photoDrag?.id===e.pointerId)photoDrag=null;
     if(turnFinger?.id===e.pointerId)restTurntable();
     if(sighting?.id===e.pointerId)finishSight(true);
     if(orbitFinger?.id===e.pointerId)orbitFinger=null;if(finger?.id===e.pointerId){center();lastStickTap=-1}}
 }
 $('leap').onpointermove=aimPointer;
 for(const [el,k] of [[act,'act'],[$('leap'),'jump'],[$('drop'),'drop'],[$('branch'),'branch'],[$('grasp'),'grasp'],[$('onward'),'continue'],[$('detour'),'detour']]){
   el.onpointerdown=e=>{
     if(e.button!==0)return;
     e.preventDefault();el.setPointerCapture(e.pointerId);
     if(el===act)held=e.pointerId;
     if(k==='jump')pressJump(e.pointerId,e);
     else if(k==='continue')pressOnward(e.pointerId);
     else trigger(k)
   };
   el.onpointerup=e=>{
     if(held===e.pointerId)held=null;
     if(k==='jump'){aimPointer(e);endJump(e.pointerId)}
     else if(k==='continue')checkOnward(e.pointerId)
   };
   el.onpointercancel=el.onlostpointercapture=e=>{
     if(held===e.pointerId)held=null;
     if(k==='jump')endJump(e.pointerId,true);
     else if(k==='continue')checkOnward(e.pointerId,true)
   };
   el.onclick=e=>{if(e.detail===0)trigger(k)};
 }
 document.addEventListener('keydown',e=>{
   if(Scene.recovering)return;
   if(mode==='play'&&audio?.state!=='running')unlock();
   const k=e.code;
   if(mode==='range'){
     if(k==='Escape'||k==='KeyP'||k==='KeyZ'){if(!e.repeat)$('closeRange').onclick()}
     else range.key(e);
     return
   }
   if(k==='KeyZ'&&mode==='play'){
     if(!e.repeat){if(Trail.canTakePlan(state))takePlan();else shoot()}
     return
   }
   if(['play','photo'].includes(mode)&&['Equal','NumpadAdd','Minus','NumpadSubtract','Digit0'].includes(k)){
     e.preventDefault();zoomBy(k==='Digit0'?-(state.lensZoom||0):['Equal','NumpadAdd'].includes(k)?.12:-.12);return
   }
   if(mode==='photo'){
     if(!e.repeat&&['Escape','KeyB','KeyP'].includes(k))finishPhoto();
     else if(k==='Space'){e.preventDefault();if(!e.repeat)$('cameraBar').hidden=!$('cameraBar').hidden}
     else if(k==='ArrowRight'||k==='ArrowLeft'){state.photo.yaw+=k==='ArrowRight'?.09:-.09;redraw=true}
     return
   }
   if(k==='KeyB'&&!e.repeat&&['play','pause'].includes(mode)){startPhoto();return}
   if(k==='KeyH'&&!e.repeat&&['play','pause','title','won'].includes(mode)){visit();return}
   if(mode==='nest'){
     if(!pet.exhibit&&!pet.portrait&&!pet.outside&&!pet.nap&&/^(Key[WASD]|Arrow(Up|Down|Left|Right))$/.test(k)){
       e.preventDefault();keys.add(k);return
     }
     if(pet.outside&&/^(Key[WS]|Arrow(Up|Down))$/.test(k)){
       e.preventDefault();keys.add(k);
       if(!pet.entering&&!pet.doorRoute)takeCircuit(true);
       return
     }
     if(pet.outside&&!pet.entering&&!e.repeat&&k==='KeyF'){e.preventDefault();takeCircuit(true);return}
     if(k==='Tab'){
       const first=pet.nap?$('leaveNest'):pet.outside&&!pet.entering?$('directions'):pet.portrait||pet.outside?$('sleep'):$('album');
       if((e.shiftKey&&document.activeElement===first)||(!e.shiftKey&&document.activeElement===$('leaveNest'))){
         e.preventDefault();(e.shiftKey?$('leaveNest'):first).focus()
       }
     }
     if(pet.outside&&['ArrowRight','ArrowLeft'].includes(k)){
       e.preventDefault();pet.outlook=Trail.clamp(pet.outlook+(k==='ArrowRight'?.09:-.09),-.31,.31)
     }
     if((pet.exhibit||pet.portrait)&&['ArrowRight','ArrowLeft'].includes(k)){
       e.preventDefault();pet.frameFace=false;pet.turntable+=k==='ArrowRight'?.2:-.2;restTurntable()
     }
     if(!e.repeat&&k==='KeyK'&&!pet.outside&&!pet.nap&&!pet.exhibit)petSammy();
     if(!e.repeat&&['Escape','KeyH','KeyP'].includes(k))leaveNest();
     return
   }
   if(k==='Tab'&&!sheet.hidden){
     const nodes=[...sheet.querySelectorAll('summary, button:not([hidden]):not([disabled])')].filter(n=>!n.closest?.('[hidden]'));
     if((e.shiftKey&&document.activeElement===nodes[0])||(!e.shiftKey&&document.activeElement===nodes.at(-1))){
       e.preventDefault();nodes[e.shiftKey?nodes.length-1:0].focus()
     }return
   }
   if(k==='Escape'||k==='KeyP'||k==='KeyM'){
     if(!e.repeat){
       if(k==='Escape'&&mode==='play'&&sighting){e.preventDefault();finishSight(true);return}
       if(k==='Escape'&&mode==='play'&&(Trail.runningUp(state)||state.relay||state.logRun)){e.preventDefault();trigger('act');return}
       if(k==='Escape'&&mode==='play'&&state.charging){e.preventDefault();endJump(chargingId,true);return}
       if(mode==='pause'&&k==='KeyM')overview();
       else if(mode==='play'){if(k==='KeyM')overview();else pause()}
       else if(mode==='map')closeMap();
       else if(['pause','way','reset','album','photos','backup','restore','blueprint'].includes(mode))resume();
       else if(mode==='help')home()
     }return
   }
   if(e.target.closest?.('button,a')&&(k==='Enter'||(k==='Space'&&mode!=='play')))return;
   if(k==='Enter'&&mode==='title'){playButton();return}
   if(mode!=='play')return;
   if(k==='KeyN'){e.preventDefault();if(!e.repeat)trigger('detour');return}
   if(sighting?.id==='Space'&&['ArrowDown','ArrowUp','KeyW','KeyS'].includes(k)){
     e.preventDefault();if(!e.repeat)changeBranch(k==='ArrowDown'||k==='KeyS'?-1:1);
     return
   }
   if(/^(Digit|Numpad)[123]$/.test(k)&&Trail.readyBranch(state)>=0){
     e.preventDefault();
     if(sighting)finishSight(true);
     if(!e.repeat&&!Trail.jumpTo(state,Number(k.at(-1))-1,event))say('Dieser Ast liegt zu hoch.',1.4);
     hud();return
   }
   if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyW','KeyS','KeyA','KeyD','KeyE','Space','KeyC','KeyQ','KeyR','KeyK','KeyJ','KeyF','KeyG','KeyV','ShiftLeft','ShiftRight'].includes(k)){
     e.preventDefault();if(e.repeat||state.transit)return;
     keys.add(k);
     const action={KeyQ:'roof',KeyE:'act',KeyC:'duck',KeyR:'pace',KeyK:'groom',KeyJ:'branch',KeyF:'drop',KeyG:'grasp'}[k];
     if(k==='Space')pressJump(k);
     else if(k==='KeyV')pressOnward(k);
     else if(action)trigger(action);
     else if(state.mode==='fork'){
       if(k==='KeyA'||k==='ArrowLeft')Trail.choose(state,-state.entry,event);
       if(k==='KeyD'||k==='ArrowRight')Trail.choose(state,state.entry,event)
     }
   }
 });
 document.addEventListener('keyup',e=>{
   keys.delete(e.code);
   if(e.code==='Space')endJump('Space');
   else if(e.code==='KeyV')checkOnward(e.code)
 });
 function orientation(){
   last=0;acc=0;
   if(blocked()){
     clear();pause();
     if(audio?.state==='running')audio.suspend?.().catch(()=>{});
     return
   }
   redraw=true;
   if(requested&&loaded)openRequest()
 }
 document.addEventListener('visibilitychange',orientation);
 window.addEventListener('portraitchange',orientation);
 // Unlock the sound bed on the first direct gesture after opening the game.
 document.addEventListener('pointerdown',()=>{
   if(mode==='play'&&audio?.state!=='running')unlock()
 },{once:true,capture:true});
 window.addEventListener('pageshow',e=>{
   if(e.persisted){
     enabled=get()==='on';soundUI();ambience();previousSave=previousBook=undefined;
     if(mode==='title'){save=Trail.load(storage);book=Trail.readNest(storage);home()}
   }
 });
 window.addEventListener('pagehide',pause);window.addEventListener('blur',pause);
 window.addEventListener('resize',()=>{redraw=true});
 function tick(t){
   requestAnimationFrame(tick);
   if(blocked()){last=nextEco=0;return}
   // Throttle actual presentation rather than the fixed-step simulation.
   if(profileId===1&&(mode==='play'||mode==='nest')){
     if(t+.7<nextEco)return;
     nextEco=(nextEco&&t-nextEco<33?nextEco:t)+1000/30
   }else nextEco=0
   if(requested&&!loaded)loading();
   if(mode!=='range')samplePad();
   const dt=last?Math.min(.1,(t-last)/1000):0;last=t;wall+=dt;
   if(mode==='range'){range.tick(dt);return}
   if((mode==='play'||mode==='nest')&&dt)Scene.frameTime?.(dt);
   if(mode==='nest'){
     const porch=pet.outside,reacting=pet.groom;
     const motion=input();
     if(pet.doorRoute){
       let end=null;
       for(let left=dt;left>1e-8&&!end;left-=1/120)end=Trail.doorStep(pet,Math.min(left,1/120),motion,event);
       if(end?.ring){
         const heldKeys=[...keys];
         state=end.ring;pet=null;progress=-1;expiry=0;nextHud=0;
         nextSave=state.time+1;stepClock=nextWater=0;
         set('play');for(const code of heldKeys)keys.add(code);
         write();hud();Scene.draw(state,wall);redraw=false;return
       }
       if(end)nestInfo(welcome());
       Scene.draw(pet,wall);redraw=false;return
     }
     if(!pet.afterNap)Trail.roomStep(pet,dt,motion);
     if(!stillView.matches&&!porch&&!pet.portrait&&!pet.exhibit&&!pet.nap&&!pet.afterNap&&
         motion.z<-.6&&pet.roomZ<=-.113&&Math.abs(pet.roomX)<.22){
       startDoor('ring');return
     }
     if(Trail.visit(state,pet,dt)){
       write();nestInfo('Guten Morgen! Die Vögel sind schon wach.');
       tone(1380,2120,.32,.022);tone(1620,2060,.19,.021,.22)
     }
     if(pet.afterNap&&!pet.nap&&pet.wake<0){pet.afterNap=false;leaveNest();return}
     if(reacting&&!pet.groom)setText('nestStatus',pet.portrait?'':welcome());
     if(porch&&!pet.outside){
       turnFinger=null;Scene.reset();nestInfo(welcome())
     }
     if(pet.fade>0||$('veil').style.opacity!=='0')$('veil').style.opacity=String(pet.fade);
     Scene.draw(pet,wall);redraw=false;return
   }
   if(mode==='album')return;
   if(mode==='photo'){if(redraw)Scene.draw(state,wall);redraw=false;return}
   let advanced=false;
   if(mode==='play'){
     acc+=dt;
     const i=input();
     if(sighting)preview();
     if(orbitFinger?.dragged)state.orbit.hold=1.28;
     if(state.cheerAt!=null&&(Math.hypot(i.x,i.z)>.15||state.charging||state.bound||state.time-state.cheerAt>=1.2))delete state.cheerAt;
     const before=state.time,preparing=state.mode==='swing'&&state.elapsed<state.launch;
     while(acc>=1/120&&mode==='play'){
       advanced=true;
       acc-=1/120;
       const next=Trail.navigate(state,1/120,i,event);
       if(next!==state){
         if(stage.dataset.spatial!=='true')blendView();
         state=next;progress=-1;expiry=0;nextHud=0;nextSave=state.time+1;
         write();ambience()
       }
     }
     if(onwardPress)checkOnward();
     if(preparing&&state.mode==='swing'&&state.elapsed>=state.launch){
       rustle(.07,0,.22,945);rustle(.039,.045,.106,1914)
     }
     if(mode==='play'&&(state.reachedDoor||Trail.atDoor(state,i))){
       state.reachedDoor=false;visit(true);return
     }
     const splash=state.diveAt+Trail.DIVE_LENGTH*Trail.DIVE_CONTACT;
     if(before<splash&&state.time>=splash){
       rustle(.054,0,.148,2430);tone(670,1420,.116,.017,.05)
     }
     if(state.camera!==distances[cameraId]){
       const diff=distances[cameraId]-state.camera;
       state.camera+=Math.abs(diff)<.0002?diff:diff*(1-Math.exp(-dt*6))
     }
     if(state.time>=nextWater){ambience();nextWater=state.time+.35}
     if(((state.mode==='den'&&state.den.id===1)||state.valley&&state.z>102&&state.z<126)&&state.time>=nextDrip){
       const note=475+Math.random()*165;
       tone(note,note*2.35,.107,.013,0,'sine',.64*Math.cos(state.yaw+state.orbit.pan+state.z*1.19));
       tone(note*1.18,note*1.8,.21,.004,.08);
       tone(note*.98,note*1.65,.24,.0026,.192);
       nextDrip=state.time+.93+Math.random()*1.34
     }
     if(state.strike?.at>before){
       if(state.valley?.swim||state.valley?.raft)rustle(.019,0,.16,1920);
       else{footSound(state.strike.surface,state.strike.front);Scene.emit('step')}
     }
     if(state.groom&&state.time>=stepClock){
       if(state.groom>.5&&state.groom<1.78){
         const id=state.gesture.id;
         if(id==='scratch'||id==='wash'||id==='shake')rustle(id==='shake'?.049:.034,0,.11,id==='wash'?1430:2020)
         else if(id==='sniff'&&state.groom>1.3)rustle(.022,0,.075,2850)
       }
       stepClock=state.time+.163
     }
     if(state.time>=nextSave&&state.status==='play'){
       if(state.walk>0||state.homeRun||state.tree||state.mode==='water')write();else keepBook();
       nextSave=state.time+2
     }
     // Input events update immediately. Static text needs at most 30 updates/sec.
     if(state.time>=nextHud||state.charging){hud();nextHud=state.time+1/30}
   }
   // Above 120 Hz a refresh can arrive between two simulation ticks.
   // Keep input live, but do not submit identical geometry twice.
   if(state&&(redraw||mode==='play'&&advanced)){Scene.draw(state,wall);redraw=false}
 }
 function openRequest(){
   if(requested==='valley'){
     start();if(state&&!state.valley)go('1');
     return
   }
   if(requested==='nest')visit(true);else if(requested==='way'){start();wayfinder()}else start()
 }
 Scene.onRecovery?.(status=>{
   $('recovery').hidden=status==='ready';
   $('retryGraphics').hidden=status!=='failed';
   const message=status==='failed'?'Grafik nicht verfügbar. Dein gespeicherter Stand bleibt erhalten.':
      status==='canvas'?'Die vereinfachte Ansicht wird geladen …':'Der Wald wird neu gezeichnet …';
   $('recovery').querySelector('p').textContent=message;
   if(status!=='ready'){clear();document.activeElement?.blur?.();return}
   last=0;acc=0;redraw=true;
   if(requested&&loaded&&!blocked())openRequest()
 });
 Scene.ready.then(()=>{loaded=true;$('model').hidden=false;if(requested&&!blocked())openRequest()}).catch(()=>{
   requested=false;error=true;dialog('error','Sammy Waldlauf · V51','Wald nicht geladen','<p>Ein Bild fehlt. Prüfe deine Verbindung und lade das Spiel erneut.</p>','Neu laden')
 });
 home();
 $('valleyStart').onclick=()=>{
   if(mode!=='title'||blocked())return;
   unlock();requested='valley';
   if(loaded)openRequest();else loading()
 };
 if(['#spielen','#zuhause','#wegweiser','#wasserfalltal'].includes(location.hash)){
   requested=location.hash==='#wasserfalltal'?'valley':location.hash==='#wegweiser'?'way':location.hash==='#zuhause'?'nest':true;
   history.replaceState(null,'',location.pathname+location.search);
   loading()
 }
 requestAnimationFrame(tick);
})();
