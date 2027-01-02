import {NAP} from './seasons.js';
import * as Valley from './valley.js';
// Distances on the four out-and-back paths are local to each branch. The
// underlying forest session is kept separately, even at a fork or in midair.
const {min,max,sin,cos,abs,PI}=Math;
const limit=(v,a,b)=>min(b,max(a,v));
const ease=t=>(t=limit(t,0,1),t*t*(3-2*t));
export const regions=[
 ['Pilzwald','Leuchtsporen','Pilz',60,0x68ece1,'Hinter den großen Hüten leuchtet eine Grotte.'],
 ['Wasserfalltal','Bachkiesel','Tal',Valley.length,0x80dcff,'Folge dem Bach zur Hängebrücke. Hinter dem großen Wasserfall liegt der Floßbauplan.'],
 ['Baumwipfelwald','Goldfedern','Wipfel',81,0xffbb4e,'Halte Springen für die Lücken zwischen den Ästen.'],
 ['Winterwald','Froststerne','Winter',66,0xe5faff,'Auf dem Eis rutscht Sammy weiter. Suche im Schnee.']
].map(([name,item,short,length,tint,hint],id)=>({name,item,short,length,tint,hint,id,open:id===1,
 color:'#'+tint.toString(16).padStart(6,'0'),
 finds:(id===1?Valley.pebbles:[{x:0,z:5},{x:-.16,z:22,hidden:true},{x:.57,z:35},{x:-.54,z:length-14},{x:0,z:length-2}]).map((p,i)=>({...p,i,bit:1<<(id*5+i)}))
}));
export const taken=(s,p)=>!!(s.album.gems&p.bit);
export const tally=(s,r=s.region)=>r.finds.filter(p=>taken(s,p)).length;
export const secretOffset=z=>-4.9*ease((z-11)/8)*ease((33-z)/8);
export const secretGate=s=>s.valley?Valley.gate(s):s.region&&!s.bound&&!s.charging&&(abs(s.z-11)<2.05||abs(s.z-33)<2.05);
export const bridges=[Valley.bridge];
export const gaps=[[9,10.7],[38,40.5],[58,61],[71,73.75]];
export const spanAt=z=>bridges.find(([lo,hi])=>lo<=z&&z<=hi);
export const slippery=s=>s.region?.id===3&&!s.secret&&((s.z>14&&s.z<29)||(s.z>41&&s.z<54));
export const lowLogs=[7.3,36.8,53.7];
export function pathWidth(r,z,secret=false){
 if(r.id===1)return Valley.width(z,secret);
 if(secret&&z>=14&&z<=30)return 1.18;
 if(r.id===2)return 1.03+.095*cos(z*1.1);
 return 1.86+.15*cos(.59*z)
}
export function ridge(r,z,secret=false){
 const u=r.id;
 let h=.24*sin(z*.32)+.28*sin(z*.14);
 if(u===1)return Valley.ridge(z,secret);
 if(u===2)h=.037*z+.38*sin(.3*z);
 return h+(secret?-.12*secretOffset(z):0)
}
export function bend(r,z,secret=false){
 if(r.id===1)return Valley.centre(z,secret);
 return 1.25*sin(z*.184+r.id)+.68*sin(z*.315)+(secret?secretOffset(z):0)
}
export const groundAt=(r,z,x=0,secret=false,h=0)=>[bend(r,z,secret)+x,ridge(r,z,secret)+h,-z];
export function nextGap(s,dir){
 if(s.region?.id!==2)return null;
 return gaps.find(([a,b])=>dir>0?s.z<=a+.01&&a-s.z<2.1:s.z>=b-.01&&s.z-b<2.1)
}
export function tripPlan(s,ux,uz,reach,lift,pressure){
 if(s.valley)return Valley.jump(s,ux,uz,reach,lift,pressure);
 const r=s.region,g=nextGap(s,uz);
 if(g&&abs(uz)>.68){
   const need=abs((uz>0?g[1]+.27:g[0]-.27)-s.z);
   if(need<=reach*abs(uz)+.46||pressure>.76){
     reach=max(reach,need/abs(uz));lift=max(lift,.58+.14*need)
   }
 }
 let z=limit(s.z+uz*reach,0,r.length);
 if(r.id===2)for(const [a,b] of gaps)if(z>a&&z<b)z=uz>0?a:b;
 const x=limit(s.x+ux*reach,-pathWidth(r,z,s.secret)+.18,pathWidth(r,z,s.secret)-.18);
 return {x:s.x,z:s.z,toX:x,toZ:z,range:Math.hypot(z-s.z,x-s.x),lift,duration:Math.sqrt(8*lift/14.2),t:0}
}
export function selectPath(s){
 if(!secretGate(s))return;
 if(s.valley){Valley.switchPath(s);return}
 s.secret=!s.secret;
 s.x=0;s.sideChoice=true
}
export function stepRegion(s,prev,oldX,dt,emit){
 if(s.valley){Valley.step(s,prev,oldX,dt,emit);return}
 const r=s.region,z=s.z,dir=Math.sign(z-prev);
 if(!s.bound&&dir){
   if(r.id===2){
     const gap=gaps.find(([a,b])=>z>a&&z<b);
     if(gap){
       s.z=dir>0?gap[0]:gap[1];s.vz=0;
       if(s.gap!==gap){emit('edge');s.gap=gap}
     }else s.gap=null
   }
   if((r.id===0||r.id===3)&&!s.secret)for(const k of lowLogs){
     const d=(k-prev)*dir;
     if(d>=.49&&(k-z)*dir<.49){
       s.bound={x:s.x,z,toZ:k+dir*.6,toX:s.x,lift:.39,duration:.38,t:0,range:1.09,auto:true};
       emit('hop');break
     }
   }
 }
 if(!s.sideChoice&&!s.secret&&s.x<-.92&&(prev<=11&&z>11||prev>=33&&z<33))s.secret=true;
 if(s.secret&&(prev<16&&z>=16||prev>28&&z<=28))emit('hidden');
 if(z<8.9||z>35.1){s.sideChoice=false;s.secret=false}
 const w=pathWidth(r,s.z,s.secret)-.18;
 s.x=limit(s.x,-w,w);
 const d=Math.hypot(s.x-oldX,s.z-prev);
 s.walk+=d;s.speed=d/dt;
 for(const p of r.finds){
   if(taken(s,p)||p.hidden&&!s.secret||s.h>.82||Math.hypot(p.z-s.z,p.x-s.x)>.79)continue;
   s.album.gems=(s.album.gems||0)|p.bit;
   s.album.pantry+=tally(s)===5?4:1;emit('souvenir',p)
 }
 if(z>=r.length&&prev<r.length){s.vz=0;emit('summit')}
}
export const dayTask=album=>{
 const day=album.day;
 const [goal,kind,title]=[[3,'land','Lande drei Sprünge'],[1,'homeLap','Umrunde die alte Eiche'],[1,'enter','Laufe in eine Baumhöhle'],[1,'lookout','Klettere an der alten Eiche auf 12 m'],[1,'crown','Klettere in eine Baumkrone']][(day-1)%5];
 return {goal,kind,title,count:album.taskDay===day?min(goal,album.task||0):0}
};
export function recordTask(album,kind){
 const task=dayTask(album);
 if(task.kind!==kind||task.count>=task.goal)return false;
 album.taskDay=album.day;album.task=task.count+1;
 if(album.task===task.goal){album.pantry+=3;return true}
 return false
}
// Room coordinates are fractions of the painting, independent of resolution.
export function roomStep(p,dt,i){
 if(p.outside||p.portrait||p.exhibit||p.nap)return;
 const key=Math.hypot(i.x,i.z)>.1;
 if(key)p.roomTarget=null;
 const dest=p.roomTarget;
 let dx=i.x,dz=i.z;
 if(dest){dx=dest.x-p.roomX;dz=dest.z-p.roomZ}
 const d=Math.hypot(dx,dz),v=min(d,(dest?1:min(1,d))*.54*dt);
 if(d>.001&&v){
   p.roomX=limit(p.roomX+dx/d*v,-.302,.342);
   p.roomZ=limit(p.roomZ+dz/d*v,-.118,.128);
   const target=Math.atan2(dx,-dz);
   p.roomYaw+=Math.atan2(sin(target-p.roomYaw),cos(target-p.roomYaw))*(1-Math.exp(-dt*17));
   p.gait=(p.gait+v*1.9)%1;p.groom=0;p.still=0
 }else p.still+=dt;
 if(dest&&d<.004)p.roomTarget=null;
 p.drive+=((v&&d>.001?1:0)-p.drive)*(1-Math.exp(-dt*16));
 p.speed=p.drive*1.6;p.poise=1-ease(p.drive*1.9);
 if(p.still>.6)p.roomYaw+=(.53-p.roomYaw)*(1-Math.exp(-dt*6))
}
export function roomMark(s){
 // Look at the basket, gather the hind legs, then turn on the cushion.
 const t=s.nap||0,nap=ease((t-.155)/.83)*ease((NAP-t)/1.14);
 const turn=s.gentle?0:ease(t/.34)*(1-ease((t-.567)/.51));
 const jump=ease((nap-.117)/.824),hop=s.gentle?0:sin(PI*jump);
 const gather=s.gentle?0:ease((t-.12)/.211)*(1-ease((t-.34)/.16));
 return {x:(s.roomX||0)*(1-nap)-.247*nap,z:(s.roomZ||0)*(1-nap)+.103*nap,nap,hop,turn,gather,jump}
}
