import test from 'node:test';
import assert from 'node:assert/strict';
import {stat,readFile} from 'node:fs/promises';
import {levelTextures} from '../dist/light.js';
import {prepareTextures} from '../dist/textures.js';
import {frames,sheets,sizes} from '../dist/practice.js';
import {frames as moves,sheets as gestures,clip} from '../dist/atlas.js';
import {loadPractice} from '../dist/practice-motion.js';

function images(t){
 const waiting=new Set(),created=[],released=[],uploaded=[],deleted=[];
 // All image completions are driven by the test.
 const before=Object.getOwnPropertyDescriptor(globalThis,'Image');
 globalThis.Image=class{
   set src(v){this.name=v;waiting.add(this);created.push(this)}
   finish(){waiting.delete(this);this.onload?.()}
   removeAttribute(key){assert.equal(key,'src');released.push(this.name);waiting.delete(this)}
 };
 t.after(()=>{if(before)Object.defineProperty(globalThis,'Image',before);else delete globalThis.Image});
 let unit;
 const gl=new Proxy({
   TEXTURE0:0,activeTexture:i=>unit=i,
   createTexture:()=>({}),
   texImage2D(...args){uploaded.push([unit,args.at(-1).name])},
   deleteTexture(tex){deleted.push(tex)}
 },{get:(o,k)=>o[k]??(()=>{})});
 return {waiting,created,released,uploaded,deleted,gl}
}
test('WebGL uploads out-of-order images into stable slots, retaining just the hearth for 2D',async t=>{
 const {gl,waiting,created,released,uploaded}=images(t);
 const updates=[],batch=prepareTextures(gl,levelTextures,2,n=>updates.push(n));
 assert.equal(waiting.size,2);
 while(waiting.size){
   assert.ok(waiting.size<=2);
   [...waiting].at(-1).finish()
 }
 const result=await batch.ready;
 assert.equal(result.hearth,created[9]);
 assert.deepEqual(released.sort(),levelTextures.filter((_,i)=>i!==9).sort());
 assert.deepEqual(uploaded.sort((a,b)=>a[0]-b[0]),levelTextures.map((p,i)=>[i,p]));
 assert.deepEqual(updates,levelTextures.map((_,i)=>i+1))
});
test('Interrupted texture batches release GPU handles, stop decoders and ignore delayed completions',async t=>{
 const {gl,waiting,created,uploaded,deleted}=images(t);
 const a=prepareTextures(gl,levelTextures,2,()=>{});
 created[1].finish();
 const stale=created[0].onload;
 a.cancel();a.cancel();stale();
 assert.equal(await a.ready,null);assert.equal(waiting.size,0);
 assert.equal(uploaded.length,1);assert.equal(deleted.length,1);
 const b=prepareTextures(gl,levelTextures,4,()=>{});
 created.at(-1).finish();created.at(-1).onerror();
 await assert.rejects(b.ready,/Textur fehlt/);assert.equal(waiting.size,0);
 assert.equal(deleted.length,2)
});
test('Closing the shooting view cancels both outstanding pages',t=>{
 const {created,waiting}=images(t);
 const stop=loadPractice(assert.fail,assert.fail);
 created[0].finish();const late=created[1].onload;
 assert.equal(waiting.size,2);stop();late();assert.equal(waiting.size,0);
 assert.equal(created.length,3)
});
test('Cropped gestures keep complete clips on the same page. Shooting cells never read neighbours',()=>{
 const first=moves[clip.start][0];
 for(let i=clip.start;i<moves.length;i+=clip.steps){
   const pages=new Set(moves.slice(i,i+clip.steps).map(cell=>cell[0]));
   assert.equal(pages.size,1)
 }
 const pixels=arr=>arr.reduce((sum,[w,h])=>sum+w*h,0);
 assert.ok(pixels(gestures.slice(first).map(([,w,h])=>[w,h]))<13000000);
 assert.equal(sizes.length,sheets.length);
 assert.ok(pixels(sizes)<13000000);
 for(const [i,[page,x,y,,,l,t,w,h]] of frames.entries()){
   assert.ok(l>=0&&t>=0);
   for(const [p,a,b,,,,,u,v] of frames.slice(0,i)){
     if(page===p)assert.ok(a+u+4<=x||x+w+4<=a||b+v+4<=y||y+h+4<=b)
   }
 }
});
test('The shipped game uses one cover and no dormant border texture or obsolete home icons',async()=>{
 const root=new URL('../dist/',import.meta.url);
 for(const file of ['cover.webp','assets/abendlicht.jpeg','assets/waldrand.webp','icons/sammy-v34-512.png']){
   await assert.rejects(stat(new URL(file,root)),{code:'ENOENT'})
 }
 for(const file of ['index.html','trail.css','portrait-mode.css'])
   assert.ok((await readFile(new URL(file,root),'utf8')).includes('assets/abendlicht.webp'));
 const bytes=await Promise.all(levelTextures.map(url=>stat(new URL(url,root)).then(s=>s.size)));
 assert.ok(bytes.reduce((a,b)=>a+b,0)<5700000)
});
