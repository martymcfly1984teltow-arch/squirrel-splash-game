import * as THREE from '../three.module.js';

// Collapse opaque, static detail meshes into one draw call per material.
// The source meshes live only during construction; finished models share geometry.
// Keep the original indices, including UV and normal seams. The vertex-color
// painter in wildlife requests a flat triangle stream for its second merge.
export function bakeMeshes(root,indexed=true) {
 root.updateMatrixWorld(true);
 const byMaterial=new Map();
 root.traverse(o=>{
  if(!o.isMesh || Array.isArray(o.material))return;
  const src=o.geometry;
  const g=src.index&&(!indexed||!src.attributes.normal)?src.toNonIndexed():src.clone();
  g.applyMatrix4(o.matrixWorld);
  const a=byMaterial.get(o.material)||[];
  a.push(g);byMaterial.set(o.material,a);
 });
 const group=new THREE.Group();
 for(const [material,geos] of byMaterial){
  const count=geos.reduce((sum,g)=>sum+g.attributes.position.count,0);
  const p=new Float32Array(count*3),n=new Float32Array(count*3),uv=new Float32Array(count*2);
  const size=geos.reduce((sum,g)=>sum+(g.index?.count??g.attributes.position.count),0);
  const indices=geos.some(g=>g.index)?(count<65536?new Uint16Array(size):new Uint32Array(size)):null;
  let i=0,k=0;
  for(const g of geos){
   if(!g.attributes.normal)g.computeVertexNormals();
   const c=g.attributes.position.count;
   p.set(g.attributes.position.array,i*3);n.set(g.attributes.normal.array,i*3);
   if(g.attributes.uv)uv.set(g.attributes.uv.array,i*2);
   if(indices){
    if(g.index){for(const id of g.index.array)indices[k++]=i+id}
    else for(let j=0;j<c;j++)indices[k++]=i+j;
   }
   i+=c;g.dispose();
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.BufferAttribute(p,3));
  geo.setAttribute('normal',new THREE.BufferAttribute(n,3));
  geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  if(indices)geo.setIndex(new THREE.BufferAttribute(indices,1));
  geo.computeBoundingSphere();group.add(new THREE.Mesh(geo,material));
 }
 return group;
}
export const material=(color,roughness=.65,metalness=0,extra={})=>new THREE.MeshStandardMaterial({color,roughness,metalness,...extra});
export function addMesh(g,geo,mat,x=0,y=0,z=0){
 const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);g.add(m);return m;
}
const sphere=new THREE.SphereGeometry(1,28,20),box=new THREE.BoxGeometry(1,1,1);
export function ellipsoid(g,mat,x,y,z,sx,sy,sz){
 const m=addMesh(g,sphere,mat,x,y,z);m.scale.set(sx,sy,sz);return m;
}
export function block(g,mat,x,y,z,sx,sy,sz){
 const m=addMesh(g,box,mat,x,y,z);m.scale.set(sx,sy,sz);return m;
}
export function tube(g,mat,points,radius=.07,segments=12,sides=7){
 const path=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
 return addMesh(g,new THREE.TubeGeometry(path,segments,radius,sides,false),mat);
}
export function tapered(g,mat,a,b,r1,r2,sides=8){
 const p=new THREE.Vector3(...a),q=new THREE.Vector3(...b),v=q.clone().sub(p);
 const m=addMesh(g,new THREE.CylinderGeometry(r2,r1,v.length(),sides),mat,...p.clone().add(q).multiplyScalar(.5).toArray());
 m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());
 return m;
}
export function bevelBox(g,mat,x,y,z,w,h,d,r=.12){
 r=Math.min(r,w*.23,h*.23,d*.23);
 const s=new THREE.Shape(),a=w*.5-r,b=h*.5-r;
 s.moveTo(-a,-b);s.lineTo(a,-b);s.lineTo(a,b);s.lineTo(-a,b);s.closePath();
 const geo=new THREE.ExtrudeGeometry(s,{depth:Math.max(.001,d-2*r),bevelEnabled:true,bevelThickness:r,bevelSize:r,bevelSegments:3,steps:1,curveSegments:2});
 geo.translate(0,0,-d*.5+r);
 return addMesh(g,geo,mat,x,y,z);
}
