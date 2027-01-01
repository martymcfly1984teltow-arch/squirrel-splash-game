// A right-handed frame: model +Z points forward, camera -Z looks at the target.
import {U,sub,unit,cross,dot} from './mesh.js';

function orientation({x,y,z}){
 const a=x[0], b=y[0], c=-z[0], d=x[1], e=y[1], f=-z[1], g=x[2], h=y[2], i=-z[2];
 // Pick the longest equivalent quaternion to stay stable at half turns.
 const trace=a+e+i;
 const q=trace>0?[h-f,c-g,d-b,1+trace]:
   a>e&&a>i?[1+a-e-i,b+d,c+g,h-f]:
   e>i?[b+d,1+e-a-i,f+h,c-g]:[c+g,f+h,1+i-a-e,d-b];
 const n=Math.hypot(...q);
 return q.map(v=>v/n)
}

export function interpolateAxes(from,to,t){
 const a=orientation(from),b=orientation(to);
 const product=a.reduce((s,v,j)=>s+v*b[j],0);
 const theta=Math.acos(Math.min(1,Math.abs(product)));
 const weight=u=>theta<.00001?u:Math.sin(theta*u)/Math.sin(theta);
 const p=weight(1-t),q=weight(t)*(product<0?-1:1);
 const [x,y,z,w]=a.map((v,j)=>v*p+b[j]*q);
 return (u,v,k)=>{
   const i=2*(y*k-z*v),j=2*(z*u-x*k),l=2*(x*v-y*u);
   return [u+w*i+y*l-z*j,v+w*j+z*i-x*l,k+w*l+x*j-y*i]
 }
}

// Column-major projection times inverse rigid camera transform.
export function matrix(eye,focus,fov,aspect,roll=0){
 const back=unit(sub(eye,focus)),level=unit(cross(U,back)),vertical=cross(back,level);
 const right=roll?level.map((v,i)=>v*Math.cos(roll)+vertical[i]*Math.sin(roll)):level;
 const up=roll?cross(back,right):vertical;
 const near=.045,far=92,h=1/Math.tan(fov*Math.PI/360),w=h/aspect;
 const a=-(far+near)/(far-near),b=-2*far*near/(far-near),depth=dot(back,eye);
 return [
   w*right[0],h*up[0],a*back[0],-back[0],
   w*right[1],h*up[1],a*back[1],-back[1],
   w*right[2],h*up[2],a*back[2],-back[2],
   -w*dot(right,eye),-h*dot(up,eye),b-a*depth,depth
 ]
}
