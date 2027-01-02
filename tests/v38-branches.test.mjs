import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {base,limb,branchSection,branchGrowth,forest} from '../dist/forest.js';
import {add,dot,distance,sub,unit,MAT} from '../dist/mesh.js';
import {lens,chaseLens,followDrop} from '../dist/bough.js';
import {limbArt} from '../dist/limb-art.js';
import {pose} from '../dist/follow.js';

const quiet=()=>{};
const close=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol,a+' vs '+b);
const perch=(tree,band,f)=>T.create({v:1,length:T.LENGTH,realm:'wild',mode:'top',
  tree:tree.id,x:tree.x,z:tree.z,side:tree.side,alt:4*(band+1),band,
  inset:f*T.limbLength(tree,band),found:[]});

test('V38 · curved boughs rise and descend on each level and retain all 48 original launch sites',()=>{
 const endings=new Map();
 for(let k=0;k<3;k++){
   let rises=0,falls=0;
   for(const t of T.trees){
     const root=base(t),next=base(T.partner(t)),reach=T.reachFor(t,k);
     const {end,collar}=T.branchProfile(t,k);
     assert.equal(branchGrowth(t,k).end,end);
     endings.set(end,1+(endings.get(end)||0));
     close(T.branchLift(t,k,reach),collar);
     if(collar<-.15)rises++;if(collar>.15)falls++;
     close(T.branchSlope(t,k,0),0);close(T.branchSlope(t,k,reach),0);
     close(limb(t,k)[1],root[1]+4*(k+1)+(next[1]-root[1])*reach/t.span);
     for(const f of [.09,.27,.39,.61,.8,.93]){
       const u=f*reach;
       const {center,axis,radius,up}=branchSection(t,k,u);
       const direction=unit(sub(limb(t,k,u-.0001),limb(t,k,u+.0001)));
       close(dot(direction,axis),1);close(dot(up,axis),0);
       close(distance(limb(t,k,u),add(center,up,radius)),0);
       assert.ok(Math.abs(axis[1])<.56)
     }
   }
   assert.ok(rises>=4&&falls>=4)
 }
 for(const key of ['taper','break','spur','fork'])assert.ok(endings.get(key)>=5);
 assert.ok(endings.get('taper')+endings.get('break')>=24)
});

test('V38 · actual bark and middle contact samples coincide across the whole playable forest',()=>{
 const exact=p=>Array.from(p,x=>Math.fround(x)).join(',');
 const samples=new Set();
 for(const t of T.boughs)for(let k=0;k<3;k++){
   for(const u of [.86,.71,.46,0])if(u!==.86||T.branchProfile(t,k).length<=5)
     samples.add(exact(limb(t,k,T.reachFor(t,k)*u)))
 }
 let vertices=0;
 forest(({m})=>{
   vertices+=m.n;
   for(let i=0;i<m.n*12;i+=12)if(m.v[i+11]===MAT.bough)samples.delete(exact(m.v.subarray(i,i+3)))
 });
 assert.equal(samples.size,0);
 assert.ok(vertices<485000)
});

test('V38 · Canvas follows each walking line through takeoff and keeps all 96 targets aligned in chase view',()=>{
 let depth=0,draws=0;
 const numeric=(...a)=>assert.ok(a.every(Number.isFinite));
 const c={save(){depth++},restore(){depth--},transform:numeric,translate:numeric,rotate:numeric,
   scale:numeric,beginPath:quiet,closePath:quiet,moveTo:numeric,lineTo:numeric,fill:quiet,
   stroke:quiet,ellipse:numeric,drawImage(pic,...args){assert.ok(pic);numeric(...args);draws++}};
 const spr={skin:{width:396,height:112},limb:{},collar:{},fern:{}};
 for(const t of T.trees)for(let k=0;k<3;k++){
   for(const f of [.12,.35,.78]){
     const s=perch(t,k,f),r=lens(s,390,844);
     const y=T.branchHeight(t,k)+T.branchLift(t,k,s.inset);
     close(r.project(r.track,y).y,r.cy);
     close(distance(pose(s).origin,limb(t,k,s.inset)),0);
     T.action(s,'drop',quiet);
     const b=s.transit;
     b.elapsed=b.prep;b.t=1e-8;
     close(followDrop(lens(s,390,844),s,390,844).alt,y)
   }
   for(let j=0;j<=k;j++){
     const s=perch(t,k,0),next=T.partner(t);
     assert.equal(T.jumpTo(s,j,quiet),true);
     for(const f of [-.1,0,.4,.79,1]){
       s.elapsed=s.launch+s.duration*f;
       const r=chaseLens(lens(s,390,844),s,390,844);
       const q=limbArt(c,spr,r,next,j,true,0,1,844,j===0,.54);
       const dest=r.project(t.span-next.reach[j],T.branchHeight(next,j));
       close(q.x,dest.x);close(q.y,dest.y);assert.equal(depth,0)
     }
   }
 }
 assert.ok(draws>1000)
});
