// Local X runs towards the front steps. The wickerwork and stake never
// change dimensions. Only the small sample inside and the painted tally do.
import {Mesh,MAT as M,X,U,Z,add,times,mix,cross,TAU} from './mesh.js';
import {basket,homePoint,smooth,LENGTH} from './trail.js';
import {homeTrack} from './forest.js';
import {plank} from './carpentry.js';
const {sin,cos,min,PI}=Math;
const axis=homePoint(basket.z),right=[-axis.tx,0,-axis.ty],out=cross(right,U);
const root=homeTrack(basket.z,basket.x,.026);
const signX=-.775,signY=.78;
export const signPoint=add(add(root,right,signX),U,signY);
function weave(){
 const m=new Mesh(3200);
 m.ell([0,.005,0],[.339,.012,.3],0x43250f,M.solid,14);
 m.ell([0,.064,0],[.324,.063,.272],0x76451d,M.wood,15);
 const point=(a,r,y)=>[cos(a)*r,y,.86*sin(a)*r];
 for(let j=0;j<20;j++){
   const a=j*TAU/20;
   m.tube([point(a,.288,.044),point(a,.392,.43)],[.018,.015],0x915021,M.wood,5)
 }
 for(let j=0;j<=10;j++){
   const edge=j===10||!j;
   const row=Array.from({length:41},(_,i)=>{
     const a=i*TAU/40;
     return point(a,.306+.009*j+(edge?0:.013*cos(a*10+j*PI)),.057+j*.037+.005*sin(5*a))
   });
   m.tube(row,row.map(()=>edge?.033:.022),edge?0xebac55:j%2?0xc27a31:0xf8bf67,M.wood,5)
 }
 const loop=Array.from({length:25},(_,j)=>{
   const a=j*PI/24;
   return [.39*cos(a),.404+.472*sin(a),-.13*sin(a)]
 });
 m.tube(loop,loop.map(()=>.024),0xbb6d27,M.wood,7);
 for(const side of [-1,1]){
   for(let j=0;j<4;j++)m.tube([[.356*side,.354+j*.026,.07],[.419*side,.354+j*.026,0],[.356*side,.354+j*.026,-.07]],[.015,.016,.015],0xffd07b,M.wood,5)
 }
 // Split oak board, two small brass nails and a bevel around the paint.
 plank(m,signX,.48,-.024,.112,.996,.112,0xa26531);
 plank(m,signX,signY,.048,.95,.537,.096,0xdf9a44);
 plank(m,signX,signY,.101,.895,.475,.034,0x603218);
 for(const a of [-1,1])for(const b of [-1,1])
   m.ell([signX+.397*a,signY+.176*b,.121],[.022,.022,.011],0xffc073,M.gold,6);
 return m
}
const glyphs=[
 [[3,0],[1,1],[0,3],[0,7],[1,9],[3,10],[5,9],[6,7],[6,3],[5,1],[3,0],[1,1]],
 [[1,2],[3,0],[3,10]],[[0,2],[1,1],[3,0],[5,1],[6,3],[5,5],[0,10],[6,10]],
 [[0,1],[3,0],[5,1],[6,3],[4,5],[2,5],[4,5],[6,7],[5,9],[3,10],[0,9]],
 [[5,10],[5,0],[0,7],[6,7]],[[6,0],[1,0],[0,5],[3,4],[5,5],[6,7],[5,9],[3,10],[0,9]],
 [[5,0],[2,1],[0,4],[0,7],[1,9],[3,10],[5,9],[6,7],[5,5],[3,4],[0,5]],
 [[0,0],[6,0],[2,10]],[[3,5],[1,4],[0,2],[2,0],[4,0],[6,2],[5,4],[1,6],[0,8],[2,10],[4,10],[6,8],[5,6],[3,5]],
 [[1,10],[4,9],[6,6],[6,3],[5,1],[3,0],[1,1],[0,3],[1,5],[3,6],[6,5]]
];
function tally(value){
 const m=new Mesh(),digits=String(value),w=min(.031,.756/(9.5*digits.length-2)),h=min(.032,w*1.6);
 for(let j=0;j<digits.length;j++){
   const mid=signX+9.5*w*(j-(digits.length-1)/2);
   const points=glyphs[digits[j]].map(([x,y])=>[mid+(x-3)*w,signY+(5-y)*h,.132]);
   // Paint continuous strokes, including acute corners and the waist of 8.
   const r=.73*w;
   for(let i=0;i<points.length;i++){
     m.ell(points[i],[r,r,.01],0xffeda9,M.light,6);
     if(!i)continue;
     const a=points[i-1],b=points[i],angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
     const edge=[-sin(angle),cos(angle),0];
     m.grid(1,1,(u,v)=>m.vertex(add(u?b:a,edge,(2*v-1)*r),Z,0xffeda9,u,v,M.light))
   }
 }
 return m
}
const wicker=weave(),nut=new Mesh(),paint={};
nut.ell([0,0,0],[.105,.13,.106],0xd97522,M.gold,10);
nut.ell([0,.079,0],[.121,.064,.117],0x8c4c22,M.wood,10);
nut.tube([[0,.12,0],[.028,.168,.005]],[.013,.009],0xc68037,M.wood,5);
export function cacheBasket(m,s,frame){
 if(frame.room||s.region||s.ascent||!s.homeRun&&Math.min(s.z,LENGTH-s.z)>12)return;
 m.place(wicker,root,right,U,out,1);
 const value=s.album.pantry;
 if(paint.value!==value){paint.value=value;paint.mesh=tally(value)}
 m.place(paint.mesh,root,right,U,out,1);
 const pouring=s.pour&&!s.gentle&&s.time>=s.pour.at&&s.time-s.pour.at<.88?s.pour:null;
 const count=min(6,value),flights=pouring?min(3,pouring.amount,count):0;
 for(let i=0;i<count;i++){
   const a=i*TAU/5,d=i===5?0:.22;
   const q=add(add(add(root,U,i===5?.49:.4+.024*sin(7*i)),right,d*cos(a)),out,.84*d*sin(a));
   const j=count-1-i;
   if(j<flights){
     const t=smooth((s.time-pouring.at-j*.123)/.51);
     if(!t)continue;
     const p=add(mix(add(frame.hero,U,.17),q,t),U,.52*sin(PI*t));
     m.place(nut,p,X,U,Z,.94)
   }else{
     const angle=.45*sin(a*7+.7),up=add(times(U,cos(angle)),right,sin(angle));
     m.place(nut,q,cross(up,out),up,out,.94)
   }
 }
}
