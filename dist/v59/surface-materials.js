import * as THREE from '../three.module.js';

// Small, seamless procedural material maps. Generated once, shared across models,
// mipmapped for mobile. No downloaded photos or textures, no extra render passes.
const cache=new Map();
const TAU=Math.PI*2;
const wrap=(x,m)=>(x%m+m)%m;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function hash(x,y){
 let k=Math.imul(x+137,374761393)^Math.imul(y+271,668265263);
 k=Math.imul(k^(k>>>13),1274126177);return ((k^(k>>>16))>>>0)/4294967295;
}
function noise(u,v,n){
 const x=u*n,y=v*n,i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j;
 const t=a*a*(3-2*a),s=b*b*(3-2*b);
 const h=(dx,dy)=>hash(wrap(i+dx,n),wrap(j+dy,n));
 return THREE.MathUtils.lerp(THREE.MathUtils.lerp(h(0,0),h(1,0),t),THREE.MathUtils.lerp(h(0,1),h(1,1),t),s);
}
function surface(kind,u,v){
 const n=noise(u,v,8),f=noise(u,v,29),g=noise(u,v,64);
 switch(kind){
  case 'wood':return .60+.18*Math.sin(TAU*(u*11+noise(u,v,4)*.43))+.13*Math.sin(TAU*(u*31+.16*n))+.09*f;
  case 'bark':return .49+.22*Math.sin(TAU*(v*14+.3*n))+.12*Math.sin(TAU*(u*7+.25*f))+.15*g;
  case 'sand':return .74+.10*n+.10*f+.085*g;
  case 'rock':return .53+.20*n+.15*f+.10*g;
  case 'leaf':return .70+.105*Math.cos(TAU*(u*8+v*6))+.095*n+.075*f;
  case 'fur':{
   const sweep=u*39+v*3+.30*Math.sin(TAU*v*2)+.42*n;
   const strands=.56*Math.sin(TAU*sweep)+.28*Math.sin(TAU*(sweep*1.7+f*.32))+.16*Math.sin(TAU*(u*91+v*4));
   return .62+.15*strands+.10*f+.12*g;
  }
  case 'skin':return .76+.12*n+.055*f+.045*g;
  case 'gator':{
   // Staggered rounded reptilian scales, softly beveled in the bump map.
   const row=Math.floor(v*23),x=(u*28+.5*(row%2))%1-.5,y=(v*23)%1-.5;
   const cell=Math.pow(Math.abs(x)*2,2.4)+Math.pow(Math.abs(y)*2,2.4);
   const edge=THREE.MathUtils.smoothstep(cell,.66,1.05);
   return .73+.11*n+.11*f-.22*edge+.055*g;
  }
  case 'octopus':return .68+.19*n+.10*f+.035*g+.065*Math.sin(TAU*(u*11+v*7+.7*n));
  case 'seat':return .67+.16*Math.cos(TAU*u*32)*Math.cos(TAU*v*32)+.1*g;
  case 'metal':return .78+.10*Math.sin(TAU*(v*41+.09*n))+.08*g;
  case 'nut':return .62+.15*Math.sin(TAU*(u*12+.22*n))+.15*n+.08*f;
  case 'cap':return .57+.17*Math.cos(TAU*(u*15+.3*Math.sin(TAU*v*9)))*Math.cos(TAU*v*13)+.15*f+.08*g;
  default:return .78+.12*n+.08*g;
 }
}
export function texturePair(kind){
 if(cache.has(kind))return cache.get(kind);
 const size=kind==='fur'?384:['wood','skin','nut','cap','sand','gator','octopus'].includes(kind)?256:128;
 const rgba=new Uint8Array(size*size*4),height=new Uint8Array(rgba.length),rough=new Uint8Array(rgba.length);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const h=clamp(surface(kind,x/size,y/size),0,1),i=(y*size+x)*4;
  const albedo=Math.round(clamp(.64+.36*h,0,1)*255),b=Math.round(h*255);
  const warm=['wood','nut','cap','fur','bark'].includes(kind),d=(h-.65)*.11;
  // Fine, subtle albedo hue variations; not a flat monochromatic bump map.
  rgba.set([albedo,Math.round(albedo*(warm?1-Math.max(0,d+.018):.995)),Math.round(albedo*(warm?.94-d:.99)),255],i);
  height.set([b,b,b,255],i);
  const r=Math.round(clamp(.67+.30*(1-h)+.06*noise(x/size,y/size,13),.50,1)*255);rough.set([r,r,r,255],i);
 }
 function map(data,srgb){
  const t=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);
  t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;
  if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t;
 }
 const result={map:map(rgba,true),bumpMap:map(height,false),roughnessMap:map(rough,false)};cache.set(kind,result);return result;
}
export function detail(material,kind,bump=.055){
 const t=texturePair(kind);material.map=t.map;material.bumpMap=t.bumpMap;material.bumpScale=bump;if(['wood','skin','nut','cap','seat','metal','gator','octopus'].includes(kind))material.roughnessMap=t.roughnessMap;material.needsUpdate=true;return material;
}
