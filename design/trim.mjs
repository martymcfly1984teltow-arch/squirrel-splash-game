// Trim transparent borders in the build. Keep each clip's original camera
// pivot and scale. Leave two empty pixels on every side for linear sampling.
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {writeFileSync,readdirSync,unlinkSync} from 'node:fs';
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');
export function pages(prefix,width,height,columns,rows,quality){
 const cells=[],sheets=[],frames=[];
 const tmp=createCanvas(width,height),paint=tmp.getContext('2d');
 function push(source,...anchor){
   paint.clearRect(0,0,width,height);
   paint.drawImage(source,0,0,width,height);
   const img=paint.getImageData(0,0,width,height);
   let l=width,r=0,t=height,b=0;
   for(let y=0;y<height;y++)for(let x=0;x<width;x++){
     if(!img.data[4*(y*width+x)+3])continue;
     l=Math.min(l,x);r=Math.max(r,x+1);t=Math.min(t,y);b=Math.max(b,y+1)
   }
   if(l>=r||t>=b)throw Error('Empty pose '+prefix);
   cells.push({img,l,t,w:r-l,h:b-t,anchor});
   if(cells.length===rows*columns)flush()
 }
 function flush(){
   if(!cells.length)return;
   // Put similar-height poses in the same row. The original time index
   // remains the only index the controller sees.
   const order=cells.slice().sort((a,b)=>a.h-b.h);
   let W=0,H=0;
   for(let i=0;i<order.length;i+=columns){
     const row=order.slice(i,i+columns);let x=2;
     for(const c of row){c.x=x;c.y=H+2;x+=c.w+4}
     W=Math.max(W,x-2);H+=row.at(-1).h+4
   }
   if(W>2048||H>2048)throw Error('Atlas too large '+prefix+' '+W+'x'+H);
   const sheet=createCanvas(W,H),ctx=sheet.getContext('2d');
   for(const {img,l,t,w,h,anchor,x,y} of cells){
     ctx.putImageData(img,x-l,y-t,l,t,w,h);
     frames.push([sheets.length,x,y,...anchor,l,t,w,h])
   }
   let data,q=quality;
   do{data=sheet.toBuffer('image/webp',q);q-=4}while(data.length>=795000&&q>=69);
   if(data.length>=800000)throw Error('Oversized page '+prefix);
   const hash=createHash('sha256').update(data).digest('hex').slice(0,12);
   const key=prefix+'-'+sheets.length+'-'+hash+'.webp';
   writeFileSync('dist/'+key,data);sheets.push([key,W,H]);
   console.log(key,W,H,data.length);
   cells.length=0
 }
 function finish(){
   flush();
   const names=new Set(sheets.map(s=>s[0]));
   const pattern=new RegExp('^'+prefix+'-[0-9]+(?:-[a-f0-9]{12})?\\.webp$');
   for(const f of readdirSync('dist'))if(pattern.test(f)&&!names.has(f))unlinkSync('dist/'+f);
   return {sheets,frames}
 }
 return {push,finish}
}
