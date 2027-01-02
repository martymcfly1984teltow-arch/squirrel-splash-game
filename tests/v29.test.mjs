import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {branchSection,limb,branchGrowth,airPoint} from '../dist/forest.js';
import {camera,pose,project} from '../dist/follow.js';
import {distance,dot,sub,unit,Mesh,MAT} from '../dist/mesh.js';
import {sammy} from '../dist/animal.js';

const quiet=()=>{},bridge=T.trees.filter(T.bridgeOak);
const perch=(tree,band,u=.66)=>T.create({v:1,length:T.LENGTH,realm:'wild',mode:'top',
 tree:tree.id,x:tree.x,z:tree.z,side:tree.side,alt:4*(band+1),band,
 inset:u*T.limbLength(tree,band),found:[1,3],hammer:true});
function run(s,frames,x=0,z=0,hz=120){
 for(let i=0;i<frames;i++)T.navigate(s,1/hz,{x,z},quiet)
}
const near=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol,a+' / '+b);

test('Four moss shelves follow one even rise. The old summit no longer offers a drop',()=>{
 assert.equal(T.STEPS.length,4);
 const s=T.create({v:1,realm:'wild',length:T.LENGTH,x:0,z:T.station(130.5),found:[]});
 assert.equal(T.passageAt(s),null);
 let height=4;
 for(let z=T.station(117.35);z<T.STEPS[0];z+=.05){
   const next=T.elevation(z);
   assert.ok(next>=height-1e-7&&next-height<.021);
   height=next
 }
 near(height,8);near(T.elevation(T.STEPS.at(-1)+3.46),0)
});

test('Opposing bridge tips leave daylight above the deck at all three heights',()=>{
 assert.deepEqual(bridge.map(t=>t.id),[5,11]);
 const before=[1.22,2.79,3.18];
 for(const a of bridge)for(const k of [0,1,2]){
   const b=T.partner(a),gap=T.landingDistance(a,k);
   near(gap,before[k]+1.66,.006);
   const twigs=[a,b].reduce((d,t)=>d+.24+.617*branchGrowth(t,k).length,0);
   assert.ok(gap-twigs>1.5);
   for(let j=0;j<=k;j++){
     const s=perch(a,k,0);
     T.jumpTo(s,j,quiet);s.elapsed=s.launch+.5*s.duration;
     near(distance(pose(s).origin,airPoint(limb(a,k),limb(b,j),s.arc,.5)),0);
     run(s,Math.ceil(.5*s.duration*120)+1);
     assert.equal(s.tree,b);assert.equal(s.band,j)
   }
 }
});

test('Both hands find the side and underside on all 48 limbs, even after reloading',()=>{
 for(const t of T.trees)for(const k of [0,1,2])for(const x of [-1,1]){
   const s=perch(t,k),start=s.inset;
   assert.ok(T.canWrap(s));
   const {right,center,radius,up}=branchSection(t,k,start);
   run(s,56,x);const side=pose(s);
   assert.ok(x*dot(side.y,right)>.999);
   near(distance(side.origin,center),radius);
   run(s,120,x);run(s,150);
   near(s.inset,start);near(s.wrap,x*Math.PI);near(s.speed,0);
   const bottom=pose(s);
   near(dot(bottom.y,up),-1);near(distance(bottom.origin,center),radius);
   near(dot(bottom.z,bottom.y),0);near(s.poise,0);
   const saved=T.snapshot(s),copy=T.create(saved);
   near(distance(bottom.origin,pose(copy).origin),0);
   assert.deepEqual(copy.found,[1,3]);assert.equal(copy.hammer,true);
   run(copy,12,0,1);assert.ok(copy.inset<start&&copy.speed>0);
   assert.equal(copy.wrap,s.wrap);
   const older=T.create({...saved,wrap:undefined});
   near(distance(pose(older).origin,limb(t,k,start)),0);
   run(s,160,-x);near(s.wrap,0);near(s.inset,start)
 }
});

test('The tip, trunk and jump controls stay reachable from underneath',()=>{
 for(const t of bridge)for(const x of [-1,1]){
   const s=perch(t,1);run(s,120,x);
   const saved=T.snapshot(s);
   run(s,840,0,1);assert.equal(s.mode,'top');near(s.wrap,0);near(s.inset,0);
   assert.ok(!T.canWrap(s));
   const back=T.create(saved);run(back,485,0,-1);
   assert.equal(back.mode,'climb');near(back.wrap,0);
   const next=T.create(saved);T.seekLimb(next,2);run(next,760);
   assert.equal(next.band,2);near(next.wrap,0);
   const down=T.create(saved);T.action(down,'drop',quiet);
   assert.equal(down.transit.kind,'bough');near(down.wrap,saved.wrap);
   run(down,124);near(down.wrap,0);near(down.transit.t,0);
   run(down,264);assert.equal(down.mode,'walk');assert.equal(down.tree,null);
   const jump=T.create(saved);T.jumpTo(jump,0,quiet);run(jump,35);
   assert.ok(T.runningUp(jump)&&Math.abs(jump.wrap)<Math.PI);
   const here=pose(jump).origin;T.action(jump,'act',quiet);run(jump,60);
   assert.equal(jump.mode,'top');near(distance(here,pose(jump).origin),0);
   T.jumpTo(jump,0,quiet);run(jump,Math.ceil(jump.launch*120));
   near(jump.wrap,0);near(jump.inset,0);
   run(jump,Math.ceil(jump.duration*120));
   assert.equal(jump.tree,T.partner(t));assert.equal(jump.band,0)
 }
});

test('The camera stays level during a turn. Aiming clears the controls below the branch',()=>{
 for(const t of T.trees)for(const x of [-1,1]){
   const s=perch(t,2);
   let last=camera(s,320/740);
   for(let i=0;i<130;i++){
     run(s,1,x);
     const f=camera(s,320/740,last,1/120),p=project(f,f.hero,320,740);
     assert.ok(p.x>78&&p.x<241&&p.y>280&&p.y<515);
     assert.ok(dot(unit(sub(f.focus,f.eye)),unit(sub(last.focus,last.eye)))>.998);
     assert.ok(distance(last.body.origin,f.body.origin)<.017);
     near(f.roll,0);last=f
   }
   for(const wrap of [x*Math.PI/2,x*Math.PI])for(const j of [0,1,2]){
     Object.assign(s,{wrap,sight:1,aimBand:j,depression:2-j});
     for(const [w,h] of [[320,740],[390,844],[768,1024]]){
       const f=camera(s,w/h),p=project(f,limb(T.partner(t),j),w,h);
       const hero=project(f,f.hero,w,h);
       assert.ok(hero.x>.2*w&&hero.x<.8*w&&hero.y<.72*h);
       assert.ok(p.x>.2*w&&p.x<.8*w&&p.y>.18*h&&p.y<.8*h);
       for(let row=0;row<3;row++)assert.ok(Math.hypot(p.x-(w-42),p.y-T.bandRow(h,row))>52)
     }
   }
 }
});

test('A standing start gains speed gradually and covers the same run at 30, 60 and 120 Hz',()=>{
 for(const t of bridge)for(const hz of [30,60,120]){
   const s=perch(t,2,1),start=T.woodLeft(s);
   T.jumpTo(s,0,quiet);run(s,1,0,0,hz);const first=s.speed;
   run(s,Math.round(hz/3)-1,0,0,hz);
   assert.ok(first>0&&first<.22&&s.speed>3.4);
   near(T.woodLeft(s),start-3.48*(1/3-s.accelTime/2));
   run(s,Math.ceil((s.runEnd-s.elapsed)*hz)+1,0,0,hz);
   near(s.walk,start);near(s.inset,0);near(s.speed,0)
 }
});

test('The articulated coat and all four feet turn with the branch on both quality levels',()=>{
 const m=new Mesh(50000),s=perch(bridge[0],1),joints=new Float32Array(27);
 run(s,120,-1);
 for(const detail of [true,false]){
   const b=pose(s);sammy(m.clear(),s,b,detail,joints);
   assert.ok(dot(b.y,branchSection(s.tree,s.band,s.inset).up)<-.99999&&m.n<(detail?47000:24000));
   assert.ok(m.vertices().every(Number.isFinite));
   let warm=0;
   for(let i=0;i<m.n*12;i+=12)if(m.v[i+11]===MAT.hair&&m.v[i+10]===1&&m.v[i+6]>.84&&m.v[i+7]>.4)warm++;
   assert.ok(warm>160);
   for(const i of [15,18,21,24])assert.ok(distance(b.origin,joints.subarray(i,i+3))<.54)
 }
});
