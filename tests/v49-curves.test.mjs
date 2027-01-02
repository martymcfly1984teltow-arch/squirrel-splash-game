import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {base,limb,limbAxis,branchSection} from '../dist/forest.js';
import {lens} from '../dist/bough.js';
import {branchMarker} from '../dist/field-map.js';
import {add,sub,distance,dot,unit,U,cross} from '../dist/mesh.js';

const flat=([x,,z])=>[x,0,z];
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' vs '+b);
const branches=T.allBoughs;

test('V49 · curved bark turns smoothly in plan without moving the jump pads or adding a speed surge',()=>{
 let left=0,right=0,reverse=0;
 for(const t of branches)for(const k of [0,1,2]){
   const end=T.limbLength(t,k),axis=limbAxis(t,k),lateral=cross(axis,U);
   const chord=sub(base(T.partner(t)),base(t)),forward=unit(flat(chord));
   const {along,side}=t.stations[k];
   const pad=add(add(base(t),forward,along),cross(forward,U),side);
   close(distance(flat(pad),flat(limb(t,k))),0);
   for(const at of [0,end,t.reach[k]]){
     assert.equal(T.branchCurve(t,k,at),0);
     assert.equal(T.branchBend(t,k,at),0);
     close(distance(limbAxis(t,k,at),axis),0)
   }
   let min=0,max=0;
   for(let j=1;j<48;j++){
     const at=end*j/48,d=1e-5*t.span/t.chord;
     const movement=sub(limb(t,k,at-d),limb(t,k,at+d));
     const bend=T.branchCurve(t,k,at),q=branchSection(t,k,at);
     min=Math.min(min,bend);max=Math.max(max,bend);
     close(dot(sub(limb(t,k,at),base(t)),lateral),bend);
     close(dot(movement,lateral)/(2e-5),T.branchBend(t,k,at));
     close(distance(limbAxis(t,k,at),unit(flat(movement))),0);
     close(distance(q.axis,unit(movement)),0);
     close(distance(add(q.center,q.up,q.radius),limb(t,k,at)),0);
     close(dot(q.right,q.axis),0);close(dot(q.up,q.right),0);
     const speed=Math.hypot(...flat(movement))/(2e-5);
     assert.ok(speed>.999999&&speed<1.02)
   }
   assert.ok(max-min>.012*end*t.chord/t.span);
   if(min<-.01)left++;
   if(max>.01)right++;
   if(min<-.003&&max>.003)reverse++
 }
 assert.ok(left>30&&right>30&&reverse>2)
});

test('V49 · map marker, Canvas lens and contact station follow the same curve',()=>{
 const map=(z,side,x)=>{const p=T.routePoint(z,side,x);return [p.x,p.y]};
 for(const tree of branches)for(const band of [0,1,2]){
   const h=T.branchHeight(tree,band);
   const s=Object.assign(T.create(),{mode:'top',tree,band,perch:1,alt:h});
   for(const fraction of [.21,.48,.73]){
     const inset=s.inset=T.limbLength(tree,band)*fraction;
     const [x,,z]=limb(tree,band,inset),mark=branchMarker(s,map);
     close(x,mark[0]);close(z,mark[1]);
     const rig=lens(s,390,844);
     const foot=rig.project(rig.track,h+T.branchLift(tree,band,inset),band);
     close(foot.x,rig.cx);close(foot.y,rig.cy);
     const lip=rig.project(rig.reach,h+T.branchLift(tree,band,0),band);
     close(lip.drift,-T.branchCurve(tree,band,inset));
   }
 }
});

test('V49 · every side route has three distinct Canvas targets clear of the controls',()=>{
 for(const tree of T.spurs){
   const next=T.partner(tree);
   const s=Object.assign(T.create(),{mode:'top',tree,band:2,perch:1,alt:T.branchHeight(tree,2)});
   for(const [w,h] of [[320,568],[320,740],[768,1024]])for(const camera of [-.16,.177]){
     for(const f of [0,.5,1])for(const sight of [0,1]){
       Object.assign(s,{inset:T.limbLength(tree,2)*f,camera,sight});
       const rig=lens(s,w,h);
       let previous;
       for(const k of [0,1,2]){
         const tip=rig.project(tree.span-next.reach[k],T.branchHeight(next,k));
         assert.ok(tip.y>.18*h&&tip.y<.68*h&&tip.x>.06*w&&tip.x<.94*w);
         if(sight)assert.ok(tip.x+Math.max(.48*tip.u,15)<w-76);
         if(previous)assert.ok(Math.hypot(previous.x-tip.x,previous.y-tip.y)>40);
         previous=tip
       }
     }
   }
 }
});
