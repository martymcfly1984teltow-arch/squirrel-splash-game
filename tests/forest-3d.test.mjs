import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {arch,forest,track,limb} from '../dist/forest.js';
import {camera,pose,project} from '../dist/follow.js';
import {Mesh,distance,dot} from '../dist/mesh.js';
import {targets,hit} from '../dist/targets.js';
import {moving} from '../dist/moving.js';
import {renderer} from '../dist/renderer.js';
import {textures,levelTextures} from '../dist/light.js';
const at=(z,x=0,data={})=>T.create({v:1,realm:'wild',z,x,found:[],...data});
const silent=()=>{};
function tick(s,z=0,x=0,steps=1){
 for(let i=0;i<steps;i++)T.step(s,1/120,{z,x},silent)
}
const angles=[1,-1];
const edge=(d,dir)=>dir===1?d.z:d.end;
const start=(d,dir,gap,x=0)=>at(edge(d,dir)-gap*dir,x,{yaw:dir===1?0:Math.PI});
const mount=(t,band,azimuth=0)=>at(t.z,t.x,{side:t.side,mode:'top',tree:t.id,band,alt:(band+1)*4,azimuth});
const phones=[[320,740],[390,844],[768,1024]];

test('Two full-width, double-ended hollows share one ground mesh and the collision profile',()=>{
 assert.equal(T.dens.length,2);
 for(const d of T.dens){
   assert.equal(d.x,0);assert.ok(T.OUTER>2.35&&T.PORTAL>T.DECK&&T.PORTAL>T.INSIDE);
   for(const z of [d.z,d.end,(d.z+d.end)/2]){
     for(const x of [-T.DECK,-.9,0,.9,T.DECK]){
       assert.ok(distance(arch(d,z,Math.asin(x/T.OUTER),1),track(z,x,0,T.roofHeight(x)))<1e-8);
       assert.ok(arch(d,z,Math.asin(x/T.PORTAL),0)[1]>1.24+T.elevation(z))
     }
   }
 }
});

test('Neither side can bypass a portal, even at full speed or after loading a former verge save',()=>{
 for(const d of T.dens)for(const dir of angles)for(const x of [-2.35,-1.62,0,1.62,2.35]){
   const s=start(d,dir,.68,x);s.paceId=2;s.regrip=.9;
   let inside=0;
   for(let j=0;j<120*(1+(d.end-d.z)*1.5/(T.speeds[2]*.92));j++){
     tick(s,dir,Math.sign(x));
     if(s.z>d.z&&s.z<d.end){
       assert.equal(s.mode,'den');assert.ok(Math.abs(s.x)<=T.INSIDE);inside++
     }
     if(s.crossed)break
   }
   assert.ok(inside>140);assert.equal(s.crossed,1<<d.id);
   assert.ok(s.found.includes(T.finds.find(o=>o.den===d.id).id));
   const old=at(d.z+.31,x,{found:[3,4],hammer:true});
   assert.equal(old.mode,'den');assert.equal(old.den,d);assert.ok(Math.abs(old.x)<=T.INSIDE);
   assert.deepEqual(old.found,[3,4]);assert.ok(old.hammer)
 }
});

test('Both entrance choices respond to touch, from either side on narrow and wide portrait displays',()=>{
 for(const d of T.dens)for(const dir of angles)for(const [w,h] of phones){
   for(const kind of ['roof','door']){
     const s=start(d,dir,1.57),f=camera(s,w/h);
     const items=targets(s,f,w,h,[]),o=items.find(a=>a.item.kind===kind);
     assert.ok(o&&hit(items,o.x,o.y).item===o.item);
     assert.ok(T.pointTo(s,o.item,silent));
     tick(s,0,0,120);
     assert.equal(s.mode,kind==='roof'?'roof':'den');
     if(kind==='door'){tick(s,0,0,720);assert.equal(s.crossed,1<<d.id)}
     else assert.equal(T.create(T.snapshot(s)).mode,'roof')
   }
 }
});
test('Roof jumps clear the rim, allow free movement and land softly on either end without taking the hidden acorn',()=>{
 for(const d of T.dens)for(const dir of angles)for(const gap of [.05,1.35,2.85])for(const turn of angles){
   const s=start(d,dir,gap,.72);
   T.action(s,'roof',silent);assert.ok(s.vault?.roof);
   for(let j=0;j<111;j++){
     const a=pose(s).origin;
     tick(s);
     assert.ok(distance(a,pose(s).origin)<.115);
     if((s.z-edge(d,dir))*dir>=0)assert.ok(pose(s).origin[1]>=T.roofHeight(s.x)-.001);
     if(j===49)assert.equal(T.create(T.snapshot(s)).mode,'walk')
   }
   assert.equal(s.mode,'roof');assert.ok(!s.vault);
   tick(s,0,1,100);assert.equal(s.x,T.DECK);tick(s,0,-1,200);assert.equal(s.x,-T.DECK);
   const from=T.snapshot(s),b=T.create(from);
   assert.equal(b.mode,'roof');assert.equal(b.x,s.x);assert.equal(b.z,s.z);
   for(let j=0;j<120*(1+(d.end-d.z)/T.speeds[1])&&b.mode==='roof';j++){
     tick(b,turn*dir);
     if(b.vault)assert.equal(T.create(T.snapshot(b)).mode,'roof')
   }
   assert.equal(b.mode,'walk');assert.equal(b.h,0);assert.equal(b.crossed,0);assert.equal(b.found.length,0);
   assert.ok((b.z-edge(d,-turn*dir))*turn*dir>1&&b.plant>0)
 }
});
test('Diagonal and straight launches cannot sneak past either wall or auto-target a tree beyond a hollow',()=>{
 for(const d of T.dens)for(const dir of angles)for(const hold of [1,84])for(const x of [-2.34,0,2.34])for(const tilt of [-.89,0,.89]){
   const s=start(d,dir,.36,x);
   assert.ok(T.prepare(s));tick(s,dir,tilt,hold);T.release(s,silent);
   for(let j=0;j<155;j++){
     tick(s);
     if(s.z>d.z&&s.z<d.end)assert.ok(s.mode==='den'||s.mode==='roof')
   }
   assert.ok(['den','roof'].includes(s.mode))
 }
 const s=at(2);assert.ok(!T.pointTo(s,T.trees[0],silent));
 const d=T.dens[0];
 assert.ok(T.pointTo(s,{kind:'roof',den:0,x:0,z:d.z},silent));assert.equal(s.mode,'roof')
});

test('Precise screen targets and continuous 3D landings at every selectable height on both sides of all 16 trees',()=>{
 for(const t of T.trees)for(const azimuth of [0,Math.PI])for(const k of [0,1,2]){
   for(const [w,h] of phones){
     const s=mount(t,k,azimuth),f=camera(s,w/h),items=targets(s,f,w,h,[]);
     const labels=items.filter(o=>o.item.kind==='landing'&&o.label);
     assert.equal(labels.length,k+1);
     for(const l of labels){
       assert.equal(hit(items,l.x,l.y).item,l.item);
       assert.ok(l.x>15&&l.x<w-15&&l.y>h*.17&&l.y<h*.74)
     }
   }
   for(let j=0;j<=k;j++){
     const s=mount(t,k,azimuth);assert.ok(T.jumpTo(s,j,silent));
     let previous=pose(s).origin;
     while(s.mode==='swing'){
       tick(s,0,0,2);const p=pose(s).origin;
       assert.ok(distance(previous,p)<.36);previous=p
     }
     assert.ok(distance(previous,limb(T.partner(t),j))<1e-5)
   }
 }
});

test('The complete 3D course, articulated animal and live camera use finite indexed geometry',()=>{
 let parts=0;
 function validate(m){
   assert.ok(m.n&&m.count&&m.count%3===0);
   assert.ok(m.vertices().every(Number.isFinite));
   assert.ok(m.triangles().every(i=>i<m.n))
 }
 forest(({m})=>{validate(m);parts++});assert.ok(parts>=24);
 const m=new Mesh();
 for(const s of [T.create(),at(5),at(78),at(6,0,{mode:'roof'}),at(18),at(50,0,{side:1}),at(120),mount(T.trees[0],2)]){
   let prev=null;
   if(s.tree)T.jumpTo(s,0,silent);
   for(let j=0;j<28;j++){
     tick(s,1,0,8);
     const f=prev=camera(s,390/844,prev,1/15);
     const q=project(f,f.hero,390,844);
     assert.ok(q&&q.x>0&&q.x<390&&q.y>0&&q.y<844);
     assert.ok(f.vp.every(Number.isFinite));
     for(const a of [f.body.x,f.body.y,f.body.z])assert.ok(Math.abs(1-dot(a,a))<.0001);
     if(j%7===1){moving(m.clear(),s,f,j%2===0);validate(m)}
   }
 }
});

test('The WebGL adapter binds the forest and hearth textures and draws indexed 3D geometry with a depth buffer',()=>{
 let depth=false,draws=0,images=0;
 const gl=new Proxy({
   DEPTH_TEST:2929,enable:k=>{depth=k===2929},texImage2D(){images++},
   drawElements:(kind,n)=>{assert.ok(n>0&&n%3===0);draws++}
 },{get:(o,k)=>o[k]??(()=>true)});
 const render=renderer(gl,textures),s=T.create(),f=camera(s,.5),m=new Mesh();
 moving(m,s,f);render(f,m);
 assert.ok(depth);assert.equal(images,textures.length);assert.ok(textures.includes('./assets/reviere.webp'));assert.ok(draws>4)
});

test('The actual level entry mounts the WebGL canvas behind the touch surface and loads only local 3D textures',async t=>{
 const requests=[],glCalls=[],rendered=[],handlers={};
 const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),fillText:text=>rendered.push(text)},
   {get:(o,k)=>o[k]??silent});
 const gl=new Proxy({drawElements:(...args)=>glCalls.push(args)},{get:(o,k)=>o[k]??(()=>true)});
 const layers=[];
 const game={getContext:()=>ctx,before:el=>layers.push(el),click:()=>stage.dataset.state='pause'};
 const stage={dataset:{state:'play'}};
 const surface={getContext:name=>name==='webgl2'?gl:null,setAttribute:silent,addEventListener:(k,cb)=>handlers[k]=cb};
 class Texture{set src(path){requests.push(path);this.onload()}}
 const env={document:{createElement:()=>surface,getElementById:name=>name==='stage'?stage:game},
   Image:Texture,portraitView:{width:390,height:844},devicePixelRatio:2,matchMedia:()=>({matches:false})};
 for(const [name,value] of Object.entries(env)){
   const old=Object.getOwnPropertyDescriptor(globalThis,name);
   Object.defineProperty(globalThis,name,{value,configurable:true});
   t.after(()=>{if(old)Object.defineProperty(globalThis,name,old);else delete globalThis[name]})
 }
 const {Scene}=await import('../dist/forest3d.js?test');
 Scene.reset();await Scene.ready;
 assert.deepEqual(requests,levelTextures);assert.equal(stage.dataset.spatial,'true');
 // V34 loads the valley panorama, but not the closed trails' border atlas.
 assert.equal(requests.length,12);
 assert.equal(requests[10],'./assets/fell-v41.webp');
 assert.equal(requests.at(-1),'./assets/reviere.webp');
 assert.ok(!requests.includes('./assets/waldrand.webp'));
 assert.deepEqual(layers,[surface]);
 const s=T.create();
 Scene.draw(s,0);
 assert.ok(rendered.includes('Aufs Dach')&&rendered.includes('Hinein'));
 assert.equal(surface.height,game.height);assert.equal(surface.width,game.width);
 const crisp=game.width;
 for(let j=0;j<90;j++)Scene.frameTime(.054);
 Scene.draw(s,0);
 assert.ok(surface.width<crisp);
 assert.equal(game.width,crisp,'The aiming layer keeps its initial resolution');
 for(let j=0;j<1300;j++)Scene.frameTime(.016);
 Scene.draw(s,0);assert.equal(surface.width,crisp);
 assert.ok(glCalls.length>3);
 const f=camera(s,390/844);
 for(const a of targets(s,f,390,844,[]).filter(o=>o.label)){
   assert.equal(Scene.pick(a.x,a.y).kind,a.item.kind)
 }
 const notifications=[],calls=glCalls.length;
 Scene.onRecovery(status=>notifications.push(status));
 handlers.webglcontextlost({preventDefault:silent});assert.equal(stage.dataset.state,'pause');
 assert.ok(Scene.recovering);Scene.draw(s,0);
 assert.equal(glCalls.length,calls);
 await handlers.webglcontextrestored();
 assert.equal(Scene.recovering,false);
 assert.deepEqual(notifications,['lost','ready']);
 tick(s,1,0,50);Scene.frameTime(.0167);Scene.draw(s,s.time);
 assert.ok(Scene.progress>95);
 const inside=T.visitor(s);
 const before=glCalls.length;
 Scene.draw(inside,0);
 assert.equal(glCalls.length-before,3,'Only the nest, the live rig and its cached coat are drawn');
 const anchor=targets(s,camera(s,.46),390,844,[]).find(o=>o.label==='Hinein');
 assert.equal(Scene.pick(anchor.x,anchor.y)?.kind,'sammy','The resident replaces the outdoor doorway target');
 inside.nap=.01;Scene.draw(inside,0);
 assert.equal(Scene.pick(anchor.x,anchor.y),undefined,'A nap blocks taps on the resident');
 inside.time=.7;inside.sleep=.61;Scene.draw(inside,.7);
 Scene.draw(s,0);
 assert.ok(glCalls.length-before>6,'The forest returns without a reload')
});

test('The starting long jump reaches the first roof and the sprint camera covers an entire loop including the pond',()=>{
 const first=T.create();assert.ok(T.prepare(first));tick(first,1,0,85);
 assert.ok(T.plan(first).roof);T.release(first,silent);tick(first,0,0,115);
 assert.equal(first.mode,'roof');assert.ok(T.deck(first)>2.3);
 for(const side of [-1,1]){
   const s=T.create();s.album.items=1023;
   let frame,selected=false;
   for(let j=0;j<11000&&s.status==='play';j++){
     if(!selected&&T.choice(s)){T.select(s,true,silent);selected=true}
     T.step(s,1/120,{z:1,x:T.forkAhead(s)>0?side*.46:0,sprint:true},silent);
     if(j%4)continue;
     frame=camera(s,320/740,frame,1/30);
     const p=project(frame,frame.hero,320,740);
     assert.ok(p.x>40&&p.x<280&&p.y>80&&p.y<588)
   }
   assert.equal(s.status,'won');assert.ok(s.passed);assert.equal(s.crossed,3)
 }
});
