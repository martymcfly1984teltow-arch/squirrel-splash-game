import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {ActorMesh,RenderMesh,Mesh,lockTemplate,INSTANCE_FLOATS,MAT,unit,cross,axes,add} from '../dist/mesh.js';
import {camera} from '../dist/follow.js';
import {sammy} from '../dist/animal.js';
import {moving} from '../dist/moving.js';
import {renderer} from '../dist/renderer.js';
import {levelTextures} from '../dist/light.js';

// Read the attributes as sent to the shader, independent of the baker's
// original double-precision coat guides. Compare every edge, including the
// middle of curved locks and the full-width tuft on compact models.
function readLock(b,instance,shape){
 const [j,v,c,h,length,comb,rise,bend,half,tuft]=instance;
 const frame=(x,y,z)=>axes(b.subarray(4),b.subarray(8),b.subarray(12),x,y,z);
 const offset=16+4*j;
 const [q,w,d]=Array.from({length:3},(_,k)=>
   (1-v)*b[offset+k]+v*b[offset+k+4]);
 const delta=k=>b[offset+k]-b[offset+k+4];
 const dw=c*delta(1),dh=h*delta(2);
 const n=unit(frame(c,h,-(dw*c+dh*h)/delta(0)));
 const dir=unit(frame(dw,dh-.016,delta(0))),across=unit(cross(dir,n));
 const [scale,arch,flow,wet]=[b[3],b[7],b[11],b[15]];
 const fan=flow*(.76+.24*h),len=length*scale*(1+.18*fan-.19*wet);
 const lift=(rise+.07)*(1-.65*fan-.26*wet)*len+(tuft?.0018*(1-wet)*(1-fan)*scale:0);
 const start=add(b,frame(w*c,h*d+arch*bend,q),scale);
 const tip=add(add(dir,n,lift/len),across,comb);
 const result=[];
 for(let k=0;k<shape.n*12;k+=12){
   const side=shape.v[k],f=shape.v[k+10],mid=f>0&&f<1,tint=shape.v[k+6];
   let p=add(start,tip,(mid?.45:f)*len);
   if(mid)p=add(p,n,(.149-.064*fan-.071*wet)*len);
   p=add(p,across,side*scale*half*(mid?(tuft?.714:.433):1));
   result.push(...p,...n,...instance.slice(16).map(c=>c*tint),
     tuft+.5+side*(mid&&tuft?.357:.5),f,MAT.hair)
 }
 return result
}

const mount=()=>{
 const t=T.trees[0];
 return T.create({v:1,realm:'wild',z:t.z,x:t.x,side:t.side,mode:'top',tree:t.id,band:2,alt:12,found:[]})
};
test('V38 · live coat templates follow the baked roots, bends, tips, normals and UVs during a leap',()=>{
 const s=mount(),cpu=new ActorMesh(40000),live=new RenderMesh(12000);
 assert.ok(T.jumpTo(s,1,()=>{}));
 const shapes=[lockTemplate(false),lockTemplate(true)];
 assert.deepEqual([...shapes[0].triangles()],[0,1,2]);
 assert.deepEqual([...shapes[1].triangles()],[0,1,3,1,2,3,2,3,4]);
 for(const phase of [-.08,.46,.98]){
   s.elapsed=s.launch+phase*s.duration;
   const body=camera(s,390/844).body;
   for(const detail of [true,false]){
     sammy(cpu.clear(),s,body,detail);sammy(live.clear(),s,body,detail);
     const counters=[0,0],n=detail?1260:539;
     let cursor=0,worst=0;
     for(let i=0;i<n;i++){
       const type=detail&&i%6===0?1:0;
       const start=INSTANCE_FLOATS*counters[type]++;
       const row=live.locks[type].data.subarray(start,start+INSTANCE_FLOATS);
       const lock=readLock(live.skin,row,shapes[type]);
       while(cursor<cpu.n*12&&cpu.v[cursor+11]!==MAT.hair)cursor+=12;
       for(const value of lock)worst=Math.max(worst,Math.abs(value-cpu.v[cursor++]))
     }
     assert.deepEqual(counters,live.locks.map(b=>b.count));
     assert.ok(worst<.00003,'maximum absolute error '+worst)
   }
 }
});

test('V38 · only skin sections change on a stride, landing or return to an earlier detail setting',()=>{
 const sent=new Set(),poses=[];
 let bytes=0;
 const gl=new Proxy({
   drawingBufferWidth:390,drawingBufferHeight:844,STATIC_DRAW:35044,STREAM_DRAW:35040,
   getUniformLocation:(p,n)=>n,
   bufferData:(target,data,hint)=>{
     if(hint===35044)sent.add(data);
     else bytes+=data.byteLength
   },
   uniform4fv:(n,data)=>{
     if(n==='skin[0]'){poses.push(data.slice());bytes+=data.byteLength}
     if(n==='bones[0]')bytes+=data.byteLength
   }
 },{get:(o,k)=>o[k]??(()=>true)});
 const render=renderer(gl,levelTextures,[{vertices:new Uint8Array(),indices:new Uint16Array()}]);
 const s=mount(),live=new RenderMesh(16384);
 assert.ok(T.jumpTo(s,1,()=>{}));
 const previous=new Map();
 for(const [phase,fine] of [[-.04,true],[.35,false],[.52,true],[.76,false],[.99,true]]){
   s.elapsed=s.launch+phase*s.duration;
   const f=camera(s,390/844);
   bytes=0;sent.clear();
   moving(live.clear(),s,f,fine);render(f,live,s);
   const first=!previous.has(fine);
   if(!first)assert.equal(live.locks,previous.get(fine));
   for(const batch of live.locks)if(batch.count)assert.equal(sent.has(batch.data),first);
   assert.ok(bytes<(fine?390000:276000),'streamed bytes '+bytes);
   previous.set(fine,live.locks)
 }
 assert.equal(poses.length,5);
 assert.equal(poses[0].byteLength,288);
 for(let i=1;i<poses.length;i++)assert.notDeepEqual(poses[i-1],poses[i]);
 assert.equal(live.clear().locks,null)
});

test('V38 · tube growth preserves the earlier mesh, ring seams and tapered normals',()=>{
 const m=new Mesh(1),path=[[1,0,0],[1,1,0],[1,1,0],[1,2,0],[2,2,0]];
 m.vertex([7,3,2],[0,1,0],0xffffff);
 const first=m.vertices().slice();
 for(const [kind,sides] of [[MAT.fur,6],[MAT.bough,16],[MAT.fur,5]]){
   const offset=m.n,base=m.count;
   m.tube(path,[.31,.27,.25,.19,.15],(j,u)=>[.31,u,j],kind,sides);
   assert.deepEqual(m.v.subarray(0,12),first);
   assert.equal(m.n-offset,path.length*(sides+1));
   assert.equal(m.count-base,6*sides*(path.length-1));
   assert.ok(m.triangles().subarray(base).every(i=>i>=offset&&i<m.n));
   const vertex=i=>m.v.subarray(12*i,12*(i+1));
   for(let j=0;j<path.length;j++){
     const k=offset+j*(sides+1),a=vertex(k),b=vertex(k+sides);
     assert.ok(a.slice(0,6).every((n,i)=>Math.abs(n-b[i])<1e-6));
     assert.equal(a[9],0);assert.equal(b[9],1);
     for(let i=0;i<=sides;i++){
       const p=vertex(k+i);
       assert.ok(Math.abs(Math.hypot(p[3],p[4],p[5])-1)<1e-6);
       assert.equal(p[7],p[9]);assert.equal(p[8],j);assert.equal(p[11],kind)
     }
   }
   if(kind===MAT.fur)assert.ok(Math.abs(vertex(offset)[4]-.04/Math.hypot(1,.04))<1e-6)
 }
});
