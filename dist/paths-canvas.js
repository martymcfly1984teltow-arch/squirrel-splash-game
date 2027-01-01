// Software projection for phones without WebGL 2. Geometry, forks, jump arcs,
// gaps and cameras come from the same world coordinates as the GPU version.
import {ridgeCamera,lensView} from './expedition.js';
import {groundAt,bend,spanAt,gaps,pathWidth,taken,lowLogs} from './districts.js';
import {plan,parts,delivered,smooth,strike} from './trail.js';
import {camera as chase,project} from './follow.js';
import {track,homeTree} from './forest.js';
import {sub,cross,dot,unit,U} from './mesh.js';
const {floor,ceil,max,min,abs,cos,sin,PI}=Math;
const clamp=(v,l,h)=>max(l,min(v,h));
function line(c,a,b,width,color){
 if(!a||!b)return;
 c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.lineWidth=width;c.strokeStyle=color;c.stroke()
}
function oval(c,x,y,u,v,col){
 c.fillStyle=col;c.beginPath();c.ellipse(x,y,u,v,0,0,2*PI);c.fill()
}
export function landscape(c,img,w,h,id,horizontal,vertical=0){
 const n=img.reviere.width/2-3,zoom=1.145;
 const s=max(h*zoom,w*zoom);
 c.drawImage(img.reviere,(id%2)*(n+3)+1.5,floor(id/2)*(n+3)+1.5,n,n,(w-s)*(.5+.29*sin(horizontal)),(h-s)*(.43+.4*sin(vertical)),s,s)
}
// The canvas fallback uses the trail's part IDs and animation times.
function board(c,x,y,w,h,light='#de9142'){
 c.fillStyle='#552815';c.fillRect(x-.008,y-.008,w+.016,h+.033);
 c.fillStyle=light;c.fillRect(x,y,w,h);
 c.fillStyle='#ffd475';c.fillRect(x,y,w,.012);
 c.fillStyle='#7d391b80';c.fillRect(x+w*.16,y+.58*h,w*.58,.011)
}
function timber(c,id){
 if(id<2){
   for(const j of [-1,1])board(c,.207*j-.052,-.24,.104,.48,'#a95727');
   for(const y of [-.22,.076])board(c,-.29,y,.58,.087);
 }else if(id===2)board(c,-.55,-.06,1.1,.12);
 else{
   const w=id===3?.79:1.04;
   for(let j=-1;j<=1;j++)board(c,-w/2,j*.113-.047,w,.104,j?'#ea9f50':'#c57432')
 }
}
export function woodBundle(c,o,x,y,u,tilt){
 c.save();c.translate(x,y);c.rotate(tilt);c.scale(u,u);
 timber(c,o.id);
 const depth=[.254,.254,.082,.182,.182][o.id];
 for(const side of [-1,1]){
   const a=side*(o.id<2?.13:.272);
   c.fillStyle='#123e37';c.fillRect(a-.032,-depth,.064,2*depth+.018);
   c.fillStyle='#3b8c80';c.fillRect(a-.023,-depth,.022,2*depth);
   oval(c,a,-.38*depth,.024,.024,'#ffd472')
 }
 c.restore()
}
export function workDrawing(c,s,x,y,u){
 c.save();c.translate(x,y);c.scale(u,u);
 oval(c,0,0,.91,.23,'#24160977');
 board(c,-.8,-.028,1.6,.045);
 for(const j of [-1,1])board(c,j*.747-.035,-.08,.07,.155);
 board(c,.6,-.99,.062,.96);
 board(c,.44,-1,.4,.296);
 c.fillStyle='#205e51';c.fillRect(.458,-.98,.364,.239);
 line(c,{x:.54,y:-.788},{x:.702,y:-.919},.035,'#ffc460');
 line(c,{x:.66,y:-.96},{x:.746,y:-.857},.064,'#ffecb4');
 let stack=0;
 for(let i=parts.length-1;i>=0;i--){
   if(!delivered(s,parts[i]))continue;
   const t=s.album.built?1:smooth(((s.assembly?.time||0)-[.08,.22,.71,.88,1.38][i])/.48);
   const leg=i<2;
   c.save();c.translate(leg?(i?1:-1)*(.33+.19*t):0,-(.082+stack)*(1-t)-[.33,.33,.365,.202,.694][i]*t-.22*sin(PI*t));
   c.scale(1+(leg?-.53:i===4?.42:.2)*t,leg?.21+1.06*t:i===2?1:.34+.35*t);
   timber(c,i);c.restore();
   if(i!==1||!delivered(s,parts[0]))stack+=.126
 }
 if(s.album.built){
   board(c,-.29,-.595,.2,.102,'#995327');
   line(c,{x:-.19,y:-.66},{x:-.19,y:-.395},.021,'#ffd57f')
 }
 c.restore()
}
export function swingHammer(c,s,x,y,u){
 if(!s.assembly||!s.assembly.time)return;
 c.save();c.translate(x,y);c.scale(u,u);c.rotate(-.16-strike(s)*1.13);
 board(c,-.083,-.03,.49,.056,'#8a4622');
 board(c,.299,-.146,.146,.271,'#91a0a9');
 board(c,.281,.091,.18,.056,'#ffc061');c.restore()
}
export function valley(c,w,h,spin,tilt){
 const top=h*(.25-.18*tilt),sky=c.createLinearGradient(0,0,0,top+.29*h);
 sky.addColorStop(0,'#80bee7');sky.addColorStop(.55,'#ffebaf');sky.addColorStop(1,'#ffeeab00');
 c.fillStyle=sky;c.fillRect(0,0,w,h);
 const sx=w*(.64+.47*sin(spin));
 const sun=c.createRadialGradient(sx,top*.66,0,sx,top*.66,h*.156);
 sun.addColorStop(0,'#fffdec');sun.addColorStop(.17,'#ffffdab3');sun.addColorStop(1,'#ffe69400');
 c.fillStyle=sun;c.fillRect(0,0,w,h);
 for(let j=0;j<3;j++){
   const y=top+j*.054*h,g=c.createLinearGradient(0,y-.06*h,0,y+.142*h);
   g.addColorStop(0,['#719294','#416f74','#284d42'][j]);g.addColorStop(1,'#ffecb000');
   c.fillStyle=g;c.beginPath();c.moveTo(-2,h);
   for(let x=-2;x<=w+3;x+=3){
     const a=spin*(1.9+j)+j*41+x/h*8;
     c.lineTo(x,y+h*(.021*sin(a)+.008*sin(3.2*a)+.005*cos(a*8)+.002*j*sin(a*37)))
   }
   c.lineTo(w,h);c.fill()
 }
}
const textures=new Map();
function material(type,img,spr){
 if(textures.has(type))return textures.get(type);
 const b=document.createElement('canvas');b.width=b.height=512;
 const c=b.getContext('2d');
 c.drawImage(img.trail,0,0,512,512);
 if(type==='snow'||type==='ice'){
   c.fillStyle=type==='ice'?'#86b6dadd':'#eaf6ffec';c.fillRect(0,0,512,512);
   if(type==='ice'){
     // Break the reflection into narrow streaks following the frozen stream.
     c.globalAlpha=.21;
     for(let j=0;j<128;j++){
       c.drawImage(img.reviere,654+24*sin(.33*j),878-j*.94,549,3,0,j*4,512,4)
     }
     c.globalAlpha=1;
     const shine=c.createLinearGradient(0,0,512,0);
     shine.addColorStop(0,'#e3f7ff');shine.addColorStop(.28,'#367aa833');
     shine.addColorStop(.53,'#28476466');shine.addColorStop(.75,'#80c6e112');shine.addColorStop(1,'#e3f7ff');
     c.fillStyle=shine;c.fillRect(0,0,512,512)
   }
   for(let j=0;j<1750;j++){
     const x=256+255*sin(j*.77),y=256+255*cos(j*2.13);
     c.fillStyle=j%3?'#ffffff90':'#6c8bac55';c.fillRect(x,y,type==='ice'?2+13*(1+sin(j)):1.2,1.3)
   }
 }else if(type==='bark'){
   c.drawImage(spr.trunk,0,0,800,800,0,0,512,512);c.globalAlpha=.38;c.drawImage(img.trail,0,0,512,512)
 }else if(type==='deck'){
   c.drawImage(spr.trunk,0,0,512,512);
   c.fillStyle='#be763580';c.fillRect(0,0,512,512);
   for(let i=0;i<16;i++){
     c.fillStyle='#341b10';c.fillRect(0,i*32,512,4);c.fillStyle='#f8c575ac';c.fillRect(0,i*32+4,512,2);
     for(const x of [19,491])oval(c,x,i*32+17,4,4,'#352620')
   }
 }
 textures.set(type,b);return b
}
// Apply an affine projection to one half of a narrow terrain band.
function tri(c,im,a,b,d,v,k,inverse){
 c.save();const ux=b.x-a.x,uy=b.y-a.y,dx=d.x-a.x,dy=d.y-a.y;
 c.transform(ux,uy,dx,dy,a.x,a.y);
 c.beginPath();c.moveTo(-.006,-.03);c.lineTo(1.032,-.03);c.lineTo(-.006,1.04);c.closePath();c.clip();
 if(inverse){c.translate(1,1);c.scale(-1,-1)}
 c.drawImage(im,0,v,512,k,-.005,-.05,1.01,1.11);
 c.restore()
}
// A paused photograph can look across the path as well as along it.
// Project actual bends and the live body frame, including a mid-jump pose.
export function orbitGrove(s,c,w,h,img,spr,art){
 const f=lensView(chase(s,w/h),s,w/h);
 const ray=unit(sub(f.focus,f.eye)),right=unit(cross(ray,U)),body=f.body;
 const yaw=Math.atan2(ray[0],-ray[2]);
 const focal=h/(2*Math.tan(f.fov*PI/360));
 const pos=p=>{
   const a=project(f,p,w,h);
   if(a&&a.depth>.24&&a.depth<32){a.u=focal/a.depth;return a}
 };
 const hero=pos(body.origin),feet=pos(f.shadow);
 const tilt=clamp(.5+.38*ray[1],.12,.8),high=!!s.tree||s.mode==='swing';
 const den=s.mode==='den'||s.mode==='digging'&&s.den;
 const air=!!(s.bound||s.flight||s.vault||s.mode==='swing'||s.transit||s.h>.01);
 const bg=high?img.canopy:s.mode==='water'?img.brook:img.forest;
 if(den){
   const b=max(h*.55,w)*1.22;
   c.drawImage(img.dens,s.den.id*627+2,1,623,1252,(w-b)*(.5+.46*sin(yaw)),(h-2*b)*tilt,b,b*2)
 }else art.cover(bg,.5+.44*sin(yaw),tilt,1.36);
 if(!hero)return;
 const list=[];
 const card=(p,pic,width,height)=>{
   if(!p||p.depth<1||p.x+width*p.u*.5<0||p.x-width*p.u*.5>w)return;
   if(p.depth<hero.depth&&abs(p.x-hero.x)<(width*.5+.52)*p.u)return;
   list.push({d:p.depth,draw:()=>art.stamp(pic,p.x,p.y,width*p.u,height*p.u)})
 };
 if(!den&&!high){
   const tex=material(s.mode==='water'?'ice':'trail',img,spr);
   const point=(z,x)=>pos(track(z,x,s.side));
   for(let j=floor(s.z*4)-54;j<=floor(s.z*4)+54;j++){
     const z=j/4, v=((j%16+16)%16)*32;
     for(let i=-6;i<6;i+=2){
       const a=point(z,i),b=point(z,i+2),d=point(z+.25,i),e=point(z+.25,i+2);
       if(!a||!b||!d||!e||min(a.y,b.y,d.y,e.y)>h||max(a.x,b.x,d.x,e.x)<0||min(a.x,b.x,d.x,e.x)>w)continue;
       list.push({d:(a.depth+b.depth+d.depth+e.depth)/4+.08,draw:()=>{
         tri(c,tex,a,b,d,v,32,false);tri(c,tex,e,d,b,v,32,true)
       }})
     }
     if(j%4===0)for(const side of [-1,1]){
       const seed=.5+.5*sin(j*9.34+side*2.7+z*1.387);
       card(point(z,side*(2.43+seed*.8)),seed>.76?spr.shrooms:seed<.2?spr.moss:spr.fern,1.36+seed,.72+.58*seed);
       if(j%12===0)card(point(z,side*(4.4+seed)),spr['oak'+abs(z/3%3)],5.18,10)
     }
   }
   card(pos(homeTree.root),img.wohneiche,8.35,8.35*img.wohneiche.height/img.wohneiche.width);
   for(const v of list.sort((a,b)=>b.d-a.d))v.draw()
 }
 if(high&&!air)art.stamp(spr.limb,hero.x,hero.y+hero.u*.97,hero.u*4.86,hero.u*1.24);
 if(feet&&!air)art.shadow(feet.x,feet.y,1.31*feet.u,.36*feet.u,.88);
 const a=Math.atan2(dot(body.z,right),dot(body.z,ray));
 if(s.mode==='climb')art.cling(s,hero.x,hero.y,hero.u,1,Math.sign(sin(a))||1,abs(sin(a)));
 else art.animal(hero.x,hero.y,hero.u*body.scale,s.dx,s.dz,s.speed>.02,air,den?'den':'walk',s.gait,1,a)
}
export function hike(s,c,w,h,img,spr,art){
 const r=s.region,id=r.id,t=s.time,tree=id===2,water=id===1,winter=id===3;
 const f=lensView(ridgeCamera(s,w/h),s,w/h);
 const yaw=Math.atan2(f.focus[0]-f.eye[0],f.eye[2]-f.focus[2]);
 const focal=h/(2*Math.tan(f.fov*PI/360));
 const pos=(z,x,v=0,secret=false)=>{
   const p=project(f,groundAt(r,z,x,secret,v),w,h);
   if(!p||p.depth<.5||p.depth>26)return;
   p.u=focal/p.depth;return p
 };
 const hero=pos(s.z,s.x,s.h+.028,s.secret),feet=pos(s.z,s.x,0,s.secret);
 landscape(c,img,w,h,id,.113*s.z+yaw,s.photo?.pitch||0);
 const fade=c.createLinearGradient(0,.27*h,0,.92*h);
 fade.addColorStop(0,'#0000');fade.addColorStop(1,['#0f190f','#1a4949','#765a32','#b4d2ec'][id]);
 c.fillStyle=fade;c.fillRect(0,0,w,h);
 if(water){
   const b=h*(.364+.1*cos(yaw));
   const waterline=c.createLinearGradient(0,b,0,h);
   waterline.addColorStop(0,'#57978900');waterline.addColorStop(.37,'#255958ba');waterline.addColorStop(1,'#0c292ef1');
   c.fillStyle=waterline;c.fillRect(0,b,w,h-b);
   for(let j=1;j<=123;j++){
     const v=(j*.317+t*.126)%1,x=w*(.5+.54*sin(6.7*j+v));
     const y=b+(h-b)*v;
     c.fillStyle='#dafbff47';c.fillRect(x,y,(.4+sin(t+j)**2)*v*48,1+v)
   }
 }
 const list=[],add=(point,draw,bias=0)=>{if(point)list.push({d:point.depth+bias,draw})};
 const lane=(z,secret,wid)=>{
   const v=z-.25;
   const a=pos(v,-wid,0,secret),b=pos(v,wid,0,secret),d=pos(z,-wid,0,secret),e=pos(z,wid,0,secret);
   if(!a||!b||!d||!e)return;
   if(min(a.y,b.y,d.y,e.y)>h||max(a.x,b.x,d.x,e.x)<0||min(a.x,b.x,d.x,e.x)>w)return;
   const deck=water&&spanAt(z-.1)&&!secret;
   const mat=deck?'deck':winter?!secret&&(z>14&&z<=29||z>41&&z<=54)?'ice':'snow':tree?'bark':'trail';
   const tex=material(mat,img,spr),row=((z*4+1599)%16)*32;
   add(pos(z,0,0,secret),()=>{
     tri(c,tex,a,b,d,row,32,false);tri(c,tex,e,d,b,row,32,true);
     if(deck||tree){
       line(c,a,d,.081*a.u,'#492d1a');line(c,b,e,.081*b.u,'#492d1a')
     }
   },.25);
   if(deck)for(const side of [-1,1]){
     const p=pos(v,side*wid,.71),q=pos(z,side*wid,.71);
     add(p,()=>{
       if(z%1===0)line(c,p,side<0?a:b,.089*p.u,'#5a3315');
       line(c,p,q,.059*p.u,'#412008');line(c,p,q,.024*p.u,'#ebb471')
     })
   }
 };
 const scenic=(z,sign,secret)=>{
   const n=floor(z*17+sign*317+160),seed=.5+.5*sin(n*14.37);
   const p=pos(z,(pathWidth(r,z,secret)+.23*seed)*sign,-.08,secret);
   if(!p||p.depth<1||!hero)return;
   const {x,y,u}=p;
   if(x< -3*u||x>w+3*u)return;
   add(p,()=>{
     const pressure=winter?0:max(0,1-Math.hypot(x-hero.x,y-hero.y)/(.85*hero.u));
     const v=(1-.64*pressure)*u,angle=winter?0:.038*sin(t*2.1+n)+sign*pressure*.52;
     art.shadow(x,y,1.61*u,.4*u,.89);
     c.save();c.translate(x,y);c.rotate(angle);
     const pic=winter?spr.snow:tree||seed<.52?spr.fern:water?spr.moss:n%2?spr.mooncap:spr.shrooms;
     const a=(winter?.79+seed*1.29:1.04+.63*seed)*u;
     art.stamp(pic,0,0,a,a*(pic===spr.mooncap?.96:.7)*v/u);
     c.restore()
   });
   if(!secret&&winter&&z%3===0){
     const q=pos(z,sign*(3.92+2.55*seed),-.49);
     if(q&&q.depth>2)add(q,()=>{
       const h=q.u*(5.6+3.98*seed);art.stamp(spr.spruce,q.x,q.y,h*.87,h)
     })
   }
   if(!secret&&id===0&&n%3===0){
     const far=pos(z,sign*(3+1.6*seed));
     if(far&&far.depth>2.6)add(far,()=>{
       art.stamp(spr.mooncap,far.x,far.y,far.u*3.1,far.u*3.5);
       art.stamp(spr.blue,far.x,far.y-1.6*far.u,far.u*3,far.u*2,.4)
     })
   }
 };
 const lo=floor(s.z)-19,hi=ceil(s.z)+21;
 for(let z=lo;z<=hi;z+=.25){
   if(tree&&gaps.some(([a,b])=>z>a&&z<=b))continue;
   const width=pathWidth(r,z);
   lane(z,false,width+(tree||water&&spanAt(z-.1)?0:water?.45:1.81));
   if(z>11&&z<=33)lane(z,true,1.79);
   if(z%1===0){
     if((!water||!spanAt(z))&&(!tree||z%2===0)){
       scenic(z,1,false);if(z<11||z>33)scenic(z,-1,false)
     }
     if(z>15&&z<=29){scenic(z,1,true);scenic(z,-1,true)}
   }
 }
 if(winter||id===0)for(const z of [5,36,55]){
   const p=pos(z,1.53);
   if(p&&p.depth>1.5)add(p,()=>{
     art.shadow(p.x,p.y,.97*p.u,.15*p.u,.76);
     art.stamp(spr.hare,p.x,p.y,1.12*p.u,1.08*p.u)
   },-.14)
 }
 for(const z of [17,27]){
   const p=pos(z,0,-.22,true);
   if(p&&p.depth>2.74&&(!s.secret||s.z<16||s.z>28))add(p,()=>art.stamp(spr.hollow,p.x,p.y,5.1*p.u,4.6*p.u))
 }
 if(id===0||winter)for(const z of lowLogs){
   const p=pos(z,0,-.06);
   if(p)add(p,()=>art.stamp(spr.log,p.x,p.y,4.11*p.u,.56*p.u))
 }
 for(const v of s.traces){
   const p=pos(v.z,v.x+v.paw*.115,.027,!!v.secret);
   if(p)add(p,()=>oval(c,p.x,p.y,.052*p.u,.031*p.u,winter?'#53638099':'#33140899'),-.16)
 }
 for(const g of r.finds){
   const p=pos(g.z,g.x,.13+.047*sin(t*3),g.hidden);
   if(!p||taken(s,g))continue;
   add(p,()=>{
     art.stamp(spr.blue,p.x,p.y+.23*p.u,1.086*p.u,1.09*p.u,.89);
     if(id===3){
       for(let j=0;j<3;j++){
         const dx=.234*p.u*cos(j*PI/3),dy=.234*p.u*sin(j*PI/3);
         line(c,{x:p.x-dx,y:p.y-.239*p.u-dy},{x:p.x+dx,y:p.y-.239*p.u+dy},.037*p.u,'#f2ffff')
       }
     }else if(id===2)art.stamp(spr.gold,p.x,p.y,.45*p.u,.52*p.u);
     else art.stamp(id===0?spr.bonnet:spr.pebbles,p.x,p.y,.54*p.u,.48*p.u);
     art.twinkle(p.x,p.y-.46*p.u,.49*p.u,.9)
   },-.21)
 }
 if(s.charging&&!s.photo){
   const b=plan(s);
   for(let j=1;j<=15;j++){
     const v=j/15,p=pos(s.z+(b.toZ-s.z)*v,s.x+(b.toX-s.x)*v,4*b.lift*v*(1-v)+.04,s.secret);
     if(p)add(p,()=>oval(c,p.x,p.y,j===15?14:3,3,'#ffec77'),-.28)
   }
 }
 for(const item of list.sort((a,b)=>b.d-a.d))item.draw();
 if(!hero||!feet)return;
 if(s.secret&&s.z>=17&&s.z<27){
   c.save();
   const a=s.dz<0?27-s.z:s.z-17;
   const wide=(1+.09*sin(a*.61))*h;
   const centre=w*.5-s.x*w*.14;
   const cave=img.dens.width*.5;
   // The hollow has open ends. Keep the centre clear so the player can
   // see both the actual path and its collectable behind the dark rim.
   c.globalAlpha=.91;
   c.beginPath();c.rect(0,0,w,h);c.ellipse(centre,h*.435,.242*h,.231*h,0,0,2*PI);
   c.clip('evenodd');
   c.drawImage(img.dens,id===1||id===3?cave:0,0,cave,img.dens.height,centre-wide*.5,-.05*h,wide,1.08*h);
   c.restore();
   const g=c.createRadialGradient(w*.5,h*.53,.15*h,w*.5,h*.53,.56*h);
   g.addColorStop(0,'#07181211');g.addColorStop(.67,'#120b0942');g.addColorStop(1,'#060605aa');
   c.fillStyle=g;c.fillRect(0,0,w,h);
   art.stamp(spr.blue,.14*w,.48*h,.43*w,.43*w,.51)
 }
 art.shadow(feet.x,feet.y,1.56*feet.u,.36*feet.u,.84/(1+s.h*2));
 const a=s.yaw+Math.atan((bend(r,s.z+.16,s.secret)-bend(r,s.z-.16,s.secret))/.32)-yaw;
 art.offer({kind:'sammy'},hero.x,hero.y-hero.u*.41,hero.u*.61,hero.u*.48,.86);
 art.animal(hero.x,hero.y,hero.u,s.dx,s.dz,s.speed>.02,!!s.bound,'walk',s.gait,1,a)
}
