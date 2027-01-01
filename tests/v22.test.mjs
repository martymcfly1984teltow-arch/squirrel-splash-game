import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {camera,project} from '../dist/follow.js';
import {dot,sub,unit,distance} from '../dist/mesh.js';
import {track,across,along} from '../dist/forest.js';

const dt=1/120,no=()=>{};
const at=(z,data={})=>T.create({v:1,realm:'wild',length:T.LENGTH,x:0,z,found:[],...data});
function run(s,frames,z=0,x=0,emit=no){
 for(let i=0;i<frames;i++)s=T.navigate(s,dt,{z,x},emit);
 return s
}

test('V22 · one press turns once, holding or pushing forward continues, left and right follow the view',()=>{
 let s=at(115),turns=0;
 const count=k=>{if(k==='turnAround')turns++};
 Object.assign(s.orbit,{hold:2,pan:1.75,yaw:1.75});
 s=run(s,180,-1,0,count);
 assert.equal(turns,1);assert.equal(T.heading(s),-1);
 assert.ok(s.z<113&&Math.abs(s.orbit.pan)<.05);
 const z=s.z;
 s=run(s,7,-.14,0,count);s=run(s,25,-.6,0,count);
 assert.equal(turns,1);
 s=run(s,30);s=run(s,92,1,.43,count);
 assert.ok(s.x<-.33&&s.z<z-1);
 const back=s.z;
 s=run(s,95,-1,.4,count);
 assert.equal(turns,2);assert.equal(T.heading(s),1);assert.ok(s.z>back&&s.vx>0)
});

test('V22 · the rear camera returns behind Sammy on paths, deck, tunnel, water, start seam and oak circuit',()=>{
 for(const stride of [2,5])for(let s of [
   at(115),at(T.OVER+2),at(64,{side:-1}),at(9,{mode:'den',den:0}),at(94,{mode:'den',den:1}),
   at(25,{mode:'water',bridge:true}),Object.assign(T.aroundHome(T.create()),{z:15}),T.create()
 ]){
   let f=camera(s,.46);
   for(let j=0;j<150;j+=stride){
     s=run(s,stride,j<29?-1:j<36?0:1);
     f=camera(s,.46,f,dt*stride);
     const q=project(f,f.hero,1,1);
     assert.ok(q&&q.x>.12&&q.x<.88&&q.y>.16&&q.y<.85,'Sammy outside view at '+s.z);
     assert.ok(distance(f.eye,f.hero)>1.1,'lens too close at '+s.z);
     if(s.mode==='den'){
       const z=s.z+dot(sub(f.eye,track(s.z)),along(s.z));
       if(z>s.den.z&&z<s.den.end)assert.ok(Math.abs(dot(sub(f.eye,track(z)),across(z)))<1.46)
     }
   }
   assert.equal(T.heading(s),-1);
   assert.ok(dot(unit(sub(f.focus,f.eye)),f.body.z)>.76,'facing away from trail at '+s.z);
   assert.ok(dot(unit(sub(f.hero,f.eye)),f.body.z)>.72,'lens off to side at '+s.z)
 }
});

test('V22 · one downward input suffices to finish a complete reverse run with up, on either branch at all paces',()=>{
 for(const dir of [-1,1])for(const paceId of [0,1,2])for(const edge of [-1,1]){
   let s=T.create(),turns=0,branch,water=0,f=camera(s,.46);
   s.album.items=1023;s.paceId=paceId;
   const emit=k=>{
     if(k==='turnAround')turns++;
     if(k==='choice')branch=s.side;
     if(k==='stone')water++
   };
   for(let j=0;j<22500&&s.status==='play';j++){
     const x=T.forkAhead(s)?edge*.39:T.choice(s)&&!s.pref?edge*dir*.51:0;
     s=T.navigate(s,dt,{z:j?1:dir,x},emit);
     assert.equal(T.heading(s),dir)
     if(j%4===3){
       f=camera(s,.46,f,dt*4);
       const q=project(f,f.hero,1,1);
       assert.ok(q&&q.x>.09&&q.x<.91&&q.y>.12&&q.y<.89,'framing at '+s.z);
       if(s.bridge&&s.mode==='walk')assert.ok(dot(unit(sub(f.hero,f.eye)),f.body.z)>.64)
     }
   }
   assert.equal(s.status,'won');assert.equal(turns,+(dir<0));
   assert.equal(branch,edge*dir);assert.equal(s.crossed,3);assert.equal(water>3,edge===1)
 }
});

test('V22 · saving mid-turn or looking sideways preserves the direction, with yaw as a legacy fallback',()=>{
 for(let s of [at(118),Object.assign(T.aroundHome(T.create()),{z:14})]){
   s=run(s,1,-1);
   const saved=T.snapshot(s);
   let restored=T.create(saved);
   assert.equal(T.heading(restored),-1);
   restored=run(restored,80,1);
   assert.ok(restored.z<s.z-.39);
   restored.yaw=Math.PI/2;
   assert.equal(T.heading(T.create(T.snapshot(restored))),-1);
   assert.equal(T.heading(run(restored,1,-1)),1)
 }
 assert.equal(T.heading(at(125,{yaw:Math.PI})),-1);
 assert.equal(T.heading(at(125,{pathDir:42})),1)
});

test('V22 · holding down on the log keeps the new direction across the landing and a second turn works',()=>{
 let s=at(T.WATER+4.1,{mode:'water',bridge:true}),turns=0;
 const count=k=>{if(k==='turnAround')turns++};
 s=run(s,310,-1,0,count);
 assert.equal(s.mode,'walk');assert.ok(s.z<T.WATER);
 assert.equal(turns,1);assert.equal(T.heading(s),-1);
 s=run(s,3);s=run(s,1,-1,0,count);
 assert.equal(turns,2);assert.equal(T.heading(s),1)
});

test('V22 · directions to a treasure and jump previews agree with the new view',()=>{
 let s=at(116);
 T.traceItem(s,6);
 assert.match(T.guide(s).text,/^↓ Links/);
 s=run(s,1,-1);
 assert.match(T.guide(s).text,/^↑ Rechts/);
 s=run(s,72);
 assert.ok(T.prepare(s));s=run(s,52,1,.44);
 const b=T.plan(s);assert.ok(b.toZ<s.z&&b.toX<s.x);
 T.release(s,no);s=run(s,97);
 assert.ok(Math.abs(s.z-b.toZ)<.01&&Math.abs(s.x-b.toX)<.01);
 assert.equal(T.heading(s),-1)
});

test('V22 · an off-centre sideways thumb does not turn the camera, a deliberate diagonal does',()=>{
 const s=run(at(114),14,-.27,.91);
 assert.equal(T.heading(s),1);
 assert.equal(T.heading(run(s,1,-.72,.68)),-1)
});

test('V22 · a held descent ends at the foot of the tree and does not become a turn or run',()=>{
 const t=T.trees[0];
 const s=at(t.z,{mode:'climb',tree:t.id,x:t.x,side:t.side,pathDir:-1,alt:1.55});
 let turns=0;
 run(s,196,-1,0,k=>{if(k==='turnAround')turns++});
 assert.equal(s.mode,'walk');assert.equal(turns,0);
 assert.equal(s.speed,0);assert.equal(T.heading(s),-1);
 run(s,3);run(s,48,1);
 assert.ok(s.z<t.z&&s.vz<0)
});

test('V22 · the same downward gesture carries from the forest onto the oak circuit and back',()=>{
 let s=T.create(),swaps=0,turns=0;
 const count=k=>{if(k==='turnAround')turns++};
 for(let j=0;j<620&&swaps<2;j++){
   const prev=s;
   s=run(s,1,-1,!s.homeRun?-1:s.time-s.lastSwitch<.3?0:1,count);
   if(prev!==s)swaps++;
   assert.equal(T.heading(s),-1)
 }
 assert.equal(swaps,2);assert.equal(turns,1);assert.ok(!s.homeRun)
});
