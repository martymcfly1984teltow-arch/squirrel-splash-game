import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {house,doorPanel,oakVisitor} from '../dist/homestead.js';
import {roomWindow,roomLife} from '../dist/habitat.js';
import {camera,project} from '../dist/follow.js';
import {homeTree,forest} from '../dist/forest.js';
import {MAT,Mesh,distance,dot,sub} from '../dist/mesh.js';

const valid=m=>{
 assert.ok(m.count>0&&m.count%3===0);
 assert.ok(m.vertices().every(Number.isFinite));
 assert.ok(m.triangles().every(i=>i<m.n))
};
test('V37 · the home oak retains its door, nest and clear circuit inside the existing terrain budget',()=>{
 const oak=new Mesh();
 house(oak,homeTree);valid(oak);
 let eggs=0,lamp=0,arch=0;
 for(let i=0;i<oak.n*12;i+=12){
   const p=oak.v.subarray(i,i+3),kind=oak.v[i+11];
   if(kind===MAT.amber&&distance(p,homeTree.lamp)<.25)lamp++;
   if(kind===MAT.solid&&distance(p,homeTree.nest)<.28&&oak.v[i+8]>.71)eggs++;
   // The centre of the passage must stay clear of overhanging new art.
   const q=sub(p,homeTree.root),z=dot(q,homeTree.front);
   if(z>1.17&&z<2.8&&Math.hypot(dot(q,homeTree.right)/.5,(p[1]-1.49)/.68)<1)arch++
 }
 assert.ok(eggs>100&&lamp>80);
 assert.equal(arch,0);
 let count=0;
 forest(({m})=>{count+=m.n});
 assert.ok(count<500000);
 const door=new Mesh();
 doorPanel(door,homeTree,0);valid(door);
 const gold=door.vertices().filter((v,i)=>i%12===11&&v===MAT.gold).length;
 assert.ok(gold>300)
});

test('V37 · the woven nest and its visitor stay to the side of the viewpoint and blueprint',()=>{
 const s=T.oakClimb(T.create()),m=new Mesh();
 s.alt=12;
 for(const summitView of [0,.5,1])for(const w of [320,390,540]){
   s.summitView=summitView;
   const f=camera(s,w/844),nest=project(f,homeTree.nest,w,844);
   const hero=project(f,f.hero,w,844),plan=project(f,homeTree.at(1.05,12.25,-.68),w,844);
   assert.ok(nest.x>0&&nest.x<hero.x-44&&nest.x<plan.x-80);
   assert.ok(nest.y>220&&nest.y<680)
 }
 const bird=time=>{
   s.time=time;oakVisitor(m.clear(),homeTree,s);valid(m);
   for(let i=0;i<m.n*12;i+=12)assert.ok(distance(m.v.subarray(i,i+3),homeTree.nest)<1);
   return m.vertices().slice()
 };
 assert.notDeepEqual(bird(0),bird(.74));
 s.gentle=true;assert.deepEqual(bird(0),bird(.74))
});

test('V37 · the lamp, canopy and droplets in the room respect motion settings and restore drawing state',()=>{
 const s=T.visitor(T.create()),noop=()=>{};
 function windowView(time){
   let depth=0;
   const dots=[];
   const gradient=()=>({addColorStop:noop});
   const c=new Proxy({globalAlpha:1,save(){depth++},restore(){depth--},
     ellipse(...args){assert.ok(args.every(Number.isFinite));dots.push(args)},
     createRadialGradient:gradient,createLinearGradient:gradient},
     {get:(o,k)=>o[k]??noop});
   s.time=time;roomWindow(c,s,390,844);
   assert.equal(depth,0);
   assert.ok(dots.some(([x,y,w])=>x===255&&y===406&&w===129));
   const foreground=dots.length;
   roomLife(c,s,390,844,null,true);
   assert.ok(!dots.slice(foreground).some(([x,y,w])=>x===255&&y===406&&w===129));
   assert.equal(depth,0);return dots
 }
 s.sky.rain=0;
 assert.notDeepEqual(windowView(.2),windowView(1.5));
 s.sky.rain=1;s.gentle=true;
 const wet=windowView(.2);
 assert.deepEqual(wet,windowView(9));
 assert.ok(wet.length>=24)
});
