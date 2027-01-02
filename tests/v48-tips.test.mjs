import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {forest,limb} from '../dist/forest.js';
import {distance,MAT} from '../dist/mesh.js';
import {limbArt} from '../dist/limb-art.js';
import {lens} from '../dist/bough.js';

const key=p=>Array.from(p,Math.fround).join(',');
const quiet=()=>{};

test('V48 · the portrait overview spreads the other rows around the occupied branch',()=>{
 for(const t of T.trees){
   const s=T.create({v:1,length:T.LENGTH,realm:'wild',mode:'top',tree:t.id,
     x:t.x,z:t.z,side:t.side,alt:8,band:1,inset:0,found:[]});
   const rig=lens(s,320,740);
   assert.equal(rig.project(0,4).x,rig.project(0,12).x);
   assert.equal(rig.project(rig.reach,8).x,rig.cx);
   for(const k of [0,2]){
     const d=t.reach[k],direction=Math.sign(t.stations[k].side-t.stations[1].side);
     const shift=rig.project(d,4*(k+1)).x-rig.project(d,8).x;
     assert.ok(shift*rig.side*direction>3)
   }
 }
});

test('V48 · all bark tubes narrow to a single bare point, leaving four metres of daylight',()=>{
 const contacts=new Map();
 for(const t of T.allBoughs)for(const k of [0,1,2]){
   const p=limb(t,k);
   contacts.set(key(p),{p,t,k});
   let radius=Infinity;
   for(let j=100;j>=0;j--){
     const r=T.woodRadius(t,k,T.reachFor(t,k)*j/100);
     assert.ok(r<radius&&r>0);
     radius=r
   }
   assert.equal(radius,T.tipRadius(t,k))
 }
 assert.equal(contacts.size,T.allBoughs.length*3);
 // Start at each exact paw contact. The texture U coordinate restarts
 // at every ring, and V is the distance travelled along that same tube.
 const ends=new Map();
 forest(({m})=>{
   const v=m.v,point=i=>v.subarray(i,i+3);
   for(let i=0;i<12*m.n;i+=12){
     if(v[i+11]!==MAT.bough)continue;
     const id=key(point(i)),landing=contacts.get(id);
     if(!landing||ends.has(id))continue;
     let ring=i,along=-1,width=Infinity,n=0;
     while(v[ring+9]>0)ring-=12;
     while(ring<12*m.n&&v[ring+11]===MAT.bough&&v[ring+10]>along){
       along=v[ring+10];
       const start=ring;
       do{ring+=12}while(v[ring+9]>0);
       let diameter=0;
       for(let j=start;j<ring;j+=12){
         diameter=Math.max(diameter,distance(point(start),point(j)));
         const [x,,z]=landing.p;
         assert.ok(Math.hypot(v[j]-x,v[j+2]-z)<.31)
       }
       assert.ok(diameter<width);
       width=diameter;n++
     }
     assert.ok(n>=4&&width<.002);
     ends.set(id,point(ring-12))
   }
 });
 assert.equal(ends.size,contacts.size);
 // Check the whole figure eight, including the two unrelated routes
 // that overlap in plan at the bridge.
 for(const [a,first] of contacts)for(const [b,second] of contacts){
   if(first.t.id>=second.t.id)continue;
   assert.ok(distance(first.p,second.p)>=4);
   assert.ok(distance(ends.get(a),ends.get(b))>=4)
 }
 for(const [id,{t,k}] of contacts)for(let j=0;j<=T.highestLanding(t,k);j++){
   const a=ends.get(id),b=ends.get(key(limb(T.partner(t),j)));
   assert.ok(Math.hypot(a[0]-b[0],a[2]-b[2])>=4)
 }
});

test('V48 · Canvas tapers each projection past the last footfall without drawing a fork',()=>{
 const spr={skin:{width:396,height:112},collar:{},fern:{}};
 const c={save:quiet,restore:quiet,transform:quiet,translate:quiet,rotate:quiet,scale:quiet,
   drawImage(pic){assert.ok(pic===spr.skin||pic===spr.collar||pic===spr.fern)}};
 for(const t of T.allBoughs)for(const k of [0,1,2])for(const other of [true,false]){
   const trace=[];
   const lens={side:1,project(d,y){
     const u=40,p={x:d*u,y:700-y*u,u};
     trace.push(p);return p
   }};
   const pad=limbArt(c,spr,lens,t,k,other,0,1,844,false);
   const tips=trace.filter(p=>(other?-1:1)*(p.x-pad.x)>.001);
   assert.ok(tips.length>=3&&tips.at(-1).h===0);
   let h=pad.h;
   for(const p of tips){
     assert.ok(p.h<h&&p.h>=0);
     assert.ok(Math.abs(p.x-pad.x)*t.chord/t.span/p.u<=.31);
     h=p.h
   }
 }
});
