import {add,sub,cross,unit,U,X,Z,MAT as M,TAU} from './mesh.js';
import {groundAt} from './districts.js';
import {props,targets,visible,status,bodyOffset,docks,framed} from './valley.js';
import {wildlife} from './valley-wildlife.js';
const {abs,sin,cos}=Math;
const gold=0xfeb74b,cedar=0xbf7438,brown=0x5d321d;
const sides=[-1,1];
function timber(m,p,w,h,d,c,mat=M.wood,axis=X){
 const front=cross(axis,U);
 for(const [x,y,z,dx,dy,dz] of [[axis,U,front,w,h,d],[axis,front,U,w,d,h],[U,front,axis,h,d,w]]){
   for(const side of sides){
     const n=z.map(q=>q*side),base=add(p,n,dz/2);
     m.grid(1,1,(u,v)=>m.vertex(add(add(base,x,(u-.5)*dx),y,(v-.5)*dy),n,c,u*dx*2,v*dy*2,mat))
   }
 }
}
function sparkle(m,p,t){
 const a=.02+.031*(.5+.5*cos(t*5));
 for(let j=0;j<2;j++)m.ell(p,j?[a*.28,a*1.49,a*.28]:[a,a*.34,a*.33],0xffe282,M.light,5)
}
function cache(m,p,t){
 const at=(x,y,z)=>add(p,[x,y,z]);
 for(const d of sides)timber(m,at(.32*d,.069,0),.125,.16,.51,brown);
 for(let j=0;j<4;j++)timber(m,at(0,.15+.104*j,0),.844,.102,.54,j%2?0xa64c22:cedar);
 m.tube([at(-.422,.521,0),at(.422,.521,0)],[.265,.265],0xb25227,M.wood,16);
 for(const d of sides){
   m.ell(at(.42*d,.52,0),[.018,.261,.267],0x773616,M.wood,12);
   timber(m,at(0,.319,d*.28),.149,.201,.044,gold,M.gold);
   m.ell(at(0,.35,d*.306),[.029,.029,.009],brown,M.solid,7);
   timber(m,at(0,.312,d*.306),.031,.055,.013,brown);
   for(const side of sides){
     timber(m,at(.288*d,.292,.272*side),.068,.428,.035,0xe89b3a,M.gold);
     for(const h of [.171,.449])m.ell(at(.288*d,h,.301*side),[.014,.014,.014],0xffd686,M.gold,5)
   }
   m.tube([at(.288*d-.033,.521,0),at(.288*d+.033,.521,0)],[.284,.284],0xd79839,M.gold,18)
 }
 for(let i=0;i<5;i++)sparkle(m,at(.41*sin(4*i+t),.75+.28*((t*.44+i*.2)%1),.3*cos(i+t)),t+.31*i)
}
function log(m,p,L,r,c){
 for(const side of sides)m.ell(add(p,Z,L*.5*side),[r,r,.01],0xfbc989,M.endGrain,10);
 m.tube([add(p,Z,-L*.5),p,add(p,Z,L*.5)],[r,r*1.018,r],c,M.bark,9)
}
function raft(m,p){
 for(let j=0;j<6;j++){
   const x=(j-2.5)*.212;
   log(m,add(p,[x,0,.033*sin(j*6.51)]),1.85+.116*sin(j*3),.115,j%2?0xcd8441:0xefad62);
   for(const d of sides)m.tube([add(p,[x,0,d*.63-.03]),add(p,[x,0,d*.63+.03])],[.134,.134],0x99923a,M.rope,8)
 }
 for(const side of sides){
   const z=.625*side;
   m.tube([add(p,[-.65,-.071,z]),add(p,[.65,-.071,z])],[.063,.06],0x929439,M.rope,7);
   m.tube([add(p,[-.68,.112,z]),add(p,[.68,.112,z])],[.021,.021],0x6d882c,M.rope,7)
 }
}
function gear(m,p,item,t){
 const at=(x,y,z)=>add(p,[x,y,z]);
 switch(item.id){
 case 'chest':cache(m,p,t);return;
 case 'lever':
   timber(m,at(0,.34,0),.29,.68,.276,cedar);
   m.tube([at(0,.57,0),at(-.3,1.05,.05)],[.049,.045],0x65523a,M.rope,7);
   m.ell(at(-.3,1.05,.05),[.094,.109,.094],0xf74c1c,M.gloss);
   sparkle(m,at(-.33,1.21,.06),t);return;
 case 'bench':
   for(const d of sides)for(const e of sides)
     timber(m,at(.45*d,.34,.283*e),.114,.69,.14,brown);
   for(let j=0;j<4;j++)timber(m,at(0,.712,(j-1.5)*.201),1.31,.117,.192,j%2?cedar:0xdfa457);
   timber(m,at(.11,.782,0),.48,.018,.54,0xffdb8a,M.solid);
   for(const j of sides)m.tube([at(.11,.808,.243*j),at(.11,.808,.26*j)],[.035,.035],brown,M.wood);
   m.tube([at(-.41,.822,-.22),at(-.36,.82,.22)],[.038,.036],0xa76536,M.wood);
   timber(m,at(-.403,.842,-.17),.264,.11,.13,0x697781,M.gloss);
   sparkle(m,at(.21,.932,0),t);return;
 case 'vine':{
   for(let j=0;j<3;j++){
     const loop=Array.from({length:20},(_,i)=>at(.25*sin(i*TAU/19),.04*j,.234*cos(i*TAU/19)+.034*j));
     m.tube(loop,loop.map(()=>.036),j===1?0x648033:0xa8b83f,M.rope,6)
   }
   break
 }
 default:
   for(const d of sides)log(m,at(.107*d,0,.052*d),.78,.11,cedar);
   log(m,at(0,.143,.062),.73,.11,0xf5c685);
   timber(m,at(0,.065,0),.445,.383,.063,0x749242,M.rope)
 }
 for(let j=0;j<3;j++)sparkle(m,at(.26*sin(t+j*3),.36+.07*sin(t*4+j),.24*cos(t+j)),t+j)
}
function aimObject(m,p,item,t){
 const fruit=item.id==='fruit',gem=item.id==='gem',challenge=item.id.startsWith('target');
 const at=(x,y,z)=>add(p,[x,y,z]);
 if(fruit||gem){
   const d=fruit?1:-1;
   m.tube([at(d*1.09,-item.h-.58,0),at(d*1.22,-.43,-.14),at(d*.98,.189,0),at(d*.65,.298,0),at(d*.36,.51,-.08),at(0,.535,0),at(-.28*d,.659,0)],
     [.243,.168,.146,.1,.068,.04,.011],0x8c5225,M.bark,8);
   for(let j=0;j<7;j++){
     const x=.54+.35*sin(j*2.7),y=.64+.18*cos(j*2.7);
     m.ell(at(x*d,y,.13*sin(j)),[.23,.066,.136],j%2?0x729132:0x9aaa3a,M.solid,6)
   }
   m.tube([at(0,.54,0),p],[.024,.016],0x706626,M.wood,5);
   if(fruit){
     for(const j of sides)m.ell(at(j*.067,0,0),[.158,.187,.178],0xe83e1f,M.gloss,9);
     m.ell(at(.143,.24,.014),[.168,.041,.077],0x99be32,M.solid,7)
   }else{
     for(let j=0;j<8;j++)m.ell(at(.18*sin(j*TAU/8),.16*cos(j*TAU/8),0),[.105,.106,.157],0xa4ba48,M.moss,6);
     m.ell(p,[.158,.126,.159],0x84f5ed,M.gloss,10)
   }
 }else{
   const radius=challenge?.381:.269;
   m.tube([at(0,-item.h-.27,0),p],[.077,.059],0xa25c27,M.wood,8);
   for(const [j,c] of [0xc99046,0xffe3ab,item.id==='secret'?0x9264be:0xb22f18,0xffebbc,0xd9471b].entries()){
     const r=radius*[1,.88,.71,.51,.28][j];
     m.ell(p,[r,r,.062+.014*j],c,j?M.solid:M.wood,14)
   }
   m.ell(p,[.039,.039,.14],0xffb936,M.light,8)
 }
 sparkle(m,at(.14,.37+.07*sin(2*t),.06),t)
}
export function movingValley(m,s){
 const v=s.valley,t=s.time,r=s.region;
 if(!v)return;
 wildlife(m,s);
 for(const thing of targets)if(abs(thing.z-s.z)<14&&visible(s,thing)&&framed(s,thing)){
   aimObject(m,groundAt(r,thing.z,thing.x,false,thing.h),thing,t)
 }
 for(const thing of props)if(abs(thing.z-s.z)<14&&visible(s,thing)){
   const bob=['wood2','vine'].includes(thing.id)?.034*sin(3*t+thing.z):0;
   gear(m,groundAt(r,thing.z,thing.x,false,thing.h+bob),thing,t)
 }
 const a=status(s);
 if(abs(s.z-125)<13&&!a.secret){
   const axis=unit([.83,0,-.56]),p=groundAt(r,124.5,0,true,.52);
   for(let j=-4;j<=4;j++)timber(m,add(p,axis,j*.251),.209,1.47+.13*cos(j*1.4),.15,j%2?brown:cedar,M.wood,axis);
   for(const d of sides)timber(m,add(p,[.041,d*.37,.081]),2.43,.107,.118,gold,M.wood,axis)
 }
 if(v.raft)raft(m,groundAt(r,s.z,s.x,false,bodyOffset(s)-.12));
 else if(a.built)for(const z of docks){
   if(abs(z-s.z)<8)raft(m,groundAt(r,z,-1.62,false,-.023+.026*sin(t*1.7)))
 }
 if((v.raft||v.swim)&&v.dive<.6){
   const head=groundAt(r,s.z,s.x,false,-.037);
   for(let i=0;i<26;i++){
     const u=(i*.349+t*.74)%1,d=(i%2?1:-1),x=d*((v.raft?.59:.16)+u*.32+.05*sin(3*t+i));
     const z=(u-.13)*(v.raft?1.64:.82)*(s.dz<0?-1:1);
     const size=(1-u)*(.013+.006*sin(4*t+i))*Math.min(1,.31+s.speed);
     m.ell(add(head,[x,.018*sin(4*t+i),z]),[size,.006,size*2.47],i%2?0xa9dfe6:0x79c4d2,M.gloss,5)
   }
 }
}
