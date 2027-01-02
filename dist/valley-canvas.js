import {flowers2D,brookFlowers} from './verge.js';
import {riverSky,waterBand,waterMirror,waterTrail} from './water-art.js';
// The same trail stations, camera, bridge state and animal poses are used
// in both renderers. Only the Canvas version needs projected river poses.
import {ridgeCamera,lensView} from './expedition.js';
import {groundAt} from './districts.js';
import {plan,smooth} from './trail.js';
import {sheets,frames} from './river-poses.js';
import {caveTips,drip,raftMotion} from './valley-wildlife.js';
import * as V from './valley.js';
const {floor,min,max,cos,sin,abs,PI}=Math;
const TAU=2*PI;
const by=(z,a,b)=>z>=a&&z<=b;
const clamp=t=>max(0,min(t,1));
function wash(c,x,y,width,height,colors){
 const g=c.createLinearGradient(0,y,0,y+height);
 colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
 c.fillStyle=g;c.fillRect(x,y,width,height)
}
function ink(c,points,col,pen=0){
 c.beginPath();c.moveTo(points[0][0],points[0][1]);
 for(let k=1;k<points.length;k++)c.lineTo(points[k][0],points[k][1]);
 if(pen){c.lineWidth=pen;c.strokeStyle=col;c.stroke()}
 else{c.closePath();c.fillStyle=col;c.fill()}
}
// The silhouettes follow the phase of the hunt in valley-wildlife.js.
function animal(c,id,p,t,oval){
 const {x,y,u}=p;
 c.save();c.translate(x,y);c.scale(u,u);
 const dot=(x,y,r,d,col)=>oval(c,x,y,r,d,col);
 const eye=(x,y,r)=>{dot(x,y,r,r,'#0e1614');dot(x-.28*r,y-.32*r,.32*r,.32*r,'#fff')};
 switch(id){
 case 'fish':{
   const arc=clamp(t%3.74/.84);
   if(arc===1)c.globalAlpha=.6;
   c.rotate((arc-.5)*1.95);
   dot(0,0,.252,.088,'#4e745c');dot(0,.026,.238,.053,'#efbf87');
   ink(c,[[-.17,0],[-.37,-.074],[-.34,.097]],'#a76b3d');
   for(let j=0;j<5;j++)dot(-.13+.054*j,-.037+.019*sin(j*4),.012,.013,'#1c322a');
   eye(.157,-.012,.02);break
 }
 case 'frog':
   dot(0,0,.34,.09,'#45752d');dot(0,-.021,.312,.057,'#76a143');
   c.translate(0,-.24*max(0,sin((t%6.4-2.2)*6.54))*+by(t%6.4,2.2,2.68));
   dot(0,-.093,.138,.108,'#779525');dot(0,-.084,.092,.057,'#f3d87c');
   for(const j of [-1,1]){
     dot(.127*j,-.064,.051,.041,'#658429');dot(.07*j,-.185,.048,.045,'#96b534');
     eye(.074*j,-.184,.026)
   }
   break;
 case 'fly':
   c.rotate(.52*sin(t*4));
   for(const j of [-1,1])for(const k of [-1,1]){
     dot(.09*j,.023*k,.1,.017+.009*sin(43*t),'#c3fcfeed')
   }
   dot(0,.037,.019,.14,'#24acba');dot(0,-.061,.035,.038,'#174071');break;
 case 'bird':{
   if(cos(t*.95)<0)c.scale(-1,1);
   const v=.23*sin(16.1*t);
   ink(c,[[-.07,0],[-.28,-.087+v],[.02,-.029]],'#154976');
   dot(0,0,.18,.091,'#04739b');dot(.053,.038,.127,.072,'#ec7c20');
   dot(.132,-.069,.103,.096,'#107695');
   ink(c,[[.194,-.1],[.398,-.067],[.208,-.053]],'#131a1c');
   ink(c,[[-.196,.024],[-.277,-.051+v],[-.079,-.048+v],[.037,-.017]],'#0d9eb4');
   eye(.157,-.093,.019);break
 }
 case 'otter':
   dot(-.191,0,.364,.088,'#59331a');c.translate(0,-.073-.04*sin(1.2*t));
   for(const j of [-1,1])dot(.13*j,-.091,.045,.044,'#452513');
   dot(0,0,.181,.142,'#844925');dot(0,.046,.138,.083,'#e1b076');
   for(const j of [-1,1]){
     eye(.078*j,-.038,.026);dot(.056*j,.026,.069,.052,'#efc892');
     for(let i=0;i<3;i++)ink(c,[[.055*j,.043],[.225*j,.073-.038*i]],'#fbe5be',.004)
   }
   dot(0,.011,.04,.025,'#241205');break;
 case 'newt':
   ink(c,[[-.16,0],[-.31,-.02],[-.47,.014*sin(t)]],'#171514',.039);
   for(const v of [-1,1])for(const j of [-1,1])ink(c,[[.11*j,0],[.17*j,.092*v],[.122*j,.1*v]],'#171514',.031);
   dot(0,0,.214,.053,'#151314');dot(.18,-.021,.082,.057,'#151314');
   for(let j=0;j<6;j++)dot(-.147+.055*j,.016*sin(j*4),.018,.021,'#ffb822');
   eye(.199,-.043,.014)
 }
 c.restore()
}
function prop(c,p,item,t,oval){
 const {x,y,u}=p;
 c.save();c.translate(x,y);c.scale(u,u);c.lineCap='round';
 const dot=(x,y,r,d,col)=>oval(c,x,y,r,d,col);
 switch(item.id){
 case 'chest':
   wash(c,-.418,-.39,.836,.39,['#f9b344','#75330c']);
   dot(0,-.391,.416,.153,'#5b200a');
   wash(c,-.418,-.465,.836,.129,['#d88038','#85461c']);
   for(const x of [-.32,.259]){
     c.fillStyle='#ffcb59';c.fillRect(x,-.461,.064,.454);
     for(const y of [-.41,-.09])dot(x+.032,y,.013,.013,'#533616')
   }
   c.fillStyle='#441d0c';c.fillRect(-.417,-.344,.834,.04);
   c.fillStyle='#ffe59e';c.fillRect(-.066,-.369,.132,.135);
   dot(0,-.312,.023,.023,'#371603');break;
 case 'bench':
   for(const x of [-.53,.39])wash(c,x,-.581,.14,.581,['#501f0b','#bc783b']);
   wash(c,-.69,-.653,1.38,.193,['#ffca73','#85471d']);
   for(const y of [-.72,-.74])ink(c,[[-.48,y],[0,y+.021]],'#f3c464',.051);
   ink(c,[[.23,-.88],[.38,-.643]],'#9a5221',.055);
   ink(c,[[.112,-.854],[.305,-.949]],'#809592',.09);break;
 case 'lever':
   wash(c,-.102,-.54,.204,.54,['#eda352','#744923']);
   ink(c,[[0,-.49],[.14,-.83]],'#443622',.066);dot(.14,-.83,.099,.098,'#ff7733');break;
 case 'wood':case 'wood2':{
   c.scale(item.id==='wood'?-1:1,1);
   const branch=[[-.46,-.08],[-.22,-.146],[.04,-.1],[.28,-.132],[.47,-.201]];
   ink(c,branch,'#573923',.18);ink(c,branch,'#916438',.154);ink(c,branch,'#c89456',.116);
   for(let j=0;j<7;j++){
     const g=branch.map(([x,y],i)=>[x,y+(j-3)*.016+.009*sin(j*4.83-i)]);
     ink(c,g,j%2?'#663a2190':'#ffce8b85',.006)
   }
   ink(c,[[-.48,-.114],[-.22,-.19],[.04,-.143],[.28,-.176]],'#ffe0a1',.026);
   for(const side of [-1,1]){
     const fork=[[side*.126,-.118],[side*.21,-.217],[side*.31,-.282-side*.051]];
     ink(c,fork,'#835331',.066);ink(c,fork,'#e1ba86',.037)
   }
   for(let j=0;j<5;j++)dot(-.456,-.08,.052-j*.01,.081-j*.015,j%2?'#a46737':'#eec18a');
   ink(c,[[-.467,-.079],[-.493,-.049]],'#582e14',.007);
   break
 }
 case 'vine':{
   const stem=Array.from({length:34},(_,i)=>{
     const a=i*.45,r=.145+i*.006;return [r*sin(a),-.096+.46*r*cos(a)-.038*i/33]
   });
   stem.push([.33,-.184],[.29,-.269],[.36,-.311]);
   ink(c,stem,'#334a20',.064);ink(c,stem,'#a5bf4a',.036);
   for(const i of [6,14,21,28,34]){
     const [a,b]=stem[i];
     c.save();c.translate(a,b);c.rotate(-.43+sin(i));
     dot(.072,0,.103,.057,i%2?'#b9da57':'#7fad35');
     ink(c,[[0,0],[.154,0]],'#e9f692',.009);c.restore()
   }
   break
 }
 case 'fruit':
   ink(c,[[0,0],[.04,-.23]],'#462408',.03);dot(.081,-.172,.092,.039,'#749e15');
   for(const j of [-1,1])dot(.052*j,0,.117,.164,j===1?'#bd1b05':'#e34612');
   dot(-.088,-.079,.024,.038,'#ffba67');break;
 default:
   for(const [r,tone] of [[.285,'#502008'],[.249,'#ffc177'],[.213,'#832319'],[.141,'#fff1c8'],[.077,'#ef4116']])
     dot(0,0,r,r,tone)
 }
 c.restore()
}
// Several offset curtains accelerate around the rock lip. The waterfall
// photo supplies fine grain behind the moving ribbons and airborne mist.
function curtain(c,p,width,drop,time,alpha,oval,stamp,spr,photo,compact){
 if(!p||alpha<=.01)return;
 const u=p.u*width,h=p.u*drop;
 c.save();c.translate(p.x,p.y);c.scale(u,h);c.globalAlpha=clamp(alpha);
 c.save();
 c.beginPath();c.moveTo(-.45,-1);c.lineTo(.43,-.93);c.lineTo(.53,-.39);
 for(let j=25;j>=0;j--)c.lineTo(-.56+1.15*j/25,-.016+.012*sin(4.5*j+time*2.7));
 c.lineTo(-.49,-.41);c.closePath();c.clip();
 const k=photo.width/780;
 c.drawImage(photo,541*k,47*k,86*k,187*k,-.6,-1,1.2,1);
 wash(c,-.6,-1,1.2,1,['#96b9bc10','#a1dddd29','#d4ffffaa']);
 // The lip casts a shadow through the sheet. Acceleration spreads
 // the broken filaments vertically as they fall into the spray.
 const base=c.createLinearGradient(0,-1,0,.12);
 base.addColorStop(0,'#1c423e90');base.addColorStop(.24,'#1e606626');
 base.addColorStop(.77,'#79bbca35');base.addColorStop(1,'#e8ffffba');
 c.fillStyle=base;c.fillRect(-.6,-1,1.2,1);c.restore();
 const spray=c.createLinearGradient(0,-.17,0,.087);
 spray.addColorStop(0,'#c7fdff00');spray.addColorStop(.59,'#d7faffc2');spray.addColorStop(1,'#c9ffff00');
 c.fillStyle=spray;c.fillRect(-.599,-.17,1.198,.257);
 const n=compact?33:51;
 c.lineCap='round';
 for(let pass=0;pass<4;pass++){
   c.beginPath();
   for(let i=0;i<n;i++){
     const x=.88*(i/(n-1)-.5)+.008*sin(21*i),drift=.032*sin(3.21*i+.49*time);
     const lip=-.96+.08*x+.018*sin(i*4.2);
     if(pass<2){
       if((i%3===0)!==(pass===0))continue;
       c.moveTo(x,lip);c.bezierCurveTo(x+.017*sin(i),-.81,x+drift,-.39,1.14*x+drift,.013*sin(9*i+time))
     }else{
       const seed=(i*.61803+time*(.68+.12*sin(14*i))+.47*pass)%1;
       const y=lip*(1-seed*seed),a=x*(1+.14*seed*seed)+drift*seed;
       c.moveTo(a,y);c.lineTo(a+.018*seed*drift,min(0,y+.011+.14*seed))
     }
   }
   c.strokeStyle=['#e1ffff67','#ecffff45','#ffffff9c','#dafdff87'][pass];
   c.lineWidth=[.022,.013,.005,.0028][pass];c.stroke()
 }
 for(let pass=0;pass<3;pass++){
   c.beginPath();
   for(let j=pass;j<(compact?53:83);j+=3){
     const v=(.618*j+time*(pass===2?1.5:.84))%1;
     const x=.53*sin(17*j)+.17*v*sin(29*j);
     const y=.027-.53*v*(1-v)*(pass===2?1.34:.7)+.031*sin(j*6.79);
     const r=pass===2?.003+.006*v:.012+.056*v;
     c.moveTo(x+r,y);c.ellipse(x,y,r,.42*r,0,0,TAU)
   }
   c.fillStyle=['#d6fbff7a','#edffff93','#ffffffde'][pass];c.fill()
 }
 c.restore();
 stamp(spr.blue,p.x,p.y+.13*h,1.56*u,.46*h,alpha*.29)
}
function crystal(c,x,y,r,violet,t,seed){
 for(const side of [0,1,-1]){
   c.save();c.translate(x,y);c.rotate(side*.52+.096*cos(seed));c.scale(r,side?r*(.57+.18*sin(seed*4+side)):r);
   // A narrow internal reflection slides below the crown of the prism.
   const core=c.createLinearGradient(0,-1,.027,.02);
   core.addColorStop(0,'#e1ffff');core.addColorStop(.21,violet?'#d8beff':'#8cf8fb');
   core.addColorStop(.64,violet?'#8271d2':'#2897b5');core.addColorStop(1,'#243460');
   ink(c,[[-.096,0],[-.1,-.77],[0,-1],[.125,-.81],[.096,0]],violet?'#6455ba':'#247b9e');
   ink(c,[[-.096,0],[-.1,-.77],[0,-1],[.02,-.746],[.014,-.017]],core);
   const v=-.45+.168*sin(.75*t+seed*3.1+side);
   ink(c,[[-.096,v],[-.094,v-.093],[.015,v-.184],[.109,v-.15],[.014,v-.124]],'#e4ffff65');
   ink(c,[[.019,-.732],[.015,-.026],[.047,-.409]],'#edffff91');
   ink(c,[[-.1,-.77],[0,-1],[.125,-.81],[.02,-.746]],'#e4ffff');c.restore()
 }
}
// Look up a baked pose without blocking the valley while it decodes.
function riverPose(c,img,index,hero,sheet,reflection=null,t=0){
 const [page,x,y,w,h,dx,dy]=frames[index];
 const a=sheet?sheet(sheets[page]):img[sheets[page][0]];
 if(!a?.complete||!a.naturalWidth)return false;
 const k=hero.u/104;
 if(reflection){
   waterMirror(c,a,hero.x+(dx+w/2)*k,hero.y+(dy+h)*k,w*k,h*k,reflection.y,t,.34,.57,x,y,w,h);
   return true
 }
 c.drawImage(a,x,y,w,h,hero.x+k*dx,hero.y+k*dy,w*k,h*k);return true
}
function raft(c,p,roll,oval,bark,t){
 const {x,y,u}=p;
 c.save();c.translate(x,y+.094*u);c.scale(u,u);c.rotate(-roll);
 oval(c,0,.032,1.14,.58,'#1236346e');
 oval(c,0,.29,.88,.19,'#132b2c88');
 for(let i=-3;i<=3;i++){
   const x=i*.213;
   const shape=[[x-.102,.349],[x+.102,.349],[.71*x+.076,-.484],[.71*x-.076,-.484]];
   ink(c,shape,i%2?'#965222':'#b37137');
   if(bark?.width){
     c.save();c.clip();c.globalAlpha=.72;
     c.drawImage(bark,200+i*51,33,117,662,x-.37,-.484,.74,.85);c.restore()
   }
   ink(c,[[x+.087,.345],[.71*x+.064,-.467]],'#341e1290',.032);
   ink(c,[[x-.048,.349],[.71*x-.036,-.474]],'#f4ad5f',.024);
   oval(c,x,.349,.107,.081,'#52240d');oval(c,x,.345,.092,.066,'#e29949');
   oval(c,x,.344,.066,.049,'#ba6e31');oval(c,x,.343,.053,.04,'#f3bb70');
   oval(c,x+.007,.344,.029,.022,'#ae6327');
   ink(c,[[x+.063,.304],[x+.026,.335]],'#522818',.009);
   oval(c,x+.008*sin(t*3+i),.42+.009*cos(t*2+i),.086,.014,'#cdf4dc98')
 }
 for(const i of [-.306,.235]){
   ink(c,[[-.728-.26*i,i],[.728+.26*i,i]],'#213e12',.074);
   ink(c,[[-.728-.26*i,i],[.728+.26*i,i]],'#859442',.044)
   for(let j=-3;j<=3;j++){
     const x=j*(.187+.071*i);
     ink(c,[[x-.019,i+.034],[x+.007,i-.039],[x+.031,i+.029]],'#d6c976',.013)
   }
 }
 oval(c,.074,-.028,.53,.144,'#31180c76');
 c.restore()
}
function wake(c,at,s,motion){
 const {dir,speed,phase}=motion;
 if(speed<.025)return;
 for(const side of [-1,1])for(let k=0;k<3;k++){
   const age=(phase+k/3)%1;
   const points=[];
   for(let j=0;j<=8;j++){
     const u=j/8;
     const x=side*(.37+.41*u+age*(.47+.28*u));
     const z=s.z-dir*(.77+age*(.57+1.32*speed)+.24*sin(PI*u)-.33*u);
     if(!V.swimWater(z))continue;
     const p=at(z,s.x+x,V.waterLevel(z)+.014);
     if(p)points.push([p.x,p.y])
   }
   if(points.length>1)ink(c,points,'rgba(190,251,255,'+.77*speed*sin(PI*age)+')',1.2+speed*2)
 }
}

// Mirror one continuous section of the stream around the four-metre
// repeat. An extra row at the end lets a flowing band straddle the join.
const surfaces=new WeakMap();
function riverSkin(pic,cave){
 if(typeof document==='undefined'||!document.createElement)return pic;
 let pair=surfaces.get(pic);
 if(!pair){pair=[];surfaces.set(pic,pair)}
 const id=+cave;
 if(pair[id])return pair[id];
 const tile=document.createElement('canvas');tile.width=512;tile.height=544;
 const c=tile.getContext('2d');
 for(let j=0;j<3;j++){
   c.save();c.translate(0,j===1?512:j*256);
   if(j===1)c.scale(1,-1);
   c.drawImage(pic,.13*pic.width,.597*pic.height,.74*pic.width,.33*pic.height,0,0,512,256);
   c.restore()
 }
 const tint=c.createLinearGradient(0,0,512,0);
 const colors=cave?['#091b3cd2','#0c336bbb','#13417798','#193977b3','#150f32df']:
   ['#0f3831bd','#10524d96','#2c888590','#145962a2','#0b2831cc'];
 for(let i=0;i<5;i++)tint.addColorStop(i/4,colors[i]);
 c.fillStyle=tint;c.fillRect(0,0,512,544);
 pair[id]=tile;
 if(typeof createImageBitmap==='function'){
   try{createImageBitmap(tile).then(bitmap=>{
     pair[id]=bitmap;tile.width=tile.height=1
   },()=>{})}catch{}
 }
 return tile
}

// Quarter-metre strips are fixed in the world. Build their corners once
// as they come into view. Only the moving deck can change shape. These
// two arrays are bounded by the path length and retain no drawing state.
const strips=[[],[]];
// The projection queue lives for one frame. Recycle the numeric points
// only, so no reference to a player, drawing callback or image survives.
const projections=new WeakMap();
const landmarks=[...V.props,...V.targets];
function strip(region,z,secret,bridge){
 const row=strips[+secret],i=z*4,q=z-.125;
 const deck=by(q,...V.bridge),lift=deck?1-bridge:0;
 if(row[i]?.lift===lift)return row[i];
 const pool=V.swimWater(q),log=by(q,...V.log);
 const wid=V.width(q,secret)+(deck||log?0:.65);
 const p=(z,x,y=0)=>{
   if(lift>0){
     const angle=lift*1.21,dz=7-abs(z-45);
     return groundAt(region,z+(z<=45?1:-1)*dz*(cos(angle)-1),x,false,y+dz*sin(angle))
   }
   return groundAt(region,z,x,secret,y+(pool?V.waterLevel(z):0))
 };
 return row[i]={
   lift,pool,deck,log,mid:p(q,0),
   a:p(z-.25,-wid),b:p(z-.25,wid),d:p(z,-wid),e:p(z,wid),
   rails:deck?[-wid,wid].map(x=>[p(z,x,.74),p(z-.25,x,.74)]):null
 }
}
export function valleyTrail(s,c,w,h,img,spr,art,tools){
 const {tri,material,landscape,valley,line,oval}=tools;
 const {stamp,twinkle,shadow}=art;
 const quiet=s.gentle||art.quiet,compact=!!art.compact;
 const v=s.valley,t=quiet?0:s.time;
 const view=quiet?{...s,time:0,gentle:true}:s;
 const f=lensView(ridgeCamera(view,w/h),view,w/h);
 const yaw=Math.atan2(f.focus[0]-f.eye[0],f.eye[2]-f.focus[2]);
 const focal=h/(2*Math.tan(f.fov*PI/360));
 // Same projection as follow.project. Test the depth of each corner
 // before allocating its screen coordinates or entering the draw queue.
 const m=f.vp;
 let points=projections.get(c),used=0;
 if(!points)projections.set(c,points=[]);
 const pos=p=>{
   const x=p[0],y=p[1],z=p[2],depth=m[3]*x+m[7]*y+m[11]*z+m[15];
   if(depth<.48||depth>29)return;
   const out=points[used]??(points[used]={x:0,y:0,depth:0,u:0});
   used++;
   out.x=(1+(m[0]*x+m[4]*y+m[8]*z+m[12])/depth)*w*.5;
   out.y=(1-(m[1]*x+m[5]*y+m[9]*z+m[13])/depth)*h*.5;
   out.depth=depth;out.u=focal/depth;
   return out
 };
 const at=(z,x,v=0,secret=false)=>pos(groundAt(s.region,z,x,secret,v));
 const hero=pos(f.body.origin),cave=by(s.z,102,125);
 const list=[],add=(p,draw,bias=0)=>{
   if(p&&p.x>-3*p.u&&p.x<w+3*p.u)list.push({d:p.depth+bias,draw,p})
 };
 // The stepped path shares the original high-resolution forest textures.
 const panorama=cave?img.dens:s.z<66?img.cascade:img.brook;
 if(cave)c.drawImage(panorama,panorama.width/2,0,panorama.width/2,panorama.height,0,0,w,h);
 else if(s.z>148)valley(c,w,h,yaw,s.orbit.tilt);
 else if(by(s.z,66,103))landscape(c,img,w,h,1,yaw,.3);
 else{
   const blend=smooth((s.z-3)/10)*smooth((47-s.z)/11);
   if(blend<1){
     const k=max(w/panorama.width,h/panorama.height);
     c.drawImage(panorama,(w-k*panorama.width)*(.5+.18*sin(yaw)),0,k*panorama.width,k*panorama.height)
   }
   riverSky(c,img,w,h,yaw,t,blend)
 }
 wash(c,0,h*.22,w,h*.78,cave?['#09182800','#091935a4','#071625']:['#17535000','#205552a9','#062522']);
 const bed=(z,secret)=>{
   const q=z-.125;
   if(by(q,...V.ravine))return;
   const face=strip(s.region,z,secret,v.bridge);
   const mid=pos(face.mid);
   const {pool,deck,log}=face;
   // Rail posts can still be visible when the centre of a deck is not.
   if(!deck&&(!mid||mid.x<=-3*mid.u||mid.x>=w+3*mid.u))return;
   const a=pos(face.a);if(!a)return;
   const b=pos(face.b),d=pos(face.d),e=pos(face.e);
   if(!b||!d||!e||min(a.y,b.y,d.y,e.y)>h||max(a.y,b.y,d.y,e.y)<0)return;
   const row=(((z*4+1600)%16)+16)%16*32;
   const spray=smooth((q-95.5)/4.2)*smooth((102.6-q)/2);
   const tex=pool?riverSkin(img.brook,q>100):material(deck?'deck':log?'bark':'trail',img,spr);
   add(mid,()=>{
     const shift=pool?(row+t*(q>100?4.7:23.3))%512:row;
     tri(c,tex,a,b,d,shift,32,false);tri(c,tex,e,d,b,shift,32,true);
     if(spray>.02){
       // The walking path is wet beneath the waterfall, but still distinct
       // from a swim lane. Leave the dark, irregular stone grain visible.
       c.globalAlpha=spray;
       ink(c,[[a.x,a.y],[b.x,b.y],[e.x,e.y],[d.x,d.y]],'#287078ba');
       waterBand(c,a,b,d,e,q,t,false,compact);
       c.globalAlpha=1
     }
     if(pool){
       const edge=q<100?min(q-14,34-q):min(q-107,120-q);
       if(edge<.92){
         const soil=material('trail',img,spr);
         c.globalAlpha=.91*(1-smooth(edge/.92));
         tri(c,soil,a,b,d,row,32,false);tri(c,soil,e,d,b,row,32,true);
         c.globalAlpha=1
       }
     }
     if(pool||by(z,102,124)){
       if(pool)waterBand(c,a,b,d,e,q,t,q>100,compact);
       else ink(c,[[a.x,a.y],[b.x,b.y],[e.x,e.y],[d.x,d.y]],'#0a1c366d');
       if(pool&&q>100)for(const side of [-1,1]){
         const v=.5+side*(.34+.076*sin(q*9.15+.77*t));
         const x=a.x+(b.x-a.x)*v,y=a.y+(b.y-a.y)*v;
         const span=.43+.19*cos(q*5.56+t);
         oval(c,x,y,max(.52,span*a.u),max(.55,.056*a.u),side>0?'#ab85ff6e':'#55eedb65')
       }
       if(pool)for(let k=0;k<(compact?2:4);k++){
         const v=.48+.43*cos(q*19+5.6*k+t*.64);
         const x=a.x+(b.x-a.x)*v,y=a.y+(b.y-a.y)*v;
         const r=max(.31,.139*a.u*sin(4*t+z+k)**2),ry=max(.66,.006*a.u);
         if(x+r>=-1&&x-r<=w+1&&y+ry>=-1&&y-ry<=h+1)oval(c,x,y,r,ry,'#d0fff76e')
       }
     }
     if(deck||log){line(c,a,d,.072*a.u,'#402916');line(c,b,e,.066*b.u,'#734021')}
   },.34);
   if(deck)for(let j=0;j<2;j++){
     const [here,there]=face.rails[j];
     const top=pos(here),post=j?e:d;
     add(top,()=>{
       if(z%1===0)line(c,top,post,.092*top.u,'#633511');
       const next=pos(there);
       line(c,top,next,.058*top.u,'#582616');line(c,top,next,.027*top.u,'#fdb44e')
     })
   }
 };
 const verge=(z,secret)=>{
   const grotto=by(z,101,124)||secret,open=by(z,...V.bridge)||by(z,...V.ravine)||by(z,...V.log);
   if(open)return;
   for(const side of [-1,1]){
     if(!secret&&side<0&&by(z,120,138)&&opened)continue;
     const k=sin(z*8.224+side)**2,x=(V.width(z,secret)+.35*k)*side;
     add(at(z,x,-.057,secret),p=>{
       if(p.depth<1.6)return;
       const u=(1+.91*k)*p.u;
       const pic=grotto?spr.rock:k<.28?spr.fern:k>.76?spr.rock:spr.moss;
       if(V.swimWater(z)&&p.x+u>0&&p.x-u<w){
         shadow(p.x-side*.13*u,p.y+.038*u,u*1.72,u*.39,.89);
         if(u>33)waterMirror(c,pic,p.x,p.y,u,.61*u,p.y,t,.38)
       }
       if(grotto){
         stamp(spr.rock,p.x,p.y,u,.617*u);
         const light=.76+.12*sin(z*1.41-.78*t);
         stamp(spr.blue,p.x,p.y+.21*u,1.48*u,1.47*u,light);
         const r=(.58+.18*sin(z*1.71+side))*u;
         if(p.x+.65*r>=-1&&p.x-.65*r<=w+1&&p.y-.15*u-1.1*r<=h+1&&p.y>=-1)
           crystal(c,p.x,p.y-.15*u,r,side>0,t,z+side)
       }else stamp(pic,p.x,p.y,u,.599*u)
     });
     if(z%3===0&&!grotto&&(!cave||abs(s.z-z)<9))add(at(z,x*1.83,-.2,secret),p=>{
       if(p.depth>3.1)stamp(spr['oak'+(z/3)%3],p.x,p.y,p.u*4.56,p.u*8)
     })
   }
 };
 const {secret:opened,built}=V.status(s);
 for(let z=max(0,floor(s.z)-20);z<=min(V.length,s.z+24);z+=.25){
   if(z)bed(z,false);
   if(z%1===0)verge(z,false);
   if(opened&&z>121&&z<=137){
     bed(z,true);
     if(z%1===0&&by(z,123,135))verge(z,true)
   }
 }
 if(!s.secret)for(const o of brookFlowers){
   if(abs(s.z-o.z)>5.35)continue;
   add(at(o.z,o.x,.02),p=>{
     if(p.depth>1.26)flowers2D(c,o,p.x,p.y,p.u,t,abs(s.z-o.z)<2.65)
   },-.29)
 }
 for(const p of V.stones)add(at(p.z,p.x,p.h),q=>{
   const r=q.u*p.r;
   waterMirror(c,spr.rock,q.x,q.y+.29*r,2.2*r,.94*r,q.y+.31*r,t,.47,.54);
   if(r>12)oval(c,q.x+.086*r,q.y+.33*r,1.04*r,.19*r,'#0e333669');
   shadow(q.x,q.y+.12*r,2.7*r,.87*r,.74);stamp(spr.rock,q.x,q.y+.29*r,2.2*r,.94*r);
   oval(c,q.x,q.y-.088*r,r*.88,.17*r,'#6d973768');
   if(r>12){
     c.beginPath();c.ellipse(q.x,q.y+.197*r,1.01*r,.11*r+.025*r*sin(p.z+t*2.7),0,.24,2.93);
     c.strokeStyle='#cffff0a3';c.lineWidth=max(.79,.023*r);c.stroke()
   }
 });
 if(by(s.z,95,132))for(const tip of caveTips){
   if(abs(tip.z-s.z)>12)continue;
   const {x,z,y}=tip,base=at(z,x,4.64),end=at(z,x,y);
   if(!base||!end||end.depth<1.6)continue;
   add(end,p=>{
     // Use the stone grain of the actual cave for the ridges above each drop.
     const r=p.u*(.31+.054*cos(z*7.7)),h=p.y-base.y;
     if(h<1)return;
     const a=base.x-p.x;
     c.save();c.translate(p.x,p.y);
     c.beginPath();c.moveTo(a-1.91*r,-h);c.lineTo(a+1.64*r,-h);
     c.lineTo(a*.66+.82*r,-h*.61);c.lineTo(.64*r,-.32*h);
     c.lineTo(.11*r,-.071*h);c.lineTo(0,0);c.lineTo(-.32*r,-.18*h);
     c.lineTo(a*.41-.5*r,-.44*h);c.lineTo(a*.43-.86*r,-.55*h);c.closePath();c.clip();
     const k=img.dens.width;
     c.drawImage(img.dens,k*.58,k*.013,.233*k,.275*k,a-3*r,-h,5.51*r,h);
     wash(c,a-3*r,-h,6.1*r,h,['#0d192164','#0c1a3080','#77dbe2ca']);
     ink(c,[[a*.52-.55*r,-.86*h],[.09*r,-.34*h],[0,0]],'#abdded4d');
     for(let j=1;j<6;j++){
       const f=j*.146;
       ink(c,[[a*f-r*f,-h*f],[a*f,-h*f+.09*r],[a*f+r*f,-h*f-.2*r]],'#9cc9d32f',.04*r)
     }
     c.restore();
     oval(c,p.x,p.y,.026*p.u,.038*p.u,'#c0faff')
   });
   if(quiet)continue;
   const {height,radius,fade}=drip(tip,t);
   add(at(z,x,height),p=>{
     if(radius===0)oval(c,p.x,p.y,.021*p.u,.048*p.u,'#e9ffff');
     else if(fade>0){
       c.beginPath();c.ellipse(p.x,p.y,radius*p.u,radius*.38*p.u,0,0,TAU);
       c.strokeStyle='rgba(185,249,255,'+.89*fade+')';c.lineWidth=max(.74,.018*p.u);c.stroke()
     }
   },-.16)
 }
 if(!v.raft&&built)for(const z of V.docks){
   if(abs(z-s.z)<8)add(at(z,-1.62,.097+.026*sin(t*1.7)),p=>raft(c,p,.018*sin(t*2.08),oval,spr.trunk,t),-.29)
 }
 const rope=V.vine(s),a=pos(rope.end),b=pos(rope.top);
 if(a&&b&&a.depth>1.1)add(a,()=>{
   line(c,b,a,.064*a.u,'#1c2a0a');line(c,b,a,.036*a.u,'#9baf3b');
   for(let j=1;j<11;j++)oval(c,a.x+(b.x-a.x)*j/11,a.y+(b.y-a.y)*j/11,.067*a.u,.033*a.u,'#789721')
 });
 // The upper terraces sit behind the central sheet. The sheet recedes
 // to either side as the lens passes inside the falls.
 const mist=smooth((s.z-81)/10)*smooth((103-s.z)/2);
 for(const [z,x,breadth,drop] of [[28,3.91,2.51,2.3],[86,-3,2,3],[95,3.2,2.1,4],[100,0,5.51,7.23]]){
   const p=at(z,x),main=z===100;
   if(p&&p.depth>2)add(p,()=>{
     const weight=main?.86*(1-smooth((s.z-97)/3.45)):.78;
     shadow(p.x,p.y+.041*p.u,breadth*p.u*1.63,.69*p.u,.62*weight);
     curtain(c,p,breadth,drop,t,weight,oval,stamp,spr,img.reviere,compact);
     if(main&&weight>.12){
       for(const [j,color] of ['#ff674d61','#ffbf345b','#bcfa544f','#13c1db47','#705fd94f'].entries()){
         c.beginPath();c.arc(p.x,p.y+.29*p.u,p.u*(2.5-j*.051),PI,TAU);
         c.lineWidth=.066*p.u;c.strokeStyle=color;c.stroke()
       }
     }
   },main?-.94:0);
 }
 if(by(s.z,65,112))add(at(103,0,-.7),p=>{const a=clamp((p.depth-(hero?.depth||0)-1.4)/2.3);if(a)stamp(spr.grotto,p.x,p.y,8.7*p.u,7.7*p.u,a)});
 // Wildlife is anchored in the same pools as in the 3D scene.
 const life=(z,x,h,id,clock=t)=>add(at(z,x,h),p=>{
   if(V.swimWater(z)&&p.u>13){
     const q=at(z,x,V.waterLevel(z));
     if(q){
       const size=id==='otter'?.91:id==='fly'?.25:.63;
       shadow(q.x+.08*q.u,q.y+.04*q.u,q.u*size*1.35,q.u*size*.48,.48/(1+abs(h)));
       if(id==='frog'||id==='otter'){
         oval(c,q.x,q.y+.066*q.u,.53*size*q.u,.067*q.u,'#16443d7d');
         oval(c,q.x,q.y+.082*q.u,.37*size*q.u,.012*q.u,'#e1f3c4ad')
       }
     }
   }
   animal(c,id,p,clock,oval)
 });
 if(s.z<49){
   for(const [z,x] of [[17,-1.34],[22.7,1.46],[29.4,-1.29]]){
     const u=t+.46*z,k=u%3.74,air=clamp(k/.84);
     life(z+1.52*(air-max(k-.84,0)/2.9),x,3.46*air*(1-air)-.114,'fish',u)
   }
   for(const [z,x] of [[16.9,1.94],[25.4,-1.88],[31,1.83]]){
     life(z,x,-.037,'frog',t+z);life(z+.88*cos(.75*t),x+.72*sin(t+z),.46+.184*sin(4*t),'fly')
   }
   life(20+1.05*cos(t*.95),1.32*sin(t*.95),.71+.9*cos(t*.95)**2,'bird');
   life(32+.86*cos(t*.8),1.25+.78*sin(t*.8),0,'otter');
   for(let j=0;j<20;j++)add(at(34-(.95*t+12.714*j)%20,1.92*sin(j*32.52)+.155*cos(t*1.4+j)),p=>
     oval(c,p.x,p.y,.09*p.u,.038*p.u,j%3?'#dda74f':'#9dbe3e'))
 }
 for(const z of [8.6,64.7,88,102.2,148])add(at(z,1.24,.04),p=>{
   stamp(spr.rock,p.x,p.y,1.1*p.u,.39*p.u);
   animal(c,'newt',{...p,y:p.y-.29*p.u},t,oval)
 });
 for(const o of landmarks){
   if(!V.visible(s,o))continue;
   const goal=o.h>.8;
   if(goal&&!V.framed(s,o))continue;
   const bob=o.id==='vine'||o.id==='wood2'?.034*sin(3*t+o.z):0;
   const p=at(o.z,o.x,o.h+.016+bob);
   if(p&&p.depth>1.34)add(p,()=>{
     if(goal)line(c,p,at(o.z,o.x,o.h+1.6),.02*p.u,'#956242');
     else shadow(p.x,p.y,1.21*p.u,.32*p.u,.84);
     prop(c,p,o,t,oval);
     if(goal?V.available(s).includes(o):abs(o.z-s.z)<5)
       art.offer({kind:goal?'valleyShot':'valleyProp',id:o.id},p.x,p.y-(goal?0:.32*p.u),31,31,.94);
     twinkle(p.x,p.y-p.u*(goal?.33:.63),.347*p.u,.9)
   },-.21)
 }
 for(const o of s.region.finds)if(V.visible(s,o))add(at(o.z,o.x,.42+.045*sin(3*t),o.hidden),p=>{
   stamp(spr.blue,p.x,p.y+.46*p.u,1.29*p.u,1.28*p.u,.88);
   stamp(spr.pebbles,p.x,p.y,.58*p.u,.46*p.u);twinkle(p.x,p.y-.27*p.u,.44*p.u,.9)
 },-.29);
 for(const obj of list.sort((a,b)=>b.d-a.d))obj.draw(obj.p);
 if(!hero)return;
 if(s.charging&&!s.photo){
   const b=plan(s);
   for(let j=1;j<=15;j++){
     const v=j/15,p=at(s.z+(b.toZ-s.z)*v,s.x+(b.toX-s.x)*v,4*b.lift*v*(1-v)+.04+(b.startHeight||0)*(1-v)+(b.endHeight||0)*v,s.secret);
     if(p)oval(c,p.x,p.y,j===15?14:3,3,'#ffec77')
   }
 }
 const {x,y,u}=hero,angle=Math.atan2(f.body.z[0],-f.body.z[2])-yaw;
 const feet=!v.raft&&!v.swim&&v.swing==null?at(s.z,s.x,V.bodyOffset(view),s.secret):null;
 const water=v.swim||feet&&V.swimWater(s.z)?at(s.z,s.x,V.waterLevel(s.z)):null;
 if(v.raft){
   const motion=quiet?{roll:0,dir:1,speed:0,phase:0}:raftMotion(s);
   wake(c,at,s,motion);
   waterTrail(c,x,y+.46*u,u*1.37,t,motion.speed*.56,cave);
   art.mirror?.(hero,y+.46*u,angle,t,.22);
   raft(c,hero,motion.roll*cos(yaw),oval,spr.trunk,t)
 }
 else if(feet){
   if(water)art.mirror?.(hero,water.y,angle,t,.3);
   shadow(feet.x,feet.y,1.52*feet.u,.36*feet.u,.83/(1+abs(s.h)*2))
 }
 if(v.swim&&water){
   shadow(x+.067*u,water.y+.06*u,1.39*u,.54*u,.72);
   waterTrail(c,x,water.y,u,t,quiet?0:abs(s.speed)*.5,cave,false)
 }
 art.offer({kind:'sammy'},x,y-u*.41,u*.61,u*.48,.86);
 c.save();
 if(cave){
   const side=s.x+.54*sin(1.41*s.z-.78*t)>0?1:-1;
   c.shadowColor=side>0?'#b098ff88':'#6cfcee82';
   c.shadowBlur=min(compact?5:9,.043*u);
   c.shadowOffsetX=side*cos(yaw)*min(4,.021*u);
   c.shadowOffsetY=-.012*u
 }
 if(v.wet>.038)c.filter='brightness('+(1-.328*v.wet)+') saturate('+(1-.18*v.wet)+')';
 if(v.shake&&!quiet){
   const a=1-v.shake;
   c.translate(x,y);c.rotate(.124*sin(a*29)*sin(a*PI));c.translate(-x,-y)
 }
 const facing=(Math.round(angle*4/PI)+8)%8;
 const index=v.swim?8*facing+floor(t*8.6*8/TAU)%8:v.swing!=null?64+Math.round(v.swing*15):
    v.shake>0&&!quiet?80+min(11,floor(12*(1-v.shake)))+(cos(angle)<0?12:0):-1;
 if(v.climbing)art.cling(s,x,y,u,1,1,0);
 else if(index<0||!riverPose(c,img,index,hero,art.sheet))
   art.animal(x,y,u,s.dx,s.dz,s.speed>.02,!!s.bound,'walk',s.gait,1,angle);
 c.restore();
 if(v.swim&&water){
   const tint=c.createRadialGradient(x,water.y,.12*u,x,water.y,1.04*u);
   tint.addColorStop(0,cave?'#143359d6':'#1a7375cf');tint.addColorStop(1,'#196c7100');
   c.fillStyle=tint;c.fillRect(x-1.11*u,water.y,2.22*u,1.38*u);
   if(v.dive<.13)riverPose(c,img,index,hero,art.sheet,water,t);
   waterTrail(c,water.x,water.y,u,t,quiet?0:abs(s.speed)*.5,cave)
 }
 if(mist>.02){
   stamp(spr.blue,x+.53*w,y+.28*h,w*1.57,h*1.27,.23*mist);
   if(!quiet&&by(s.z,98,102))for(let j=0;j<22;j++){
     const x=w*.5*(1+sin(7*j)),y=h*((t*1.69+.618*j)%1);
     line(c,{x,y},{x:x+2,y:y+.19*h},.012*w,'#deffff5e')
   }
 }
 if(v.dive>0){
   c.fillStyle='rgba(4,82,106,'+.52*v.dive+')';c.fillRect(0,0,w,h);
   for(let j=0;j<12;j++)oval(c,x+u*.36*sin(7*j+t),y-u*(.49+(t*1.51+j*.618)%1),.012*u,.021*u,'#cdffffd6')
 }
}
