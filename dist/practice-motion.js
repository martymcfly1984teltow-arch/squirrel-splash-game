// The last 3 poses follow the fingers and the cup together. The flying
// acorn takes over at frame 65, exactly when the one in the cup disappears.
import {frames,sheets,width,height,sideStart} from './practice.js';
const clamp=(t,a,b)=>Math.max(a,Math.min(b,t));
const ready=52,held=62,launch=65,end=76,empty=29;
export function frameNumber(t,turn){
 const n=clamp(Math.floor(t),0,end);
 if(n<53||n>73)return n;
 const side=Math.round(clamp(turn,-1,1)*4);
 if(!side)return n;
 if(n===held&&Math.abs(side)<4)return sideStart+42+(side<0?side+3:side+2);
 return Math.abs(side)>1?sideStart+(side>0?21:0)+n-53:n
}
export function shotPose(calm=false){
 return {phase:'prepare',t:0,turn:0,hold:0,queued:false,closing:false,calm}
}
export function cue(p){
 if(p.closing||p.queued||p.phase==='release')return false;
 p.queued=true;
 return true
}
export function stow(p){
 p.closing=true;p.queued=false;
 if(p.phase!=='release'&&p.phase!=='recover')p.phase='stow'
}
export function animate(p,dt,aim,complete=false){
 const moving=p.calm?1.8:1;
 if(aim&&p.phase!=='release'&&p.phase!=='recover'){
   const a=clamp((aim.x-.5)*3.35,-1,1);
   p.turn+=(a-p.turn)*(1-Math.exp(-dt*17))
 }
 switch(p.phase){
 case 'stored':
   if(!p.closing&&aim&&!complete)p.phase='prepare';
   break;
 case 'stow':
   if(!p.closing&&aim&&!complete){p.phase='prepare';break}
   p.t=Math.max(0,p.t-dt*(p.closing?52:32)*moving);
   if(p.t===0){p.phase='stored';p.turn=0;return 'belt'}
   break;
 case 'prepare':{
   const before=p.t;
   p.t=Math.min(ready,p.t+dt*(p.queued?39:28)*moving);
   if(p.t===ready)p.phase='pull';
   if(before<10&&p.t>=10)return 'draw';
   if(before<35&&p.t>=35)return 'pocket';
   break
 }
 case 'pull':
   p.t=clamp(p.t+dt*(aim?26:-37)*moving,ready,held);
   if(p.t===held&&p.queued){p.phase='release';return 'taut'}
   break;
 case 'release':
   p.t=Math.min(launch,p.t+dt*32*moving);
   if(p.t===launch){
     p.phase='recover';p.queued=false;return 'launch'
   }
   break;
 case 'recover':
   p.t=Math.min(end,p.t+dt*23*moving);
   if(p.t===end){
     p.phase='lower';p.hold=0;p.t=empty;p.turn=0
   }
   break;
 case 'lower':
   p.hold+=dt;
   if(aim&&!p.closing&&!complete)p.phase='prepare';
   else if(p.closing||complete||p.hold>.52)p.phase='stow';
   break
 }
 return ''
}
// Each entry holds one projection of the fully posed mesh. Load these
// pages only during training, leaving the forest's texture budget intact.
export function loadPractice(onReady,onFail){
 const pages=[],pending=new Set();
 let disposed=false,loaded=0;
 function release(){
   disposed=true;
   for(const image of pending){
     image.onload=image.onerror=null;
     image.removeAttribute?.('src')
   }
   pending.clear();pages.length=0
 }
 function load(index){
   const image=new Image();
   pending.add(image);image.decoding='async';
   image.onload=()=>{
     if(disposed)return;
     pending.delete(image);image.onload=image.onerror=null;
     pages[index]=image;
     if(++loaded===sheets.length)onReady(pages);
     else if(index+2<sheets.length)load(index+2)
   };
   image.onerror=()=>{if(!disposed){release();onFail()}};
   image.src=sheets[index]
 }
 load(0);if(!disposed&&sheets.length>1)load(1);
 return release
}
export function shoulderView(c,r,w,h){
 const {pose:p,pages}=r;
 const [sheet,x,y,u,v,l,t,a,b]=frames[frameNumber(p.t,p.turn)];
 const scale=Math.min(1.16*w/width,Math.max(w/width,h*.55/height),h*.67/height);
 const dw=width*scale,dh=height*scale;
 const left=(w-dw)*.5,top=h-dh;
 c.save();
 c.drawImage(pages[sheet],x,y,a,b,left+l*scale,top+t*scale,a*scale,b*scale);
 c.restore();
 const spot=at=>[left+at[3]*scale,top+at[4]*scale];
 return {cup:[left+u*scale,top+v*scale],launch:spot(frames[frameNumber(64,r.releaseTurn||0)]),radius:scale*17}
}
