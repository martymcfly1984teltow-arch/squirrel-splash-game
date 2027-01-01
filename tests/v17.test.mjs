import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import * as Backup from '../dist/backup.js';
import {camera,project} from '../dist/follow.js';
import {Mesh} from '../dist/mesh.js';
import {moving} from '../dist/moving.js';
import {targets,hit} from '../dist/targets.js';

const noop=()=>{},rest={x:0,z:0};
const at=(o,album={},data={})=>T.create({v:1,realm:'wild',length:T.LENGTH,z:o.z,x:o.x,side:o.side,found:[],album,...data});
const act=(s,emit=noop)=>T.action(s,'act',emit);
const wait=(s,n,emit=noop,input=rest)=>{for(let i=0;i<n;i++)T.step(s,1/120,input,emit)};
const restore=s=>T.create(Backup.decode(Backup.encode(T.snapshot(s),s.album,s.hammer,false)).checkpoint);
function* permutations(list){
 if(!list.length){yield [];return}
 for(const item of list)for(const tail of permutations(list.filter(o=>o!==item)))yield [item,...tail]
}

test('All 120 delivery orders keep a single physical copy of each piece with the correct location',()=>{
 let attempts=0;
 for(const order of permutations(T.parts)){
   attempts++;
   let run=at(order[0],{},{hammer:true});
   for(const [index,o] of order.entries()){
     Object.assign(run,{z:o.z,x:o.x,side:o.side});
     assert.equal(T.place(run),o.place);assert.equal(T.workAction(run),'take');
     act(run);assert.equal(T.cargo(run),o);
     assert.equal(T.partCount(run),index);
     assert.equal(T.inForest(run,o),false);
     assert.equal(T.parts.filter(p=>T.inForest(run,p)).length,4-index);
     const loaded=restore(run);
     assert.equal(T.cargo(loaded),o);
     if(index<4){
       const next=order[index+1],other=at(next,loaded.album);
       assert.equal(T.workAction(other),'');
       assert.equal(T.pointTo(other,next,noop),false);
       act(other);assert.equal(T.cargo(other),o);assert.ok(T.inForest(other,next))
     }
     const door=T.courtyard(loaded);
     assert.equal(T.workAction(door),'');act(door);assert.equal(T.cargo(door),o);
     const dock=T.workshop(loaded);
     assert.equal(T.workAction(dock),'deposit');act(dock);
     assert.equal(T.cargo(dock),null);assert.ok(T.delivered(dock,o));
     assert.equal(T.partCount(dock),index+1);
     assert.equal(T.workAction(dock),index===4?'build':'');
     assert.ok(!dock.album.built);
     run=T.backToRun(restore(dock));
     assert.equal(run.z,o.z);assert.equal(run.x,o.x);assert.equal(run.side,o.side);
     assert.equal(T.workAction(run),'');assert.equal(T.pointTo(run,o,noop),false)
   }
   assert.equal(run.album.delivered,T.ALL_PARTS)
 }
 assert.equal(attempts,120)
});

test('The fifth piece stays loose until the hammer is used. Interrupting assembly is safe',()=>{
 const run=at(T.parts[4],{delivered:15},{axe:true});
 act(run);
 const dock=T.workshop(run);act(dock);
 assert.equal(T.workAction(dock),'');act(dock);wait(dock,300);
 assert.ok(!dock.album.built&&!dock.assembly);
 const site=T.workshop(at(T.parts[4],dock.album,{hammer:true}));
 assert.equal(site.axe,false);assert.equal(T.workAction(site),'build');
 act(site);assert.equal(T.prepare(site),false);
 wait(site,174);assert.ok(site.assembly&&!site.album.built);
 const again=restore(site);
 assert.ok(!again.assembly&&T.byBench(again));assert.equal(T.workAction(again),'build');
 const log=[],emit=k=>log.push(k);
 act(again,emit);wait(again,100,emit);act(again,emit);
 wait(again,Math.ceil(T.BUILD_TIME*120)-84,emit,{x:1,z:0});
 assert.deepEqual(log.filter(x=>['knock','built'].includes(x)),['knock','knock','knock','knock','built']);
 assert.ok(again.album.built&&again.hammer&&!again.axe);
 const done=restore(again);
 assert.ok(done.album.built);assert.equal(T.workAction(done),'');
 assert.equal(T.partCount(done),5);assert.equal(T.parts.some(p=>T.inForest(done,p)),false);
 const reset=Backup.restart(null,done.album,false,1);
 assert.equal(T.partCount(reset),0);assert.ok(!reset.album.built&&!reset.hammer);
 assert.ok(T.parts.every(p=>T.inForest(reset,p)))
});

test('Parts on both paths are optional, can be tapped from either direction and never cross a fork',()=>{
 for(const part of T.parts)for(const dir of [-1,1]){
   const s=at(part,{},{x:0,z:part.z-dir*1.72,yaw:dir>0?0:Math.PI,found:T.finds.map(o=>o.id)});
   const log=[],emit=k=>log.push(k);
   assert.ok(T.pointTo(s,part,emit),part.name);wait(s,260,emit);
   assert.equal(T.cargo(s),part,part.name+' / '+dir);
   assert.equal(log.filter(k=>k==='pickup').length,1);
   const other=at(part);
   wait(other,72);assert.equal(T.cargo(other),null);
   if(part.side){
     other.side=-part.side;
     assert.equal(T.workAction(other),'');assert.equal(T.pointTo(other,part,emit),false)
   }
   const turn=at(part,{},{z:part.z-1.6,x:0});
   assert.ok(T.pointTo(turn,part,noop));
   wait(turn,10,noop,{x:-1,z:0});assert.ok(!turn.intent&&!T.cargo(turn))
 }
});

test('A wider bay is confined to the construction site. Walking and reloading preserve the new boundary',()=>{
 const dock=T.workshop(at(T.parts[2],{cargo:3}));
 assert.ok(T.outerLimit(dock.z)>T.HOME_LIMIT+1.5);
 assert.equal(T.outerLimit(T.HOME_GATE),T.HOME_LIMIT);
 for(const gate of T.exits)assert.equal(T.outerLimit(gate.z),T.HOME_LIMIT);
 wait(dock,400,noop,{x:-1,z:0});
 assert.ok(dock.x< -T.HOME_LIMIT);assert.equal(T.workAction(dock),'');
 const again=restore(dock);
 assert.equal(again.x,dock.x);assert.equal(T.cargo(again),T.parts[2]);
 assert.ok(!T.byBench(T.oakClimb(again)));
 assert.deepEqual(T.exits.filter(e=>e.destination.open).map(e=>e.id),[1])
});

test('Portable saves from before the workshop start empty and invalid combinations are rejected',()=>{
 const run=at(T.parts[0],{items:7,day:4,pantry:19},{axe:true,hammer:true});
 const legacy=restore(run);
 assert.deepEqual(legacy.album,run.album);assert.ok(legacy.axe&&legacy.hammer);
 assert.equal(T.partCount(legacy),0);assert.equal(T.cargo(legacy),null);
 for(const bad of [{cargo:3,delivered:4},{cargo:6},{delivered:32},{built:true,delivered:29},{built:true,delivered:31}]){
   assert.throws(()=>Backup.decode(Backup.encode(T.snapshot(run),{...run.album,...bad},false,false)))
 }
});

test('Portrait screens offer a working touch target at every piece and at the oak, including after reload',()=>{
 const m=new Mesh(70000);
 for(const [w,h] of [[320,740],[390,844],[768,1024]]){
   for(const o of [...T.parts,T.bench]){
     const s=o===T.bench?restore(T.workshop(T.create())):at(o,{},{z:o.z-1.7,x:0});
     const f=camera(s,w/h),near=moving(m.clear(),s,f,false),items=targets(s,f,w,h,near);
     const tag=items.find(a=>a.item===o&&a.label);
     assert.ok(tag&&tag.x>0&&tag.x<w&&tag.y<h*.75&&tag.y>h*.17,JSON.stringify([o,w,tag]));
     assert.equal(hit(items,tag.x,tag.y)?.item,o);
     if(o!==T.bench){
       s.album.cargo=o.id+1;
       assert.ok(!moving(m.clear(),s,f,false).some(([,item])=>item===o))
     }
   }
 }
});

test('The summit keeps the chosen panoramic view until the descent',()=>{
 const s=T.oakClimb(T.create());
 wait(s,750,noop,{x:0,z:1});assert.equal(s.alt,12);
 for(const [w,h] of [[320,740],[390,844],[768,1024]]){
   const f=camera(s,w/h),p=project(f,f.hero,w,h);
   assert.equal(f.summit,1);
   assert.ok(p.x>w*.25&&p.x<w*.75&&p.y>h*.45&&p.y<h*.73)
 }
 T.orbit(s,-.197,.06);wait(s,540);
 assert.ok(s.orbit.pan>1&&s.orbit.tilt>.15);
 wait(s,170,noop,{x:0,z:-1});wait(s,220);
 assert.ok(s.alt<11);assert.equal(s.orbit.pan,0);assert.equal(s.orbit.tilt,0)
});

test('A complete trip from the start uses the Farnweg, the upper crossing, the Pilzpfad and the buried hammer',()=>{
 let s=T.create();
 const until=(ready,input=()=>rest)=>{
   for(let j=0;j<3900&&!ready();j++)T.step(s,1/120,input(),noop);
   assert.ok(ready(),T.place(s)+' at '+s.z+' ('+s.mode+')')
 };
 const go=ready=>until(ready,()=>({x:T.forkAhead(s)?-.42:Math.abs(s.x)>.052?-s.x:0,z:1}));
 for(const o of T.parts){
   if(o.id===2){
     go(()=>s.z>=T.LINKS[1]-.1);assert.equal(s.side,-1);
     T.action(s,'drop',noop);until(()=>!s.transit);assert.equal(s.side,1)
   }
   if(o.id===3){
     go(()=>T.hammerReach(s));act(s);
     until(()=>s.hammer&&s.mode==='den');assert.equal(s.axe,false)
   }
   go(()=>T.nearbyPart(s)===o);
   act(s);assert.equal(T.cargo(s),o);
   const spot=s.z;
   s=T.workshop(s);act(s);assert.equal(T.partCount(s),o.id+1);
   if(o.id!==4){s=T.backToRun(s);assert.equal(s.z,spot)}
 }
 assert.equal(T.workAction(s),'build');
 act(s);until(()=>s.album.built);
 assert.equal(s.hammer,true);assert.equal(s.axe,false);assert.equal(T.cargo(s),null)
});
