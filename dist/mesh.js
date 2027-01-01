// Interleaved position, unit normal, pigment, UV and surface type. The same
// triangle format is used for static forest sections and the articulated rig.
export const U=[0,1,0], X=[1,0,0], Z=[0,0,1], TAU=Math.PI*2;
export const add=(a,b,t=1)=>[a[0]+t*b[0],a[1]+t*b[1],a[2]+t*b[2]],
 sub=(a,b)=>add(a,b,-1), times=(a,t)=>[a[0]*t,a[1]*t,a[2]*t],
 mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t],
 dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
 cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
 unit=a=>times(a,1/(Math.sqrt(dot(a,a))||1)), distance=(a,b)=>Math.sqrt(dot(sub(a,b),sub(a,b))),
 axes=(x,y,z,a,b,c)=>[x[0]*a+y[0]*b+z[0]*c,x[1]*a+y[1]*b+z[1]*c,x[2]*a+y[2]*b+z[2]*c];
export function random(seed){
 return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}
const palette=new Map();
export function rgb(c){
 if(typeof c!=='number')return c;
 if(!palette.has(c))palette.set(c,[((c>>16)&255)/255,((c>>8)&255)/255,(c&255)/255]);
 return palette.get(c)
}
export const MAT={solid:0,trail:1,bark:2,moss:3,leaves:4,plants:5,litter:6,stone:7,
 water:8,sky:9,wood:10,inner:11,fur:12,gloss:13,light:14,leather:15,ground:16,
 eye:17,hair:18,wing:19,shadow:20,fern:21,gold:22,bough:23,lichen:24,blade:25,oak:26,amber:29,sedge:30,velour:31,windowLeaf:32,endGrain:33,
 cheek:34,coat:35,plume:36,room:37,plank:44,roomWall:45,rope:46,joinery:47,rill:48};
// Share each unit sphere across the eyes, paws, loose earth and pollen.
// Only the local transform and the inverse scale for normals vary per frame.
const templates=new Map();
function sphere(k){
 if(!templates.has(k)){
   const points=[],rows=Math.max(4,k>>1);
   for(let j=0;j<=rows;j++){
     const v=j/rows,t=(v-.5)*Math.PI;
     for(let i=0;i<=k;i++){
       const u=i/k,a=u*TAU;
       points.push({u,v,f:Math.cos(a)*Math.cos(t),g:Math.sin(t),l:Math.sin(a)*Math.cos(t),connect:i>0&&j>0})
     }
   }
   templates.set(k,points)
 }
 return templates.get(k)
}
export class Mesh{
 constructor(n=1024){
   this.v=new Float32Array(n*12);this.i=new Uint32Array(n*5);
   this.clear()
 }
 clear(){this.n=this.count=0;return this}
 vertices(){return this.v.subarray(0,this.n*12)}
 triangles(){return this.i.subarray(0,this.count)}
 // The parts that do not deform (skull, cheek fur, etc.) are groomed
 // once in bind space. Copy into the current batch without point arrays.
 place(src,origin,x,y,z,scale){
   const start=this.n,verts=src.n*12;
   if((start+src.n)*12>this.v.length){
     const a=new Float32Array(Math.max(this.v.length*2,(start+src.n)*12));a.set(this.v);this.v=a
   }
   if(this.count+src.count>this.i.length){
     const a=new Uint32Array(Math.max(this.i.length*2,this.count+src.count));a.set(this.i);this.i=a
   }
   const dst=this.v,p=src.v;
   for(let j=0,k=start*12;j<verts;j+=12,k+=12){
     const a=p[j]*scale,b=p[j+1]*scale,c=p[j+2]*scale;
     for(let v=0;v<3;v++){
       dst[k+v]=origin[v]+x[v]*a+y[v]*b+z[v]*c;
       dst[k+v+3]=x[v]*p[j+3]+y[v]*p[j+4]+z[v]*p[j+5]
     }
     for(let v=6;v<12;v++)dst[k+v]=p[j+v]
   }
   for(let j=0;j<src.count;j++)this.i[this.count+j]=start+src.i[j];
   this.count+=src.count;this.n+=src.n
 }
 vertex(p,n,c,u=0,v=0,m=0){
   const j=this.n++*12;
   if(j===this.v.length){const a=new Float32Array(j*2);a.set(this.v);this.v=a}
   const b=this.v;
   c=rgb(c);
   b[j]=p[0];b[j+1]=p[1];b[j+2]=p[2];b[j+3]=n[0];b[j+4]=n[1];b[j+5]=n[2];
   b[j+6]=c[0];b[j+7]=c[1];b[j+8]=c[2];b[j+9]=u;b[j+10]=v;b[j+11]=m;
   return this.n-1
 }
 tri(a,b,c){
   const j=this.count;
   if(j+3>this.i.length){const arr=new Uint32Array(this.i.length*2);arr.set(this.i);this.i=arr}
   this.i[j]=a;this.i[j+1]=b;this.i[j+2]=c;this.count+=3
 }
 quad(a,b,c,d){this.tri(a,b,d);this.tri(b,c,d)}
 grid(w,h,point){
   const start=this.n;
   for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
     point(i/w,j/h,i,j);
     if(i&&j){const t=start+j*(w+1)+i;this.quad(t-w-2,t-w-1,t,t-1)}
   }
 }
 ell(p,r,c,m=0,k=10,x=X,y=U,z=Z){
   const [w,h,d]=r,point=[0,0,0],normal=[0,0,0],color=rgb(c);
   for(const {f,g,l,u,v,connect} of sphere(k)){
     const a=f/w,b=g/h,zr=l/d;
     for(let j=0;j<3;j++){
       normal[j]=x[j]*a+y[j]*b+z[j]*zr;
       point[j]=p[j]+x[j]*(w*f)+y[j]*(h*g)+z[j]*(d*l)
     }
     const inv=1/(Math.sqrt(dot(normal,normal))||1);
     normal[0]*=inv;normal[1]*=inv;normal[2]*=inv;
     const id=this.vertex(point,normal,color,u,v,m);
     if(connect)this.quad(id-k-2,id-k-1,id,id-1)
   }
 }
 tube(points,r,c,m=0,k=9,repeat=1){
   let along=0,axis;
   const last=points.length-1;
   const woody=m===MAT.bark||m===MAT.oak||m===MAT.bough;
   const phase=points[0][0]*2.33+points[0][2]*.74;
   for(let j=0;j<=last;j++){
     const a=points[Math.max(0,j-1)],p=points[j],b=points[Math.min(last,j+1)],f=unit(sub(b,a));
     if(j)along+=distance(p,a);
     if(!axis||Math.abs(dot(f,axis))>.97)axis=Math.abs(f[0])<.9?X:Z;
     const y=unit(cross(f,axis)),x=axis=cross(y,f);
     const slope=(r[Math.max(0,j-1)]-r[Math.min(last,j+1)])/(distance(a,b)||1);
     for(let i=0;i<=k;i++){
       const u=i/k,ang=u*TAU,g=add(times(x,Math.cos(ang)),y,Math.sin(ang));
       // Follow the grain through the whole limb, including the seam.
       // Tangential slopes on the flutes keep side-light off the hollows.
       let width=r[j],normal=add(g,f,slope);
       if(woody){
         const a=ang*3+phase+along*.48,b=ang*5-phase-along*.66;
         const amp=m===MAT.oak?.021:.033;
         width*=1+amp*(1.34*Math.cos(a)+Math.sin(b));
         const tangent=cross(f,g);
         normal=add(normal,tangent,amp*(4.02*Math.sin(a)-5*Math.cos(b)))
       }
       const t=this.vertex(add(p,g,width),unit(normal),typeof c==='function'?c(j,u):c,u*repeat,along*.52,m);
       if(i&&j)this.quad(t-k-2,t-k-1,t,t-1)
     }
   }
 }
 card(p,w,h,a,rect,m=MAT.plants,c=0xffffff,lean=0){
   const across=[Math.cos(a),0,Math.sin(a)],top=add(add(p,U,h),cross(U,across),lean);
   // Leaf clusters are viewed from below as well as from the side.
   // Preserve the actual plane normal so razor-thin edges can fade.
   const n=m===MAT.leaves?unit(cross(across,sub(top,p))):unit(add(U,cross(U,across),.32));
   const [x,y,width,height]=rect;
   this.grid(1,1,(u,v)=>this.vertex(add(v?top:p,across,(u-.5)*w),n,c,(x+u*width)/1254,(y+(1-v)*height)/1254,m))
 }
}
