import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {landscape} from '../dist/relief.js';
import {mapView} from '../dist/map.js';
import {chart} from '../dist/field-map.js';
import {openChart} from '../dist/field-guide.js';
import {paintValley} from '../dist/valley-guide.js';

const noop=()=>{};
function paper(){
 let closed=false,vertices=0;
 const log={gradients:[],clips:[],stack:0,lines:0,strokes:0,dash:[]};
 const c=new Proxy({
   canvas:{width:720,height:438},
   save(){log.stack++},restore(){assert.ok(log.stack>0);log.stack--},
   createLinearGradient(...axis){
     const stops=[];
     log.gradients.push({axis,stops});
     return {addColorStop:(at,col)=>stops.push([at,col])}
   },
   beginPath(){vertices=0;closed=false},
   lineTo(x,y){
     assert.ok(Number.isFinite(x)&&Number.isFinite(y));
     log.lines++;vertices++
   },
   closePath(){closed=true},
   clip(){
     assert.ok(closed&&vertices>40&&log.stack>=2);
     log.clips.push(vertices)
   },
   setLineDash(dash){log.dash=dash},
   stroke(){log.strokes++}
 },{get:(o,k)=>o[k]??noop});
 return {c,log}
}

test('V39 · atlas reflections clip to each lake, miniature charts keep only the depth wash',()=>{
 function draw(valley,mini){
   const {c,log}=paper();
   landscape(c,valley,mini);
   assert.equal(log.stack,0);
   for(const {axis,stops} of log.gradients){
     assert.ok(axis.every(Number.isFinite));
     assert.equal(stops[0][0],0);assert.equal(stops.at(-1)[0],1)
   }
   return log
 }
 for(const valley of [false,true]){
   const full=draw(valley,false),mini=draw(valley,true);
   assert.deepEqual(draw(valley,false),full);
   assert.equal(full.clips.length,valley?3:2);
   assert.equal(mini.clips.length,0);
   assert.ok(mini.strokes<full.strokes);
   assert.deepEqual(mini.gradients.filter(g=>g.stops.length===5&&g.axis[1]>0),
     full.gradients.filter(g=>g.stops.length===5&&g.axis[1]>0))
 }
});

test('V39 · roads share a polyline across ink layers and leave markers and saves unchanged',()=>{
 const forest=T.create(),valley=T.journey(T.create(),1);
 const page=openChart(forest,0);
 for(const s of [forest,valley]){
   const before=T.snapshot(s);
   for(const mini of [false,true]){
     const {c,log}=paper();
     c.canvas.ownerDocument={createElement:()=>({getContext:()=>paper().c})};
     if(mini)mapView({getContext:()=>c}).radar(s);
     else if(s.valley)paintValley(c,s);
     else chart(c,s,page);
     // Count only dynamic ink on top of the cached landscape. The old
     // compass traced 4,498 line segments in the woods and 1,795 in the valley.
     assert.ok(log.lines>300&&log.lines<(s.valley?650:mini?2700:1500));
     assert.ok(log.strokes>10&&log.strokes<(mini?100:230));
     assert.deepEqual(log.dash,[]);
     assert.equal(log.stack,0)
   }
   assert.deepEqual(T.snapshot(s),before)
 }
});

test('V39 · visited trails still end at the exact forest station on either fork and the bridge',()=>{
 const {c}=paper(),s=T.create(),ends=[];
 c.canvas.ownerDocument={createElement:()=>({getContext:()=>paper().c})};
 const map=mapView({getContext:()=>c});
 let end;
 c.lineTo=(x,y)=>{end=[x,y]};
 c.stroke=()=>{if(c.strokeStyle==='#ffdd66')ends.push(end)};
 for(const [z,side] of [[.06,-1],[T.FORK+.63,-1],[65.13,1],[T.JOIN-.07,1],[T.OVER+.09,-1],[T.LENGTH,-1]]){
   s.z=z;s.side=side;ends.length=0;map.radar(s);
   const q=T.routePoint(z,side*.65);
   // The entire deck is drawn again on top of the underpass, even
   // after Sammy is already back on solid ground.
   assert.ok(ends.some(([x,y])=>x===411+7.61*q.x&&y===171+7.72*q.y),'station '+z)
 }
});
