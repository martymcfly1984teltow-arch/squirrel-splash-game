import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {jumpDrag} from '../dist/controls.js';
import {camera,pose,project} from '../dist/follow.js';
import {marks} from '../dist/targets.js';
import {jumpGuide} from '../dist/jump-guide.js';
import {track,homeTrack} from '../dist/forest.js';
import {distance} from '../dist/mesh.js';
import * as Backup from '../dist/backup.js';

const quiet=()=>{},rest={x:0,z:0};
const step=(s,n=1,i=rest)=>{for(let j=0;j<n;j++)T.step(s,1/120,i,quiet)};
const at=(z,x=0)=>Object.assign(T.create(),{z,x,openingPose:0});
function drag(s,power,dx=0,dir=1,height=844){
 const px=18+power*Math.min(122,Math.max(78,height*.135));
 const a=jumpDrag({x:280,y:height-38,dir,height},280+dx,height-38-px);
 T.aimJump(s,a);
 return a
}
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' differs from '+b);

test('Short taps and long holds survive small movements. Returning to the button cancels or lets the thumb aim again',()=>{
 const start={x:302,y:706,height:780,dir:1};
 assert.equal(jumpDrag(start,307,688),null);
 assert.equal(jumpDrag(start,300,709),null);
 const s=at(120);T.prepare(s);step(s,110);assert.equal(s.charge,T.CHARGE);
 const held=T.plan(s);assert.ok(held.range>3);
 const a=jumpDrag(start,306,646);assert.equal(a.x,0);
 T.aimJump(s,a);assert.ok(T.plan(s).range<held.range);
 start.active=true;
 T.aimJump(s,jumpDrag(start,312,699));assert.ok(s.dragAim.cancel);
 start.cancel=true;assert.ok(jumpDrag(start,314,690).cancel);
 T.aimJump(s,jumpDrag(start,287,642));assert.ok(!s.dragAim.cancel&&s.dx<0);
 T.aimJump(s,jumpDrag(start,299,697));
 T.release(s,()=>assert.fail('cancelled gesture fired'));step(s,5);
 assert.equal(s.z,120);assert.ok(!s.charging&&!s.bound&&!s.dragAim);
 T.prepare(s);T.release(s,quiet);assert.equal(s.bound.range,.85)
});

test('Up controls distance independently of time. Steering mirrors on the way back and lands on the preview',()=>{
 for(const h of [568,740,844,932,1024])for(const dir of [1,-1])for(const dx of [-16,0,16]){
   const s=at(120);
   T.prepare(s);drag(s,.37,dx,dir,h);
   const p=T.plan(s);
   assert.equal(Math.sign(p.toZ-s.z),dir);
   if(dx)assert.equal(Math.sign(p.toX),Math.sign(dx)*dir);
   step(s,102,{x:1,z:1});assert.deepEqual(T.plan(s),p);
   drag(s,.89,dx,dir,h);assert.ok(T.plan(s).range>p.range);
   drag(s,.37,dx,dir,h);assert.deepEqual(T.plan(s),p);
   T.release(s,quiet);assert.ok(s.bound.aimed);
   step(s,111);close(s.z,p.toZ);close(s.x,p.toX)
 }
});

test('The rim and the preview use the same positions and lift from both ends of the two hollow logs',()=>{
 for(const d of T.dens)for(const dir of [-1,1])for(const gap of [.07,.78,3.83]){
   const s=at((dir>0?d.z:d.end)-gap*dir,.38);
   T.prepare(s);drag(s,1,0,dir);
   const b=T.plan(s);assert.equal(b.roof,true);
   T.release(s,quiet);const flight=s.vault;
   let high=0;
   while(s.vault){
     step(s);
     const p=T.jumpPoint(b,flight.t);
     close(s.x,p.x);close(s.z,p.z);
     close(pose(s).origin[1],T.elevation(p.z)+p.h);
     high=Math.max(high,p.h)
   }
   assert.ok(high>b.rise);assert.equal(s.mode,'roof');close(s.z,b.toZ)
 }
});

test('The 3D landing ring follows the correct bank, clearing and roof and disappears before contact',()=>{
 const cases=[at(38.1),at(0),T.aroundHome(T.create()),at(119)];
 cases[0].bridge=true;cases[2].z=T.HOME_LENGTH-.32;
 for(const s of cases){
   T.prepare(s);drag(s,s.z===0?1:.53);step(s,52);
   const b=T.plan(s),x=b.toX+(s.bridge?T.spanX(b.toZ):0);
   const end=s.homeRun?homeTrack(b.toZ,x,.022):track(b.toZ,x,s.side,b.rise||0);
   const rings=[];
   const ctx=new Proxy({createRadialGradient:()=>({addColorStop:quiet}),
     translate:(x,y)=>rings.push([x,y])},{get:(o,k)=>o[k]??quiet});
   for(const [w,h] of [[320,568],[390,844],[768,1024]]){
     const f=camera(s,w/h),q=project(f,end,w,h);
     rings.length=0;marks(ctx,f,w,h,[],s);assert.equal(rings.length,1);
     const r=T.clamp(w*.05,15,20);
     close(rings[0][0],T.clamp(q.x,r+5,w-r-5));close(rings[0][1],T.clamp(q.y,.18*h,.75*h))
   }
   T.release(s,quiet);const leap=s.vault||s.bound;
   while(leap.t<.84)step(s);
   jumpGuide(ctx,s,390,844,()=>assert.fail('marker stayed over the paws'));
   while(leap.t<1)step(s);
   assert.ok(distance(pose(s).origin,end)<.00001)
 }
});

test('Portrait framing keeps Sammy and the landing visible at the door and both rims of the first log',()=>{
 const log=T.dens[0];
 for(const dir of [-1,1])for(const s of [T.aroundHome(T.create()),at(dir>0?log.z-.08:log.end+.08)]){
   s.dz=dir;s.reverse=+(dir<0);
   T.prepare(s);drag(s,1,0,dir);step(s,75);
   const b=T.plan(s);
   const dest=s.homeRun?homeTrack(b.toZ,b.toX,.022):track(b.toZ,b.toX,s.side,b.rise||0);
   for(const [w,h] of [[320,568],[390,844],[768,1024]]){
     const f=camera(s,w/h),q=project(f,dest,w,h),a=project(f,pose(s).origin,w,h);
     assert.ok(q.x>.1*w&&q.x<.9*w&&q.y>.2*h&&q.y<.74*h);
     assert.ok(a.x>.24*w&&a.x<.76*w&&a.y>.2*h&&a.y<.8*h)
   }
 }
});

test('A longer jump bends the legs more on takeoff and landing without locking steering or changing a save',()=>{
 const loads=[];
 for(const power of [.18,1]){
   const s=at(119);s.hammer=true;s.album.items=37;
   T.prepare(s);drag(s,power);step(s,60);
   const data=Backup.encode(T.snapshot(s),s.album,s.hammer,false);
   const copy=T.create(Backup.decode(data).checkpoint);
   assert.ok(copy.hammer&&copy.album.items===37&&!copy.charging&&!copy.bound&&!copy.dragAim);
   const crouch=s.crouch;
   T.release(s,quiet);
   while(s.bound)step(s);
   loads.push([crouch,s.touchForce]);
   const x=s.x;step(s,8,{x:1,z:0});assert.ok(s.x>x);
   step(s,110);assert.ok(s.crouch<.001&&!s.plant)
 }
 assert.ok(loads[1][0]>loads[0][0]&&loads[1][1]>loads[0][1])
});
