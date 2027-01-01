import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {practicePose} from '../design/range-pose.mjs';
import {sammy} from '../dist/animal.js';
import {Mesh,X,U,distance} from '../dist/mesh.js';
import * as T from '../dist/trail.js';
import {frames,sheets,width,height} from '../dist/practice.js';
import {shotPose,animate,cue,stow,frameNumber} from '../dist/practice-motion.js';
import {openRange,targets,newRound} from '../dist/zwille.js';
import {release,revision} from '../design/release.mjs';

test('The belt, paws and nut stay on the same articulated rig from draw to recoil',()=>{
 const mesh=new Mesh(68000),marks=new Float32Array(27),s=T.create();
 Object.assign(s,{openingPose:0,poise:1,time:1.55});
 const body={origin:[0,0,0],tree:0,air:0,angle:0,load:0,scale:1,arcTime:-1,pivot:0,x:X,y:U,z:[0,0,-1]};
 const snaps=new Map();
 for(const t of [0,8,16,29,35,41,52,62,64,65,66,76]){
   const p=s.practice=practicePose(t);
   sammy(mesh.clear(),s,body,true,marks);
   assert.ok(mesh.n<70000);
   for(const j of [-1,1]){
     assert.ok(distance(p.hands[j].at,marks.subarray(j<0?18:24))<.00001);
     assert.ok(distance(p.hands[j].at,p.hands[j].elbow)<.33)
   }
   if(t>=8)assert.ok(distance(p.hands[-1].at,p.grip)<.012);
   if(t>=35&&t<=62)assert.ok(distance(p.hands[1].at,p.acorn)<.07);
   snaps.set(t,p)
 }
 assert.ok(distance(snaps.get(0).holder,snaps.get(0).grip)<.06);
 assert.ok(distance(snaps.get(16).holder,snaps.get(16).grip)>.18);
 assert.ok(snaps.get(35).open>.95&&snaps.get(52).open===0);
 assert.ok(distance(snaps.get(35).pocket,snaps.get(35).acorn)<.001);
 assert.ok(snaps.get(41).acorn[1]-snaps.get(35).acorn[1]>.09);
 assert.ok(snaps.get(52).camera.yaw!==snaps.get(35).camera.yaw);
 const extension=t=>distance(snaps.get(t).grip,snaps.get(t).acorn);
 assert.ok(extension(62)>extension(52)+.08);
 assert.ok(extension(64)<extension(62)-.05);
 assert.ok(snaps.get(65).sway[2]>snaps.get(62).sway[2]+.07);
 assert.ok(distance(snaps.get(76).grip,snaps.get(29).grip)<.001)
});
test('Every reachable gesture has a complete cell and an in-bounds projectile anchor',()=>{
 const used=new Set();
 for(let side=-4;side<=4;side++)for(let n=0;n<=76;n++){
   const index=frameNumber(n,side/4),[page,x,y,u,v]=frames[index];used.add(index);
   assert.ok(sheets[page]);assert.ok(x>0&&x+width<=4*(width+4)&&y>0&&y+height<=4*(height+4));
   assert.ok(u>0&&v>0&&u<width&&v<height)
 }
 assert.equal(used.size,frames.length)
});
test('A tap during preparation is queued once, the shot follows the pull, then the fork is stowed',()=>{
 for(const rate of [15,30,60,120])for(const calm of [true,false]){
   const p=shotPose(calm),events=[];
   let aim={x:.2,y:.32};
   assert.ok(cue(p));assert.ok(!cue(p));
   for(let i=0;i<8*rate;i++){
     const event=animate(p,1/rate,aim);
     if(event)events.push(event);
     if(event==='launch'){assert.equal(Math.floor(p.t),65);aim=null}
   }
   assert.deepEqual(events,['draw','pocket','taut','launch','belt']);
   assert.equal(p.phase,'stored');assert.equal(p.t,0);
   animate(p,.016,{x:.5,y:.15});assert.equal(p.phase,'prepare')
 }
});
test('Aiming can be cancelled and reholstered without releasing an acorn',()=>{
 const p=shotPose();
 for(let i=0;i<160;i++)animate(p,1/60,{x:.7,y:.3});
 assert.equal(p.t,62);
 for(let i=0;i<30;i++)animate(p,1/60,null);
 assert.equal(p.t,52);
 stow(p);for(let i=0;i<80;i++)assert.notEqual(animate(p,1/60,null),'launch');
 assert.equal(p.phase,'stored')
});
function rangeFixture(t,{calm=false,failed=false,w=390,h=640}={}){
 const noop=()=>{},pages=[],sounds=[],cues=[],paints=[];
 const ctx=new Proxy({createLinearGradient:()=>({addColorStop:noop}),drawImage:(img,...a)=>paints.push([img.src,...a])},{get:(o,k)=>o[k]??noop});
 const canvas={getContext:()=>ctx,getBoundingClientRect:()=>({width:w,height:h,left:4,top:14}),focus:noop,setPointerCapture:noop};
 const nodes={rangeCanvas:canvas},$=id=>nodes[id]??={focus:noop};
 globalThis.window={devicePixelRatio:1.5};
 globalThis.Image=class{
   set src(v){this.name=v;pages.push(this)}
   get src(){return this.name}
 };
 t.after(()=>{delete globalThis.Image;delete globalThis.window});
 let closed=false;
 const range=openRange($,calm,v=>sounds.push(v),()=>closed=true,v=>cues.push(v));
 const frame=n=>{for(let i=0;i<n;i++)range.tick(1/60)};
 const point=(x,y)=>({clientX:4+x*w,clientY:14+y*h,pointerId:1,button:0,preventDefault:noop});
 const click=i=>{
   const target=targets(newRound(calm),w,h)[i],e=point(target.x/w,target.y/h);
   canvas.onpointerdown(e);canvas.onpointerup(e)
 };
 const load=()=>{for(const image of pages)failed?image.onerror():image.onload()};
 const key=code=>range.key({code,target:canvas,preventDefault:noop});
 return {canvas,range,frame,$,pages,sounds,cues,paints,click,load,key,point,get closed(){return closed}}
}
test('Real range input supports an early tap, follow-up, arrows, repeat round, and animated exit',t=>{
 const a=rangeFixture(t);
 a.frame(1);a.click(0);a.load();a.frame(149);
 assert.deepEqual(a.sounds,[null,true]);assert.equal(a.pages.length,sheets.length);
 assert.ok(a.paints.length>100);assert.ok(a.cues.includes('pocket'));
 a.click(1);a.frame(130);
 assert.deepEqual(a.sounds,[null,true,null,true]);
 a.key('ArrowRight');a.key('Space');a.frame(260);
 assert.equal(a.$('rangeScore').textContent,'3 von 3 getroffen · 3 Schüsse');
 assert.ok(!a.$('replayRange').hidden);assert.equal(a.cues.at(-1),'belt');
 a.$('replayRange').onclick();a.frame(120);
 assert.equal(a.$('rangeScore').textContent,'0 von 3 getroffen · 0 Schüsse');
 const e=a.point(.4,.1);
 a.canvas.onpointerdown(e);a.canvas.onpointermove(a.point(.82,.34));a.frame(25);a.canvas.onpointercancel(e);
 a.range.close();assert.ok(!a.closed);a.frame(90);assert.ok(a.closed);
 assert.equal(a.sounds.length,6);assert.equal(a.canvas.onpointerup,null)
});
test('Failed images leave the practice playable and reduced motion can exit immediately',t=>{
 const a=rangeFixture(t,{failed:true,calm:true,w:320,h:375});
 a.click(1);a.load();a.frame(40);assert.deepEqual(a.sounds,[null,true]);
 a.range.close();assert.ok(a.closed)
});
test('The V33 client has distinct URLs for the controller, all imports, styles and worker',async()=>{
 const html=await readFile(new URL('../dist/index.html',import.meta.url),'utf8');
 const {imports}=JSON.parse(html.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]);
 for(const [path,to] of Object.entries(imports))assert.equal(to,path+revision);
 for(const name of ['game','trail','atlas-controls','field-map','animal','scene','practice','zwille'])
   assert.equal(imports['./'+name+'.js'],'./'+name+'.js'+revision);
 for(const [,url] of html.matchAll(/(?:src|href)="([^"]+\.(?:css|js|webmanifest)[^"]*)"/g))assert.ok(url.endsWith(revision));
 for(const [name,expected] of Object.entries(release()))
   assert.equal(await readFile(new URL('../dist/'+name,import.meta.url),'utf8'),expected)
});
