import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import * as Backup from '../dist/backup.js';

const bankTree=0;
const backup=s=>Backup.encode(T.snapshot(s),s.album,s.hammer,false);

test('V42 · One log per fallen tree requires the axe and stays separate from the slingshot kit',()=>{
 const s=T.create();
 Object.assign(s.album,{pantry:19,cargo:3,plan:true,kit:2});
 assert.equal(T.timberNote(s.album),'');
 assert.equal(T.collectTimber(s,bankTree),false);
 assert.equal(T.hasTimber(s,bankTree),false);
 s.axe=true;
 for(const bad of [null,-1,'0',.5,32,NaN])assert.equal(T.collectTimber(s,bad),false);
 assert.equal(T.collectTimber(s,bankTree),true);
 assert.equal(T.collectTimber(s,bankTree),false);
 assert.equal(T.hasTimber(s,bankTree),true);
 assert.equal(T.hasTimber(s,32),false);
 assert.equal(s.album.timberCount,1);
 assert.match(T.timberNote(s.album),/1 Holzscheit im Vorrat/);
 assert.equal(s.album.kit,2);
 assert.equal(s.album.cargo,3);
 assert.equal(s.album.pantry,19);
 assert.equal(s.album.items,0)
});

test('V42 · The wood supply survives day changes, local and portable saves, and a fresh run',()=>{
 const s=T.create(),data=new Map();
 const storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
 s.axe=true;
 T.collectTimber(s,bankTree);
 T.newDay(s);
 const home=T.aroundHome(s);
 Backup.commit(storage,Backup.decode(backup(home)));
 assert.equal(T.readNest(storage).timberCount,1);
 const restored=T.backToRun(T.create(T.load(storage)));
 const fresh=T.create(Backup.restart(storage,restored.album,false,1).checkpoint);
 assert.equal(fresh.axe,false);
 for(const run of [s,restored,fresh,T.create(T.load(storage))]){
   assert.equal(run.album.timberCount,1);
   assert.ok(T.hasTimber(run,bankTree));
   run.axe=true;
   assert.equal(T.collectTimber(run,bankTree),false)
 }
 fresh.album.timberCount=0;
 const spent=T.create(Backup.decode(backup(fresh)).checkpoint);
 assert.ok(T.hasTimber(spent,bankTree));
 assert.equal(T.timberNote(spent.album),'');
 assert.equal(T.collectTimber(spent,bankTree),false)
});

test('V42 · Legacy saves allow a first cut, invalid tree marks or excess logs fail import',()=>{
 const legacy=JSON.parse(backup(T.create()));
 assert.equal(legacy.album.timber,undefined);
 assert.equal(legacy.album.timberCount,undefined);
 const s=T.create(Backup.decode(JSON.stringify(legacy)).checkpoint);
 s.axe=true;
 assert.ok(T.collectTimber(s,bankTree));
 for(const [timber,timberCount] of [[undefined,1],[1,2],[1,-1],[1,.5],[1,'1'],['1',1],[1<<20,1]]){
   const album={...legacy.album,timber,timberCount};
   assert.throws(()=>Backup.decode(JSON.stringify({...legacy,album})),/timber/)
 }
});
