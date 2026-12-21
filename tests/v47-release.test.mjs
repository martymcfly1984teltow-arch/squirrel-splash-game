import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {relative,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {zombieLevels,createZombieProgress} from '../dist/v47/zombie-progress.js';

const root=new URL('../dist/v47/',import.meta.url);
const file=name=>readFile(new URL(name,root),'utf8');

test('V47 main menu has a disabled placeholder between Story and Zombie Run',async()=>{
 const html=await file('index.html');
 const menu=html.match(/<div id="modeGroup"[^>]*>([\s\S]*?)<\/div>/)[1];
 assert.deepEqual([...menu.matchAll(/<button[^>]*id="([^"]+)"/g)].map(m=>m[1]),['start','storyButton','pendingMode','zombieButton']);
 assert.match(menu,/<button id="pendingMode"[^>]* disabled[^>]*><span[^>]*>\?<\/span><span[^>]*>In Arbeit<\/span><\/button>/);
 assert.doesNotMatch(menu,/race|cup|training|onclick/i);
 assert.doesNotMatch(html,/race\.html|raceButton|\$\('pendingMode'\)/);
 assert.match(html,/TESTVERSION 47/);
 assert.ok((await file("../index.html")).includes("./v47/"));
});
test('V47 direct race URL returns to the main menu without loading any racing assets',async()=>{
 const route=await file('race.html');
 assert.match(route,/http-equiv="refresh" content="0;url=\.\/"/);
 assert.doesNotMatch(route,/<script|race-|training|cup/i);
 assert.deepEqual((await readdir(root)).filter(name=>/^race/.test(name)),['race.html']);
 assert.match(await file('../v42/race.html'),/race-ui\.js/);
});
test('V47 Zombie Run keeps its map, single available level and mission gate',async()=>{
 const page=await file('zombie.html');
 assert.match(page,/TESTVERSION 47/);
 assert.match(page,/href=".\/index.html"/);
 assert.equal(zombieLevels().length,10);
 assert.equal(zombieLevels().filter(l=>l.status==='available').length,1);
 assert.equal(createZombieProgress().canStart(1),false);
});
test('V47 keeps other game modules, storage, maps and models identical to V46',async()=>{
 const excluded=new Set(['index.html','rocket-flight.js','audio.js','course-upgrades.js','gameplay-variety.js','route-variations.js','soundtrack.js','progress.js','race.html','zombie.html']);
 const prev=fileURLToPath(new URL('../v46/',root));
 for(const path of await readdir(prev,{recursive:true,withFileTypes:true})){
  if(!path.isFile())continue;
  const rel=relative(prev,join(path.parentPath,path.name));
  if(!excluded.has(rel))assert.deepEqual(await readFile(new URL(rel,root)),await readFile(new URL('../v46/'+rel,root)),rel);
 }
});
