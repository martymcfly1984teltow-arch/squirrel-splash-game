import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {pose,camera,project} from '../dist/follow.js';
import {distance} from '../dist/mesh.js';
import {lens} from '../dist/bough.js';

const quiet=()=>{},rest={x:0,z:0};
function ascend(t,band){
 const s=T.create({v:1,length:T.LENGTH,realm:'wild',mode:'walk',x:0,z:t.z,side:t.side,found:[]});
 T.pointTo(s,t,quiet);
 for(let k=0;k<=band;k++){
   if(k)T.action(s,'next',quiet);
   for(let i=0;i<600&&(!T.canContinue(s)||s.band!==k);i++)T.navigate(s,1/60,rest,quiet);
   assert.equal(s.tree,t);
   assert.ok(T.canContinue(s)&&s.band===k)
 }
 return s
}

test('V47 · walk up to any oak and follow the alternating verges, including the seam',()=>{
 assert.equal(T.circuit.length,16);
 for(const [j,t] of T.circuit.entries()){
   const next=T.circuit[(j+1)%16],s=ascend(t,0);
   assert.ok(t.x*next.x<0);
   T.action(s,'continue',quiet);
   for(let n=0;n<600&&s.tree.id===t.id;n++)T.navigate(s,1/60,rest,quiet);
   assert.equal(s.tree.id,next.id);
   assert.ok(s.landed&&s.impact>0)
 }
});

test('V47 · six full laps at 4, 8 and 12 m in both directions, without ever touching the trail',()=>{
 for(const band of [0,1,2])for(const direction of [1,-1]){
   const start=direction===1?0:1,s=ascend(T.circuit[start],band),dt=direction===1?1/60:1/120;
   const visits=new Set(),events=[];
   let last=pose(s).origin;
   for(let i=0;i<16;i++){
     const here=s.tree.id;
     visits.add(here);
     assert.ok(T.canContinue(s));
     const emit=e=>events.push(e);
     // A normal jump back starts a lap in the opposite direction.
     T.action(s,i||direction===1?'continue':'jump',emit);
     let airborne=false;
     for(let n=0;n<10/dt&&s.tree.id===here;n++){
       T.navigate(s,dt,rest,emit);
       assert.ok(s.mode==='top'||s.mode==='swing');
       assert.equal(s.band,band);
       const {z}=T.crownPosition(s);
       assert.ok(z>=0&&z<T.LENGTH);
       airborne||=s.mode==='swing'&&s.elapsed>s.launch;
       const next=pose(s).origin;
       assert.ok(distance(last,next)<dt*9,'jump in position at oak '+here);
       last=next
     }
     assert.ok(airborne&&s.landed&&s.perched&&s.impact>0);
     assert.equal(s.tree.id,T.circuit[(16+start+direction*(i+1))%16].id);
     const resume=T.create(T.snapshot(s));
     assert.equal(resume.tree,s.tree);
     assert.equal(resume.band,band);
     assert.ok(resume.landed&&T.canContinue(resume));
     assert.equal(resume.side,s.tree.side);
     assert.equal(resume.crownSteps,(i+1)*direction);
   }
   assert.equal(visits.size,16);
   assert.equal(s.round,true);
   assert.equal(events.filter(x=>x==='twig').length,16);
   assert.ok(!events.includes('ground'));
   assert.equal(s.found.filter(i=>T.finds[i].kind==='gold').length,band===2?8:0)
 }
});

test('V47 · stopping during a change of bough waits for a secure foothold',()=>{
 const s=ascend(T.circuit[1],1);
 T.action(s,'continue',quiet);
 let frame=camera(s,320/740),canvas=lens(s,320,740);
 for(let n=0;n<120;n++){
   T.navigate(s,1/60,rest,quiet);
   if(n===14){
     assert.ok(s.relay&&s.perch<1);
     T.action(s,'act',quiet);
     assert.equal(T.jumpTo(s,0,quiet),false)
   }
   const next=camera(s,320/740,frame,1/60),p=project(next,next.hero,320,740);
   assert.ok(distance(frame.eye,next.eye)<.35);
   assert.ok(p.x>64&&p.x<256&&p.y>148&&p.y<592);
   const view=lens(s,320,740);
   assert.ok(Math.abs(view.cx-canvas.cx)<4&&Math.abs(T.delta(view.pano,canvas.pano))<.13);
   canvas=view;
   frame=next
 }
 assert.equal(s.tree,T.oppositeLimb(T.circuit[1]));
 assert.ok(T.canContinue(s));
 T.action(s,'continue',quiet);
 assert.ok(T.runningUp(s));
 T.action(s,'act',quiet);
 assert.ok(T.canContinue(s)&&s.mode==='top')
});

test('V47 · a V46 grip follows its moved oak and jumping back and forth never counts as a lap',()=>{
 const old=[13.2,168.93,61.69,64.04,100.88,130.75,19.65,176.79,68.43,76.45,108.12,146.75,115.85,123,154.17,161.26];
 for(const t of T.trees){
   const x=[3,9,14,15].includes(t.id)?-t.x:t.x;
   const s=T.create({v:1,length:T.LENGTH,realm:'wild',mode:'top',tree:t.id,x,z:old[t.id],
     side:t.side,band:1,alt:8,found:[24,25,26]});
   assert.equal(s.tree,t);
   assert.deepEqual(s.found,[24,25,26])
 }
 const s=ascend(T.circuit[0],0);
 for(let i=0;i<16;i++){
   T.action(s,'jump',quiet);
   for(let n=0;n<360&&s.mode==='swing';n++)T.navigate(s,1/60,rest,quiet);
   assert.equal(s.crownSteps,1-i%2);
   assert.equal(s.round,false)
 }
});
