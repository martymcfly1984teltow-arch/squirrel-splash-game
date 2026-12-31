import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import * as Backup from '../dist/backup.js';
import {COMPLETED} from '../dist/progress.js';
import {camera,project} from '../dist/follow.js';
import {interpolateAxes} from '../dist/camera-math.js';
import {forest} from '../dist/forest.js';
import {Mesh,distance} from '../dist/mesh.js';
import {packStatic,STRIDE} from '../dist/static-mesh.js';
import {sammy} from '../dist/animal.js';

const fresh=(z=0,x=0,data={})=>T.create({v:1,realm:'wild',found:[],z,x,...data});
const silent=()=>{};
function run(s,n,z=0,x=0){
 for(let i=0;i<n;i++)T.step(s,1/120,{z,x,sprint:true},silent)
}
test('The independent save contains only a valid trail record, the album and the two permanent flags',()=>{
 const t=T.trees[0],s=fresh(t.z,t.x,{mode:'top',tree:t.id,band:2,alt:12,found:[0,1,3],hammer:true});
 s.album=T.archive({items:1023,gold:2,pantry:24,day:7});
 T.jumpTo(s,0,silent);run(s,68);assert.equal(s.mode,'swing');
 const json=Backup.encode(T.snapshot(s),s.album,true,true);
 const result=Backup.decode(json);
 const data=new Map([['unrelated','unchanged']]);
 const store={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
 Backup.commit(store,result);
 assert.equal(data.size,5);assert.equal(data.get('unrelated'),'unchanged');
 const reloaded=T.create(T.load(store));
 assert.equal(reloaded.tree,t);assert.equal(reloaded.mode,'top');assert.equal(reloaded.alt,12);
 assert.deepEqual(reloaded.found,[0,1,3]);assert.equal(data.get(T.HAMMER),'found');
 assert.equal(data.get(COMPLETED),'won');assert.deepEqual(T.readNest(store),s.album)
});
test('Bad backups and write failures cannot partially replace progress',()=>{
 const s=fresh(33),p=T.snapshot(s);
 const json=Backup.encode(p,s.album,false,false),raw=JSON.parse(json);
 for(const change of [{format:0},{game:'another'},{completed:true},{album:{items:-1}},{checkpoint:{...p,z:999}},{checkpoint:{...p,found:[1,1]}}]){
   assert.throws(()=>Backup.decode(JSON.stringify({...raw,...change})))
 }
 const data=new Map([[T.SAVE,'prior'],[T.NEST,'original'],[COMPLETED,'won']]),was=[...data];
 const store={getItem:k=>data.get(k),setItem:(k,v)=>{if(k===T.NEST)throw Error('quota');data.set(k,v)},removeItem:k=>data.delete(k)};
 assert.throws(()=>Backup.commit(store,Backup.decode(json)));assert.deepEqual([...data],was)
});
test('Searching takes the width of the fork and the detour to the nearest footbridge into account',()=>{
 const s=fresh(T.station(51),0,{side:1});s.album.items=7;
 assert.equal(T.nearestTreasure(s).side,1);
 s.album.items|=1<<4;assert.equal(T.nearestTreasure(s).side,-1);
 s.album.items=1023;assert.equal(T.nearestTreasure(s),null)
});
test('Shoulders lead the tail on acceleration, brake on release and settle after touchdown',()=>{
 const s=fresh(T.station(95));run(s,19,1);assert.ok(s.heave>.05);
 run(s,16);assert.ok(s.heave<-.02);run(s,120);assert.ok(Math.abs(s.heave)<.002);
 T.action(s,'jump',silent);assert.ok(s.bound);
 run(s,Math.ceil(s.bound.duration*120));assert.ok(s.touchTime<.02&&s.touchForce>0);
 run(s,130);assert.equal(s.touchTime,1)
});
test('Half-turns on a trunk keep a rigid frame and identical portrait coordinates at all rates',()=>{
 const start={x:[1,0,0],y:[0,1,0],z:[0,0,-1]},end={x:[-1,0,0],y:[0,1,0],z:[0,0,1]};
 for(let k=0;k<=60;k++){
   const t=k/60,r=interpolateAxes(start,end,t);
   assert.ok(distance(r(1,0,0),[Math.cos(t*Math.PI),0,-Math.sin(t*Math.PI)])<1e-8);
   assert.ok(distance(r(0,1,0),start.y)<1e-8)
 }
 const s=T.visitor(T.create());s.portrait=true;
 for(const aspect of [.4,.46,.6,.77])for(let i=0;i<32;i++){
   s.turntable=i*Math.PI/16;
   const f=camera(s,aspect),c=project(f,f.focus,390,844);
   assert.ok(Math.abs(c.x-195)<1e-6&&Math.abs(c.y-422)<1e-6);
   const p=project(f,f.hero,390,844);
   assert.ok(p.x>64&&p.x<326&&p.y>300&&p.y<585)
 }
});
test('All angles of the rotating 3D model keep the brush on the display',()=>{
 const s=T.visitor(T.create()),m=new Mesh(68000);s.portrait=true;
 for(let k=0;k<32;k++){
   s.time=k*.17;s.turntable=k*Math.PI/16;
   const f=camera(s,.46);sammy(m.clear(),s,f.body);
   for(let j=0;j<m.n;j+=5){
     const p=project(f,m.v.subarray(j*12,j*12+3),390,844);
     assert.ok(p&&p.x>0&&p.x<390&&p.y>155&&p.y<656,'Sammy '+k+' '+JSON.stringify(p))
   }
 }
});
function half(h){
 const e=(h>>10)&31,f=h&1023;
 return (h>>15?-1:1)*(e===0?f*2**-24:(1+f/1024)*2**(e-15))
}
test('Compact GPU data preserves every 3D position, material ID, lit pigment and texture coordinate',()=>{
 let vertices=0;
 forest(({m})=>{
   const bytes=packStatic(m);
   assert.equal(bytes.byteLength,STRIDE*m.n);
   const f=new Float32Array(bytes.buffer),n=new Int8Array(bytes.buffer),h=new Uint16Array(bytes.buffer);
   vertices+=m.n;
   for(let i=0;i<m.n;i++){
     const source=i*12;
     for(let c=0;c<3;c++){
       assert.equal(f[i*7+c],m.v[source+c]);
       assert.ok(Math.abs(n[i*28+12+c]/127-m.v[source+3+c])<.004);
       assert.ok(Math.abs(half(h[i*14+8+c])-m.v[source+6+c])<=.0005)
     }
     for(let c=0;c<2;c++)assert.ok(Math.abs(half(h[i*14+11+c])-m.v[source+9+c])<=.016);
     assert.equal(half(h[i*14+13]),m.v[source+11])
   }
 });
 assert.ok(vertices*(48-STRIDE)>8000000);
});
