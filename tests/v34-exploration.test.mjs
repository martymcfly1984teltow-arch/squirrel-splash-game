import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import * as G from '../dist/valley-guide.js';
import * as V from '../dist/valley.js';
import * as Save from '../dist/backup.js';
import {ActorMesh} from '../dist/mesh.js';
import {movingValley} from '../dist/valley-life.js';
import {targets,hit} from '../dist/targets.js';
import {camera} from '../dist/follow.js';

function stationary(z,mask=32){
 const s=T.journey(T.create(),1);s.z=z;s.album.valley=mask;V.enter(s);
 return s
}
test('The valley journal keeps the raft recipe hidden until Sammy opens the chest',()=>{
 const s=stationary(104);
 assert.doesNotMatch(G.journal(s),/Treibholz|Bauplan ansehen/);
 assert.equal(V.point(s).id,'plan');V.act(s,()=>{});
 assert.match(G.journal(s),/Bauplan ansehen/);
 const sketch=G.raftCard(s);
 assert.match(sketch,/Ranken/);assert.match(sketch,/Treibholz/);
 assert.ok(G.journal(s).includes('104 / 168 m'));
 for(const prop of V.props.filter(p=>['vine','wood','wood2'].includes(p.id))){
   assert.match(sketch,new RegExp(prop.z.toLocaleString('de-DE')+' m'))
 }
 const restored=Save.decode(Save.encode(T.snapshot(s),s.album,false,false));
 assert.equal(restored.album.valley,33);
 for(const mask of [16,3.8,1<<15,-1,'32']){
   assert.throws(()=>Save.decode(Save.encode(T.snapshot(s),{...s.album,valley:mask},false,false)))
 }
 const old=T.create();
 assert.ok(Save.decode(Save.encode(T.snapshot(old),old.album,false,false)).checkpoint)
});
test('On a portrait phone the actionable chest, wood and switch can be tapped, hidden pieces cannot',()=>{
 const pick=(s,id)=>{
   const list=targets(s,camera(s,390/844),390,844,[]);
   const mark=list.find(o=>o.item.id===id);
   if(mark){
     assert.ok(mark.x>=0&&mark.x<=390&&mark.y>=0&&mark.y<=844);
     assert.equal(hit(list,mark.x,mark.y).item.id,id)
   }
   return mark
 };
 const s=stationary(103.7);
 assert.ok(pick(s,'chest'));assert.ok(!pick(s,'wood'));
 V.act(s,()=>{});assert.ok(!pick(s,'chest'));assert.ok(pick(s,'wood'));
 const bridge=stationary(36,0);
 assert.ok(pick(bridge,'lever'));assert.ok(!pick(bridge,'bridge'));
 Object.assign(bridge.album,{built:true,plan:true,sling:true,kit:15,delivered:31});
 assert.ok(pick(bridge,'bridge'));V.hit(bridge,'bridge',()=>{});
 assert.ok(!pick(bridge,'bridge'));assert.ok(!pick(bridge,'lever'))
});
test('Animal and equipment meshes stay finite along the route, in motion and on board',()=>{
 const s=stationary(0),m=new ActorMesh();
 for(let i=0;i<=168;i+=2){
   s.z=i;s.time=i*.37;s.album.valley=i>=106?33:32;V.enter(s);
   if(i===116){s.album.valley=63;V.enter(s,{raft:true})}
   movingValley(m.clear(),s);
   assert.ok(m.vertices().every(Number.isFinite));
   assert.ok(m.triangles().every(j=>j<m.n));
   if([0,18,24,32,104,116,158].includes(i))assert.ok(m.n>180);
   assert.ok(m.n<10000)
 }
});
