import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import * as Backup from '../dist/backup.js';
import {reachBranch} from '../dist/controls.js';
import {camera,pose} from '../dist/follow.js';
import {limb,airPoint} from '../dist/forest.js';
import {moving} from '../dist/moving.js';
import {Mesh,distance} from '../dist/mesh.js';
import {targets,hit} from '../dist/targets.js';

const quiet=()=>{},rest={x:0,z:0};
const at=(z,x=0,data={})=>T.create({v:1,realm:'wild',length:T.LENGTH,z,x,found:[],...data});
const inside=(dir=1,gap=.3)=>at(T.axe.z-gap*dir,0,{mode:'den',den:0,denDir:dir,yaw:dir<0?Math.PI:0});
function step(s,n,emit=quiet,i=rest){for(let j=0;j<n;j++)T.step(s,1/120,i,emit)}
const sizes=[[320,568],[390,844],[768,1024]];

test('The axe can be dug up from both ends of the first hollow oak only once, independently of other rewards',()=>{
 for(const dir of [-1,1]){
   const s=inside(dir),events=[],emit=e=>events.push(e);
   s.hammer=true;s.album.items=37;s.found=[0];
   assert.equal(T.reachableTool(s),T.axe);
   assert.ok(T.takeTool(s,T.axe));assert.ok(!T.takeTool(s,T.axe));
   step(s,42,emit);assert.equal(s.dig,T.axe);
   const interrupted=T.create(T.snapshot(s));assert.equal(interrupted.mode,'den');assert.equal(interrupted.axe,false);
   T.action(s,'act',emit);step(s,320,emit);
   assert.deepEqual(events.filter(e=>e==='axe'||e==='hammer'),['axe']);
   assert.equal(events.filter(e=>e==='scratch').length,5);
   assert.ok(s.axe&&s.hammer);assert.equal(s.album.items,37);assert.deepEqual(s.found,[0]);
   assert.equal(T.reachableTool(s),null);assert.ok(!T.takeTool(s,T.axe));
   const copy=T.create(T.snapshot(s));assert.ok(copy.axe&&copy.hammer&&!T.reachableTool(copy));
 }
});

test('Walking past, jumping, taking the roof or cancelling before the reveal leaves the axe buried',()=>{
 for(const dir of [-1,1]){
   const walk=inside(dir,2);
   step(walk,360,quiet,{x:0,z:dir});assert.ok(!walk.axe);
   const skip=inside(dir);T.action(skip,'jump',quiet);assert.ok(skip.vault);
   assert.ok(!T.takeTool(skip,T.axe));step(skip,138);assert.ok(!skip.axe);
   const s=inside(dir);T.action(s,'act',quiet);step(s,54);
   assert.equal(s.dig,T.axe);step(s,2,quiet,{x:1,z:0});
   assert.ok(!s.dig&&!s.axe);assert.equal(T.reachableTool(s),T.axe)
 }
 const roof=at(T.axe.z,0,{mode:'roof',den:0});
 assert.equal(roof.mode,'roof');assert.ok(!T.takeTool(roof,T.axe));
 assert.ok(!T.takeTool(inside(),T.treasure));assert.ok(!T.takeTool(at(T.treasure.z),T.axe))
});

test('The axe paw is tappable from both directions on phones and tablets and the revealed mesh stays finite',()=>{
 for(const dir of [-1,1])for(const [w,h] of sizes){
   const s=inside(dir,1.52),f=camera(s,w/h),m=new Mesh(38000);
   const items=targets(s,f,w,h,moving(m,s,f,true));
   const p=items.find(a=>a.item===T.axe&&a.label==='paw');
   assert.ok(p&&p.x>21&&p.x<w-21);assert.equal(hit(items,p.x,p.y).item,T.axe);
   assert.ok(T.takeTool(s,p.item));
   for(let j=0;j<320&&!s.dig;j++)step(s,1);
   assert.equal(s.dig,T.axe);step(s,254);
   assert.ok(T.digging(s).present>.9);
   for(const detail of [false,true]){
     const view=camera(s,w/h);
     const spots=moving(m.clear(),s,view,detail);
     assert.ok(m.vertices().every(Number.isFinite)&&m.triangles().every(i=>i<m.n));
     assert.deepEqual(targets(s,view,w,h,spots),[])
   }
   step(s,94);assert.ok(s.axe);assert.equal(T.reachableTool(s),null)
 }
});

test('Both tools survive the oak circuit, backup, import and rollback. V15 saves default to no axe',()=>{
 const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
 const s=inside();s.axe=true;s.hammer=true;s.album.items=9;
 const home=T.aroundHome(s);
 const encoded=Backup.encode(T.snapshot(home),s.album,true,false);
 const record=Backup.decode(encoded);
 Backup.commit(storage,record);
 assert.equal(data.get(T.AXE),'found');assert.equal(data.get(T.HAMMER),'found');
 const restored=T.create(T.load(storage));
 assert.ok(restored.axe&&restored.hammer&&restored.homeRun.axe);
 const old=JSON.parse(encoded);delete old.checkpoint.axe;
 const legacy=Backup.decode(JSON.stringify(old));
 assert.ok(legacy.hammer&&!legacy.checkpoint.axe);
 old.checkpoint.axe='yes';assert.throws(()=>Backup.decode(JSON.stringify(old)));
 const before=new Map(data);
 assert.throws(()=>Backup.restart({...storage,removeItem:k=>{if(k===T.AXE)throw Error('quota');data.delete(k)}},s.album,false,1));
 assert.deepEqual(data,before);
 Backup.restart(storage,s.album,false,1);
 assert.ok(!T.load(storage).axe&&!data.has(T.AXE)&&!data.has(T.HAMMER))
});

test('A swipe up from Springen reaches every legal row in a centred portrait viewport, including the lowest from 12 m',()=>{
 for(const [w,h] of sizes)for(const level of [1,2]){
   const a={level,band:level,x:74+w*.71,y:h*.92,left:74,width:w};
   const point=(x,y)=>reachBranch(a,74+w*x,y,T.bandRow(h,0),T.bandSpacing(h));
   point(.71,a.y-7);assert.equal(a.band,level);
   for(const k of [0,1,2,1,0]){
     point(.89,T.bandRow(h,k));assert.equal(a.band,Math.min(k,level));assert.ok(!a.cancel)
   }
   point(.5,T.bandRow(h,0));assert.ok(a.cancel);
   point(.83,T.bandRow(h,1));assert.ok(!a.cancel);assert.equal(a.band,1)
 }
});

test('Every high-to-low jump crosses directly to a different oak, with a matching arc, safe resume and planted paws',()=>{
 for(const t of T.trees)for(const [k,j] of [[2,0],[2,1],[1,0]])for(const azimuth of [0,Math.PI]){
   const s=at(t.z,t.x,{mode:'top',tree:t.id,side:t.side,band:k,alt:4*(k+1),azimuth,axe:true});
   const other=T.partner(t),a=limb(t,k),b=limb(other,j),events=[];
   const emit=e=>events.push(e);
   assert.notEqual(t.id,other.id);assert.ok(T.jumpTo(s,j,emit));
   step(s,Math.floor(s.launch*120));assert.ok(s.depression>.7*(k-j));
   step(s,Math.floor(.61*s.duration*120));
   assert.ok(distance(pose(s).origin,airPoint(a,b,s.arc,(s.elapsed-s.launch)/s.duration))<.00001);
   const resume=T.create(T.snapshot(s));assert.equal(resume.tree,t);assert.equal(resume.band,k);
   for(let n=0;n<200&&s.mode==='swing';n++)step(s,1,emit);
   assert.equal(s.mode,'top');assert.equal(s.tree,other);assert.equal(s.band,j);
   assert.equal(s.alt,4*(j+1));assert.ok(distance(pose(s).origin,b)<1e-6);
   assert.deepEqual(events.filter(e=>['hop','twig','ground','gold'].includes(e)),['hop','twig']);
   assert.ok(s.axe&&s.plant>.18);assert.ok(!T.jumpTo(s,j+1,quiet))
 }
});
