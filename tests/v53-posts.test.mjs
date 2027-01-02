import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {posts,waymarks} from '../dist/field-map.js';
import {camera,project} from '../dist/follow.js';
import {track} from '../dist/forest.js';
import {targets} from '../dist/targets.js';

// Record the painted extents in screen coordinates, including the mirrored
// arrow tips. The interactive paw itself is drawn before the survey signs.
function signs(s,w,h,view,marks,density=1){
 const stack=[],points=[],labels=[],noop=()=>{};
 let m=[1,0,0,1,0,0];
 function point(x,y){
   const [a,b,c,d,e,f]=m;
   return [(x*a+y*c+e)/density,(x*b+y*d+f)/density]
 }
 function vertex(x,y){points.push(point(x,y))}
 function ellipse(x,y,rx,ry){
   for(const side of [-1,1]){vertex(x+rx*side,y);vertex(x,y+ry*side)}
 }
 const ctx=new Proxy({
   save(){stack.push(m.slice())},restore(){m=stack.pop()},
   translate(x,y){const [u,v]=point(x,y);m[4]=u*density;m[5]=v*density},
   scale(x,y){m[0]*=x;m[1]*=x;m[2]*=y;m[3]*=y},
   rotate(r){
     const [a,b,c,d]=m,k=Math.cos(r),l=Math.sin(r);
     m[0]=a*k+c*l;m[1]=b*k+d*l;m[2]=c*k-a*l;m[3]=d*k-b*l
   },
   createLinearGradient:()=>({addColorStop:noop}),
   moveTo:vertex,lineTo:vertex,ellipse,arc:(x,y,r)=>ellipse(x,y,r,r),
   fillText(text,x,y,width){
     vertex(x-width/2,y);vertex(x+width/2,y);
     const size=+ctx.font.match(/(\d+)px/)[1];
     labels.push({text,size:size*Math.hypot(m[0],m[1])/density,center:point(x,y)})
   }
 },{get:(o,k)=>o[k]??noop});
 waymarks(ctx,s,w*density,h*density,view,marks,density);
 assert.equal(stack.length,0);
 return {points,labels}
}

test('V53 · both arrows stay legible and leave the full dig target clear on both pixel grids',()=>{
 const fork=posts.find(p=>p.fork),s=Object.assign(T.create(),{z:fork.z-6});
 let expected;
 for(const d of [1,1.5,2]){
   const view=(x,z,h)=>z===fork.z?{x:277*d,y:(312-98*h/1.55)*d}:null;
   const paw={label:'paw',x:281*d,y:296*d,rx:25*d,ry:22*d};
   const {points,labels}=signs(s,390,844,view,[paw],d);
   assert.deepEqual(labels.map(l=>l.text),['Farnweg 4 m','Pilzpfad 4 m']);
   assert.ok(labels.every(l=>l.size>=12));
   assert.ok(points.every(([x,y])=>x>0&&x<390&&(Math.abs(x-281)>25||Math.abs(y-296)>22)));
   const layout=labels.map(l=>l.center.map(Math.round));
   expected??=layout;assert.deepEqual(layout,expected)
 }
});

test('V53 · projected fork post passes beside the actual buried find on a narrow trail',()=>{
 const fork=posts.find(p=>p.fork),dig=T.finds.find(o=>o.kind==='dig'&&Math.abs(o.z-fork.z)<1);
 for(const [w,h] of [[320,568],[390,844],[428,926]])for(const d of [9,7,5,4]){
   const s=Object.assign(T.create(),{z:fork.z-d}),f=camera(s,w/h);
   const live=targets(s,f,w,h,[[track(dig.z,dig.x,dig.side),dig]]);
   const paw=live.find(o=>o.label==='paw');
   assert.ok(paw);
   const view=(x,z,y,side)=>z===fork.z?project(f,track(z,x,side,y),w,h):null;
   const {points,labels}=signs(s,w,h,view,live);
   assert.equal(labels.length,2);
   assert.ok(points.every(([x,y])=>x>0&&x<w&&(Math.abs(x-paw.x)>paw.rx||Math.abs(y-paw.y)>paw.ry)));
   assert.equal(signs({...s,photo:true},w,h,view,live).points.length,0)
 }
});
