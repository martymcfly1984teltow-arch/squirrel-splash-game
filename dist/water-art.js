// All positions here are projected pixels. Keep water independent of the
// gameplay clock so still mode, a photograph and live play share one pass.
const {sin,cos,min,max,PI,abs}=Math;
const TAU=2*PI;
const limit=x=>max(0,min(1,x));

// Reflections are drawn straight from the original atlas, never from the
// composited game canvas. Clip the source at the waterline before flipping
// so a submerged paw cannot appear above the water a second time.
export function waterMirror(c,pic,x,bottom,w,h,level,t,opacity,scale=.48,sx=0,sy=0,sw=pic?.width,sh=pic?.height){
 if(!pic||!sw||!sh||!(w>0&&h>0&&opacity>.008&&scale>0))return;
 const visible=limit(1+(level-bottom)/h);
 if(!visible)return;
 const depth=h*visible*scale,top=level+max(0,level-bottom)*scale;
 const count=depth<4?1:depth<17?3:depth<40?5:8;
 const step=depth/count,rows=sh*visible/count;
 c.save();c.translate(x,top);c.scale(1,-1);
 for(let i=0;i<count;i++){
   const k=i/count;
   const shift=w*(.008+.038*k)*sin(2.44*t+4.1*i+.031*x);
   c.globalAlpha=opacity*(1-.82*k)*(.89+.11*cos(.171*x+1.93*t+i));
   c.drawImage(pic,sx,sy+(count-i-1)*rows,sw,rows,shift-w*.5,-step*(i+1),w,step+.16)
 }
 c.restore()
}

// One bank-to-bank strip, defined by its true corners. Ambient shadow
// follows the shore; the warm, broken highlight follows the open sky.
export function waterBand(c,a,b,d,e,q,t,cave,compact=false){
 const dx=b.x-a.x,dy=b.y-a.y;
 if(abs(dx)+abs(dy)<2)return;
 const k=.129+.035*sin(2.2*q)+.021*sin(5.77*q+t*.56);
 const ex=e.x-d.x,ey=e.y-d.y;
 c.beginPath();
 c.moveTo(a.x,a.y);c.lineTo(a.x+dx*k,a.y+dy*k);
 c.lineTo(d.x+ex*k,d.y+ey*k);c.lineTo(d.x,d.y);c.closePath();
 c.moveTo(b.x,b.y);c.lineTo(b.x-dx*k,b.y-dy*k);
 c.lineTo(e.x-ex*k,e.y-ey*k);c.lineTo(e.x,e.y);c.closePath();
 c.fillStyle=cave?'#05102d65':'#052f3446';c.fill();
 const key=sin(11.9*q+t*1.17);
 const v=.51+.116*sin(q*1.26+t*.32)+.064*key;
 const x=a.x+v*dx,y=a.y+v*dy,len=.04+.039*key;
 c.beginPath();
 c.moveTo(x,y);c.lineTo(x+dx*len,y+dy*len);
 if(!compact){
   const f=.24+.57*(.5+.5*cos(q*58.1+.71*t));
   c.moveTo(a.x+dx*f,a.y+dy*f);c.lineTo(a.x+dx*(f+.023),a.y+dy*(f+.023))
 }
 c.strokeStyle=cave?'#96dcff57':key>.57?'#fffbd49a':'#d6f6ed56';
 c.lineWidth=max(.62,.010*a.u);c.stroke()
}

// Paired capillary crests: a dark trough immediately behind a narrow lip.
// The scale parameter is a projected metre, not a canvas-size multiplier.
export function waterTrail(c,x,y,u,t,speed,cave=false,front=true){
 if(u<3)return;
 const power=limit(speed);
 c.save();c.translate(x,y);c.lineCap='round';
 for(let i=0;i<3;i++){
   const f=(t*(.61+.28*power)+i/3)%1;
   const alpha=(1-f)*(.39+.61*power);
   const r=(.32+(.41+.42*power)*f)*u,ry=r*.22;
   const z=(.04+.26*power*f)*u;
   const start=front?.061*PI:1.04*PI,stop=start+PI*.87;
   c.globalAlpha=alpha;
   c.lineWidth=max(1,.033*u);c.strokeStyle='#092f4390';
   c.beginPath();c.ellipse(0,z+.017*u,r,ry,0,start,stop);c.stroke();
   c.strokeStyle=cave?'#b9efff':'#eafff8';c.lineWidth=max(.74,.013*u);
   c.beginPath();c.ellipse(0,z,r,ry,0,start,stop);c.stroke()
 }
 if(front&&power>.08){
   c.fillStyle=cave?'#b9edff':'#ebfffc';
   c.globalAlpha=.76*power;
   c.beginPath();
   for(let j=0;j<12;j++){
     const a=(t*1.32+.618*j)%1,side=j%2?1:-1;
     const r=(.005+.012*(1-a))*u;
     const xx=u*side*(.29+.17*a+.069*sin(j*6.92+t*4));
     const yy=u*(.056+.12*a-.264*power*a*(1-a)+.034*sin(j*3.1));
     c.moveTo(xx+r,yy);c.arc(xx,yy,r,0,TAU)
   }
   c.fill()
 }
 c.restore()
}

export function riverSky(c,img,w,h,yaw,t,blend){
 const pic=img.brook;
 if(!pic||blend<=0)return;
 const k=max(w/pic.width,h/pic.height)*1.12;
 const x=(w-pic.width*k)*(.5+.21*sin(yaw));
 c.save();c.globalAlpha=blend;
 c.drawImage(pic,x,-.093*h,k*pic.width,k*pic.height);
 const light=c.createLinearGradient(0,.035*h,0,.54*h);
 light.addColorStop(0,'#ffe6b31d');light.addColorStop(.59,'#d7e9c230');
 light.addColorStop(1,'#0e404600');
 c.fillStyle=light;c.fillRect(0,0,w,.54*h);
 c.fillStyle='#ffface9c';c.beginPath();
 for(let i=1;i<=13;i++){
   const dx=w*(.49+.43*sin(i*7.82)+.016*cos(t*.62+i));
   const dy=h*(.173+.14*cos(i*27.8)+.017*sin(t*.71+i*4));
   const r=h*(.00064+.00069*sin(i*2.7+t)**2);
   c.moveTo(dx+r,dy);c.arc(dx,dy,r,0,TAU)
 }
 c.fill();c.restore()
}
