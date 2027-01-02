import {cluster} from './verge.js';
import {meadows} from './glade.js';
import * as T from './trail.js';
import {droplet,floatingLeaves,lilyPads,frogPad,padPose,muzzleDrop} from './water.js';
import {MAT as M,U,add,sub,unit,times,cross,distance,TAU,random,mix} from './mesh.js';
import {track,along,across,limb,homeTrack,arch,trunkAt,trunkWidth} from './forest.js';
import {miniature} from './cabinet.js';
import {kingfisher} from './kingfisher.js';
import {outside} from './follow.js';

const {sin,cos,abs}=Math;
export function discoveries(m,s,frame,pick){
 for(const o of T.curios){
   if(T.owns(s,o)||Math.abs(o.z-s.z)>12||T.high(s))continue;
   const q=track(o.z,o.x,o.side,.028),f=along(o.z),x=across(o.z);
   if(distance(q,frame.eye)>13)continue;
   const wobble=s.time*2.7+o.id;
   m.ell(q,[.186,.018,.129],0x3e2914,M.stone,8,x,U,f);
   miniature(m,o,q,1.12,x,f);
   for(let j=0;j<4;j++){
     const a=j*TAU/4+wobble*.46;
     const glint=add(q,[.163*cos(a),.28+.122*sin(2.4*a+s.time),.163*sin(a)]);
     m.ell(glint,[.012,.025,.013],0xb8fffb,M.light,5)
   }
   pick.push([add(q,U,.172),o])
 }
}
// A small group of pale guide lights moves along the path itself. It
// never travels through a fork, the middle of the pond or a hollow wall.
function guideLights(m,s,frame){
 T.trailLights(s,(z,x,h,r)=>{
   const p=track(z,x,s.side,h);
   if(distance(p,frame.hero)<.44||distance(p,frame.eye)<1.17)return;
   m.ell(p,[r,r*1.25,r],0x8fffe9,M.light,6);
   m.ell(add(p,U,.046),[.007,.011,.007],0xffffda,M.light,4)
 })
}
export function pawprints(m,s){
 for(const {at,x,z,side,paw,yaw,ring,log,bank,deck,sand,wet} of s.traces){
   const fade=1-T.smooth((s.time-at-4.2)/2.8);
   const arc=ring&&T.homePoint(z);
   const fwd=ring?[arc.tx,0,arc.ty]:along(z),acrossPath=cross(fwd,U);
   const sideway=add(times(acrossPath,cos(yaw)),fwd,-sin(yaw));
   const slope=ring?0:log?(T.bridgeY(z-T.WATER+.11)-T.bridgeY(z-T.WATER-.11))/.22:
     (T.elevation(z+.17)-T.elevation(z-.17))/.34;
   const f=unit(add(add(times(fwd,cos(yaw)),acrossPath,sin(yaw)),U,slope*cos(yaw)));
   const up=unit(cross(sideway,f));
   const lift=log?T.bridgeY(z-T.WATER)+.004:deck?.023:bank?.001:.017;
   const atFoot=ring?homeTrack(z,x,.024):track(z,x+(bank?T.spanX(z):0),side,lift-slope*sin(yaw)*paw*.119);
   const q=add(atFoot,sideway,paw*(log?.083:.119));
   // The pushed-up sand rim catches light. A damp earth print has a dark glossy centre.
   const ink=sand?0x946035:wet>.18?0x412b20:0x674832;
   if(sand)m.ell(add(q,f,-.012),[.081*fade,.006,.064*fade],0xecd397,M.stone,6,sideway,up,f);
   const dot=(p,w,d)=>m.ell(sand?add(p,U,.005):p,[w*fade*(sand?1.19:1),.008,d*fade],
     ink,!sand&&wet>.18?M.gloss:M.stone,6,sideway,up,f);
   dot(q,.049,.043);
   for(let i=0;i<4;i++){
     const v=i-1.5;dot(add(add(q,sideway,v*.027),f,.072-.007*v*v),.012,.021)
   }
 }
}
function ripples(m,q,t,scale){
 const last=m.n;
 for(let j=0;j<=22;j++){
   const a=j*TAU/22,dir=[cos(a),0,sin(a)];
   const r=(.09+.59*t)*scale;
   const i=m.vertex(add(q,dir,r),U,0x93d3cf,0,0,M.wing);
   m.vertex(add(q,dir,r+.02*(1-t)*scale),U,0xbde2da,0,0,M.wing);
   if(i!==last)m.quad(i-2,i-1,i+1,i)
 }
}
const leafShape=[.016,.26,.18,.46,.31,.43,.24,0];
function drift(m,s,frame){
 const creek=s.z>T.SOURCE-12&&s.z<T.SINK+12;
 if(!creek&&(s.z<T.WATER-12||s.z>T.BANK+12))return;
 floatingLeaves(s,creek,({x,y,z,normal:n,size,angle,colour})=>{
   const p=track(z,x,0,0);p[1]=y;
   if(outside(frame.vp,p,[size*1.25,size*1.25,size*1.25]))return;
   const a=across(z),f=unit(cross(n,a));
   const dir=add(times(a,cos(angle)),f,sin(angle)),edge=cross(dir,n);
   // A narrow golden midrib and three pairs of folded lobes.
   m.grid(3,7,(u,v,i,j)=>{
     const rib=i===1||i===2,sign=i<2?-1:1;
     const q=add(add(p,dir,(v*2-1)*size),edge,sign*size*(rib?.032:leafShape[j]));
     const h=size*(rib?.087:.021+.068*cos(7*v+angle));
     m.vertex(add(q,n,h),n,rib?0xeabc65:colour,u,v,M.wing)
   })
 })
}
function spray(m,s,frame){
 if(s.gentle)return;
 if(s.drink&&s.drink.time>2.93&&frame.wetHead){
   const {x,z}=frame.body,muzzle=frame.wetHead.subarray(3);
   for(let j=0;j<12;j++){
     const bead=muzzleDrop(s,j);
     if(!bead)continue;
     const p=add(add(add(muzzle,x,bead.x),U,bead.y),z,bead.z);
     const r=bead.size;
     m.ell(p,[1.34*r,r,r],j%2?0x9cdde9:0xe9ffff,M.gloss,5,x,U,z);
     m.ell(add(p,U,.64*r),[.77*r,.52*r,.61*r],0xf3ffff,M.light,4,x,U,z)
   }
 }
 // Strike on the damp log, wet soil or after a landing. The four
 // contact joints are also used by the shadow and reflection passes.
 const last=s.splashes.at(-1),arrival=last?s.time-last.at:1;
 const age=arrival<.21?arrival:s.time-(s.strike?.at??-1);
 if(frame.joints&&s.wetPaws>.14&&age>=0&&age<.21&&!s.flight&&!s.bound&&!s.drink){
   const front=arrival<.21||s.strike.front;
   for(const side of [-1,1]){
     const i=(side<0?15:21)+(front?3:0),q=frame.joints.subarray(i,i+3);
     for(let j=0;j<4;j++){
       const t=age-j*.012;
       if(t<0)continue;
       const y=t*(.72+.29*sin(j*2.7+side)-4.905*t);
       if(y<=0)continue;
       const r=(.007+.006*s.wetPaws)*Math.min(1,36*y);
       const p=add(add(add(q,frame.body.x,side*(.04+.57*t)),U,y),frame.body.z,t*(.23*j-.71));
       m.ell(p,[r,1.34*r,r],0xd4f8ff,M.gloss,4)
     }
   }
 }
 for(const e of s.splashes){
   const age=s.time-e.at;
   if(age>.71||e.bank)continue;
   const q=track(e.z,e.x,0,-.17);
   for(let j=0;j<Math.ceil(17*e.strength);j++){
     const b=droplet(e,j,age);
     if(!b)continue;
     m.ell(add(q,[b.x,b.y,b.z]),[b.size,1.79*b.size,b.size],j%2?0xe5fff9:0xa8ddea,M.gloss,5)
   }
 }
}
// Ground animals live at fixed places. A flight or hop starts before
// contact with the player. A nearby tap can also startle them.
const colonies=[
 ['beetle',1.8,.61],['bird',10.34,.33],['frog',17.2,1.08],['frog',frogPad.z,frogPad.x,0,frogPad],
 ['bird',27.8,-1.47],['beetle',36.5,-.57],['bird',42,1,-1],['beetle',55,.76,-1],
 ['bird',61,-.58,1],['frog',66.35,.96,1],['bird',83.7,-.54],['beetle',97.8,.94],
 ['bird',106.2,-1.5],['frog',113.2,1.08],['beetle',122.6,-.64],['bird',139.4,.48],
 ['beetle',153.47,.65],...lilyPads.map(pad=>['dragonfly',pad.z,pad.x,0,pad]),
 T.mouseTrails[0],['hedgehog',28.63,-1.19],['mouse',57.4,-.78,1],
 ['hedgehog',90,1.12],T.mouseTrails[1],['hedgehog',149.5,-1.05]
].map((row,id)=>{
 if(!Array.isArray(row))return {...row,id,kind:'wildlife',species:'mouse',side:0,crossing:true};
 const [species,z,x,side=0,pad]=row;
 return {kind:'wildlife',species,z:pad?z:T.station(z),x,side,id,pad}
});
export {mousePose} from './seasons.js';
const roamingBounds={
 hedgehog:[.83,.64,.83],mouse:[1.65,.5,1.65],bird:[2.41,2.52,2.41],frog:[1.18,.92,1.18],
 dragonfly:[1.19,1.79,1.19],beetle:[.75,.25,.75]
};
function wildlife(m,s,frame,pick){
 for(const o of colonies){
   if(abs(o.z-s.z)>10||o.side&&o.side!==s.side)continue;
   const crossing=o.crossing?T.mousePose(s,o):null;
   const {side,species}=o,{x,z}=crossing||o,t=s.time+o.id;
   const lane=across(z),fwd=along(z);
   const dest=track(z,x,side,crossing?.lift??.034);
   if(outside(frame.vp,dest,roamingBounds[species]))continue;
   const dir=crossing?-Math.sign(o.x):x>0?1:-1;
   const dist=distance(dest,frame.body.origin);
   const disturbed=s.startled?.id===o.id?T.smooth((s.time-s.startled.at)/.36)*T.smooth((2.3-s.time+s.startled.at)/.65):0;
   const flush=(species==='bird'?.73:.45)*T.smooth((s.speed-1.2)/2.8);
   const shy=Math.max(disturbed,T.smooth((2.21+flush-dist)/1.77));
   let pos=dest;
   const f=unit(add(times(lane,dir),fwd,crossing?.turn??.26)),a=cross(f,U);
   const q=(u,v,w)=>add(add(add(pos,a,u),U,v),f,w);
   const dot=(u,v,w,h,l,d,c,k=7,mat=0)=>m.ell(q(u,v,w),[h,l,d],c,mat,k,a,U,f);
   if(species==='hedgehog'){
     // Tuck the snout and feet beneath the mantle of raised spines.
     const curl=T.smooth(shy*1.6),reach=1-curl;
     pos=add(dest,f,.116*sin(t*.89));
     const h=.14+.036*curl,L=.285-.074*curl;
     dot(0,h,0,.187,.158+.029*curl,L,0x71412a,11);
     const nose=.18+reach*.17,y=.103+reach*.014*sin(7*t);
     dot(0,y,nose-.114,.109,.104,.126,0xc58249,9);
     m.tube([q(0,y,nose-.071),q(0,y-.026,nose)],[.072,.022],0x95623c,0,7);
     dot(0,y-.023,nose+.008,.024,.021,.022,0x271710,7,M.gloss);
     for(const side of [-1,1]){
       dot(.069*side,y+.027,nose-.055,.015,.017,.016,0x170e0a,6,M.eye);
       dot(.089*side,y+.076,nose-.113,.022,.035,.038,0x603827);
       for(const leg of [-1,1])dot(.071*side,.018,leg*.141*reach,.034,.028,.051,0x573021)
     }
     for(let i=0;i<66;i++){
       const v=(i+.5)/66,r=Math.sqrt(1-v*v),a=i*2.39996,u=r*cos(a),w=r*sin(a);
       const p=q(u*.173,h+v*(.146+.029*curl),w*L*.95);
       const tip=q(u*.219,h+v*(.204+.038*curl),w*(L+.052)-.065*reach);
       m.tube([p,tip],[.036,.001],i%3===0?0xc19462:i%3===1?0x6f4a32:0x462e23,0,4)
     }
   }else if(species==='mouse'){
     const rush=T.smooth((sin(t*1.54)-.39)*2.1),run=crossing?.run??sin(21*t);
     if(crossing)pos=add(dest,U,s.gentle?0:.036*disturbed);
     else pos=add(add(dest,f,.61*rush+shy*1.13),U,.028*run*run*shy);
     dot(0,.075,0,.084,.085,.149,0x97633e,9);
     dot(0,.103,.119,.067,.071,.089,0xb98555,9);
     dot(0,.078,.199,.025,.02,.023,0xd18c80);
     m.tube([q(0,.068,-.111),q(.02,.019,-.181),q(.087*run,.014,-.285),q(.13*sin(3*t),.013,-.421)],[.014,.011,.008,.003],0xb77a68,0,5);
     for(const j of [-1,1]){
       dot(j*.062,.167,.085,.044,.052,.025,0x794e34);
       dot(j*.062,.167,.102,.033,.039,.013,0xc58673);
       dot(j*.049,.124,.161,.015,.016,.018,0x0d0a09,7,M.eye);
       for(const leg of [-1,1])dot(j*.049,.009,.067*leg+j*leg*.028*run,.018,.015,.037,0xdf9376)
     }
   }else if(species==='dragonfly'){
     const clock=s.gentle?o.id:t,pose=padPose(s,o,o.pad.phase,shy);
     const dart=T.smooth((sin(clock*1.65)+.62)/1.21);
     const wing=.52*sin(clock*39)*(1-pose.rest),lift=.56+sin(2.4*clock)*.107+.71*shy;
     const hover=add(add(add(dest,lane,.49*dart-.19),fwd,.51*sin(clock*1.1)),U,lift);
     pos=mix(hover,[dest[0]+pose.dx,pose.height+.039,dest[2]+pose.dz],pose.rest);
     if(pose.rest>.17)for(const h of [-1,1])for(const w of [-.038,.029]){
       m.tube([q(h*.011,0,w),q(h*.047,-.034,w-.008)],[.0033,.0021],0x243b2b,0,3)
     }
     dot(0,0,0,.026,.026,.087,0x18a5ab,8,M.gloss);
     for(let i=0;i<6;i++)dot(0,.01,-.076-.032*i,.013,.013,.022,i%2?0x085d7f:0x50c4e5);
     for(const side of [-1,1]){
       dot(side*.018,0,.076,.022,.023,.021,0x115e61,7,M.gloss);
       for(const j of [-1,1]){
         const dir=unit(add(add(times(a,side),U,wing*j+.26),f,.21*j)),n=unit(cross(dir,f));
         const center=add(q(0,.013,j*.031),dir,.096);
         m.ell(center,[.099,.003,.025],0x95dce1,M.wing,7,dir,n,unit(cross(n,dir)));
         m.ell(add(center,dir,.081),[.012,.003,.015],0x484639,M.wing,5,dir,n,f)
       }
     }
   }else if(species==='bird'){
     const hop=sin(t*3)**16,flap=sin(t*29);
     pos=add(add(dest,f,1.72*shy+.18*sin(t*2)),U,1.93*shy+.132*hop+.063*shy*flap);
     dot(0,.141,0,.101,.1,.196,0x4f4133,10);
     dot(0,.125,.082,.099,.098,.127,0xea7936,10);
     dot(0,.224,.098,.104,.11,.103,0x65492d,10);
     dot(0,.214,.15,.082,.074,.071,0xf09948);
     m.tube([q(0,.231,.182),q(0,.214,.284)],[.032,.002],0x291e17,0,6);
     m.tube([q(0,.161,-.107),q(0,.195,-.352)],[.066,.021],0x47372c,0,6);
     for(const j of [-1,1]){
       dot(j*.079,.248,.148,.019,.018,.017,0x111016,7,M.eye);
       const line=[q(j*.04,.108,0),q(j*.052,.024,-.014),q(j*.051,.019,.049)];
       m.tube(line,[.01,.007,.003],0x77412c,0,5);
       const w=add(times(a,cos(.92*flap)*j),U,sin(.92*flap)*shy);
       const n=unit(cross(w,f));
       const root=q(j*.088,.16,-.037);
       m.ell(add(root,w,.148*shy),[.036+.174*shy,.055,.155],0x645546,0,8,w,n,f);
       for(let i=0;i<4;i++){
         const pt=add(add(root,f,-.044*i),w,(.16+.013*i)*shy);
         m.ell(pt,[.031+.171*shy,.029,.045],i%2?0x554334:0x886f4a,0,6,w,n,f)
       }
     }
   }else if(species==='frog'){
     const jump=(t*.34)%1,air=sin(Math.PI*T.smooth((jump-.26)*2))**2;
     if(o.pad){
       const pad=padPose(s,o,0);
       pos=[dest[0]+pad.dx,pad.height+.007+(s.gentle?0:.13*air),dest[2]+pad.dz]
     }else pos=add(add(dest,f,.23*sin(t*.71)+shy*.46),U,.009+.23*air+.41*sin(Math.PI*shy));
     dot(0,.066,0,.095,.07,.131,0x739336,9);
     dot(0,.071,.074,.102,.069,.083,0x91ae43,9);
     dot(0,.038,.079,.077,.034,.073,0xe1db8c);
     for(const j of [-1,1]){
       dot(j*.055,.133,.088,.035,.038,.032,0x75943a);
       dot(j*.061,.144,.105,.024,.021,.022,0xdac440);
       dot(j*.063,.145,.116,.017,.007,.016,0x100f09,6,M.eye);
       dot(j*.093,.051,-.06,.051,.041,.09+.041*air,0x536927);
       m.tube([q(j*.069,.053,.041),q(j*.12,.008,.102),q(j*.104,.004,.161)],[.024,.012,.008],0x829c38,0,5)
     }
   }else{
     pos=add(add(dest,f,.33*sin(.88*t)+.18*shy),a,.116*cos(.93*t));
     dot(0,.037,0,.072,.054,.096,0x1b201a);
     dot(0,.045,.089,.056,.046,.048,0x231e14);
     for(const j of [-1,1]){
       dot(j*.036,.058,-.008,.04,.05,.083,0xd43312,8,M.gloss);
       for(let i=0;i<3;i++){
         dot(j*.05,.101-.009*abs(i-1),.029-i*.041,.012,.01,.012,0x131715,5);
         const foot=.058-.048*i+.018*sin(19*t+i*3+j);
         m.tube([q(j*.042,.035,foot),q(j*.09,.03,foot),q(j*.106,.001,foot-.007)],[.007,.006,.003],0x27201c,0,4)
       }
     }
   }
   if(dist<8.18)pick.push([add(pos,U,.083),crossing?{...o,x,z}:o])
 }
}
function woodpeckers(m,s,frame,pick){
 for(const id of [1,4,13]){
   const tree=T.trees[id];
   if(abs(s.z-tree.z)>8.6)continue;
   const height=1.45+.13*(id%3),f=times(across(tree.z),Math.sign(tree.x)),right=cross(f,U);
   const p=add(trunkAt(tree,height),f,-trunkWidth(height)-.22);
   if(outside(frame.vp,p,[.41,.63,.41]))continue;
   const q=(x,y,z)=>add(add(add(p,right,x),U,y),f,z);
   const body=(x,y,z,w,h,d,c)=>m.ell(q(x,y,z),[w,h,d],c,M.solid,8,right,U,f);
   const beat=s.gentle?0:Math.max(0,cos((s.time+id)*1.8))**8;
   const peck=.098*beat*(.5+.5*sin(s.time*46));
   body(0,0,0,.112,.227,.117,0x2a2320);
   body(0,.016,.048,.095,.193,.088,0xf1dfbb);
   body(0,-.151,.062,.057,.085,.046,0xe7411a);
   body(0,.186,.018+peck,.091,.102,.099,0x211d1a);
   body(0,.252,peck,.084,.059,.096,0xc32311);
   m.tube([q(0,.194,.091+peck),q(0,.192,.208+peck)],[.036,.003],0x3c3934,0,6);
   m.tube([q(0,-.139,-.043),q(0,-.368,.116)],[.078,.024],0x282320,0,6);
   for(const j of [-1,1]){
     body(j*.081,.184,.058+peck,.022,.049,.061,0xffedcc);
     body(j*.099,.207,.063+peck,.012,.014,.013,0x0e0a06);
     body(j*.102,-.019,-.04,.039,.164,.083,0x171718);
     for(let k=0;k<4;k++)body(j*.138,.061-.047*k,-.045,.009,.015,.048,0xe2dfd0);
     m.tube([q(j*.053,-.122,.048),q(j*.079,-.083,.16),q(j*.088,-.036,.24)],[.02,.014,.006],0x534231,0,5)
   }
   pick.push([p,{kind:'wildlife',species:'woodpecker',id:80+id,x:tree.x,z:tree.z}])
 }
}
function fallingLeaves(m,s,frame,detail){
 const {wind,rain}=s.sky,t=s.time;
 const c=frame.body.origin;
 const r=random(2237),tile=8;
 const gx=tile*Math.floor(c[0]/tile),gz=tile*Math.floor(c[2]/tile);
 // World-locked tiles keep leaves stationary in space as the camera turns.
 for(let x=-1;x<=1;x++)for(let z=-1;z<=1;z++){
   const rand=random((gx+tile*x)*57+(gz+tile*z)*727+5);
   for(let i=0;i<(detail?8:4);i++){
     const phase=rand()*TAU;
     const wet=s.sky.litterWet||0;
     const fall=(t*(.68+rand()*.83)+22*rand())%22;
     const delay=wet*2.7;
     const caught=Math.min(delay,Math.max(0,fall-22+delay));
     const y=Math.max(.018,22-fall-delay);
     const clock=t-caught,angle=clock*1.35+phase;
     const drift=wind*sin(phase+.84*clock);
     const p=[gx+tile*(x+rand())+sin(angle)*.49+.43*drift,y,gz+tile*(z+rand())+cos(angle)*.34+.23*drift];
     if(distance(p,c)>8||distance(p,frame.eye)<1.17)continue;
     const a=[cos(angle),0,sin(angle)],v=unit([sin(angle),caught?0:.65*sin(t*5+phase),-cos(angle)]);
     const color=phase>4?0xbb7323:phase<2?0xd7b732:0x9ca43e;
     // Roll around the midrib as the leaf settles through the canopy.
     const roll=caught?0:1.27*sin(phase+2.35*t),w=add(times(a,cos(roll)),cross(v,a),sin(roll)),n=cross(v,w);
     const o=m.vertex(add(p,v,-.081),n,color,0,0,M.wing);
     m.vertex(add(p,w,-.035),unit(add(n,w,-.44)),color,0,0,M.wing);
     m.vertex(add(p,n,.014),n,0xecc662,0,0,M.wing);
     m.vertex(add(p,w,.036),unit(add(n,w,.44)),color,0,0,M.wing);
     m.vertex(add(add(p,n,.01),v,.083),n,color,0,0,M.wing);
     m.tri(o,o+1,o+2);m.tri(o,o+2,o+3);m.tri(o+1,o+4,o+2);m.tri(o+2,o+4,o+3)
   }
 }
 if(rain>.01){
   const side=unit(cross(sub(frame.focus,frame.eye),U));
   const wrap=(v,center)=>v-10*Math.floor((v-center+5)/10);
   for(let j=0;j<(detail?358:181)*rain;j++){
     // Wrap a world-space volume around the player. A drop in view
     // keeps falling along its own line when the camera orbits or runs.
     const speed=5.61+1.91*r(),gust=wind*(.62+.49*r());
     const p=[wrap(r()*10-t*gust,c[0]),wrap(r()*10-t*speed,c[1]+1),wrap(r()*10-t*.39,c[2])];
     const depth=distance(frame.eye,p);
     if(depth<1.52||distance(p,c)<.86)continue;
     const half=.0017+.00052*depth;
     const a=m.vertex(add(p,side,half),U,0x8eabb6,0,0,28);
     m.vertex(add(p,side,-half),U,0x819ea9,0,0,28);
     m.vertex(add(p,[gust*.016,speed*.016,.006]),U,0xcce0e7,0,0,28);m.tri(a,a+1,a+2)
   }
   if(s.z>T.WATER-6&&s.z<T.BANK+6)for(let j=0;j<14;j++){
     const z=T.WATER+((j*7.7)%(T.CHANNEL-.3)),d=(.62*t+.242*j)%1;
     ripples(m,track(z,1.8+(j*4.18)%7,0,-.155),d,.64*rain)
   }
 }
}
// A landing dislodges a few dry leaves from the receiving limb. Use
// the fixed branch position so they keep falling as Sammy turns around.
function scatter(m,s,detail){
 for(const e of s.leaves){
   const t=s.time-e.at;
   for(let j=0;j<(detail?5:3);j++){
     const v=t/(.37+.052*j),side=j%2?1:-1;
     if(v>=1)continue;
     const drag=1-.56*(e.wet||0),spin=(s.sky.wind||0)*v*v+.35*e.power*sin(5*v+j);
     const a=e.yaw+side*(.37+.56*cos(e.z)+.37*spin),z=e.z-(.13+v*.39*drag)*cos(a);
     const q=track(z,e.x+side*(.105+v*.37*drag)-sin(a)*.24+.19*spin,e.side,.014+4*v*(1-v)*(.086+.19*e.power)*drag);
     const f=unit([sin(a),sin(v*9+j)*.76,cos(a)]),x=unit(cross(f,U));
     const n=cross(x,f),r=(.061+.021*sin(j+e.z))*(1-T.smooth((v-.82)/.18));
     const c=[0xc58930,0x96602b,0xcb5831,0xd3a443,0x939f34][j];
     const k=m.vertex(add(q,f,-r),n,c,0,0,M.wing);
     m.vertex(add(q,x,-.58*r),n,c,0,0,M.wing);
     m.vertex(add(q,f,r),n,c,0,0,M.wing);
     m.vertex(add(q,x,.53*r),n,c,0,0,M.wing);
     m.vertex(add(q,n,r*.31),n,0xf6bd60,0,0,M.wing);
     for(let l=0;l<4;l++)m.tri(k+l,k+((l+1)%4),k+4)
   }
 }
}
function passageLife(m,s,detail){
 const {z,end,id}=s.den,time=s.gentle?0:s.time;
 const length=end-z;
 for(let j=0;j<4;j++){
   const h=z+length*(.148+j*.237)+.097*sin(time*.8+j),sign=j%2?1:-1;
   if(abs(s.z-h)>3.8)continue;
   const a=sign*(1.17+.16*sin(.77*time+j*4));
   const b=arch(s.den,h,a,-.212),normal=unit(sub(b,arch(s.den,h,a,0)));
   const f=unit(sub(arch(s.den,h,a+.021,-.212),b)),side=unit(cross(normal,f));
   const shell=(p,r,c)=>m.ell(p,r,c,M.gloss,7,side,normal,f);
   shell(b,[.039,.028,.062],0x28463b);
   shell(add(b,f,.056),[.023,.019,.021],0x121f22);
   for(const k of [-1,1]){
     shell(add(add(b,side,k*.014),normal,.016),[.017,.015,.049],id?0x0f8390:0xb94618);
     for(let i=0;i<3;i++){
       const pos=add(b,f,.026*i-.026+.008*sin(time*15+i*3+k));
       m.tube([pos,add(pos,side,k*.051),add(add(pos,side,k*.066),normal,-.044)],[.006,.004,.002],0x271c12,0,4)
     }
   }
 }
 {
   for(let i=0;i<(detail?6:3);i++){
     const d=(i+.54)/6;
     const p=track(z+d*length,s.den.x+(i%2?1:-1)*(.83+.17*sin(d*16)),0,.028);
     if(abs(s.z-z-d*length)>7.8)continue;
     const radius=(id?.21:.12)*(.86+.35*s.sky.rain);
     m.grid(16,2,(a,b)=>{
       const r=radius*b*(1+.14*sin(a*TAU*3+i)+.09*cos(a*TAU*5));
       m.vertex(add(p,[r*cos(a*TAU),-.012,1.41*r*sin(a*TAU)]),U,0x598489,a,b,M.water)
     });
     const t=(time*(.54+.074*sin(i*8))+i*.381)%1;
     const h=1.09*(1-(t/.43)**2);
     if(t<.43)m.ell(add(p,U,h),[.014,.029+t*.019,.014],0xb0f3ff,M.gloss,6);
     else ripples(m,p,(t-.43)/.57,.29)
   }
 }
 const r=random(335);
 for(let j=0;j<(detail?38:14);j++){
   const lane=(r()-.5)*2.12+.071*sin(time*1.25+j);
   const a=z+length*r(),h=.18+(r()*1.28+.063*time)%1.28;
   if(abs(a-s.z)>5.1)continue;
   const p=track(a,lane,0,h),w=(.002+.005*r())*(.66+.33*sin(time*1.66+j));
   m.ell(p,[w,w,w],id?0x9fe0dd:0xffe6a3,M.light,4)
 }
}
function shakenLeaves(m,s,detail){
 if(s.gentle||!s.impact||s.transit)return;
 const p=limb(s.tree,s.band),age=T.SETTLE-s.impact;
 for(let i=0;i<(detail?9:5);i++){
   const t=age-i*.015;
   if(t<=0||t>=.91)continue;
   const a=i*2.4+s.tree.id,side=[cos(a),0,sin(a)];
   const spread=.144+t*(.44+.31*sin(i*7)+.26*s.catchForce);
   const q=add(add(p,side,spread),U,.041+t*(.61+.4*s.catchForce+.41*cos(a*3)-2.17*t));
   const flip=a+9*t;
   const u=add(times(side,cos(flip)),U,sin(flip)),v=cross(side,U);
   const r=.061*T.smooth((.91-t)/.29)*T.smooth(t/.047);
   const n=cross(u,v),hue=i%3?0xdd9426:0x9aab42;
   const j=m.vertex(add(q,u,-r),n,hue,0,0,M.wing);
   m.vertex(add(q,v,-r*.52),n,hue,0,0,M.wing);
   m.vertex(add(q,n,r*.23),n,0xf5c858,0,0,M.wing);
   m.vertex(add(q,v,r*.52),n,hue,0,0,M.wing);
   m.vertex(add(q,u,r),n,hue,0,0,M.wing);
   m.tri(j,j+1,j+2);m.tri(j,j+2,j+3);m.tri(j+1,j+4,j+2);m.tri(j+2,j+4,j+3)
 }
}
export function outdoors(m,s,frame,detail,pick){
 if(T.mapTarget(s))guideLights(m,s,frame);
 if(T.inDen(s)){passageLife(m,s,detail);return}
 if(!T.high(s)){
   if(!s.bridge)for(const o of meadows){
     if(Math.abs(o.z-s.z)>5.6||o.side&&o.side!==s.side)continue;
     const p=track(o.z,o.x*.89,o.side,.024);
     if(!outside(frame.vp,p,[.44,.45,.44]))cluster(m,p,o,s.gentle?0:s.time,detail)
   }
   fernHunt(m,s);pawprints(m,s);drift(m,s,frame);spray(m,s,frame);scatter(m,s,detail);wildlife(m,s,frame,pick);woodpeckers(m,s,frame,pick);
   const age=s.time-s.shakeAt;
   if(age>=0&&age<.83&&!s.gentle)for(let k=0;k<(detail?36:14);k++){
     const t=age-k*.011;
     if(t<=0||t>.46)continue;
     const a=2.4*k,r=.19+t*(1.4+.68*sin(k)),y=.33+t*(1.44+.78*cos(k)-5.9*t);
     if(y<.016)continue;
     const size=.013*(1-t/.46);
     m.ell(add(frame.body.origin,[r*cos(a),y,r*sin(a)]),[size,size*1.47,size],0xc6f1f8,M.gloss,4)
   }
   kingfisher(m,s,frame,detail,pick,ripples)
 }
 shakenLeaves(m,s,detail);
 fallingLeaves(m,s,frame,detail)
}

// A faint warm trail leads out of the first hollow to a curled fern.
function fernHunt(m,s){
 if(s.album.fernStar||s.homeRun||s.region||s.z<9||s.z>24)return;
 const time=s.gentle?0:s.time;
 for(const {z,x} of T.goldenPaws){
   if(abs(z-s.z)>5.5)continue;
   const q=track(z,x,0,.032),f=along(z),a=across(z);
   const radius=.065+.009*sin(3.1*time-z*3.4);
   m.ell(q,[radius,.013,radius*.92],0xffb335,M.light,6,a,U,f);
   for(let j=-1;j<=1;j++){
     const tip=add(add(q,a,j*.051),f,.095-j*j*.012);
     m.ell(tip,[.021,.013,.028],0xffdf7c,M.light,5,a,U,f)
   }
 }
 const {x,z}=T.fernCache,base=track(z,x,0,.012),a=across(z),f=along(z);
 m.ell(base,[.33,.115,.26],0x68411d,M.stone,9);
 for(let j=0;j<6;j++){
   const k=j*1.047,dir=add(times(a,cos(k)),f,sin(k)),u=cross(dir,U);
   const bow=.29+.04*sin(k+time*1.8);
   const q=t=>add(add(base,dir,.38*t),U,.078+bow*sin(2.84*t));
   m.tube([q(0),q(.35),q(.7),q(1)],[.016,.013,.01,.004],0xadbd49,0,4);
   for(let i=1;i<5;i++)for(const sign of [-1,1]){
     const p=add(q(i/5),u,sign*.044);
     m.ell(p,[.072,.013,.036],i%2?0x86b436:0x528934,M.fern,5,u,U,dir)
   }
 }
 for(let i=0;i<5;i++){
   const k=TAU*i/5+time;
   m.ell(add(base,[.13*cos(k),.47+.053*sin(3*k),.13*sin(k)]),[.018,.034,.018],0xffed96,M.light,4)
 }
}
