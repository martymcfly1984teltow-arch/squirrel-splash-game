// The same five meshes lie on the trail, ride on the pack, stack on the
// ground and finally rotate into their joints. Dimensions in metres.
import {Mesh,MAT as M,X,U,Z,add,times,mix,cross,axes,TAU} from './mesh.js';
import {holster} from './sling-wood.js';
import {parts,delivered,inForest,smooth,bench,cargo,LENGTH,homePoint} from './trail.js';
import {homeTrack,track,across,along} from './forest.js';
import {buildTime,hammerPose,timberPose,headLength,faceDepth,toolScale,SIZE,blows} from './assembly.js';
const {cos,sin,PI}=Math;
const brass=0xffc15d,stain=0xab6d3e,honey=0xe6b77f;
export const plank=(m,cx,cy,cz,w,h,d,c,mat=M.joinery)=>{
 const size=[w/2,h/2,d/2],axis=[X,U,Z];
 for(let k=0;k<3;k++)for(const sign of [-1,1]){
   const a=(k+1)%3,b=(k+2)%3,n=times(axis[k],sign);
   const p=add([cx,cy,cz],n,size[k]);
   m.grid(1,1,(u,v)=>{
     const q=add(add(p,axis[a],(2*u-1)*sign*size[a]),axis[b],(2*v-1)*size[b]);
     m.vertex(q,n,k===0&&mat===M.joinery?0xc37840:c,k===1?v:u,k===1?u:v,mat)
   })
 }
};
function partMesh(id){
 const m=new Mesh();
 if(id<2){
   // Pair of framed trestles, with wedged feet and through-pins.
   for(const a of [-1,1]){
     plank(m,.193*a,0,0,.092,.464,.098,id?0xcb935a:0xbf8450);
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
     j===0?0xe7ad71:top?0xffcd8d:0xe4a867);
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
 if(s.album?.sling)holster(m,p,x,back,spine,size,s.bagSwing||0);
 const o=cargo(s);
 if(!o||s.portrait)return;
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
// Face down the tangent of the circular path. The table and the paws
// share this frame, including while the camera is moving into position.
const p=homeTrack(bench.z,bench.x,.029),q=homePoint(bench.z);
const front=[-q.tx,0,-q.ty],right=cross(U,front);
export const atBench=(x,y,z)=>add(p,axes(right,U,front,x,y,z));
function site(){
 const m=new Mesh();
 // Pegged sleepers at the edges of the building plot.
 for(const side of [-1,1]){
   plank(m,1.04*side,.012,0,.066,.037,.97,0x905027);
   for(const z of [-.47,.47]){
     m.tube([[1.04*side,-.06,z],[1.04*side,.056,z]],[.031,.034],stain,M.joinery,7);
     m.ell([1.04*side,.056,z],[.036,.016,.036],brass,M.gloss,7)
   }
 }
 // Hand-painted sign with a crossed hammer and board in relief.
 plank(m,1.316,.32,-.17,.085,.67,.092,0x894722);
 plank(m,1.316,.599,-.16,.445,.325,.098,0x522d17);
 plank(m,1.316,.599,-.101,.397,.287,.027,0x286056);
 const line=(a,b,w,c)=>m.tube([a,b],[w,w],c,M.gloss,7);
 line([1.19,.496,-.071],[1.398,.667,-.071],.023,0xffcb76);
 line([1.341,.711,-.069],[1.454,.596,-.069],.039,0xffe6af);
 return m
}
const marker=site();
export function worksite(m,s,frame){
 if((s.homeRun?s.ascent||s.region:Math.min(s.z,LENGTH-s.z)>13)||frame.room)return;
 m.place(marker,p,right,U,front,1);
 const t=buildTime(s);
 for(const o of parts){
   if(!delivered(s,o))continue;
   const {x,y,z,roll,yaw}=timberPose(o.id,t);
   let pos=atBench(x,y,z);
   if(s.unload?.part===o&&!s.gentle&&s.time-s.unload.at<.37){
     const f=smooth((s.time-s.unload.at)/.37);
     pos=add(mix(add(frame.hero,U,.17),pos,f),U,.28*sin(PI*f))
   }
   if(o.id<2){
     const up=add(times(right,sin(roll)),U,cos(roll));
     m.place(shapes[o.id],pos,front,up,cross(front,up),SIZE)
   }else{
     const long=add(times(right,cos(yaw)),front,-sin(yaw)),short=cross(long,U);
     const up=add(times(long,sin(roll)),U,cos(roll));
     m.place(shapes[o.id],pos,cross(up,short),up,short,SIZE)
   }
 }
 if(!s.assembly&&!s.album.built)return;
 const hammer=hammerPose(t);
 if(t>2.39&&hammer.peg>.0001){
   const {pin:[x,y,z],peg}=hammer;
   const a=atBench(x,y-peg-.016,z),b=atBench(x,y-.005,z);
   m.tube([a,b],[.014,.016],0xc98d52,M.joinery,9);
   m.ell(b,[.022,.006,.022],0xffda82,M.gloss,9)
 }
 // A few flecks of wood spring off the joint on contact. The two
 // spare dowels settle on the top as Sammy takes his paw away.
 if(s.assembly&&!s.gentle)for(const blow of blows){
   const age=t-blow;
   if(age<=0||age>.28)continue;
   for(let i=0;i<6;i++){
     const a=i*2.39,d=age*(.44+.075*i),size=.009*(1-age/.28);
     const h=(blow<5?.35:.44)+age*(1.22+.076*i-5.7*age);
     m.ell(atBench(-.409+d*cos(a),h,-.139+d*sin(a)),[size,size*1.67,size],honey,M.gloss,4)
   }
 }
 if(t>5.56){
   const u=smooth((t-5.56)/.46),height=.45+.104*sin(PI*u);
   for(const side of [-1,1]){
     const x=.254+side*.051,z=-.14+.24*u;
     const a=atBench(x-.072,height,z+side*.024),b=atBench(x+.051,height,z-side*.024);
     m.tube([a,b],[.013,.014],0xb78148,M.joinery,8);
     m.ell(b,[.013,.022,.022],0xe8c190,M.joinery,8,right,U,front)
   }
 }
 if(t>.06)mallet(m,hammer,smooth((t-.06)/.3));
}
// A rectangular forged head, with two flat striking faces and a
// brass pin. The long edge rolls flat when set down on the table.
function hammerHead(){
 const m=new Mesh();
 plank(m,0,0,0,.12,.224,.117,0x697478,M.gloss);
 for(const side of [-1,1]){
   plank(m,0,side*(faceDepth-.009),0,.124,.018,.12,0xa7aeb0,M.gloss);
   m.ell([side*.06,0,0],[.008,.022,.022],brass,M.gloss,9)
 }
 return m
}
const head=hammerHead();
function mallet(m,{hand,pitch,yaw,roll},weight){
 const grip=atBench(...hand),size=toolScale*weight;
 const f=add(times(right,sin(yaw)),front,cos(yaw)),axis=cross(U,f);
 const shaft=add(times(f,cos(pitch)),U,sin(pitch)),normal=add(times(U,cos(pitch)),f,-sin(pitch));
 const side=add(times(normal,cos(roll)),axis,sin(roll));
 const along=t=>add(grip,shaft,t*size);
 m.tube([along(-.097),grip,along(.356)],[.033*size,.023*size,.027*size],0xd2833e,M.joinery,8);
 m.tube([along(-.106),along(.043)],[.035*size,.031*size],0x5d311a,M.leather,8);
 m.place(head,along(headLength),cross(side,shaft),side,shaft,size)
}
