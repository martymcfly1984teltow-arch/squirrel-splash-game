import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import * as Backup from '../dist/backup.js';
import {camera,project} from '../dist/follow.js';
import {signPoint,cacheBasket} from '../dist/basket.js';
import {forest,homeTrack} from '../dist/forest.js';
import {Mesh,MAT} from '../dist/mesh.js';
import {hit,targets} from '../dist/targets.js';

const quiet=()=>{};
const step=(s,x=0,z=0)=>T.travel(s,1/120,{x,z},quiet);
const load=s=>T.create(T.snapshot(s));
function harvest(){
 const run=T.create();run.z=63;run.side=-1;run.found=[0,2,4];run.album.pantry=43;
 run.axe=true;run.hammer=true;run.album.cargo=3;
 return run
}
test('V19 · pocket, basket and round finish share the same acorns exactly once',()=>{
 const run=harvest(),s=T.atBasket(run),events=[];
 assert.equal(T.pocket(s),3);assert.equal(T.stock(s),46);
 assert.equal(T.workAction(s),'store');
 for(let i=0;i<3;i++)T.action(s,'act',(k,n)=>events.push([k,n]));
 assert.deepEqual(events,[['store',3]]);assert.equal(T.workAction(s),'');
 assert.equal(T.pocket(run),0);assert.equal(T.stock(s),46);
 assert.equal(T.cargo(s),T.parts[2]);assert.equal(s.album.pantry,46);
 assert.deepEqual(run.found,[0,2,4]);
 const reloaded=T.create(Backup.decode(Backup.encode(T.snapshot(s),s.album,true,false)).checkpoint);
 assert.ok(T.byBasket(reloaded));assert.equal(T.pocket(reloaded),0);
 const back=T.backToRun(reloaded);assert.equal(back.z,63);assert.equal(back.side,-1);
 back.found.push(7,8);assert.equal(T.pocket(back),2);
 const second=T.atBasket(back);T.action(second,'act',quiet);
 assert.equal(T.stock(second),48);assert.equal(second.album.pantry,48);
 const next=T.backToRun(load(second));next.found.push(10);next.status='won';
 T.remember(next);T.remember(next);assert.equal(next.album.pantry,49);assert.equal(T.stock(next),49);
 assert.equal(Backup.restart(null,next.album,true,1).album.pantry,49)
});

test('V19 · old saves have a loose harvest, impossible or forged deposits are rejected',()=>{
 const run=harvest(),old=T.snapshot(run);
 assert.equal(old.banked,undefined);assert.equal(T.pocket(T.create(old)),3);
 for(const banked of [-1,1.5,4,'3',null]){
   assert.throws(()=>Backup.decode(Backup.encode({...old,banked},old.album,true,false)),/basket/)
 }
 const p=T.atBasket(run);
 for(const state of [run,T.workshop(run),T.oakClimb(run),{...p,h:.3},{...p,charging:true},{...p,mode:'nest'}])
   assert.notEqual(T.workAction(state),'store');
 for(const n of [0,1,3,6,26,48,12345]){
   run.album.pantry=n;assert.equal(T.visibleNuts(T.visitor(run)),Math.min(6,n));
   assert.equal(T.stock(run),n+3)
 }
});

test('V19 · both sides of the clearing admit a lateral step, including the lip of the hollow oak',()=>{
 for(const z of [-3.775,-3.6,-2,0,2,2.88,3.21,3.6,3.775])for(const dir of [-1,1]){
   let s=Object.assign(T.create(),{z:z<0?T.LENGTH+z:z,x:0,reverse:+(dir<0),yaw:dir<0?Math.PI:0,dz:dir,openingPose:0});
   const run=s;
   for(let i=0;i<360&&!s.homeRun;i++)s=step(s,dir);
   assert.equal(s.homeRun,run);assert.ok(!s.region&&!s.ascent);
   assert.ok(T.guideHome(s,'bench'));
   for(let i=0;i<840&&s.seekDoor;i++)s=step(s);
   assert.ok(!s.seekDoor&&T.byBench(s))
 }
});

test('V19 · wayfinding from either direction on the full ring stops at the requested destination',()=>{
 for(const [target,at] of [['basket',T.byBasket],['bench',T.byBench],['ring',T.nearHomeDoor]]){
   for(const z of [0,...T.exits.map(o=>o.z),T.bench.z,T.HOME_GATE,T.basket.z]){
     const run=harvest();
     let s=T.aroundHome(run);s.z=z;s.x=1.6*Math.cos(z);
     assert.ok(T.guideHome(s,target));
     for(let i=0;i<1500&&(s.seekDoor||s.speed>.01);i++)s=step(s);
     assert.ok(!s.seekDoor&&at(s));assert.equal(s.homeRun,run);assert.equal(run.z,63);
     assert.equal(T.cargo(s),T.parts[2]);assert.ok(!s.region);assert.equal(T.pocket(s),3)
   }
 }
 const s=T.courtyard(harvest());T.guideHome(s,'basket');step(s,0,-.8);assert.ok(!s.seekDoor)
});

test('V19 · the sign and basket are separate, tappable and framed on portrait screens',()=>{
 for(const [w,h] of [[320,740],[390,844],[768,1024]]){
   const s=T.atBasket(harvest()),frame=camera(s,w/h);
   for(const p of [homeTrack(T.basket.z,T.basket.x,.39),signPoint]){
     const q=project(frame,p,w,h);
     assert.ok(q.x>w*.14&&q.x<w*.86&&q.y>h*.25&&q.y<h*.72);
     assert.equal(hit(targets(s,frame,w,h,[]),q.x,q.y)?.item,T.basket)
   }
   const m=new Mesh();s.album.pantry=0;cacheBasket(m,s,frame);
   const wicker=m.vertices().slice(0,2000*12);
   for(const value of [1,6,103,56789,9999999]){
     s.album.pantry=value;cacheBasket(m.clear(),s,frame);
     assert.ok(m.vertices().every(Number.isFinite));
     assert.deepEqual(m.vertices().slice(0,wicker.length),wicker)
   }
 }
});

test('V19 · narrow brook sits below both footbridges and outside both walking lanes',()=>{
 assert.equal(T.brookAt(T.FORK),null);assert.equal(T.brookAt(T.JOIN),null);
 let last=Infinity,drops=0;
 for(let z=T.SOURCE;z<=T.SINK;z+=.04){
   const p=T.brookAt(z);
   assert.ok(p.width>0&&p.width<1.09&&Math.abs(p.x)+p.width+.31<T.split(z)-2.35);
   assert.ok(p.y<T.elevation(z)&&p.y<=last);
   if(Number.isFinite(last)&&last-p.y>.025)drops++;
   last=p.y
 }
 assert.ok(drops>10);
 for(const z of T.LINKS)assert.ok(T.brookAt(z).y<T.elevation(z)-.085);
 let water=0;
 forest(({m})=>{for(let k=11;k<m.n*12;k+=12)if(m.v[k]===MAT.rill)water++});
 assert.ok(water>700)
});
