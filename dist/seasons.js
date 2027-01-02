// The wildlife clock is game time. Pauses, hidden tabs and saved games never
// advance the weather or take resources away from the animal.
import {lowRoots,padClearance,station,LENGTH,UNDER,OVER,HALF_DECK,BANK,MERGE,WATER,LOG_START,LOG_END} from './course.js';
import {LOG} from './windfall.js';
import {validate as validValley} from './valley.js';
export const DAY=240, NEST='sammy-waldlauf.nest.1', NAP=5.6;
export const DIVE_LENGTH=3.24, DIVE_CONTACT=.363;
export const weatherNames=['Wechselnd','Sonne','Nieselregen','Morgennebel'];
export const curios=[
 ['hazel','Haselnuss',1.06,2.95,0,0xeeb252],
 ['walnut','Walnuss',-.99,14,0,0xcf873f],
 ['amber','Bernstein',-1.11,29.3,0,0xff963a],
 ['morel','Morchel',-1.31,50,-1,0xd78e58],
 ['wood','Birkenholz',1.15,59.15,1,0xffe6c6],
 ['feather','Eisvogelfeder',-.49,69.3,-1,0x52d6da],
 ['crystal','Bergkristall',-1.23,95.74,0,0x85ecff],
 ['cap','Violetter Lacktrichterling',1.16,101.4,0,0xe19fe9],
 ['cone','Kiefernzapfen',-.87,119.54,0,0xbb783b],
 ['drift','Treibholz',1.06,132.53,0,0xe3bc7d]
].map(([key,name,x,z,side,color],id)=>({key,name,x,z:station(z),side,color,id,kind:'curio'}));
// Short notes for the find in Sammy's cabinet. Missing entries reveal
// only the landmark, so the object itself is still a discovery.
export const observations={
 hazel:'Unter den Blättern sah ich nur die kleine helle Spitze.',
 walnut:'In ihrer Schale verlaufen lauter kleine Wege. Fast wie auf meiner Karte.',
 amber:'Wenn ich ihn gegen das Licht halte, leuchtet er wie ein Tropfen Honig.',
 morel:'Zwischen den Farnen sah der Hut aus wie eine winzige Bienenwabe.',
 wood:'Ein weißer Zweig mit schwarzen Strichen. Ich hätte ihn im Gras fast übersehen.',
 feather:'Im Schatten ist sie tiefblau. Eine kleine Drehung und sie schimmert türkis.',
 crystal:'Die drei Spitzen fangen das Licht über dem Sonnenhang ein.',
 cap:'So viel Lila unter all den grünen Farnen!',
 cone:'Auf meinem Hochwaldzapfen kann ich zwei Spiralen verfolgen.',
 drift:'Der Bach hat die Rinde fortgetragen. Das Holz fühlt sich ganz glatt an.'
};
export function tracking(s){
 const item=curios[s.album?.tracked];
 return item&&!owns(s,item)?item:null
}
export function traceItem(s,id){
 const item=curios[id];
 delete s.album.marker;
 s.album.tracked=item&&!owns(s,item)&&s.album.tracked!==id?item.id:null;
 return tracking(s)
}
const limit=(v,min,max)=>Math.min(max,Math.max(min,v));
const ease=t=>(t=limit(t,0,1),t*t*(3-2*t));
const integer=(v,max=1e7)=>Number.isInteger(v)&&v>=0&&v<=max?v:0;
// Stable IDs are shared by the map, the pieces on the back of the pack
// and the five joints at the oak. A delivery is a bit, never a counter.
export const parts=[
 ['Linker Bock','Bachweg',.68,14.23,0],
 ['Rechter Bock','Farnweg',.82,61.65,-1],
 ['Querstrebe','Pilzpfad',-.82,79.7,1],
 ['Ablage','Sonnenhang',.72,106.24,0],
 ['Werkplatte','Wipfelsteg',-.72,143.45,0]
].map(([name,place,x,z,side],id)=>({name,place,x,z,side,id,bit:1<<id,kind:'part'}));
export const ALL_PARTS=(1<<parts.length)-1;
export const cargo=s=>parts[s.album?.cargo-1]||null;
export const delivered=(s,o)=>!!(s.album?.delivered&o.bit);
export const partCount=s=>parts.filter(o=>delivered(s,o)).length;
export const inForest=(s,o)=>!delivered(s,o)&&cargo(s)!==o;
// Tree IDs are permanent. Spending a log later must not undo the cut
// or count towards the separate log in the slingshot recipe.
const timberTrees=[LOG.id]; // Uferweg
const timberMask=timberTrees.reduce((mask,id)=>mask|(1<<id),0);
export const hasTimber=(s,id)=>timberTrees.includes(id)&&!!(s.album.timber&(1<<id));
export function collectTimber(s,id){
 if(!s.axe||!timberTrees.includes(id)||hasTimber(s,id))return false;
 s.album.timber|=1<<id;
 s.album.timberCount=(s.album.timberCount||0)+1;
 return true
}
export function timberNote(album){
 const n=integer(album.timberCount,timberTrees.length);
 return n?'<p class="keepsake"><i class="timber" aria-hidden="true"></i>'+n+
   (n===1?' Holzscheit':' Holzscheite')+' im Vorrat</p>':''
}
export function archive(input={}){
 const safe=input||{};
 const items=integer(safe.items,(1<<curios.length)-1);
 const id=safe.tracked;
 const tracked=Number.isInteger(id)&&id>=0&&id<curios.length&&!(items&(1<<id))?id:null;
 const delivered=integer(safe.delivered,ALL_PARTS),load=integer(safe.cargo,parts.length);
 const plan=safe.plan===true,kit=plan?integer(safe.kit,15):0;
 const built=delivered===ALL_PARTS&&safe.built===true;
 const sling=kit===15&&built&&safe.sling===true;
 const valley=validValley(safe.valley);
 const timber=integer(safe.timber,timberMask)&timberMask;
 const timberCount=timber&&integer(safe.timberCount,timberTrees.filter(id=>timber&(1<<id)).length);
 const mark=safe.marker;
 const marker=tracked==null&&typeof mark==='string'&&(/^(part[0-4]|axe|hammer|nut\d{1,3})$/.test(mark)||
   plan&&/^kit[0-3]$/.test(mark)&&!(kit&(1<<Number(mark.at(-1)))))?mark:null;
 const p=safe.pin;
 const pin=p&&Number.isFinite(p.z)&&p.z>=0&&p.z<=LENGTH&&p.x===0&&[-1,0,1].includes(p.side)?
   {x:0,z:p.z,side:p.side}:null;
 return {...(marker?{marker}:{}),...(delivered?{delivered}:{}),
   ...(pin?{pin}:{}),...(plan?{plan:true}:{}),...(kit?{kit}:{}),...(sling?{sling:true}:{}),
   ...(load&&!(parts[load-1].bit&delivered)?{cargo:load}:{}),
   ...(built?{built:true}:{}),
   ...(timber?{timber,timberCount}:{}),
   ...(safe.gems?{gems:integer(safe.gems,1048575)}:{}),
   ...(valley?{valley}:{}),...(safe.fernStar===true?{fernStar:true}:{}),
   ...(safe.taskDay?{taskDay:integer(safe.taskDay),task:integer(safe.task,3)}:{}),items,tracked,gold:integer(safe.gold,255),
   day:integer(safe.day)||1,pantry:integer(safe.pantry),weather:integer(safe.weather,3),
   clock:Number.isFinite(safe.clock)&&safe.clock>=0&&safe.clock<DAY?safe.clock:0}
}
export function readNest(storage){
 try{return archive(JSON.parse(storage?.getItem(NEST)))}catch{return archive()}
}
export const owns=(s,o)=>!!(s.album.items&(1<<o.id));
export const collection=s=>curios.filter(o=>owns(s,o));
// The list of found IDs must survive unloading. Otherwise the same nut
// could be picked a second time on the way back. The basket and daily
// rewards share the persistent pantry, the pocket belongs to this run.
export function pocket(s){
 const run=s.homeRun||s;
 return run.status==='won'?0:Math.max(0,run.found.length-(run.banked||0))
}
export const stock=s=>s.album.pantry+pocket(s);
export const visibleNuts=s=>Math.min(6,s.album.pantry);
export function remember(s){
 if(s.status==='won'&&!s.stored){
   s.album.pantry+=s.found.length-(s.banked||0);
   s.banked=s.found.length;
   s.stored=true
 }
 return s.album
}
export function sky(album){
 const t=album.clock;
 const dawn=1-ease(t/39),evening=ease((t-144)/42);
 const mist=dawn+.78*ease((t-209)/30);
 const shower=ease((t-52)/11)*ease((108-t)/16);
 const rain=album.weather?+(album.weather===2):shower;
 const fog=album.weather?+(album.weather===3):mist;
 const dusk=evening*(1-ease((t-206)/34));
 const wind=(.46+rain*.58+.13*Math.sin(.31*t)+.12*Math.sin(.103*t));
 const night=ease((t-177)/24)*ease((240-t)/21);
 const litterWet=album.weather?rain:Math.max(rain,ease((t-55)/15)*ease((138-t)/35));
 return {rain,fog,dusk,wind,night,litterWet,phase:t<38?'Morgen':t<147?'Tag':t<195?'Abend':t<230?'Nacht':'Dämmerung'}
}
export function newDay(s){
 s.album.day++;s.album.clock=0;s.sky=sky(s.album);s.traces.length=0;s.splashes.length=0;s.rings.length=0;s.leaves.length=0;s.damp=s.wetPaws=s.tailBits=0;s.shakeDue=false;s.shakeAt=-10;
 if(s.valley&&!s.valley.swim)Object.assign(s.valley,{wet:0,soaked:false,shake:0});
 if(s.homeRun)Object.assign(s.homeRun,{damp:0,wetPaws:0,tailBits:0,shakeDue:false,shakeAt:-10});
 s.trailStep=s.walk;s.scent=null;s.listen=0
}
// A short sweep on the right half of the glass controls the orbit. Keep
// its inertia separate from the tracking solver and from locomotion.
export function orbit(s,dx,dy){
 const o=s.orbit;
 if(!['walk','climb','top','roof','water','den'].includes(s.mode)||s.bound||s.flight||s.vault||s.transfer||s.groom||s.charging)return;
 const narrow=!!s.den&&s.mode==='den';
 o.yaw=limit(o.yaw-dx*5.45,narrow?-.4:-Math.PI,narrow?.4:Math.PI);
 o.pitch=limit(o.pitch+dy*3.1,-.28,narrow?.25:.63);
 o.hold=1.28
}
export function turnBack(s){s.orbit.hold=0;s.orbit.yaw=s.orbit.pitch=0}
export function field(){
 const album=archive();
 return {album,sky:sky(album),heave:0,heaveRate:0,coast:0,touchTime:1,touchForce:0,orbit:{yaw:0,pitch:0,pan:0,tilt:0,hold:0},
  aimBand:null,sight:0,depression:0,traces:[],splashes:[],rings:[],trailStep:0,scent:null,scentSide:0,sniffing:0,listen:0,
  idleGroom:0,callAt:3.72,damp:0,wetPaws:0,tailBits:0,shakeAt:-10,shakeDue:false,leaves:[]}
}
// A brief, non-blocking glance at a new find. The eyes lead
// the head, then the lens follows. A missed item does not keep zooming
// in and out while the player stands beside it.
function noticeFind(s,onPath,kit){
 const free=s.mode==='walk'&&!s.gentle&&!s.photo&&!s.homeRun&&!s.region&&!s.bridge&&
   !s.openingPose&&!s.bound&&!s.charging&&!s.h&&!s.groom&&!s.transit&&!s.duck;
 if(!free){s.notice=null;return}
 // Cabinet items and slingshot parts have separate sets of IDs. A
 // glance at a mound is allowed only after the plan reveals it.
 const unavailable=o=>o.kind==='kit'?!kit?.includes(o)||!!(s.album.kit&o.bit):owns(s,o);
 if(s.notice){
   const o=s.notice.item;
   if(unavailable(o)||!onPath(s,o)||Math.hypot(s.x-o.x,s.z-o.z)>4.4)s.notice=null
 }
 if(!s.notice){
   const dir=s.reverse>.5?-1:1;
   const visible=o=>{
     const dz=(o.z-s.z)*dir;
     return dz>=.16&&dz<=3.32&&onPath(s,o)&&!unavailable(o)&&Math.hypot(s.x-o.x,dz)<=3.52
   };
   const item=kit?.find(o=>o.band==null&&visible(o))||curios.find(visible);
   if(item)s.notice={item,at:s.time,bearing:0}
 }
 const look=s.notice;
 if(!look)return;
 const t=s.time-look.at,dx=look.item.x-s.x,dz=look.item.z-s.z;
 const ahead=dz*Math.cos(s.yaw)+dx*Math.sin(s.yaw);
 const side=dx*Math.cos(s.yaw)-dz*Math.sin(s.yaw);
 const gate=ease((ahead+.24)/.76)*ease((1.68-t)/.56);
 look.bearing=limit(Math.atan2(side,Math.max(.43,ahead)),-.84,.84);
 look.eyes=gate*ease(t/.094);
 look.head=gate*ease((t-.05)/.21);
 look.lens=gate*ease((t-.14)/.37)*ease((1.56-t)/.65)
}
// Two mice watch the straight stretches from opposite verges. Keep the
// destination occupied until the mouse is out of sight, even on a U-turn.
export const mouseTrails=[{z:station(12.88),x:1.53},{z:station(142.6),x:-1.57}];
// Ease into a run, cross in five short bounds and settle into cover.
// The tap target follows the same arc as the paws, even on the way back.
export function mousePose(s,o){
 const dash=s.crossingMouse;
 const active=!s.gentle&&dash?.z===o.z;
 const u=active?ease((s.time-dash.at)/dash.duration):0;
 const stride=4*u*(1-u),phase=5*Math.PI*u;
 const x=o.x*(1-2.23*u),bow=active?dash.dir*.24*stride:0;
 const z=o.z+bow;
 const root=lowRoots.find(r=>!r.side&&Math.abs(r.z-z)<.6);
 const step=root?padClearance(root,x,z,0):0;
 return {x,z,run:stride*Math.sin(phase),turn:active?.28*dash.dir*stride*(1-2*u):0,
   lift:.027+step+.053*stride*Math.sin(phase)**2}
}
function startCrossing(s){
 if(s.gentle||s.region||s.homeRun||s.ascent){delete s.crossingMouse;return}
 if(s.crossingMouse){
   if(Math.abs(s.z-s.crossingMouse.z)<=11)return;
   delete s.crossingMouse
 }
 if(s.mode!=='walk'||s.bound||s.transit||s.bridge||s.speed<.28)return;
 for(const path of mouseTrails){
   const ahead=(path.z-s.z)*Math.sign(s.vz);
   if(ahead<2.6||ahead>4.65)continue;
   s.crossingMouse={z:path.z,at:s.time,dir:Math.sign(s.vz),
     duration:limit((ahead-.62)/Math.max(3.3,s.speed),.45,.95)};
   break
 }
}
export function trailLife(s,dt,emit,finds,tool,onPath,kit){
 startCrossing(s);
 noticeFind(s,onPath,kit);
 const o=s.orbit;
 if(s.aimBand!=null||s.groom||s.intent||s.flight||s.vault||s.bound||s.charging||s.transit||s.mode==='swing'||s.mode==='digging'||s.mode==='fork')turnBack(s);
 o.hold=Math.max(0,o.hold-dt*(s.speed>.2?3:1));
 // Let the player take in a chosen view from the platform. As soon as
 // the descent starts the regular climbing camera eases back into place.
 if(!o.hold&&!(s.ascent&&s.alt===12))turnBack(s);
 const rate=1-Math.exp(-dt*(o.hold?18:s.mode==='swing'||s.transit?19:5.7));
 o.pan+=(o.yaw-o.pan)*rate;o.tilt+=(o.pitch-o.tilt)*rate;
 if(Math.abs(o.pan)<.0001&&!o.yaw)o.pan=0;
 if(Math.abs(o.tilt)<.0001&&!o.pitch)o.tilt=0;
 s.album.clock+=dt;
 if(s.album.clock>=DAY){s.album.clock-=DAY;s.album.day++}
 s.sky=sky(s.album);
 // The undercoat takes several seconds to soak through. Shelter stops
 // new droplets, while drying in moving air takes longer than getting wet.
 const sheltered=s.valley?s.z>=102&&s.z<=126:!s.homeRun&&!s.region&&Math.abs(s.z-UNDER)<2.06;
 const exposure=sheltered||s.region?.id===3||s.secret&&s.z>=17&&s.z<=27?0:s.mode==='den'?0:s.sky.rain;
 const change=exposure>s.damp?.58:.039+.015*s.sky.wind;
 if(!s.valley)s.damp+=(exposure-s.damp)*(1-Math.exp(-dt*change));
 const ground=s.mode==='walk'&&!s.h&&!s.bridge&&!s.bound;
 const shore=s.bridge&&s.z>BANK&&s.z<=MERGE&&s.mode==='walk';
 const deck=!s.homeRun&&Math.abs(s.z-OVER)<HALF_DECK;
 const log=s.mode==='water'&&!s.flight&&s.z>=WATER+LOG_START-.01&&s.z<=WATER+LOG_END+.01;
 s.wetPaws=Math.max(0,s.wetPaws-dt*(.039+.017*s.speed),.84*exposure);
 if((ground||shore)&&s.sky.rain>.25&&s.speed>1.3&&!sheltered)
   s.tailBits=Math.min(1,s.tailBits+dt*.43);
 if(s.shakeDue&&(ground||shore)&&!s.charging&&!s.groom&&!s.transit&&!s.assembly&&!s.h&&s.time-s.shakeAt>2.6){
   s.shakeAt=s.time;s.shakeDue=false;emit('dry')
 }
 if(s.time-s.shakeAt<.83)s.damp*=Math.exp(-dt*1.11);
 if(deck&&!s.h&&!s.bound&&s.strike?.at===s.time){
   s.plankAt=s.time;s.plankZ=s.z;s.plankForce=s.strike.front?.58:1
 }
 const resting=ground&&!s.charging&&!s.duck&&!s.intent&&!s.groom&&!s.assembly;
 if(ground){
   for(const o of curios){
     if(!onPath(s,o)||owns(s,o)||Math.abs(o.z-s.z)>.57)continue;
     if((s.x-o.x)**2+(s.z-o.z)**2<.57**2){
       s.album.items|=1<<o.id;
       if(s.album.tracked===o.id)s.album.tracked=null;
       if(s.intent?.obj===o)s.intent=null;
       emit('curio',o)
     }
   }
 }
 // The muzzle leads toward disturbed soil, independently of the compass.
 let patch=null,d2=3.36**2;
 const inspect=o=>{
   const dx=o.x-s.x,dz=o.z-s.z,r=dx*dx+dz*dz;
   if(dz*(s.reverse>.5?-1:1)>-.67&&r<d2){patch=o;d2=r}
 };
 if(resting){
   for(const o of finds)if(o.kind==='dig'&&Math.abs(o.z-s.z)<3.36&&onPath(s,o)&&!s.found.includes(o.id))inspect(o);
 }else if(s.mode==='den'&&!s.vault&&tool&&!s[tool.kind])inspect(tool);
 if(patch&&patch!==s.scent&&s.sniffing<.1)emit('scent');
 s.scent=patch;
 const pause=s.still%8.36;
 const sample=resting&&!s.groom?.43*ease((pause-2.48)/.25)*ease((3.67-pause)/.32):0;
 s.sniffing+=((patch?1-.56*d2/11.3:sample)-s.sniffing)*(1-Math.exp(-7*dt));
 if(patch){
   const side=Math.atan2(patch.x-s.x,patch.z-s.z)-s.yaw;
   s.scentSide+=(limit(Math.atan2(Math.sin(side),Math.cos(side)),-1,1)-s.scentSide)*(1-Math.exp(-9*dt))
 }
 s.listen=Math.max(0,s.listen-dt);
 if(s.time>=s.callAt&&!s.den&&!s.transit&&s.mode!=='swing'&&!s.groom){
   s.callAt=s.time+6.46+Math.sin(s.time*7.1)*2.1;
   s.listen=.68;emit('birdsong')
 }
 const idle=s.still%15;
 s.idleGroom=resting?ease((idle-5.3)*2.5)*ease((7.7-idle)*2.4):Math.max(0,s.idleGroom-dt*6);
 while(s.leaves.length&&s.time-s.leaves[0].at>.59)s.leaves.shift();
 if(ground&&!s.gentle&&s.strike?.at===s.time&&(!s.strike.front||s.speed>3.55)&&s.speed>1.62&&
    (s.strike.surface==='earth'||s.strike.surface==='leaves')){
   if(s.leaves.length>=4)s.leaves.shift();
   s.leaves.push({at:s.time,z:s.z,x:s.x,side:s.side,yaw:s.yaw,power:limit(s.speed/4.2,.42,1),wet:s.sky.litterWet||0})
 }
 while(s.traces.length&&s.time-s.traces[0].at>7)s.traces.shift();
 while(s.splashes.length&&s.time-s.splashes[0].at>WAVE_LIFE)s.splashes.shift();
 while(s.rings.length&&s.time-s.rings[0].at>WAVE_LIFE)s.rings.shift();
 if(s.strike?.at===s.time){
   s.trailStep=s.walk;
   const sand=!s.homeRun&&!s.bridge&&ground&&s.z>=WATER-1.6&&s.z<=BANK+1.6;
   if((ground||shore||log)&&(sand||s.wetPaws>.07||s.strike.surface==='mud'||s.sky.fog>.13)){
     s.paw=-(s.paw||1);
     if(s.traces.length>=18)s.traces.shift();
     const forward=s.strike.front?.22:-.17;
     s.traces.push({x:s.x+forward*Math.sin(s.yaw),z:s.z+forward*Math.cos(s.yaw),yaw:s.yaw,paw:s.paw,side:s.side,secret:s.secret,at:s.time,ring:!!s.homeRun,bank:shore||log,log,deck,sand,wet:s.wetPaws})
   }
 }
}
export const WAVE_LIFE=1.38;
export function splash(s,contact){
 s.damp=Math.min(1,s.damp+.18);s.wetPaws=1;
 if(s.splashes.length>=4)s.splashes.shift();
 s.splashes.push({...contact,at:s.time,z:s.z})
}

// A visit uses a separate pose, so even a suspended mid-air game resumes at
// the same instant. Only the album and the morning clock are shared.
export function visitor(s){
 return {...s,mode:'nest',doorRoute:null,anticipate:0,braking:0,homeCare:s.damp>.2||s.tailBits>.15?0:-1,wake:-1,unpack:0,pillow:0,roomX:0,roomZ:0,roomYaw:.53,roomTarget:null,still:0,bagSwing:0,bagVelocity:0,heave:0,bank:0,bankRate:0,compression:0,touchTime:1,touchForce:0,time:0,groom:0,gesture:null,releasePose:null,walk:0,tree:null,h:0,impact:0,dig:null,den:null,duck:false,
  aimBand:null,sight:0,depression:0,idleGroom:0,sniffing:0,listen:0,drive:0,sway:0,spin:0,plume:0,plumeSpeed:0,traverse:0,plant:0,creep:0,poise:1,
  exhibit:null,spinAt:0,turntable:0,closeUp:false,zoom:0,region:null,valley:null,
  outside:false,entering:false,turnIn:false,outlook:0,doorTime:0,fade:0,openingPose:0,crouch:0,sleep:0,veil:0,nap:0,look:1,charging:false,flight:null,bound:null,transit:null,vault:null,transfer:null,vista:0,rise:0,rapid:0,vy:0,speed:0}
}
export function visit(s,pet,dt){
 pet.time+=dt;
 if(pet.portrait){
   const aim=pet.closeUp&&!pet.groom?1:0;
   // Ease through the shorter arc to the three-quarter reference pose.
   // A manual drag or a key press releases the automatic framing.
   if(pet.frameFace&&aim){
     const a=.299-pet.turntable;
     pet.turntable+=Math.atan2(Math.sin(a),Math.cos(a))*(pet.gentle?1:1-Math.exp(-dt*13))
   }
   pet.zoom+=(aim-pet.zoom)*(pet.gentle?1:1-Math.exp(-dt*(pet.groom?20:9)))
 }
 if(pet.outside&&pet.entering){
   pet.doorTime+=dt;
   pet.poise=pet.turnIn?1-ease(pet.doorTime/.24):0;
   pet.fade=0;
   if(pet.doorTime>=1.46){
     pet.outside=pet.entering=false;pet.poise=1;pet.fade=0
   }
 }else if(pet.fade>0)pet.fade=Math.max(0,pet.fade-dt*3.65);
 if(pet.exhibit&&pet.time>=pet.spinAt)pet.turntable+=dt*.48;
 if(pet.portrait){
   // Start with a glance and a small weight shift. Manual rotation,
   // close-up and reduced motion always have priority.
   const auto=!pet.closeUp&&!pet.gentle&&pet.time>=pet.spinAt;
   pet.turnWeight=auto?ease((pet.time-pet.spinAt)/.49):0;
   if(auto)pet.turntable+=dt*pet.turnWeight*(.858-.095*Math.cos(pet.turntable*2))
 }
 pet.groom=Math.max(0,pet.groom-dt);
 if(pet.exhibit||pet.outside||pet.portrait)return false;
 const free=pet.groom||pet.drive>.04||pet.roomTarget;
 if(free){pet.homeCare=pet.wake=-1}
 if(pet.wake>=0){
   pet.wake+=dt;
   pet.unpack=1-ease((pet.wake-1.09)/.65);
   if(pet.wake>1.78)pet.wake=-1
 }else if(!pet.nap)pet.unpack=0;
 if(pet.homeCare>=0&&!pet.nap){
   pet.homeCare+=dt;
   pet.damp*=Math.exp(-dt*.82);
   pet.tailBits=Math.max(0,pet.tailBits-dt*.72);
   s.damp=pet.damp;s.tailBits=pet.tailBits;
   if(s.valley&&!s.valley.swim)s.valley.wet=pet.damp;
   s.shakeDue=false;
   if(pet.homeCare>3.32)pet.homeCare=-1
 }
 if(!pet.nap)return false;
 pet.homeCare=pet.wake=-1;
 const a=pet.nap+=dt;
 pet.unpack=ease((a-.035)/.312);
 pet.pillow=ease((a-.794)/.174)*ease((1.397-a)/.23);
 pet.damp*=Math.exp(-2*dt);pet.tailBits=Math.max(0,pet.tailBits-dt*1.6);
 // Leave the rug, land on the bedding, then fold up. Rise before jumping down.
 pet.sleep=ease((a-.765)/.55)*ease((NAP-a-.89)/.79);
 pet.veil=ease((a-1.08)/1.21)*ease((NAP-a-1.04)/1.36);
 if(a<NAP)return false;
 newDay(s);pet.nap=pet.sleep=pet.veil=pet.damp=pet.pillow=pet.tailBits=0;pet.sky=s.sky;pet.wake=0;
 return true
}

// Both renderers and the interaction button use the same path coordinates.
// The two keepsakes are independent of the ten treasures of the main quest.
export const hasCrystal=book=>(book.gems&(31<<5))===(31<<5);
export const fernCache={x:1.04,z:18.27};
export const goldenPaws=Array.from({length:11},(_,i)=>{
 const t=i/10;
 return {z:12.98+t*4.97,x:.09+.85*t+.24*Math.sin(t*6.28)+(i%2?.115:-.115)}
});
export const byGoldenTrail=s=>!s.homeRun&&!s.region&&!s.ascent&&!s.album.fernStar&&s.mode==='walk'&&
 !s.bound&&!s.charging&&!s.intent&&!s.transit&&!s.bridge&&!s.assembly&&s.z>=12.33&&s.z<19.32;
export const canUnearth=s=>byGoldenTrail(s)&&Math.hypot(s.x-fernCache.x,s.z-fernCache.z)<.87;
export function unearth(s,emit){
 if(!canUnearth(s))return false;
 s.album.fernStar=true;
 emit('fernStar');return true
}
