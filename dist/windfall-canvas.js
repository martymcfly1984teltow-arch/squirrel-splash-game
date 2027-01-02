// The fallback shares the physical surface, the cut and the axe beat with
// the 3D route. One small skin wraps the existing bark around the log.
import {LOG,logX,logHeight,chopPose} from './windfall.js';
import {hasTimber} from './seasons.js';
import {smooth} from './trail.js';
import {oval,stroke,blend} from './sling-art.js';
const {sin,cos,PI,max,min,abs}=Math;
const length=LOG.tip-LOG.start;

export function logSkin(surface,spr){
 const skin=surface(112,1344),c=skin.getContext('2d');
 for(let i=0;i<56;i++){
   const x=56*(1-cos(i*PI/56)),w=56*(1-cos((i+1)*PI/56))-x;
   c.drawImage(spr.trunk,103+i*3,0,3,1600,x,0,w+.54,1344)
 }
 c.fillStyle=blend(c,0,0,112,0,'#1c130dcc','#21170340','#ffce7440','#ffd57c10','#38210c4d','#241506cb');
 c.fillRect(0,0,112,1344);
 for(let i=0;i<42;i++){
   const y=i*32+11*sin(i),x=i%3?-18:89;
   c.drawImage(spr.moss,x,y,32+19*sin(i*1.41),48+36*cos(i*7.85))
 }
 return skin
}
function rings(c,x,y,r){
 c.save();c.translate(x,y);c.scale(r,.73*r);
 oval(c,0,0,1,.97,'#9b632d','#402712',.12);
 oval(c,.02,.02,.8,.86,'#e1ab66');
 for(let i=1;i<5;i++)oval(c,-.11+.02*i,.06,.154*i,.17*i,null,'#8e4d24',.044,.43);
 stroke(c,[[.83,.41],[.36,.27],[.48,.26],[.08,.13]],.074,'#57270f');
 c.restore()
}
// Edge joins overlap by a subpixel. Skip rings behind the eye, including
// the near end when looking back at the trunk from beneath the bridge.
export function windfall(c,s,spr,at,shadow,depthTo,dir,near,w,h){
 const far=dir>0?LOG.tip:LOG.start,base=dir>0?LOG.start:LOG.tip;
 if(depthTo(far)<near||depthTo(base)>17||s.bridge)return;
 const count=54,step=length/count;
 const point=i=>{
   const z=LOG.start+step*i,r=.435-.13*i/count;
   const q=at(logX(z),z,logHeight(z)-r*.46,0);
   q.r=q.u*r;
   return q
 };
 for(let i=0;i<=count;i+=3){
   const z=LOG.start+i*step;
   if(depthTo(z)<near)continue;
   const p=at(logX(z)+.24*logHeight(z),z,0,0);
   shadow(p.x,p.y,1.98*p.u,1.07*p.u,.56/(1+logHeight(z)*.86))
 }
 const skin=spr.fallen;
 let i=dir>0?count:0,a=point(i);
 for(;i!==(dir>0?0:count);i-=dir){
   const j=i-dir,z=LOG.start+step*j;
   if(depthTo(z)<near)break;
   const b=point(j),r=(a.r+b.r)*.5;
   if(max(a.x,b.x)+r>0&&min(a.x,b.x)-r<w&&max(a.y,b.y)+r>0&&min(a.y,b.y)-r<h){
     const x=b.x-a.x,y=b.y-a.y,d=Math.hypot(x,y);
     if(d>.01){
       c.save();c.translate(a.x,a.y);
       c.transform(y/d,-x/d,x/d,y/d,0,0);
       c.drawImage(skin,0,min(i,j)*skin.height/count,skin.width,skin.height/count,-r,-.56,2*r,d+1.26);
       c.restore()
     }
     if(j===14||j===25||j===38||j===50){
       const side=j===25?dir:-dir;
       c.save();c.translate(b.x,b.y);c.scale(r*side,r);
       c.lineCap=c.lineJoin='round';
       const branch=[[.52,.1],[1.16,-.21],[1.6,-.65]];
       stroke(c,branch,.45,'#372614');stroke(c,branch,.31,'#81502e');
       stroke(c,[[.72,-.09],[1.13,-.29],[1.53,-.68]],.067,'#c49350');
       rings(c,1.6,-.65,.21);
       c.drawImage(spr.moss,.46,-.32,.82,.63);
       c.restore()
     }
     if(j===count)rings(c,b.x,b.y,b.r);
   }
   a=b
 }
}
// The near end stays on the cut. In the illustrated view tilt the split
// face towards the player so the rim is readable on a narrow phone.
function billet(c,x,y,u,side,arc){
 c.save();c.translate(x,y);c.scale(side*u*.01,u*.01);c.rotate(-.77+arc*2.7);
 c.lineCap=c.lineJoin='round';
 const bark=[[0,0],[44,1]];
 stroke(c,bark,34,'#3b1b10');
 stroke(c,bark,31,blend(c,0,-13,0,16,'#e69a50','#984821','#4d271b'));
 stroke(c,[[3,8],[17,5,21,10,31,7],[49,8]],3,'#56270c');
 stroke(c,[[6,4],[25,2],[32,5],[53,3]],1.5,'#dc853c');
 stroke(c,[[1,-7],[23,-5,40,-9,48,-6]],15,'#803810');
 stroke(c,[[1,-8],[25,-7],[48,-7]],12,blend(c,0,-15,0,-1,'#fff2b0','#ffc468','#b65d24'));
 stroke(c,[[6,-11],[13,-8],[25,-9],[31,-11],[48,-10]],1.4,'#a04a1c');
 stroke(c,[[11,-5],[39,-6]],1,'#ffecab');
 oval(c,0,0,13,16,'#ffc471','#552612',2);
 for(let i=1;i<4;i++)oval(c,-2+i*.45,1,i*3.4,i*4.3,null,'#a45522',1.22);
 stroke(c,[[-11,7],[-5,4],[-6,6],[-1,3]],1.4,'#672d13');
 c.restore()
}
export function splitWood(c,s,at,p,axe,twinkle,quiet){
 const t=s.chop?.t,cut=t!=null?t>=.56:hasTimber(s,LOG.id);
 const q=at(logX(LOG.cut)+.37,LOG.cut,logHeight(LOG.cut)+.017,0);
 const u=q.u;
 if(cut)rings(c,q.x-.06*u,q.y+.075*u,.093*u);
 if(t==null&&cut)return;
 const side=at(logX(LOG.cut),LOG.cut,0,0).x<q.x?1:-1;
 const f=t==null?0:smooth((t-.56)/.37),arc=f*(1-f);
 if(!cut)oval(c,q.x+.11*u*side,q.y-.04*u,.32*u,.12*u,'#2611048c',null,0,-.52*side);
 if(f<1)billet(c,q.x+(p.x-q.x)*f,q.y+(p.y-.44*p.u-q.y)*f-(quiet?0:2.3*arc*u),u*(1-smooth(f)),side,arc);
 if(t==null){
   const x=q.x+.23*side*u,y=q.y-.46*u;
   if(quiet){
     oval(c,x,y,.048*u,.011*u,'#ffce65');oval(c,x,y,.014*u,.063*u,'#fff3b2')
   }else twinkle(x,y,.42*u,s.axe?.92:.62);
   return
 }
 const {angle,raise,weight,bend}=chopPose(t);
 const handX=p.x+.31*p.u,handY=p.y-(.53+.15*raise-.17*bend)*p.u;
 // Handle pivots about the paws. Blend the blade into the exact exposed
 // wood at impact, independently of camera zoom and sprite resolution.
 const hit=smooth((t-.38)/.18)*(1-smooth((t-.61)/.17));
 const a=max(angle,.09)-.646;
 const size=.61*p.u;
 const x=handX+hit*(q.x+.116*u-handX-size*(.66*cos(a)+.18*sin(a)));
 const y=handY+hit*(q.y-handY-size*(.66*sin(a)-.18*cos(a)));
 c.save();c.globalAlpha=weight*(1-smooth((t-.615)/.18));c.translate(x,y);c.rotate(a);
 c.drawImage(axe,-.214*size,-.72*size,size,size);
 c.restore();
 if(!quiet&&t>.56&&t<.91){
   const f=(t-.56)/.35;
   for(let j=0;j<9;j++){
     const x=q.x+sin(5.8*j)*u*f*.65,y=q.y+u*f*(f-.84)*(.95+2.6*abs(cos(j)));
     oval(c,x,y,.048*u*(1-f),.019*u*(1-f),j%2?'#edb75c':'#ffdea4',null,0,j+f*7)
   }
 }
}
