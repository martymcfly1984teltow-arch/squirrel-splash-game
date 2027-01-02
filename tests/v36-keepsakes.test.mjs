import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import * as Backup from '../dist/backup.js';
import {pawprints} from '../dist/undergrowth.js';
import {MAT} from '../dist/mesh.js';

const quiet=()=>{};
const reload=s=>T.create(JSON.parse(JSON.stringify(T.snapshot(s))));
const restore=s=>T.create(Backup.decode(Backup.encode(T.snapshot(s),s.album,s.hammer,false)).checkpoint);

test('V36 · The golden prints lead to a reachable fern and grant one star per collection',()=>{
 const s=T.create(),events=[];
 const emit=k=>events.push(k);
 Object.assign(s,T.goldenPaws[0]);
 assert.ok(T.byGoldenTrail(s));
 assert.equal(T.unearth(s,emit),false);
 const end=T.goldenPaws.at(-1);
 const x=(end.x-s.x)/(end.z-s.z);
 for(let i=0;i<360&&!T.canUnearth(s);i++)T.step(s,1/120,{z:1,x},quiet);
 assert.ok(T.canUnearth(s));
 assert.equal(T.unearth(s,emit),true);
 assert.equal(T.unearth(s,emit),false);
 assert.deepEqual(events,['fernStar']);
 assert.equal(s.album.items,0);
 for(const saved of [reload(s),restore(s)]){
   assert.equal(saved.album.fernStar,true);
   Object.assign(saved,T.fernCache);
   assert.equal(T.byGoldenTrail(saved),false);
   assert.equal(T.unearth(saved,emit),false)
 }
 const fresh=T.create(Backup.restart(null,s.album,false,1).checkpoint);
 Object.assign(fresh,T.fernCache);
 assert.ok(T.unearth(fresh,emit));
 assert.deepEqual(events,['fernStar','fernStar'])
});

test('V36 · Legacy pebble bits unlock the cave crystal only with all five valley finds',()=>{
 // Pre-V36 saves store five bits per forest and no separate crystal flag.
 const other=31|(31<<10),valley=31<<5;
 const old=T.snapshot(T.create());
 for(const missing of [32,64,128,256,512,0]){
   old.album.gems=other|(valley^missing);
   const s=T.create(old);
   for(const saved of [s,restore(s)])assert.equal(T.hasCrystal(saved.album),missing===0)
 }
 const fresh=Backup.restart(null,T.create(old).album,false,1);
 assert.equal(T.hasCrystal(fresh.album),false);
 assert.equal(fresh.album.gems,other);
 assert.equal(T.hasCrystal(T.create(fresh.checkpoint).album),false)
});

function footprints(z,wetPaws){
 const s=T.create();
 Object.assign(s,{z,wetPaws});
 for(let i=0;i<120&&!s.traces.length;i++)T.step(s,1/120,{z:1,x:0},quiet);
 assert.equal(s.traces.length,1);
 const materials=[];
 pawprints({ell:(p,size,color,material)=>materials.push(material)},s);
 return {trace:s.traces[0],materials}
}

test('V36 · Dry sand on both shores leaves a rim, wet forest soil leaves glossy paw pads',()=>{
 for(const z of [T.WATER-1.5,T.BANK+.18]){
   const {trace,materials}=footprints(z,0);
   assert.equal(trace.sand,true);
   assert.equal(trace.wet,0);
   assert.deepEqual(materials,Array(6).fill(MAT.stone))
 }
 const {trace,materials}=footprints(8,1);
 assert.equal(trace.sand,false);
 assert.ok(trace.wet>.18);
 assert.deepEqual(materials,Array(5).fill(MAT.gloss))
});
