import {plan,jumpPoint,spanX,smooth,clamp} from './trail.js';

// Mint chevrons stop at the springboard. Only the golden dots span
// open air. Keep the near stretch clear of Sammy and his tail.
export function runGuide(ctx,feet,tip,scale=1){
 if(!feet||!tip)return;
 const dx=tip.x-feet.x,dy=tip.y-feet.y,distance=Math.hypot(dx,dy)/scale;
 if(distance<=48)return;
 ctx.save();
 ctx.globalAlpha*=smooth((distance-48)/52);
 ctx.translate(tip.x,tip.y);ctx.rotate(Math.atan2(dy,dx));ctx.scale(scale,scale);
 ctx.lineCap=ctx.lineJoin='round';
 ctx.beginPath();
 for(let x=0;x<distance-45;x+=19){
   const w=x?3.7:6;
   ctx.moveTo(-x-w,-w);ctx.lineTo(-x,0);ctx.lineTo(-x-w,w)
 }
 ctx.strokeStyle='#102720ed';ctx.lineWidth=5;ctx.stroke();
 ctx.strokeStyle='#9bffdd';ctx.lineWidth=2.5;ctx.stroke();
 ctx.restore()
}

// Project the same path in the 3D forest and the lightweight canvas view.
// All distances below are in CSS pixels, even on a high-density screen.
export function jumpGuide(ctx,s,w,h,project,scale=1){
 if(s.dragAim?.cancel||s.photo)return;
 const b=s.charging?plan(s):s.bound||s.vault;
 if(!b||(!s.charging&&(!b.aimed||b.t>=.78)))return;
 const sample=t=>{
   const {x,z,h}=jumpPoint(b,t);
   // After the pond, x is local to the winding path under the bridge.
   return project(x+(s.bridge&&!b.board?spanX(z):0),z,h)
 };
 const dest=sample(1);
 if(!dest)return;
 const special=!!(b.roof||b.oak||b.opening||b.board);
 const short=!special&&b.range<.4;
 const color=short?'#ff9572':special?'#9cffe0':'#ffdf86',dark='#271c13df';
 const r=clamp(w/scale*.05,15,20)*scale;
 const tau=2*Math.PI;
 ctx.save();
 ctx.globalAlpha=s.charging?1:smooth((.78-b.t)/.46);
 ctx.lineCap=ctx.lineJoin='round';
 if(s.charging&&!short){
   ctx.strokeStyle=dark;ctx.lineWidth=2.2*scale;ctx.fillStyle=color;
   let last=dest;
   for(let j=47;j>=4;j--){
     const q=sample(j/48);
     if(!q||Math.hypot(q.x-last.x,q.y-last.y)<11*scale||
        Math.hypot(q.x-dest.x,q.y-dest.y)<r+4*scale)continue;
     ctx.beginPath();ctx.arc(q.x,q.y,2.4*scale,0,tau);ctx.stroke();ctx.fill();
     last=q
   }
 }
 // Use a pointer instead of placing a false landing on the visible edge.
 const x=clamp(dest.x,r+5*scale,w-r-5*scale),y=clamp(dest.y,.18*h,.75*h);
 ctx.translate(x,y);
 ctx.beginPath();
 const off=x!==dest.x||y!==dest.y;
 if(off){
   ctx.rotate(Math.atan2(dest.y-y,dest.x-x));
   ctx.moveTo(-.39*r,-.51*r);ctx.lineTo(.18*r,0);ctx.lineTo(-.39*r,.51*r)
 }else if(short){
   const a=r*.34;
   ctx.moveTo(-a,-a);ctx.lineTo(a,a);ctx.moveTo(-a,a);ctx.lineTo(a,-a)
 }else{
   ctx.ellipse(0,0,r,r*(b.oak?.86:.43),0,0,tau);
   ctx.fillStyle=special?'#59ffb548':'#f8a42f59';ctx.fill()
 }
 ctx.strokeStyle=dark;ctx.lineWidth=5*scale;ctx.stroke();
 ctx.strokeStyle=color;ctx.lineWidth=2.5*scale;ctx.stroke();
 if(!off&&!short){
   ctx.beginPath();ctx.arc(0,0,3.2*scale,0,tau);
   ctx.fillStyle='#fffae4';ctx.fill()
 }
 ctx.restore()
}
