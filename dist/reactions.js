// Sample in seconds on the simulation clock. The same timing drives the
// camera, paws and eyelids, even when a phone skips a display frame.
export const GROOM=2.24,RELEASE=.134;
export function carePose(s){
 let act,progress;
 if(s.nap>3.97&&s.nap<5.16){act='yawn';progress=(s.nap-3.97)/1.19}
 else if(!s.nap&&s.wake>=0&&s.wake<1.17){act='stretch';progress=s.wake/1.17}
 else if(!s.nap&&s.wake>=1.17&&s.wake<1.77){act='pack';progress=(s.wake-1.17)/.6}
 else if(!s.nap&&s.homeCare>=0&&s.homeCare<3.32){
   act=s.homeCare<1.82?'wash':'warm';
   progress=s.homeCare<1.82?s.homeCare/1.82:(s.homeCare-1.82)/1.5
 }else return null;
 return {...s,gesture:{id:act,side:1,seated:1},groom:GROOM*(1-progress)}
}
export const reactions=Object.freeze({
  scratch:'Sammy kratzt sich am Ohr.',
  wash:'Sammy putzt seine Wangen.',
  sniff:'Sammy schnuppert in die Luft.',
  listen:'Sammy spitzt die Ohren.',
  nibble:'Sammy knabbert an der Pfote.',
  shake:'Sammy schüttelt sein Fell aus.',
  reach:'Sammy reicht dir die Pfote.',
  wink:'Sammy zwinkert dir zu.',
  yawn:'Sammy gähnt herzhaft.',
  sneeze:'Sammy niest und reibt sich die Nase.',
  peek:'Kuckuck! Sammy schaut zwischen den Pfoten hervor.',
  warm:'Sammy reibt sich die Pfötchen.',
  wave:'Sammy winkt dir zu.',
  brush:'Sammy kämmt seinen Schwanz.',
  stretch:'Sammy streckt sich.',
  pack:'Sammy prüft den Verschluss seiner Tasche.',
  bow:'Sammy verbeugt sich vor dir.',
  startle:'Huch! Sammy hat sich kurz erschreckt.',
  no:'Sammy schüttelt den Kopf.',
  watch:'Sammy folgt etwas mit den Augen.',
  cuddle:'Sammy kuschelt sich in seinen Schwanz.',
  joy:'Sammy hüpft vor Freude.'
});
const ids=Object.keys(reactions);
const {sin,cos,min,max}=Math;
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
const span=(t,a,b,c,d)=>ease((t-a)/(b-a))*ease((d-t)/(d-c));
export const repertoire=()=>({left:[],last:null});

// Sample without replacement. Share only the order between a visit, the
// turntable and the trail. Their clocks and current poses stay independent.
export function react(s,random=Math.random){
 const bag=s.repertoire;
 if(!bag.left.length)bag.left=ids.slice();
 let i=Math.floor(random()*bag.left.length);
 if(bag.left[i]===bag.last)i=(i+1+Math.floor(random()*(ids.length-1)))%ids.length;
 const id=bag.last=bag.left.splice(i,1)[0];
 // A second tap starts a new gesture from the current joint positions.
 // Capture numbers only, so no queue or chain of old animations builds up.
 const from=s.groom||s.releasePose?expression(s):null;
 s.releasePose=null;
 const zoom=attention(s);
 s.gesture={id,side:random()<.5?-1:1,from,zoom,seated:Math.max(s.poise,from?.seat||0)};
 s.groom=GROOM;
 return id
}
export const reactionText=s=>s.groom?reactions[s.gesture?.id]||'':'';
export function attention(s){
 if(!s.groom)return 0;
 const start=s.gesture?.zoom||0;
 const ramp=s.mode==='top'?.66:.51;
 return (start+(1-start)*ease((GROOM-s.groom)/ramp))*ease(s.groom/ramp)
}

// Paw targets use the moving frame of the muzzle. Both wrists can reach
// independently and the digits rotate from hanging down to touching the fur.
const rest=()=>({seat:0,weight:0,yaw:0,pitch:0,roll:0,eye:0,lids:0,ears:0,tilt:0,
  up:0,lean:0,side:0,jaw:0,wink:0,gaze:0,nose:0,bristle:0,sweep:0,tip:0,lift:0,wrap:0,comb:0,check:0,hop:0,
  left:0,lx:0,ly:0,lz:0,lc:0,right:0,rx:0,ry:0,rz:0,rc:0});
const neutral=Object.freeze(rest());
const channels=Object.keys(neutral).filter(k=>k!=='seat'&&!/^[lr][xyzc]$/.test(k));
function paw(p,j,w,x,y,z,curl){
 if(j<0){p.left=w;p.lx=-x;p.ly=y;p.lz=z;p.lc=curl}
 else{p.right=w;p.rx=x;p.ry=y;p.rz=z;p.rc=curl}
}
// Input takes effect immediately. Finish lowering raised wrists during the
// first fraction of a stride without keeping any gameplay action active.
export function lowerPaws(s){
 s.releasePose={at:s.time,from:expression(s)};s.groom=0
}
export function expression(s){
 if(!s.groom||!s.gesture){
   if(!s.releasePose)return neutral;
   const {at,from}=s.releasePose;
   const weight=1-ease((s.time-at)/RELEASE);
   if(!weight)return neutral;
   const p={...from};
   for(const k of channels)p[k]*=weight;
   p.seat*=weight;
   return p
 }
 const {id,side:j,from}=s.gesture,t=GROOM-s.groom,p=rest();
 p.weight=span(t,0,.26,1.9,GROOM);
 p.seat=p.weight+(s.gesture.seated||0)*(1-ease(t/.26));
 const active=span(t,.17,.48,1.65,2.1);
 const tail=span(t,.23,.72,1.72,GROOM);
 const beat=(at,width)=>ease(1-Math.abs(t-at)/width);
 const soft=s.gentle?.45:1;
 switch(id){
  case 'scratch':{
   const rub=span(t,.4,.6,1.44,1.66),u=(t-.43)*26.7+.61*sin(8*t);
   const stroke=sin(u)*rub;
   p.roll=j*(.24*active+.052*stroke);p.pitch=-.19*active+.04*stroke;
   p.yaw=j*.18*active;p.tilt=j*(.033*cos(u-.58)*rub-.048*active);
   p.lids=.56*rub+.24*stroke;p.side=-.036*j*active;p.up=-.031*active;
   p.sweep=-.151*j*tail;p.tip=.044*j*sin(u-1.6)*rub;
   paw(p,j,active,.163+.031*(1-rub),.068+.047*stroke,-.048,-.91+.25*stroke);
   break
  }
  case 'wash':{
   // Scoop at the chin, slide up around the muzzle, wipe down outwards.
   const wipe=beat(.74,.32)+beat(1.37,.35);
   p.pitch=-.24*active-.13*wipe;p.lids=.24*active+.75*wipe;
   p.ears=-.055*wipe;p.lean=.043*active;p.up=-.029*active-.03*wipe;
   p.bristle=-.031*wipe;p.roll=.068*j*sin(10*t)*active;p.lift=.092*tail;
   for(const k of [-1,1]){
    const a=t-.042*k*j;
    const pass=span(a,.42,.711,.746,1.04)+span(a,1.07,1.35,1.39,1.74);
    const out=span(a,.65,.82,.91,1.06)+span(a,1.28,1.46,1.57,1.77);
    paw(p,k,span(a,.21,.45,1.74,2.04),.059+.056*pass+.047*out,
      -.153+.196*pass,.205-.075*pass-.073*out,-.92-.46*pass)
   }
   break
  }
  case 'sniff':{
   const inhale=beat(.59,.16)+beat(.9,.14)+beat(1.43,.2)+beat(1.69,.13);
   p.yaw=j*(.49*span(t,.25,.5,.92,1.31)-.28*span(t,1.01,1.29,1.7,2.04));
   p.up=.073*active+.017*inhale;p.lean=.043*active;
   p.pitch=.278*active+.076*inhale;p.eye=p.yaw*1.7;
   p.nose=.009*inhale;p.bristle=.026*inhale;
   p.ears=.039*active-.02*inhale;p.tip=-.2*p.yaw;p.lift=.081*tail;
   break
  }
  case 'listen':{
   const first=span(t,.22,.48,.86,1.22),second=span(t,1.03,1.32,1.72,2.09);
   const turn=j*(first-.83*second);
   p.eye=j*(span(t,.08,.28,.84,1.08)-span(t,.91,1.13,1.73,2));
   p.yaw=1.09*turn;p.side=.058*turn;p.pitch=.11*first-.132*second;
   p.roll=.33*turn;p.up=.049*active;
   p.tilt=j*(.083*beat(.33,.19)-.095*beat(1.16,.22));
   p.ears=.045*active;p.lids=.88*beat(1,.119);
   p.sweep=-.184*turn;p.tip=-.116*j*tail;p.lift=.074*second;
   break
  }
  case 'nibble':{
   const chew=span(t,.45,.61,1.55,1.78)*(.52+.48*cos(22*t+sin(9*t)));
   p.pitch=-.348*active+.055*chew;p.roll=-j*.125*active;
   p.jaw=.015*chew;p.up=-.042*active;p.lean=.041*active;p.lids=.32*active+.6*beat(1.08,.14);
   p.nose=.004*chew;p.ears=-.033*active;p.sweep=.12*j*tail;
   paw(p,j,active,.035,-.143-.01*chew,.235,-.78+.29*chew);
   paw(p,-j,span(t,.36,.63,1.49,1.9),.056,-.188,.192,-.52);
   break
  }
  case 'shake':{
   // Propagate from the head through the shoulders to the last tail bands.
   const u=22*t+1.1*sin(4*t),shiver=soft*span(t,.31,.52,1.1,1.63);
   p.yaw=.59*shiver*sin(u);p.roll=.41*shiver*cos(u);
   p.pitch=-.115*active+.137*beat(1.67,.33);p.lids=.9*span(t,.34,.51,1.14,1.54);
   p.side=.053*shiver*sin(u-1.13);p.up=-.043*active+.019*shiver*cos(u-1.12);
   p.tilt=.091*shiver*sin(u-.84);p.ears=-.053*shiver;
   p.sweep=.157*shiver*sin(u-2.27);p.tip=.207*soft*span(t,.55,.81,1.29,1.93)*sin(u-3.98);
   p.lift=-.16*active+.127*beat(1.78,.44);
   break
  }
  case 'reach':{
   const stretch=span(t,.35,.72,1.36,1.87);
   const wave=sin(10.2*(t-.71))*span(t,.68,.85,1.28,1.56);
   p.up=.038*active;p.lean=.086*stretch;p.side=-.044*j*active;
   p.pitch=-.08*stretch+.125*beat(1.55,.29);p.roll=-j*.218*active;
   p.yaw=-.071*j*active;p.ears=.039*stretch;p.lids=.96*beat(1.62,.143);
   p.sweep=.215*j*tail;p.tip=-.061*j*wave;p.lift=.073*tail;
   paw(p,j,active,.244+.056*wave,-.196+.106*stretch+.057*wave,.254+.046*stretch,-.26-.95*stretch+.31*wave);
   break
  }
  case 'wink':{
   // Squint on one side only. A short ear flick follows the lid.
   const close=span(t,.53,.694,.961,1.15),lift=beat(1.47,.31);
   p.wink=j*close;p.eye=j*(-.43*active+.25*lift);p.gaze=.25*active;
   p.roll=j*(.262*active+.095*close-.134*lift);p.yaw=-.18*j*active;
   p.pitch=.087*active-.18*close+.072*lift;p.tilt=-j*.109*beat(.92,.31);
   p.up=.032*active-.017*close;p.lean=.052*active;p.nose=.005*lift;
   p.side=.037*j*active;p.sweep=-.17*j*tail;p.tip=.158*j*beat(1.14,.42);
   break
  }
  case 'yawn':{
   const inhale=span(t,.18,.88,1.12,1.86),open=span(t,.36,.91,1.17,1.615);
   const exhale=beat(1.61,.39);
   p.pitch=.39*inhale-.26*exhale;p.lids=.37*active+.63*open;
   p.gaze=.46*inhale-.34*exhale;p.jaw=.058*open;p.nose=.006*open;
   p.up=.081*inhale-.035*exhale;p.lean=-.055*inhale+.071*exhale;
   p.roll=.12*j*inhale;p.ears=-.109*inhale;p.bristle=.026*open;
   p.lift=-.191*tail;p.sweep=.123*j*tail;
   for(const k of [-1,1])paw(p,k,active,.108+.081*inhale,-.314+.053*inhale,.18+.097*inhale,.42-.86*open);
   break
  }
  case 'sneeze':{
   const itch=beat(.34,.119)+beat(.56,.112);
   const inhale=span(t,.3,.76,.811,.962),snap=beat(.972,.159)*soft;
   const rebound=beat(1.18,.221),rub=span(t,1.115,1.34,1.71,1.983);
   p.pitch=.307*inhale-.484*snap+.094*rebound-.153*rub;
   p.lids=span(t,.714,.89,1.036,1.267)+.23*rub;p.gaze=.44*inhale;
   p.up=.052*inhale-.086*snap;p.lean=-.042*inhale+.101*snap+.031*rub;
   p.nose=.01*itch-.005*snap;p.jaw=.021*snap;p.bristle=.039*snap;
   p.ears=-.077*inhale+.082*snap;p.roll=.125*j*rub;
   p.sweep=.158*j*tail;p.lift=-.083*inhale+.16*beat(1.146,.23)*soft;
   p.tip=-.2*j*beat(1.27,.316)*soft;
   paw(p,j,rub,.058+.038*sin(19*t),-.063+.023*cos(19*t),.271,-.74);
   break
  }
  case 'peek':{
   const hide=span(t,.265,.586,.963,1.253),look=span(t,.92,1.22,1.46,1.829);
   p.pitch=-.27*hide+.139*look;p.roll=-.19*j*look;p.eye=.555*j*look;
   p.yaw=.173*j*look;p.up=-.059*hide+.045*look;p.lids=.96*hide;
   p.lean=.054*look;p.ears=-.083*hide+.048*look;p.tilt=.039*j*look;
   p.sweep=.162*j*tail;p.lift=.092*hide;p.tip=.13*j*beat(1.46,.425);
   for(const k of [-1,1]){
     const lower=k===j?span(t,.91,1.21,1.62,1.92):span(t,1.34,1.615,1.72,1.97);
     paw(p,k,span(t,.159,.559,1.7,2.025),.113+.067*lower,.006-.182*lower,.162-.029*lower,-1.34+.789*lower)
   }
   break
  }
  case 'warm':{
   const rub=span(t,.4,.613,1.47,1.72),u=18.9*t+sin(t*3);
   const stroke=.055*soft*rub*sin(u);
   p.pitch=-.327*active+.049*stroke*10;p.gaze=-.81*active;
   p.roll=.135*j*active;p.yaw=.053*j*active;p.lids=.74*beat(1.53,.174);
   p.up=-.028*rub+.056*beat(1.84,.26);p.ears=.039*rub;p.tilt=.019*sin(u-.49)*rub;
   p.sweep=-.203*j*tail;p.tip=.067*j*rub*sin(u*.5);
   for(const k of [-1,1])paw(p,k,active,.105-.065*rub,-.217+k*stroke,.162+.021*k*cos(u)*rub,-.34-.38*rub);
   break
  }
  case 'wave':{
   const arc=span(t,.32,.61,1.52,1.87),wave=arc*sin((t-.53)*13.2)*soft;
   p.yaw=-.057*j*active;p.roll=j*(.174*active-.059*wave);
   p.side=-.036*j*arc;p.pitch=.085*arc;p.eye=-.36*j*arc;
   p.lids=.82*beat(1.71,.13);p.tilt=-.069*j*beat(.74,.26);
   p.sweep=.172*j*tail;p.tip=-.092*j*wave;
   paw(p,j,active,.293+.063*wave,-.168+.216*arc-.027*wave*wave,.177+.044*arc,-.24-1.11*arc+.31*wave);
   break
  }
  case 'brush':{
   const rake=beat(.87,.285)+beat(1.44,.288);
   p.wrap=j*span(t,.14,.604,1.64,2.18);
   p.comb=span(t,.348,.68,1.654,1.97);
   p.yaw=.46*j*active;p.pitch=-.297*active-.134*rake;
   p.roll=-.136*j*active;p.gaze=-.74*active;p.side=.039*j*active;
   p.up=-.056*active-.028*rake;p.lids=.54*rake;p.ears=-.042*active;
   // The wrist follows a point on the moving tail, even as the head turns.
   p.tip=-.063*j*rake;
   paw(p,j,p.comb,.165,-.195-.138*rake,.154-.062*rake,.024+.51*rake);
   break
  }
  case 'stretch':{
   const reach=span(t,.245,.88,1.29,1.89);
   p.lean=.102*reach;p.up=.078*reach;p.pitch=.248*reach-.109*beat(1.77,.33);
   p.ears=-.067*reach;p.lids=.9*reach;p.lift=-.146*tail;p.sweep=.133*j*tail;
   for(const k of [-1,1]){
     const out=span(t-.041*k*j,.263,.891,1.269,1.854);
     paw(p,k,active,.134+.079*out,-.251+.249*out,.202+.101*out,-.31-.53*out)
   }
   break
  }
  case 'pack':{
   // The satchel sits on the same flank on both turns of the path.
   p.check=span(t,.285,.682,1.536,1.974);
   p.yaw=1.28*active;p.pitch=-.87*active+.088*beat(1.6,.33);
   p.gaze=-.79*active;p.eye=.73*active;p.roll=.152*active;
   p.lean=.059*active;p.up=-.062*active;p.side=.035*active;
   p.tilt=.057*beat(.7,.19);p.sweep=-.17*tail;
   p.tip=.064*beat(1.397,.24);p.right=p.check;p.rc=.94;p.rx=.17;p.ry=-.225;
   break
  }
  case 'bow':{
   const dip=span(t,.312,.864,1.21,1.756),rise=beat(1.829,.3);
   p.up=-.163*dip+.021*rise;p.lean=.196*dip;p.pitch=-.544*dip+.096*rise;
   p.lids=.957*dip;p.ears=-.057*dip;p.lift=.123*tail;p.sweep=-.102*j*tail;
   for(const k of [-1,1])paw(p,k,active,.065,-.246,.143,-.06-.36*dip);
   break
  }
  case 'startle':{
   const alert=span(t,.417,.58,.876,1.42),jump=alert*soft,relax=beat(1.52,.368);
   p.eye=.83*j*span(t,.26,.38,.96,1.438);
   p.yaw=.432*j*alert;p.pitch=.112*alert-.156*relax;p.jaw=.037*alert;
   p.lids=.99*beat(.391,.103)+.85*beat(1.288,.131);
   p.up=.081*jump-.052*relax;p.lean=-.118*jump+.048*relax;
   p.ears=.067*alert-.058*relax;p.tilt=-j*.048*relax;p.bristle=.026*alert;
   p.lift=.147*beat(.817,.437)*soft;p.sweep=-.227*j*tail;
   for(const k of [-1,1])paw(p,k,active,.093+.122*jump,-.284+.136*jump,.131+.101*jump,-.65*jump);
   break
  }
  case 'no':{
   const rhythm=(t-.293)*11.86,turn=sin(rhythm)*span(t,.228,.504,1.232,1.781)*soft;
   p.yaw=.697*j*turn;p.eye=.82*j*cos(rhythm)*active*soft;
   p.pitch=-.084*active;p.roll=-.082*j*turn;p.tilt=-.064*j*turn;
   p.lids=.87*beat(.87,.21);p.tip=.051*j*turn;p.ears=-.037*active;
   break
  }
  case 'watch':{
   const track=a=>span(a,.08,.374,.454,1.41)-span(a,.543,1.484,1.79,2.11);
   const target=track(t-.118);
   p.eye=.85*j*track(t);p.yaw=.794*j*target;
   p.pitch=.286*beat(1.019,.713)-.089*active;p.gaze=.67*beat(.898,.584);
   p.tilt=.09*j*track(t-.052);p.roll=.194*j*target;p.side=.043*j*target;
   p.up=.042*active;p.lean=.062*active;p.sweep=-.139*j*target;
   p.nose=.005*beat(1.63,.19);p.lids=.9*beat(1.817,.134);
   break
  }
  case 'cuddle':{
   const rest=span(t,.422,.893,1.497,2.003);
   p.wrap=j*span(t,.19,.761,1.607,2.203);
   p.up=-.134*rest;p.lean=.112*rest;p.pitch=-.328*rest;p.roll=.296*j*rest;
   p.side=.092*j*rest;p.yaw=.109*j*rest;p.lids=rest;p.ears=-.072*rest;
   p.nose=.004*rest*cos(14*t);
   for(const k of [-1,1])paw(p,k,rest,.122,-.212,.159,-.103);
   break
  }
  case 'joy':{
   // Local, cosmetic hop. Neither collision nor collection state moves.
   const load=beat(.53,.269),u=min(1,max(0,(t-.67)/.424));
   const catchPaws=beat(1.21,.219),fly=4*u*(1-u)*soft;
   p.hop=.134*fly;p.up=-.088*load-.09*catchPaws+.038*fly;
   p.pitch=-.201*load+.145*fly-.136*catchPaws+.091*beat(1.647,.36);
   p.ears=-.048*fly+.038*catchPaws;p.lids=.786*catchPaws;p.jaw=.024*fly;
   p.lift=-.153*fly+.114*beat(1.37,.39)*soft;p.sweep=.132*j*tail;
   p.tip=-.119*j*beat(1.467,.39);p.roll=j*.171*beat(1.627,.377);
   for(const k of [-1,1])paw(p,k,active,.089+.152*fly,-.275+.19*fly,.158+.098*fly,-.24-.87*fly);
   break
  }
 }
 if(from&&t<.29){
   const f=ease(t/.29);
   // Premultiply the wrist targets by contact weight before crossfading.
   // An inactive target sits at zero, well inside the skull.
   for(const [w,prefix] of [['left','l'],['right','r']]){
     const a=from[w]*(1-f),b=p[w]*f;
     if(!a&&!b)continue;
     for(const axis of ['x','y','z','c']){
       const k=prefix+axis;
       p[k]=(from[k]*a+p[k]*b)/(a+b)
     }
   }
   for(const k of channels)p[k]=from[k]+(p[k]-from[k])*f;
 }
 return p
}
