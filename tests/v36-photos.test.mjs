import test from 'node:test';
import assert from 'node:assert/strict';
import * as Photos from '../dist/photos.js';

test('V36 · Gallery retries after an unavailable store, orders photos newest first and deletes one at a time',async t=>{
 const old=Object.getOwnPropertyDescriptor(globalThis,'indexedDB');
 t.after(()=>{if(old)Object.defineProperty(globalThis,'indexedDB',old);else delete globalThis.indexedDB});
 let id=0,opens=0;
 const rows=new Map();
 const store={
   add(entry){const key=++id;rows.set(key,{...entry,id:key});return {result:key}},
   delete(key){rows.delete(key);return {}},
   getAll:()=>({result:[...rows.values()]})
 };
 const db={transaction(name,mode){
   assert.equal(name,'pictures');assert.ok(['readonly','readwrite'].includes(mode));
   const tx={objectStore:()=>store};
   queueMicrotask(()=>tx.oncomplete());
   return tx
 }};
 Object.defineProperty(globalThis,'indexedDB',{configurable:true,value:{open(name){
   assert.equal(name,'sammy-waldlauf.photos');
   const request={result:db,error:Error('storage unavailable')};
   queueMicrotask(()=>++opens===1?request.onerror():request.onsuccess());
   return request
 }}});
 const image={place:'Kristallhöhle',day:2,blob:new Blob(['png'],{type:'image/png'})};
 await assert.rejects(Photos.save(image),/storage unavailable/);
 const first=await Photos.save(image);
 const second=await Photos.save({...image,place:'Alte Eiche'});
 assert.deepEqual((await Photos.list()).map(pic=>pic.id),[second,first]);
 await Photos.remove(second);
 const rest=await Photos.list();
 assert.equal(rest.length,1);assert.equal(rest[0].place,image.place);
 assert.equal(rest[0].blob.type,'image/png');
 assert.equal(opens,2)
});
