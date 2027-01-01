// Static forest only. Position remains in world metres at float32 precision,
// so adjacent path sections share exactly the same boundary. Each direction
// uses three signed bytes. Colours may exceed 1, so use WebGL2 half values
// for them and for the UV/material triplet. Keep the aligned stride at 28.
export const STRIDE=28;
const single=new Float32Array(1),bits=new Uint32Array(single.buffer);
function half(x){
 single[0]=x;
 const code=bits[0],sign=(code>>>16)&32768,exp=(code>>>23)&255;
 if(exp<113)return sign|Math.round(Math.abs(x)*16777216);
 if(exp>142)return sign|31743;
 return sign|(((code&0x7fffffff)-0x38000000+0x1000)>>>13)
}
export function packStatic(m){
 const buf=new ArrayBuffer(m.n*STRIDE);
 const p=new Float32Array(buf),n=new Int8Array(buf),h=new Uint16Array(buf);
 const a=m.v;
 for(let j=0,k=0;j<m.n;j++,k+=12){
   const f=j*7,t=j*14+8,i=j*STRIDE+12;
   for(let c=0;c<3;c++){
     p[f+c]=a[k+c];
     n[i+c]=Math.round(127*Math.max(-1,Math.min(1,a[k+3+c])));
     h[t+c]=half(a[k+6+c]);h[t+c+3]=half(a[k+9+c])
   }
 }
 // The padding byte of a static normal holds the wind weight. Zero on
 // paths, perches and roots. Dynamic vec3 attributes default to w=+1.
 for(const {first,end,root,height} of m.crowns||[]){
   for(let j=first;j<end;j++){
     const t=Math.max(0,Math.min(1,(a[j*12+1]-root)/height));
     n[j*STRIDE+15]=-Math.round(127*t*t*(2-t))
   }
 }
 return new Uint8Array(buf)
}
