import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {base,limb,limbAxis} from '../dist/forest.js';
import {U,cross,distance,dot,sub,unit} from '../dist/mesh.js';

const flat=([x,,z])=>[x,0,z];
const horizontal=(a,b)=>distance(flat(a),flat(b));
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,`${a} vs ${b}`);
const tiers=[0,1,2];

test('V48 · the six branches of each oak fan out in plan, including the return route',()=>{
 assert.equal(T.boughs.length,32);
 for(const t of T.boughs){
   const other=T.oppositeLimb(t);
   assert.equal(T.oppositeLimb(other),t);
   assert.deepEqual(base(t),base(other));
   assert.equal(t.stations.length,3);
   for(const k of tiers)for(const j of tiers){
     if(j<k){
       const pair=`side ${T.limbIndex(t)}, tiers ${j}/${k}`;
       assert.ok(horizontal(limb(t,k),limb(t,j))>.6,pair);
       assert.ok(dot(limbAxis(t,k),limbAxis(t,j))<Math.cos(8*Math.PI/180),pair)
     }
     if(t.link==null){
       const angle=k===j?45:20;
       assert.ok(dot(limbAxis(t,k),limbAxis(other,j))<Math.cos(angle*Math.PI/180),
         `oak ${t.id}, opposing tiers ${k}/${j}`)
     }
   }
 }
});

test('V48 · each walkable axis projects onto its own along and lateral coordinates',()=>{
 for(const t of T.boughs){
   const root=base(t),chord=flat(sub(base(T.partner(t)),root));
   const along=unit(chord),right=cross(along,U);
   close(Math.hypot(...chord),t.chord);
   for(const k of tiers){
     const pad=t.stations[k],axis=limbAxis(t,k);
     close(Math.atan2(dot(axis,right),dot(axis,along)),pad.yaw);
     for(const inset of [0,T.limbLength(t,k)/2,T.limbLength(t,k)]){
       const p=flat(sub(limb(t,k,inset),root)),scale=1-inset/T.reachFor(t,k);
       const bend=T.branchCurve(t,k,inset);
       close(dot(p,axis),T.branchProfile(t,k).length*scale);
       close(dot(p,cross(axis,U)),bend);
       close(dot(p,along),pad.along*scale-Math.sin(pad.yaw)*bend);
       close(dot(p,right),pad.side*scale+Math.cos(pad.yaw)*bend);
       close(T.limbFraction(t,k,inset),dot(p,along)/t.chord)
     }
   }
 }
});

test('V48 · the jump calculation uses horizontal world distance to all equal and lower tiers',()=>{
 for(const t of T.boughs)for(const k of tiers)for(let j=0;j<=k;j++){
   const a=limb(t,k),b=limb(T.partner(t),j);
   close(T.landingDistance(t,k,j),horizontal(a,b))
 }
});

test('V48 · V47 saves follow the relocated trunks on both sides of the circuit and fork',()=>{
 // Freeze V47 coordinates independently of the current routing table.
 const old=[
   [-1.96,13.2],[2.04,179.7],[-1.95,55.26,-1],[-1.95,71.9,1],
   [-1.98,100.88],[-2.04,130.75],[1.96,19.65],[-2.04,168.93],
   [1.95,65.8,-1],[1.95,82.6,1],[1.98,108.12],[2.04,146.75],
   [-1.94,115.85],[1.94,123],[-1.99,26.86],[1.44,35.04]
 ];
 for(const t of T.boughs){
   const [x,z,side=0]=old[t.id],found=[16,24,25,26];
   const save={v:1,length:187.5,realm:'wild',tree:t.id,link:t.link!=null,x,z,side,found,crownSteps:-3};
   for(const band of tiers){
     const s=T.create({...save,mode:'top',band,alt:4*(band+1),inset:0,perched:true,landed:true});
     for(const state of [s,T.create(T.snapshot(s))]){
       assert.equal(state.tree,t);
       assert.deepEqual([state.x,state.z,state.side],[t.x,t.z,t.side]);
       assert.equal(state.band,band);
       assert.ok(state.landed&&T.canContinue(state));
       assert.equal(state.crownSteps,-3);
       assert.deepEqual(state.found,found)
     }
   }
   const climbing=T.create({...save,mode:'climb',alt:5.7,azimuth:1.9});
   assert.equal(climbing.tree,t);
   assert.equal(climbing.mode,'climb');
   close(climbing.alt,5.7);
   close(climbing.azimuth,1.9)
 }
});

test('V48 · switching at the trunk gives a choice of all three landings, with no free lap progress',()=>{
 const quiet=()=>{},rest={x:0,z:0};
 for(const t of T.boughs){
   const s=T.create({v:1,length:T.LENGTH,realm:'wild',mode:'top',tree:t.id,link:t.link!=null,
     x:t.x,z:t.z,side:t.side,alt:12,band:2,inset:0,found:[]});
   const before=s.crownSteps;
   T.action(s,'switch',quiet);
   assert.ok(s.relay);
   for(let i=0;i<600&&s.relay;i++)T.navigate(s,1/60,rest,quiet);
   assert.equal(s.tree,T.oppositeLimb(t));
   assert.ok(T.canContinue(s));
   assert.equal(s.crownSteps,before);
   const save=T.snapshot(s);
   for(const k of tiers){
     const u=T.create(save);
     assert.equal(u.tree,s.tree);
     assert.ok(T.jumpTo(u,k,quiet));
     for(let i=0;i<600&&u.mode==='swing';i++)T.navigate(u,1/60,rest,quiet);
     assert.equal(u.tree,T.partner(s.tree));
     assert.equal(u.band,k);assert.ok(u.landed)
   }
 }
});
