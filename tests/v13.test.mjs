import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {pose,camera,project} from '../dist/follow.js';
import {Mesh,distance} from '../dist/mesh.js';
import {moving} from '../dist/moving.js';
import {carePose} from '../dist/reactions.js';

const dt=1/120,no=()=>{},directions=[-1,1],paces=[0,1,2];
const at=(z,dir,paceId,x=0,side=0)=>T.create({v:1,realm:'wild',mode:'walk',portals:1,x,z,side,
 length:T.LENGTH,found:[],paceId,yaw:dir<0?Math.PI:0});
const advance=(s,z,x=0,emit=no)=>T.travel(s,dt,{z,x},emit);

test('V13 · twelve complete circuits in both directions use the same controls, terrain and goals',()=>{
 for(const dir of directions)for(const paceId of paces)for(const turn of directions){
   let s=T.create(),branch,stone=0,dry=0,over=false,wet=false,plank=false;
   s.album.items=1023;s.paceId=paceId;
   const emit=k=>{
     if(k==='choice')branch=s.side;
     if(k==='stone')stone++;
     if(k==='dry')dry++;
     assert.notEqual(k,'fork')
   };
   for(let j=0;j<22500&&s.status==='play';j++){
     const x=T.forkAhead(s)?turn*.39:T.choice(s)&&!s.pref?turn*dir*.51:0;
     const before=pose(s).origin;
     s=advance(s,dir,x,emit);
     assert.ok(!s.region&&!s.homeRun);
     assert.ok(distance(before,pose(s).origin)<.082,'sudden move at '+s.z);
     if(Math.abs(s.z-T.OVER)<.37)over=true;
     if(s.plankAt===s.time)plank=true;
     if(s.wetPaws>.2&&s.traces.length)wet=true
   }
   assert.equal(s.status,'won');assert.equal(s.crossed,3);assert.ok(over&&plank);
   assert.equal(branch,turn*dir);assert.equal(dry,turn===1?1:0);
   if(turn===1)assert.ok(wet&&stone>3)
 }
});

test('V13 · a brief direction signal is enough even at a stroll and can be corrected after the split',()=>{
 for(const dir of directions)for(const side of directions)for(const pace of paces){
   const edge=dir>0?T.FORK:T.JOIN;
   let s=at(edge-dir*5.69,dir,pace);
   for(let j=0;j<820&&!s.side;j++)s=advance(s,dir,j<10?side*dir*.43:0);
   assert.equal(s.side,side);assert.ok(s.speed>.86&&s.wait===0);
   for(let j=0;j<90&&s.side===side;j++){
     const p=pose(s).origin;s=advance(s,dir,-side*dir*.96);
     assert.ok(distance(p,pose(s).origin)<.074)
   }
   assert.equal(s.side,-side);assert.ok(s.speed>.77)
 }
});

test('V13 · changing between clearing and oak circuit preserves position, pace, camera and the album both ways',()=>{
 for(const dir of directions)for(const pace of paces){
   let s=at(dir>0?T.LENGTH-.38:.38,dir,pace),last,swaps=0,leaving=false;
   const album=s.album;s.album.items=5;s.hammer=true;
   for(let j=0;j<5200&&swaps<2;j++){
     if(s.homeRun&&Math.abs(s.homeDistance)>T.HOME_LENGTH-2.45)leaving=true;
     const x=dir*(s.homeRun?leaving?-.97:0:1);
     const old=s,p=pose(s).origin;
     s=advance(s,dir,x);
     const f=camera(s,.46,last,dt),screen=project(f,f.hero,1,1);
     assert.ok(distance(p,f.body.origin)<.062);assert.ok(screen&&screen.x>.025&&screen.x<.975);
     if(last)assert.ok(distance(last.eye,f.eye)<.26);
     last=f;
     if(s!==old){
       swaps++;assert.equal(s.time,old.time);assert.equal(s.gait,old.gait);
       assert.equal(s.album,album);assert.ok(s.hammer);assert.ok(s.speed>.94&&s.wait===0);
       assert.ok(Math.abs(T.delta(s.yaw,old.yaw))<.7);
       assert.ok(Math.abs(T.create(T.snapshot(s)).z-s.z)<.00001)
     }
   }
   assert.equal(swaps,2);assert.ok(!s.homeRun);assert.equal(s.album.items,5)
 }
});

test('V13 · stepping over the origin and coming back does not complete a lap',()=>{
 let s=T.create();s.album.items=1023;
 for(let j=0;j<97;j++)s=advance(s,-1);
 assert.ok(s.z>T.LENGTH-3&&s.backLoop);
 s=T.create(T.snapshot(s));assert.ok(s.backLoop);
 for(let j=0;j<170;j++)s=advance(s,1);
 assert.equal(s.status,'play');assert.ok(s.z<3&&!s.round&&!s.backLoop)
});

test('V13 · the crosswalk can be entered by steering and exits facing the held direction',()=>{
 for(const edge of T.LINKS)for(const dir of directions)for(const side of directions){
   let s=at(edge-dir*1.41,dir,1,0,side),started=false;
   for(let j=0;j<500&&s.side===side;j++){
     s=advance(s,dir,started?0:-dir*side*.94);
     if(s.transit){started=true;assert.equal(s.transit.kind,'link')}
   }
   assert.ok(started);assert.equal(s.side,-side);assert.equal(s.dz,dir);
   assert.ok(s.vz*dir>1&&s.wait===0);assert.equal(s.reverse>.5,dir<0)
 }
});

test('V13 · only intentional radial movement reaches the door, independently of the valley entrance',()=>{
 const s=T.aroundHome(T.create());
 for(const dir of directions){
   s.reverse=+(dir<0);s.x=1.69;s.z=T.HOME_GATE;
   assert.ok(T.atDoor(s,{z:0,x:dir}));assert.ok(!T.atDoor(s,{z:dir,x:dir}));
   for(const g of T.exits){
     s.z=g.z;assert.ok(!T.atDoor(s,{z:0,x:dir}));
     if(g.id===1){assert.equal(T.homeBranch(s),g);assert.equal(T.journey(s,g.id).region,g.destination);continue}
     assert.equal(T.homeBranch(s),null);
     assert.equal(T.journey(s,g.id),s);assert.ok(!g.destination.open)
   }
 }
});

test('V13 · wet arrival, detached satchel, pillow, blanket, morning stretch and dressing share the sleep clock',()=>{
 const run=at(0,1,1);run.damp=.96;run.tailBits=.93;run.wetPaws=1;
 const ring=T.aroundHome(run);ring.damp=.72;
 const resumed=T.create(T.snapshot(ring));assert.equal(resumed.damp,.72);
 const s=T.visitor(resumed),m=new Mesh(68000),day=s.album.day;
 const frame=()=>{
   const f=camera(s,390/844);moving(m.clear(),s,f,true);
   assert.ok(f.body.origin.every(Number.isFinite)&&f.joints.every(Number.isFinite));
   assert.ok(m.n>1200&&m.v.subarray(0,m.n*12).every(Number.isFinite))
 };
 T.visit(resumed,s,.6);assert.equal(carePose(s).gesture.id,'wash');frame();
 T.visit(resumed,s,1.66);assert.equal(carePose(s).gesture.id,'warm');frame();
 assert.ok(s.damp<.14&&!s.tailBits);
 s.nap=.001;T.visit(resumed,s,1.07);assert.equal(s.unpack,1);assert.ok(s.pillow>.89);frame();
 T.visit(resumed,s,1.65);assert.ok(s.sleep>.99&&s.veil>.99);frame();
 T.visit(resumed,s,1.77);assert.equal(carePose(s).gesture.id,'yawn');frame();
 assert.ok(T.visit(resumed,s,1.16));assert.equal(s.album.day,day+1);
 T.visit(resumed,s,.65);assert.equal(carePose(s).gesture.id,'stretch');frame();
 T.visit(resumed,s,.71);assert.equal(carePose(s).gesture.id,'pack');frame();
 T.visit(resumed,s,.45);assert.equal(s.unpack,0);assert.equal(s.wake,-1);
 assert.ok(!resumed.damp&&!resumed.homeRun.damp&&!resumed.wetPaws)
});
