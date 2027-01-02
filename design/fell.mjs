// Bake a single tile of overlapping squirrel hairs. Both the live
// shader and the small Canvas poses follow this same growth pattern.
// Run from the repository root with node design/fell.mjs.
import {createRequire} from 'node:module';
import {writeFileSync} from 'node:fs';
import {random,TAU} from '../dist/mesh.js';
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');
const {sin,cos,min,max,floor}=Math;
const r=random(71683),size=512,last=size-1;
const paper=createCanvas(size,size),ctx=paper.getContext('2d');
const height=new Float32Array(size*size);
// Each curl has a dark valley and a lit shoulder. The finer fibres
// share the flow of the lock but start and finish at different heights.
function layer(count,width,length,contrast,flyaway){
 for(let i=0;i<count;i++){
   const x=r()*size,y=r()*size;
   const a=TAU*x/size,b=TAU*y/size;
   const fall=.18*sin(5*a+2*b)+.11*cos(9*a-3*b)+.074*sin(4*b-4*a);
   const lean=fall+flyaway*(r()-.5),bend=.09*sin(7*a-5*b)+.082*(r()-.5);
   const span=length*(.55+.81*r()),breadth=width*(.72+.57*r());
   const tone=r()-.51;
   for(let j=0;j<span;j++){
     const t=j/span,hump=4*t*(1-t),centre=x+span*(lean*t+bend*hump);
     const half=.52+breadth*(1-t*t),row=(floor(y+j)&last)*size;
     const l=floor(centre-half),h=floor(centre+half);
     for(let q=l;q<=h;q++){
       const u=(q+.5-centre)/half;
       if(u<=-1||u>=1)continue;
       const k=row+(q&last),alpha=hump*(1-u*u);
       const barb=max(0,1-2.4*Math.abs(u+.29));
       const light=contrast*(tone+.59*barb+.37*t-.41-.39*u);
       height[k]+=(light-height[k]*.56)*alpha
     }
   }
 }
}
layer(1240,14,92,46,.084);
layer(6400,3.8,53,66,.147);
layer(13600,1.3,36,81,.23);
layer(3600,.66,63,102,.37);
const image=ctx.createImageData(size,size);
const mean=height.reduce((sum,h)=>sum+h,0)/height.length;
for(let i=0;i<height.length;i++){
 const shade=128+1.32*(height[i]-mean);
 image.data.fill(shade,4*i,4*i+3);image.data[4*i+3]=255
}
ctx.putImageData(image,0,0);
writeFileSync('dist/assets/fell-v41.webp',paper.toBuffer('image/webp',91));
