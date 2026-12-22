import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {relative,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {zombieLevels,createZombieProgress} from '../dist/v54/zombie-progress.js';

const root=new URL('../dist/v54/',import.meta.url);
const file=name=>readFile(new URL(name,root),'utf8');

test('V54 main menu has a disabled placeholder between Story and Zombie Run',async()=>{
 const html=await file('index.html');
 const menu=html.match(/<div id="modeGroup"[^>]*>([\s\S]*?)<\/div>/)[1];
 assert.deepEqual([...menu.matchAll(/<button[^>]*id="([^"]+)"/g)].map(m=>m[1]),['start','storyButton','pendingMode','zombieButton']);
 assert.match(menu,/<button id="pendingMode"[^>]* disabled[^>]*><span[^>]*>\?<\/span><span[^>]*>In Arbeit<\/span><\/button>/);
 assert.doesNotMatch(menu,/race|cup|training|onclick/i);
 assert.doesNotMatch(html,/race\.html|raceButton|\$\('pendingMode'\)/);
 assert.match(html,/TESTVERSION 54/);
 assert.ok((await file("../index.html")).includes("./v54/"));
});
test('V54 direct race URL returns to the main menu without loading any racing assets',async()=>{
 const route=await file('race.html');
 assert.match(route,/http-equiv="refresh" content="0;url=\.\/"/);
 assert.doesNotMatch(route,/<script|race-|training|cup/i);
 assert.deepEqual((await readdir(root)).filter(name=>/^race/.test(name)),['race.html']);
 assert.match(await file('../v42/race.html'),/race-ui\.js/);
});
test('V54 Zombie Run keeps its map, single available level and mission gate',async()=>{
 const page=await file('zombie.html');
 assert.match(page,/TESTVERSION 54/);
 assert.match(page,/href=".\/index.html"/);
 assert.equal(zombieLevels().length,10);
 assert.equal(zombieLevels().filter(l=>l.status==='available').length,1);
 assert.equal(createZombieProgress().canStart(1),false);
});
test('V54 keeps other game modules, storage, maps and models identical to V53',async()=>{
 const excluded=new Set(['index.html','game-models.js','progress.js','models/optimization-report.json','models/sammy.glb.gz','race.html','zombie.html']);
 const prev=fileURLToPath(new URL('../v53/',root));
 for(const path of await readdir(prev,{recursive:true,withFileTypes:true})){
  if(!path.isFile())continue;
  const rel=relative(prev,join(path.parentPath,path.name));
  if(!excluded.has(rel))assert.deepEqual(await readFile(new URL(rel,root)),await readFile(new URL('../v53/'+rel,root)),rel);
 }
});

test('Only the central crossing notice disappears and the continuation is centered without intercepting input',async()=>{
 const html=await file('index.html'),old=await file('../v53/index.html');
 const tiles=h=>h.match(/<div id="bestLine"[\s\S]*?<div id="modeGroup"[\s\S]*?<\/div>/)[0];
 assert.equal(tiles(html),tiles(old));
 assert.doesNotMatch(html,/Neue Welt · freie Fahrt ohne Hindernisse/i);
 assert.match(html,/#continuation\s*\{[^}]*left:50%;top:50%;transform:translate\(-50%,-50%\)[^}]*pointer-events:none/);
 assert.match(html,/body.paused #continuation\{visibility:hidden\}/);
});
test('Gold acorn stays in the space above the tiles or to their right on short screens',async()=>{
 const T=await import('../dist/three.module.js');
 const {createMenuAcorn}=await import('../dist/v54/menu-acorn.js');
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
