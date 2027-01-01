import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import * as Backup from '../dist/backup.js';
import {growRegion} from '../dist/groves.js';
import {moving} from '../dist/moving.js';
import {Mesh,distance} from '../dist/mesh.js';
import {camera,project} from '../dist/follow.js';
import {lensView} from '../dist/expedition.js';

const quiet=()=>{};
function run(s,frames=1,z=1,emit=quiet,x=0){
 for(let j=0;j<frames;j++)T.step(s,1/120,{z,x},emit)
}
function jump(s,dir){
 assert.ok(T.prepare(s));run(s,88,dir);T.release(s,quiet)
}
for(const r of T.regions)test(r.name+' can be traversed in both directions with its own reward and secret path',()=>{
 const orig=T.create({v:1,z:2,x:.18,realm:'wild',found:[1]});
 const a=T.journey(orig,r.id);
 const events=[],emit=(k)=>events.push(k);
 for(const dir of [1,-1]){
   const end=dir===1?r.length:0;
   let fork=false;
   for(let j=0;j<6000&&a.z!==end;j++){
     if(dir===1&&!fork&&T.secretGate(a)&&a.z>=10.52){T.selectPath(a);fork=true}
     const b=T.nextGap(a,dir);
     if(!a.bound&&b&&Math.abs(a.z-b[dir>0?0:1])<.28)jump(a,dir);
     run(a,1,dir,emit);
     assert.ok(Number.isFinite(a.z)&&a.z>=0&&a.z<=r.length)
   }
   assert.equal(a.z,end);assert.ok(!a.secret);
   if(dir===1)assert.equal(T.tally(a),5)
 }
 assert.equal(events.filter(x=>x==='souvenir').length,5);
 assert.equal(events.filter(x=>x==='summit').length,1);
 assert.ok(events.includes('hidden'));
 assert.equal(a.album.pantry,8);
 assert.equal(T.courtyard(a).z,T.exits[r.id].z);
 assert.equal(T.backToRun(a),orig);assert.equal(orig.z,2);
 assert.deepEqual(orig.found,[1]);assert.equal(orig.album.items,0)
});
test('Restoring an outing preserves the paused forest save, fork and collection',()=>{
 const s=T.journey(T.create(),0);run(s,481);T.selectPath(s);run(s,520);
 assert.ok(s.secret);assert.equal(T.tally(s),2);
 const record=Backup.decode(Backup.encode(T.snapshot(s),s.album,false,false));
 const p=T.create(record.checkpoint);
 assert.equal(p.region.id,0);assert.equal(p.z,s.z);assert.equal(p.secret,true);assert.equal(T.tally(p),2);
 const oak=T.oakClimb(s);run(oak,423);
 assert.equal(T.create(T.snapshot(oak)).alt,oak.alt);
 const invalid=T.create({...T.snapshot(s),outing:{id:99,x:0,z:30}});
 assert.ok(!invalid.homeRun&&!invalid.region)
});
test('Gaps require real support, the ice retains momentum and lower logs allow a running vault',()=>{
 const s=T.journey(T.create(),2);
 run(s,507);assert.equal(s.z,9);jump(s,1);run(s,160);assert.ok(s.z>10.7);
 const winter=T.journey(T.create(),3),dry=T.journey(T.create(),0);
 for(const a of [winter,dry]){a.z=14.1;run(a,130)}
 for(const a of [winter,dry]){const was=a.z;run(a,75,0);a.drift=a.z-was}
 assert.ok(winter.drift>dry.drift+.4);
 const p=T.journey(T.create(),0);run(p,318);assert.ok(p.h>0&&p.bound?.auto);
});
test('Game days advance through night and pay each assignment once, including after reload',()=>{
 const s=T.create();
 for(let day=1;day<=5;day++){
   const {kind,goal}=T.dayTask(s.album);
   for(let i=1;i<=goal;i++)assert.equal(T.recordTask(s.album,kind),i===goal);
   s.album=T.archive(JSON.parse(JSON.stringify(s.album)));
   assert.equal(T.recordTask(s.album,kind),false);
   assert.equal(s.album.pantry,day*3);
   s.album.clock=211;assert.equal(T.sky(s.album).phase,'Nacht');assert.equal(T.sky(s.album).night,1);
   s.album.clock=T.DAY-.001;run(s,2,0);assert.equal(s.album.day,day+1);assert.equal(T.dayTask(s.album).count,0)
 }
});
test('The oak can be climbed up and down and framed at every height',()=>{
 const a=T.oakClimb(T.create()),events=[];
 for(const z of [1,-1]){
   for(let i=0;i<60;i++){
     run(a,12,z,k=>events.push(k));
     const f=camera(a,390/844),q=project(f,f.hero,390,844);
     assert.ok(q&&q.x>36&&q.x<345&&q.y>117&&q.y<626)
   }
   assert.equal(a.alt,z===1?12:.24)
 }
 assert.equal(events.filter(v=>v==='lookout').length,1)
});
test('A step across the room moves the projected feet, a nap curls up by the bed and resets the day',()=>{
 const s=T.create(),p=T.visitor(s),start=camera(p,.5).body.origin;
 p.roomTarget={x:.25,z:.084};
 for(let j=0;j<70;j++){T.roomStep(p,1/60,{x:0,z:0});T.visit(s,p,1/60)}
 const q=camera(p,.5);assert.ok(distance(q.body.origin,start)>.4&&!p.roomTarget);
 p.nap=.001;for(let j=0;j<135;j++)T.visit(s,p,1/60);
 assert.ok(T.roomMark(p).x<-.2&&p.sleep>.99);
 for(let j=0;j<225;j++)T.visit(s,p,1/60);
 assert.equal(p.sleep,0);assert.equal(s.album.day,2);assert.equal(s.walk,0)
});
test('Meshes, hero poses and camera orbits are finite on every route',()=>{
 const m=new Mesh(68000);
 for(const r of T.regions){
   growRegion(r,a=>{
     assert.ok(a.count&&a.vertices().every(Number.isFinite));
     assert.ok(a.triangles().every(i=>i<a.n))
   });
   const s=T.journey(T.create(),r.id);
   for(const z of [0,5,21,r.length]){
     s.z=z;s.photo={yaw:3*z,pitch:.23};s.lensZoom=.4;
     const f=lensView(camera(s,.5),s,.5);
     const q=project(f,f.hero,390,780);
     assert.ok(q.x>90&&q.x<300&&q.y>210&&q.y<555);
     moving(m.clear(),s,f,false);assert.ok(m.vertices().every(Number.isFinite))
   }
 }
})
