import {MAT as M,X,U,Z,TAU,random,unit,cross,sub,add,times,mix,rgb} from './mesh.js';
import {curios,owns,stock} from './seasons.js';

const {cos,sin}=Math;
// Each object uses the same model on the trail and on the two natural
// shelves. Coordinates are in metres, with Y pointing up from the base.
export function seatOf(o){
 const slot=o.id%5;
 return [(o.id<5?-.84:.84)+(slot%2-.5)*.244,.368+Math.floor(slot/2)*.413,-.457]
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
function leaf(m,p,f,n,width,length,ink){
 const x=unit(cross(f,n)),r=add(p,f,length),q=add(mix(p,r,.48),n,.021);
 const a=m.vertex(p,n,times(rgb(ink),.62)),b=m.vertex(add(q,x,width),n,ink);
 const c=m.vertex(q,n,times(rgb(ink),1.25)),d=m.vertex(add(q,x,-width),n,ink);
 const e=m.vertex(r,n,ink);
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
export function cupboard(m,s){
 const r=random(408),p=[-.21,1.57,-1.23],n=stock(s);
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
   const x=r()*4-2,z=-3.88+r()*1.05;
   m.tube([[x,0,z],[x+.07,1.88,z],[x-.15,4,z]],[.16,.098,.086],0xefd194,M.bark,7);
   for(let i=0;i<12;i++){
     const y=1.2+r()*2.2;
     leaf(m,[x,y,z],unit([r()-.5,r()-.48,.08]),Z,.094,.36,i%2?0xa0bc45:0x608529)
   }
 }
 for(let j=0;j<4;j++)twigRing(m,...p,.518+j*.056,j?.04:.066,j%2?0xffbf79:0xffe6a8,j*.013);
 for(let i=0;i<32;i++){
   const a=r()*TAU;
   leaf(m,[p[0]+.64*cos(a),p[1]+.64*sin(a),-1.026],unit([cos(a+.83),sin(a+.83),.2]),Z,.043,.15,i%2?0x819944:0x607a35)
 }
 // A moss floor with tiny bark chips and an actual interwoven rim.
 m.ell([0,-.16,.12],[2.25,.148,2.28],0x966438,M.stone,24);
 const moss=[0x67732c,0x465929,0x71832f,0x657934,0x8a932e];
 for(let j=0;j<78;j++){
   const a=j*2.4,t=.65+r()*.54;
   m.ell([cos(a)*t,-.021,.18+sin(a)*t],[.116+r()*.21,.074+r()*.061,.125],moss[j%5],M.stone,8)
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
 m.ell([0,.035,.068],[.674,.071,.556],0x8c972e,M.stone,18);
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
 // Build the pile in widening rows. Full stores have a second layer.
 for(let i=0;i<Math.min(n,26);i++){
   const t=i%13,a=t*2.4+.98*Math.floor(i/13),v=Math.sqrt(t)*.047;
   const q=[-.47+v*cos(a),.108+Math.floor(i/13)*.111+.032*sin(i*.88)+.047*(1-v/.17),.68+v*sin(a)];
   const up=unit([.77*sin(i*7.77),1,.71*cos(i*2.26)]),u=cross(up,Z),v1=unit(u),v2=cross(v1,up);
   m.ell(q,[.052,.074,.053],i%3?0xc57928:0xdb9331,M.gold,10,v1,up,v2);
   m.ell(add(q,up,.049),[.062,.037,.063],0x854518,M.wood,10,v1,up,v2);
   m.tube([add(q,up,.072),add(q,up,.11)],[.012,.008],0xe8a04a,M.wood,5)
 }
 for(let j=0;j<4;j++){
   const q=[.39+j*.079,.138,.66+.087*cos(j*2.1)],h=.054+r()*.146;
   m.tube([q,add(q,U,h)],[.015,.009],0xffe290,M.solid,6);
   m.ell(add(q,U,h),[.055,.043,.053],j===2?0xffec93:0xffb84e,M.light,9)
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
