import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {expression} from '../dist/reactions.js';
import {camera,project} from '../dist/follow.js';
import {sammy} from '../dist/animal.js';
import {hit,targets} from '../dist/targets.js';
import {Mesh,random,distance,add} from '../dist/mesh.js';

const quiet=()=>{};
const phones=[[320,740],[390,844],[768,1024]];
function advance(s,n,x=0,z=0){
 for(let f=0;f<n;f++)T.step(s,1/120,{x,z},quiet)
}
const onTree=(t,k)=>T.create({v:1,realm:'wild',z:t.z,x:t.x,mode:'top',tree:t.id,
 side:t.side,band:k,alt:T.branchHeight(t,k),found:[]});

test('All 22 reactions occur once per shuffle, including across a visit and the end of each bag',()=>{
 const ids=Object.keys(T.reactions);
 assert.equal(ids.length,22);
 for(const draw of [random(14),()=>0,()=>.999999]){
   const s=T.create(),pet=T.visitor(s);
   let last=null;
   for(let round=0;round<12;round++){
     const seen=new Set();
     for(let j=0;j<ids.length;j++){
       const actor=j%2?s:pet;
       const id=T.react(actor,draw);
       assert.notEqual(id,last);
       assert.equal(T.reactionText(actor),T.reactions[id]);
       seen.add(id);last=id
     }
     assert.deepEqual(seen,new Set(ids))
   }
   assert.equal('gesture' in T.snapshot(s),false);
   assert.equal('repertoire' in T.snapshot(s),false)
 }
});

test('Tapping again keeps the current pose and zoom and never accumulates a queue',()=>{
 const s=T.create(),rng=random(99);
 for(let i=0;i<80;i++){
   T.react(s,rng);
   advance(s,1+Math.floor(rng()*210));
   const a=expression(s),view=T.attention(s),f=camera(s,.46);
   T.react(s,rng);
   const b=expression(s);
   for(const k of Object.keys(a)){
     if((/^l[xyzc]$/.test(k)&&!a.left)||(/^r[xyzc]$/.test(k)&&!a.right))continue;
     assert.ok(Math.abs(a[k]-b[k])<1e-8,k+' '+a[k]+' '+b[k])
   }
   assert.equal('from' in s.gesture.from,false);
   assert.equal(view,T.attention(s));
   assert.ok(distance(f.eye,camera(s,.46).eye)<1e-8)
 }
 advance(s,2,0,1);assert.equal(s.groom,0);assert.ok(s.speed>0);
 assert.equal(T.reactionText(s),'')
});

test('Each gesture animates an articulated 3D model with finite vertices and ends without changing the stash',()=>{
 const s=T.create(),p=T.visitor(s),mesh=new Mesh(58000),signatures=new Set();
 const before=T.snapshot(s);
 p.portrait=true;
 for(const id of Object.keys(T.reactions)){
   p.gesture={id,side:1};
   const sample=[];
   for(const elapsed of [.1,.47,.74,1.14,1.63,2.1]){
     p.groom=T.GROOM-elapsed;p.time=elapsed;
     const v=expression(p);
     sample.push(v.pitch,v.roll,v.yaw,v.left,v.right,v.sweep);
     sammy(mesh.clear(),p,camera(p,.46).body,elapsed<1);
     assert.ok(mesh.n>10000&&mesh.vertices().every(Number.isFinite));
     assert.ok(mesh.triangles().every(i=>i<mesh.n))
   }
   signatures.add(JSON.stringify(sample));
   T.visit(s,p,.2);
   assert.equal(p.groom,0);assert.equal(expression(p).weight,0)
 }
 assert.equal(signatures.size,22);
 assert.deepEqual(T.snapshot(s),before)
});

test('The head and chest stay tappable while rotating. Sleep and exhibits take priority',()=>{
 const s=T.create(),p=T.visitor(s);
 for(const portrait of [true,false])for(const [w,h] of phones){
   p.portrait=portrait;
   for(let i=0;i<20;i++){
     p.turntable=i*Math.PI/10;
     const frame=camera(p,w/h),b=frame.body;
     const hits=targets(p,frame,w,h,[]);
     for(const loc of [frame.hero,add(add(b.origin,b.y,.82),b.z,.15)]){
       const q=project(frame,loc,w,h);
       assert.ok(q.x>0&&q.x<w&&q.y>h*.17&&q.y<h*.8);
       assert.equal(hit(hits,q.x,q.y)?.item.kind,'sammy')
     }
     assert.ok(!hit(hits,6,h*.2))
   }
   p.nap=1;assert.deepEqual(targets(p,camera(p,w/h),w,h,[]),[]);p.nap=0;
   p.exhibit=T.curios[0];assert.deepEqual(targets(p,camera(p,w/h),w,h,[]),[]);p.exhibit=null
 }
});

test('All perches accept a second tap and still let the player jump or climb immediately',()=>{
 for(const t of T.trees)for(const k of [0,1,2]){
   const s=onTree(t,k);
   T.action(s,'groom',quiet);advance(s,90);
   assert.ok(s.groom);
   for(const [w,h] of phones){
     const f=camera(s,w/h),q=project(f,f.hero,w,h),list=targets(s,f,w,h,[]);
     assert.equal(hit(list,q.x,q.y)?.item.kind,'sammy');
     for(let j=0;j<=k;j++)assert.equal(hit(list,w-42,T.bandRow(h,j)).item.band,j)
   }
   const id=s.gesture.id;
   T.action(s,'groom',quiet);assert.notEqual(s.gesture.id,id);
   assert.equal(s.alt,T.branchHeight(t,k));
   assert.ok(T.jumpTo(s,0,quiet));assert.equal(s.groom,0);
   T.action(s,'groom',quiet);assert.equal(s.groom,0);
   const b=onTree(t,k);
   T.action(b,'groom',quiet);advance(b,60);advance(b,1,0,-1);
   assert.equal(b.groom,0);assert.ok(b.inset>0);
   advance(b,Math.ceil(T.limbLength(t,k)*t.chord/t.span*120/2.72)+2,0,-1);
   assert.equal(b.mode,'climb')
 }
});

test('A 320 px portrait screen keeps the entire brush, lifted paw and ears in the close-up',()=>{
 const s=onTree(T.trees[0],2),m=new Mesh(56000);
 T.action(s,'groom',quiet);advance(s,90);
 for(const id of Object.keys(T.reactions))for(const side of [-1,1]){
   s.gesture={id,side};
   const f=camera(s,320/740);
   sammy(m.clear(),s,f.body,true);
   const v=m.vertices();
   for(let j=0;j<v.length;j+=12){
     const q=project(f,[v[j],v[j+1],v[j+2]],320,740);
     if(!q||q.x<0||q.x>320||q.y<105||q.y>575)assert.fail(id+' '+JSON.stringify(q))
   }
 }
});

test('The orbit stays clear of the perch when a reaction gives way to a jump',()=>{
 for(const t of T.trees){
   const s=onTree(t,2);
   let f=camera(s,.46);
   T.action(s,'groom',quiet);
   for(let n=0;n<40;n++){
     if(n===23)assert.ok(T.jumpTo(s,1,quiet));
     advance(s,4);
     const next=camera(s,.46,f,1/30);
     const hero=project(next,next.hero,390,844);
     assert.ok(hero&&hero.x>75&&hero.x<315&&hero.y>160&&hero.y<640);
     assert.ok(distance(next.eye,next.hero)>2.6);
     f=next
   }
   assert.equal(s.mode,'swing');assert.equal(s.groom,0)
 }
});

test('Steering has no delay, and the lifted paw is lowered over the first stride',()=>{
 const s=T.create();
 T.action(s,'groom',quiet);s.gesture.id='reach';s.gesture.side=1;
 advance(s,89);
 assert.equal(expression(s).right,1);
 advance(s,1,0,1);
 assert.ok(s.z>0&&s.speed>0);
 assert.equal(s.groom,0);
 assert.equal(expression(s).right,1);
 advance(s,8,0,1);
 const midway=expression(s).right;
 assert.ok(midway>.46&&midway<.54);
 const pet=T.visitor(s);
 assert.equal(expression(pet).right,0);
 advance(s,9,0,1);
 assert.equal(expression(s).right,0);
 assert.equal(s.releasePose,null)
});

test('Turning to the player works from either travel direction without moving the checkpoint',()=>{
 for(const z of [-1,1]){
   const s=T.create({v:1,realm:'wild',z:36,x:0,found:[]});
   advance(s,40,0,z);advance(s,155);
   const p={z:s.z,x:s.x};
   T.action(s,'groom',quiet);advance(s,107);
   const f=camera(s,.46);
   const facing=f.body.z.reduce((a,b,i)=>a+(f.eye[i]-f.body.origin[i])*b,0);
   assert.ok(facing>1);
   assert.deepEqual({z:s.z,x:s.x},p)
 }
});
