// Small, reusable meshes. The fork, loops and brass clasp use the same
// local frame when they are carried, dug up or lying on the workbench.
import {Mesh,MAT as M,X,U,Z,add,axes,cross,unit,times,TAU} from './mesh.js';
const {sin,cos}=Math;
const bark=0x9a4c24,cut=0xf2bd71,gold=0xffbd49,hide=0x612f1c;
const shapes=new Map();
function shape(key){
 if(shapes.has(key))return shapes.get(key);
 const m=new Mesh(960);
 const twig=(path,r,c,t=M.wood,k=8)=>m.tube(path,typeof r==='number'?path.map(()=>r):r,c,t,k);
 const loop=(p,a,b,w,h,r,c,t)=>{
   const arc=Array.from({length:15},(_,i)=>add(add(p,a,cos(i*TAU/14)*w),b,sin(i*TAU/14)*h));
   twig(arc,r,c,t,5)
 };
 if(key==='log'){
   twig([[-.34,0,0],[-.08,.015,0],[.32,.006,0]],[.118,.133,.097],bark,M.bark,11);
   for(const d of [-1,1]){
     const w=d<0?.117:.096;
     const c=[d<0?-.342:.322,.006,0];
     m.ell(c,[.012,w,w],cut,M.wood,9);
     loop(add(c,X,d*.011),U,Z,w*.66,w*.59,.004,bark,M.wood)
   }
   twig([[-.085,.06,0],[.025,.17,.03],[.071,.207,.04]],[.069,.046,.039],bark);
   m.ell([.072,.207,.04],[.04,.012,.038],cut,M.wood,6)
 }else if(key==='vine'){
   for(let j=0;j<4;j++)loop([j*.013,.039*j,.038*j],X,U,.236-.015*j,.158,.019,j%2?0x587331:0x9ca343,M.wood);
   twig([[-.21,0,.09],[-.1,-.169,.14],[.07,-.24,.15],[.19,-.198,.16]],.018,0x59712a);
   for(const side of [-1,1]){
     const axis=unit([side,.54,0]);
     m.ell([.14*side,.183,.124],[.139,.058,.018],side<0?0x72a13a:0xb1cf54,M.moss,9,axis,cross(Z,axis),Z)
   }
   twig([[0,-.201,.12],[.006,-.066,.15]],.023,cut,M.rope)
 }else if(key==='resin'){
   for(const d of [0,1,-1]){
     const p=[d*.108,-.038*Math.abs(d),-.067*Math.abs(d)],k=d===0?1:.53;
     const pos=(x,y,z)=>add(p,[x,y,z],k);
     twig([pos(0,-.127,0),pos(0,-.069,0),pos(0,.01,0),pos(.009,.12,0),pos(.042,.25,0)],
       [.051,.114,.122,.058,.008].map(r=>r*k),d?0xdd6214:0xff9c16,M.amber,11);
     m.ell(pos(-.046,.012,.112),[.019*k,.045*k,.013*k],0xffda73,M.light,6)
   }
 }else if(key==='holder'||key==='sling'){
   const whole=key==='sling';
   if(whole){
     twig([[0,-.255,0],[0,-.091,0],[.009,.029,0]],[.036,.042,.053],bark);
     for(const d of [-1,1]){
       const tip=[.145*d,.226,0];
       twig([[0,-.02,0],[.085*d,.081,0],[.131*d,.139,0],tip],[.047,.042,.034,.029],0xc57936);
       for(const y of [.167,.188,.207])loop([d*.139,y,0],X,Z,.033,.034,.01,0x87a845,M.wood);
       twig([tip,[d*.048,.177,.024],[0,.17,.028]],.009,0xcdd456,M.rope,5)
     }
     m.ell([0,.17,.028],[.049,.025,.014],hide,M.leather,7);
     m.ell([0,-.244,0],[.041,.022,.04],gold,M.gold,7)
   }
   const h=whole?-.112:0;
   twig([[0,h-.065,0],[0,h+.032,0],[0,h+.07,0]],[.064,.079,.086],hide,M.leather);
   loop([0,h+.04,0],X,Z,.081,.081,.011,cut,M.leather);
   for(const d of [-1,1])m.ell([0,h,.078*d],[.026,.026,.012],gold,M.gold,7)
 }else if(key==='plan'){
   // A cream roll with wooden ends and an embossed red wax seal.
   for(const d of [-1,1]){
     const v=d*.144;
     twig([[-.31,v,0],[.31,v,0]],.069,0xffde90,M.solid,10);
     twig([[-.34,v,0],[.34,v,0]],.038,bark)
   }
   m.ell([0,0,0],[.348,.197,.038],0xffe6a4,M.solid,12);
   for(const d of [-1,1]){
     twig([[0,.145,.05*d],[0,-.172,.05*d]],.019,0x9d3021,M.leather);
     m.ell([0,-.035,.059*d],[.071,.07,.021],0xb52718,M.solid,9);
     m.ell([0,-.035,.078*d],[.034,.035,.01],gold,M.gold,6)
   }
 }
 shapes.set(key,m);return m
}
export function placeKit(m,key,at,x=X,y=U,z=Z,size=1){
 m.place(shape(key),at,x,y,z,size)
}
export function holster(m,p,x,back,spine,size,swing){
 const normal=unit(add(times(x,-.75),back,.67));
 const axis=unit(add(spine,cross(normal,spine),-.25+.23*swing));
 const center=add(p,axes(x,back,spine,-.173,.138,.039),size);
 placeKit(m,'sling',center,unit(cross(axis,normal)),axis,normal,size*.81)
}
