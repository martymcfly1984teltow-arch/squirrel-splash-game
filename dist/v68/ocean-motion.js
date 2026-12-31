import * as THREE from '../three.module.js';

// A single non-uniform mesh, dense close to the route and coarse outside it.
// The GPU displaces the mesh by two moving swell components. The central driving
// corridor has smaller displacement so existing contact physics remains readable.
const axis=(lo,hi,step)=>Array.from({length:Math.round((hi-lo)/step)+1},(_,i)=>lo+i*step);
export function createOceanGeometry(){
 const xs=[-230,-150,-90,-54,-36,...axis(-28,28,.7),36,54,90,150,230];
 const zs=[-270,-220,-180,-147,-122,-100,...axis(-90,30,1.0),40,70];
 const position=[],indices=[];
 for(const z of zs)for(const x of xs)position.push(x,-.055,z);
 for(let j=0;j<zs.length-1;j++)for(let i=0;i<xs.length-1;i++){
  const a=j*xs.length+i,b=a+1,c=a+xs.length,d=c+1;indices.push(a,c,b,b,c,d);
 }
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(position,3));geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingSphere();
 // The largest displacement is less than .2 world units.
 geometry.boundingSphere.radius+=.25;return geometry;
}
export const swellGLSL=`
float oceanHeight(vec2 p,float t,float wind,float strength){
 float wave1=sin(p.x*.31+p.y*.63-t*1.72);
 float wave2=sin(p.x*-.72+p.y*.34+t*1.13);
 float side=smoothstep(5.5,20.,abs(p.x));
 return (.030+.065*side)*(.67+.30*strength+.24*wind)*(wave1+.46*wave2);
}
`;
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
// CPU counterpart used only for the floating collectible visual. No physics
// height changes; the render's phase is shared with the water displacement.
export function swellHeight(x,z,clock,travel,wind,strength){
 const side=smooth(5.5,20,Math.abs(x)),p=z-travel;
 return (.030+.065*side)*(.67+.30*strength+.24*wind)*(Math.sin(x*.31+p*.63-clock*1.72)+.46*Math.sin(x*-.72+p*.34+clock*1.13));
}
