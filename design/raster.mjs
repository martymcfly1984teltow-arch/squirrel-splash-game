// Software z-buffer for the 3D squirrel's Canvas projections. Offline only.
import {createRequire} from 'node:module';
import {MAT,COPPER,rgb as colour} from '../dist/mesh.js';
const {createCanvas,loadImage}=createRequire(import.meta.url)('@napi-rs/canvas');
// Sample the same reference material as the live WebGL shader. The
// standalone Canvas game receives only finished views of the moving rig.
const source=await loadImage('dist/assets/sammy.jpeg');
const size=source.width,material=createCanvas(size,size).getContext('2d');
material.drawImage(source,0,0);
const samples=material.getImageData(0,0,size,size).data;
// Use the very same repeating field of locks as the GPU. Sample a
// smaller copy for fast poses, so individual hairs do not strobe.
const tile=await loadImage('dist/assets/fell-v41.webp');
function napField(n){
 const ctx=createCanvas(n,n).getContext('2d');
 ctx.imageSmoothingQuality='high';
 ctx.drawImage(tile,0,0,n,n);
 const data=ctx.getImageData(0,0,n,n).data;
 const shade=new Float32Array(n*n);
 for(let i=0;i<shade.length;i++)shade[i]=(data[4*i]-128)/255;
 return (x,y)=>shade[(Math.floor(x*n)&(n-1))+n*(Math.floor(y*n)&(n-1))]
}
const texture=napField(512),mini=napField(128);
// Match the mapped fur in the live shader. Never recolour the pupils,
// inner ears, pale throat or the leather trim.
const copper=colour(COPPER),coatSamples=samples.slice();
for(let i=0;i<samples.length;i+=4){
 const t=Math.max(0,Math.min(1,((samples[i]-samples[i+1])/255-.15)/.17));
 const weight=.46*t*t*(3-2*t);
 for(let c=1;c<3;c++)
   coatSamples[i+c]=samples[i+c]+weight*(samples[i]*copper[c]/copper[0]-samples[i+c])
}
function ramp(a,b,x){
 const u=Math.min(1,Math.max(0,(x-a)/(b-a)));
 return u*u*(3-2*u)
}
// Precompute the same clean patch as light.js. This keeps painted
// whiskers out of all the small views, even between two blink frames.
const creamGain=[.892,1.103,1.29],warmth=[.217,.203,.184],base=[.923,.875,.84];
for(let y=558;y<=780;y++)for(let x=508;x<=842;x++){
 const i=4*(x+y*size),pad=ramp(508,602,x)*ramp(558,603,y);
 const wave=5.1*Math.sin(x*.131+y*.045)+3.6*Math.sin(x*.38+y*.16);
 const milk=ramp(590,653,y+.083*(x-620)+wave);
 const amount=Math.min(1,milk+.65*ramp(651,821,x)*ramp(567,626,y));
 const q=4*(Math.floor(465+.53*(x-523))+size*Math.floor(689+.37*(y-566)));
 for(let c=0;c<3;c++){
   const cream=samples[q+c]*creamGain[c]+255*warmth[c];
   const clean=(1-amount)*255*copper[c]*base[c]+amount*cream;
   coatSamples[i+c]+=(clean-coatSamples[i+c])*pad
 }
}
// Short, tapered strands curve down under the cheek. Precompute them
// in the same texture coordinates as the live shader once per bake.
function strand(x,y){
 const lane=Math.floor(x),height=y+.495*Math.sin(lane*13.692);
 const t=height-Math.floor(height),seed=Math.sin(lane*41.26+Math.floor(height)*21.42);
 const d=x-lane-.5-seed*(.136+.29*t*(1-t));
 const shine=1-ramp(.01,.27-.12*t,Math.abs(d));
 const valley=1-ramp(.1,.38,Math.abs(d+.187));
 return 4*t*(1-t)*((.83+.41*seed)*shine-.48*valley)
}
for(let y=315;y<781;y++)for(let x=416;x<844;x++){
 const i=4*(x+y*size),cheek=ramp(530,610,y);
 const crown=x-.48*y+.00072*(x-670)**2+1.6*Math.sin(x*.067+y*.046);
 const fan=y+.16*x+.00094*(x-560)**2+2.6*Math.sin(y*.103-.033*x);
 const nap=(1-cheek)*strand(crown/4.1,y/20)+cheek*strand(fan/3.8,x/26);
 const down=strand(((1-cheek)*crown+cheek*fan)/2.56+.43,((1-cheek)*y+cheek*x)/16+1.71);
 const lip=ramp(671,712,y)*(1-ramp(712,742,y))*ramp(702,792,x);
 const hair=(1-cheek)*texture(crown/604,y/918)+cheek*texture(fan/578,x/750);
 const shade=.96+.04*cheek-.143*lip-.093*ramp(718,781,y)+hair*(.86-.31*cheek);
 for(let c=0;c<3;c++)coatSamples[i+c]=shade*(coatSamples[i+c]+(37-6*c)*nap+(24-4*c)*down)
}
// A field of long locks with short, finer strands above them. Build
// the chart once per bake and keep the sweep periodic around the
// circumference. The two hair layers travel with the same UVs as the
// real guard hairs, even during a sprint or a turn around a tree.
const locks=new Float32Array(1024*256);
for(let y=0;y<256;y++)for(let x=0;x<1024;x++){
 const u=x/1024,v=y/255,a=u*Math.PI*2;
 const drift=.031*Math.sin(6.6*v)+.013*Math.sin(7*a-6*v+.7*Math.sin(12*v));
 const sweep=u+drift+.0027*Math.sin(22*a+14*v);
 const ridge=.052*Math.cos(10*Math.PI*sweep+4*v);
 const main=texture(sweep,-.69*v),fine=texture(2*sweep+.008*Math.sin(12*v),-1.42*v+.34);
 locks[y*1024+x]=ridge+.84*main+.79*fine
}
for(let y=388;y<=801;y++)for(let x=24;x<=214;x++){
 const i=4*(x+y*size),gain=1-.19*ramp(.57,.98,coatSamples[i]/255);
 for(let c=0;c<3;c++)coatSamples[i+c]*=gain
}
const eyes=samples.slice();
for(let y=451;y<574;y++)for(let x=527;x<672;x++){
 const glint=Math.exp(-(((x-607)/3.4)**2+((y-489)/2.9)**2));
 const fleck=Math.exp(-((x-591)**2+(y-496)**2)*.117);
 const i=4*(x+size*y),r=Math.hypot((x-614)/41,(y-507)/42);
 const spoke=Math.sin(43*Math.atan2(y-508,x-602)+Math.hypot(x-602,y-508)*.17);
 const amber=ramp(.36,.64,r)*(1-ramp(.81,1.06,r))*ramp(491,535,y)*ramp(16,79,samples[i])*(.87+.31*spoke);
 const focus=.85-.44*(1-ramp(.54,.82,Math.hypot((x-609)/42,(y-507)/43)));
 for(let c=0;c<3;c++)eyes[i+c]*=focus;
 eyes[i]+=glint*223+fleck*87+amber*40;
 eyes[i+1]+=glint*242+fleck*106+amber*20;
 eyes[i+2]+=glint*207+fleck*126+amber*4
}
function pigment(x,y,kind){
 if(kind===MAT.cheek){
   const dx=x-593,dy=y-510;
   const d=Math.sqrt((dx/77)**2+(dy/60)**2);
   if(d<1){x=593+dx/Math.max(.005,d);y=510+dy/Math.max(.005,d)}
 }
 if(kind===MAT.plume){
   x=25+188*Math.abs((x*2%1)*2-1);
   y=389+411*Math.abs((y*.76%1)*2-1)
 }
 return 4*(Math.floor(x)+size*Math.floor(y))
}
export function raster(clip,scale=3){
const {width:w,height:h,cx,cy}=clip;
const field=clip.portrait?texture:mini;
const W=w*scale,H=h*scale,raw=createCanvas(W,H),ctx=raw.getContext('2d');
const resolved=createCanvas(w,h),small=resolved.getContext('2d'), pixels=small.createImageData(w,h);
const depth=new Float32Array(W*H),rgba=ctx.createImageData(W,H);
const {floor,ceil,max,min}=Math;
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
   const diff=max(0,-.53*nx+.68*ny+.51*nz);
   const mapped=mat===MAT.cheek||mat===MAT.coat||mat===MAT.plume;
   const hair=mat===MAT.hair||mat===MAT.fur||mapped;
   const rim=hair?max(0,.76*nx+.53*ny-.26*nz)**3:0;
   const ao=.69+.31*min(1,max(0,src[k+1]*4.3));
   const tip=mat===MAT.hair?src[k+10]:0;
   const fringe=hair?ramp(.15,.93,1-Math.abs(nz))*ramp(-.74,.23,ny)*(.164+.301*tip):0;
   const light=mat===MAT.eye?.989:mapped?ao*(.824+.248*diff+.082*ny+.23*rim):mat===MAT.light?1:
     hair?ao*(.733+.325*diff+.073*ny+.197*rim+.043*tip):ao*(.65+.54*diff+.125*ny+.28*rim);
   const spec=max(0,-.26*nx+.27*ny+.92*nz);
   const shine=mat===MAT.gloss?77*spec**32:mat===MAT.eye?23*spec**27:
     mat===MAT.gold?146*spec**10:mat===MAT.leather?42*spec**12:hair?13*spec**6:0;
   for(let c=0;c<3;c++){
     const value=src[k+6+c]*light*(c===0?269:c===1?252:240)+shine+
       (rim*(1+.263*tip)+fringe*(1+.48*tip))*(c===0?152:c===1?96:43);
     vx[j+3+c]=mapped||mat===MAT.eye||value<218?value:218+37*(value-218)/(value-181)
   }
 }
 // Orthographic z-buffer. Supersample the tufts, eyelids and whiskers
 // before resolving a frame with transparent surroundings.
 // In portraits, draw all skin sections before the outer layer. A long
 // tip often overlaps the next tail ring in the index buffer.
 for(let pass=0;pass<(clip.portrait?2:1);pass++)for(let i=0;i<model.count;i+=3){
   const a=model.i[i]*6,b=model.i[i+1]*6,c=model.i[i+2]*6;
   const kind=src[a*2+11],sample=kind===MAT.cheek||kind===MAT.coat||kind===MAT.plume||kind===MAT.eye;
   if(clip.portrait&&(kind===MAT.hair)!==(pass===1))continue;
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
     const below=depth[p];
     let strand=1;
     if(kind===MAT.hair&&src[a*2+9]>1.5){
       // Match the narrow, uneven gaps and the individual tapered ends
       // of a wisp in light.js, before writing any depth.
       const h=t*src[a*2+9]+v*src[b*2+9]+u*src[c*2+9]-2.5;
       const f=t*src[a*2+10]+v*src[b*2+10]+u*src[c*2+10];
       if(clip.portrait){
         const q=7*h+.48*Math.sin(4.1*f+4*h)+.41*f,lane=floor(q+.5);
         const curve=.15*Math.sin(lane*18.15+4*f);
         const edge=(.205-.128*f+.035*Math.sin(lane*13.7))*
           (1-ramp(.41,.94,f+.42*Math.abs(h)+.16*Math.sin(8*lane)));
         if(Math.abs(q-lane+curve)>=edge)continue;
         strand=.965+.119*Math.cos(19.2*lane)
       }else if(Math.abs(h)>.096*(1-.71*f))continue
     }
     depth[p]=z;
     if(sample){
       const su=t*src[a*2+9]+v*src[b*2+9]+u*src[c*2+9];
       const sv=t*src[a*2+10]+v*src[b*2+10]+u*src[c*2+10];
       const idx=pigment(su,sv,kind);
       const map=kind===MAT.cheek||kind===MAT.plume?coatSamples:kind===MAT.eye?eyes:samples;
       let sheen=1;
       if(kind===MAT.plume){
         const fibre=locks[floor(sv*255+.5)*1024+(floor(su*1024)&1023)];
         sheen=.967+(clip.portrait?1:.56)*fibre
       }
       for(let k=3;k<6;k++){
         const value=sheen*(t*vx[a+k]+v*vx[b+k]+u*vx[c+k])*map[idx+k-3]/255;
         rgb[p*4+k-3]=value<218?value:218+37*(value-218)/(value-181)
       }
       rgb[p*4+3]=255;continue
     }
     let fibre=strand,bowl=0,ear=0,inner=0;
     // Keep the peach ear cup visible in small running poses as well.
     if(clip.portrait||kind===MAT.fur){
       const mat=src[a*2+11];
       if(mat===MAT.fur||mat===MAT.hair||mat===MAT.leather){
         const s=t*src[a*2+9]+v*src[b*2+9]+u*src[c*2+9];
         const f=t*src[a*2+10]+v*src[b*2+10]+u*src[c*2+10];
         const grain=s*(mat===MAT.hair?12:934)+4*Math.sin(f*13)+f*17;
         if(mat===MAT.fur){
           const back=s>=1.75&&s<=3.25,angle=s*Math.PI*2;
           const lay=s+.017*Math.sin(2*angle+4.8*f)+.0047*Math.sin(7*angle-6*f);
           const along=back?f:-f;
           const broad=field(lay,along*(back?.96:.63));
           const thin=field(2*lay+.012*Math.sin(angle+4*f),along*1.68+.171);
           const pale=ramp(.48,.82,src[a*2+8]);
           fibre=.936+(.86*broad+.59*thin)*(1-.49*pale);
           if(s>3.5){
             const a=(s-4)*Math.PI*2,u=Math.cos(a);
             bowl=.897*ramp(.19,.71,Math.sin(a))*ramp(.069,.26,f)*(1-ramp(.731,.929,f));
             ear=4*(floor(444+63*u*(.42+.58*Math.sin(Math.PI*f)))+size*floor(477-372*f));
             inner=ramp(.43,.754,Math.abs(u))
           }
         }else if(mat===MAT.leather){
           const px=151+floor(57*Math.abs(((s*1.7)%1)*2-1));
           const py=1040+floor(59*Math.abs((f*12-floor(f*12))*2-1));
           fibre=.56+samples[(px+size*py)*4]*.0036;
           const edge=Math.min(s,1-s),at=edge < -f?f*12:s*21;
           if(f<0&&Math.abs(Math.min(edge,-f)-.069)<.017&&Math.abs(at-floor(at)-.5)<.29)fibre+=.75
         }else fibre+=.061*Math.sin(grain)+.04*Math.sin(grain*2.013+f*21);
         if(mat===MAT.leather&&f>2&&Math.abs(Math.min(s,1-s)-.15)<.043&&(f*82)%1<.61)fibre+=.69
       }
     }
     // Close guard hairs let some of the underlying fur show through.
     // Never blend across the silhouette or onto a different body part.
     const transmit=kind===MAT.hair&&z-below<.124?.415:0;
     for(let k=3;k<6;k++){
       let value=fibre*(t*vx[a+k]+v*vx[b+k]+u*vx[c+k]);
       if(bowl)value+=(samples[ear+k-3]+(92-14*k)*inner-value)*bowl;
       rgb[p*4+k-3]=value+(rgb[p*4+k-3]-value)*transmit
     }
     rgb[p*4+3]=255
   }
 }
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   let red=0,green=0,blue=0,n=0;
   for(let j=0;j<scale;j++)for(let i=0;i<scale;i++){
     const l=((y*scale+j)*W+x*scale+i)*4;
     if(!rgb[l+3])continue;
     let shadow=1;
     if(clip.portrait){
       // Short-range occlusion where paws, leather and fur meet.
       const q=l/4;
       for(const off of [-7,7,-W*8,W*8,-W*19-9,W*19+9]){
         const delta=depth[q+off]-depth[q];
         if(delta>.017&&delta<.35)shadow-=.054*min(1,(delta-.017)*22)
       }
     }
     n++;red+=rgb[l]*shadow;green+=rgb[l+1]*shadow;blue+=rgb[l+2]*shadow
   }
   const pos=(y*w+x)*4;
   pixels.data[pos]=red/(n||1);pixels.data[pos+1]=green/(n||1);
   pixels.data[pos+2]=blue/(n||1);pixels.data[pos+3]=255*n/(scale*scale)
 }
 small.putImageData(pixels,0,0);
 return resolved
}
return {draw,depth,scale,W,H,pixels};
}
