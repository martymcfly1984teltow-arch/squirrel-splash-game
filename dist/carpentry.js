// The same five meshes lie on the trail, ride on the pack, stack on the
// ground and finally rotate into their joints. Dimensions in metres.
import {Mesh,MAT as M,X,U,Z,add,times,mix,cross,axes,TAU} from './mesh.js';
import {parts,delivered,inForest,smooth,bench,cargo,LENGTH} from './trail.js';
import {homeTrack,track,across,along} from './forest.js';
const {cos,sin,PI}=Math;
const brass=0xffc15d,stain=0xa85827,honey=0xe6a45e;
const plank=(m,cx,cy,cz,w,h,d,c)=>{
 const size=[w/2,h/2,d/2],axis=[X,U,Z];
 for(let k=0;k<3;k++)for(const sign of [-1,1]){
   const a=(k+1)%3,b=(k+2)%3,n=times(axis[k],sign);
   const p=add([cx,cy,cz],n,size[k]);
   m.grid(1,1,(u,v)=>{
     const q=add(add(p,axis[a],(2*u-1)*sign*size[a]),axis[b],(2*v-1)*size[b]);
     m.vertex(q,n,k===0?0xc37840:c,k===1?v:u,k===1?u:v,M.joinery)
   })
 }
};
function partMesh(id){
 const m=new Mesh();
 if(id<2){
   // Pair of framed trestles, with wedged feet and through-pins.
   for(const a of [-1,1]){
     plank(m,.193*a,0,0,.092,.464,.098,id?0xc1763e:0xb56733);
     plank(m,.193*a,-.214,0,.13,.057,.128,0x743c1f);
     for(const y of [-.105,.195])for(const side of [-1,1])
       m.ell([.193*a,y,.052*side],[.024,.024,.011],brass,M.gold,7)
   }
   for(const y of [-.105,.195])plank(m,0,y,0,.522,.075,.102,honey)
 }else if(id===2){
   plank(m,0,0,0,1.22,.119,.084,stain);
   for(const a of [-1,1]){
     plank(m,a*.494,0,0,.062,.131,.098,0x633621);
     m.ell([a*.494,0,.055],[.023,.023,.013],brass,M.gold,7)
   }
 }else{
   const top=id===4;
   for(let j=-1;j<=1;j++)plank(m,0,0,j*(top?.214:.125),top?1.52:1.04,top?.111:.057,top?.209:.12,
     j===0?0xd88c45:top?0xffbe6e:0xe49347);
   if(top)for(const a of [-1,1]){
     for(const b of [-1,1])m.ell([a*.57,.056,b*.196],[.023,.008,.023],0x613418,M.gloss,6);
     plank(m,.65*a,0,0,.054,.12,.65,0x7d421d);
     m.ell([.65*a,0,.327],[.021,.021,.011],brass,M.gold,7)
   }
 }
 return m
}
const shapes=parts.map(o=>partMesh(o.id));
function bundle(m,o,p,x,up,z,size){
 const legs=o.id<2,r=size*(legs?1.19:o.id===2?.71:.56);
 if(legs)m.place(shapes[o.id],p,x,z,times(up,-1),r);
 else m.place(shapes[o.id],p,x,up,z,r);
 const depth=r*[.25,.25,.05,.19,.33][o.id],height=r*(legs?.068:.062);
 for(const side of [-1,1]){
   const center=add(p,x,side*r*(legs?.137:.37));
   const loop=[[-1,-1],[-1,1],[1,1],[1,-1],[-1,-1]].map(([v,w])=>add(add(center,z,v*depth),up,w*height));
   m.tube(loop,loop.map(()=>.018*size),0x22615b,M.leather,6);
   m.ell(add(center,up,height),[.023,.015,.025].map(k=>k*size),brass,M.gold,7,x,up,z)
 }
}
export function onBack(m,s,p,x,back,spine,size){
 const o=cargo(s);
 if(!o)return;
 const mid=add(add(p,back,size*.279),spine,-.104*size);
 // Tilt the load with the straps, leaving both shoulder blades free.
 const a=-.105+.32*(s.bagSwing||0);
 const long=add(times(x,cos(a)),spine,sin(a)),wide=cross(back,long);
 bundle(m,o,mid,long,back,wide,size*(o.id<2?1.02:1))
}
export function materials(m,s,pick){
 if(s.homeRun||s.mode!=='walk'||s.bridge)return;
 for(const o of parts){
   if(Math.abs(s.z-o.z)>10.25||o.side!==s.side||!inForest(s,o))continue;
   const q=track(o.z,o.x,o.side,.156);
   const f=along(o.z),x=across(o.z);
   bundle(m,o,q,x,U,f,1.22);
   for(let i=0;i<5;i++){
     const a=TAU*i/5+s.time*.98;
     m.ell(add(q,axes(x,U,f,.408*cos(a),.12+.099*sin(2*a+s.time),.29*sin(a))),
       [.012,.029,.012],0xffda73,M.light,5)
   }
   pick.push([add(q,U,.14),o])
 }
}
const p=homeTrack(bench.z,bench.x,.029),front=times(acrossHome(),-1),right=cross(U,front);
function acrossHome(){
 const a=homeTrack(bench.z),b=homeTrack(bench.z,1);
 return add(b,a,-1)
}
const at=(x,y,z)=>add(p,axes(right,U,front,x,y,z));
function site(){
 const m=new Mesh();
 // Pegged sleepers keep the loose pieces clear of the forest floor.
 for(const side of [-1,1]){
   plank(m,.802*side,.019,0,.08,.058,.88,0x905027);
   for(const z of [-.41,.41]){
     m.tube([[.803*side,-.06,z],[.803*side,.087,z]],[.031,.034],stain,M.wood,7);
     m.ell([.803*side,.088,z],[.036,.016,.036],brass,M.gold,7)
   }
   m.tube([[-.8,.038,side*.408],[.8,.038,side*.408]],[.013,.013],0xe9bc77,M.rope,6)
 }
 // Hand-painted sign with a crossed hammer and board in relief.
 plank(m,.948,.32,-.17,.085,.67,.092,0x894722);
 plank(m,.948,.599,-.16,.445,.325,.098,0x522d17);
 plank(m,.948,.599,-.101,.397,.287,.027,0x286056);
 const line=(a,b,w,c)=>m.tube([a,b],[w,w],c,M.wood,7);
 line([.82,.496,-.071],[1.028,.667,-.071],.023,0xffcb76);
 line([.971,.711,-.069],[1.084,.596,-.069],.039,0xffe6af);
 return m
}
const marker=site();
export function worksite(m,s,frame){
 if((s.homeRun?s.ascent||s.region:Math.min(s.z,LENGTH-s.z)>13)||frame.room)return;
 m.place(marker,p,right,U,front,1);
 const t=s.assembly?.time||0;
 let count=0;
 for(const o of [...parts].reverse()){
   if(!delivered(s,o))continue;
   const id=o.id,side=id===0?-1:1,legs=id<2;
   const step=id===4?.126:id===3?.068:.127;
   const stack=at(legs?.356*side:0,.031+count+step/2,legs?.08:0);
   if(id!==1||!delivered(s,parts[0]))count+=step;
   const target=legs?at(side*.568,.246,0):id===2?at(0,.35,-.177):id===3?at(0,.21,0):at(0,.546,0);
   const u=s.album.built?1:smooth((t-[.08,.22,.71,.88,1.38][id])/.48);
   const a=PI*.5*u,lift=sin(PI*u);
   let pos=add(mix(stack,target,u),U,.21*lift);
   if(s.unload?.part===o&&!s.gentle&&s.time-s.unload.at<.37){
     const f=smooth((s.time-s.unload.at)/.37);
     pos=add(mix(add(frame.hero,U,.17),pos,f),U,.28*sin(PI*f))
   }
   if(legs){
     const y=add(times(right,side*cos(a)),U,sin(a));
     m.place(shapes[id],pos,front,y,cross(front,y),1)
   }else m.place(shapes[id],pos,right,U,front,1)
 }
 if(s.album.built){
   const jaw=at(-.32,.46,.39);
   m.tube([at(-.32,.46,.24),jaw],[.066,.07],0x394147,M.gloss,9);
   m.ell(jaw,[.118,.069,.056],stain,M.wood,9,right,U,front);
   m.tube([at(-.32,.35,.453),at(-.32,.558,.453)],[.018,.018],brass,M.gold,7);
   for(const y of [.35,.558])m.ell(at(-.32,y,.453),[.029,.029,.029],0x73371e,M.wood,7)
 }
}
export function mallet(m,grip,x,up,f,raise,size){
 const a=.425+.99*raise;
 const shaft=add(times(f,cos(a)),up,sin(a)),side=add(times(up,cos(a)),f,-sin(a));
 const along=t=>add(grip,shaft,t*size);
 m.tube([along(-.097),grip,along(.356)],[.033*size,.023*size,.027*size],0xd2833e,M.wood,8);
 m.tube([along(-.106),along(.043)],[.035*size,.031*size],0x5d311a,M.leather,8);
 const end=along(.315),a0=add(end,side,-.105*size),a1=add(end,side,.109*size);
 m.tube([a0,end,a1],[.063*size,.056*size,.063*size],0x7a8995,M.gloss,10);
 for(const tip of [a0,a1])m.ell(tip,[.066*size,.023*size,.067*size],brass,M.gold,10,x,side,shaft)
}
