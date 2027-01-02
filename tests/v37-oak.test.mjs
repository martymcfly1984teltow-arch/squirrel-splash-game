import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {house,doorPanel,oakVisitor} from '../dist/homestead.js';
import {sammy} from '../dist/animal.js';
import {roomWindow,roomLife} from '../dist/habitat.js';
import {camera,project} from '../dist/follow.js';
import {homeTree,forest} from '../dist/forest.js';
import {MAT,Mesh,distance,dot,sub} from '../dist/mesh.js';

const valid=m=>{
 assert.ok(m.count>0&&m.count%3===0);
 assert.ok(m.vertices().every(Number.isFinite));
 assert.ok(m.triangles().every(i=>i<m.n))
};
test('V53 · the home oak retains its door and clear circuit inside the existing terrain budget',()=>{
 const oak=new Mesh();
 house(oak,homeTree);valid(oak);
 const formerNest=homeTree.at(3.24,12.16,-.76);
 let eggs=0,lamp=0,arch=0;
 for(let i=0;i<oak.n*12;i+=12){
   const p=oak.v.subarray(i,i+3),kind=oak.v[i+11];
   if(kind===MAT.amber&&distance(p,homeTree.lamp)<.25)lamp++;
   if(kind===MAT.solid&&distance(p,formerNest)<.28&&oak.v[i+8]>.71)eggs++;
   // The centre of the passage must stay clear of overhanging new art.
   const q=sub(p,homeTree.root),z=dot(q,homeTree.front);
   if(z>1.17&&z<2.8&&Math.hypot(dot(q,homeTree.right)/.5,(p[1]-1.49)/.68)<1)arch++
 }
 assert.equal(eggs,0);assert.ok(lamp>80);
 assert.equal(arch,0);
 let count=0;
 forest(({m})=>{count+=m.n});
 assert.ok(count<500000);
 const door=new Mesh();
 doorPanel(door,homeTree,0);valid(door);
 const gold=door.vertices().filter((v,i)=>i%12===11&&v===MAT.gold).length;
 assert.ok(gold>300)
});

test('V53 · the raptor claw and visitor stay to the side of the viewpoint and blueprint',()=>{
 const s=T.oakClimb(T.create()),m=new Mesh();
 s.alt=12;
 house(m,homeTree);
 const horn=[],boards=[];
 for(let i=0;i<m.n*12;i+=12){
   const p=m.v.slice(i,i+3),kind=m.v[i+11];
   if(distance(p,homeTree.claw)>.63)continue;
   if(kind===MAT.gloss)horn.push(p);
   if(kind===MAT.joinery&&p[1]>=12.37)boards.push(p)
 }
 assert.ok(horn.length>120&&boards.length>=24);
 const top=Math.max(...boards.map(p=>p[1])),ys=horn.map(p=>p[1]);
 assert.ok(top>12.38&&top<12.5&&Math.min(...ys)>=top&&Math.min(...ys)<top+.05);
 assert.ok(Math.max(...ys)-top>.32);
 for(const summitView of [0,.5,1])for(const w of [320,390,540]){
   s.summitView=summitView;
   const f=camera(s,w/844),outline=horn.map(p=>project(f,p,w,844));
   const hero=project(f,f.hero,w,844),plan=project(f,homeTree.at(1.05,12.25,-.68),w,844);
   assert.ok(outline.every(p=>p.x>0&&p.x<hero.x-44&&p.x<plan.x-80&&p.y>220&&p.y<680));
   const xs=outline.map(p=>p.x);
   assert.ok(Math.max(...xs)-Math.min(...xs)>42);
   assert.ok(boards.every(p=>{const q=project(f,p,w,844);return q.x>0&&q.x<hero.x-36}));
   // The idle tail sweeps through this part of the picture. The claw
   // must remain between the tail and the camera throughout the reveal.
   if(w===390){
     const left=Math.min(...xs),right=Math.max(...xs),ys=outline.map(p=>p.y);
     const upper=Math.min(...ys),lower=Math.max(...ys),back=Math.max(...outline.map(p=>p.depth));
     for(const time of [0,1.2,6.8,12.8]){
       s.time=time;sammy(m.clear(),s,f.body,false);
       for(let i=0;i<m.n*12;i+=12){
         const q=project(f,m.v.subarray(i,i+3),w,844);
         if(q.x>=left&&q.x<=right&&q.y>=upper&&q.y<=lower)assert.ok(q.depth>back)
       }
     }
   }
 }
 const bird=time=>{
   s.time=time;oakVisitor(m.clear(),homeTree,s);valid(m);
   for(let i=0;i<m.n*12;i+=12)assert.ok(distance(m.v.subarray(i,i+3),homeTree.perch)<.48);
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
