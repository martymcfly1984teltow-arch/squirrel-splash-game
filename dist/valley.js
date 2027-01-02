// The same stations drive physics, art, camera, map and shooting. Coordinates
// are in metres, relative to the centreline. All heights are above the path.
const {min,max,sin,cos,abs,PI,hypot}=Math;
const clamp=(v,l=0,h=1)=>max(l,min(h,v));
const ease=t=>(t=clamp(t),t*t*(3-2*t));
const between=(z,a,b)=>z>=a&&z<=b;
export const length=168;
export const sections=[
 [0,'Verwunschener Waldeingang'],[14,'Gebirgsbach'],[38,'Hängebrücke'],
 [52,'Moosschlucht'],[80,'Großer Wasserfall'],[102,'Kristallhöhle'],
 [126,'Felsaufstieg'],[151,'Aussichtspunkt']
].map(([z,name])=>({z,name}));
export const stage=s=>sections.findLast(part=>s.z>=part.z)||sections[0];
export const pebbles=[
 {x:0,z:6},{x:.21,z:26},{x:0,z:58},{x:-.27,z:92,locked:true},{x:0,z:129,hidden:true}
];
export const stones=[
 [-.2,15.3,.57,.13],[.59,17.45,.64,.16],[-.27,19.5,.57,.1],
 [-1.02,21.6,.59,.19],[-.53,23.81,.65,.14],[.21,26,.55,.18],
 [.92,28.28,.6,.11],[.31,30.4,.61,.16],[-.2,32.58,.65,.1]
].map(([x,z,r,h])=>({x,z,r,h}));
const pools=[[14,34],[107,120]];
export const docks=[14.9,33.1,107.95,119.05];
const mooring=-1.62;
export const swimWater=z=>between(z,14,34)||between(z,107,120);
export const waterLevel=z=>-.08;
export const bridge=[38,52],log=[54,63],ravine=[67,75];
const by=(z,[a,b],blend)=>ease((z-a+blend)/blend)*ease((b+blend-z)/blend);
export function width(z,secret=false){
 if(secret&&z>=121&&z<=137)return 1.86-.66*by(z,[123,135],2);
 // More room on the entry, waterfall approach and summit. Blend to
 // the original contact widths before reaching water, ropes or rock.
 const room=.24*(1-ease((z-9)/4)+by(z,[80,93],4)+ease((z-145)/5));
 return 1.86+room-.78*by(z,bridge,1.3)-1.28*by(z,log,1.4)-1.08*by(z,ravine,1.8)
   +.59*(by(z,pools[0],1.3)+by(z,pools[1],1.3))
}
export const sidePath=z=>ease((z-121)/5.5)*ease((137-z)/5.5);
export function centre(z,secret=false){
 // The anchor, rope, bridge and handrails all lie in a vertical plane.
 const curve=1.6*sin(.105*z)+.61*sin(.29*z);
 const across=by(z,bridge,5),vine=by(z,ravine,4);
 return curve*(1-across-vine)-1.4*across+1.6*vine-(secret?4.1*sidePath(z):0)
}
export function ridge(z,secret=false){
 if(z>=121){
   // A narrow gallery emerges above the falls. The two paths meet again
   // just below the climbing wall, with level feet at either entrance.
   const wall=2*ease((z-126)/6)+10*ease((z-132)/11)+2*ease((z-143)/8);
   return wall+(secret?1.38*sidePath(z):0)
 }
 if(between(z,...bridge))return -.58*sin(PI*(z-38)/14);
 if(swimWater(z)||between(z,...ravine))return 0;
 return (.14*sin(.37*z)+.095*cos(.51*z))*(1-by(z,pools[0],3))*
   (1-by(z,[107,121],3))*(1-by(z,bridge,2))*(1-by(z,ravine,3))
}
const layout=rows=>rows.map(([id,name,x,z,h])=>({id,name,x,z,h}));
export const targets=layout([
 ['fruit','Wildapfel',1.14,11,1.82],['bridge','Brückenschalter',-.96,38,1.18],
 ['gem','Kiesel im Moos',-.72,92,1.54],['secret','Geheimschalter',-1.24,121,1.32],
 ['target1','Linke Scheibe',-1.24,159,1.23],['target2','Mittlere Scheibe',0,162,1.94],
 ['target3','Rechte Scheibe',1.24,159,1.23]
]);
export const props=layout([
 ['lever','Brückenhebel',.78,36,0],['chest','Schatztruhe',-.78,104,0],
 ['wood','Treibholz',.81,105.6,.11],['vine','Ranken',-.82,112.8,.04],
 ['wood2','Treibholz',.78,117,.05],['bench','Werkbank',.86,122,0]
]);
// Persistent quest steps. A replayed event never mints additional supplies.
const bits={plan:1,wood:2,wood2:4,vine:8,built:16,bridge:32,secret:64,gem:128,
 fruit:256,target1:512,target2:1024,target3:2048};
const has=(s,id)=>!!(s.album.valley&bits[id]);
const grant=(s,id)=>{s.album.valley=(s.album.valley||0)|bits[id]};
export function validate(n){
 if(!Number.isInteger(n)||n<0||n>4095)return 0;
 if(!(n&bits.plan))n&=~(bits.wood|bits.wood2|bits.vine);
 if((n&15)!==15)n&=~bits.built;
 return n
}
export function status(s){
 const {valley:n=0}=s.album;
 return {plan:!!(n&1),wood:!!(n&2),wood2:!!(n&4),vine:!!(n&8),built:!!(n&16),
   bridge:!!(n&32),secret:!!(n&64),gem:!!(n&128),fruit:!!(n&256),
   targets:+!!(n&512)+!!(n&1024)+!!(n&2048)}
}
export function visible(s,p){
 if(p.bit)return !(s.album.gems&p.bit)&&(!p.locked||has(s,'gem'))&&(!p.hidden||!!s.secret);
 switch(p.id){
 case 'bench':return true;
 case 'lever':return !has(s,'bridge');
 case 'chest':return !has(s,'plan');
 case 'wood':case 'vine':case 'wood2':return has(s,'plan')&&!has(s,p.id);
 default:return !has(s,p.id)
 }
}
const sling=s=>s.album.plan===true&&s.album.sling===true;
function free(s){
 return !!s.valley&&s.status==='play'&&!s.bound&&!s.charging&&s.valley.swing==null&&!s.valley.diveTime
}
export function available(s){
 if(!free(s)||!sling(s)||s.valley.climbing||s.valley.swim)return [];
 return targets.filter(p=>visible(s,p)&&abs(p.z-s.z)<=10.5)
}
// A target between Sammy and the overhead camera can occupy the whole
// screen. Leave the sling button available if he has just passed one.
export const framed=(s,p)=>s.photo||(p.z-s.z)*(s.reverse>.5?-1:1)>-1.42;
const message=(emit,text)=>emit('valley',text);
function trigger(s,id,emit){
 if(has(s,id))return false;
 grant(s,id);
 switch(id){
 case 'fruit':s.album.pantry++;message(emit,'Wildapfel geerntet · +1 Eichel');break;
 case 'bridge':message(emit,'Die Hängebrücke senkt sich.');break;
 case 'gem':message(emit,'Der Bachkiesel fällt vor den Wasserfall.');break;
 case 'secret':message(emit,'Der Geheimgang links am Höhlensee ist offen.');break;
 default:{
   const n=status(s).targets;
   if(n===3)s.album.pantry+=3;
   message(emit,n===3?'Alle Scheiben getroffen · +3 Eicheln':'Treffer · '+n+'/3');
 }
 }
 return true
}
export function hit(s,id,emit){
 return available(s).some(p=>p.id===id)&&trigger(s,id,emit)
}

// Inverse pendulum position. The rope stays taut throughout, including
// when Sammy crosses back towards the bridge.
const pivot=5.2,anchor=71,drop=pivot-1,reach=4-.174;
const line=hypot(drop,reach),arc=Math.atan2(reach,drop);
const ropeEnd=(z,y,dir)=>[1.6,y+1,-z-dir*.174];
export function vine(s){
 const v=s.valley;
 const end=v?.swing!=null?ropeEnd(s.z,s.h,v.dir):s.z<=anchor?ropeEnd(67,0,1):ropeEnd(75,0,-1);
 return {top:[1.6,pivot,-anchor],end}
}
// Both entrances are on the shared portion of the trail. Keep the lower
// gate available while the main action is building or boarding the raft.
export const entrances=[121,137];
const lowerGate=z=>between(z,119.9,122.4);
export const gate=s=>free(s)&&!s.valley.raft&&has(s,'secret')&&(lowerGate(s.z)||between(s.z,135.6,138.1));
export function switchPath(s){
 if(!gate(s))return;
 s.secret=!s.secret;
 s.x=clamp(s.x,-.92,.92)
}
const landingSide=s=>between(s.z,65.6,67)?1:between(s.z,75,76.4)?-1:0;
const atDock=z=>pools.some(([a,b])=>between(z,a-2.5,a+.5)||between(z,b-.5,b+2.5))||between(z,122.5,123.5);
const ready=s=>(s.album.valley&15)===15&&!has(s,'built');
const prompt=(id,name,hint)=>({id,name,hint});
export function pathChoice(s){
 if(!free(s)||s.valley.raft)return null;
 if(!has(s,'secret')&&lowerGate(s.z))return prompt('secret','Tor öffnen','Geheimweg zum fünften Kiesel');
 if(!gate(s))return null;
 return s.secret?prompt('path','Hauptweg','Zurück zum Hauptweg'):
   prompt('path','Geheimweg','Geheimgang über dem Wasserfall')
}
export function usePath(s,emit){
 const route=pathChoice(s);
 if(!route)return false;
 s.groom=0;
 if(route.id==='secret')grant(s,'secret');
 switchPath(s);
 message(emit,route.id==='secret'?'Tor offen · Auf dem Geheimweg':s.secret?'Zum Geheimweg':'Zum Hauptweg');
 return true
}
export function point(s){
 if(!free(s))return null;
 const v=s.valley,z=s.z;
 if(v.raft)return prompt('leave','Absteigen','Ins Wasser springen');
 if(landingSide(s))return prompt('swing','Schwingen','An der Ranke über die Schlucht');
 if(!has(s,'bridge')&&between(z,34.3,38))
   return prompt('bridge','Hebel ziehen',sling(s)?'Oder triff den Schalter mit der Zwille':'Hängebrücke absenken');
 if(!has(s,'fruit')&&abs(z-11)<1.17)return prompt('fruit','Schütteln','Den Wildapfel vom Ast lösen');
 if(!has(s,'gem')&&abs(z-92)<1.27)return prompt('gem','Moos lösen','Ein Kiesel glänzt im Moos');
 // The primary button handles the workbench first. The route button
 // remains available independently, even at the same position.
 for(const p of props){
   if(abs(z-p.z)>1.48||!visible(s,p))continue;
   if(p.id==='chest')return prompt('plan','Truhe öffnen','Bauplan für das Floß');
   if(['wood','wood2','vine'].includes(p.id))return prompt(p.id,p.name+' nehmen','Material für das Floß');
   if(p.id==='bench'&&ready(s))return prompt('built','Floß bauen','Zwei Stücke Treibholz und Ranken verbinden')
 }
 if(has(s,'built')&&atDock(z)&&(z<119.9||z>=121.55))
   return prompt('board','Floß fahren','Mit dem Stick auf dem Wasser steuern');
 const route=pathChoice(s);
 if(route)return route;
 if(v.swim)return prompt('dive','Tauchen','Sammy taucht von selbst wieder auf');
 return null
}
// Boarding and grabbing the vine use the same timed arc as a manual leap.
// The final support takes over exactly when the landing animation begins.
function hop(s,toZ,toX,endHeight,emit){
 const dz=toZ-s.z,dx=toX-s.x,range=hypot(dz,dx);
 if(range<.08)return;
 const lift=.12+range*.17,duration=.26+range*.11;
 const startHeight=bodyOffset(s);
 s.dx=dx/range;s.dz=dz/range;s.vx=s.vz=s.speed=0;
 s.bound={x:s.x,z:s.z,toX,toZ,startHeight,endHeight,range,lift,duration,t:0};
 s.gait=.93;s.vy=4*lift/duration;s.plant=s.buffer=0;
 emit('jump')
}
function grab(s){
 const v=s.valley;
 v.swing=0;v.reach=false;
 s.pathDir=v.dir;
 s.z=anchor-4*v.dir;s.x=0;s.dz=v.dir;s.dx=0;s.vx=s.vz=s.h=s.speed=0
}
export function act(s,emit){
 const choice=point(s);if(!choice)return false;
 const {id}=choice,v=s.valley;
 s.groom=0;
 switch(id){
 case 'swing':
   v.dir=landingSide(s);v.reach=true;
   hop(s,anchor-4*v.dir,0,0,emit);
   if(!s.bound){grab(s);emit('jump')}
   break;
 case 'plan':
   grant(s,'plan');message(emit,'Floßbauplan · Finde zwei Stücke Treibholz und Ranken am See.');break;
 case 'wood':case 'wood2':case 'vine':{
   grant(s,id);
   const count=+has(s,'wood')+has(s,'wood2')+has(s,'vine');
   message(emit,ready(s)?'Alles da! Zur Werkbank bei 122 m.':(id==='vine'?'Ranken':'Treibholz')+' · '+count+'/3 fürs Floß');break
 }
 case 'built':
   grant(s,'built');message(emit,'Floß fertig! Setz es hier oder am Gebirgsbach ins Wasser.');break;
 case 'path':case 'secret':return usePath(s,emit);
 case 'dive':
   v.diveTime=2.1;emit('splash');break;
 case 'board':{
   const z=docks.reduce((a,b)=>abs(a-s.z)<abs(b-s.z)?a:b);
   // Facing the water lets one forward input cross from either shore.
   s.pathDir=docks.indexOf(z)%2?-1:1;
   v.boarding=true;
   hop(s,z,mooring,.1,emit);
   s.secret=false;
   v.swim=false;v.dive=v.diveTime=v.shake=0;
   if(!s.bound){v.raft=true;v.boarding=false}
   message(emit,'Auf dem Floß · Mit dem Stick steuern');break
 }
 case 'leave':
   v.raft=false;v.swim=true;v.wet=1;v.soaked=true;emit('splash');break;
 default:return trigger(s,id,emit)
 }
 return true
}
function onStone(x,z){
 return z<14||z>34?undefined:stones.find(p=>(x-p.x)**2+(z-p.z)**2<=p.r*p.r)
}
// Lift the muzzle as the paws find a rock or the bank. This is a geometric
// transition, so even at low frame rates an edge never teleports the body.
function supportHeight(x,z,dive,time){
 if(!swimWater(z))return 0;
 let depth=waterLevel(z)-.4-.9*dive+.013*sin(5*time);
 if(z<34)for(const p of stones){
   if(abs(p.z-z)>1.16)continue;
   const rim=hypot(x-p.x,z-p.z)-p.r;
   if(rim<.42)return p.h+ease(rim/.42)*(depth-p.h)
 }
 const bank=z<=34?min(z-14,34-z):min(z-107,120-z);
 return depth*ease(bank/.56)
}
export function bodyOffset(s){
 const v=s.valley;
 if(!v)return 0;
 if(v.raft)return waterLevel(s.z)+.18+(s.gentle?0:.024*sin(s.time*3.1));
 // Interpolate between launch and support during flight; crossing a stone
 // under the arc must not cause vertical discontinuities.
 if(s.bound)return (s.bound.startHeight||0)*(1-s.bound.t)+(s.bound.endHeight||0)*s.bound.t;
 return supportHeight(s.x,s.z,v.dive,s.time)
}
function guard(s,z,from=s.z){
 if(s.valley.bridge<1&&z>37.85)return 37.85;
 if(from<=67)z=min(z,67);
 if(from>=75)z=max(z,75);
 return clamp(z,0,length)
}
export function canJump(s){
 const v=s.valley;
 return !v.raft&&v.swing==null&&!v.diveTime&&!v.climbing
}
export function jump(s,ux,uz,distance,lift,pressure){
 let toZ=guard(s,s.z+uz*distance),w=width(toZ,s.secret)-.18;
 let toX=clamp(s.x+ux*distance,-w,w);
 if(abs(uz)>.75&&toZ>=13&&toZ<=35){
   // Snap only to an adjacent reachable support in the intended direction.
   // A diagonal aim still lets the player choose the water instead.
   const dir=Math.sign(uz),candidates=stones.filter(p=>(p.z-s.z)*dir>.58&&
     hypot(p.z-s.z,p.x-s.x)<=distance+.67&&hypot(p.z-toZ,p.x-toX)<1.38);
   const nearest=candidates.sort((a,b)=>abs(a.z-toZ)-abs(b.z-toZ))[0];
   if(nearest){toZ=nearest.z;toX=nearest.x}
 }
 const startHeight=bodyOffset(s),endHeight=supportHeight(toX,toZ,0,s.time);
 lift+=max(0,endHeight-startHeight)*.37;
 return {x:s.x,z:s.z,toX,toZ,startHeight,endHeight,range:hypot(toZ-s.z,toX-s.x),lift,duration:Math.sqrt(8*lift/14.2),t:0}
}

function supports(s){
 const v=s.valley;
 v.swim=!s.bound&&!v.raft&&swimWater(s.z)&&!onStone(s.x,s.z);
 const climbing=!s.bound&&between(s.z,132,143);
 if(climbing&&!v.climbing)v.descending=s.pathDir===-1&&s.vz<0&&s.pullAction!=='turn';
 v.climbing=climbing;
 if(!v.swim)v.dive=v.diveTime=0;
 if(v.swim){v.wet=1;v.soaked=true;s.wetPaws=1}
}
export function enter(s,p={}){
 const wet=Number.isFinite(p.wet)?clamp(p.wet):s.damp||0;
 const bridge=+has(s,'bridge');
 s.valley={wet,shake:0,swim:false,dive:0,diveTime:0,swing:null,climbing:false,
   bridge,raft:has(s,'built')&&p.raft===true&&swimWater(s.z),dryFor:0,soaked:false};
 // A suspended crossing and a half-complete dive resume from a safe spot.
 if(!bridge)s.z=min(s.z,37.85);
 if(s.z>67&&s.z<75)s.z=s.z<71?67:75;
 s.secret=has(s,'secret')&&p.secret===true&&between(s.z,119.9,138.1);
 const w=s.valley.raft?-mooring:width(s.z,s.secret)-.18;
 s.x=clamp(s.x,-w,w);
 supports(s);s.damp=s.valley.wet
}
export function checkpoint(s){
 const v=s.valley;
 return {wet:v.wet,raft:v.raft||!!v.boarding,...(s.pathDir?{pathDir:s.pathDir}:{}),
   ...(v.swing!=null?{z:anchor-4*v.dir,x:0}:{})}
}
export function pace(s){
 const v=s.valley;
 if(v.raft)return 1.18;
 if(v.climbing)return .52;
 if(v.swim)return .7+.13*v.dive;
 if(between(s.z,...log))return .76;
 return 1
}
function wetCoat(s,dt,emit){
 const v=s.valley;
 const sheet=between(s.z,98.2,101.7),mist=between(s.z,91,102);
 const rain=between(s.z,102,126)?0:s.sky.rain;
 v.shake=max(0,v.shake-dt);
 if(v.swim||sheet){
   v.wet=1;v.soaked=true;v.dryFor=0;v.shake=0;s.wetPaws=1
 }else{
   const target=max(rain,mist?.61:0);
   v.wet+=((target-v.wet)*(1-Math.exp(-dt*(target>v.wet?.97:.075))));
   if(v.soaked&&!s.bound&&!v.climbing&&!s.charging&&!mist&&!swimWater(s.z)){
     v.dryFor+=dt;
     if(v.dryFor>=.42){
       v.shake=1;v.soaked=false;emit('dry')
     }
   }
   if(v.shake>0)v.wet*=Math.exp(-dt*.92)
 }
 s.damp=v.wet
}
// Handles events that must keep progressing even while the player is still,
// preparing a jump or following the vine instead of walking.
export function tick(s,dt,emit){
 const v=s.valley;
 if(has(s,'bridge')&&v.bridge<1)v.bridge=min(1,v.bridge+dt/.95);
 if(v.diveTime>0){
   v.diveTime=max(0,v.diveTime-dt);
   v.dive=ease((2.1-v.diveTime)/.46)*ease(v.diveTime/.67);
   if(!v.diveTime)emit('splash')
 }
 wetCoat(s,dt,emit);
 if(v.swing==null)return false;
 const old=s.z,t=v.swing=min(1,v.swing+dt/1.76);
 const angle=arc*cos(t*PI);
 s.z=anchor-(line*sin(angle)+.174)*v.dir;
 s.h=drop-line*cos(angle);
 s.speed=abs(s.z-old)/dt;
 if(t===1){
   s.z=anchor+4*v.dir;s.h=0;s.plant=.2;
   s.speed=0;v.swing=null;
   emit('land')
 }
 return true
}
export function step(s,prev,oldX,dt,emit){
 const v=s.valley;
 const z=guard(s,s.z,prev);
 if(z!==s.z){s.vz=0;s.z=z}
 if(!s.bound){
   if(v.boarding){v.boarding=false;v.raft=true}
   if(v.reach)grab(s)
 }
 const w=v.raft?-mooring:width(z,s.secret)-.18;
 s.x=clamp(s.x,-w,w);
 // Briefly slow down at the chest and at the final bench, even at a sprint.
 // The movement key continues to work after this one-time pause.
 if(!s.bound&&((prev<104&&z>=104&&!has(s,'plan'))||(prev<122&&z>=122&&ready(s)))){
   s.vz=s.vx=0;s.wait=.64;
   message(emit,z<110?'Öffne die Truhe hinter dem Wasserfall.':'Hier kannst du dein Floß bauen.')
 }
 if(v.raft&&!swimWater(z)){v.raft=false;message(emit,'Am Ufer · Floß angelegt')}
 if(z<119.9||z>138.1)s.secret=false;
 if(s.secret&&(prev<125&&z>=125||prev>133&&z<=133))emit('hidden');
 const swimming=v.swim;
 supports(s);
 if(!swimming&&v.swim)emit('splash');
 const d=hypot(s.x-oldX,z-prev,ridge(z,s.secret)-ridge(prev,s.secret));
 s.walk+=d;s.speed=d/dt;
 if(v.climbing)s.rise=clamp((z-prev)/dt,-1,1);
 for(const p of s.region.finds){
   if(!visible(s,p)||s.h>.62||hypot(p.z-z,p.x-s.x)>.79)continue;
   s.album.gems=(s.album.gems||0)|p.bit;
   s.album.pantry+=s.region.finds.every(k=>s.album.gems&k.bit)?4:1;
   emit('souvenir',p)
 }
 if(z>=length&&prev<length){s.vz=0;emit('summit')}
}
