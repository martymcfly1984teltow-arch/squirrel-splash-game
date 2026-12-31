import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {slideAim,thumb} from '../dist/controls.js';
import {camera,project} from '../dist/follow.js';
import {limb} from '../dist/forest.js';
import {listenTo} from '../dist/animal.js';
import {moving} from '../dist/moving.js';
import {kingfisherFlight,kingfisher,fisher} from '../dist/kingfisher.js';
import {mapView} from '../dist/map.js';
import {Mesh,distance,dot} from '../dist/mesh.js';
import {targets,hit,marks} from '../dist/targets.js';

const noop=()=>{};
const walk=z=>T.create({v:1,realm:'wild',mode:'walk',x:0,z,found:[]});
const perch=(t,k)=>T.create({v:1,realm:'wild',mode:'top',tree:t.id,x:t.x,z:t.z,side:t.side,band:k,alt:4*(k+1),found:[]});
function tick(s,n){for(let i=0;i<n;i++)T.step(s,1/120,{x:0,z:0},noop)}
const sizes=[[320,568],[320,740],[390,844],[430,932],[768,1024]];
test('Moving a thumb across the row midpoint or cancel edge cannot toggle a height back and forth',()=>{
 for(const [w,h] of sizes){
   const a={x:w-42,y:T.bandRow(h,2),width:w,level:2,first:2,band:2,cancel:false};
   const row=T.bandSpacing(h);
   const shift=(dy,dx=0)=>slideAim(a,a.x+dx*w,a.y+row*dy,row);
   for(const f of [.48,.52,.49,.53])shift(f);
   assert.equal(a.band,2);
   shift(.72);shift(.47);assert.equal(a.band,1);
   shift(2);assert.equal(a.band,0);
   shift(0,-.27);assert.equal(a.cancel,true);assert.equal(a.band,0);
   shift(0,-.23);assert.equal(a.cancel,true);
   shift(0,-.15);assert.equal(a.cancel,false);assert.equal(a.band,2);
   const s=perch(T.trees[0],2),f=camera(s,w/h),list=targets(s,f,w,h,[]);
   for(let j=0;j<3;j++){
     const hitSpot=hit(list,w-12,T.bandRow(h,j)+20);
     assert.equal(hitSpot.item.band,j);assert.equal(hitSpot.item.rail,true)
   }
 }
});
test('Climbing assistance separates an orbit from an ascent without changing analog speed or ground control',()=>{
 for(const k of [-1,1]){
   const sidestep=thumb(35,k*8,42,true,false,true);
   assert.equal(Math.abs(sidestep.z),0);
   const up=thumb(7,33*k,42,false,false,true);
   assert.equal(up.x,0);assert.equal(Math.sign(up.z),-k);
   const free=thumb(7,33*k,42,false,false);
   assert.ok(free.x>0&&Math.abs(Math.hypot(free.x,free.z)-Math.abs(up.z))<1e-8);
   const diagonal=thumb(27,27*k,42,true,false,true);
   assert.ok(Math.abs(diagonal.x+k*diagonal.z)<1e-8&&diagonal.x>.5)
 }
});
test('All 96 jump distances match actual wood. The ring follows the destination during flight then clears the paws',()=>{
 const rings=[],ctx=new Proxy({
   createRadialGradient:()=>({addColorStop:noop}),
   ellipse:(x,y,r)=>rings.push([x,y,r])
 },{get:(o,k)=>o[k]??noop});
 let flights=0;
 for(const t of T.trees)for(let k=0;k<3;k++)for(let j=0;j<=k;j++){
   const s=perch(t,k),a=limb(t,k),b=limb(T.partner(t),j);
   assert.ok(Math.abs(T.landingDistance(t,k,j)-Math.hypot(a[0]-b[0],a[2]-b[2]))<1e-8);
   assert.ok(T.aimAt(s,j));tick(s,93);
   assert.ok(T.jumpTo(s,j,noop));
   const [w,h]=sizes[flights++%sizes.length];
   for(const pct of [.23,.52,.95]){
     s.elapsed=s.launch+pct*s.duration;
     const f=camera(s,w/h),q=project(f,b,w,h);
     rings.length=0;marks(ctx,f,w,h,[],s);
     if(pct>.9){assert.equal(rings.length,0);continue}
     assert.ok(q&&q.x>0&&q.x<w&&q.y>0&&q.y<h);
     assert.ok(rings.some(([x,y,r])=>Math.abs(x-q.x)<.001&&Math.abs(y-q.y)<.001&&r>12))
   }
 }
 assert.equal(flights,96)
});
test('A tap turns eyes, ear and then head, yields to movement, and leaves no pose in the save',()=>{
 const s=walk(T.WATER-2);s.openingPose=0;
 const before=T.snapshot(s);
 s.startled={id:fisher.id,at:0,bearing:-.84};s.diveAt=0;
 s.time=.048;
 const a=listenTo(s);assert.ok(a.eye<0);assert.equal(Math.abs(a.ear)+Math.abs(a.head),0);
 s.time=.18;const b=listenTo(s);assert.ok(b.ear<b.head&&b.head<0);
 s.time=.44;assert.equal(listenTo(s).head,-.84);
 s.drive=1;assert.equal(Math.abs(listenTo(s).head),0);
 s.drive=0;s.gentle=true;assert.equal(listenTo(s).head,0);
 s.gentle=false;s.time=1.6;assert.equal(Math.abs(listenTo(s).head),0);
 assert.deepEqual(T.snapshot(s),before)
});
test('Kingfisher dives once, skims the pond, returns to its twig and is tappable from the trail',()=>{
 const s=walk(T.WATER-2),m=new Mesh(34000),before=T.snapshot(s);
 for(const [w,h] of sizes){
   const f=camera(s,w/h),items=targets(s,f,w,h,moving(m.clear(),s,f,false));
   const bird=items.find(a=>a.item===fisher);
   assert.ok(bird&&bird.x>0&&bird.x<w&&bird.y>0&&bird.y<h);
   assert.equal(hit(items,bird.x,bird.y).item,fisher)
 }
 let prev,deep=false,dives=0;
 const start=kingfisherFlight(0);
 s.diveAt=0;
 for(let i=0;i<=300;i++){
   s.time=T.DIVE_LENGTH*i/300;
   const q=kingfisherFlight(s.time);
   if(prev)assert.ok(distance(q.pos,prev.pos)<.089);
   assert.ok(Math.abs(dot(q.nose,q.nose)-1)<1e-6);
   if(!deep&&q.pos[1]<0)dives++;
   deep=q.pos[1]<0;prev=q;
   if(i%3===0){
     const picks=[],rings=[];
     kingfisher(m.clear(),s,camera(s,.46),i%2===0,picks,(_,p,t)=>rings.push([p,t]));
     assert.ok(m.n>0&&m.vertices().every(Number.isFinite));
     assert.ok(m.triangles().every(j=>j<m.n));
     if(q.air>.1)assert.equal(picks.length,0);
     if(q.splash>.27&&q.splash<.71){
       assert.equal(rings.length,2);
       for(const [p,t] of rings)assert.ok(Math.abs(p[1]+.153)<1e-6&&t>0&&t<1)
     }
   }
 }
 assert.equal(dives,1);assert.ok(distance(start.pos,prev.pos)<1e-7);
 assert.deepEqual(T.snapshot(s),before)
});
test('The mini-map redraws only the pointer between nearby positions and updates after a find, tracking change or reset',()=>{
 const draw=[0,0],surface=i=>new Proxy({clearRect:()=>draw[i]++},{get:(o,k)=>o[k]??noop});
 const terrain=surface(0),arrow=surface(1);
 const map=mapView({getContext:()=>terrain,ownerDocument:{getElementById:()=>({getContext:()=>arrow})}});
 const s=walk(T.WATER-2);
 for(let i=0;i<4;i++){s.z=14+i/4;map.radar(s)}
 assert.deepEqual(draw,[1,4]);
 map.radar(s);assert.deepEqual(draw,[1,4]);
 s.reverse=1;map.radar(s);assert.deepEqual(draw,[1,5]);
 T.traceItem(s,0);map.radar(s);assert.deepEqual(draw,[2,6]);
 s.found.push(0);map.radar(s);assert.deepEqual(draw,[3,7]);
 map.clear();map.radar(s);assert.deepEqual(draw,[4,8])
});
