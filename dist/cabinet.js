import {MAT as M,X,U,Z,TAU,random,unit,cross,sub,add,times,mix,rgb} from './mesh.js';
import {curios,owns} from './seasons.js';
import {hearthView,shelf} from './hearth.js';

const {cos,sin}=Math;
// The rotating display retains its wraparound cabinet. In the main
// room the three shelves and their items meet in projection at z=-.6.
export function seatOf(o,aspect){
 if(aspect){
   const {eye,span}=hearthView(aspect),{x,y}=shelf(o,aspect);
   const h=span*(eye[2]+.6)/eye[2];
   return [eye[0]+(x-.5)*h*aspect,eye[1]+(.5-y)*h,-.6]
 }
 const slot=o.id%5;
 return [(o.id<5?-.84:.84)+(slot%2-.5)*.244,.368+Math.floor(slot/2)*.413,-.457]
}
export function hearth(m,s,aspect){
 const {left,top,width,height,span,eye}=hearthView(aspect);
 // Include the cropped margin behind the window for the dolly to the bed.
 m.grid(1,1,(u,v)=>{
   const x=left+u*width,y=top+v*height;
   m.vertex([x*2-1,1-y*2,0],Z,0xffffff,u,v,M.room)
 });
 for(const o of curios)if(owns(s,o)){
   const seat=seatOf(o,aspect);
   const k=shelf(o,aspect).size*aspect*span*(eye[2]+.6)/eye[2];
   m.ell(seat,[.15*k,.011*k,.091*k],0x64320c,M.wood,10);
   miniature(m,o,seat,k,X,Z,true)
 }
 return m
}
export function miniature(m,o,base,scale=1,x=X,f=Z,inspect=false){
 const p=(a,b,c)=>add(add(add(base,x,a*scale),U,b*scale),f,c*scale);
 const oval=(q,a,b,d,c,k=10,mat=M.solid)=>m.ell(q,[a*scale,b*scale,d*scale],c,mat,k,x,U,f);
 const stick=(a,b,w,v,color,mat=M.wood)=>m.tube([p(...a),p(...b)],[w*scale,v*scale],color,mat,7);
 const {color,key}=o;
 switch(key){
  case 'hazel':
   oval(p(0,.1,0),.113,.105,.112,0xad5723,14,M.leather);
   oval(p(0,.042,0),.093,.049,.092,0xffd183,12,M.wood);
   stick([0,.16,0],[.012,.219,-.03],.079,.012,0xf3a358);
   for(let j=0;j<8;j++){
     const a=j*TAU/8;
     stick([.108*cos(a),.081,.108*sin(a)],[.077*cos(a),.18,.077*sin(a)],.008,.003,color,M.solid)
   }
   break;
  case 'walnut':
   for(const j of [-1,1]){
     oval(p(j*.044,.116,0),.086,.118,.123,0xae6a38,14,M.stone);
     for(let i=0;i<(inspect?9:6);i++){
       const parts=[];
       for(let k=0;k<8;k++){
         const a=(i+.5)*Math.PI/(inspect?9:6),b=.18+k*.38;
         parts.push(p(j*(.044+.084*sin(a)*sin(b)+.01*sin(k*9+i)),.113+.121*cos(b),.121*cos(a)*sin(b)))
       }
       m.tube(parts,parts.map(()=>.014*scale),0xd09352,M.stone,5)
     }
   }
   oval(p(0,.113,0),.014,.125,.129,0x714021,12);
   break;
  case 'morel':case 'cap':{
   const tall=key==='morel';
   stick([0,.014,0],[.02,.16,0],.047,.032,0xf9d89c,M.solid);
   if(tall){
     oval(p(.02,.201,0),.09,.125,.083,0x673820,12,M.stone);
     for(let j=0;j<5;j++)for(let i=0;i<7;i++){
       const r=.082*cos((j-2)*.48),a=i*TAU/7+.42*j;
       oval(p(.02+r*cos(a),.2+.118*sin((j-2)*.48),r*sin(a)),.023,.031,.023,color,6,M.stone)
     }
   }else{
     oval(p(.02,.139,0),.141,.03,.127,0xe4b4cd);
     oval(p(.02,.171,0),.147,.062,.135,0xad5aaa,14,M.gloss);
     oval(p(.02,.218,0),.06,.02,.061,color);
     if(inspect)for(let i=0;i<36;i++){
       const a=i/36*TAU;
       stick([.02,.101,0],[.02+.136*cos(a),.154,.121*sin(a)],.002,.005,i%2?0xa35ea2:0xecbbdb,M.solid)
     }
   }
   break
  }
  case 'wood':case 'drift':
   for(let j=0;j<3;j++){
     const h=.037+j*.031,l=j%2?1:-1;
     stick([-.16,h,l*.076],[.155,h,-l*.078],.039,.028,color,key==='wood'?M.solid:M.wood);
     stick([.01,h,0],[.072,h+.083,.06],.018,.009,0xb68349);
     if(key==='wood')for(let k=-2;k<=2;k++)
       stick([k*.06,h,-l*k*.03],[k*.06+.012,h,-l*k*.03],.038-k*.002,.037-k*.002,0x563525,M.stone)
   }
   break;
  case 'feather':
   for(let i=0;i<16;i++){
     const t=i/16,w=.062*Math.sin(.28+t*2.85);
     for(const j of [-1,1])stick([t*.13,.044+t*.29,0],[t*.13+j*w+.013,.067+t*.29,.011],.012,.006,
       j<0?0x186095:i<3?0xffab51:color,M.solid)
   }
   if(inspect)for(let i=0;i<48;i++){
     const t=i/48,w=.064*sin(.28+t*2.85);
     for(const j of [-1,1]){
       const c=j<0?i%3?0x277ca4:0x76ceef:i<8?0xffbe53:i%2?0x6eedee:0x98f1ea;
       stick([t*.13,.044+t*.29,.011],[t*.13+j*w+.015,.078+t*.29,.018],.003,.001,c,M.solid)
     }
   }
   stick([-.022,0,0],[.142,.347,.013],.009,.003,0xfff0ce,M.solid);
   break;
  case 'amber':
   oval(p(0,.117,0),.145,.122,.113,0xd4660c,inspect?23:11,M.gloss);
   oval(p(-.04,.102,.016),.109,.091,.109,0xf2890c,inspect?23:11,M.gloss);
   for(let j=0;j<11;j++){
     const a=j*2.4;
     oval(p(.068*cos(a),.096+.051*sin(a),.096),.016,.028,.017,j%3?0xffaf1b:0xffdd59,6,M.gold)
   }
   break;
  case 'crystal':
   for(let j=-1;j<2;j++){
     const h=j?.115:.196;
     stick([.043*j,0,0],[.083*j,h,0],.047,.058,color,M.gloss);
     stick([.083*j,h,0],[.11*j,h+.086,.01],.058,.001,color,M.gold);
     stick([.083*j-.026,h,.054],[.11*j,h+.075,.012],.008,.001,0xfffddd,M.light)
   }
   break;
  case 'cone':
   oval(p(0,.146,0),.09,.139,.09,0x56311c);
   for(let j=0;j<6;j++)for(let i=0;i<7;i++){
     const a=i*TAU/7+j*.44,d=.086*cos((j-2)*.4);
     oval(p(d*cos(a),.046+.041*j,d*sin(a)),.038,.036,.034,j%2?color:0x9d542d,6,M.wood)
   }
 }
}
function leaf(m,p,f,n,width,length,ink,kind=M.solid){
 const x=unit(cross(f,n)),r=add(p,f,length),q=add(mix(p,r,.48),n,.021);
 const a=m.vertex(p,n,times(rgb(ink),.62),0,0,kind),b=m.vertex(add(q,x,width),n,ink,1,.48,kind);
 const c=m.vertex(q,n,times(rgb(ink),1.25),0,.48,kind),d=m.vertex(add(q,x,-width),n,ink,1,.48,kind);
 const e=m.vertex(r,n,ink,0,1,kind);
 m.tri(a,b,c);m.tri(a,c,d);m.tri(b,c,e);m.tri(c,d,e)
}
function twigRing(m,x,y,z,r,thick,color,wiggle=0){
 const pts=[],radius=[];
 for(let i=0;i<=42;i++){
   const a=i/42*TAU,u=r*(1+.035*sin(a*3+wiggle)+.02*sin(a*5));
   pts.push([x+u*cos(a),y+u*sin(a),z+.025*sin(4*a+wiggle)]);radius.push(thick*(1+.19*sin(7*a)))
 }
 m.tube(pts,radius,color,M.bark,9)
}
function garland(m,r,a,b,drops,green){
 const line=[],w=[];
 for(let j=0;j<=32;j++){
   const t=j/32,q=mix(a,b,t);q[1]-=.185*sin(t*Math.PI);
   line.push(q);w.push(.013);
   if(j%2===1){
     const u=unit([.81*(j%4-2),-1,.24+r()*.54]);
     leaf(m,q,u,Z,.044,.116+.104*r(),green?0x91b443:0xe9a33e)
   }
   if(drops&&j%6===2){
     const q2=add(q,U,-.083-.102*r());
     m.tube([q,q2],[.005,.004],0xad732c,M.solid,4);
     m.ell(q2,[.027,.049,.027],0xffce65,M.light,7)
   }
 }
 m.tube(line,w,0xa16938,M.solid,5)
}
// The window and the interior use the same split twigs as the outer frame.
// These details are baked into the static room once per change of inventory.
function furnishings(m){
 const r=random(42731),wood=[0xc78953,0xab6738,0xb87842,0xba824e];
 // Sapwood ribs curve along the wall to the nest. A second, thinner
 // shoot overlaps each rib, leaving an alcove for the two display shelves.
 for(const side of [-1,1]){
   const pt=(x,y,z)=>[x*side,y,z],q=[pt(1.17,-.18,.49),pt(1.21,.38,.04),pt(1.19,1.04,-.23),
     pt(1.14,1.49,-.48),pt(.89,2.14,-.47),pt(.52,2.43,-.44),pt(.11,2.64,-.42)];
   m.tube(q,[.241,.135,.123,.114,.092,.057,.032],0xffdfb8,M.bark,11);
   m.tube([q[2],pt(1.02,1.38,-.565),pt(.61,1.54,-.891),pt(.51,1.72,-.99)],[.079,.054,.03,.014],0xe9b177,M.bark,8);
   for(let j=0;j<20;j++){
     const a=j/20*3.94,b=mix(q[2],q[4],j/21);
     b[0]+=.09*cos(a);b[2]+=.133*sin(a);
     leaf(m,b,unit([-side*(.35+r()*.54),-.33+.85*r(),.132]),Z,.037,.091+.134*r(),j%3?0x75943a:0xb8a444)
   }
   for(let j=0;j<3;j++){
     const y=.32+.413*j;
     const o=pt(.84,y,-.584);
     const lip=[],sizes=[];
     for(let i=0;i<18;i++){
       const t=i/17,a=t*Math.PI;
       lip.push(add(o,[.302*cos(a),-.021+.005*sin(4*a),.273*sin(a)]));sizes.push(.026+.004*cos(a*3));
     }
     m.tube(lip,sizes,0xedc086,M.bark,6);
     for(const k of [-1,1]){
       const top=add(o,[k*.196,-.016,.134]);
       m.tube([add(o,[0,-.238,-.216]),add(top,[0,-.083,-.028]),top],[.035,.037,.017],0xd39562,M.wood,6)
     }
   }
 }
 // Casement, little sill and glossy young shoots.
 const win=[-.21,1.57,-1.043];
 for(let j=0;j<2;j++){
   const d=j?X:U;
   m.tube([add(win,d,-.51),add(win,[.008,-.012,.025]),add(win,d,.51)],[.036,.022,.028],0xc98743,M.wood,7)
 }
 m.ell([-.21,1.037,-1.01],[.56,.055,.17],0xffc777,M.wood,19);
 for(let i=0;i<12;i++){
   const a=i/12*TAU,b=[-.21+.525*cos(a),1.57+.518*sin(a),-.995];
   m.ell(b,[.016,.017,.013],0xdc9848,M.gold,6)
 }
 // A lamp made from an acorn cup hanging by a twisted cord.
 const lamp=[.672,1.755,-.397];
 for(const j of [-1,1]){
   const q=[];
   for(let i=0;i<=18;i++)q.push(add(lamp,[.007*j*sin(1.47*i),.11+i*.055,.007*j*cos(1.47*i)]));
   m.tube(q,q.map(()=>.007),j<0?0xc39453:0xa67842,M.wood,4)
 }
 m.ell(lamp,[.104,.146,.11],0xffda73,M.amber,16);
 m.ell(add(lamp,U,.113),[.135,.083,.135],0xe3aa64,M.bark,14);
 for(let j=0;j<9;j++){
   const a=TAU*j/9,d=[cos(a),0,sin(a)];
   m.tube([add(add(lamp,d,.097),U,.104),add(lamp,d,.119),add(lamp,U,-.16)],[.008,.007,.012],0xb77637,M.wood,5);
   m.ell(add(add(lamp,d,.112),U,.113),[.023,.022,.024],0xd68532,M.gold,6)
 }
 // Weave a shallow basket around the hazelnuts. Each strand alternates
 // over and under the stakes instead of occupying the same radius.
 for(let j=0;j<6;j++){
   const pts=[],rad=[];
   for(let i=0;i<=56;i++){
     const a=TAU*i/56,d=.182+.008*j+.008*cos(7*a+j*Math.PI);
     pts.push([-.47+d*cos(a),.066+j*.021+.004*sin(a*7),.68+d*sin(a)]);rad.push(.0128)
   }
   m.tube(pts,rad,j%2?0xd79449:0xffc771,M.wood,5)
 }
 for(let i=0;i<14;i++){
   const a=TAU*i/14,u=cos(a),v=sin(a);
   m.tube([[-.47+.167*u,.021,.68+.167*v],[-.47+.228*u,.177,.68+.228*v]],[.012,.009],0xc68a47,M.wood,5)
 }
 // An uneven ring of soft dried grass and down runs along the inner wall.
 for(let i=0;i<228;i++){
   const a=i*2.399,q=.52+.19*r(),d=[cos(a),0,sin(a)];
   const o=[cos(a)*q,.104+.061*r(),.062+sin(a)*q*.83];
   const tip=add(add(o,d,.064+.064*r()),U,.039+.052*r());
   leaf(m,o,unit(sub(tip,o)),U,.01,.093+.05*r(),i%4?0xcfa45e:0xf9dd99)
 }
 // Quarter-sawn floorboards fill the foreground up to the lens.
 for(let j=-6;j<=6;j++){
   const x=j*.323;
   m.grid(4,8,(u,v)=>m.vertex([x+(u-.5)*.319,-.036+.006*sin(j*6.66)-.003*cos(u*TAU),v*2.61+.28],
     U,wood[Math.abs(j)%4],.328*j+v,u*.77,M.wood));
   for(const z of [1.32,1.37,2.29])m.ell([x+.124,-.031,z],[.009,.007,.009],0x542a18,M.solid,6)
 }
}
// A low oak bough under the paws in the close-up. The projection of
// the moss stays fixed while the player turns Sammy. It has no pickups
// or hit targets. Bake once, independently of the player's collection.
export function portraitPerch(m){
 const r=random(215);
 const stem=x=>.058+.096*x+.009*sin(11*x);
 const point=(x,a,d)=>[x,stem(x)+d*cos(a),.866+d*sin(a)];
 const radius=(x,a)=>.185+.004*sin(11*a+4*x)+.005*cos(18*a-.8*sin(9*x));
 m.grid(66,34,(u,v)=>{
   const x=1.94*u-.97,a=(v-.39)*4.3;
   const n=unit([-.12+.08*cos(11*x),cos(a),sin(a)]);
   m.vertex(point(x,a,radius(x,a)),n,[1,.91,.76],v*1.3,1.88*u,M.perch)
 });
 // Separate short stems break the contour against the dark coat.
 for(let k=0;k<710;k++){
   const x=(r()-.47)*1.12,a=r()*1.37-.47;
   const y=radius(x,a)-.002,p=point(x,a,y);
   const base=m.n,n=unit([r()-.5,.8,.28+r()*.6]);
   const length=.004+r()*.018*(.66+.48*cos(47*x));
   const width=.001+r()*.003;
   m.vertex(add(p,X,-width),n,0x293513,-1,0,M.perch);
   m.vertex(add(p,X,width),n,0x465617,-1,0,M.perch);
   m.vertex(add(point(x,a,y+length),X,.009*(r()-.5)),n,k%4?0x919338:0xc2b757,-1,1,M.perch);
   m.tri(base,base+1,base+2)
 }
 // One acorn resting on its side. A fitted cap and a short stem.
 const nut=[.209,.218,1.018],axis=unit([-.76,.43,.27]);
 const right=unit(cross(axis,Z)),front=unit(cross(right,axis));
 const cap=add(nut,axis,.026);
 const fruit=(p,d,c,id)=>{
   const start=m.n;
   m.ell(p,d,c,M.perch,20,right,axis,front);
   for(let j=start;j<m.n;j++)m.v[j*12+9]-=id
 };
 fruit(nut,[.037,.053,.037],0xbe6725,3);
 fruit(cap,[.041,.024,.041],0x773b1c,5);
 const start=m.n;
 m.tube([cap,add(cap,axis,.03),add(add(cap,axis,.047),U,.009)],[.006,.0044,.003],0x583119,M.perch,7);
 for(let j=start;j<m.n;j++)m.v[j*12+9]=-1;
 // Backdrop at the far clip plane. Draw it last for early depth rejection.
 m.grid(1,1,(u,v)=>m.vertex([2*u-1,2*v-1,0],Z,0xffffff,u,v,M.grove));
 return m
}
export function cupboard(m,s){
 const r=random(408),p=[-.21,1.57,-1.23];
 const amount=curios.filter(o=>owns(s,o)).length;
 // Curved walls enclosing a round daylight opening with a raised bark rim.
 m.grid(72,10,(u,v)=>{
   const a=u*TAU,rad=.52+v*v*4+.05*v*sin(a*9);
   const depth=.18*rad*rad+.039*sin(a*27+v*3);
   m.vertex([p[0]+rad*cos(a),p[1]+rad*sin(a),p[2]+depth],unit([-cos(a)*v,-sin(a)*v,1]),
     [1.01+.08*cos(a*7),.68+.086*sin(a*14),.44],u*8,v*2.2,M.inner)
 });
 // Forest panorama visible beyond the rim. Different depths give parallax.
 m.grid(16,12,(u,v)=>m.vertex([(u-.5)*7,v*6-1,-4.1],Z,0xeafabe,u,v,27));
 for(let j=0;j<12;j++){
   let x=r()*4-2;const z=-3.88+r()*1.05;
   if(x>-.89&&x<.49)x=x>-.21?.47+r()*.45:-.92-r()*.45;
   m.tube([[x,0,z],[x+.07,1.88,z],[x-.15,4,z]],[.16,.098,.086],0xefd194,M.bark,7);
   for(let i=0;i<12;i++){
     const y=1.2+r()*2.2;
     leaf(m,[x,y,z],unit([r()-.5,r()-.48,.08]),Z,.094,.36,i%2?0xa0bc45:0x608529,M.windowLeaf)
   }
 }
 for(let j=0;j<4;j++)twigRing(m,...p,.518+j*.056,j?.04:.066,j%2?0xffbf79:0xffe6a8,j*.013);
 for(let i=0;i<32;i++){
   const a=r()*TAU;
   leaf(m,[p[0]+.64*cos(a),p[1]+.64*sin(a),-1.026],unit([cos(a+.83),sin(a+.83),.2]),Z,.043,.15,i%2?0x819944:0x607a35)
 }
 // A moss floor with tiny bark chips and an actual interwoven rim.
 furnishings(m);
 m.ell([0,-.24,.12],[2.25,.148,2.28],0x63442d,M.stone,24);
 const moss=[0x67732c,0x465929,0x71832f,0x657934,0x8a932e];
 for(let j=0;j<78;j++){
   const a=j*2.4,t=.65+r()*.54;
   m.ell([cos(a)*t,-.021,.18+sin(a)*t],[.116+r()*.21,.074+r()*.061,.125],moss[j%5],M.velour,8)
 }
 for(let j=0;j<13;j++){
   const pts=[],rad=[];
   for(let i=0;i<=40;i++){
     const t=i/40,a=(t*.93+j*.33)*TAU,q=.693+.032*sin(9*a+j*2)+j*.008;
     pts.push([cos(a)*q,.022+j*.014+.021*sin(a*8+j)-.041*sin(a),.067+sin(a)*q*.81]);
     rad.push(.013+.012*r())
   }
   m.tube(pts,rad,j%3?0xe7a852:0xffd796,M.bark,6)
 }
 m.ell([0,.035,.068],[.674,.071,.556],0x8c972e,M.velour,18);
 for(let j=0;j<280;j++){
   const a=r()*TAU,q=Math.sqrt(r())*.77;
   const o=[cos(a)*q,.081+.095*q*r(),.067+sin(a)*q*.81];
   leaf(m,o,unit([r()-.5,.24,r()-.5]),U,.024,.044+r()*.071,j%5?moss[j%5]:0xe6b244)
 }
 for(let j=0;j<104;j++){
   const a=j*2.4,q=r()*.29+.85;
   leaf(m,[q*cos(a),.078+r()*.039,q*sin(a)],unit([r()-.5,.1+r()*.65,r()-.5]),U,.034,.05+r()*.18,
     j%3?moss[j%5]:0xbb7226)
 }
 // Short hooked strands of cushion moss follow the raised outer rim.
 const fibre=random(17721);
 for(let i=0;i<206;i++){
   const a=2.39996*i,r=.43+.223*fibre(),n=[cos(a),0,sin(a)];
   const o=[r*n[0],.073+.057*fibre(),.067+r*n[2]*.81];
   const tip=add(add(o,U,.029+fibre()*.06),n,-.018);
   const side=times(cross(n,U),.009+.011*fibre());
   const root=m.vertex(add(o,side,-1),n,moss[i%5],0,0,M.velour);
   m.vertex(add(o,side),n,moss[i%5],1,0,M.velour);
   m.vertex(tip,U,i%3?0xa9bb56:0xd9bf61,.5,1,M.velour);
   m.tri(root,root+1,root+2)
 }
 // Shelves rise along both edges of the hollow, with a twig lip.
 for(const side of [-1,1]){
   const x=side*.84;
   for(let j=0;j<3;j++){
     const y=.32+.413*j;
     m.ell([x,y,-.584],[.321,.056,.274],0xffd790,M.wood,15);
     const low=[x*1.17,y-.26,-.77];
     m.tube([low,[x,y,-.425]],[.064,.041],0xffdaae,M.bark,8);
     for(let i=0;i<2;i++){
       const o=curios[(side<0?0:5)+j*2+i];
       if(i+j*2>=5||!owns(s,o))continue;
       miniature(m,o,seatOf(o),.746)
     }
     if(j===2)for(let k=0;k<4;k++){
       if(!(s.album.gold&(1<<(k+(side===1?4:0)))))continue;
       const q=[x+.061*k-.007,y+.101,-.393];
       m.ell(q,[.036,.058,.036],0xffc040,M.gold,9);
       m.ell(add(q,U,.043),[.041,.026,.041],0xffef99,M.gold,8)
     }
   }
 }
 if(amount>=2)garland(m,r,[-1.28,1.03,-.33],[-.65,1.88,-1],false,true);
 if(amount>=4)garland(m,r,[.21,2.09,-1.01],[1.33,1.6,-.27],true,true);
 if(amount>=6)garland(m,r,[-1.45,2.15,-.22],[1.46,2.39,-.23],true,false);
 if(amount>=8)for(let j=0;j<29;j++){
   const a=j*2.24,q=[.809*cos(a),.18,.07+.63*sin(a)];
   m.ell(q,[.024,.027,.02],j%2?0xffcc63:0xffad6d,M.light,6)
 }
 if(amount===curios.length)twigRing(m,...p,.496,.022,0xffb84f);
 // The rotating portrait has its own basket. Fill it in fixed rings,
 // with a paler, flat scar on each hazelnut and no acorn cups.
 for(let i=0;i<13;i++){
   const a=i*2.4,radius=i<8?.143:i===12?0:.077;
   const q=[-.47+radius*cos(a),.177+.008*sin(i*.88)+(i<8?0:i===12?.121:.075),.68+radius*sin(a)];
   const up=unit([.77*sin(i*7.77),1,.71*cos(i*2.26)]),v1=unit(cross(up,Z)),v2=cross(v1,up);
   m.ell(q,[.056,.061,.053],[0x9b4722,0xbb682e,0xd78c47][i%3],M.wood,9,v1,up,v2);
   m.ell(add(q,up,.054),[.027,.007,.026],0xf0bd78,M.wood,6,v1,up,v2)
 }
 for(let j=0;j<4;j++){
   const q=[.47+j*.068,.12,.622+.076*cos(j*2.1)],h=.054+r()*.146;
   m.tube([q,add(q,U,h)],[.015,.009],0xffe290,M.solid,6);
   m.ell(add(q,U,h),[.056,.039,.056],j===2?0xffefb8:0xff9a42,M.amber,11)
 }
 return m
}

// A little slice of the old oak in front of the window. Swap the animal
// for a close-up and spin just the model, not the room or the light.
export function collectionView(m,s){
 const item=s.exhibit,angle=s.turntable;
 const pivot=[0,.691,1.022];
 const scale=({feather:1.55,wood:1.38,drift:1.38,morel:1.6,cap:1.62,cone:1.69})[item.key]||1.72;
 const x=[cos(angle),0,-sin(angle)],f=[sin(angle),0,cos(angle)];
 const origin=add(pivot,x,item.key==='feather'?-.099:0);
 const plinth=add(pivot,U,-.085);
 m.tube([add(plinth,U,-.6),add(plinth,U,-.128),plinth],[.184,.136,.284],0xfedcb4,M.bark,23);
 m.ell(plinth,[.353,.078,.353],0x83532e,M.bark,32);
 m.ell(add(plinth,U,.049),[.337,.043,.337],0xffd69d,M.wood,32);
 m.ell(add(pivot,U,.01),[.19,.004,.119],0x704126,M.stone,12,x,U,f);
 const r=random(9715);
 for(let j=0;j<56;j++){
   const a=j*2.4,d=[sin(a),0,cos(a)];
   const o=add(add(plinth,d,.26+r()*.053),U,.039);
   leaf(m,o,unit(add(d,U,r()-.21)),U,.027,.039+r()*.069,j%4?0x7d9835:0xb8c961)
 }
 miniature(m,item,add(origin,U,.008),scale,x,f,true)
}
export function dust(m,s){
 const r=random(829),t=s.time;
 for(let j=0;j<28;j++){
   const base=[2*r()-1,(r()*2+t*.044)%2,-1+r()*1.84];
   const p=add(base,[sin(j+t*.71),.2*cos(t+j),0],.115);
   const v=.002*(1.33+.67*sin(t*1.83+j));
   m.ell(p,[v,v*1.4,v],0xffdb96,M.light,4)
 }
}
