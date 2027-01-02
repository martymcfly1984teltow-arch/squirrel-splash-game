import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {branchSection,forest,limb} from '../dist/forest.js';
import {pose,camera,project} from '../dist/follow.js';
import {ActorMesh,dot,distance,sub,MAT} from '../dist/mesh.js';
import {sammy} from '../dist/animal.js';
import {lens,chaseLens} from '../dist/bough.js';

const quiet=()=>{};
const near=(x,y,e=.0001)=>assert.ok(Math.abs(x-y)<e,x+' / '+y);
const rest=(tree,band,u=0)=>T.create({v:1,length:T.LENGTH,realm:'wild',mode:'top',
 tree:tree.id,x:tree.x,z:tree.z,side:tree.side,alt:4*(band+1),band,
 inset:u*T.limbLength(tree,band),found:[]});

test('Four separate pads conform to the tapered bark at the crown, sides and underside',()=>{
 const mesh=new ActorMesh(),joints=new Float32Array(27);
 for(const t of T.trees)for(const k of [0,1,2]){
   const s=rest(t,k,.66);
   const section=branchSection(t,k,s.inset),{center,axis}=section;
   const metres=Math.hypot(axis[0],axis[2])*t.span/t.chord;
   for(const a of [0,.5,-.5,1]){
     s.wrap=a*Math.PI;
     const body=pose(s);
     sammy(mesh.clear(),s,body,k!==1,joints);
     for(const i of [15,18,21,24]){
       const pad=joints.subarray(i,i+3);
       const station=s.inset-dot(sub(pad,center),axis)*metres;
       const bark=branchSection(t,k,station);
       near((distance(pad,bark.center)-bark.radius)/body.scale,.033);
       assert.ok(dot(sub(pad,bark.center),body.y)>0);
       assert.ok(Math.sign(dot(sub(pad,bark.center),body.x))===(i<21?-1:1))
     }
   }
 }
});

test('Climbing around a limb accelerates and brakes consistently after a mid-grip save',()=>{
 for(const dir of [-1,1])for(const hz of [30,60,120]){
   let s=rest(T.trees[5],1,.66),samples=[];
   for(let i=1;i<=hz;i++){
     T.navigate(s,1/hz,{x:dir,z:0},quiet);
     if(i%(hz/10)===0)samples.push(s.wrap*dir);
     if(i===hz*.4)s=T.create(T.snapshot(s))
   }
   assert.ok(samples[0]<.16);
   near(samples[4],Math.PI*(.5*1.152/.935-.076));
   assert.ok(samples[8]>3.1);
   near(samples[9],Math.PI)
 }
});

test('Thinner branch tips yield more than older wood with the same landing impulse',()=>{
 for(const tree of T.trees){
   const depth=[0,1,2].map(k=>{
     const s=Object.assign(rest(tree,k),{impact:T.SETTLE-.124,catchForce:.48});
     near(T.woodRadius(tree,k,0),T.tipRadius(tree,k));
     near(pose(s).twig[3],T.branchSpring(s));
     return -T.branchSpring(s)
   });
   assert.ok(depth[0]<depth[1]&&depth[1]<depth[2]&&depth[2]<.11)
 }
});

test('The bridge crossing widens at the apex, with a quiet option and a steady catch',()=>{
 for(const t of T.trees.filter(T.bridgeOak))for(const k of [0,1,2]){
   const s=rest(t,k);
   T.jumpTo(s,k,quiet);
   const target=limb(T.partner(t),k);
   for(const u of [0,.5,1]){
     s.elapsed=s.launch+u*s.duration;
     const normal=camera(s,.46),reduced=camera({...s,gentle:true},.46);
     const tip=project(normal,target,390,844);
     assert.ok(tip.x>50&&tip.x<340&&tip.y>154&&tip.y<700);
     const side=f=>dot(f.body.x,sub(f.eye,f.hero));
     const pin=reduce=>chaseLens(lens(s,390,844,reduce),s,390,844)
       .project(t.span-T.reachFor(T.partner(t),k),4*(k+1));
     if(u===.5){
       assert.ok(side(normal)>side(reduced)+.45);
       assert.ok(pin(false).x>pin(true).x+5)
     }else{
       near(distance(normal.eye,reduced.eye),0);
       near(pin(false).x,pin(true).x)
     }
   }
 }
});

test('Both rigs carry warm guard hairs, swept ear tips and fixed roots through a turn',()=>{
 for(const detail of [true,false]){
   const s=Object.assign(T.visitor(T.create()),{time:1.65,portrait:true,turntable:.299,zoom:1});
   const m=new ActorMesh();
   sammy(m,s,camera(s,.46).body,detail);
   const parts=m.parts.slice(0,m.used);
   let count=0,gold=0,ears=0;
   for(const {v,n} of parts)for(let i=0;i<12*n;i+=12){
     if(v[i+11]!==MAT.hair||v[i+10]!==1)continue;
     count++;
     if(v[i+7]>.49)gold++;
     if(v[11]===MAT.fur&&v[i+1]>.285)ears++
   }
   assert.ok(count>(detail?9000:4400)&&gold>(detail?1650:800)&&ears>180);
   s.turntable+=1.2;s.time+=.41;
   sammy(m.clear(),s,camera(s,.46).body,detail);
   assert.ok(parts.every((part,i)=>part===m.parts[i]));
   assert.ok(m.n+parts.reduce((n,p)=>n+p.n,0)<(detail?47000:24000))
 }
});

test('Moist forks gain small moss patches without exceeding the forest budget',()=>{
 let n=0,pads=0;
 forest(({m})=>{
   n+=m.n;
   for(let i=11;i<m.n*12;i+=12)
     if(m.v[i]===MAT.lichen&&m.v[i-1]===.5&&m.v[i-2]===.5)pads++
 });
 assert.ok(pads>=1850&&n<500000);
 // The four former breaks now follow one grade through the moss.
 for(const z of [135.5,140.5,145.5,149.5].map(T.station)){
   const height=T.elevation(z);
   assert.ok(height>T.elevation(z+.01));
   assert.ok(height-T.elevation(z+3.45)<.5)
 }
});
