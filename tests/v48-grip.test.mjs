import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {ActorMesh,U,distance,dot,sub,unit} from '../dist/mesh.js';
import {base,track,trunkAt,trunkWidth} from '../dist/forest.js';
import {pose} from '../dist/follow.js';
import {sammy} from '../dist/animal.js';

const mesh=new ActorMesh(),idle={x:0,z:0},quiet=()=>{};
function jump(oak,gap=1.24,dz=0,power=0){
 const x=oak.x-Math.sign(oak.x)*gap,z=oak.z+dz,yaw=Math.atan2(oak.x-x,oak.z-z);
 const s=T.create({v:1,length:T.LENGTH,realm:'wild',mode:'walk',x,z,side:oak.side,yaw,found:[]});
 assert.ok(T.prepare(s));
 T.aimJump(s,{power,x:Math.sin(yaw),z:Math.cos(yaw)});
 T.release(s,quiet);
 assert.equal(s.bound.oak,oak);
 return s
}
function advance(s,seconds,hz=120){
 while(seconds>1e-8){
   const dt=Math.min(1/hz,seconds);
   T.navigate(s,dt,idle,quiet);
   seconds-=dt
 }
}
// Read the actual joint positions passed to the renderer. The four
// last points are left rear, left front, right rear and right front.
function joints(s,detail=false){
 const v=new Float32Array(27);
 sammy(mesh.clear(),s,pose(s),detail,v);
 assert.ok(v.every(Number.isFinite));
 return Array.from({length:9},(_,i)=>v.slice(3*i,3*i+3))
}
function space(oak,p){
 const y=p[1]-base(oak)[1],d=sub(p,trunkAt(oak,y));
 return Math.hypot(d[0],d[2])-trunkWidth(y)
}

test('V48 · a directed bound grips the approach side of every oak and flows into ascent',()=>{
 for(const t of T.trees)for(const dz of [-.47,.47]){
   const s=jump(t,1.52,dz,.69),b=s.bound;
   const outward=sub(track(b.z,b.x,t.side),base(t));outward[1]=0;
   const hz=dz<0?30:120;
   advance(s,b.duration+.003,hz);
   assert.equal(s.tree,t);
   assert.equal(s.mode,'climb');
   assert.ok(s.transfer&&Math.abs(T.delta(s.azimuth,b.azimuth))<.001);
   const from=pose(s.transfer.from),to=pose(s);
   assert.ok(distance(from.origin,to.origin)<.005&&dot(from.z,to.z)>.999);
   advance(s,.215,hz);
   assert.ok(dot(pose(s).y,unit(outward))>.999);
   advance(s,.21,hz);
   assert.ok(!s.transfer&&s.alt>b.rise+.32&&dot(pose(s).z,U)>.999);
   advance(s,1.6,hz);
   assert.equal(s.mode,'top');assert.equal(s.band,0)
 }
});

test('V48 · wrists catch ahead of the hocks and planted pads stay on the same curved bark',()=>{
 for(const t of T.trees){
   const s=jump(t);
   advance(s,s.bound.duration+.012);
   const first=joints(s);
   const count=points=>points.slice(5).filter(p=>space(t,p)<.037).length;
   assert.equal(count(first),1);
   advance(s,.05);const second=joints(s);
   assert.equal(count(second),2);
   advance(s,.06);const third=joints(s);
   assert.equal(count(third),3);
   advance(s,.047);const all=joints(s,t.id===0);
   assert.equal(count(all),4);
   for(const p of all.slice(5))assert.ok(Math.abs(space(t,p)-.034)<.00001);
   for(const [early,j] of [[first,8],[second,6],[third,5]])
     assert.ok(distance(early[j],all[j])<.00001);
   assert.ok(all[0][1]<all[1][1]&&all[1][1]<all[2][1])
 }
});

test('V48 · rear toe-off and trailing brush clear the earth and root flare on short and long leaps',()=>{
 for(const [id,gap,dz,power] of [[3,.78,0,0],[6,1.24,0,0],[12,2.4,-.33,1]]){
   const t=T.trees[id],s=jump(t,gap,dz,power),d=s.bound.duration;
   s.gentle=id===6;
   const launch=joints(s);
   advance(s,.019);const push=joints(s);
   assert.ok(push[8][1]-launch[8][1]>.11);
   assert.ok(push[7][1]-launch[7][1]<.04);
   let last=push;
   for(let time=.019;time<d+.345;time+=1/60){
     advance(s,1/60);const now=joints(s);
     for(const j of [3,4]){
       assert.ok(now[j][1]>T.elevation(s.z)+.09);
       assert.ok(space(t,now[j])>.095);
       assert.ok(distance(last[j],now[j])<.23)
     }
     for(const paw of now.slice(5))assert.ok(space(t,paw)>.027);
     last=now
   }
 }
});
