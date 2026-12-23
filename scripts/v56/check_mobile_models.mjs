// Standalone asset and adapter regression check. Run from repository root:
// node scripts/v56/check_mobile_models.mjs
import * as assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as THREE from '../../dist/three.module.js';
import {readGLB,buildModel} from '../../dist/v39/model-loader.js';
import {createSunnyPlayer} from '../../dist/v56/sunny-player.js';
import {createSammyAnimation} from '../../dist/v56/ride-animation.js';
import {animateShark} from '../../dist/v56/shark-motion.js';
import {animateCreature} from '../../dist/v56/creatures.js';
const ids=['sammy','shark-a','shark-b','shark-c','shark-d','gator-a','gator-b','gator-c'];
function read(version,id){const compressed=readFileSync(new URL(`../../dist/${version}/models/${id}.glb.gz`,import.meta.url));let b=gunzipSync(compressed);const data=readGLB(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));return {data,model:buildModel(data),bytes:compressed.length};}
function triangles(g){return g.meshes.reduce((s,m)=>s+m.primitives.reduce((t,p)=>t+g.accessors[p.indices??p.attributes.POSITION].count/3,0),0)}
// The GitHub mirror contains the V39 loader but not the full V39 workshop.
const report=JSON.parse(readFileSync(new URL('../../dist/v54/models/optimization-report.json',import.meta.url)));
for(const id of ids.slice(1).filter(id=>id!=='shark-c')){
 const old=read('v53',id),neo=read('v54',id),a=old.model,b=neo.model;
 const bo=new THREE.Box3().setFromObject(a),bn=new THREE.Box3().setFromObject(b);
 assert.ok(bo.min.distanceTo(bn.min)<.00001&&bo.max.distanceTo(bn.max)<.00001,id+' bbox');
 const entry=report.find(item=>item.id===id);
 assert.equal(triangles(neo.data.json),triangles(old.data.json));assert.equal(neo.bytes,old.bytes);
 assert.ok(triangles(neo.data.json)<entry.source.triangles*.4,id+' triangle budget');assert.ok(neo.bytes<entry.sourceGzipBytes*.6,id+' gzip budget');
 for(const n of id==='sammy'?['head','tail','body','ski','armL','armR']:['jaw','tail','finL','finR']){
  const pa=a.getObjectByName(n),pb=b.getObjectByName(n);assert.ok(pa.position.distanceTo(pb.position)<1e-5,n+' pivot');assert.ok(pa.quaternion.angleTo(pb.quaternion)<1e-5,n+' rotation');
 }
 const original=old.data.json.materials,optimized=neo.data.json.materials;
 assert.equal(original.length,optimized.length);original.forEach((m,i)=>{
  assert.equal(m.name,optimized[i].name);const x=m.pbrMetallicRoughness.baseColorFactor??[1,1,1,1],y=optimized[i].pbrMetallicRoughness.baseColorFactor??[1,1,1,1];assert.ok(x.every((v,k)=>Math.abs(v-y[k])<1e-5));
 });
}
// Exercise actual network loader path with file bytes as the mock response.
const previousFetch=globalThis.fetch;globalThis.fetch=async url=>new Response(readFileSync(url));
try{
 const {prepareAnimals,installMobilePlayer,mobileObstacleModel,syncMobilePlayer,setMobileSkin}=await import('../../dist/v56/game-models.js');const fallback=new THREE.Group();
 assert.equal(mobileObstacleModel('tnt',0,()=>fallback),fallback);assert.equal(mobileObstacleModel('shark',0,()=>fallback),fallback);
 for(let n=1;n<=4;n++)assert.ok((await prepareAnimals(n)).every(Boolean));const p=createSunnyPlayer();const scale=p.craft.scale.clone(),alt=p.craft.position.clone();const anim=createSammyAnimation({head:p.head,tail:p.tail,rider:p.rider});
 assert.ok(await installMobilePlayer(p));assert.ok(scale.equals(p.craft.scale)&&alt.equals(p.craft.position));assert.equal(p.ski.visible,false);assert.equal(p.ski.parent,null);
 anim.update({dt:.016,time:2,flight:.7,jumping:true,jumpProgress:.5});syncMobilePlayer(p);
 const model=p.craft.getObjectByName('Sammy 2.0'),geo=model.geometry;
 assert.equal(geo.index.count/3,report[0].mobile.triangles);
 assert.ok(geo.index.count/3<71433);assert.ok(geo.attributes.position.count<=65535);
 assert.equal(geo.groups.length,2);
 const u=model.material[0].uniforms;
 assert.equal(u.joint.value.length,14);assert.ok(u.cheer.value>.95);
 assert.equal(model.material[1].uniforms,u);
 assert.equal(u.customSkin.value,0);
 setMobileSkin(p,'lagoon');assert.equal(u.customSkin.value,1);
 assert.equal(Math.round(u.paint.value[1].x*255),7);
 setMobileSkin(p,'sunny');assert.equal(u.customSkin.value,0);
 syncMobilePlayer(p,{reset:true});
 const visor=u.joint.value[4].clone(),tail=u.joint.value[13].clone();
 syncMobilePlayer(p,{dt:.09,time:1,steer:1,surge:1});
 assert.ok(!u.joint.value[4].equals(visor)&&!u.joint.value[13].equals(tail));
 for(const m of u.joint.value)assert.ok(m.elements.every(Number.isFinite));
 assert.ok(p.craft.position.equals(alt)&&p.craft.scale.equals(scale));
 assert.equal(p.craft.getObjectsByProperty('name','Sammy 2.0').length,1);
 for(let i=0;i<4;i++){const a=mobileObstacleModel('shark',i,()=>fallback);if(i===2)assert.equal(a,fallback);else {assert.equal(a.userData.mobileModelId,ids[i+1]);animateShark(a,null,22,1,0);assert.ok(a.getObjectByName('sharkTail').rotation.y!==0)}const b=mobileObstacleModel('alligator',i,()=>fallback);animateCreature(b,'alligator',1,0);assert.ok(b.getObjectByName('alligatorTail').rotation.y!==0)}
 assert.equal(mobileObstacleModel('kraken',2,()=>fallback),fallback);
}finally{globalThis.fetch=previousFetch}
console.log('PASS: Sammy 2.0 geometry, joints, jump, skin selection and 6 active animal meshes.');
