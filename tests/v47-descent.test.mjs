import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {ActorMesh,add,dot,distance,sub,cross,U} from '../dist/mesh.js';
import {along,branchSection} from '../dist/forest.js';
import {pose} from '../dist/follow.js';
import {sammy} from '../dist/animal.js';

const mesh=new ActorMesh(),idle={x:0,z:0},quiet=()=>{};
function start(tree,k,f,direction=1,gentle=false){
 const s=T.create({v:1,length:T.LENGTH,realm:'wild',mode:'top',tree:tree.id,link:tree.link!=null,
   band:k,alt:T.branchHeight(tree,k),inset:f*T.limbLength(tree,k),x:tree.x,z:tree.z,side:tree.side,found:[]});
 Object.assign(s,{pathDir:direction,gentle});
 T.action(s,'drop',quiet);
 assert.equal(s.transit?.kind,'bough');
 return s
}
function joints(s,detail=false){
 const j=new Float32Array(27);
 sammy(mesh.clear(),s,pose(s),detail,j);
 assert.ok(j.every(Number.isFinite));
 return Array.from({length:9},(_,i)=>j.slice(3*i,3*i+3))
}
function height(s,p){
 const b=pose(s),d=sub(p,b.origin),f=along(s.z);
 const z=s.z+dot(d,f),x=s.x+dot(d,cross(f,U));
 const root=T.lowRoots.find(r=>r.side===s.side&&Math.abs(r.z-s.z)<1.22);
 return p[1]-T.elevation(z)-(root?T.padClearance(root,x,z,0):0)
}

test('V47 · descents release the front paws before the rear toes, including away from the tip',()=>{
 for(const t of [T.trees[5],T.trees[12],T.oppositeLimb(T.trees[3])])for(const f of [0,.62,1]){
   const s=start(t,2,f),tr=s.transit;
   const left=T.woodLeft(s);
   const rings=Array.from({length:135},(_,i)=>branchSection(t,2,(Math.max(0,left-.33)+i*.005)*t.span/t.chord));
   const pads=sec=>{
     tr.elapsed=tr.prep+sec;
     const bend=pose(s).twig[3];
     return joints(s).slice(5).map(p=>{
       p[1]-=bend;
       return Math.min(...rings.map(r=>distance(p,r.center)-r.radius))
     })
   };
   const loaded=pads(-.155),raised=pads(-.087),release=pads(0);
   for(const pad of loaded)assert.ok(pad>.032&&pad<.046);
   for(const i of [0,2]){
     assert.ok(raised[i]<.049&&raised[i+1]>raised[i]);
     assert.ok(release[i]>.077&&release[i+1]>release[i]+.031)
   }
 }
});

test('V47 · a 4, 8 or 12 m drop keeps its apex and eases onto the path without a final speed surge',()=>{
 for(const k of [0,1,2])for(const hz of [30,60,120]){
   const s=start(T.trees[0],k,0),tr=s.transit;
   const gravity=12.6,apex=Math.sqrt(2*tr.lift/gravity)/tr.duration;
   assert.ok(Math.abs(T.boughHeight(tr,apex)-tr.height-tr.lift)<1e-6);
   let last=s.h;
   while(tr.t<1){
     T.step(s,1/hz,idle,quiet);
     assert.ok(Math.abs(T.boughHeight(tr,tr.t)-s.h)<1e-6);
     assert.ok(-s.vy<Math.sqrt(2*gravity*(tr.height+tr.lift)));
     if(tr.t>apex+.05)assert.ok(s.h<=last);
     last=s.h
   }
   assert.equal(s.h,0);assert.equal(s.vy,0)
 }
});

test('V47 · the descent clears the lower boughs of every oak in both directions around the circuit',()=>{
 for(const tree of T.boughs){
   const wood=[0,1].map(k=>Array.from({length:61},(_,i)=>branchSection(tree,k,T.limbLength(tree,k)*i/60)));
   for(const k of [1,2])for(const fraction of [0,.5,.95]){
     const s=start(tree,k,fraction),tr=s.transit;
     assert.equal(s.tree,tree);
     for(let i=40;i<=96;i+=2){
       tr.t=i/100;tr.elapsed=tr.prep+tr.duration*tr.t;
       s.h=T.boughHeight(tr,tr.t);
       const core=add(pose(s).origin,U,.3);
       for(let n=0;n<k;n++)for(const ring of wood[n]){
         if(Math.abs(core[1]-ring.center[1])<.6)
           assert.ok(distance(core,ring.center)>ring.radius+.21)
       }
     }
   }
 }
});

test('V47 · paws land in sequence and hold the grade through the handover in either direction',()=>{
 for(const [id,k,f] of [[0,0,0],[7,1,.6],[5,2,.48],[13,2,0]])for(const direction of [1,-1]){
   const s=start(T.trees[id],k,f,direction,id===7),tr=s.transit;
   const advance=()=>T.step(s,1/120,idle,quiet);
   const sample=age=>{
     while(tr.elapsed<tr.prep+tr.duration+age&&s.transit)advance();
     return joints(s,id===13)
   };
   const first=sample(0),palms=sample(.067),hind=sample(.114),all=sample(.17);
   const rests=p=>Math.abs(height(s,p)-.035)<.00004;
   assert.ok(rests(first[8])&&!rests(first[6])&&!rests(first[5])&&!rests(first[7]));
   assert.ok(rests(palms[6])&&!rests(palms[5])&&!rests(palms[7]));
   assert.ok(rests(hind[5])&&!rests(hind[7]));
   assert.ok(all.slice(5).every(rests));
   // Reduced motion keeps the load transfer but omits spring recoil.
   assert.ok(first[1][1]>hind[1][1]+.065&&palms[0][1]>all[0][1]+(s.gentle?.045:.068));
   assert.ok(distance(first[8],all[8])<.00002);
   const recovery=sample(.38);
   assert.ok(dot(pose(s).z,along(s.z))*direction>.99999);
   for(let j=5;j<9;j++)assert.ok(distance(all[j],recovery[j])<.00002);
   while(s.transit)advance();
   const walk=joints(s,id===13);
   assert.equal(s.mode,'walk');
   assert.ok(dot(pose(s).z,along(s.z))*direction>.99999);
   for(let j=0;j<9;j++)assert.ok(distance(recovery[j],walk[j])<.08)
 }
});
