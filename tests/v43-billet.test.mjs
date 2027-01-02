import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {camera,project} from '../dist/follow.js';
import {MAT,RenderMesh} from '../dist/mesh.js';
import {moving} from '../dist/moving.js';

test('V43 · both ends of the collectible stay in the portrait shot until the cut',()=>{
 const m=new RenderMesh(12288),aspect=.44,still={x:0,z:0},idle=()=>{};
 const s=T.create({v:1,realm:'wild',z:T.LOG.cut-.55,x:T.LOG.x,mode:'log',axe:true,found:[]});
 let frame,model;
 for(let i=0;i<92;i++){
   if(i===5)T.action(s,'act',idle);
   T.step(s,1/60,still,idle);
   frame=camera(s,aspect,frame,1/60);
   if(i%5!==0)continue;
   moving(m.clear(),s,frame,false);
   const {props}=m;
   const part=props.parts.slice(0,props.used).find(src=>src.vertices().some((v,j)=>j%12===11&&v===MAT.pondCap));
   if(T.hasTimber(s,T.LOG.id)){assert.equal(part,undefined);continue}
   if(s.chop?.t>.83)continue;
   assert.ok(part);
   if(!model){
     model=part;
     const lengths=[],widths=[],surfaces=new Set();
     for(let j=0;j<part.n*12;j+=12){
       widths.push(part.v[j]);lengths.push(part.v[j+2]);surfaces.add(part.v[j+11])
     }
     assert.ok(Math.max(...lengths)-Math.min(...lengths)>.6);
     assert.ok(Math.max(...widths)-Math.min(...widths)>.36);
     assert.ok(surfaces.has(MAT.pondLog)&&surfaces.has(MAT.joinery))
   }
   assert.equal(part,model,'reuse one prop for the swing and pickup');
   const j=props.parts.indexOf(part)*16,b=props.bones;
   for(let k=0;k<part.n*12;k+=12){
     const p=[0,1,2].map(d=>b[j+d+12]+b[j+15]*(part.v[k]*b[j+d]+part.v[k+1]*b[j+d+4]+part.v[k+2]*b[j+d+8]));
     const q=project(frame,p,440,1000);
     assert.ok(q&&q.x>12&&q.x<428&&q.y>200&&q.y<780,'wood in frame '+i)
   }
 }
 assert.equal(s.album.timberCount,1)
});
