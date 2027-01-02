import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import * as V from '../dist/valley.js';
import {bank,cascades} from '../dist/valley-flow.js';
import {growValley} from '../dist/valley-forest.js';
import {forest,track} from '../dist/forest.js';
import {Mesh,MAT,distance} from '../dist/mesh.js';
import {renderer} from '../dist/renderer.js';
import {levelTextures} from '../dist/light.js';
import {camera} from '../dist/follow.js';

const close=(a,b)=>assert.ok(Math.abs(a-b)<.00001,a+' ≠ '+b);
function capture(){
 const values=new Map();
 const gl=new Proxy({
   drawingBufferWidth:390,drawingBufferHeight:844,
   getUniformLocation:(_,name)=>name,
   uniform4fv:(name,data)=>values.set(name,Array.from(data))
 },{get:(o,k)=>o[k]??(()=>true)});
 const render=renderer(gl,levelTextures,[{vertices:new Uint8Array(),indices:new Uint16Array()}]);
 return {render,values}
}

test('V39 · streamed water shares its entire cross-section, bank width and wave data at every seam',()=>{
 let last,joins=0;
 const spray=new Set();
 growValley((m,a,b)=>{
   const start=[],end=[];
   let samples=0;
   for(let j=0;j<m.n*12;j+=12){
     if(m.v[j+11]!==59)continue;
     samples++;
     const v=m.v.subarray(j,j+12);
     const [x,y,depth,,,,foam,shallows,radius,u,slope]=v,z=-depth;
     assert.ok(foam>=0&&foam<=1&&shallows>=0&&shallows<=1);
     close(radius,bank(z));close(x,V.centre(z)+(u-.5)*12);
     close(slope,(V.centre(z+.1)-V.centre(z-.1))*5);
     if(u===0||u===1)close(shallows,1);
     if(z===110&&u===.5){close(shallows,0);close(foam,0)}
     if(z===100&&u===.5)close(foam,1);
     if(V.swimWater(z))close(y,V.waterLevel(z));
     if(z===a)start.push([...v]);
     if(z===b)end.push([...v]);
     if(foam>.85){
       for(const [w,side] of cascades)
         if(Math.abs(w-z)<.2&&Math.abs(x-V.centre(z)-side*(bank(w)-.47))<.2)spray.add(w)
     }
   }
   assert.equal(samples,33*33);
   assert.equal(start.length,33);assert.equal(end.length,33);
   if(last){assert.deepEqual(start,last,'seam at '+a);joins++}
   last=end
 },-10,120);
 assert.equal(joins,13);
 assert.deepEqual([...spray],cascades.map(([z])=>z))
});

test('V39 · the five specular log anchors match the centre and mean radius of the actual bark rings',()=>{
 const {values}=capture(),anchors=values.get('pondLog[0]');
 assert.equal(anchors.length,20);
 const rings=[],bank=track(T.BANK);
 forest(({m,origin})=>{
   // The dry windfall shares the walkable bark shader but lies in its
   // own section outside the pond and casts no reflection on this water.
   if(distance(origin,bank)>.001)return;
   for(let j=0;j<m.n*12;j+=12){
     if(m.v[j+11]!==MAT.pondLog)continue;
     const u=m.v[j+9];
     if(u===0)rings.push([]);
     if(u<1)rings.at(-1).push(m.v.slice(j,j+3))
   }
 });
 assert.equal(rings.length,23);
 // Averaging a full circumference cancels the three- and five-lobed
 // fluting. The duplicate vertex on the texture seam must be omitted.
 for(const [i,index] of [0,5,11,16,22].entries()){
   const ring=rings[index];
   const centre=[0,1,2].map(k=>ring.reduce((sum,p)=>sum+p[k],0)/ring.length);
   const radius=ring.reduce((sum,p)=>sum+distance(p,centre),0)/ring.length;
   close(distance(centre,anchors.slice(4*i,4*i+3)),0);
   close(radius,anchors[4*i+3])
 }
});

test('V39 · river wakes follow forward and lateral swimming, return rafting, rest, gentle mode and submersion',()=>{
 const {render,values}=capture(),m=new Mesh();
 const s=T.journey(T.create(),1);
 s.album.valley=96;s.z=110;V.enter(s);
 assert.ok(s.valley.swim);
 function motion(dx,dz,speed,{raft=false,gentle=false,dive=0}={}){
   Object.assign(s,{dx,dz,speed,gentle});
   Object.assign(s.valley,{raft,swim:!raft,dive});
   values.delete('riverMotion');
   render(camera(s,.46),m,s);
   const v=values.get('riverMotion');
   assert.ok(v?.every(Number.isFinite));
   return v
 }
 const forward=motion(0,1,1);
 close(forward[0],0);close(forward[1],-1);assert.ok(forward[2]>0&&forward[2]<1);close(forward[3],0);
 const across=motion(1,0,1);
 close(across[0],1);close(across[1],0);close(across[2],forward[2]);
 const back=motion(.7,-1,3,{raft:true});
 close(back[0],0);close(back[1],1);close(back[2],1);
 close(motion(0,0,0,{raft:true})[2],0);
 close(motion(0,0,0)[2],0);
 close(motion(0,1,1,{gentle:true})[2],0);
 for(const depth of [.35,1])close(motion(0,1,1,{dive:depth})[3],depth);
 close(motion(0,1,1)[3],0)
});
