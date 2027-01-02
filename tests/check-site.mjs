import assert from 'node:assert/strict';
import {readFileSync,readdirSync,lstatSync} from 'node:fs';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
import {join,normalize} from 'node:path';
import {spawnSync} from 'node:child_process';
import {textures,levelTextures} from '../dist/light.js';
import * as river from '../dist/river-poses.js';
import * as base from '../dist/sammy.js';
import * as wild from '../dist/atlas.js';
import * as leap from '../dist/jump-poses.js';
import * as sill from '../dist/threshold.js';
import * as watch from '../dist/idle-poses.js';
import * as turn from '../dist/turn.js';
import * as practice from '../dist/practice.js';
import {release,revision} from '../design/release.mjs';
import {createHash} from 'node:crypto';
const dir=fileURLToPath(new URL('../dist/',import.meta.url));
// The standard npm command already enables V8's module parser. Keep
// direct invocation working without spawning a process per source file.
if(!vm.SourceTextModule){
 const result=spawnSync(process.execPath,['--experimental-vm-modules','--disable-warning=ExperimentalWarning',fileURLToPath(import.meta.url)],{stdio:'inherit'});
 if(result.error)throw result.error;
 process.exit(result.status??1)
}
const major=revision.slice(3);
const code=new Map(),imports=new Map();
function content(path){
 if(!code.has(path))code.set(path,readFileSync(join(dir,path),'utf8'));
 return code.get(path)
}
function dependencies(path,src){
 if(!imports.has(path)){
   try{
     if(path==='portrait-mode.js'){
       new vm.Script(src,{filename:path});imports.set(path,[])
     }else{
       const mod=new vm.SourceTextModule(src,{identifier:path});
       imports.set(path,mod.dependencySpecifiers)
     }
   }catch(error){throw new Error('Invalid JavaScript in '+path,{cause:error})}
 }
 return imports.get(path)
}
const files=new Map(),normal=new Set(),extra=new Set();
for(const name of readdirSync(dir,{recursive:true}).sort()){
 const st=lstatSync(join(dir,name));
 assert.ok(!st.isSymbolicLink(),'Unexpected symlink '+name);
 if(st.isFile())files.set(name,st.size);
}
function inspect(input,group=normal){
 const path=normalize(input.split('?')[0]);
 if(input.includes('?'))assert.ok(input.endsWith(revision),'Wrong version '+input);
 assert.ok(files.get(path),'Missing '+path);
 if(group.has(path))return;
 group.add(path);
 if(!/\.(js|css|html|webmanifest)$/.test(path))return;
 const src=content(path);
 assert.doesNotMatch(src,/jet[- ]?ski|squirrel[- ]splash|zombie-|v68\/|wald66\.|wald68\.|\.\.\//i,path);
 if(path.endsWith('.js')){
   for(const url of dependencies(path,src))inspect(url,group);
   for(const [,url] of src.matchAll(/\bfetch\(\s*['"]([^'"]+)['"]/g))inspect(url,group);
   if(path==='scene.js')for(const [,url] of src.matchAll(/['"]([\w./-]+\.(?:webp|svg))['"]/g))inspect(url,group);
   for(const [,url] of src.matchAll(/\bimport\(['"]([^'"]+)['"]/g))inspect(url,extra);
   for(const [,url] of src.matchAll(/new Worker\(new URL\(['"]([^'"]+)['"]/g))inspect(url,group);
 }else if(path.endsWith('.html')){
   for(const [,url] of src.matchAll(/(?:href|src)="(?!#)([^"]+)"/g))inspect(url,group);
 }else if(path.endsWith('.css')){
   for(const [,url] of src.matchAll(/url\(([^)]+)\)/g))inspect(url,group);
 }else{
   const manifest=JSON.parse(src);
   assert.equal(manifest.display,'standalone');assert.equal(manifest.orientation,'portrait');
   for(const k of ['id','start_url','scope'])assert.equal(manifest[k],'./');
   assert.equal(manifest.name,'Sammy Waldlauf V'+major);
   assert.equal(manifest.shortcuts[0].url,'./#zuhause');
   for(const action of manifest.shortcuts)for(const icon of action.icons)inspect(icon.src,group);
   assert.deepEqual(manifest.icons.map(i=>i.purpose),['any','any','maskable']);
   for(const icon of manifest.icons)inspect(icon.src,group)
 }
}
inspect('index.html');
for(const [name,expected] of Object.entries(release()))
 assert.equal(content(name),expected,'Refresh with node design/release.mjs for '+name);
// A stale atlas entry must not make an unused image look live. Every
// page needs a referencing frame, including the rear and close-up poses.
const atlas=new Set();
for(const {sheets,frames,rear=[],near=[],hearth=[]} of [base,wild,leap,turn,watch,sill,river,practice]){
 const used=new Set();
 for(const group of [frames,rear,near,hearth])for(const [id] of group){
   assert.ok(Number.isInteger(id)&&id>=0&&id<sheets.length,'Unknown sheet '+id);
   used.add(id)
 }
 for(const [id,page] of sheets.entries()){
   const name=typeof page==='string'?page:page[0];
   assert.ok(used.has(id),'Unused motion sheet '+name);
   atlas.add(name)
 }
}
for(const name of atlas){
 inspect(name,extra);
 const tag=createHash('sha256').update(readFileSync(join(dir,name))).digest('hex').slice(0,12);
 assert.ok(name.endsWith('-'+tag+'.webp'),'Stale motion sheet '+name)
}
for(const t of textures)inspect(t,levelTextures.includes(t)?normal:extra);
for(const license of ['LICENSE','OFL-DMSans','OFL-Fraunces'])inspect('assets/'+license+'.txt',extra);
for(const file of files.keys())assert.ok(normal.has(file)||extra.has(file),'Unused file '+file);
const html=content('index.html');
const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
assert.equal(ids.length,new Set(ids).size);
assert.match(html,new RegExp('apple-touch-icon".*sammy-v'+major+'-180[.]png'));
assert.ok(html.includes('apple-mobile-web-app-title" content="Sammy V'+major+'"'));
assert.ok(html.includes('id="version" aria-label="Version '+major+'">V'+major+'<'));
assert.match(html,/id="game" aria-label="[^"]*einem sanft abfallenden Moosweg/);
for(const [,id] of content('game.js').matchAll(/\$\('([^']+)'\)/g))assert.ok(ids.includes(id),id);
for(const [,id] of html.matchAll(/<use href="#(.*?)"/g))assert.ok(ids.includes(id),id);
for(const size of [32,180,192,512,'maskable']){
 const p=readFileSync(join(dir,'icons/sammy-v'+major+'-'+size+'.png'));
 const n=size==='maskable'?512:size;assert.equal(p.readUInt32BE(16),n);assert.equal(p.readUInt32BE(20),n)
}
for(const name of atlas)assert.ok(!normal.has(name),'3D cannot depend on '+name);
const bytes=names=>[...names].reduce((n,k)=>n+files.get(k),0);
console.log({files:files.size,allBytes:bytes(files.keys()),webGLWithIconsAndAudio:bytes(normal),
  texturesAtStart:bytes(levelTextures.map(t=>normalize(t))),otherAssets:bytes([...extra].filter(n=>!normal.has(n)))});
