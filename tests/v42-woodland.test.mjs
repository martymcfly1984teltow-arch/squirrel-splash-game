import test from 'node:test';
import assert from 'node:assert/strict';
import {along,across,forest,track} from '../dist/forest.js';
import {MAT,dot,distance} from '../dist/mesh.js';
import {UNDER} from '../dist/course.js';
import {LOG,logX,logHeight} from '../dist/windfall.js';

// Probe the triangles, including between rings, in lower-path coordinates.
function barkHeight(points,indices,z){
 const x=logX(z);
 let top=-Infinity;
 for(let i=0;i<indices.length;i+=3){
   const a=points[indices[i]],b=points[indices[i+1]],c=points[indices[i+2]];
   if(a.kind!==MAT.pondLog)continue;
   const u=b.x-a.x,v=b.z-a.z,w=c.x-a.x,t=c.z-a.z,det=u*t-v*w;
   if(Math.abs(det)<1e-10)continue;
   const l=((x-a.x)*t-(z-a.z)*w)/det,r=((z-a.z)*u-(x-a.x)*v)/det;
   if(l<-.00001||r<-.00001||l+r>1.00001)continue;
   top=Math.max(top,a.y+(b.y-a.y)*l+(c.y-a.y)*r)
 }
 return top
}

test('V42 · actual windfall mesh carries the pads up the full grade and leaves the path clear',()=>{
 const origin=track((LOG.start+LOG.tip)/2),f=along(UNDER),side=across(UNDER);
 let wood;
 forest(({m,origin:where})=>{
   const here=distance(where,origin)<.001;
   if(here)wood=m;
   for(let j=0;j<m.n*12;j+=12){
     const p=m.v.subarray(j,j+3),x=dot(side,p);
     if(here)assert.ok(x< -1.4,'even the stubs stay left of the walking lane');
     if(x< -2.7||x> -1.6)continue;
     const z=UNDER+dot(f,p);
     if(z<LOG.start||z>LOG.tip||Math.abs(x-logX(z))>.34)continue;
     const gap=p[1]-logHeight(z);
     assert.ok(gap<=.002||gap>1.1,'free passage at '+z+' m')
   }
 });
 assert.ok(wood&&wood.n<3200,'one bounded static batch');
 const points=Array.from({length:wood.n},(_,i)=>{
   const p=wood.v.subarray(i*12,i*12+12);
   return {x:dot(side,p),z:UNDER+dot(f,p),y:p[1],kind:p[11]}
 });
 assert.ok(points.some(p=>p.kind===MAT.root&&p.z>LOG.tip-2&&p.y<0&&p.x< -2.7));
 for(const end of [LOG.start,LOG.tip])
   assert.ok(points.some(p=>p.kind===MAT.pondCap&&Math.abs(p.z-end)<.06));
 const indices=wood.triangles();
 for(let z=LOG.start+.01;z<LOG.tip;z+=.057){
   const bark=barkHeight(points,indices,z);
   assert.ok(Math.abs(bark-logHeight(z))<.006,'contact at '+z+' m')
 }
});
