import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {track,cachePoint,forest} from '../dist/forest.js';
import {MAT,distance} from '../dist/mesh.js';

test('V47 · both loops meet level supports without ledges or abrupt changes of grade',()=>{
 const h=T.elevation,step=.02;
 for(let i=0;i*step<=T.LENGTH;i++){
   const z=i*step,y=h(z),rise=h(z+step)-y;
   assert.ok(y>=-.61&&y<=4);
   assert.ok(Math.abs(rise)<step*.17,'grade at '+z);
   assert.ok(Math.abs(rise-y+h(z-step))<step*step*.09,'curvature at '+z)
 }
 for(const z of [0,T.LENGTH,T.UNDER,...T.dens.flatMap(d=>[d.z,d.end])]){
   assert.ok(Math.abs(h(z))<1e-8);
   assert.ok(Math.abs(h(z+step)-h(z-step))<1e-6)
 }
 for(const z of T.LINKS)for(const d of [-1,0,1]){
   assert.equal(h(z+d),h(z));
   if(T.brookAt(z+d))assert.ok(h(z)-T.brookAt(z+d).y>.2)
 }
 for(let z=T.OVER-T.HALF_DECK;z<=T.OVER+T.HALF_DECK;z+=.1)assert.equal(h(z),4)
});

test('V47 · unobstructed ground acorns keep their save slots and have no crosswise bark',()=>{
 const targets=[[24,-1.26,58.25,-1],[25,1.28,73.62,1],[26,1.25,109.45,0]];
 const positions=targets.map(([id,x,z,side])=>{
   const o=T.finds[id];
   assert.deepEqual([o.id,o.x,o.z,o.side,o.kind],[id,x,z,side,'nut']);
   assert.ok(distance(cachePoint(o),track(z,x,side,.204))<1e-6);
   const saved={...T.snapshot(T.create()),z,x,side,found:[id]};
   const s=T.create(saved);
   assert.deepEqual(s.found,[id]);
   assert.equal(T.pointTo(s,o,()=>{}),false);
   assert.deepEqual(T.snapshot(s).found,[id]);
   return track(z,x,side)
 });
 // Probe the actual static mesh at each former obstacle centre.
 forest(({m})=>{
   for(let i=0;i<m.n*12;i+=12){
     if(m.v[i+11]!==MAT.bark)continue;
     for(const [x,y,z] of positions){
       const dy=m.v[i+1]-y;
       if(dy>.09&&dy<.85)
         assert.ok((m.v[i]-x)**2+(m.v[i+2]-z)**2>.27**2,'bark at '+[x,y,z])
     }
   }
 })
});
