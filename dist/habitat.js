import {roomMark} from './districts.js';
import {bedside} from './hearth.js';
import {visibleNuts,hasCrystal} from './seasons.js';
const {sin,cos,min,max,abs,PI}=Math;
const tau=2*PI;
function halo(c,x,y,r,color){
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'#ffb23200');
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}
function ellipse(c,x,y,w,h,fill,rot=0){
 c.fillStyle=fill;c.beginPath();c.ellipse(x,y,w,h,rot,0,tau);c.fill()
}
// Project the existing window, lamp and winter stores onto the receding
// room. The lintel occludes them as the hinged door swings closed.
export function thresholdLife(c,s,w,h,picture,x,y,width,height,flat=false){
 const a=max(0,min(1,(1.41-s.doorRoute.t)/.81));
 if(!a)return;
 c.save();c.translate(x,y);c.scale(width/w,height/h);
 c.beginPath();c.rect(0,0,w,h);c.clip();c.globalAlpha=a*a*(3-2*a);
 if(flat)roomWindow(c,s,w,h);
 roomLife(c,s,w,h,picture);
 c.restore()
}
// The room and its moving window share a background layer on Canvas.
// In WebGL the same effect uses the wall's depth in glassWeather.
export function roomWindow(c,s,w,h){
 const v=bedside(w/h,roomMark(s),s.gentle),t=s.gentle?0:s.time;
 const rain=s.sky.rain,night=max(s.sky.night||0,s.veil);
 c.save();c.translate(w*v.left,h*v.top);c.scale(w*v.width/941,h*v.height/1672);
 // Weather is clipped to the opening, with muntins kept in front.
 c.save();c.beginPath();c.ellipse(255,406,129,130,0,0,tau);c.clip();
 c.fillStyle='rgba(16,31,77,'+(.82*night+.19*rain)+')';c.fillRect(100,250,316,320);
 if(rain>.01){
   c.lineWidth=2;c.strokeStyle='rgba(226,249,255,'+.56*rain+')';c.beginPath();
   for(let j=0;j<46;j++){
     const x=136+((j*91+26*t)%277),y=240+(j*77+430*t)%337;
     c.moveTo(x,y);c.lineTo(x-3,y+19)
   }
   c.stroke()
   // Condensation on the glass travels much more slowly than the
   // rain outside. Leave a small crescent of light on every bead.
   for(let j=0;j<12;j++){
     const x=142+(j*67)%235,y=267+(j*87+t*(4+j%4))%278;
     const r=2.2+1.6*sin(j*7)**2;
     ellipse(c,x,y,r,1.29*r,'rgba(87,101,93,'+.42*rain+')');
     ellipse(c,x-.34*r,y-.5*r,r*.46,r*.38,'rgba(240,253,255,'+.83*rain+')')
   }
 }
 if(night<.92){
   c.save();c.globalAlpha*=(1-night)*.72;
   // The tree outside sways behind the two bars, leaving the central
   // panes open. The tiny copper leaf turns on its way to the ground.
   const gust=sin(.91*t)+.21*sin(2.35*t);
   for(let j=0;j<8;j++){
     const a=3.19+j*.344,d=119+9*sin(2.3*j)+5*gust;
     const x=255+cos(a)*d,y=406+sin(a)*d;
     ellipse(c,x,y,17,7.2,j%2?'#79932e':'#bfbe37',a+.61*sin(j+t*.61))
   }
   if(!s.gentle){
     const fall=(t%11.7)/5.2;
     if(fall<1){
       const x=172+143*fall+33*sin(10.21*fall);
       ellipse(c,x,249+315*fall,10,2+4*cos(11*fall)**2,'#d58a26',2.4*sin(fall*8.74))
     }
   }
   c.restore()
 }
 if(night>.2)for(let j=0;j<29;j++)ellipse(c,112+(67*j)%281,273+(44*j)%267,1.8,1.8,'#fff7b2');
 if(rain+night>.23){
   c.strokeStyle='#49250799';c.lineWidth=11;c.beginPath();c.moveTo(244,250);c.lineTo(258,536);c.moveTo(110,399);c.lineTo(396,411);c.stroke()
 }
 c.restore();
 c.restore()
}
export function roomLife(c,s,w,h,picture,flat=false){
 const mark=roomMark(s),v=bedside(w/h,mark,s.gentle),t=s.gentle?0:s.time;
 c.save();
 c.translate(w*v.left,h*v.top);c.scale(w*v.width/941,h*v.height/1672);
 const rain=s.sky.rain,night=max(s.sky.night||0,s.veil);
 // The near lip of the wicker basket and the knitted blanket pass in
 // front of Sammy. Sample the same texels as the room, including on Canvas.
 if(picture&&mark.nap>.86){
   c.save();c.globalAlpha=Math.min(1,(mark.nap-.86)/.13);
   const breath=s.gentle?0:s.sleep*(2.1+2.1*sin(t*2.35));
   // Pull the knitted edge with the forepaws. The fold stays across
   // the hindquarters and follows the breath below the chin.
   const pull=s.sleep*(.88+.12*s.pillow);
   c.translate(0,-breath);
   if(pull>.008){
     c.save();
     c.beginPath();c.moveTo(6,765);
     c.bezierCurveTo(51,757-43*pull,121+44*pull,792-61*pull,135+53*pull,811-37*pull);
     c.quadraticCurveTo(163+14*pull,827,109,843);c.lineTo(22,831);c.closePath();c.clip();
     c.drawImage(picture,9,762,106,108,5,754-29*pull,143+63*pull,111+27*pull);
     const knit=c.createLinearGradient(94,735,127,807);
     knit.addColorStop(0,'#ffcb7433');knit.addColorStop(.71,'#20170212');knit.addColorStop(1,'#211506ab');
     c.fillStyle=knit;c.fillRect(0,690,223,174);
     c.fillStyle='rgba(16,12,22,'+.47*s.veil+')';c.fillRect(0,688,232,174);c.restore()
   }
   c.beginPath();c.moveTo(0,758);c.bezierCurveTo(60,743,139,779,164,831);
   c.bezierCurveTo(218,826,264,826,305,793);c.lineTo(302,901);
   c.lineTo(0,928);c.closePath();c.clip();c.drawImage(picture,0,0,941,1672);
   c.fillStyle='rgba(16,12,22,'+.47*s.veil+')';c.fillRect(0,730,311,210);c.restore()
 }
 if(s.unpack>.08){
   c.save();c.translate(292,948);c.globalAlpha=s.unpack;
   ellipse(c,4,0,45,9,'#2312078e');
   if(flat){
     c.translate(0,-7);c.scale(s.unpack,s.unpack);
     c.strokeStyle='#5e3018';c.lineWidth=5;c.beginPath();c.arc(0,-43,23,Math.PI,tau);c.stroke();
     const g=c.createLinearGradient(-34,-71,9,0);
     g.addColorStop(0,'#cd8951');g.addColorStop(.51,'#763c1b');g.addColorStop(1,'#482614');
     c.fillStyle=g;c.beginPath();c.moveTo(-32,-46);c.lineTo(32,-46);
     c.quadraticCurveTo(41,-6,32,1);c.lineTo(-32,1);c.quadraticCurveTo(-40,-6,-32,-46);c.fill();
     c.fillStyle='#965529';c.beginPath();c.moveTo(-32,-45);c.lineTo(32,-45);
     c.bezierCurveTo(32,-9,-32,-9,-32,-45);c.fill();c.fillStyle='#512d19';c.fillRect(-6,-47,12,34);
     ellipse(c,0,-23,5,5,'#e7aa56')
   }
   c.restore()
 }
 if(s.homeCare>0&&s.homeCare<3.32){
   const heat=min(1,s.homeCare/1.76,(3.32-s.homeCare)*2.8);
   c.save();c.globalAlpha=heat;
   halo(c,645,350,236,'#ffb74757');halo(c,462,923,378,'#ffad3826');
   c.restore()
 }
 // Dust is restricted to the sun patch between window and rug, well
 // away from the collection. All coordinates follow the bedside crop.
 const daylight=(1-night)*(1-rain)*(1-mark.nap);
 if(daylight>.03){
   c.save();const opacity=c.globalAlpha*daylight;c.globalAlpha=opacity;
   const light=c.createLinearGradient(235,427,483,1027);
   light.addColorStop(0,'#ffecab38');light.addColorStop(.65,'#ffe79d1d');light.addColorStop(1,'#ffc45000');
   c.fillStyle=light;
   for(const [x,width] of [[191,38],[268,16],[296,34]]){
     const far=x+238+14*sin(.91*t+.017*x);
     c.beginPath();c.moveTo(x,433);c.lineTo(x+width,438);
     c.lineTo(far+2.18*width,1031);c.lineTo(far-42,1031);c.closePath();c.fill()
   }
   for(let i=0;i<17;i++){
     const a=(i*.618+t*.029)%1;
     const x=224+204*a+79*sin(i*8.4+t*.47);
     const y=476+427*a+8*sin(i+1.3*t);
     c.globalAlpha=opacity*sin(PI*a)*(.48+.31*sin(i*2.7+t*1.6));
     ellipse(c,x,y,i%3+1,1.83,'#fff2bd',i*.81)
   }
   c.restore()
 }
 const glow=.87+.086*sin(t*2.77)+.035*sin(t*7.13);
 halo(c,642,346,146,'rgba(255,172,46,'+(.105+.17*night+.06*rain)*glow+')');
 halo(c,640,369,46,'rgba(255,240,142,'+.29*glow+')');
 const dawn=s.nap>3.32?(1-night):s.wake>=0?max(0,1-s.wake/1.76):0;
 if(dawn>0){
   c.save();c.globalAlpha=dawn*(1-rain*.83);
   halo(c,255,396,270,'#ffea9588');
   const beam=c.createLinearGradient(221,399,522,1081);
   beam.addColorStop(0,'#ffea9891');beam.addColorStop(1,'#ffc94600');
   c.fillStyle=beam;
   for(const x of [180,274,327]){
     c.beginPath();c.moveTo(x,383);c.lineTo(x+31,392);
     c.lineTo(x+425,1154);c.lineTo(x+266,1128);c.fill()
   }
   c.restore()
 }
 if(night>0){
   c.fillStyle='rgba(8,15,51,'+night*.21+')';c.fillRect(0,0,941,1672);
   halo(c,645,350,386,'rgba(255,162,20,'+.53*night+')')
 }
 if(mark.nap>.1)halo(c,282,691,278,'rgba(255,176,77,'+(.085+.057*night)*mark.nap+')');
 if(!s.nap)halo(c,260,438,340,'rgba(255,222,141,'+.137*(1-rain)*(1-night)+')');
 // Both keepsakes hang from existing branches, outside the ten shelf slots.
 if(hasCrystal(s.album))pendant(c,778,242,t,true);
 if(s.album.fernStar)pendant(c,469,337,t,false);
 // Leave the woven rims exposed. The counter keeps the full harvest.
 const nuts=visibleNuts(s);
 for(let j=nuts-1;j>=0;j--){
   const col=[0,-1,1][Math.floor(j/2)],right=j%2;
   const x=(right?849:116)+col*41+2*sin(j*7);
   const y=(right?937:1119)-(col?6:15);
   c.save();
   // The front weave and the handle pass in front of the shells.
   c.beginPath();c.rect(x-39,y-72,78,(right?948:1136)-y+72);c.clip();
   c.translate(x,y);c.rotate(.49*sin(3.43*j));c.scale(1.34,1.34);
   ellipse(c,0,3,18,22,'#251307ac');
   const g=c.createLinearGradient(-18,0,16,0);
   g.addColorStop(0,'#512407');g.addColorStop(.4,'#db8734');g.addColorStop(.74,'#a24e16');g.addColorStop(1,'#48200c');
   ellipse(c,0,0,16,22,g);ellipse(c,0,-12,18,10,'#542c0d');
   for(let i=0;i<8;i++)ellipse(c,(i%4-1.6)*7,-10-5*Math.floor(i/4),3.7,2.4,i%2?'#956137':'#ad7740',.32);
   ellipse(c,-1,-21,2.5,6,'#855630',.44);c.restore()
 }
 c.restore()
}
function pendant(c,x,y,t,ice){
 c.save();c.translate(x,y);
 c.rotate(.032*sin(1.7*t+(ice?1:0)));
 c.strokeStyle='#6b3b13';c.lineWidth=7;c.beginPath();c.moveTo(0,0);c.lineTo(0,62);c.stroke();
 c.lineWidth=2;c.strokeStyle='#f8c56d';c.stroke();c.translate(0,94);
 const ring=(x,y,r,pigment)=>ellipse(c,x,y,r,r,pigment);
 const r=ice?94:69;
 const glow=c.createRadialGradient(0,0,4,0,0,r);
 glow.addColorStop(0,ice?'#4ef3ffab':'#ffe273c9');glow.addColorStop(1,ice?'#37c4ff00':'#ffb62100');
 ring(0,0,r,glow);
 ring(0,-36,8,'#975222');ring(0,-36,4,'#ffe898');
 const pts=ice?[[0,-42],[27,-19],[21,21],[0,55],[-23,21],[-28,-19]]:
   Array.from({length:10},(_,i)=>{const a=i*PI/5,d=i%2?16:37;return [sin(a)*d,-cos(a)*d]});
 const colors=ice?['#d5ffff','#42dbe8','#1687b1','#80fbff','#39afcb','#b4fff7']:['#fff2a1','#ea9b29','#df7718','#ffcb59'];
 for(let i=0;i<pts.length;i++){
   c.fillStyle=colors[i%colors.length];c.beginPath();c.moveTo(-5,-6);
   c.lineTo(...pts[i]);c.lineTo(...pts[(i+1)%pts.length]);c.closePath();c.fill()
 }
 c.globalAlpha*=.73+.25*sin(2*t);ellipse(c,-7,-9,3,14,'#fff');ellipse(c,-7,-9,11,3,'#fff');c.restore()
}
export function atmosphere(c,s,w,h){
 const t=s.gentle?0:s.time;
 const night=s.sky.night||0,snow=s.region?.id===3,tunnel=s.secret&&s.z>=17&&s.z<27;
 const u=h/830;
 const den=s.den&&!s.region?s.den:null;
 const depth=den?max(0,min(s.z-den.z,den.end-s.z)):0;
 const shade=min(1,depth/1.26),exposure=shade*shade*(3-2*shade);
 c.save();
 if(exposure>0){
   // Fade from open sky into the hollow. The flecks cross successive
   // breaks in the bark in the reverse order on the way back.
   c.save();
   const cool=den.id===1;
   const near=((s.z-den.z)/(den.end-den.z)-.5)*(s.reverse>.5?-1:1);
   c.globalAlpha=exposure*(1-night)*(.89-.64*s.sky.rain);
   halo(c,w*(.5+.08*sin(near*6)),h*.397,.27*h,cool?'#caeafe35':'#ffce7540');
   if(!cool)for(const aperture of [-.26,.025,.27]){
     const d=near-aperture,k=max(0,1-abs(d)*6);
     if(!k)continue;
     c.save();c.translate((.55+.72*d)*w,0);c.transform(1,0,-.165,1,0,0);
     c.globalAlpha*=k;
     const shaft=c.createLinearGradient(0,0,0,h*.64);
     shaft.addColorStop(0,'#ffd57a00');shaft.addColorStop(.31,'#ffde8a21');shaft.addColorStop(1,'#ffda8100');
     c.fillStyle=shaft;c.beginPath();c.moveTo(-6*u,0);c.lineTo(7*u,0);
     c.lineTo(38*u,h*.64);c.lineTo(-34*u,h*.64);c.closePath();c.fill();
     for(let j=0;j<13;j++){
       const y=(.127+.36*((j*.618+.027*t)%1))*h;
       const x=(17*sin(32*j+t*.51)+4*sin(t*1.7+j))*u;
       const r=(.78+.44*cos(j+1.6*t))*u;
       ellipse(c,x,y,r,r,'#ffe7a99e')
     }
     c.restore()
   }
   c.restore()
 }
 if(exposure<1&&!tunnel&&!snow&&!(s.valley&&s.z>=102&&s.z<=126)&&s.sky.rain<.8){
   c.save();c.translate(w*(.62+.12*cos(t*.27)),0);c.transform(1,0,-.46,1,0,0);
   const beam=(1-exposure)*(1-night)*(1-s.sky.rain);
   const canopy=s.z*.53+t*.72;
   c.globalAlpha=beam*.105;
   for(let k=0;k<4;k++){
     const x=(k*k*14-43+11*sin(.57*t+.79*k))*u,g=c.createLinearGradient(x-19*u,0,x+28*u,0);
     g.addColorStop(0,'#fff4c100');g.addColorStop(.47,'#ffeebc');g.addColorStop(1,'#fff5b900');
     c.globalAlpha=beam*(.078+.057*(.5+.5*sin(canopy+k*3.38+sin(1.3*t))));
     c.fillStyle=g;c.beginPath();c.moveTo(x-7*u,0);c.lineTo(x+11*u,0);
     c.lineTo(x+30*u,h);c.lineTo(x-21*u,h);c.closePath();c.fill()
   }
   c.restore()
 }
 if(night||tunnel){
   c.fillStyle='rgba(5,15,52,'+max(.56*night,tunnel?.23:0)+')';c.fillRect(0,0,w,h);
   halo(c,w*.5,h*.59,.37*h,'rgba(254,182,89,'+night*.16+')')
 }
 if(snow&&!tunnel){
   for(let k=0;k<97;k++){
     const d=.5+(k%7)/8,x=(k*.311+.27+.063*sin(t*d+k)-.014*s.z)%1;
     const y=(.719*k+t*.17*d)%1;
     ellipse(c,((x+1)%1)*w,y*h,u*d*1.72,u*d*1.72,'#f9ffffc9')
   }
 }
 const dusk=s.region||tunnel?0:(1-exposure)*max(s.sky.dusk||0,night)*(1-.89*s.sky.rain);
 const light=max(dusk,s.region?.id===0?.81:0,tunnel?.89:0);
 if(light>.025){
   for(let j=1;j<=27;j++){
     const x=w*((8.87+j*.384+.076*sin(t+j)-.023*s.z)%1);
     const y=h*(.23+(j*.486%1)*.54+.037*sin(j*3+t*.8));
     const k=light*(.08+.91*(.5+.5*sin(t*(1.9+.43*cos(j))+j*3))**3);
     halo(c,x,y,(9+11*k)*u,'rgba(214,255,89,'+.42*k+')');
     ellipse(c,x,y,1.7*u,1.8*u,'rgba(255,255,156,'+k+')')
   }
 }
 c.restore()
}
