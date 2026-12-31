import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {project,camera} from '../dist/follow.js';
import {forest,threshold,homeTree} from '../dist/forest.js';
import {doorPanel} from '../dist/homestead.js';
import {Mesh,MAT,distance} from '../dist/mesh.js';
import {moving} from '../dist/moving.js';
import {targets,hit} from '../dist/targets.js';
import {readPad} from '../dist/controls.js';
import {cupboard} from '../dist/cabinet.js';

const phones=[[320,740],[390,844],[768,1024]];
const fresh=(z=0,other={})=>T.create({v:1,realm:'wild',x:0,z,found:[],...other});
const silent=()=>{};
function run(s,frames,x=0,z=0){
 for(let f=0;f<frames;f++)T.step(s,1/120,{x,z,sprint:true},silent)
}
function validate(m){
 assert.ok(m.n&&m.count&&m.vertices().every(Number.isFinite));
 assert.ok(m.triangles().every(i=>i<m.n))
}

test('The door itself accepts a tap from the path across the last bend',()=>{
 for(const [w,h] of phones)for(const z of [146.5,148,150,151.5].map(T.station)){
   const s=fresh(z),f=camera(s,w/h),p=project(f,threshold,w,h);
   assert.ok(p.x>0&&p.x<w&&p.y<h*.79&&p.y>h*.165);
   const options=targets(s,f,w,h,[]);
   assert.equal(hit(options,p.x,p.y)?.item.kind,'nest');
   assert.ok(options.some(o=>o.item.kind==='nest'&&o.label==='Kobel'))
 }
 const pad={mapping:'standard',connected:true,axes:[],buttons:[]};
 pad.buttons[11]={pressed:true};
 assert.deepEqual(readPad(pad).buttons,['home'])
});
test('The moving camera frames the visitor and the sill on a short and tall portrait screen',()=>{
 const s=fresh(33),pet=T.visitor(s),m=new Mesh();
 pet.outside=true;
 for(const [w,h] of phones)for(const turn of [-.31,0,.31])for(const t of [0,.12,.43,.69,.97,1.22,1.34]){
   Object.assign(pet,{outlook:turn,entering:t>0,doorTime:t,time:2+t});
   const f=camera(pet,w/h);
   assert.ok(f.porch);
   for(const p of [f.hero,homeTree.door]){
     const q=project(f,p,w,h);
     assert.ok(q.x>w*.09&&q.x<w*.91&&q.y>h*.16&&q.y<h*.79,w+' '+JSON.stringify(q))
   }
   if(turn===0&&w===390){
     moving(m.clear(),pet,f,true);validate(m)
   }
 }
 const closed=new Mesh(),opened=new Mesh();
 doorPanel(closed,homeTree,0);doorPanel(opened,homeTree,1.26);
 validate(closed);validate(opened);assert.equal(opened.n,closed.n);
 assert.ok(distance(opened.v.subarray(0,3),closed.v.subarray(0,3))>.35)
});
test('A visit has no effect on a suspended twelve-to-four metre jump or its landing',()=>{
 for(const rate of [24,30,60,120]){
   const tree=T.trees[0],s=fresh(tree.z,{x:tree.x,mode:'top',tree:tree.id,band:2,alt:12});
   s.album=T.archive({items:7,pantry:24,day:4});
   const control=structuredClone(s);
   for(const p of [s,control]){
     assert.ok(T.jumpTo(p,0,silent));run(p,78);assert.equal(p.mode,'swing')
   }
   const before=structuredClone(s);
   const pet=T.visitor(s);pet.outside=pet.entering=true;
   for(let j=0;j<rate*2;j++){
     T.visit(s,pet,1/rate);
     if((j+1)/rate<1.45)assert.ok(pet.outside)
   }
   assert.equal(pet.fade,0);assert.ok(!pet.outside&&!pet.entering);
   assert.equal(camera(pet,.46).room,true);
   assert.deepEqual(s,before);
   run(s,246);run(control,246);assert.equal(s.mode,'top');assert.equal(s.alt,4);
   assert.deepEqual(T.snapshot(s),T.snapshot(control))
 }
});
test('Clumps have fixed roots and mobile tips, the furnished room has a dedicated light source',()=>{
 let vertices=0,roots=0,tips=0,sections=0;
 forest(({m})=>{
   vertices+=m.n;
   const before=roots;
   for(let i=11;i<m.n*12;i+=12)if(m.v[i]===MAT.sedge){
     if(m.v[i-1]===0)roots++;
     if(m.v[i-1]>.95)tips++
   }
   if(roots>before)sections++
 });
 assert.ok(vertices<500000&&sections>=18&&roots>1000&&tips>1000);
 const m=new Mesh();cupboard(m,T.visitor(fresh()));validate(m);
 assert.ok(m.vertices().some((v,i)=>i%12===11&&v===MAT.amber))
});
test('Acceleration, turn lean and jump preload ease in and settle at rest',()=>{
 const s=fresh(99);
 run(s,38,0,1);assert.ok(s.speed>4);
 run(s,13,1,.2);assert.ok(Math.abs(s.bank)>.01);
 run(s,107);assert.ok(Math.abs(s.bank)<.001);assert.ok(s.speed<.01);
 assert.ok(T.prepare(s));run(s,10);const first=s.compression;
 run(s,83);assert.ok(first>0&&s.compression>first&&s.compression<1);
 T.release(s,silent);run(s,134);assert.ok(s.compression<.001&&!s.bound)
});
