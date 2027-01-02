// Wrap the old oak's moss and ridged bark around the same path that
// carries Sammy. Small twigs are separate, so a clean tip stays clean.
import {branchLift,branchProfile,branchHeight,woodRadius,tipRadius,clamp} from './trail.js';
const {abs,min,max,sin,cos,PI}=Math;

// Warp both edges of the wood. Pre-tapering the texture keeps the
// underside continuous when the projected diameter changes rapidly.
const taper=u=>u<=.85?1-.59*u:.4985-3.18*(u-.85);
// Sample the uninterrupted part of the existing limb once at load time.
// The stations run along the sunny edge and the shaded underside.
export function bakeLimb(surface,pic){
 const edge=[92,97,99,108,120,121,121,122,120,118,116,111,107,104,104,104,105,104,104,102,98,91,83,83,79,71,65,64,64,64,65,63,62,56];
 const foot=[233,232,230,223,219,218,211,208,209,207,192,187,182,178,175,170,169,167,166,165,161,157,155,148,140,128,120,114,109,105,104,103,98,97];
 const skin=surface(396,112),g=skin.getContext('2d');
 for(let i=0;i<396;i++){
   const j=i/12|0,f=i/12-j;
   const a=edge[j]+(edge[j+1]-edge[j])*f,b=foot[j]+(foot[j+1]-foot[j])*f;
   const height=100*taper(i/396),pad=(b-a)*.067;
   g.drawImage(pic,108+i,a-pad,1,b-a+2*pad,i,6-.067*height,1,1.134*height)
 }
 return skin
}
export function bakeCollar(surface,pic){
 const patch=surface(160,270),g=patch.getContext('2d');
 g.drawImage(pic,0,40,160,270,0,0,160,270);
 const fade=g.createLinearGradient(64,0,160,0);
 fade.addColorStop(0,'#000');fade.addColorStop(1,'#0000');
 g.globalCompositeOperation='destination-in';g.fillStyle=fade;g.fillRect(0,0,160,270);
 return patch
}
// The grain follows the branch. Share one cross-axis between strips.
// In the chase camera a near vertical limb still has its full diameter.
function band(c,wood,a,b,u,v,nx=0,ny=1){
 const dx=b.x-a.x,dy=b.y-a.y;
 const spanPx=abs(dx*ny-dy*nx);
 if(spanPx<.08||a.h<.08)return;
 const from=wood.width*u,span=(v-u)*wood.width;
 const width=(a.h+b.h)/(taper(u)+taper(v));
 c.save();
 c.transform(dx-.5*nx*(b.h-a.h),dy,nx*width,ny*width,a.x-.5*nx*a.h,a.y);
 c.drawImage(wood,from,0,span,wood.height,0,-.06,1+min(.42,.83/spanPx),1.12);
 c.restore()
}
function fracture(c,b,dir,variation,nx,ny){
 c.save();c.translate(b.x,b.y+b.h*.49*ny);c.rotate(-Math.atan2(nx,ny));c.scale(dir*b.h*(1+1.6*abs(nx)),b.h);
 c.fillStyle='#422813';c.beginPath();
 for(let j=0;j<15;j++){
   const a=j*PI*2/15,rad=1+.088*sin(j*3.1+variation);
   c.lineTo(.24*rad*cos(a),.501*rad*sin(a))
 }
 c.closePath();c.fill();
 for(let j=0;j<6;j++){
   c.fillStyle=['#7b542c','#d5a467','#af7846','#cc965a','#b57742','#83512f'][j];
   c.beginPath();c.ellipse(.012+j*.005,-.023+j*.008,.214-j*.034,.45-j*.072,.03,0,PI*2);c.fill()
 }
 c.strokeStyle='#422414';c.lineWidth=.024;c.beginPath();c.moveTo(.146,-.329);
 c.lineTo(.068,-.21);c.lineTo(.093,-.206);c.lineTo(.061,-.053);c.stroke();
 c.restore()
}
function offshoot(c,spr,base,dir,seed,large,time){
 const k=large?.94:.65;
 c.save();c.translate(base.x,base.y+base.h*.63);
 c.scale(dir*base.u*k,base.u*k);
 const gust=.039*sin(time*1.67+seed);
 c.rotate(.18*sin(seed)+gust);
 // A lower elbow carries the acorn spray, clear of the landing line.
 const m={x:.48,y:.29,h:.123},e={x:1.04,y:.215+.125*sin(seed*2.7),h:.061};
 band(c,spr.skin,{x:-.06,y:-.069,h:.197},m,.37,.69);
 band(c,spr.skin,m,e,.69,.92);
 c.drawImage(spr.limb,392,124,134,88,.78,e.y-.06,.72,.44);
 if(large){
   const q={x:.78,y:.64,h:.036};
   band(c,spr.skin,m,q,.62,.92);
   c.drawImage(spr.limb,536,77,76,73,.63,.54,.42,.38)
 }
 c.restore()
}
export function limbArt(c,spr,lens,t,k,other,load,alpha,height,compact,time){
 const {reach,collar,end}=branchProfile(t,k),y=branchHeight(t,k);
 const origin=other?t.span:0,sign=other?-1:1,dir=sign*lens.side,phase=t.id*5.36+k*2.7;
 const chase=lens.chase||0;
 // The trunk is drawn as a vertical cylinder. During the chase the
 // perspective projection of its base and its collar diverge. Ease
 // the first few rings back into the cylinder, never move the tip.
 const seat=chase?lens.project(origin,0):null;
 const drift=chase?seat.x-lens.project(origin,y+collar).x:0;
 const point=f=>{
   const inset=reach*(1-f);
   const p=lens.project(origin+sign*reach*f,y+branchLift(t,k,inset)-load*f*f);
   if(chase&&f<.53){
     const root=(1-f/.53)**2;
     p.x+=drift*root;
     p.u+=(seat.u-p.u)*root*chase*.57
   }
   p.h=2*woodRadius(t,k,inset)*p.u;
   return p
 };
 const tip=point(1);
 if(alpha<.005)return tip;
 const start=point(0),ext=max(start.u,tip.u)*(1.55+abs(collar));
 if(min(start.y,tip.y)>height+ext||max(start.y,tip.y)<-ext)return tip;
 const n=clamp(Math.round(abs(tip.x-start.x)/(compact?21:15)),6,compact?12:19);
 const fork=end==='fork',twig=end==='spur',broken=end==='break';
 const theta=Math.atan2(Math.sign(tip.x-start.x)*(tip.y-start.y),max(.01,abs(tip.x-start.x)))*chase;
 const nx=-sin(theta),ny=cos(theta);
 const len=broken?.23:fork?.41:.52+.15*sin(phase);
 const bend=broken?.04:.15*sin(phase*1.93)-.073+.025*sin(phase+time*1.4);
 c.save();c.globalAlpha=alpha;
 if((fork||twig)&&abs(start.x-tip.x)>30)offshoot(c,spr,point(fork?.626:.48),dir,phase,fork,time);
 let a=start;
 for(let j=1;j<=n;j++){
   const b=j===n?tip:point(j/n);
   band(c,spr.skin,a,b,.85*(j-1)/n,.85*j/n,nx,ny);
   a=b
 }
 // Leave a solid landing at f=1, then taper away from the jumping lane.
 const h=tipRadius(t,k);
 for(let j=1;j<=(broken?1:3);j++){
   const u=broken?1:j/3;
   const p=lens.project(origin+sign*(reach+len*u*t.span/t.chord),y-load-h*(broken?.19:.97)*u+bend*u*u);
   p.h=2*p.u*h*(1-(broken?.22:.965)*u);
   band(c,spr.skin,a,p,broken?.71:.8+.05*j,broken?.85:.85+.05*j,nx,ny);
   a=p
 }
 if(broken)fracture(c,a,dir,phase,nx,ny);
 if(fork)offshoot(c,spr,point(.89),dir,-phase,false,time);
 c.translate(start.x,start.y);c.scale(dir*start.u,start.u);
 c.rotate(.72*chase*dir*theta);
 c.drawImage(spr.collar,-.19,-.24,.89,1.22);
 c.drawImage(spr.fern,-.5,-.36,1.1,.64);
 c.restore();
 return tip
}
