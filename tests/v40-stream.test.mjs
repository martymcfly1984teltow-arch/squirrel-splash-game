import test from 'node:test';
import assert from 'node:assert/strict';
import {Worker} from 'node:worker_threads';
import {once} from 'node:events';
import {valleyQueue} from '../dist/valley-flow.js';
import {growValley} from '../dist/valley-forest.js';
import {bounds} from '../dist/forest.js';
import {packStatic} from '../dist/static-mesh.js';
import {Mesh} from '../dist/mesh.js';
import {camera} from '../dist/follow.js';
import {renderer} from '../dist/renderer.js';
import {levelTextures} from '../dist/light.js';
import * as T from '../dist/trail.js';
import {renderingBudget} from '../dist/quality.js';

test('V40 · waterfall worker produces identical terrain, including the falls, turning around and resuming',async t=>{
 const url=new URL('../dist/forest-worker.js',import.meta.url);
 const script=`import {parentPort} from 'node:worker_threads';
   globalThis.self={name:'waterfall',postMessage:(data,transfer)=>parentPort.postMessage(data,transfer)};
   await import(${JSON.stringify(url.href)});
   parentPort.on('message',data=>self.onmessage({data}));`;
 const worker=new Worker(new URL('data:text/javascript,'+encodeURIComponent(script)));
 t.after(()=>worker.terminate());
 const scratch=new Mesh(9600);
 for(const start of [-10,0,40,90,120,160,100,90,30]){
   worker.postMessage(start);
   const [actual]=await once(worker,'message');
   assert.equal(actual.start,start);
   growValley(m=>{
     assert.deepEqual(actual.middle,bounds(m).middle);
     assert.deepEqual(actual.extent,bounds(m).extent);
     assert.ok(Buffer.from(actual.vertices.buffer).equals(Buffer.from(packStatic(m).buffer)));
     assert.deepEqual(actual.indices,new Uint16Array(m.triangles()))
   },start,start,scratch)
 }
});

test('V40 · one job at a time, no obsolete sections after teleport, late answer, restart or failure',()=>{
 const jobs=[],workers=[];
 const queue=valleyQueue(()=>{
   const w={postMessage:z=>jobs.push(z),terminate(){this.closed=true}};
   workers.push(w);return w
 });
 const resident=new Set();
 const reply=(start,w=workers.at(-1))=>w.onmessage({data:{start}});
 for(let j=0;j<90;j++)queue.plan(-10,20,resident);
 assert.deepEqual(jobs,[30]);
 queue.plan(70,120,resident);reply(30);
 assert.equal(queue.take(30),undefined);assert.deepEqual(jobs,[30,130]);
 reply(130);reply(60);assert.equal(queue.take(130).start,130);
 assert.equal(queue.take(130),undefined);
 resident.add(130);queue.plan(70,120,resident);assert.equal(jobs.length,3);
 queue.plan(100,160,resident);assert.equal(jobs.at(-1),90);
 assert.equal(queue.take(60),undefined);
 queue.stop();assert.ok(workers[0].closed);assert.ok(queue.needsPlan);
 queue.plan(-10,20,resident);assert.equal(queue.needsPlan,false);
 reply(90,workers[0]);assert.equal(queue.take(90),undefined);
 workers[1].onerror();assert.ok(workers[1].closed);assert.equal(queue.needsPlan,false);
 queue.plan(20,70,resident);assert.equal(workers.length,2);
 const unavailable=valleyQueue(()=>{throw Error('disabled')});
 unavailable.plan(-10,20,resident);assert.equal(unavailable.take(30),undefined)
});

test('V40 · a complete out-and-back walk consumes only prefetched slices after entry',()=>{
 const ready=new Map(),requests=[],used=[];
 // Pretend the background worker has finished before crossing a boundary.
 let handle;
 const feed=valleyQueue(()=>handle={postMessage:z=>requests.push(z),terminate(){this.closed=true}});
 const cache={plan:feed.plan,stop:feed.stop,take(z){const data=feed.take(z);used.push([z,!!data]);return data}};
 const gl=new Proxy({drawingBufferWidth:390,drawingBufferHeight:844,STATIC_DRAW:35044,STREAM_DRAW:35040},
   {get:(o,k)=>o[k]??(()=>true)});
 const render=renderer(gl,levelTextures,[{vertices:new Uint8Array(),indices:new Uint16Array()}],{},cache);
 const actor=new Mesh(),s=T.journey(T.create(),1);
 growValley((m,start)=>ready.set(start,{start,vertices:packStatic(m),indices:new Uint16Array(m.triangles()),...bounds(m)}));
 for(let step=0;step<=336;step++){
   s.z=168-Math.abs(168-step);
   render(camera(s,.46),actor,s);
   while(requests.length)handle.onmessage({data:ready.get(requests.shift())})
 }
 assert.deepEqual(used.filter(([,hit])=>!hit).map(([z])=>z),[-10,0,10,20]);
 assert.ok(used.filter(([,hit])=>hit).length>=26);
 const home=T.create();render(camera(home,.46),actor,home);assert.ok(handle.closed)
});

const run=(q,seconds,dt)=>{for(let i=0;i<Math.floor(seconds/dt);i++)q.sample(dt)};
test('V40 · locked 30 Hz recovers after a slowdown while repeated failed promotions back off',()=>{
 for(const profile of [0,1,2]){
   const q=renderingBudget(false,false,profile);
   run(q,4,.055);assert.ok(q.budget<q.ceiling);
   run(q,41,1/30);
   assert.equal(q.budget,q.ceiling);
   assert.equal(q.fine,profile!==1)
 }
 const q=renderingBudget(true);
 run(q,6,.05);const low=q.budget;
 for(let i=0;i<360&&q.budget===low;i++)q.sample(1/60);
 assert.ok(q.budget>low);
 run(q,1.3,.05);assert.equal(q.budget,low);
 run(q,4,1/60);assert.equal(q.budget,low);
 run(q,26,1/60);assert.equal(q.budget,q.ceiling)
});

test('V40 · the radar reuses compiled road paths across positions and map resets',async t=>{
 const before=Object.getOwnPropertyDescriptor(globalThis,'Path2D');
 const paths=new Set();
 globalThis.Path2D=class{moveTo(){}lineTo(){}};
 t.after(()=>{if(before)Object.defineProperty(globalThis,'Path2D',before);else delete globalThis.Path2D});
 const {mapView}=await import('../dist/map.js');
 let calls=0;
 const ctx=new Proxy({stroke(p){if(p){calls++;paths.add(p)}}},{get:(o,k)=>o[k]??(()=>{})});
 const radar=mapView({getContext:()=>ctx}),s=T.create();
 for(const z of [1,2,18,42,105,141,1]){
   s.z=z;radar.clear();radar.radar(s)
 }
 assert.equal(paths.size,6);
 assert.equal(calls,7*12)
});
