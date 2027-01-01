import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import * as Backup from '../dist/backup.js';
import {homeTrack,homeTree,threshold} from '../dist/forest.js';
import {mapView} from '../dist/map.js';
import {camera,project} from '../dist/follow.js';
import {targets,hit} from '../dist/targets.js';
import {hearth} from '../dist/cabinet.js';
import {moving} from '../dist/moving.js';
import {Mesh,distance,MAT} from '../dist/mesh.js';
import {sheets,hearth as poses} from '../dist/turn.js';

const quiet=()=>{},walk=(p,n,z=1,x=0,emit=quiet)=>{
 for(let j=0;j<n;j++)T.step(p,1/120,{z,x},emit)
};
const sizes=[[320,740],[390,844],[390,650],[768,1024]];
test('The junction is tangent to the forest, the doorstep and the four spurs use the same oak',()=>{
 const r=T.routePoint(0,0,2.18),start=T.homePoint(0);
 for(const key of ['x','y','tx','ty'])assert.ok(Math.abs(start[key]-r[key])<1e-8);
 assert.ok(distance(homeTrack(T.HOME_GATE),homeTree.at(0,0,T.HOME_RADIUS))<1e-6);
 assert.ok(distance(homeTree.root,threshold)<2.13);
 assert.equal(T.exits.length,4);
 for(const gate of T.exits){
   assert.equal(gate.destination,T.regions[gate.id]);assert.equal(T.homeGate(gate),gate);
   assert.equal(gate.destination.open,gate.id===1);
   assert.equal(T.homeBranch(gate),gate.id===1?gate:null);
   assert.ok(T.homeGap(gate.z+T.HOME_LENGTH,gate.z)<1e-6)
 }
 assert.ok(T.HOME_WIDTH>=4);
 for(let z=0;z<T.HOME_LENGTH;z+=.2){
   const lane=homeTrack(z,T.HOME_LIMIT);
   assert.ok(distance(lane,homeTree.root)>3);
   assert.ok(distance(homeTrack(z,-T.HOME_LIMIT),lane)>3.7)
 }
});
test('A complete circuit in either direction never completes the forest or collects its treasures',()=>{
 for(const z of [-1,1])for(const x of [-T.HOME_LIMIT,0,T.HOME_LIMIT]){
   const run=T.create();run.album.items=1023;run.round=true;
   const s=T.aroundHome(run);s.x=x;
   const events=[],listener=k=>events.push(k);
   const maxSteps=Math.ceil(120*(T.HOME_RADIUS-x)*Math.PI*2/T.speeds[1])+95;
   let prev=homeTrack(s.z,x);
   for(let j=0;j<maxSteps&&!events.includes('homeLap');j++){
     walk(s,1,z,0,listener);
     const here=homeTrack(s.z,x);
     assert.ok(distance(prev,here)<.024);
     assert.equal(s.mode,'walk');assert.equal(s.status,'play');assert.equal(s.x,x);
     assert.equal(T.near(s),null);assert.equal(T.mouth(s),null);
     prev=here
   }
   assert.deepEqual(events.filter(x=>x!=='birdsong'),['homeLap']);
   assert.ok(Math.abs(T.homeGap(s.z,T.HOME_GATE))<.035);
   assert.equal(run.z,0);assert.equal(run.status,'play');assert.deepEqual(s.found,[])
 }
 const s=T.aroundHome(T.create());walk(s,1670);
 assert.equal(s.album.items,0);assert.deepEqual(s.found,[]);assert.ok(!s.round)
});
test('An aimed jump crosses the seam in both directions and respects both edges',()=>{
 for(const sign of [-1,1]){
   const s=T.aroundHome(T.create());s.z=T.wrapHome(-sign*.31);
   assert.ok(T.prepare(s));walk(s,90,sign);
   const aim=T.plan(s);T.release(s,quiet);
   let last=homeTrack(s.z,s.x),arc=0;
   while(s.bound){
     walk(s,1,0);arc=Math.max(arc,s.h);
     const p=homeTrack(s.z,s.x,s.h);assert.ok(distance(last,p)<.085);
     last=p
   }
   assert.ok(Math.abs(T.homeGap(s.z,aim.toZ))<1e-6);assert.ok(arc>.88);
   walk(s,265,0,sign);assert.equal(s.x,sign*T.HOME_LIMIT);
   assert.ok(T.prepare(s));walk(s,84,0,sign);assert.equal(T.plan(s).range,0)
 }
});
test('The exact suspended branch jump resumes after sleep and a trip round the oak. Backups keep both positions',()=>{
 const t=T.trees[0],run=T.create({v:1,realm:'wild',found:[1],x:t.x,z:t.z,mode:'top',tree:t.id,band:2,alt:12});
 run.hammer=true;run.album.items=5;
 assert.ok(T.jumpTo(run,0,quiet));walk(run,71,0);
 const control=structuredClone(run),s=T.aroundHome(run),p=T.visitor(s);
 p.nap=.001;for(let i=0;i<345;i++)T.visit(s,p,1/60);
 walk(s,890);assert.equal(s.album.day,2);assert.equal(run.elapsed,control.elapsed);
 const snapshot=T.snapshot(s);
 assert.equal(snapshot.z,t.z);assert.equal(snapshot.homeWalk.z,s.z);
 const write=Backup.encode(snapshot,s.album,true,false);
 const loaded=T.create(Backup.decode(write).checkpoint);
 assert.equal(loaded.z,s.z);assert.equal(loaded.homeDistance,s.homeDistance);
 assert.equal(loaded.homeRun.tree,t);assert.equal(loaded.album.day,2);
 assert.equal(T.backToRun(s),run);assert.equal(run.album.day,2);
 walk(run,254,0);walk(control,254,0);
 assert.equal(run.tree,control.tree);assert.equal(run.alt,control.alt);
 assert.deepEqual(run.found,control.found);assert.ok(run.hammer);
 assert.ok(!T.create({...snapshot,homeWalk:{z:Infinity,x:0}}).homeRun)
});
test('The courtyard camera keeps the resident in frame and the door reachable on narrow and wide phones',()=>{
 for(const [w,h] of sizes){
   const s=T.aroundHome(T.create()),frame=camera(s,w/h);
   const q=project(frame,threshold,w,h);
   assert.ok(q.x>0&&q.x<w&&q.y>h*.17&&q.y<h*.72);
   assert.equal(hit(targets(s,frame,w,h,[]),q.x,q.y)?.item.kind,'nest');
   for(const direction of [0,1])for(const edge of [-T.HOME_LIMIT,0,T.HOME_LIMIT]){
     let last;
     for(let j=0;j<=96;j++){
       Object.assign(s,{z:j*T.HOME_LENGTH/96,x:edge,reverse:direction,drive:1});
       const f=camera(s,w/h,last,1/30),a=project(f,f.hero,w,h);
       assert.ok(f.vp.every(Number.isFinite));
       assert.ok(a.x>w*.08&&a.x<w*.92&&a.y>h*.24&&a.y<h*.77);
       if(last)assert.ok(distance(last.eye,f.eye)<.9);
       last=f
     }
   }
 }
});
test('The rug, sitting pose, all ten shelf models and taps align with the interior art',()=>{
 const pet=T.visitor(T.create());pet.album.items=1023;
 const m=new Mesh();
 for(const [w,h] of sizes){
   const a=w/h,v=T.hearthView(a),f=camera(pet,a),feet=project(f,f.body.origin,w,h);
   assert.ok(Math.abs(feet.y/h-v.rug)<1e-6);
   hearth(m.clear(),pet,a);assert.ok(m.n>1200&&m.vertices().every(Number.isFinite));
   assert.equal(m.v[11],MAT.room);
   moving(m.clear(),pet,f,true);assert.ok(m.vertices().every(Number.isFinite));
   const points=targets(pet,f,w,h,[]);
   for(const item of T.curios){
     const slot=T.shelf(item,a);
     assert.equal(hit(points,slot.x*w,slot.y*h-12)?.item,item)
   }
 }
 assert.equal(poses.length,12);
 for(const [page,x,y,w,h] of poses){
   const [key,W,H]=sheets[page];assert.match(key,/^hearth-0-[0-9a-f]{12}\.webp$/);
   assert.ok(x>=0&&y>=0&&x+w<=W&&y+h<=H)
 }
});
test('The pointer travels around the oak while every route stays inside the map',()=>{
 const pointers=[],nodes=[];
 const ctx=new Proxy({lineTo:(x,y)=>nodes.push([x,y]),translate:(x,y)=>pointers.push([x,y])},{get:(o,k)=>o[k]||quiet});
 const radar=mapView({getContext:()=>ctx,ownerDocument:{getElementById:()=>({getContext:()=>ctx})}});
 const s=T.aroundHome(T.create());
 for(let j=0;j<4;j++){s.z=j*T.HOME_LENGTH/4;radar.radar(s)}
 const arrow=pointers.filter(([x])=>x<138);
 assert.equal(new Set(arrow.map(a=>a.map(Math.round).join('/'))).size,4);
 assert.ok(nodes.filter(([x,y])=>x>20||y>20).every(([x,y])=>x>=0&&x<720&&y>=0&&y<342))
});
