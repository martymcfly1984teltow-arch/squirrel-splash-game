import {Mesh,MAT as M,U,X,Z,add,sub,cross,unit,mix,random,TAU} from './mesh.js';
import {ridge,centre,width,stones,swimWater,waterLevel,vine} from './valley.js';
import {caveTips,drip} from './valley-wildlife.js';
import {bank,cascades,tiers,tierX,fallX} from './valley-flow.js';

// Geometry and movement both use longitudinal metres. Side falls carry
// [station,bank,width,height]. Their landing sites seed the foam field.
const {sin,cos,min,max,abs,PI,hypot}=Math;
const SHEET=41,POOL=59,BASALT=60,PRISM=61,DROP=62,DECK=63;
const sides=[-1,1],fern=[8,867,395,362],foliage=[626,685,625,454];
const clamp=x=>max(0,min(1,x));
const smooth=x=>(x=clamp(x),x*x*(3-2*x));
const arc=(z,a,b,w=1)=>smooth((z-a+w)/w)*smooth((b+w-z)/w);
const at=(z,x=0,y=0,secret=false)=>[centre(z,secret)+x,ridge(z,secret)+y,-z];
function water(z){
 const plunge=arc(z,99,101,2);
 return min(waterLevel(z),ridge(z)-.067)*(1-plunge)+(ridge(z)+.069)*plunge
    -1.77*arc(z,38,52,2)-1.22*arc(z,54,63,1.8)-3.37*arc(z,67,75,1.7)
}
const slab=[0x545047,0x645f52,0x545952,0x514f46,0x716751];
function rock(m,p,r,tint=0x5d5e51,k=8,flat=0){
 // Broad basalt columns break along flat faces. The distortion is shared
 // by neighbouring columns instead of stretching a spherical boulder.
 const [w,h,d]=r,seed=1.34*p[0]+3*p[2];
 m.grid(k,5,(u,v)=>{
   const a=u*TAU,c=cos(a),s=sin(a);
   const base=1+.088*sin(a*3+seed)+.061*sin(a*5+seed+v);
   const b=v>.9||v<.1?0:min(1,1.43*sin(PI*v))*base;
   const x=c*b,z=s*b;
   const y=v>.94?1:2*v-1+(1-flat)*.19*(x*sin(seed)+z*cos(seed));
   const n=unit([x/hypot(w,.17),(v-.5)*2/hypot(h,.17),z/hypot(d,.17)]);
   m.vertex([p[0]+x*w,p[1]+y*h,p[2]+z*d],n,tint,u,v,BASALT)
 })
}
function boulder(m,p,r,rng){
 rock(m,p,r,slab[Math.floor(rng()*slab.length)],7)
}
function sprig(m,p,h,rng){
 const a=(rng()-.5)*.8;
 m.card(p,1.43*h,h,a,fern,M.fern,0xe6e898,-.17*h);
 m.card(p,1.38*h,h*.96,a+1.23,fern,M.fern,0xdeddb2,.17*h)
}
function trunk(m,p,h,w,side,rng){
 const a=rng(),k=side*(.35+.76*rng());
 const stem=[[0,-.96,0],[0,.14,0],[k*.36,2.4,0],[k*.18,h*.62,.57*a],[-k,h,-1.2*a]].map(off=>add(p,off));
 m.tube(stem,[1.38*w,1.04*w,.83*w,.63*w,.28*w],rng()<.28?0xd4c887:0xaf8c69,M.oak,9,2.7);
 for(let i=0;i<3;i++){
   const h1=3.7+(h-4)*rng(),branch=add(p,[.08*k,h1,0]);
   const tip=add(branch,[-side*(1.9+1.53*rng()),1+1.48*rng(),3.4*rng()-1.7]);
   const middle=add(mix(branch,tip,.46),[0,-.51,0]);
   m.tube([branch,middle,tip],[w*.43,w*.29,.064],0x987964,M.bark,6);
   const color=rng()<.21?0xffbe5b:0xc9d483;
   for(let j=0;j<2;j++)m.card(add(tip,[rng(),-1.6,rng()]),6,4.8,rng()*1.7-.85,foliage,M.leaves,color,2*rng()-1)
 }
 for(let i=0;i<3;i++){
   const root=add(p,[-side*(.46+.76*rng()),-.33,2*rng()-1]);
   m.tube([add(p,U,.68),add(mix(p,root,.62),U,.13),root],[.32,.19,.09],0xb0a579,M.root,6)
 }
}
function bridge(m){
 // Both planks and rope supports are tagged so one hinge transformation
 // in the vertex shader opens the whole span without rebuilding the mesh.
 const base=(i,x,y)=>at(38+i*.25,x,y);
 for(let j=0;j<56;j++){
   const c=j%3?0xffdf9a:0xdfbe85;
   m.grid(1,2,(u,v)=>m.vertex(base(j+v*.93,2.41*(u-.5),0),U,c,u*1.6,v*.23,DECK));
   m.tube([base(j,-1.165,-.078),base(j,1.165,-.078)],[.079,.077],c,DECK,6);
   for(const side of sides){
     const x=side*1.126;
     if(j%8===0)m.tube([base(j,x,-.16),base(j,x,.94)],[.065,.047],0xffda95,DECK,6);
     else if(j%2===0)m.tube([base(j,x,.02),base(j,x,.81)],[.012,.013],0xffe6bb,DECK,5)
   }
 }
 for(const side of sides){
   for(const h of [-.11,.8]){
     const p=Array.from({length:29},(_,i)=>base(i*2,side*1.126,h));
     m.tube(p,p.map(()=>h<0?.069:.035),0xffdaae,DECK,6)
   }
   for(const z of [38,52]){
     const o=at(z,side*1.23,-.49);
     m.tube([o,add(o,U,2.41)],[.153,.14],0xd4ae76,M.oak,8);
     for(const h of [1.32,1.43,1.54])m.tube([add(o,U,h),add(o,U,h+.056)],[.17,.172],0xfed2a4,M.wood,7)
   }
 }
}
function crossing(m){
 // A continuous surface follows every metre of the balance log, with
 // a subtly curved top. Keep the landings flush at both ends.
 m.grid(18,36,(u,v)=>{
   const t=u*TAU,z=54+9*v,x=.709*sin(t);
   m.vertex(at(z,x,.621*(cos(t)-1)),[sin(t),cos(t),0],0xdab274,u*2,v*5,M.pondLog)
 });
 for(const z of [54,63])m.grid(18,1,(u,v)=>{
   const t=u*TAU;
   m.vertex(at(z,.709*sin(t)*v,.621*(cos(t)*v-1)),[0,0,z===54?1:-1],0xdcb587,u,v,M.pondCap)
 });
 for(const side of sides){
   const z=58+side;
   m.tube([at(z,side*.54,-.48),at(z+.14,side*1.07,-.24),at(z+.42,side*1.28,.19)],[.16,.11,.057],0xa98c5d,M.bough,7)
 }
 // The rope grows from the actual overhanging branch at the pivot.
 const limb=[at(71,5.51,.1),at(71,4.25,4.37),at(71,1.04,5.18),at(71,0,5.53),at(71,-2.61,6.4)];
 m.tube(limb,[.66,.47,.29,.26,.086],0x9f8c64,M.bough,10,2.34);
 for(const p of [limb[1],limb[4]])m.card(add(p,U,-.72),4,3.4,.15,foliage,M.leaves,0xe0d66b)
}
function supports(m,a,b){
 for(const p of stones)if(p.z>=a&&p.z<b){
   // A level top inside the collision radius with a submerged bevel.
   const o=at(p.z,p.x,p.h);
   m.grid(15,4,(u,v,i,j)=>{
     const phase=u*TAU,c=cos(phase),s=sin(phase);
     const r=[.83,1.12,1.,.72,0][j]*p.r*(1+.033*sin(phase*3+p.z));
     const n=unit([c,j>1?j*1.24:.42,s]);
     m.vertex(add(o,[c*r,[-.89,-.21,-.031,0,0][j],s*r]),n,0x958565,u,v,BASALT)
   });
 }
 if(a===40)bridge(m);
 if(a===60)crossing(m)
}
function sheet(m,foot,across,face,w,h,lean,seed,subdivide=21){
 // Vertical velocity accelerates under gravity while horizontal velocity
 // from the lip carries each channel out over the shelf.
 m.grid(subdivide,15,(u,v)=>{
   const time=(Math.sqrt(v+.038)-.195)/.824;
   const spread=w*(1+v*(.07+.039*sin(7.5*u+seed)));
   const scallop=.059*sin(10.21*u+seed)+.041*sin(19.*u+seed);
   const lateral=(u-.5)*spread+.044*sin(v*4+seed);
   const d=(time-1)*lean+scallop+.027*sin(v*10+u*5);
   // Chips in the sill alter the lip, not the height of the landing.
   const lip=.082*sin(u*9.4+seed)+.057*sin(u*22.48-seed)+.043*sin(43*u+4*seed);
   const p=add(add(add(foot,across,lateral),U,(h+lip)*(1-v)),face,d+.81*lip*(1-time));
   const n=unit(add(add(face,U,.49*(1-time)**4),across,.074*cos(10*u+seed)));
   m.vertex(p,n,[w,h,seed],u,v,SHEET)
 })
}
function sideFall(m,z,side,w,h,rng){
 const foot=[fallX(z,side),0,-z];
 foot[1]=water(z)-.055;
 const dir=[-side,0,0];
 const ledge=add(foot,dir,-1.35);
 rock(m,add(ledge,[-side*.1,h*.43,0]),[.69,h*.55,w*.87],0x495041,10);
 for(const edge of sides){
   const top=add(ledge,[side*.29,h*.57,edge*w*.596]);
   boulder(m,top,[1.06,h*.69,w*.32],rng);
   sprig(m,add(top,U,h*.659),.88,rng)
 }
 sheet(m,foot,Z,dir,w,h,.77,z);
 sheet(m,add(foot,[-side*.23,0,.29*w]),Z,dir,.44*w,h*.87,.91,z+1);
 for(let j=0;j<6;j++){
   const p=add(foot,[-side*.12,-.22,w*(rng()-.5)]);
   boulder(m,p,[.44,.43,.38],rng)
 }
}
function cataract(m,rng){
 const x=centre(100);
 // Three actual tiers with recessed pools. Keep the base open from both
 // sides so the central veil can be crossed into the crystal grotto.
 for(const [z,y,w,h,lean] of tiers){
   const o=[tierX(z),y,-z];
   const offset=add(o,Z,-lean-2.27);
   // Broken shelves cast small shadows between the neighbouring braids.
   // Their own deterministic seed leaves all collision and prop data alone.
   const rand=random(7117+Math.round(100*z));
   for(let j=0;j<7;j++){
     const x=((j+.31+rand()*.41)/7-.5)*w;
     if(Math.abs(x)<w*.19)continue;
     const lip=add(o,[x,h-.18+rand()*.17,-lean-.11]);
     rock(m,lip,[w*(.044+.061*rand()),.17+.28*rand(),.21+.19*rand()],0x485345,7);
     if(rand()>.36)sprig(m,add(lip,U,.17),.25+.42*rand(),rand)
   }
   rock(m,add(offset,U,h-1.03),[w*.79,.94,1.8],0x444943,11);
   if(z>100)rock(m,add(offset,U,.57*h),[w*.75,h*.44,1.25],0x393e3b,11);
   else sheet(m,add(o,[0,-.013,-.27]),X,Z,w*.41,h+.03,lean+.09,17);
   sheet(m,o,X,Z,w,h,lean,z*2,36);
   for(const side of sides){
     sheet(m,add(o,[w*side*.343,.0,.22]),X,Z,w*.35,h,lean+.19,z+side);
     const b=add(o,[side*w*.638,h*.48,-.77]);
     rock(m,b,[w*.224,h*.68,2.02],side<0?0x4f4f4a:0x57524b,10);
     boulder(m,add(b,[side*.98,-.38,.29]),[2.26,3.3,1.74],rng);
     sprig(m,add(b,[0,h*.54,.64]),1.43,rng);
   }
 }
 for(const side of sides){
   for(let j=0;j<5;j++){
     const x1=side*(3.46+.67*j);
     boulder(m,[x+x1,.31+j*.48,-98.99+1.06*j],[1.14,1.19+j*.65,1.44],rng);
     sprig(m,[x+x1,.81+j*.86,-97.47+.93*j],1.28,rng)
   }
   sheet(m,[x+side*3.13,-.09,-98.46],X,Z,1.7,3.71,1.45,4.38+side)
 }
}
function shard(m,p,r,h,lean,tint){
 m.grid(6,3,(u,v,i,j)=>{
   const a=u*TAU,w=[.72,1,.92,.013][j]*r,t=[0,.22,.74,1][j];
   m.vertex(add(p,[w*cos(a)+lean*t,h*t,w*sin(a)]),[cos(a),.28,sin(a)],tint,u,t,PRISM)
 })
}
function cave(m,a,b,rng){
 const from=max(a,101.27),end=min(b,126);
 if(end<=from)return;
 m.grid(24,18,(u,v)=>{
   const theta=(u-.5)*3.59,z=from+(end-from)*v;
   const radius=4.08+.36*sin(theta*11+z*.41)+.29*sin(theta*5.7+z*2.7);
   const c=cos(theta),s=sin(theta);
   const outlet=smooth((z-119)*.146);
   const p=at(z,s*radius*(1+(s<0?.84*outlet:0)),radius*c+outlet*(2.1*c-1.6));
   m.vertex(p,[-s,-c,0],0x6a7269,u,v,BASALT)
 });
 // Root each limestone curtain inside the roof. The longest point
 // terminates exactly where its first water bead appears.
 for(const {z,x,y} of caveTips)if(z>=from&&z<end){
   for(const side of [0,-1,1]){
     const q=at(z+side*.17,x+side*.24);
     const tip=y+(side?.57+.26*sin(z+side):0);
     const radius=side?.19:.33;
     m.grid(7,4,(u,v,i,j)=>{
       const a=TAU*u,t=[0,.18,.54,.85,1][j],r=radius*[1.8,1,.61,.27,.028][j];
       const x=cos(a),d=sin(a),groove=1+.13*sin(3*a+z);
       m.vertex(add(q,[r*x*groove+.115*(1-t)*sin(z),4.64+(tip-4.64)*t,r*d*groove]),
         unit([x,-.18,d]),j>2?0xa9cdc8:0x899387,u,t,BASALT)
     })
   }
 }
 for(let z=from+.49;z<end;z+=1.13)for(const side of sides){
   if(side<0&&z>119.83)continue;
   const x=side*(2.94+rng()*.49),h=.41+rng()*1.03;
   const p=at(z,x,-.27);
   boulder(m,p,[.73,.54,.67],rng);
   for(let i=-1;i<=1;i++)shard(m,add(p,[i*.188,.18,.17*i]),.183,h*(i===0?1.54:.93),.49*i,
      rng()>.47?(side>0?0xba9dff:0x66ceff):(side>0?0x809cff:0x47f8e6));
   if(z>104&&rng()>.57)shard(m,at(z,side*2.17,3.93),.17,-.87,-side*.29,0x98b1ff)
 }
 if(a===100){
   // A mineral painting in ochre on a standing slab. The zigzag river,
   // three logs with their lashings, and the sun point to the raft.
   const base=at(106.46,1.89,1.49);
   const xy=(x,y)=>add(base,[.81*x,y,-.586*x]);
   const outward=[-.586,0,.81];
   m.grid(9,8,(u,v)=>m.vertex(xy((u-.5)*3.33,(v-.5)*2.91),outward,0x695446,u,v,BASALT));
   const stroke=(coords,color=0xe6b675,w=.036)=>{
     const pts=coords.map(([x,y])=>add(xy(x,y),outward,.029));
     m.tube(pts,pts.map(()=>w),color,DROP,5)
   };
   for(const y of [-.74,-.54])stroke(Array.from({length:11},(_,i)=>[(i-5)*.284,y+.061*(i%2)]),0x6ed9ce);
   for(const y of [-.27,-.093,.081])stroke([[-.76,y],[.63,y],[.76,y+.05]],0xdc9259,.069);
   for(const x of [-.39,.31])stroke([[x,-.35],[x+.07,.196]],0xffdb94);
   stroke([[-.28,.21],[0,.59],[.28,.21]],0xffcd6c,.05);
   const ring=Array.from({length:13},(_,i)=>[.87+.185*cos(i*TAU/12),.72+.185*sin(i*TAU/12)]);
   stroke(ring);for(let i=0;i<9;i++){
     const c=cos(i*TAU/9),s=sin(i*TAU/9);
     stroke([[.87+c*.31,.72+s*.31],[.87+c*.46,.72+s*.46]])
   }
 }
}
const splashes=cascades.map(([z,side,span])=>[z,side*(bank(z)-.47),span*.67]);
function bed(m,a,b){
 if(b<=-1||a>=126)return;
 // Compute the centreline and bed once per cross-section. The shader
 // interpolates the fine foam and shallows between adjacent samples.
 let cx,height,tangent,radius,plunge,path;
 m.grid(32,32,(u,v,i)=>{
   const z=a+v*(b-a),x=(u-.5)*12;
   if(i===0){
     cx=centre(z);height=water(z);radius=bank(z);
     tangent=(centre(z+.1)-centre(z-.1))*5;
     plunge=1-smooth((abs(99.5-z)-.51)/1.75);
     path=z<14||z>=34&&z<38||z>75&&z<101?width(z):0;
   }
   let churn=0,shallow=1-smooth((radius-abs(x))/.76);
   if(z>12&&z<34){
     for(const p of stones){
       const d=hypot(x-p.x,z-p.z+.12)-p.r;
       const jet=1-smooth(d/.45);
       shallow=max(shallow,jet);churn=max(churn,.63*jet)
     }
   }
   for(const [w,origin,scale] of splashes){
     if(abs(z-w)>1.25*scale)continue;
     const d=hypot((x-origin)*.84,(z-w)/scale);
     churn=max(churn,1-smooth((d-.18)/1.07))
   }
   churn=max(churn,plunge*(1-smooth((abs(x)-3.4)/.94)));
   if(path)shallow=max(shallow,1-smooth((abs(x)-path)/.85));
   m.vertex([cx+x,height,-z],U,[churn,shallow,radius],u,tangent,POOL)
 })
}
function surface(m,a,b,secret=false){
 for(let d=a;d<b;d+=.25){
   if(swimWater(d+.125)||d>=38&&d<52||d>=54&&d<63||d>=67&&d<75||d>168)continue;
   const cliff=d>=126&&d<144||secret||d>=95&&d<104;
   m.grid(8,1,(u,v)=>{
     const z=d+v*.25;
     const w=width(z,secret)+.082+.078*sin(4*z),x=w*(u*2-1);
     // A shared seam at both landings with the hidden gallery.
     const y=(secret?.016:0)+.017*sin(x*3.47+z*.77)*min(1,abs(x))-.076*arc(z,99,101,1);
     const p=at(z,x,y,secret);
     const slope=(ridge(z+.1,secret)-ridge(z-.1,secret))*5;
     const n=unit([0,1,slope]);
     const cliffTint=secret?0x85745b:d<104?0x616362:0x938776;
     m.vertex(p,n,cliff?cliffTint:0xffe6bc,u,z*.23,cliff?BASALT:M.trail)
   });
   for(const s of sides){
     m.grid(1,1,(u,v)=>{
       const z=d+u*.25;
       m.vertex(at(z,(width(z,secret)+.082+.078*sin(4*z)+.27*v)*s,-v*(secret?.41:3.85),secret),[s,0,0],0x595241,u,v,BASALT)
     })
   }
 }
}
function bankWall(m,rng,a,b,side){
 // A continuous river wall. The relief ends at the top of the valley
 // to leave a window over the trees at the final viewpoint.
 const base=z=>at(z,side*(bank(z)+1.62+(side<0?4.12*arc(z,125,133,4):0)),0);
 m.grid(20,5,(u,v)=>{
   const z=a+u*(b-a),o=base(z);
   const edge=sin(z*1.68)*.22+.25*cos(z*.46),high=arc(z,42,88,11);
   const rise=1.59+.83*sin(z*.49+.5*side)+.43*sin(z*1.1)+high*(2.84+2.01*sin(z*.49+side));
   const y=-4+v*(4+rise)+.1*sin(z*5);
   const x=side*(-1.47+.31*v+.89*v**4+.23*sin(12*v+z*2.08)+edge);
   m.vertex(add(o,[x,y,0]),unit([-side,.53*v,.27*sin(z)]),0x6a6859,u,v,BASALT)
 });
 for(let z=a+.32;z<b;z+=.91+rng()*.39){
   const boulderPos=base(z),near=bank(z);
   const p=add(boulderPos,[-side*(1.46+rng()*.19),-.38,0]);
   boulder(m,p,[.44+.4*rng(),.65+.55*rng(),.54+.46*rng()],rng);
   if(z<101||z>127){
     sprig(m,add(p,[side*.19,.39,0]),.41+.97*rng(),rng);
     if(near>3&&z<100){
       // Tufts along the cliffs frame the walking line but never sit on it.
       if(z>78||z<38){
         const q=at(z,side*(width(z)+.21),-.32);
         boulder(m,q,[.34,.4,.35],rng);
         if(rng()<.72)sprig(m,add(q,U,.24),.32+.25*rng(),rng)
       }
     }
   }
 }
 if(a===110)return;
 for(let z=a+1.6;z<b;z+=2.21+rng()*1.92){
   if(z<0||z>=88&&z<=125||z>166)continue;
   const p=base(z),arcade=arc(z,38,78,7);
   const w=.43+.42*rng();
   const h=7.6+5.23*rng(),offset=side*(rng()*1.26-.86);
   trunk(m,add(p,[offset,arcade*.53,0]),h,w,side,rng);
   if(z<142){
     // Far canopy silhouettes in gaps between the cliff pines.
     const edge=add(p,[side*2.86,1.3,1.38]);
     m.tube([edge,add(edge,U,14.61)],[.68,.22],0x847766,M.bark,6);
     for(const s of sides)m.card(add(edge,[0,3.54+s*2.34,0]),8.96,6.12,s*.71,foliage,M.leaves,0xacc26c)
   }
 }
}
function secretPass(m,rng){
 surface(m,121,137,true);
 // Flank the unmarked trail with handrails above the first ledge.
 for(const side of sides){
   const points=[];
   for(let z=123;z<135;z+=.5){
     const x=side*(width(z,true)-.058),p=at(z,x,.61,true);
     points.push(p);
     if(z%2===0)m.tube([add(p,U,-.72),add(p,U,.06)],[.048,.041],0xc6a466,M.wood,6)
   }
   m.tube(points,points.map(()=>.026),0xd6ac78,M.wood,5);
   for(let z=125;z<133;z+=1.46){
     const p=at(z,side*1.36,-.38,true);
     boulder(m,p,[.32,.42,.49],rng);
     sprig(m,add(p,U,.21),.52,rng)
   }
 }
 // The tiny upper fall is only visible through the hidden opening.
 const o=at(129,-1.84,-1.21,true);
 sheet(m,o,Z,X,1.56,4.35,.72,13)
}
function outlook(m){
 const left=at(168,-2,-1.9),right=at(168,2,-1.9);
 rock(m,mix(left,right,.5),[3.34,1.75,2.1],0x514b44,10,1);
 for(const side of sides){
   const a=at(168,side*1.77,-.32);
   m.tube([a,add(a,U,.98)],[.085,.081],0xd0a76e,M.oak,8);
   const b=at(165,side*1.88);
   m.tube([add(a,U,.9),add(b,U,.55)],[.046,.046],0xb8885b,M.wood,6);
   m.tube([add(b,U,-.23),add(b,U,.69)],[.075,.066],0xe0b278,M.oak,8)
 }
}
export function growValley(store,first=-10,last=160,m=new Mesh(16000)){
 for(let a=first;a<=last;a+=10){
   m.clear();
   const b=a+10,rng=random(709789+a*239);
   supports(m,a,b);
   surface(m,a,b);
   cave(m,a,b,rng);
   if(a===120)secretPass(m,rng);
   if(a===90){
     cataract(m,rng);
     for(const side of sides){
       // Leave a clear view of all three tiers from the gorge.
       for(const z of [91,94,97]){
         const foot=at(z,side*(bank(z)+2.42));
         trunk(m,foot,11.3,.57,side,rng)
       }
     }
   }
   verge(m,a,b,random(6541+a*93));
   for(const [z,s,w,h] of cascades)if(z>=a&&z<b)sideFall(m,z,s,w,h,rng);
   if(a===160)outlook(m);
   // A narrow, irregular wet margin instead of a ruler-straight end
   // of the trail. Keep the centre of each landing open for swimming.
   for(const z of [14,34,107,120])if(z>=a&&z<b){
     const rng=random(z*707);
     for(const side of sides)for(let i=0;i<8;i++){
       const x=side*(.42+.23*i+.09*rng()),size=.068+.147*rng();
       const p=at(z,x,-.089);
       p[2]+=(z===14||z===107?-1:1)*(.03+.16*rng());
       rock(m,p,[size,.61*size,.82*size],0x625e4f,6)
     }
   }
   for(const side of sides)bankWall(m,rng,a,b,side);
   bed(m,a,b);
   store(m,a,b)
 }
}
function swingLine(m,s){
 const {top,end}=vine(s),z=unit(sub(end,top)),across=unit(cross(z,X));
 const ropes=[[],[]];
 for(let i=0;i<=36;i++){
   const a=i*.83,k=.019;
   const p=mix(top,end,i/36);
   const curl=add([k*cos(a),0,0],across,k*sin(a));
   ropes[0].push(add(p,curl));ropes[1].push(sub(p,curl));
   if(i%8===1){
     const q=add(p,[.23*sin(a),-.19,.11*cos(a)]);
     m.tube([p,q],[.018,.006],0x7d7a2c,M.solid,5);
     m.ell(q,[.11,.037,.059],0xa7ac43,M.solid,6)
   }
 }
 for(const [i,p] of ropes.entries())m.tube(p,p.map(()=>.029),i?0x758132:0xa78839,M.solid,5);
 m.tube([end,add(end,z,.11)],[.051,.036],0x716127,M.solid,6)
}
export function riverMotion(m,s){
 if(abs(s.z-71)<17)swingLine(m,s);
 const t=s.gentle?0:s.time;
 if(s.z>95&&s.z<132)for(const tip of caveTips){
   if(abs(tip.z-s.z)>12)continue;
   const {height,radius,fade}=drip(tip,t);
   const p=at(tip.z,tip.x);
   const bead=add(p,U,tip.y-.018);
   m.ell(bead,[.022,.031,.022],0x96edff,M.gloss,5);
   if(s.gentle)continue;
   if(!radius)m.ell(add(p,U,height),[.019,.043,.019],0xe8ffff,DROP,5);
   else if(fade>.015){
     // Keep the crest barely above the highest excursion of the pool.
     const tint=[.15+.62*fade,.5+.47*fade,.61+.39*fade];
     const y=waterLevel(tip.z)+.031;
     m.grid(20,1,(u,v)=>{
       const a=TAU*u,r=radius+v*.019*fade;
       m.vertex(add(p,[r*cos(a),y,r*sin(a)]),U,tint,u,v,DROP)
     });
     if(fade>.81){
       const h=(1-fade)*5;
       m.ell(add(p,U,y+.32*h*(1-h)),[.022,.026,.022],0xb1faff,DROP,5)
     }
   }
 }
 // Fine flying spray, accelerated downward after each impact.
 for(const [z,bankSide,w,h] of [...cascades,[99.31,0,6.4,8]]){
   if(abs(s.z-z)>14)continue;
   const rng=random(z*423|0),drops=bankSide?40:126;
   for(let i=0;i<drops;i++){
     const life=.47+rng()*.59;
     const age=(rng()+t/life)%1,flight=life*age;
     const x=(rng()-.5)*w+.37*age;
     const y=4.9*flight*(life-flight);
     const d=.14+rng()*1.39*age;
     const p=[centre(z)+(bankSide?bankSide*(bank(z)-.47-d):x),water(z)+y,-z+(bankSide?x:d)];
     const size=.007+.012*rng();
     const index=m.vertex(add(p,X,-size),Z,0xd7eeee,2,0,DROP);
     m.vertex(add(p,X,size),Z,0xe6f8fa,3,0,DROP);
     m.vertex(add(p,U,size*2.35),Z,0xaccfe4,2.5,1,DROP);
     m.tri(index,index+1,index+2)
   }
 }
 for(const a of [14,107]){
   if(s.z<a-12||s.z>a+31)continue;
   const length=a===14?20:13;
   for(let j=0;j<12;j++){
     const z=a+length-(t*.56+j*3.47)%length;
     const x=1.59*sin(j*27.4+.12*z)+.21*cos(j+.67*t);
     const q=at(z,x,water(z)+.024);
     const angle=.83*j+.31*sin(.96*t+j);
     const direction=[cos(angle),0,sin(angle)];
     m.grid(1,1,(u,v)=>m.vertex(add(add(q,direction,(u-.5)*.24),cross(direction,U),(v-.5)*.146),U,
        j%3?0xdd932a:0xc9be53,u,v,M.oakLeaf))
   }
 }
}

// A visible bank under each crossing and raised section. The stone
// steps along the climb hug its slope so the paws remain in contact.
function verge(m,a,b,rng){
 for(const z of [14,34,38,52,54,63,67,75,107,120,168])if(z>=a&&z<b){
   m.grid(8,1,(u,v)=>{
     const x=(u-.5)*(width(z)+.1)*2;
     m.vertex(at(z,x,-v*4.11),[0,0,z===34||z===52||z===63||z===75||z===120?1:-1],0x514f41,u,v,BASALT)
   });
   for(let j=-3;j<=3;j++){
     const x=width(z)*j*.31;
     const o=at(z,x,-.36);
     boulder(m,o,[.41,.4,.32],rng);
     if(z===75||z===67||z===52||z===38){
       const face=z===75||z===52?1:-1;
       boulder(m,add(o,[0,-1.62,face*.08]),[.69,1.9,.56],rng);
       if(j&&z===75)sprig(m,add(o,[.13,j%2?-.37:-1.7,.49]),.64,rng)
     }
   }
 }
 for(let z=a+.21;z<b;z+=.52+.42*rng()){
   if(swimWater(z)||z>=38&&z<52||z>=54&&z<63||z>=67&&z<75||z>168)continue;
   for(const side of sides){
     const x=side*width(z),p=at(z,x,-.28);
     const rockSize=.17+.27*rng();
     if(z<120||z>125||side>0)boulder(m,p,[.246+rockSize,.48,.53],rng);
     if(z>=101&&z<125)continue;
     if(rng()<.73)sprig(m,at(z,x,.012),.22+.46*rng(),rng);
     for(let i=0;i<8;i++){
       const q=at(z+.14*rng(),x*(.79+.18*rng()),-.027);
       const size=.094*rng();
       const id=m.vertex(q,U,0x354119,0,0,M.sedge);
       m.vertex(add(q,X,.036),U,0x85a21e,1,0,M.sedge);
       m.vertex(add(q,[.03,.099+size*2,.09]),U,0xcac44d,.5,1,M.sedge);
       m.tri(id,id+1,id+2)
     }
     if(z<130||z>144){
       const g=at(z,x*(.44+rng()*.49),.033);
       const v=[.1*cos(z*5),0,.1*sin(z*5)];
       m.grid(1,1,(u,k)=>m.vertex(add(add(g,v,(u-.5)*1.51),cross(v,U),k-.5),U,0xe68c2f,u,k,M.oakLeaf));
     }
   }
 }
 if(a===130){
   for(let k=0;k<14;k++){
     const z=132.18+k*.752,x=.45*sin(k*1.1),w=.29+.42*rng();
     const lateral=at(z,x,-.14);
     rock(m,lateral,[w,.25,.16],0x8e8767,8,1);
     if(k%2===0)sprig(m,at(z,-1.23,.02),.42,rng);
   }
   for(const side of sides){
     const roots=Array.from({length:18},(_,i)=>at(132+.67*i,side*(1.22+.21*sin(i*.88)),.056));
     m.tube(roots,roots.map((q,i)=>.066+.051*sin(i*.59)**2),0xaf9754,M.root,7)
   }
 }
 if(a===120){
   for(const side of sides){
     const p=at(126,side*(side<0?6.2:3),2.2);
     rock(m,p,[2.1,4.55,2.38],0x544e42,10);
     for(let i=0;i<3;i++)shard(m,add(p,[-side*1.74,2.67,.31*i]),.25,-2.16+rng(),.1,0xa2dcef)
   }
   const crest=at(126,-1.31,5.87);
   rock(m,crest,[6.7,1.43,2.75],0x534c49,10);
   for(let i=-6;i<=4;i++)shard(m,add(crest,[i*.74,-.83,.38]),.31,-.85-rng(),-.13,0x7be6ed)
 }
 if(a===90){
   for(let z=94;z<=101;z+=.73){
     for(const side of sides){
       const x=side*(1.73+.37*sin(z*2.7));
       const p=at(z,x,-.32);
       boulder(m,p,[.46,.51,.51],rng);
       if(z<99)sprig(m,at(z,x,.06),.61,rng)
     }
     if(z<99){
       const x=.66*sin(z*3.1);
       const p=at(z,x,-.39);
       rock(m,p,[.81,.446,.66],0x8d8a80,9,1)
     }else{
       const x=.52*sin(z*3.1);
       const p=at(z,x,-.31);
       rock(m,p,[.74,.407,.61],0x5e6459,9,1)
     }
   }
 }
 if(a===130){
   // The gallery spans both sides of the fork. The upper climbing
   // wall closes the wedge below it even from the shore of the lake.
   m.grid(18,30,(u,v)=>{
     const z=126+v*18,x=(u-.5)*16;
     const h=ridge(z)-1.4-.31*sin(3.21*x+z*.91);
     m.vertex([centre(z)+x,h,-z],[0,.49,.87],0x524e41,u,v,BASALT)
   });
   for(const side of sides)for(let j=0;j<7;j++){
     const z=131+j*1.83;
     const p=at(z,side*(3.52+(side<0?4*arc(z,126,133,4):0)),.56);
     boulder(m,p,[1.76,3.8,2.4],rng);
     sprig(m,add(p,[-1.31*side,.71,.96]),1.42,rng)
   }
 }
}
