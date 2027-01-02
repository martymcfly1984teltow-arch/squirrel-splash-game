import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {base,track,along,across,forest,limb} from '../dist/forest.js';
import {MAT,dot,sub,distance} from '../dist/mesh.js';
import {pose,camera,project} from '../dist/follow.js';
import {posts,chart,waymarks,branchMarker} from '../dist/field-map.js';
const silent=()=>{};
const ends=[T.OVER-T.HALF_DECK,T.OVER+T.HALF_DECK];
const bridge=ends.map(z=>T.trees.find(t=>t.z===z));
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' / '+b);
const play=(s,n,z=0,x=0)=>{
 for(let i=0;i<n;i++)T.navigate(s,1/120,{z,x},silent)
};
const mount=(t,k=0)=>T.create({v:1,realm:'wild',length:T.LENGTH,x:t.x,z:t.z,side:t.side,mode:'top',
  band:k,alt:4*(k+1),tree:t.id,inset:T.limbLength(t,k),found:[]});

test('V27 · exactly two oaks frame the 40 planks, even on the overlapping lower trail',()=>{
 const center=track(T.OVER),forward=along(T.OVER),right=across(T.OVER);
 const near=T.trees.filter(t=>{
   const d=sub(base(t),center);
   return Math.abs(dot(d,forward))<=8.001&&Math.abs(dot(d,right))<5.4
 });
 assert.deepEqual(near,bridge);assert.equal(T.partner(bridge[0]),bridge[1]);
 assert.ok(bridge[0].x<0&&bridge[1].x>0);close(bridge[1].z-bridge[0].z,16);
 for(const [i,t] of bridge.entries())close(dot(sub(base(t),center),forward),i?8:-8);
 let n=0,planks=new Set();
 forest(({m})=>{
   n+=m.n;
   for(let i=0;i<m.n*12;i+=12){
     const kind=m.v[i+11];
     if(kind===MAT.plank)planks.add(Math.round(m.v[i+10]));
     if(![MAT.bark,MAT.birch,MAT.oak,MAT.woodland].includes(kind))continue;
     const d=sub(m.v.subarray(i,i+3),center);
     if(d[1]<.9||d[1]>3.6||Math.abs(dot(d,right))>3.1)continue;
     assert.ok(Math.abs(dot(d,forward))>7.23)
   }
 });
 assert.equal(planks.size,40);assert.ok(n<500000)
});

test('V27 · every climbable oak clears the old 4.78 m span by at least 50 percent',()=>{
 assert.equal(T.trees.length,16);
 for(const a of T.trees){
   for(const b of T.trees)if(a!==b){
     const d=sub(base(a),base(b));
     assert.ok(Math.hypot(d[0],d[2])>=4.78*1.5)
   }
   for(let k=0;k<3;k++){
     assert.ok(T.branchProfile(a,k).length>1.5);
     assert.ok(T.landingDistance(a,k)>4.66);
     const s=mount(a,k);
     close(Math.hypot(...[0,2].map(j=>pose(s).origin[j]-base(a)[j])),.58);
     play(s,22,1);assert.ok(s.speed>0&&s.drive>.9&&s.walk>0);
     const stop=pose(s).origin;play(s,50);close(distance(stop,pose(s).origin),0);
     const copy=T.create(T.snapshot(s));close(distance(stop,pose(copy).origin),0);
     play(copy,360,1);close(T.woodLeft(copy),0);assert.equal(copy.alt,(k+1)*4);
     close(distance(limb(a,k),pose(copy).origin),0)
   }
 }
});

test('V27 · climb from both abutments, run, stop, back up and jump to a lower branch',()=>{
 for(const t of bridge){
   const dir=t===bridge[0]?1:-1;
   let s=T.create({v:1,realm:'wild',length:T.LENGTH,x:0,z:t.z-2.6*dir,yaw:dir<0?Math.PI:0,pathDir:dir,found:[]});
   assert.ok(T.pointTo(s,t,silent));play(s,590);
   assert.equal(s.tree,t);assert.equal(s.mode,'top');assert.ok(T.woodLeft(s)>4.4&&T.woodLeft(s)<5.5);
   T.seekLimb(s,2);play(s,510);assert.equal(s.band,2);
   const full=T.woodLeft(s);
   play(s,101,1);play(s,3);close(full-T.woodLeft(s),2.72*101/120);
   const diagonal=T.create(T.snapshot(s));play(diagonal,72,1,.26);
   assert.ok(T.woodLeft(diagonal)<T.woodLeft(s));
   const drop=T.passageAt(diagonal);
   assert.ok(Math.abs(drop.z-T.crownPosition(diagonal).z)<=1.571);
   const mid=T.woodLeft(s);
   play(s,35,-1);assert.ok(T.woodLeft(s)>mid&&T.woodLeft(s)<full);
   play(s,40);s=T.create(T.snapshot(s));
   const mark=branchMarker(s,(z,side,x)=>{const p=T.routePoint(z,side,x);return [p.x,p.y]});
   const foot=limb(s.tree,s.band,s.inset);
   close(mark[0],foot[0]);close(mark[1],foot[2]);
   assert.ok(T.jumpTo(s,0,silent));assert.ok(s.launch>T.LOAD+1);
   const count=Math.ceil((s.launch+s.duration)*120)+1;
   let previous=pose(s).origin;
   for(let i=0;i<count;i++){
     play(s,1);const f=camera(s,390/844),p=project(f,f.hero,390,844);
     assert.ok(p&&p.x>0&&p.x<390&&p.y>0&&p.y<844);
     assert.ok(distance(previous,f.body.origin)<.18);previous=f.body.origin
   }
   assert.equal(s.tree,T.partner(t));assert.equal(s.alt,4);
   play(s,150);play(s,120,-1);assert.ok(s.inset>2&&s.alt===4);
   play(s,495,-1);assert.equal(s.mode,'walk')
 }
});

test('V27 · V26 tree coordinates migrate without changing possessions or branch heights',()=>{
 const old=[[-1.96,9],[-2.04,36.08],[-1.95,53],[1.95,56],[-1.98,82],[2.04,114.75],[-1.94,93.1],[1.99,122.46]];
 for(const t of T.trees)for(const k of [0,1,2]){
   const [x,z]=old[t.pair];
   const before={...T.snapshot(mount(t,k)),x:t.branch?-x:x,z:T.station(z)+(t.branch?Math.sqrt(4.78**2-4*x*x):0),
     found:[1,3],hammer:true,axe:true};
   delete before.inset;
   const s=T.create(before);assert.equal(s.tree,t);assert.equal(s.z,t.z);assert.equal(s.x,t.x);
   assert.equal(s.band,k);assert.ok(s.hammer&&s.axe);assert.deepEqual(s.found,before.found);
   close(distance(pose(s).origin,limb(t,k)),0)
 }
});

test('V27 · signs use metres from each post, fork arrows reverse and the map opens at home',()=>{
 const labels=[],canvas={width:1440,height:876};
 const c=new Proxy({canvas,createRadialGradient:()=>({addColorStop(){}}),createLinearGradient:()=>({addColorStop(){}}),
   fillText:t=>labels.push(t)}, {get:(o,k)=>o[k]??silent});
 for(const p of posts){
   const s=Object.assign(T.create(),{z:p.z-p.dir*2,pathDir:p.dir,side:p.side||0});
   labels.length=0;waymarks(c,s,390,844,(x,z,y)=>({x:195+x*80,y:490-y*86}));
   for(const name of p.fork?['Farnweg','Pilzpfad']:[p.name])
     assert.ok(labels.includes(name+' '+Math.round(Math.abs(p.to-p.z))+' m'),name);
 }
 for(const s of [T.create(),T.aroundHome(T.create()),mount(bridge[0])]){
   labels.length=0;chart(c,s);
   for(const name of ['Farnweg','Pilzpfad','Holzbrücke','16 m','Vorplatz','Sammy'])assert.ok(labels.includes(name))
 }
});

test('V27 · low roots lift the pads only on contact and reduced motion disables camera roll',()=>{
 for(const r of T.lowRoots)for(const x of [-1,0,1]){
   const z=T.rootAt(r,x);assert.ok(T.padClearance(r,x,z,1)>T.padClearance(r,x,z,0));
   close(T.padClearance(r,x,z+.5,1),0)
 }
 const s=Object.assign(T.create(),{openingPose:0,z:16,speed:3,bank:.9});
 assert.ok(camera(s,.46).roll>0);
 s.gentle=true;close(camera(s,.46).roll,0)
});
