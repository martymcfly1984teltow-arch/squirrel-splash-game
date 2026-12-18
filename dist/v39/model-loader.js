// Small, local, validated reader for the Blender-generated GLB files in this workshop.
// Supports static geometry, PBR + clearcoat, vertex colors and named transform pivots.
// No third-party CDN or arbitrary model upload; intentionally not a general glTF loader.
import * as THREE from '../three.module.js';
const sizes={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16};
const types={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array};
export function readGLB(buffer){
 const view=new DataView(buffer);
 if(view.byteLength<20||view.getUint32(0,true)!==0x46546c67||view.getUint32(4,true)!==2||view.getUint32(8,true)!==buffer.byteLength)throw new Error('Das 3D-Modell ist beschädigt.');
 let json=null,bin=null;
 for(let p=12;p<view.byteLength;){
  const n=view.getUint32(p,true),type=view.getUint32(p+4,true);p+=8;
  if(p+n>view.byteLength)throw new Error('Ungültiger GLB-Datenblock.');
  if(type===0x4e4f534a)json=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,p,n)).trim());
  if(type===0x004e4942)bin=buffer.slice(p,p+n);
  p+=n;
 }
 if(!json||!bin)throw new Error('Mesh-Daten fehlen.');
 return {json,bin};
}
export function buildModel({json:g,bin}){
 const attributes=new Map();
 function attr(i){
  if(attributes.has(i))return attributes.get(i);
  const a=g.accessors[i],v=g.bufferViews[a.bufferView],T=types[a.componentType],n=sizes[a.type];
  if(!T||!n||a.sparse||v.buffer!==0)throw new Error('Modellformat nicht unterstützt.');
  const bytes=T.BYTES_PER_ELEMENT,off=(v.byteOffset||0)+(a.byteOffset||0),stride=v.byteStride||n*bytes;
  let array;
  if(stride===n*bytes)array=new T(bin,off,a.count*n);
  else{array=new T(a.count*n);for(let j=0;j<a.count;j++)array.set(new T(bin,off+j*stride,n),j*n);}
  const b=new THREE.BufferAttribute(array,n,!!a.normalized);attributes.set(i,b);return b;
 }
 const mats=new Map();
 function material(i,vertexColors){
  const key=i+':'+vertexColors;if(mats.has(key))return mats.get(key);
  const m=g.materials?.[i]||{},p=m.pbrMetallicRoughness||{},c=p.baseColorFactor||[1,1,1,1],coat=m.extensions?.KHR_materials_clearcoat||{};
  const r=new THREE.MeshPhysicalMaterial({color:new THREE.Color().setRGB(c[0],c[1],c[2]),metalness:p.metallicFactor??1,roughness:p.roughnessFactor??1,clearcoat:coat.clearcoatFactor||0,clearcoatRoughness:coat.clearcoatRoughnessFactor||0,vertexColors,side:m.doubleSided?THREE.DoubleSide:THREE.FrontSide,opacity:c[3]??1,transparent:m.alphaMode==='BLEND'});
  r.name=m.name||'Material';mats.set(key,r);return r;
 }
 const nodes=g.nodes.map((n,i)=>{
  const o=new THREE.Group();o.name=n.name||'Node '+i;
  if(n.matrix){o.matrix.fromArray(n.matrix);o.matrix.decompose(o.position,o.quaternion,o.scale);}
  else{if(n.translation)o.position.fromArray(n.translation);if(n.rotation)o.quaternion.fromArray(n.rotation);if(n.scale)o.scale.fromArray(n.scale);}
  if(n.mesh!==undefined){
   for(const p of g.meshes[n.mesh].primitives){
    if(p.mode!==undefined&&p.mode!==4)throw new Error('Nur Dreiecksnetze werden unterstützt.');
    const geo=new THREE.BufferGeometry(),a=p.attributes;geo.setAttribute('position',attr(a.POSITION));if(a.NORMAL!==undefined)geo.setAttribute('normal',attr(a.NORMAL));else geo.computeVertexNormals();
    if(a.TEXCOORD_0!==undefined)geo.setAttribute('uv',attr(a.TEXCOORD_0));
    if(a.COLOR_0!==undefined)geo.setAttribute('color',attr(a.COLOR_0));
    if(p.indices!==undefined)geo.setIndex(attr(p.indices));geo.computeBoundingSphere();
    const mesh=new THREE.Mesh(geo,material(p.material,a.COLOR_0!==undefined));mesh.name=o.name+' mesh';mesh.castShadow=true;mesh.receiveShadow=true;o.add(mesh);
   }
  }
  return o;
 });
 for(let i=0;i<g.nodes.length;i++)for(const child of g.nodes[i].children||[])nodes[i].add(nodes[child]);
 const model=new THREE.Group();model.name='Blender GLB';for(const n of g.scenes[g.scene||0].nodes)model.add(nodes[n]);
 model.updateMatrixWorld(true);return model;
}
export async function fetchGLB(url){
 const response=await fetch(url);if(!response.ok)throw new Error('3D-Modell konnte nicht geladen werden.');
 const buffer=await response.arrayBuffer();
 const signature=new Uint8Array(buffer,0,Math.min(2,buffer.byteLength));
 if(signature[0]===0x1f&&signature[1]===0x8b){
  if(typeof DecompressionStream==='undefined')throw new Error('Browser unterstützt die komprimierte 3D-Datei nicht.');
  return await new Response(new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 }
 return buffer;
}
export async function fetchModel(url){return buildModel(readGLB(await fetchGLB(url)));}

