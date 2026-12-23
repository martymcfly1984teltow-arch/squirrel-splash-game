import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir,stat} from 'node:fs/promises';
import * as T from '../dist/three.module.js';
import {createCourseEnvironment} from '../dist/v55/environment.js';
import {acornModel,createCourseNuts} from '../dist/v55/acorn.js';
import {createMagnet} from '../dist/v55/magnet.js';
import {createSoundtrack} from '../dist/v55/soundtrack.js';
import {createZombieProgress,zombieLevels} from '../dist/v55/zombie-progress.js';
const root=new URL('../dist/v55/',import.meta.url);
const file=name=>readFile(new URL(name,root),'utf8');

test('V55 launches the game with three working tiles and no reserved cell',async()=>{
 const html=await file('index.html');
 const menu=html.match(/<div id="modeGroup"[^>]*>([\s\S]*?)<\/div>/)[1];
 assert.deepEqual([...menu.matchAll(/<button[^>]*id="([^"]+)"/g)].map(m=>m[1]),['start','storyButton','zombieButton']);
 assert.match(html,/\.ready #modeGroup #start\{grid-column:1\/-1/);
 assert.doesNotMatch(menu,/disabled|training|race|Cup|\?|In Arbeit/i);
 for(const id of ['start','storyButton','zombieButton'])assert.ok(html.includes("$('"+id+"').addEventListener('click'"));
 assert.ok((await file('../app/v55/index.html')).includes('../../v55/'));
 assert.match(html,/TESTVERSION 55/);
 assert.match(await file('zombie.html'),/href="\.\/index\.html"/);
 assert.equal(zombieLevels().length,10);assert.equal(createZombieProgress().canStart(1),false);
});
test('V55 contains no Race redirect, assets, controls, imported modules or saved state',async()=>{
 const files=await readdir(root,{recursive:true});
 const seen=new Set();
 const forbidden=/\brace\b|race[-_.A-Z]|raceButton|raceMode|raceCup|cupButton|pendingMode|modeQuestion|futureMode|modePending|In Arbeit|squirrel-splash-race|shark-c/;
 async function visit(url){
  if(seen.has(url.href))return;
  seen.add(url.href);
  const src=await readFile(url,'utf8');
  if(!url.pathname.includes('/three.'))assert.doesNotMatch(src,forbidden,url.pathname);
  for(const [,path] of src.matchAll(/(?:from\s*|import\s*\(?\s*)["'](\.[^"']+\.js)["']/g)){
   assert.doesNotMatch(path,/race|cup/i);
   await visit(new URL(path,url));
  }
 }
 for(const name of files){
  assert.match(name,/\.(?:js|css|html)$/);
  assert.doesNotMatch(name,/race|cup/i);await visit(new URL(name,root));
 }
 assert.ok(seen.size>files.length);
});
test('V55 references available shared files without duplicating models, music or artwork',async()=>{
 const names=['models/sammy2.bin.gz','models/shark-a.glb.gz','models/shark-b.glb.gz','models/shark-d.glb.gz',
  'models/gator-a.glb.gz','models/gator-b.glb.gz','models/gator-c.glb.gz','sammy-yippie.wav','zombie-maps/dunkler-wald.webp'];
 for(const key of ['keys','miami','everglades','sunset'])names.push('music/'+key+'.mp3');
 for(const key of ['florida-keys','miami-beach','everglades','gulf-coast'])names.push('story-maps/'+key+'.webp');
 for(const name of names)assert.ok((await stat(new URL('../v54/'+name,root))).size>0,name);
 const start=(await readdir(root)).map(n=>new URL(n,root));
 let added=0;for(const url of start)added+=(await stat(url)).size;
 assert.ok(added<500000);
});
test('Only visible coasts are traversed and both coasts are present throughout a transition',()=>{
 const scene=new T.Scene();scene.fog=new T.Fog(0xffffff,48,178);
 const env=createCourseEnvironment(scene,new T.DirectionalLight(),new T.DirectionalLight(),new T.HemisphereLight());
 function visible(){
  for(const {root} of env.worlds)assert.equal(root.visible,root.parent===scene);
  return env.worlds.flatMap(({root},i)=>root.visible?[i]:[]);
 }
 assert.deepEqual(visible(),[0]);
 for(let i=1;i<=3;i++){
  env.select(i);env.update(5,20);assert.deepEqual(visible(),[i-1,i]);
  env.update(5,50);assert.deepEqual(visible(),[i]);
 }
 env.select(0,true);assert.deepEqual(visible(),[0]);
});
test('Instanced nuts retain individual poses, glints, magnet pickup and empty boss fields',()=>{
 const scene=new T.Scene(),batch=createCourseNuts(scene,()=>{}),all=[];
 for(const tier of ['brown','silver','gold']){
  const model=acornModel(tier),items=[];
  for(let i=0;i<20;i++){
   const group=new T.Group(),nut=batch.pose(tier);
   group.add(nut);group.position.set(i/4,0,-4*i);
   nut.position.y=i%2===0?2.36:.46;nut.rotation.set(.08,i*.72,i*.05);
   const item={type:'acorn',tier,group,nut};all.push(item);items.push(item);
  }
  batch.sync(all);const meshes=scene.children.filter(m=>m.name==='Kurs-Eicheln '+tier);
  assert.equal(meshes.length,model.children.length);
  for(const [j,mesh] of meshes.entries()){
   assert.equal(mesh.count,20);assert.ok(mesh.isInstancedMesh&&mesh.visible);
   const part=model.children[j];part.updateMatrix();
   assert.equal(mesh.geometry,part.geometry);assert.equal(mesh.material,part.material);
   for(const [i,{group,nut}] of items.entries()){
    group.updateMatrixWorld(true);
    const expected=nut.matrixWorld.clone().multiply(part.matrix),actual=new T.Matrix4();
    mesh.getMatrixAt(i,actual);
    assert.ok(expected.elements.every((v,k)=>Math.abs(v-actual.elements[k])<.00001));
   }
  }
 }
 const magnet=createMagnet(scene),gold=all.pop();
 magnet.pull(gold,false);batch.sync(all);
 const moving=scene.getObjectByName('3D oak acorn gold');
 assert.ok(moving?.children.length&&moving.position.equals(gold.group.position.clone().add(gold.nut.position)));
 assert.equal(scene.getObjectByName('Kurs-Eicheln gold').count,19);
 magnet.advance(.25,new T.Group(),false);assert.equal(magnet.flying,0);
 batch.clear();assert.ok(scene.children.filter(m=>m.isInstancedMesh).every(m=>!m.visible&&m.count===0));
 batch.sync([gold]);assert.equal(scene.getObjectByName('Kurs-Eicheln gold').count,1);
});
test('Soundtrack requests only the active track and reuses decoded loops',async()=>{
 const seen=[];
 const music=createSoundtrack({ctx:{decodeAudioData:async b=>b,currentTime:0,
  createBufferSource:()=>({connect(){},start(){},stop(){}}),createGain:()=>({connect(){},gain:{setTargetAtTime(){}}})},master:{},
  fetcher:async url=>{seen.push(url.pathname.split('/').pop());return {ok:true,arrayBuffer:async()=>new ArrayBuffer(16)}}});
 for(const stage of [1,1,2,1]){music.update(stage,true);await new Promise(r=>setImmediate(r))}
 assert.deepEqual(seen,['keys.mp3','miami.mp3']);assert.equal(music.currentTrack,0);
});

test('Gold acorn stays in the space above the tiles or to their right on short screens',async()=>{
 const T=await import('../dist/three.module.js');
 const {createMenuAcorn}=await import('../dist/v55/menu-acorn.js');
 const {layout,update,nut}=createMenuAcorn(),p=new T.Vector3();
 const u={wind:{value:.2},waveStrength:{value:.68},menuNut:{value:new T.Vector3()}};
 for(const [w,h,top,bottom] of [[390,844,181,502],[430,864,201,530],[320,568,136,281],
   [375,667,163,380],[768,1024,265,685],[844,390,0,390],[667,375,0,375]]){
  const camera=new T.PerspectiveCamera(54,w/h,.1,420);
  layout(w,h,top,bottom);
  for(const t of [0,1.3,2.4,4.9,6.4,8.2,12.7]){
   update(t,false,u,camera);camera.updateMatrixWorld(true);nut.updateMatrixWorld(true);
   let left=w,right=0,high=h,low=0;
   nut.traverseVisible(o=>{
    if(!o.isMesh)return;
    const attr=o.geometry.getAttribute('position');
    for(let i=0;i<attr.count;i+=5){
     p.fromBufferAttribute(attr,i).applyMatrix4(o.matrixWorld);
     if(p.y<-.055)continue;
     p.project(camera);const x=(1+p.x)*w/2,y=(1-p.y)*h/2;
     left=Math.min(x,left);right=Math.max(x,right);high=Math.min(y,high);low=Math.max(y,low);
    }
   });
   assert.ok(left>(h<=520?.39*w:0)&&right<w&&high>top&&low<bottom&&low-high>.14*h,
    JSON.stringify({w,h,t,left,right,high,low,top,bottom}));
  }
 }
});
