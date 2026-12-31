// Sample in seconds on the simulation clock. The same timing drives the
// camera, paws and eyelids, even when a phone skips a display frame.
export const GROOM=2.24,RELEASE=.134;
export const reactions=Object.freeze({
  scratch:'Sammy kratzt sich am Ohr.',
  wash:'Sammy putzt seine Wangen.',
  sniff:'Sammy schnuppert in die Luft.',
  listen:'Sammy spitzt die Ohren.',
  nibble:'Sammy knabbert an der Pfote.',
  shake:'Sammy schüttelt sein Fell aus.',
  reach:'Sammy reicht dir die Pfote.'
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
  up:0,lean:0,side:0,jaw:0,nose:0,bristle:0,sweep:0,tip:0,lift:0,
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
