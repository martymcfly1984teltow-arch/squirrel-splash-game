// Bake the animated WebGL rig for Canvas devices. Run from the project root
// with node design/reaktionen.mjs. Nothing in this file runs on a phone.
import {createRequire} from 'node:module';
import {writeFileSync} from 'node:fs';
import {sammy} from '../dist/animal.js';
import {Mesh,MAT} from '../dist/mesh.js';
import {visitor,create} from '../dist/trail.js';
import {GROOM,reactions} from '../dist/reactions.js';
import {clip} from '../dist/atlas.js';
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');
const {width:w,height:h,cx,cy,cols,rows,steps}=clip;
const scale=3,W=w*scale,H=h*scale,raw=createCanvas(W,H),ctx=raw.getContext('2d');
const resolved=createCanvas(w,h),small=resolved.getContext('2d'), pixels=small.createImageData(w,h);
const mesh=new Mesh(52000),depth=new Float32Array(W*H),rgba=ctx.createImageData(W,H);
const {floor,ceil,max,min,cos,sin}=Math;
const vx=new Float32Array(70000*6);
function draw(model){
 const rgb=rgba.data;
 depth.fill(-Infinity);rgb.fill(0);
 const src=model.v;
 for(let i=0,k=0;i<model.n;i++,k+=12){
   const j=i*6;
   const nz=src[k+5],nx=src[k+3],ny=src[k+4],mat=src[k+11];
   vx[j]=(cx+src[k]*clip.size)*scale;
   vx[j+1]=(cy-(src[k+1]-.08*src[k+2])*clip.size)*scale;
   vx[j+2]=src[k+2]+.08*src[k+1];
   const diff=max(0,-.42*nx+.73*ny+.54*nz);
   const hair=mat===MAT.hair||mat===MAT.fur;
   const rim=hair?max(0,.82*nx+.51*ny-.43*nz)**3:0;
   const ao=.76+.24*min(1,max(0,src[k+1]*4));
   const light=mat===MAT.light?1:ao*(.72+.65*diff+.13*ny+.36*rim);
   const shine=mat===MAT.gloss||mat===MAT.eye?93*max(0,-.26*nx+.27*ny+.92*nz)**32:0;
   for(let c=0;c<3;c++){
     vx[j+3+c]=src[k+6+c]*light*(c===0?267:255)+shine+rim*(c===0?92:58)
   }
 }
 // Orthographic z-buffer. Supersample the tufts, eyelids and whiskers
 // before resolving a frame with transparent surroundings.
 for(let i=0;i<model.count;i+=3){
   const a=model.i[i]*6,b=model.i[i+1]*6,c=model.i[i+2]*6;
   const x0=vx[a],y0=vx[a+1],x1=vx[b],y1=vx[b+1],x2=vx[c],y2=vx[c+1];
   const dx1=x1-x0,dy1=y1-y0,dx2=x2-x0,dy2=y2-y0;
   const d=dx1*dy2-dx2*dy1;if(Math.abs(d)<.00001)continue;
   const l=max(0,ceil(min(x0,x1,x2))),r=min(W-1,floor(max(x0,x1,x2)));
   const top=max(0,ceil(min(y0,y1,y2))),bottom=min(H-1,floor(max(y0,y1,y2)));
   for(let y=top;y<=bottom;y++)for(let x=l;x<=r;x++){
     const v=((x-x0)*dy2-(y-y0)*dx2)/d,u=((y-y0)*dx1-(x-x0)*dy1)/d;
     if(v<0||u<0||u+v>1)continue;
     const t=1-v-u,z=t*vx[a+2]+v*vx[b+2]+u*vx[c+2],p=y*W+x;
     if(depth[p]>=z)continue;
     depth[p]=z;
     for(let k=3;k<6;k++)rgb[p*4+k-3]=t*vx[a+k]+v*vx[b+k]+u*vx[c+k];
     rgb[p*4+3]=255
   }
 }
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   let red=0,green=0,blue=0,n=0;
   for(let j=0;j<scale;j++)for(let i=0;i<scale;i++){
     const l=((y*scale+j)*W+x*scale+i)*4;
     if(!rgb[l+3])continue;
     n++;red+=rgb[l];green+=rgb[l+1];blue+=rgb[l+2]
   }
   const pos=(y*w+x)*4;
   pixels.data[pos]=red/(n||1);pixels.data[pos+1]=green/(n||1);
   pixels.data[pos+2]=blue/(n||1);pixels.data[pos+3]=255*n/(scale*scale)
 }
 small.putImageData(pixels,0,0);
 return resolved
}
const s=visitor(create());s.portrait=true;
const sheet=createCanvas(w*cols,h*rows),out=sheet.getContext('2d');
out.imageSmoothingQuality='high';
const ids=Object.keys(reactions);
function frame(id,t){
 const angle=({listen:2.43,reach:2.67,wash:2.33,wink:2.96,peek:2.93,warm:2.71,yawn:2.48,sneeze:2.41,wave:3.26,brush:2.88,stretch:2.24,pack:2.02,bow:2.53,startle:2.8,no:3.01,watch:2.95,cuddle:2.56,joy:2.87})[id]||2.1;
 const pose={origin:[0,0,0],x:[cos(angle),0,sin(angle)],y:[0,1,0],z:[sin(angle),0,-cos(angle)],
   tree:0,air:0,angle:0,load:0,scale:1,arcTime:-1,pivot:0};
 s.gesture={id,side:1};s.groom=GROOM-t;s.time=t+1.6;
 sammy(mesh.clear(),s,pose,true);
 return draw(mesh)
}
if(process.argv[2]==='--inspect'){
 const inspect=ids.slice(Number(process.argv[3]||0));
 const strip=createCanvas(5*w,inspect.length*h),sk=strip.getContext('2d');
 sk.fillStyle='#213831';sk.fillRect(0,0,strip.width,strip.height);
 sk.imageSmoothingQuality='high';
 for(const [row,id] of inspect.entries())for(const [col,t] of [.36,.67,.91,1.35,1.72].entries()){
   sk.drawImage(frame(id,t),col*w,row*h,w,h)
 }
 writeFileSync('design/reaktionen.png',strip.toBuffer('image/png'))
}else{
 let page=0,index=0;
 for(const id of ids)for(let f=0;f<steps;f++){
   const t=.16+f*(GROOM-.28)/(steps-1);
   const image=frame(id,t);
   for(let i=0;i<depth.length;i++)if(depth[i]>-Infinity&&
       (i%W<scale||i%W>=W-scale||i<W*scale||i>=W*(H-scale)))throw Error('Clipped '+id+' '+f);
   out.drawImage(image,(index%cols)*w,floor(index/cols)*h,w,h);
   if(++index===cols*rows){
     const key='dist/wild-'+(4+page++)+'.webp';
     writeFileSync(key,sheet.toBuffer('image/webp',86));
     index=0;out.clearRect(0,0,sheet.width,sheet.height)
   }
 }
 if(index){
   const last=createCanvas(w*cols,ceil(index/cols)*h);
   last.getContext('2d').drawImage(sheet,0,0);
   writeFileSync('dist/wild-'+(4+page)+'.webp',last.toBuffer('image/webp',86))
 }
}
