import assert from 'node:assert/strict';
import {readFile,readdir,stat} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {join,normalize} from 'node:path';
import {spawnSync} from 'node:child_process';
import {textures,levelTextures} from '../dist/light.js';
import {sheets as river} from '../dist/river-poses.js';
import {sheets as base} from '../dist/sammy.js';
import {sheets as wild} from '../dist/atlas.js';
import {sheets as leap} from '../dist/jump-poses.js';
import {sheets as sill} from '../dist/threshold.js';
import {sheets as watch} from '../dist/idle-poses.js';
import {sheets as turn} from '../dist/turn.js';
import {sheets as practice} from '../dist/practice.js';
import {release,revision} from '../design/release.mjs';
import {createHash} from 'node:crypto';
const dir=fileURLToPath(new URL('../dist/',import.meta.url));
const content=path=>readFile(join(dir,path),'utf8');
const files=new Map(),normal=new Set(),extra=new Set();
for(const name of (await readdir(dir,{recursive:true})).sort()){
 const st=await stat(join(dir,name));if(st.isFile())files.set(name,st.size);
}
async function inspect(input,group=normal){
 const path=normalize(input.split('?')[0]);
 if(input.includes('?'))assert.ok(input.endsWith(revision),'Wrong version '+input);
 assert.ok(files.get(path),'Missing '+path);
 if(group.has(path))return;
 group.add(path);
 if(!/\.(js|css|html|webmanifest)$/.test(path))return;
 const src=await content(path);
 assert.doesNotMatch(src,/jet[- ]?ski|squirrel[- ]splash|zombie-|v68\/|wald66\.|wald68\.|\.\.\//i,path);
 if(path.endsWith('.js')){
   const check=spawnSync(process.execPath,['--check',join(dir,path)],{encoding:'utf8'});
   assert.equal(check.status,0,check.stderr);
   for(const [,url] of src.matchAll(/\b(?:from\s+|fetch\()['"]([^'"]+)['"]/g))await inspect(url,group);
   for(const [,url] of src.matchAll(/\bimport\(['"]([^'"]+)['"]/g))await inspect(url,extra);
   for(const [,url] of src.matchAll(/new Worker\(new URL\(['"]([^'"]+)['"]/g))await inspect(url,group);
 }else if(path.endsWith('.html')){
   for(const [,url] of src.matchAll(/(?:href|src)="(?!#)([^"]+)"/g))await inspect(url,group);
 }else if(path.endsWith('.css')){
   for(const [,url] of src.matchAll(/url\(([^)]+)\)/g))await inspect(url,group);
 }else{
   const manifest=JSON.parse(src);
   assert.equal(manifest.display,'standalone');assert.equal(manifest.orientation,'portrait');
   for(const k of ['id','start_url','scope'])assert.equal(manifest[k],'./');
   assert.equal(manifest.name,'Sammy Waldlauf V37');
   assert.equal(manifest.shortcuts[0].url,'./#zuhause');
   for(const action of manifest.shortcuts)for(const icon of action.icons)await inspect(icon.src,group);
   assert.deepEqual(manifest.icons.map(i=>i.purpose),['any','any','maskable']);
   for(const icon of manifest.icons)await inspect(icon.src,group)
 }
}
await inspect('index.html');
for(const [name,expected] of Object.entries(release()))
 assert.equal(await content(name),expected,'Refresh with node design/release.mjs for '+name);
for(const name of practice){
 await inspect(name,extra);
 const hash=createHash('sha256').update(await readFile(join(dir,name))).digest('hex').slice(0,12);
 assert.ok(name.endsWith('-'+hash+'.webp'),'Stale practice image '+name)
}
for(const t of textures)await inspect(t,levelTextures.includes(t)?normal:extra);
for(const [name] of [...base,...wild,...leap,...turn,...watch,...sill,...river])await inspect(name,extra);
for(const [name] of [...base,...wild,...leap,...turn,...watch,...sill,...river]){
 if(!/^(motion|wild|wild-run|leap|watch|turn|focus|hearth|sill|river)-/.test(name))continue;
 const tag=createHash('sha256').update(await readFile(join(dir,name))).digest('hex').slice(0,12);
 assert.ok(name.endsWith('-'+tag+'.webp'),'Stale motion sheet '+name)
}
for(const path of ['assets/items.webp','assets/wohneiche.webp','assets/hinterseite.webp','assets/regal.webp','assets/rundweg.webp','woodland.webp','dens.webp','cascade.webp'])await inspect(path,extra);
for(const license of ['LICENSE','OFL-DMSans','OFL-Fraunces'])await inspect('assets/'+license+'.txt',extra);
for(const file of files.keys())assert.ok(normal.has(file)||extra.has(file),'Unused file '+file);
const html=await content('index.html');
const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
assert.equal(ids.length,new Set(ids).size);
assert.match(html,/apple-touch-icon".*sammy-v37-180\.png/);
assert.match(html,/apple-mobile-web-app-title" content="Sammy V37"/);
assert.match(html,/id="version" aria-label="Version 37">V37</);
assert.match(html,/id="game" aria-label="[^"]*vier Moosstufen/);
for(const [,id] of (await content('game.js')).matchAll(/\$\('([^']+)'\)/g))assert.ok(ids.includes(id),id);
for(const [,id] of html.matchAll(/<use href="#(.*?)"/g))assert.ok(ids.includes(id),id);
for(const size of [32,180,192,512,'maskable']){
 const p=await readFile(join(dir,'icons/sammy-v37-'+size+'.png'));
 const n=size==='maskable'?512:size;assert.equal(p.readUInt32BE(16),n);assert.equal(p.readUInt32BE(20),n)
}
for(const [name] of [...base,...wild,...leap,...turn,...watch,...sill])assert.ok(!normal.has(name),'3D cannot depend on '+name);
const bytes=names=>[...names].reduce((n,k)=>n+files.get(k),0);
console.log({files:files.size,allBytes:bytes(files.keys()),webGLWithIconsAndAudio:bytes(normal),
  texturesAtStart:bytes(levelTextures.map(t=>normalize(t))),otherAssets:bytes([...extra].filter(n=>!normal.has(n)))});
