import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {readPad} from '../dist/controls.js';
const at=(z,x=0,side=0)=>({realm:'wild',v:1,x,z,side,found:[0,1]});
const silent=()=>{};
const wait=(s,n,x=0,z=0)=>{for(let i=0;i<n;i++)T.step(s,1/120,{x,z},silent)};
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-5,x+' != '+y);
function follow(s){
 const events=[],save=T.snapshot(s);
 T.action(s,'drop',k=>events.push(k));
 const p=s.transit;
 assert.ok(p);
 const jump=p.kind!=='link';
 assert.equal(s.mode,jump?'drop':'link');
 assert.equal(T.passageAt(s),null);
 let apex=0,descending=false,lastH=0,instantSpeed=-100;
 for(let frame=0;frame<500&&s.transit;frame++){
   // Disallow a second launch or a last-second change of target. Saving
   // anywhere during an automatic movement restores stable footing.
   if(frame%11===0){
     for(const key of ['drop','act','jump','duck','groom','pace','next'])T.action(s,key,silent);
     assert.equal(T.prepare(s),false);
     assert.equal(s.transit,p);
     assert.deepEqual(T.snapshot(s),save);
     assert.equal(T.create(T.snapshot(s)).mode,save.mode)
   }
   T.step(s,1/120,{x:-1,z:-1,sprint:true},k=>events.push(k));
   for(const a of [s.h,s.x,s.z,s.speed,s.yaw])assert.ok(Number.isFinite(a));
   assert.ok(s.h>=0);
   if(lastH>s.h)descending=true;
   if(descending)assert.ok(lastH+1e-6>=s.h);
   if(lastH>0&&s.h===0)instantSpeed=lastH*120;
   lastH=s.h;apex=Math.max(apex,s.h)
 }
 if(jump){
   assert.equal(events.filter(k=>k==='land').length,1);
   assert.ok(apex>p.height+.4&&apex<=p.height+.56);
   assert.ok(instantSpeed>=0&&instantSpeed<4,'hard landing at '+instantSpeed);
   assert.equal(p.land,1)
 }
 assert.equal(events.at(-1),'ground');
 assert.equal(s.mode,'walk');assert.equal(s.transit,null);
 assert.equal(s.tree,null);assert.equal(s.alt,0);
 assert.equal(s.h,0);assert.equal(s.vy,0);assert.equal(s.speed,0);
 assert.equal(s.z,p.z);assert.equal(s.x,p.x);assert.equal(s.side,p.side);
 assert.equal(T.create(T.snapshot(s)).z,s.z);
 assert.ok(save.found.every(id=>s.found.includes(id)));
 return p
}
test('Both bends close at a tangent, with separate playable heights at the crossing',()=>{
 assert.equal(T.LENGTH,T.LEGACY_LENGTH+30);
 const a=T.routePoint(T.UNDER),b=T.routePoint(T.OVER);
 near(a.x,b.x);near(a.y,b.y);assert.ok(a.tx*b.tx<0);
 near(T.elevation(T.UNDER),0);near(T.elevation(T.OVER),4);
 assert.deepEqual(T.routePoint(T.LENGTH),T.routePoint(0));
 let prev=T.routePoint(0),arc=0;
 for(let j=1;j<=T.LENGTH*10;j++){
   const q=T.routePoint(j/10);
   near(Math.hypot(q.tx,q.ty),1);
   const length=Math.hypot(q.x-prev.x,q.y-prev.y);
   near(length,.1);arc+=length;prev=q
 }
 assert.ok(Math.abs(arc-T.LENGTH)<.001);
 for(const z of [T.FORK,T.JOIN])assert.deepEqual(T.routePoint(z,1),T.routePoint(z,-1))
});
test('Every reachable branch allows a soft drop from both views, including after a return jump',()=>{
 let count=0;
 for(const t of T.trees){
   assert.deepEqual(T.levels.map((_,k)=>T.branchHeight(t,k)),[4,8,12]);
   for(const band of [0,1,2])for(const azimuth of [0,Math.PI]){
     const s=T.create({...at(t.z,t.x,t.side),tree:t.id,band,azimuth,mode:'top',alt:T.branchHeight(t,band)});
     if(azimuth){
       for(let j=0;j<2;j++){T.action(s,'jump',silent);wait(s,Math.max(196,Math.ceil((s.launch+s.duration)*120)))}
       assert.equal(s.tree,t);assert.equal(s.landed,true)
     }
     const p=follow(s);assert.equal(p.kind,'bough');
     assert.equal(p.height,4*(1+band));
     assert.equal(s.side,t.side);
     for(const u of T.trees)assert.ok(Math.hypot(u.x-s.x,u.z-s.z)>.74);
     for(const d of T.dens)assert.ok(Math.abs(s.x-d.x)>.88||s.z<d.z||s.z>d.end);
     wait(s,35,0,1);assert.equal(s.mode,'walk');assert.ok(s.z>p.z);
     count++
   }
 }
 assert.equal(count,96)
});
test('A ring can be used from the trunk, and the previous uneven perches migrate without losing acorns',()=>{
 for(const t of T.trees)for(const [band,pair] of [[3.72,3.32],[7.44,8.06]].entries()){
   const save={...at(t.z,t.x,t.side),tree:t.id,band,alt:pair[t.branch],mode:'top'};
   const old=T.create(save);
   assert.equal(old.mode,'top');assert.equal(old.alt,(band+1)*4);
   assert.deepEqual(old.found,[0,1]);
   const climbing=T.create({...save,mode:'climb',alt:(band+1)*4-.31});
   assert.equal(follow(climbing).kind,'bough')
 }
});
test('Upper walkway only drops to the lower trail and cannot bypass the finish',()=>{
 for(const dir of [-1,0,1]){
   const s=T.create({...at(T.OVER+1.5*dir,2*dir),found:[0,1,2,3,4,5,6,7]});
   const p=follow(s);assert.equal(p.kind,'cross');assert.equal(s.z,T.UNDER);
   assert.equal(s.round,false);assert.equal(T.won(s),false);assert.equal(T.passageAt(s),null);
   wait(s,440,0,1);assert.ok(s.side&&s.z>T.FORK&&s.speed>1)
 }
});
test('The moss path can be walked continuously in both directions',()=>{
 for(const dir of [-1,1]){
   const start=T.station(134),end=T.station(154);
   const s=T.create({...at(dir>0?start:end),yaw:dir<0?Math.PI:0});
   for(let j=0;j<1250&&dir*(s.z-(dir>0?end:start))<0;j++){
     assert.equal(T.passageAt(s),null);
     wait(s,1,0,dir);
     assert.equal(s.mode,'walk');
     assert.ok(!s.transit&&!s.h&&!s.bound)
   }
   assert.ok(dir>0?s.z>=end:s.z<=start);
   for(const id of [28,30])assert.ok(s.found.includes(id))
 }
});
test('Two side paths connect in both directions. No crossing can be triggered from outside the walkway.',()=>{
 for(const z of T.LINKS)for(const side of [-1,1])for(const dx of [-2.32,0,2.32]){
   const s=T.create(at(z+dx*.53,dx,side));assert.equal(follow(s).kind,'link');
   assert.equal(s.z,z);assert.equal(s.side,-side);assert.equal(follow(s).kind,'link');
   assert.equal(s.side,side);assert.equal(s.visited,3);
   const other=T.create(at(z+2,0,side));T.action(other,'drop',silent);assert.equal(other.transit,null)
 }
 const buttons=[];buttons[6]={pressed:true};
 assert.ok(readPad({buttons,axes:[0,0],mapping:'standard'}).buttons.includes('drop'));
 for(const z of [0,T.WATER,T.UNDER,T.FORK,T.JOIN,102]){
   const s=T.create(at(z));T.action(s,'drop',silent);assert.equal(s.transit,null)
 }
});

test('Sammy tucks at both mouths of each tunnel and softens a jump without toggling sneak',()=>{
 for(const d of T.dens)for(const dir of [-1,1]){
   const e=dir<0?d.end:d.z;
   const s=T.create({...at(e-dir*1.35,d.x),yaw:dir===1?0:Math.PI});
   wait(s,72,0,dir);
   assert.equal(s.mode,'den');assert.ok(s.crouch>.85&&!s.duck);
   assert.ok(T.create(T.snapshot(s)).crouch>.85);
   wait(s,Math.ceil(120*(.2+(d.end-d.z)/(T.speeds[1]*.92))),0,dir);
   assert.equal(s.mode,'walk');assert.equal(s.crouch,0);assert.ok(!s.duck)
 }
 const s=T.create(at(0));T.action(s,'jump',silent);
 for(let i=0;i<120&&s.bound;i++)wait(s,1);
 assert.ok(s.crouch>.6&&!s.duck);wait(s,30);assert.equal(s.crouch,0)
});
