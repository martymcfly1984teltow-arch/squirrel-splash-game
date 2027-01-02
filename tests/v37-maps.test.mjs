import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import * as V from '../dist/valley.js';
import {paintValley} from '../dist/valley-guide.js';
import {mapView} from '../dist/map.js';
import {chart} from '../dist/field-map.js';
import {openChart} from '../dist/field-guide.js';

function context(width=1440,height=876){
 const calls=[],grad=()=>({addColorStop(){}});
 return new Proxy({canvas:{width,height},createLinearGradient:grad,createRadialGradient:grad,calls},{
   get(o,k){
     if(k in o)return o[k];
     return (...args)=>{
       for(const n of args)if(typeof n==='number')assert.ok(Number.isFinite(n),k);
       if(['drawImage','translate','rotate','fillText','clearRect','transform','save','restore'].includes(k))
         calls.push([k,...args])
     }
   }
 })
}
const calls=(c,key)=>c.calls.filter(([name])=>name===key);
function paper(){
 const c=context(),buffers=[];
 c.canvas.ownerDocument={createElement(){
   const ink=context();buffers.push(ink);
   return {getContext:()=>ink}
 }};
 return {c,buffers}
}

test('V37 · zoom and item filters reuse the painting without moving any surveyed pins',()=>{
 const {c,buffers}=paper(),s=T.create(),page=openChart(s,0);
 const points=view=>chart(c,s,page,view).map(p=>[p.x,p.y,...p.at]);
 const start=points();
 for(const k of [1.6,2.56,4])assert.deepEqual(points({k,x:380,y:206}),start);
 assert.equal(chart(c,s,openChart(s,1)).length,34);
 assert.equal(buffers.length,1);assert.equal(calls(c,'drawImage').length,5);
 assert.equal(calls(c,'save').length,calls(c,'restore').length);
 assert.ok(calls(buffers[0],'transform').length>0)
});

test('V37 · the valley index labels just the missing stones, the small compass omits all text',()=>{
 const {c,buffers}=paper(),s=T.journey(T.create(),1);
 s.album.gems=s.region.finds[2].bit;
 paintValley(c,s);
 const labels=calls(c,'fillText').map(q=>q[1]);
 assert.deepEqual(labels.slice(0,4),['1','2','4','5']);
 for(const title of ['Wasserfall','Talblick','Gebirgsbach','Höhlensee','Schlucht'])assert.ok(labels.includes(title));
 assert.equal(buffers.length,1);
 c.calls.length=0;paintValley(c,s,'base');
 assert.equal(calls(c,'fillText').length,0);
 const overlay=context(720,342);
 s.pathDir=-1;paintValley(overlay,s,'marker');
 assert.equal(calls(overlay,'drawImage').length,0);
 assert.equal(calls(overlay,'rotate')[0][1],Math.PI);
 assert.equal(calls(overlay,'save').length,calls(overlay,'restore').length)
});

test('V37 · returning to the main map clears the valley arrow and keeps route and terrain independent',()=>{
 const {c}=paper(),overlay=context(720,342);
 const map=mapView({getContext:()=>c,ownerDocument:{getElementById:()=>({getContext:()=>overlay})}});
 const s=T.create(),v=T.journey(s,1);
 v.album.valley=32;v.z=157;V.enter(v);
 map.radar(v);map.radar(v);
 const terrain=calls(c,'drawImage').length;
 v.z+=.3;map.radar(v);
 assert.equal(calls(c,'drawImage').length,terrain);
 map.radar(T.backToRun(v));
 assert.deepEqual(calls(overlay,'clearRect').at(-1),['clearRect',0,0,720,342]);
 assert.equal(calls(c,'drawImage').length,terrain+1)
});
