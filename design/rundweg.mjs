// Polar UVs for the ground under the Canvas camera. One seamless texture
// replaces hundreds of radial slices per frame on low-memory phones.
import {createRequire} from 'node:module';
import {writeFileSync} from 'node:fs';
import {HOME_WIDTH,HOME_RADIUS,exits,smooth,TAU} from '../dist/trail.js';
const {createCanvas,loadImage}=createRequire(import.meta.url)('@napi-rs/canvas');
const {sin,cos,hypot,atan2,abs,min,max}=Math;
const N=1392,w=1024,metres=11;
const ground=createCanvas(N,N),ctx=ground.getContext('2d'),out=ctx.createImageData(N,N);
const c=createCanvas(w,w).getContext('2d');
c.drawImage(await loadImage('dist/assets/trail.webp'),0,0,w,w);
const pix=c.getImageData(0,0,w,w).data;
const mirror=t=>1-abs((((t%2)+2)%2)-1);
const sample=(u,v)=>4*(Math.floor((w-1)*mirror(u))+w*Math.floor((w-1)*mirror(v)));
for(let y=0;y<N;y++)for(let x=0;x<N;x++){
 const a=(x/N-.5)*metres*2,b=(y/N-.5)*metres*2;
 const d=hypot(a,b),t=atan2(-a,b),i=4*(y*N+x);
 const offset=(d-HOME_RADIUS)/HOME_WIDTH+.014*sin(8*t)+.012*cos(d*8+t*4);
 const k=sample(.5+offset*.98,8*t/TAU),loam=sample(.133*mirror(a*.68),b*.24);
 const shade=.86+.071*cos(a*3+b*2)+.066*cos(b*5-a*.55)+.05*sin(a+b*7);
 const blend=smooth((abs(offset)-.37)/.17);
 let l=0,rim=0;
 for(const {z} of exits.concat([{z:0}])){
   const angle=t-z/HOME_RADIUS,across=d*sin(angle),outward=d*cos(angle);
   const v=smooth((outward-5.8)/1.2)*smooth((1.68-abs(across))/.69);
   if(v>rim){rim=v;l=sample(.5+across*.32,outward*.23)}
 }
 for(let j=0;j<3;j++){
   const earth=pix[k+j]*(1-blend)+pix[loam+j]*blend*.71;
   out.data[i+j]=shade*(earth*(1-rim)+pix[l+j]*rim)
 }
 out.data[i+3]=255*smooth((metres-d)/2)
}
ctx.putImageData(out,0,0);
writeFileSync('dist/assets/rundweg.webp',ground.toBuffer('image/webp',85));
