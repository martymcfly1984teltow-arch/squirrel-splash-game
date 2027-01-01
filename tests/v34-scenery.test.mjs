import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import * as V from '../dist/valley.js';
import {project,camera} from '../dist/follow.js';
import {ActorMesh,Mesh,add,distance} from '../dist/mesh.js';
import {renderer} from '../dist/renderer.js';
import {moving} from '../dist/moving.js';
import {levelTextures} from '../dist/light.js';
import {growValley} from '../dist/valley-forest.js';

function station(z,secret=false,x=0){
 const s=T.journey(T.create(),1);
 s.album.valley=96;s.z=z;s.x=x;V.enter(s,{secret});
 return s
}
test('Valley camera follows the actual supports, including dives and both exits',()=>{
 for(const secret of [true,false]){
   for(let z=0;z<=168;z+=.5){
     if(z>67&&z<75)continue;
     const s=station(z,secret);
     for(const reverse of [0,1])for(const aspect of [.39,.48,.6]){
       s.yaw=reverse*Math.PI;s.reverse=reverse;
       if(s.valley.swim&&reverse)s.valley.dive=1;
       const f=camera(s,aspect),q=project(f,f.hero,aspect*800,800);
       assert.ok(f.vp.every(Number.isFinite));
       assert.ok(q&&q.y>800*.27&&q.y<800*.76,'Portrait contact at '+z);
       const ground=T.groundAt(s.region,z,s.x,s.secret,V.bodyOffset(s));
       assert.ok(distance(f.body.origin,ground)<.034);
       assert.equal(f.body.tree,+s.valley.climbing);
       assert.equal(f.valley[0],1)
     }
   }
 }
});

test('Vine contact stays within both front paws on the return trip too',()=>{
 for(const start of [67,75]){
   const s=station(start),quiet=()=>{};
   V.act(s,quiet);
   for(let i=0;i<180;i++){
     if(s.valley.swing!=null){
       const f=camera(s,.46);
       const joint=add(add(f.body.origin,f.body.y,1.075),f.body.z,.174);
       assert.ok(distance(joint,V.vine(s).end)<.0025);
       assert.ok(f.shadow.every(Number.isFinite));
       assert.equal(f.shadow[3],0)
     }
     T.step(s,1/60,{x:0,z:0},quiet)
   }
   assert.equal(s.z,start===67?75:67)
 }
});

test('Waterfall, pool, mural and crystal surfaces are present even in isolated resumed sections',()=>{
 const full=new Map();
 growValley((m,a)=>{
   assert.ok(m.n<65536);
   const tags=new Set();
   for(let j=0;j<m.n;j++)tags.add(m.v[j*12+11]);
   full.set(a,[m.n,m.count,tags])
 });
 assert.ok(full.get(40)[2].has(63),'hinged deck');
 for(const [a,tag] of [[90,41],[100,61],[110,59],[120,61],[100,62]]){
   const isolated=new Mesh(640);
   growValley((m,k)=>{
     assert.equal(k,a);
     assert.deepEqual([m.n,m.count],full.get(a).slice(0,2));
     assert.ok(full.get(a)[2].has(tag));
     assert.ok(m.triangles().every(i=>i<m.n))
   },a,a,isolated)
 }
});

test('Resume in the cave streams nearby valley mesh sections once and restores blending after a swim',()=>{
 const s=station(110),f=camera(s,.45),m=new ActorMesh(8000);
 const sizes=[],states=[];
 const gl=new Proxy({
   BLEND:3042,STATIC_DRAW:35044,
   bufferData:(t,bytes,kind)=>{if(kind===35044)sizes.push(bytes.byteLength)},
   enable:k=>{if(k===3042)states.push(1)},disable:k=>{if(k===3042)states.push(0)}
 },{get:(o,k)=>o[k]??(()=>true)});
 const render=renderer(gl,levelTextures,[{vertices:new Uint8Array(),indices:new Uint16Array()}]);
 moving(m,s,f,false);sizes.length=0;
 render(f,m,s);const initial=sizes.length;
 assert.ok(initial>=10&&initial<=18,'only six nearby slices plus sky and coat');
 render(f,m,s);
 assert.equal(sizes.length,initial);
 assert.deepEqual(states,[1,0,1,0])
});
