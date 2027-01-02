import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import * as Valley from '../dist/valley.js';
import {encode,decode} from '../dist/backup.js';
import {camera,pose,project} from '../dist/follow.js';
import {forest,track,homeTrack} from '../dist/forest.js';
import {distance,MAT} from '../dist/mesh.js';

const quiet=()=>{};
const at=(z,dir,extra={})=>T.create({...T.snapshot(T.create()),z,yaw:dir<0?Math.PI:0,pathDir:dir,...extra});
const reload=s=>T.create(decode(encode(T.snapshot(s),s.album,s.hammer,false)).checkpoint);
const step=(s,x,z=0)=>T.navigate(s,1/120,{z,x},quiet);

test('V43 · right from the pond path reaches the shore all the way back to the stones',()=>{
 for(const z of [T.MERGE-.05,41.25,39.6,37.18,T.BANK+.04]){
   for(const bridge of [true,false])for(const paceId of [0,1,2])for(const stick of [false,true]){
     let s=at(z,-1,{bridge,paceId});
     assert.equal(T.choice(s),-1);
     if(!stick)T.action(s,'act',quiet);
     let switched=false,frame,deep=false;
     for(let i=0;i<2000&&s.z>T.BANK;i++){
       const p=pose(s).origin,needle=T.paperLane(s,.53);
       s=step(s,stick&&!switched?(bridge?1:-1):0,stick&&!switched?0:1);
       assert.ok(distance(p,pose(s).origin)<.077,'unbroken ground at '+s.z);
       if(s.z>T.BANK)assert.ok(Math.abs(T.paperLane(s,.53)-needle)<.087);
       if(Math.abs(s.x)>2.35&&!deep){
         const saved=reload(s);
         assert.ok(distance(pose(s).origin,pose(saved).origin)<.00001);
         deep=true
       }
       if(i%11===0){
         frame=camera(s,.46,frame,11/120);
         const q=project(frame,frame.hero,1,1);
         assert.ok(q&&q.x>.03&&q.x<.97&&q.y>.06&&q.y<.92)
       }
       if(s.bridge!==bridge)switched=true;
     }
     assert.ok(switched&&s.z<=T.BANK,JSON.stringify({z,bridge,paceId,stick,x:s.x,end:s.z}));
     assert.equal(s.bridge,!bridge);
     assert.equal(s.mode,bridge?'walk':'water')
   }
 }
});

test('V43 · a last-stride turn at the water wins over sprint momentum',()=>{
 for(const bridge of [true,false]){
   let s=at(T.BANK+.015,-1,{bridge,paceId:2});
   s.vz=-T.speeds[2];
   T.action(s,'act',quiet);
   for(let j=0;j<320&&s.z>T.BANK;j++)s=step(s,0,1);
   assert.ok(s.z<=T.BANK);assert.equal(s.bridge,!bridge)
 }
});

test('V43 · crossing the common bank works in either view without continuing down the path',()=>{
 for(const dir of [-1,1])for(const z of [36.26,38.2,41.25,43.95]){
   let s=at(z,dir,{bridge:true});
   for(const from of [true,false]){
     for(let i=0;i<600&&s.bridge===from;i++)s=step(s,dir*(from?-1:1));
     assert.equal(s.bridge,!from);assert.equal(s.z,z);
     assert.equal(T.heading(s),dir)
   }
 }
});

test('V43 · both Y junctions let Sammy walk across the shared shoulder after resuming',()=>{
 for(const z of [T.FORK+2.7,T.JOIN-4.1])for(const side of [-1,1])for(const dir of [-1,1]){
   let s=at(z,dir,{side});
   for(let i=0;i<200&&s.side===side;i++){
     const p=pose(s).origin;
     s=step(s,-side*dir);
     assert.ok(distance(pose(s).origin,p)<.04)
   }
   assert.equal(s.side,-side);assert.equal(s.z,z)
 }
});

test('V43 · the entire entrance to the enlarged oak circuit is passable both ways',()=>{
 for(const home of [true,false])for(const dir of [1,-1]){
   const range=home?[-4.44,4.44]:[-T.RETURN+.02,T.APPROACH-.02];
   for(let z=range[0];z<=range[1];z+=.23){
     let s=home?T.aroundHome(T.create()):T.create();
     Object.assign(s,{z:home?T.wrapHome(z):z<0?T.LENGTH+z:z,pathDir:dir,dz:dir,reverse:+(dir<0),yaw:dir<0?Math.PI:0,openingPose:0});
     for(let i=0;i<400&&!!s.homeRun===home;i++){
       const p=pose(s).origin;
       s=step(s,dir*(home?-1:1));
       assert.ok(distance(pose(s).origin,p)<.077,'opening at '+z)
     }
     assert.equal(!!s.homeRun,!home,'passage at '+z);
     assert.equal(T.heading(s),dir);
     assert.equal(s.mode,'walk')
   }
 }
});

test('V43 · V42 basket, workshop, porch and gates retain their places on the new circuit',()=>{
 for(const z of [T.bench.z,T.basket.z,T.HOME_GATE,...T.exits.map(e=>e.z)]){
   const oldLength=10*Math.PI;
   const oldZ=z>T.exits.at(-1).z?oldLength-(T.HOME_LENGTH-z):z*oldLength/T.HOME_LENGTH;
   const run=T.snapshot(at(67,1,{side:-1,found:[0,1],axe:true}));
   const s=T.create({...run,homeWalk:{z:oldZ,x:.2,yaw:Math.PI,distance:11}});
   assert.ok(s.homeRun&&Math.abs(z-s.z)<1e-6);
   const restored=reload(s);
   assert.equal(restored.z,s.z);assert.equal(restored.homeRun.z,67);
   assert.equal(restored.axe,true);assert.deepEqual(restored.found,[0,1]);
   assert.equal(T.heading(restored),-1)
 }
});

test('V43 · wider valley approaches still meet fixed supports at their original widths',()=>{
 for(const z of [0,6,82,91,157])assert.ok(Valley.width(z)>2);
 for(const [a,b,w] of [[38,52,1.08],[54,63,.58],[67,75,.78],[14,34,2.45],[107,120,2.45]]){
   for(let z=a;z<=b;z+=.25)assert.ok(Math.abs(Valley.width(z)-w)<.001)
 }
 assert.deepEqual(T.regions.filter(r=>r.open).map(r=>r.id),[1])
});

// Probe the actual static mesh rather than just the analytic height curve.
// Only retain floor triangles that can cover a sample point.
test('V43 · no raised moss seam, boulder or hole through either photographed junction',()=>{
 const samples=[];
 function add(p){samples.push({p,road:-Infinity,verge:-Infinity})}
 for(let z=T.BANK+.075;z<T.MERGE;z+=.27)
   for(let x=-.23;x<T.spanX(z)+2.32;x+=.29)add(track(z,x));
 for(let z=-4.41;z<4.46;z+=.21)
   for(let x=-T.HOME_LIMIT;x<1;x+=.26)add(homeTrack(z,x,.021));
 for(let z=-5.04;z<T.APPROACH;z+=.21)
   for(let x=.35;x<2.34;x+=.26)add(track(z,x));
 const cells=new Map(),key=(x,z)=>Math.floor(x)*200+Math.floor(z);
 for(const sample of samples){
   const [x,,z]=sample.p,id=key(x,z);
   if(!cells.has(id))cells.set(id,[]);
   cells.get(id).push(sample)
 }
 forest(({m})=>{
   const f=m.triangles(),v=m.v;
   for(let i=0;i<f.length;i+=3){
     const a=f[i]*12,b=f[i+1]*12,c=f[i+2]*12,k=v[a+11];
     if((k!==MAT.trail&&k!==MAT.moss&&k!==MAT.stone)||v[a+1]>1.2)continue;
     const minX=Math.floor(Math.min(v[a],v[b],v[c])),maxX=Math.max(v[a],v[b],v[c]);
     const minZ=Math.floor(Math.min(v[a+2],v[b+2],v[c+2])),maxZ=Math.max(v[a+2],v[b+2],v[c+2]);
     const u=v[b]-v[a],w=v[c]-v[a],r=v[b+2]-v[a+2],t=v[c+2]-v[a+2],det=u*t-r*w;
     if(Math.abs(det)<1e-9)continue;
     for(let x=minX;x<=maxX;x++)for(let z=minZ;z<=maxZ;z++){
       const cell=cells.get(key(x,z));
       if(!cell)continue;
       for(const sample of cell){
         const dx=sample.p[0]-v[a],dz=sample.p[2]-v[a+2];
         const s=(dx*t-dz*w)/det,q=(dz*u-dx*r)/det;
         if(s<0||q<0||s+q>1)continue;
         const h=v[a+1]+s*(v[b+1]-v[a+1])+q*(v[c+1]-v[a+1])-sample.p[1];
         const type=k===MAT.trail?'road':'verge';
         sample[type]=Math.max(sample[type],h)
       }
     }
   }
 });
 for(const sample of samples){
   assert.ok(Math.abs(sample.road)<.057,'foot support at '+sample.p);
   assert.ok(sample.verge<.15,'intruding verge at '+sample.p)
 }
});
