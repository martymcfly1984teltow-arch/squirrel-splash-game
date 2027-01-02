// Small groups of wood anemones by the forest path and forget-me-nots
// near the brook. Locations are fixed. Only the stems flex with the wind.
import {U,X,add,TAU,MAT as M} from './mesh.js';
const {sin,cos,abs}=Math;
export const brookFlowers=[
 [3.7,-1.47],[9.2,1.58],[12.35,-1.45],[35.8,1.59],[52.89,-1.41],
 [64.12,1.49],[75.76,-1.53],[83.76,1.57],[89.23,-1.5],[95.7,1.52],
 [143.64,-1.55],[152.72,1.42],[157.3,-1.54],[164.3,1.48]
].map(([z,x],id)=>({z,x,id}));
const petals=[0xfff3d9,0xaccaff,0xffd564],hues=['#fff5df','#a5d6ff','#ffd664'];
export function blossom(o,j,t){
 const a=o.z*2.08+j*2.27,phase=.38*cos(1.51*t+a)+.62*sin(t*1.94+o.z);
 return {x:.21*sin(a),h:.244+.082*cos(a),lean:.038*phase+.046*sin(1.73*a),tone:o.id%3}
}
export function cluster(m,p,o,t,detail){
 for(let j=0;j<(detail?4:2);j++){
   const {x,h,lean,tone}=blossom(o,j,t);
   const stem=add(p,[x,0,.072*cos(j*4)]),top=add(stem,[lean,h,.04]);
   const d=m.vertex(add(stem,X,-.009),U,0x204018,0,0,M.solid);
   m.vertex(add(stem,X,.009),U,0x495e13,1,0,M.solid);
   m.vertex(add(top,X,-.004),U,0x8db440,0,1,M.solid);
   m.vertex(add(top,X,.004),U,0xb6ca4b,1,1,M.solid);
   m.tri(d,d+1,d+2);m.tri(d+1,d+3,d+2);
   const b=m.vertex(add(top,U,.014),U,0xffac20,0,0,M.solid);
   for(let i=0;i<5;i++){
     const a=TAU*i/5+o.z;
     const rim=(angle,r,lift)=>m.vertex(add(top,[r*cos(angle),lift+r*sin(angle)*.68,r*sin(angle)*.75]),U,petals[tone],0,0,M.solid);
     const k=rim(a-.51,.049,.004);rim(a,.066,.015);rim(a+.51,.049,.003);
     m.tri(b,k,k+1);m.tri(b,k+1,k+2)
   }
   if(detail)m.ell(add(top,U,.017),[.018,.017,.018],0xe8a11c,M.solid,4)
 }
}
export function flowers2D(c,o,x,y,u,t,detail=true){
 if(u<24)return;
 c.save();c.translate(x,y);c.scale(u,u);c.lineCap='round';
 for(let j=0;j<(detail?4:2);j++){
   const a=blossom(o,j,t),tx=a.x+a.lean;
   c.strokeStyle='#739939';c.lineWidth=.014;c.beginPath();c.moveTo(a.x,0);
   c.quadraticCurveTo(a.x,-a.h*.63,tx,-a.h);c.stroke();
   c.fillStyle=j%2?'#84a026':'#557713';c.beginPath();
   c.ellipse(a.x-.032,-a.h*.44,.054,.018,.54,0,TAU);c.fill();
   c.fillStyle=hues[a.tone];c.beginPath();
   for(let k=0;k<5;k++){
     const r=TAU*k/5+o.z;
     c.moveTo(tx,-a.h);c.ellipse(tx+.032*cos(r),-a.h+.028*sin(r),.033,.02,r,0,TAU)
   }
   c.fill();c.fillStyle='#ffae22';c.beginPath();c.arc(tx,-a.h,.018,0,TAU);c.fill()
 }
 c.restore()
}
