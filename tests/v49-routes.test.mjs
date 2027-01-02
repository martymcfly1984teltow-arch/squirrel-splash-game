import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {branchSection,limb} from '../dist/forest.js';
import {camera,pose} from '../dist/follow.js';
import {add,distance,U} from '../dist/mesh.js';
import {hit,targets} from '../dist/targets.js';
import {branchMarker} from '../dist/field-map.js';

const quiet=()=>{},rest={x:0,z:0};
function perch(tree,k){
 const s=T.create({v:1,length:T.LENGTH,realm:'wild',mode:'top',tree:tree.id,side:tree.side,
   alt:T.branchHeight(tree,k),band:k,x:tree.x,z:tree.z,found:[],inset:0,
   spur:tree.spur,link:tree.link!=null});
 assert.equal(s.tree,tree);return s
}
function settle(s,hz=60){
 for(let i=0;i<hz*14;i++){
   T.navigate(s,1/hz,rest,quiet);
   if(!s.relay&&!s.detour&&(!s.tree||T.canContinue(s)))return
 }
 assert.fail('No foothold at '+s.tree?.id+' '+s.mode+' '+s.alt)
}

test('V49 · switch from either side of the main loop, use the low branch and return to the loop',()=>{
 for(const t of T.spurs){
   for(const a of [T.trees[t.id],T.oppositeLimb(T.trees[t.id])])for(const k of [0,1,2]){
     const s=perch(a,k);T.action(s,'detour',quiet);settle(s);
     assert.equal(s.tree,t);assert.equal(s.band,1);assert.equal(s.alt,4);
     assert.equal(T.create(T.snapshot(s)).tree,t);
     assert.ok(T.jumpTo(s,0,quiet));settle(s);
     assert.equal(s.tree,T.partner(t));assert.equal(s.alt,2.5);
     assert.equal(s.crownSteps,0);assert.ok(!s.round);
     const resumed=T.create(T.snapshot(s));assert.equal(resumed.tree,s.tree);
     assert.equal(resumed.alt,2.5);
     T.action(s,'detour',quiet);settle(s);
     assert.equal(s.tree.id,T.partner(t).id);assert.ok(!s.tree.spur);
     assert.equal(s.alt,4);assert.equal(s.band,0);
     T.action(s,'continue',quiet);settle(s);
     assert.equal(s.crownSteps,1)
   }
 }
});

test('V49 · all gold choices are reachable and follow the preview in both directions',()=>{
 let up=0,higher=0,blocked=0;
 for(const t of T.spurs)for(let k=0;k<3;k++){
   const to=T.partner(t),s=perch(t,k),top=T.highestLanding(t,k);
   const marks=targets(s,camera(s,320/740),320,740,[]);
   assert.equal(marks.filter(m=>m.item.kind==='landing'&&m.item.rail).length,top+1);
   for(let j=0;j<3;j++){
     const u=perch(t,k);
     if(j>top){
       assert.equal(T.aimAt(u,j),false);assert.equal(T.jumpTo(u,j,quiet),false);
       assert.equal(u.mode,'top');blocked++;continue
     }
     const start=limb(t,k),end=limb(to,j),rise=end[1]-start[1];
     const choice=hit(marks,278,T.bandRow(740,j));
     assert.equal(choice.item.kind,'landing');assert.equal(choice.item.band,j);
     assert.ok(T.aimAt(u,j));
     const plan=T.flightPlan(t,k,j);
     assert.ok(T.jumpTo(u,j,quiet));
     assert.equal(plan.duration,u.duration);assert.equal(plan.arc,u.arc);
     assert.ok(Math.abs(T.landingRise(t,k,j)-rise)<1e-6);
     if(j>k){
       up++;if(rise>0)higher++;
       assert.ok(rise<=1.9&&j===k+1);
       assert.ok(4*u.arc>rise,'the forepaws land on the descending arc')
     }
     for(const f of [.15,.34,.58,.79,.96]){
       u.elapsed=u.launch+f*u.duration;
       const body=pose(u);
       assert.ok(Math.abs(body.origin[1]-(start[1]+f*rise+4*u.arc*f*(1-f)))<.001);
       assert.ok(camera(u,320/740).vp.every(Number.isFinite))
     }
     settle(u);
     assert.equal(u.tree,to);assert.equal(u.band,j);
     assert.ok(distance(pose(u).origin,end)<.01);
     const p=branchMarker(u,(z,side,x)=>{const a=T.routePoint(z,side,x);return [a.x,a.y]});
     assert.ok(Math.hypot(p[0]-end[0],p[1]-end[2])<.001)
   }
 }
 assert.ok(up>=8&&higher>=8&&blocked>=10)
});

test('V49 · reach the low way, stop a switch, and drop safely on the correct bank',()=>{
 for(const t of T.spurs){
   const s=perch(t,1);
   T.seekLimb(s,0);settle(s,30);
   assert.equal(s.alt,2.5);assert.equal(s.tree,t);
   T.action(s,'detour',quiet);T.action(s,'act',quiet);
   assert.ok(!s.detour&&!s.relay);
   T.action(s,'drop',quiet);
   for(let i=0;i<220&&s.transit;i++){
     T.navigate(s,1/60,rest,quiet);
     assert.ok(pose(s).origin.every(Number.isFinite))
   }
   assert.equal(s.mode,'walk');assert.equal(s.side,t.side);
   assert.ok(Math.abs(s.z-t.z)<2)
 }
});

test('V49 · descents from the tip, middle and fork pass clear of every lower lane',()=>{
 for(const root of T.trees){
   const arms=[root,T.oppositeLimb(root),T.spurAt(root)].filter(Boolean);
   const rings=arms.flatMap(tree=>[0,1,2].flatMap(band=>
     Array.from({length:42},(_,i)=>({
       ...branchSection(tree,band,T.limbLength(tree,band)*i/41),tree,band
     }))));
   for(const t of arms)for(const k of [0,1,2])for(const fraction of [0,.5,.95]){
     const s=perch(t,k);
     s.inset=fraction*T.limbLength(t,k);
     T.action(s,'drop',quiet);
     const tr=s.transit;
     for(let i=40;i<=96;i+=2){
       tr.t=i/100;tr.elapsed=tr.prep+tr.duration*tr.t;s.h=T.boughHeight(tr,tr.t);
       const body=add(pose(s).origin,U,.3);
       for(const ring of rings){
         if(ring.tree===t&&ring.band===k||Math.abs(ring.center[1]-body[1])>1.3)continue;
         assert.ok(distance(ring.center,body)-ring.radius>=.21,
           `tree ${t.id}, arm ${T.limbIndex(t)}, band ${k}, inset ${fraction}, time ${tr.t}`)
       }
     }
   }
 }
});
