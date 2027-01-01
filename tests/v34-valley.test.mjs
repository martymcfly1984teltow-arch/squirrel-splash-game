import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import * as V from '../dist/valley.js';
import {encode,decode} from '../dist/backup.js';

const quiet=()=>{};
function run(s,seconds,z=0,x=0,emit=quiet,rate=60){
 for(let i=0;i<Math.round(rate*seconds);i++)T.step(s,1/rate,{x,z},emit)
}
function trip(z=0,x=0){
 const s=T.journey(T.create(),1);
 s.album.weather=1;s.sky=T.sky(s.album);
 if(z>38)s.album.valley=32;
 s.x=x;s.z=z;V.enter(s);
 return s
}
function near(a,b,tol=1e-5){assert.ok(Math.abs(a-b)<tol,a+' vs '+b)}
function use(s,id,emit=quiet){
 assert.equal(V.point(s)?.id,id,'Action at '+s.z);
 assert.ok(V.act(s,emit))
}
function reload(s){
 const record=decode(encode(T.snapshot(s),s.album,s.hammer,false));
 return T.create(record.checkpoint)
}

test('V34 · The waterfall gate alone is open, including after a day change. Neither route exceeds 200 m in 3D',()=>{
 assert.deepEqual(T.exits.filter(g=>g.destination.open).map(g=>g.id),[1]);
 const s=trip();
 T.newDay(s);
 assert.equal(s.region.name,'Wasserfalltal');assert.equal(s.region.length,168);
 assert.deepEqual(V.sections.map(p=>p.z),[0,14,38,52,80,102,126,151]);
 for(const alt of [false,true]){
   let p=T.groundAt(s.region,0,0,alt),metres=0;
   for(let i=1;i<=1680;i++){
     const z=i*.1,q=T.groundAt(s.region,z,0,alt);
     metres+=Math.hypot(...q.map((x,j)=>x-p[j]));
     assert.ok(T.pathWidth(s.region,z,alt)>.54);p=q
   }
   assert.ok(metres>=168&&metres<200);
   near(p[1],14)
 }
});
test('V34 · Whole valley and return without a sling, with all eight sections, five one-time pebbles, both swings and the only new blueprint',()=>{
 const orig=T.create({v:1,z:2,x:.18,realm:'wild',found:[1]});
 const a=T.journey(orig,1),seen=new Set(),events=[];
 const emit=k=>events.push(k);
 for(const dir of [1,-1]){
   const end=dir===1?168:0;
   for(let i=0;i<60*95&&a.z!==end;i++){
     seen.add(V.stage(a).name);
     const item=V.point(a);
     if(item){
       const {id}=item;
       const swing=id==='swing'&&a.z===(dir===1?67:75);
       if(swing||dir===1&&['bridge','gem','secret','plan','wood','wood2','vine','built'].includes(id))
         T.action(a,'act',emit)
     }
     T.navigate(a,1/60,{x:0,z:dir},emit);
     assert.ok(Number.isFinite(a.z)&&a.z>=0&&a.z<=168);
     assert.ok(Number.isFinite(V.bodyOffset(a)+a.h))
   }
   assert.equal(a.z,end);assert.ok(!a.secret);
   assert.equal(T.tally(a),5);
   assert.ok(V.status(a).built)
 }
 assert.equal(seen.size,8);assert.equal(events.filter(x=>x==='souvenir').length,5);
 assert.equal(events.filter(x=>x==='summit').length,1);assert.ok(events.includes('hidden'));
 assert.equal(events.filter(x=>x==='jump').length,2);
 assert.equal(a.album.pantry,8);
 assert.equal(T.courtyard(a).z,T.exits[1].z);
 assert.equal(T.backToRun(a),orig);assert.equal(orig.z,2);
 assert.deepEqual(orig.found,[1]);assert.equal(orig.album.items,0);
 const fresh=T.journey(reload(orig),1);
 assert.equal(T.tally(fresh),5);assert.ok(V.status(fresh).built)
});
test('V34 · Rising bridge blocks walking, jumps and unsafe checkpoints. Lever and shot both work.',()=>{
 const s=trip(36);
 assert.ok(!V.hit(s,'bridge',quiet));
 run(s,1,1);assert.equal(s.z,37.85);
 T.prepare(s);run(s,.9,1);
 assert.ok(T.plan(s).toZ<=37.85);T.release(s,quiet);run(s,1,1);
 assert.equal(s.z,37.85);
 use(s,'bridge');run(s,.5,1);
 assert.ok(s.valley.bridge>0&&s.valley.bridge<1);assert.equal(s.z,37.85);
 run(s,1,1);assert.equal(s.valley.bridge,1);assert.ok(s.z>38);
 const save=T.snapshot(s);delete save.album.valley;
 assert.ok(T.create(save).z<=37.85);
 assert.ok(reload(s).z>38)
});
test('V34 · The vine is taut and reversible, cannot be jumped across and restores to a safe ledge',()=>{
 for(const rate of [30,60,120])for(const dir of [1,-1]){
   const z=dir===1?67:75;
   const s=trip(z);
   assert.equal(V.jump(s,0,dir,12,1,1).toZ,z);
   use(s,'swing');assert.ok(!T.prepare(s));
   run(s,.87,dir,0,quiet,rate);
   assert.ok(s.z>70&&s.z<72&&s.h<-.7);
   const p=reload(s);assert.equal(p.z,z);assert.equal(p.h,0);
   while(s.valley.swing!=null){
     const {top,end}=V.vine(s);
     near(Math.hypot(...top.map((x,i)=>x-end[i])),Math.hypot(4.2,3.826));
     T.step(s,1/rate,{x:0,z:dir},quiet)
   }
   near(s.z,z+8*dir);assert.equal(s.h,0);assert.ok(s.plant>0)
 }
});
test('V34 · All stepping stones support a dry line of controlled jumps across the brook',()=>{
 const s=trip(13.35);s.dz=1;s.dx=0;
 const wet=[];
 for(const p of V.stones){
   assert.ok(T.prepare(s));run(s,.425,1);
   const b=T.plan(s);near(b.toZ,p.z);near(b.toX,p.x);
   T.release(s,quiet);run(s,1,0,0,k=>{if(k==='splash')wet.push(s.z)});
   near(s.z,p.z);near(s.x,p.x);near(V.bodyOffset(s),p.h);
   assert.equal(s.valley.swim,false)
 }
 assert.deepEqual(wet,[]);near(s.valley.wet,0)
});
test('V34 · Swimming, dunking, drying and shaking follow water contact rather than the display refresh rate',()=>{
 for(const rate of [30,60,120]){
   const s=trip(111),events=[],emit=id=>events.push(id);
   assert.ok(s.valley.swim);near(s.valley.wet,1);
   use(s,'dive',emit);run(s,.8,0,0,emit,rate);
   near(s.valley.dive,1);assert.ok(V.bodyOffset(s)<-1.3);
   assert.ok(!T.prepare(s));assert.equal(V.point(s),null);
   const resumed=reload(s);
   assert.ok(resumed.valley.swim);assert.equal(resumed.valley.dive,0);
   const pet=T.visitor(s);assert.ok(!pet.valley&&!pet.region);
   run(s,1.4,0,0,emit,rate);near(s.valley.dive,0);
   s.z=119.93;run(s,.8,1,0,emit,rate);
   assert.ok(s.valley.shake>.6&&!s.valley.swim);
   run(s,2,0,0,emit,rate);
   assert.equal(events.filter(k=>k==='dry').length,1);
   assert.ok(!s.valley.shake&&s.valley.wet>0&&s.valley.wet<.5);
   near(s.valley.wet,s.damp);
   const falls=trip(100);run(falls,.3,0,0,emit,rate);
   near(falls.valley.wet,1);assert.ok(!falls.valley.swim)
 }
});
test('V34 · Chest unlocks materials, building is gated, both waterways support the raft and ordinary dives',()=>{
 let s=trip(104);
 const parts=V.props.filter(p=>['wood','wood2','vine'].includes(p.id));
 assert.ok(parts.every(p=>!V.visible(s,p)));
 use(s,'plan');
 assert.ok(parts.every(p=>V.visible(s,p)));
 s.z=122;assert.notEqual(V.point(s)?.id,'built');
 for(const p of parts){
   s.z=p.z;use(s,p.id);s=reload(s);
   assert.ok(!V.visible(s,p));assert.ok(!V.status(s).built)
 }
 s.z=122;use(s,'built');use(s,'board');
 assert.ok(s.bound&&reload(s).valley.raft);
 run(s,1);near(s.x,-1.62);near(s.z,119.05);
 assert.ok(s.valley.raft);s=reload(s);
 assert.ok(s.valley.raft&&!T.prepare(s));run(s,1,-1);
 use(s,'leave');use(s,'dive');run(s,1);
 near(s.valley.dive,1);
 s=T.journey(T.backToRun(s),1);
 s.z=13.7;use(s,'board');run(s,7.4,1);
 assert.ok(!s.valley.raft&&s.z>34);assert.ok(!s.valley.swim);
 assert.equal(T.archive({valley:16}).valley,undefined);
 assert.ok(!V.status({album:T.archive({valley:1|4|16})}).built)
});
test('V34 · Sling targets are local, single-use, saved, and the secret path is optional',()=>{
 const s=trip();
 s.hammer=true;
 Object.assign(s.album,{plan:true,sling:true,delivered:31,built:true,kit:15});
 assert.ok(!V.hit(s,'secret',quiet));
 for(const p of V.targets){
   // Sammy needs a dry foothold for the sling beside the underground lake.
   s.z=p.id==='secret'?120.6:p.z-3;s.x=0;run(s,.5);
   assert.ok(T.canShoot(s)&&V.available(s).includes(p));
   assert.ok(V.hit(s,p.id,quiet));assert.ok(!V.hit(s,p.id,quiet));
   assert.ok(!V.visible(s,p))
   if(p.id==='bridge')run(s,1);
 }
 assert.ok(!s.secret);assert.equal(V.status(s).targets,3);
 assert.equal(s.album.pantry,4);assert.deepEqual(V.status(reload(s)),V.status(s));
 s.z=121;assert.equal(T.secretGate(s),true);
 T.selectPath(s);assert.ok(s.secret);
 s.z=128;assert.ok(reload(s).secret)
});
