// Run from the repository root with node scripts/v55/measure.mjs.
// Geometry, data and scene-graph counters, independent of GPU or device speed.
import assert from 'node:assert/strict';
import {stat,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import * as T from '../../dist/three.module.js';

function coastMetrics(env,scene){
 const geometries=new Set(),hash=createHash('sha256');
 let bytes=0,triangles=0,walk=0;
 for(const {root} of env.worlds)root.traverse(o=>{
  if(!o.isMesh||geometries.has(o.geometry))return;
  const g=o.geometry;geometries.add(g);
  bytes+=g.index?.array.byteLength??0;
  triangles+=(g.index?.count??g.attributes.position.count)/3;
  for(const a of Object.values(g.attributes))bytes+=a.array.byteLength;
  // Expand for validation only. Every triangle, including normals and UVs,
  // must be identical and in the same order, independent of data layout.
  const expanded=g.index?g.toNonIndexed():g;
  for(const name of ['position','normal','uv'])hash.update(expanded.attributes[name].array);
  if(g!==expanded)expanded.dispose();
 });
 scene.traverse(()=>walk++);
 return {buffers:bytes,triangles,hash:hash.digest('hex'),sceneNodes:walk};
}
async function measure(version){
 const root=new URL('../../dist/'+version+'/',import.meta.url);
 const {createCourseEnvironment}=await import(new URL('environment.js',root));
 const {acornModel,createCourseNuts}=await import(new URL('acorn.js',root));
 const scene=new T.Scene();scene.fog=new T.Fog(0xffffff,48,178);
 const env=createCourseEnvironment(scene,new T.DirectionalLight(),new T.DirectionalLight(),new T.HemisphereLight());
 const coast=coastMetrics(env,scene);
 const field=new T.Scene(),instancing=createCourseNuts?.(field,()=>{}),objects=[];
 for(let i=0;i<7;i++){
  const group=new T.Group(),tier='brown',nut=instancing?.pose(tier)??acornModel(tier);
  group.position.set(0,0,-6-i*5);nut.position.y=.43;
  group.add(nut);field.add(group);objects.push({type:'acorn',tier,group,nut});
 }
 instancing?.sync(objects);
 let parts=0,renderedTriangles=0;
 field.traverseVisible(o=>{if(o.isMesh){
  parts++;renderedTriangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);
 }});
 return {coast,parts,renderedTriangles};
}
const v54=await measure('v54'),v55=await measure('v55');
assert.equal(v54.coast.hash,v55.coast.hash);
assert.equal(v54.coast.triangles,v55.coast.triangles);
assert.ok(v55.coast.buffers<v54.coast.buffers&&v55.coast.sceneNodes<v54.coast.sceneNodes);
assert.equal(v55.renderedTriangles,v54.renderedTriangles);assert.equal(v55.parts*7,v54.parts);
const root=new URL('../../dist/v54/models/',import.meta.url);
const models=Object.fromEntries(await Promise.all((await readdir(root)).filter(p=>p.endsWith('.gz')).map(async p=>[p,(await stat(new URL(p,root))).size])));
const coldV54=Object.values(models).reduce((a,b)=>a+b,0);
const coldV55=models['sammy2.bin.gz'],keysV55=coldV55+models['shark-a.glb.gz']+models['gator-a.glb.gz'];
console.log(JSON.stringify({v54,v55,modelFileBytes:{coldV54,coldV55,keysV55,allStagesV55:coldV54-models['shark-c.glb.gz']}},null,2));
