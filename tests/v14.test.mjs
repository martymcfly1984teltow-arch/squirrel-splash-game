import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import * as Backup from '../dist/backup.js';
import {COMPLETED} from '../dist/progress.js';
import {camera,project} from '../dist/follow.js';
import {Mesh,distance} from '../dist/mesh.js';
import {moving} from '../dist/moving.js';

const idle={x:0,z:0},dt=1/120;
const tick=(s,command=idle)=>T.travel(s,dt,command,()=>{});
function walk(p,run,to,near=false,step=dt){
 T.beginWalk(p,run,to,near);
 for(let i=0;i<1000;i++){
   const end=T.doorStep(p,step,idle);
   if(end)return end
 }
 throw Error('Unfinished walk')
}

test('Bed, rug, three root steps, clearing, clockwise return, door and bed are one playable trip',()=>{
 const s=T.create(),p=T.visitor(s);
 s.album.items=511;s.hammer=true;
 p.nap=.001;
 for(let i=0;i<920;i++)T.visit(s,p,dt);
 assert.ok(p.wake<0&&!p.nap&&!p.unpack);
 let route=walk(p,s,'forest').ring;
 assert.equal(route.homeRun,s);
 for(let i=0;i<335;i++)route=tick(route);
 assert.ok(!route.homeRun&&route.z>.78&&route.z<1.6&&!route.walkToStart);
 let back=false;
 for(let i=0;i<430;i++){
   const command=!route.homeRun?{x:-1,z:-.71}:T.homeGap(route.z,T.HOME_GATE)>.28?
     {x:-.65*T.clamp((.36-route.x)*1.8,-1,1),z:-1}:{x:-1,z:0};
   route=tick(route,command);
   if(T.atDoor(route,command)){back=true;break}
 }
 assert.ok(back&&route.reverse>.9&&T.nearHomeDoor(route));
 const home=T.visitor(route);
 walk(home,route,'room',true,1/48);
 assert.ok(!home.outside&&!home.entering&&home.hammer);
 assert.equal(T.collection(home).length,9);
 home.nap=.001;
 for(let i=0;i<237;i++)T.visit(route,home,dt);
 assert.equal(home.sleep,1);assert.equal(home.unpack,1);assert.equal(T.roomMark(home).nap,1);
 for(const gate of T.exits){
   assert.equal(gate.destination.open,gate.id===1);
   if(gate.id===1)assert.equal(T.journey(route,gate.id).region,gate.destination);
   else assert.equal(T.journey(route,gate.id),route)
 }
});

test('The door can reverse at any point without resetting the camera or the paws',()=>{
 for(const t of [.22,.89,1.51,1.78,2.1,2.64,3.54]){
   const s=T.create(),p=T.visitor(s);
   p.roomX=.17;p.roomZ=-.07;
   T.beginWalk(p,s,'forest');
   for(let j=0;j<t*120;j++)T.doorStep(p,dt,idle);
   const before=camera(p,.46);
   T.beginWalk(p,s,'room');
   const after=camera(p,.46);
   assert.deepEqual(after.body.origin,before.body.origin);
   assert.deepEqual(after.eye,before.eye);
   assert.deepEqual(after.body.z,before.body.z);
   walk(p,s,'room',false,1/33);
   assert.ok(!p.doorRoute&&!p.outside&&!p.fade);
   assert.equal(p.roomX,.17);assert.equal(p.roomZ,-.07)
 }
});

test('No change of lens or screen-space paw jump at either end of the doorway',()=>{
 const m=new Mesh(68000);
 for(const aspect of [.44,.56,.75,1.18]){
   const s=T.create(),p=T.visitor(s);
   let last=camera(p,aspect),ring;
   T.beginWalk(p,s,'forest');
   for(let j=0;j<480;j++){
     const next=T.doorStep(p,dt,idle);
     const f=camera(next?.ring||p,aspect,last,dt);
     const a=project(f,f.body.origin,aspect,1),b=project(last,last.body.origin,aspect,1);
     assert.ok(a&&b&&Math.hypot(a.x-b.x,a.y-b.y)<.024,'outbound '+aspect+' '+j);
     assert.ok(a.y<.95&&a.y>.32);
     if(j%94===0&&aspect===.44){
       moving(m.clear(),p,f,false);
       assert.ok(m.n>0&&m.vertices().every(Number.isFinite))
     }
     if(j>0)assert.ok(distance(last.eye,f.eye)<.085);
     last=f;
     if(next){ring=next.ring;break}
   }
   assert.ok(ring);
   const home=T.visitor(ring);
   T.beginWalk(home,ring,'room',true);home.doorRoute.frame=last;
   while(home.doorRoute){
     T.doorStep(home,dt,idle);
     const f=camera(home,aspect,last,dt);
     const a=project(f,f.body.origin,aspect,1),b=project(last,last.body.origin,aspect,1);
     assert.ok(a&&b&&Math.hypot(a.x-b.x,a.y-b.y)<.024,'inbound '+aspect+' '+home.doorRoute?.t);
     last=f
   }
 }
});

test('Buttons steer through the clearing on both arcs and release control on the first input',()=>{
 for(const z of [-3.44,-1.13,0,1.31,2.748]){
   const s=T.create();
   s.z=z<0?T.LENGTH+z:z;
   assert.ok(T.guideHome(s,'ring'));
   let ring=s;
   for(let j=0;j<870&&ring.seekDoor;j++)ring=tick(ring);
   assert.equal(ring.homeRun,s);assert.ok(T.nearHomeDoor(ring));
   assert.ok(T.guideHome(ring,'room'));
   tick(ring,{x:.12,z:-.72});assert.ok(!ring.seekDoor&&!ring.reachedDoor);
   assert.ok(T.guideHome(ring,'room'));
   for(let j=0;j<400&&!ring.reachedDoor;j++)ring=tick(ring);
   assert.ok(ring.reachedDoor)
 }
 for(const z of [0,.03,1,7,14,18,24,29,31.38]){
   let s=T.aroundHome(T.create());s.z=z;s.x=1.6*Math.cos(z);
   assert.ok(T.guideHome(s,'forest'));
   for(let j=0;j<1640&&(s.headToTrail||s.walkToStart);j++)s=tick(s);
   assert.ok(!s.homeRun&&T.homeJunction(s)&&!s.walkToStart)
 }
});

function collected(){
 const data=new Map(),store={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
 const s=T.create();
 Object.assign(s.album,{items:1023,gold:255,day:9,pantry:35,weather:2});
 s.hammer=true;s.found=[0,1,2];s.visited=3;
 Backup.commit(store,{album:s.album,checkpoint:T.snapshot(s),hammer:true,completed:true});
 return {store,data,s}
}
test('A confirmed restart puts every object back. Reload and backup keep the shelf empty',()=>{
 const {store,s}=collected();
 assert.equal(store.getItem(T.HAMMER),'found');
 const r=Backup.restart(store,s.album,true,2);
 const fresh=T.create(T.load(store));
 assert.equal(store.getItem(T.HAMMER),null);assert.equal(store.getItem(COMPLETED),'won');
 assert.ok(!fresh.hammer&&!fresh.visited&&!fresh.found.length);
 assert.equal(T.collection(fresh).length,0);
 assert.equal(T.readNest(store).gold,0);
 assert.deepEqual([r.album.day,r.album.pantry,r.album.weather],[9,35,2]);
 const copy=Backup.decode(Backup.encode(r.checkpoint,r.album,r.hammer,r.completed));
 assert.ok(!copy.hammer&&!copy.album.items&&copy.completed&&!copy.checkpoint.found.length);
 assert.equal(fresh.paceId,2)
});
test('A failed restart restores even the separate hammer key',()=>{
 const {store,data,s}=collected();
 const before=new Map(data),write=store.setItem;
 store.setItem=(k,v)=>{if(k===COMPLETED)throw Error('full');write(k,v)};
 assert.throws(()=>Backup.restart(store,s.album,true,1),/full/);
 assert.deepEqual(data,before)
});
