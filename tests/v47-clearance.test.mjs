import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {ActorMesh,add,distance,MAT,mix,sub,U} from '../dist/mesh.js';
import {airPoint,base,branchSection,forest,limb} from '../dist/forest.js';
import {pose} from '../dist/follow.js';
import {sammy} from '../dist/animal.js';

test('V47 · decorative trunks and their side shoots leave the whole aerial circuit clear',()=>{
 const lanes=T.boughs.filter(t=>t.id<T.partner(t).id).map(t=>{
   const a=base(t),[dx,dy,dz]=sub(base(T.partner(t)),a);
   return {a,dx,dy,dz}
 });
 assert.equal(lanes.length,T.trees.length);
 let checked=0;
 forest(({m,crown})=>{
   if(crown)return;
   for(const {first,end} of m.crowns||[])for(let i=first*12;i<end*12;i+=12){
     if(m.v[i+11]!==MAT.birch&&m.v[i+11]!==MAT.bark)continue;
     checked++;
     for(const {a,dx,dy,dz} of lanes){
       const x=m.v[i]-a[0],z=m.v[i+2]-a[2];
       const f=T.clamp((x*dx+z*dz)/(dx*dx+dz*dz),0,1);
       if(m.v[i+1]-a[1]-f*dy<2.3)continue;
       assert.ok((x-dx*f)**2+(z-dz*f)**2>.86**2)
     }
   }
 });
 assert.ok(checked>10000)
});

test('V47 · level arcs stay straight and drops clear the upper landing tiers with the head and shoulders',()=>{
 const mesh=new ActorMesh(),joints=new Float32Array(27);
 for(const t of T.boughs)for(const k of [0,1,2]){
   const to=T.partner(t),a=limb(t,k),b=limb(to,k),{arc}=T.flightPlan(t,k,k);
   for(const f of [.15,.46,.77])
     assert.deepEqual(airPoint(a,b,arc,f),add(mix(a,b,f),U,4*arc*f*(1-f)));
   for(let j=0;j<k;j++){
     const s=T.create({v:1,length:T.LENGTH,realm:'wild',mode:'top',tree:t.id,link:t.link!=null,
       x:t.x,z:t.z,side:t.side,band:k,alt:T.branchHeight(t,k),inset:0,found:[]});
     assert.ok(T.jumpTo(s,j,()=>{}));
     assert.ok(distance(airPoint(a,limb(to,j),s.arc,1),limb(to,j))<1e-6);
     for(const f of [.46,.52,.58,.67,.75,.78,.81,.84]){
       s.elapsed=s.launch+f*s.duration;
       sammy(mesh.clear(),s,pose(s),false,joints);
       for(let band=j+1;band<=k;band++)for(const u of [0,.12,.25,.4]){
         const {center,radius}=branchSection(to,band,u);
         for(const i of [3,6])assert.ok(distance(center,joints.subarray(i,i+3))>radius+.22)
       }
     }
   }
 }
});
