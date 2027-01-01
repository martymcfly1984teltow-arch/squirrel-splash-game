import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import * as A from '../dist/field-guide.js';
import * as B from '../dist/backup.js';
import {bearing,chart,nearestStation} from '../dist/field-map.js';
import {controls,initialView,changeView,paperPoint} from '../dist/atlas-controls.js';
import {mapView} from '../dist/map.js';

const noop=()=>{};
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' ≠ '+b);
const gradient=()=>({addColorStop:noop});
const ink=()=>new Proxy({canvas:{width:1440,height:876},createRadialGradient:gradient,
 createLinearGradient:gradient},{get:(o,k)=>o[k]??noop});
const at=(z,side=0)=>{
 const p=T.routePoint(z,side);
 return {x:411+7.61*p.x,y:208+7.72*p.y}
};

test('A two-finger movement keeps its paper anchor and cannot drag past an edge',()=>{
 const origin=initialView(),a={x:320,y:195},b={x:376,y:220};
 const zoom=changeView(origin,2,a,b);
 assert.deepEqual(paperPoint(zoom,b),a);
 assert.deepEqual(changeView(zoom,10,a,{x:2000,y:-800}),{k:4,x:90,y:383.25});
 assert.deepEqual(changeView(zoom,.1,b,a),origin)
});

test('Gestures, zoom controls and arrow keys use the same coordinates as a tapped pin',()=>{
 const nodes={},$=id=>nodes[id]??={dataset:{},focus:noop,setAttribute:noop,setPointerCapture:noop};
 const map=$('overview'),s=T.create(),hits=[],frames=[];
 // A 360×219 page vertically centred inside the canvas.
 map.getBoundingClientRect=()=>({left:11,top:15,width:360,height:249});
 const action=(id,x,y)=>({button:0,pointerId:id,clientX:11+x/2,clientY:30+y/2});
 const click=(x,y)=>{
   const e=action(1,x,y);
   map.onpointerdown(e);map.onpointerup(e);map.onclick(e)
 };
 let active=true;
 const atlas=controls($,{active:()=>active,saveFlag:f=>s.album.pin=f,readFlag:()=>s.album.pin,
   select:(...p)=>hits.push(p),draw:v=>frames.push(v),schedule:cb=>cb()});
 atlas.open();
 assert.ok($('mapMinus').disabled);
 map.onpointerdown(action(1,240,219));map.onpointerdown(action(2,480,219));
 map.onpointermove(action(1,180,219));map.onpointermove(action(2,540,219));
 map.onpointerup(action(2,540,219));map.onpointerup(action(1,180,219));
 map.onclick(action(1,180,219));
 assert.deepEqual(hits,[]);
 close(atlas.view.k,1.5);assert.equal($('mapReset').textContent,'150 %');
 map.onpointerdown(action(1,330,200));map.onpointermove(action(1,270,200));
 map.onpointerup(action(1,270,200));map.onclick(action(1,270,200));
 click(270,200);assert.equal(hits.length,1);
 close(hits[0][0],340);close(hits[0][1],219-19/1.5);close(hits[0][2],.75);
 const key=key=>map.onkeydown({key,preventDefault:noop,stopPropagation:noop});
 key('ArrowRight');assert.ok(atlas.view.x>400);
 $('mapPlus').onclick();$('mapPlus').onclick();key('+');
 assert.equal(atlas.view.k,4);assert.ok($('mapPlus').disabled);
 $('mapReset').onclick();assert.deepEqual(frames.at(-1),initialView());
 const found=T.markFind(s,T.curios[0]);
 $('mapFlag').onclick();assert.equal(map.dataset.place,'true');
 const p=at(T.LINKS[0],1);click(p.x,p.y);
 assert.deepEqual(s.album.pin,{z:T.LINKS[0],side:1,x:0});
 assert.equal(hits.length,1);assert.equal(T.mapTarget(s),found);
 const save=T.snapshot(s);
 for(const restored of [T.create(save),T.create(B.decode(B.encode(save,s.album,false,false)).checkpoint)]){
   assert.deepEqual(restored.album.pin,s.album.pin);
   assert.equal(T.mapTarget(restored),found)
 }
 $('flagClear').onclick();assert.equal(s.album.pin,null);assert.ok($('flagClear').hidden);
 $('mapFlag').onclick();key('Enter');assert.ok(s.album.pin);assert.equal(map.dataset.place,'false');
 $('mapFlag').onclick();atlas.open();assert.equal(map.dataset.place,'false');
 active=false;click(230,136);assert.equal(hits.length,1)
});

test('The bridge and both paths use forest stations and the fork crossings for navigation',()=>{
 for(const [z,side] of [[T.OVER,0],[T.LINKS[0],1],[T.LINKS[0],-1],[T.LINKS[1],1],[T.LINKS[1],-1]]){
   const p=at(z,side);assert.deepEqual(nearestStation(p.x,p.y),{z,x:0,side})
 }
 const s=T.create();
 Object.assign(s,{z:T.UNDER,x:0});
 close(A.distanceTo(s,{z:T.OVER,x:0}),T.LENGTH/2);
 Object.assign(s,{z:T.LINKS[1],side:1});
 close(A.distanceTo(s,{z:s.z,x:0,side:-1}),T.split(s.z)*2);
 const angle=bearing(s);s.yaw=Math.PI/2;close(bearing(s)-angle,Math.PI/2);
 const first=A.entries(s,2)[0].item,other=T.partner(first);
 Object.assign(s,{z:other.z,x:other.x,side:other.side});
 close(A.distanceTo(s,first),0);
 const c=ink(),needle=ink(),angles=[],flags=[];
 c.scale=(x,y)=>flags.push(x);needle.rotate=r=>angles.push(r);
 const {radar}=mapView({getContext:()=>c,ownerDocument:{getElementById:()=>({getContext:()=>needle})}});
 radar(s);radar(s);assert.deepEqual(angles,[bearing(s)]);
 s.album.pin={x:0,z:T.OVER,side:0};radar(s);radar(s);
 assert.equal(angles.length,2);assert.equal(flags.length,1);
 delete s.album.pin;radar(s);assert.equal(angles.length,3)
});

test('Bauen reveals the four drawings and trails only after the lookout plan',()=>{
 const s=T.create();
 const before=A.indexCard(A.openChart(s,3));
 assert.match(before,/Bauplan/);assert.match(before,/data-trip="tree"/);
 assert.doesNotMatch(before,/Holzscheit|Ranken|Harz|Gurthalter/);
 assert.equal(A.openChart(s,3).all.length,7);
 s.album.plan=true;
 const p=A.openChart(s,3),after=A.indexCard(p);
 assert.equal(p.all.length,11);assert.equal(A.progress(s),'0 von 63 gefunden');
 assert.equal(p.selected.number,8);
 const items=T.kitFinds(s);
 for(const [id,item] of items.entries()){
   assert.ok(after.includes(item.name));assert.ok(after.includes('data-sketch="'+item.key+'"'));
   assert.equal(T.markFind(s,item),item);
   const active=A.openChart(s);
   assert.equal(active.group,3);assert.equal(active.selected.number,id+8);
   assert.equal(active.selected.advice,item.advice);
   assert.ok(Number.isFinite(A.distanceTo(s,item)))
 }
 const tree=T.trees[0],climb={...s,mode:'climb',tree,band:0,perch:0,alt:4};
 close(A.distanceTo(climb,items[1]),0);close(A.distanceTo(climb,items[2]),4);
 assert.ok(Number.isFinite(bearing(climb)));
 for(const row of p.rows){
   s.album.pin={x:0,z:row.item.z,side:T.targetLane(row.item)};
   const pins=chart(ink(),{...s,x:row.item.x,z:row.item.z,side:s.album.pin.side},p);
   assert.equal(pins.length,11);
   const [vine,resin]=pins.slice(8,10);
   assert.deepEqual(vine.at,resin.at);
   assert.ok(Math.hypot(vine.x-resin.x,vine.y-resin.y)>=61);
   for(const pin of pins)assert.ok(Number.isFinite(pin.x+pin.y))
 }
 s.album.kit=3;
 assert.equal(A.progress(s),'2 von 63 gefunden');
 assert.deepEqual(A.openChart(s,3,null,true).rows.slice(-2).map(r=>r.number),[10,11])
});
