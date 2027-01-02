// Wrap the old oak's moss and ridged bark around the same path that
// carries Sammy. The slender tip follows the same taper as the 3D bark.
import {branchLift,branchProfile,branchHeight,woodRadius,tipRadius,tipScale,clamp} from './trail.js';
const {abs,min,max,sin,cos}=Math;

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
export function limbArt(c,spr,lens,t,k,other,load,alpha,height,compact){
 const {reach,collar,length,tip:shoot}=branchProfile(t,k),y=branchHeight(t,k);
 const origin=other?t.span:0,sign=other?-1:1,dir=sign*lens.side;
 const chase=lens.chase||0;
 // The trunk is drawn as a vertical cylinder. During the chase the
 // perspective projection of its base and its collar diverge. Ease
 // the first few rings back into the cylinder, never move the tip.
 const seat=chase?lens.project(origin,0):null;
 const drift=chase?seat.x-lens.project(origin,y+collar,k).x:0;
 const point=f=>{
   const inset=reach*(1-f);
   const p=lens.project(origin+sign*reach*f,y+branchLift(t,k,inset)-load*f*f,k);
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
 // A long limb seen nearly end-on still needs several strips to show
 // its bow. Keep the existing strip budget on small screens.
 const n=clamp(Math.round(max(abs(tip.x-start.x)/(compact?21:15),length*1.7)),8,compact?12:19);
 const theta=Math.atan2(Math.sign(tip.x-start.x)*(tip.y-start.y),max(.01,abs(tip.x-start.x)))*chase;
 const nx=-sin(theta),ny=cos(theta);
 c.save();c.globalAlpha=alpha;
 let a=start;
 for(let j=1;j<=n;j++){
   const b=j===n?tip:point(j/n);
   band(c,spr.skin,a,b,.85*(j-1)/n,.85*j/n,nx,ny);
   a=b
 }
 // Project the bare continuation from the last paw contact. Its
 // diameter and small natural bend match the WebGL growth profile.
 const h=tipRadius(t,k),lip=y+branchLift(t,k,0)-load;
 for(let j=1;j<=4;j++){
   const u=j/4,r=h*tipScale(u);
   const p=lens.project(origin+sign*reach*(1+shoot.length*u/length),
     lip+r-h+shoot.dip*shoot.length*u*u,k);
   p.h=2*p.u*r;
   band(c,spr.skin,a,p,.85+.15*(j-1)/4,.85+.15*u,nx,ny);
   a=p
 }
 c.translate(start.x,start.y);c.scale(dir*start.u,start.u);
 c.rotate(.72*chase*dir*theta);
 c.drawImage(spr.collar,-.19,-.24,.89,1.22);
 c.drawImage(spr.fern,-.5,-.36,1.1,.64);
 c.restore();
 return tip
}
