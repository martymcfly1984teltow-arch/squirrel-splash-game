import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {gripCycle,flightCycle} from '../dist/animal.js';
import {expression} from '../dist/reactions.js';
import {camera,project} from '../dist/follow.js';
import {dot,sub,unit,distance,MAT} from '../dist/mesh.js';
import {branchGrowth,limb,base,trunkAt,forest} from '../dist/forest.js';
import {clip,frames} from '../dist/atlas.js';

const sample=(id,t,side=1,gentle=false)=>expression({groom:T.GROOM-t,gesture:{id,side},gentle});
const approx=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' != '+b);

test('A wink closes one lid. Yawning and sneezing use different jaw and ear movements',()=>{
 for(const j of [-1,1]){
   const wink=sample('wink',.81,j);
   assert.equal(wink.wink,j);
   assert.equal(wink.lids,0);
   assert.ok(wink.roll*j>0&&wink.tilt*j<0);
   const wide=sample('yawn',1,j),out=sample('yawn',1.64,j);
   assert.ok(wide.lids>.95&&wide.jaw>.05&&wide.up>.05&&wide.ears<0);
   assert.ok(out.jaw===0&&out.pitch<0&&out.up<wide.up);
   const twitch=sample('sneeze',.34,j),snap=sample('sneeze',.972,j);
   assert.ok(twitch.nose>.009&&snap.lids>.95&&snap.pitch<-.42);
   assert.ok(sample('sneeze',.972,j,true).pitch>snap.pitch);
   const rub=sample('sneeze',1.44,j);
   assert.equal(j===1?rub.right:rub.left,1);
   assert.equal(j===1?rub.left:rub.right,0)
 }
});

test('Peekaboo uncovers one eye first, rubbing alternates both wrists and Canvas covers every clip',()=>{
 for(const j of [-1,1]){
   const hide=sample('peek',.77,j),look=sample('peek',1.25,j);
   assert.ok(hide.left&&hide.right&&hide.lids>.9&&hide.ly>0&&hide.ry>0);
   assert.ok(look.lids<.01&&j*(look.ly-look.ry)>.13);
   const diff=t=>sample('warm',t,j).ly-sample('warm',t,j).ry;
   const a=Array.from({length:24},(_,i)=>diff(.72+i/40));
   assert.ok(Math.max(...a)>.09&&Math.min(...a)<-.09)
 }
 assert.equal(clip.start+Object.keys(T.reactions).length*clip.steps,frames.length);
 assert.equal(clip.steps,32);
 assert.equal(new Set(frames.slice(clip.start).map(r=>r[0])).size,Math.ceil(Object.keys(T.reactions).length*clip.steps/(clip.cols*clip.rows)))
});

test('The paw stays fixed against the bark while pulling, then opens before gripping again',()=>{
 for(const scale of [1,1.08,1.22])for(const side of [-1,1])for(const front of [true,false]){
   let hold,plants=0,spread=0;
   for(let i=0;i<500;i++){
     const g=i/500,p=gripCycle(g,side,front,scale);
     if(p.plant){
       const world=g*.76+p.travel*scale;
       if(hold!=null)approx(world,hold);
       hold=world;plants++;
       approx(p.lift,0);approx(p.open,0)
     }else{
       hold=null;approx(p.draw,0);
       spread=Math.max(spread,p.open)
     }
   }
   assert.ok(plants>250&&spread>.99)
 }
});

test('A leap goes from hind kick to folded wrists, then gathers the legs before extending the fingers',()=>{
 for(const side of [-1,1]){
   const p=t=>flightCycle(t,side,1);
   assert.ok(p(.262).kick>.98&&p(.262).tuck===0);
   assert.ok(p(.46).fold>.96&&p(.46).reach===0);
   assert.ok(p(.67).tuck>.98&&p(.67).kick<.12);
   assert.ok(p(.816).fingers>.98&&p(.816).reach>.99);
   for(const t of [0,1])assert.ok(Object.values(flightCycle(t,side,0)).every(a=>a===0))
 }
 assert.ok(flightCycle(.626,1,1).reach>flightCycle(.626,-1,1).reach+.23)
});

test('Outer branches vary independently without changing any of the 48 landing saddles',()=>{
 const lengths=[],dips=[],landings=[];
 for(const t of T.trees)for(let k=0;k<3;k++){
   const h=T.branchHeight(t,k),before=limb(t,k);
   const shape=branchGrowth(t,k);
   assert.deepEqual(shape,branchGrowth(t,k));
   lengths.push(shape.length);dips.push(shape.dip);
   assert.deepEqual(before,limb(t,k));
   const stem=trunkAt(t,h);
   approx(stem[0],base(t)[0]);approx(stem[2],base(t)[2]);
   approx(before[1],stem[1]+(base(T.partner(t))[1]-base(t)[1])*T.reachFor(t,k)/t.span);
   // The same trail-space span subtends different chords on bends.
   const chord=distance(base(t),base(T.partner(t)));
   approx(distance(stem,before),chord*T.reachFor(t,k)/t.span);
   landings.push({p:before,closest:Infinity})
 }
 // Independently sample the actual branch mesh at each pad position.
 forest(({m})=>{
   for(let j=0;j<m.n*12;j+=12){
     if(m.v[j+11]!==MAT.bough)continue;
     const vertex=m.v.subarray(j,j+3);
     for(const o of landings)if(Math.abs(vertex[1]-o.p[1])<.05)
       o.closest=Math.min(o.closest,distance(o.p,vertex))
   }
 });
 assert.ok(landings.every(o=>o.closest<.04));
 assert.equal(new Set(lengths).size,48);
 assert.ok(Math.min(...lengths)>=.19&&Math.max(...lengths)<=.25);
 assert.ok(Math.min(...dips)<-.20&&Math.max(...dips)>.025)
});

test('Ascending and descending show the near paws in three-quarter view on every oak',()=>{
 for(const tree of T.trees)for(const z of [-1,1]){
   // Measure a full second of uninterrupted climbing on the clear side.
   const azimuth=Math.sign(tree.x)*.65;
   const s=T.create({v:1,realm:'wild',mode:'climb',tree:tree.id,x:tree.x,z:tree.z,side:tree.side,azimuth,alt:z>0?1:10,found:[]});
   for(let i=0;i<120;i++)T.step(s,1/120,{x:0,z},()=>{});
   assert.ok(!s.hook&&s.mode==='climb');
   const f=camera(s,320/740),q=project(f,f.hero,320,740);
   const angle=dot(unit(sub(f.eye,f.hero)),f.body.y);
   assert.ok(angle>.46&&angle<.83);
   assert.ok(q.x>92&&q.x<228&&q.y>300&&q.y<517)
 }
});
