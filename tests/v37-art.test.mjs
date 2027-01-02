import test from 'node:test';
import assert from 'node:assert/strict';
import {sheets,frames} from '../dist/idle-poses.js';
import {sheets as motion,frames as stride} from '../dist/sammy.js';
import {sheets as jump,frames as leap} from '../dist/jump-poses.js';
import {sheets as river,frames as swim} from '../dist/river-poses.js';
import {cluster,brookFlowers,blossom} from '../dist/verge.js';
import {Mesh} from '../dist/mesh.js';
import {thresholdDetail,oakDeck,climbDetail} from '../dist/oak-canvas.js';

test('V37 · The new listening sequence and all movement crops fit inside their exact hashed pages',()=>{
 assert.equal(frames.length,24);
 assert.equal(sheets.length,1);assert.ok(sheets[0][1]*sheets[0][2]<2200000);
 for(const [pages,poses] of [[sheets,frames],[motion,stride],[jump,leap],[river,swim]]){
   for(const [index,x,y,w,h,dx,dy] of poses){
     const [,sw,sh]=pages[index];
     assert.ok(w>0&&h>0&&x>0&&y>0&&x+w<sw&&y+h<sh);
     assert.ok(Number.isFinite(dx+dy))
   }
 }
});

test('V37 · Branch, porch and lookout stay inside a balanced Canvas state, even in reduced motion',()=>{
 const render=(gentle,time)=>{
   let stack=0;const ops=[],gradient={addColorStop(){}};
   const c=new Proxy({globalAlpha:1,createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,save(){stack++},restore(){assert.ok(--stack>=0)}},
     {get:(target,k)=>target[k]??((...args)=>{assert.ok(args.every(Number.isFinite),String(k));ops.push([k,...args])})});
   const s={time,gentle,sky:{wind:.4}};
   thresholdDetail(c,s,180,802,542);thresholdDetail(c,s,180,802,542,1,true);
   oakDeck(c,-34,448,118);climbDetail(c,s,-34,118,1864,1.3,448,812);
   assert.equal(stack,0);assert.ok(ops.length>100);return ops
 };
 assert.deepEqual(render(true,1),render(true,4));
 assert.notDeepEqual(render(false,1),render(false,4))
});

test('V37 · Brook flowers sway above rooted stems with a bounded mesh',()=>{
 for(const o of brookFlowers){
   assert.ok(o.z<102||o.z>138);
   assert.equal(blossom(o,2,0).x,blossom(o,2,12).x);
   const m=new Mesh(512);
   cluster(m,[0,0,0],o,1,true);
   assert.ok(m.n<=208&&m.vertices().every(Number.isFinite));
   assert.ok(m.triangles().every(i=>i<m.n))
 }
});
