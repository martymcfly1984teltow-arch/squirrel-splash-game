import * as FallenArt from '../dist/windfall-canvas.js';
import {chopPose} from '../dist/windfall.js';
import * as WaterArt from '../dist/water-art.js';
import * as LimbArt from '../dist/limb-art.js';
import * as FlowerArt from '../dist/verge.js';
import * as OakDetail from '../dist/oak-canvas.js';
import * as Photos from '../dist/photos.js';
import {test} from 'node:test';
import * as Atlas from '../dist/field-guide.js';
import * as Valley from '../dist/valley.js';
import * as Guide from '../dist/valley-guide.js';
import {revision} from '../design/release.mjs';
import assert from 'node:assert/strict';
import {readFile,stat} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {jumpGuide,runGuide} from '../dist/jump-guide.js';
import {digIcon} from '../dist/badges.js';
import {mapView} from '../dist/map.js';
import * as Backup from '../dist/backup.js';
import * as Controls from '../dist/controls.js';
import * as Lens from '../dist/bough.js';
import * as Glade from '../dist/glade.js';
import * as Habitat from '../dist/habitat.js';
import * as Walks from '../dist/paths-canvas.js';
import * as Trail from '../dist/trail.js';
import * as Zwille from '../dist/zwille.js';
import * as Water from '../dist/water.js';
import {createForestProgress} from '../dist/progress.js';

const root=new URL('../dist/',import.meta.url);
const file=name=>readFile(new URL(name,root),'utf8');
const storage=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}};
function trial(save){
 const s=Trail.create(save),events=[];
 const emit=k=>events.push(k);
 function run(seconds,x=0,z=0,hold=false,sprint=false){
   for(let i=0;i<Math.round(seconds*120);i++)Trail.step(s,1/120,{x,z,hold,sprint},emit)
 }
 const act=(key='act')=>Trail.action(s,key,emit);
 return {s,run,act,events};
}
const at=(z,x=0,side=0)=>({v:1,realm:'wild',length:Trail.LENGTH,x,z,side,found:[]});
test('All 384 locomotion poses and 22 sequences of 32 frames fit in their texture pages',async()=>{
 const {sheets,frames}=await import('../dist/atlas.js');
 assert.equal(frames.length,384+22*32);
 for(const [name] of sheets)assert.ok((await stat(new URL(name,root))).size>0);
 for(const [id,x,y,w,h,dx,dy] of frames){
   const [,W,H]=sheets[id];
   assert.ok(w>0&&h>0&&x>0&&y>0&&x+w<=W&&y+h<=H);
   assert.ok(dx>-240&&dy>-224&&dx+w<240&&dy+h<224)
 }
});


test('Only Level 0 remains. Existing saves are isolated',async()=>{
 const html=await file('index.html');
 assert.ok(html.includes('<title>Sammy Waldlauf V'+revision.slice(3)+'</title>'));
 assert.doesNotMatch(html,/level[123]|id="(?:pace|duck|skills|groom|toMap)"|\.\.\//);
 for(const id of ['drop','leap','branch','power','model'])assert.match(html,new RegExp('id="'+id+'"'));
 for(const name of ['assets/abendlicht.webp','props.webp','woodland.webp','dens.webp','sammy.js','water.wav','canopy.webp','brook.webp','bark.webp','cascade.webp']){
   assert.ok((await stat(new URL(name,root))).size>0,name)
 }
 const mem=storage(),campaign=createForestProgress(mem);
 const sample=at(18);
 mem.setItem('wald66.wilde-pfade',JSON.stringify(sample));assert.equal(Trail.load(mem),null);
 const done={status:'won',found:[0,1,2,3,4,5,6,7],z:Trail.LENGTH,round:true};
 assert.ok(!campaign.complete(0,done));assert.ok(!campaign.complete(3,{...done,realm:'wild'}));
 assert.ok(!campaign.complete(0,{...done,realm:'wild'}));
 mem.setItem('squirrel-splash-waldlauf-level0-v2','won');
 assert.equal(createForestProgress(mem).isDone(0),false);
 for(const items of [511,1022,2047,-1,'1023',undefined])
   assert.ok(!campaign.complete(0,{...done,realm:'wild',album:{items}}));
 done.album={items:1023};
 assert.ok(campaign.complete(0,{...done,realm:'wild'}));
 assert.ok(createForestProgress(mem).isDone(0));
 assert.equal(campaign.canStart(2),false);assert.equal(campaign.complete(2,{...done,realm:'wild'}),false);
 assert.equal(mem.getItem('wald66.wilde-pfade'),JSON.stringify(sample));
});

test('Switch between a stroll, a run and a sprint, then sit, groom, crouch or cancel',()=>{
 const {s,run,act,events}=trial(at(Trail.station(94)));
 run(5);assert.equal(s.z,Trail.station(94));
 act('pace');assert.equal(s.paceId,2);act('pace');assert.equal(s.paceId,0);
 run(.72,0,1);assert.ok(Math.abs(s.speed-1.24)<.01&&s.creep>.9);
 act('pace');run(.72,0,1);assert.ok(Math.abs(s.speed-2.78)<.01);
 run(.72,0,1,false,true);assert.ok(Math.abs(s.speed-5.25)<.01&&s.rapid>.9);
 run(.4);const z=s.z;
 act('groom');run(.89);assert.ok(s.groom>1);assert.equal(s.z,z);assert.equal(s.rest,1);
 run(2);assert.equal(s.groom,0);assert.equal(s.z,z);
 act('groom');run(.65);run(.12,0,-1);assert.equal(s.groom,0);
 act('duck');run(.4);act('groom');assert.ok(s.duck&&s.crouch===1&&!s.groom);
 run(.7,0,1,false,true);assert.ok(s.speed<1.2);
 act('duck');run(.3);assert.equal(s.crouch,0);assert.equal(events.filter(x=>x==='groom').length,2)
});

test('Launch momentum, charge and steering predict the actual landing exactly',()=>{
 const ranges=[];
 for(const [runup,hold] of [[0,0],[0,.4],[0,.9],[1,.9]]){
   const {s,run}=trial(at(Trail.station(94)));if(runup)run(.54,0,1,false,true);
   const from=s.z;assert.ok(Trail.prepare(s));run(hold,0,1);
   assert.equal(s.z,from);assert.equal(s.speed,0);
   const b=Trail.plan(s);ranges.push(b.range);Trail.release(s,()=>{});
   run(b.duration*.5);assert.ok(s.h>b.lift*.99);
   run(.9);assert.equal(s.h,0);assert.equal(s.bound,null);
   assert.ok(Math.abs(s.z-b.toZ)<1e-8);assert.ok(Math.abs(s.x-b.toX)<1e-8)
 }
 for(let i=1;i<ranges.length;i++)assert.ok(ranges[i]>ranges[i-1]+.55);
 const {s,run}=trial(at(2));Trail.prepare(s);run(1,1,0);const b=Trail.plan(s);
 assert.ok(b.toX>2&&b.toX<2.36);assert.equal(b.toZ,2);
 Trail.cancelCharge(s);run(.5);assert.equal(s.x,0);assert.equal(s.h,0);
 const edge=trial(at(Trail.FORK-.36));Trail.prepare(edge.s);edge.run(1);
 Trail.release(edge.s,()=>{});edge.run(1);assert.ok(edge.s.z<Trail.FORK);
 edge.run(.6,-.4,1);assert.ok(edge.s.z>Trail.FORK&&edge.s.side===-1&&edge.s.speed>0)
});

test('Walk into either end in stride, return to the entrance, duck or reload inside',()=>{
 for(const d of Trail.dens)for(const dir of [1,-1]){
   const z=(dir>0?d.z:d.end)-dir*1.65;
   const opts={...at(z,d.x),yaw:dir===1?0:Math.PI};
   const w=trial(opts);w.run(.78,0,dir);
   assert.equal(w.s.mode,'den');assert.ok(!w.s.duck);
   w.act('duck');assert.ok(w.s.duck&&w.s.crawl);
   w.run(.87,0,-dir);assert.equal(w.s.mode,'walk');assert.equal(w.s.crossed,0);
   const t=trial({...opts,x:0});
   assert.equal(Trail.mouth(t.s,1.86)?.d,d);
   t.act('act');t.run(3.2,0,dir);assert.equal(t.s.mode,'den');assert.equal(t.s.den.id,d.id);
   const mid=Trail.snapshot(t.s),resume=trial(mid);
   assert.equal(resume.s.mode,'den');assert.equal(resume.s.denDir,dir);
   for(let j=0;j<120*(1+(d.end-d.z)/1.22)&&resume.s.mode==='den';j++)resume.run(1/120,0,dir);
   assert.equal(resume.s.mode,'walk');assert.equal(resume.s.duck,false);
   assert.equal(resume.s.crossed,1<<d.id);
   const secret=Trail.finds.find(o=>o.den===d.id).id;
   assert.ok(resume.s.found.includes(secret));
   const replay=trial({...mid,found:[secret]});replay.run(4,0,dir);
   assert.equal(replay.s.found.filter(x=>x===secret).length,1);
   assert.ok(!replay.events.includes('secret'))
 }
});

test('The former cross-trail logs have walkable lanes and ground acorns in both directions',()=>{
 for(const o of Trail.finds.slice(24,27))for(const dir of [1,-1]){
   const {s,run,events}=trial({...at(o.z-1.54*dir,o.x,o.side),yaw:dir>0?0:Math.PI});
   assert.equal(o.kind,'nut');
   run(1,0,dir);
   assert.ok((s.z-o.z)*dir>.59&&s.found.includes(o.id));
   assert.equal(events.filter(e=>e==='nut').length,1);
   assert.ok(!events.includes('hop')&&!events.includes('jump'));
   assert.equal(s.bound,null);assert.equal(s.h,0)
 }
});

test('Sixteen trees, three takeoff heights, all sides of each trunk, return jumps and direct descent',()=>{
 const times=new Set();
 for(const t of Trail.trees)for(const band of [0,1,2]){
   const alt=Trail.branchHeight(t,band);
   const {s,act,run}=trial({...at(t.z,t.x,t.side),tree:t.id,alt,mode:band===2?'top':'climb',band});
   if(s.perched){run(Math.ceil(Trail.limbLength(t,band)*t.chord/t.span*120/2.72)/120,0,-1);assert.ok(s.inset>0)}
   run(3.6,1);assert.ok(Math.abs(Trail.delta(s.azimuth,0))<1e-6);assert.equal(s.alt,alt);
   run(1.8,-1);assert.ok(Trail.farSide(s));assert.equal(s.alt,alt);
   if(band!==2)assert.equal(Trail.rung(s),band);
   act(band===2?'jump':'branch');times.add(s.duration);run(.3);assert.equal(s.mode,'swing');
   assert.equal(Trail.create(Trail.snapshot(s)).tree.id,t.id);
   run(s.launch+s.duration-.29);assert.equal(s.mode,'top');assert.equal(s.tree,Trail.partner(t));
   assert.equal(s.alt,Trail.branchHeight(s.tree,band));assert.ok(s.perched&&s.landed);
   const mid=trial(Trail.snapshot(s));assert.equal(mid.s.mode,'top');assert.equal(mid.s.band,band);
   mid.act('jump');mid.run(1.6);assert.equal(mid.s.tree,t);assert.equal(mid.s.found.length,band===2?1:0);
   act('act');run(5.2+Trail.limbLength(s.tree,band)*s.tree.chord/s.tree.span/2.72+1);assert.equal(s.mode,'walk');assert.equal(Trail.near(s)?.id,Trail.partner(t).id)
 }
 assert.equal(new Set([...times].map(t=>t.toFixed(5))).size,24)
});

test('Once all ten treasures are home, the peaceful loop is completable at all speeds on both paths with no special moves',()=>{
 for(const paceId of [0,1,2])for(const side of [-1,1]){
   const {s,run,act}=trial({...at(0),paceId,album:{items:1023}});
   run((Trail.FORK-4)/Trail.speeds[paceId],0,1);
   for(let j=0;j<1300&&!s.side;j++)run(1/120,Trail.forkAhead(s)?side*.42:0,1);
   assert.equal(s.side,side);assert.ok(s.speed>0);
   run((Trail.LENGTH-Trail.FORK)/Trail.speeds[paceId]+5,0,1);
   assert.ok(Trail.won(s));assert.equal(s.found.length,17);assert.equal(s.crossed,3)
 }
});

test('Controller responds to the new gestures and keys, cancels held jumps and completes Level 0',async()=>{
 const mem=storage(),routes=[],controller=(await file('game.js')).replace(/^import .*$/gm,'');
 mem.setItem('sammy-waldlauf.sound','off');mem.setItem('wald61.best','93');
 async function boot({link='',reduced=true,menu=false,ready=Promise.resolve(),fisherVisible=false}={}){
   let raf,s,clock=5;
   const pads=[],stirs=[],portraitView={left:0,blocked:false};
   const handlers={},nodes={},addEventListener=(k,cb)=>handlers[k]=cb;
   const el=id=>nodes[id]??={id,hidden:false,style:{},dataset:{},children:[],classList:{toggle(){}},focus(){},setAttribute(){},setPointerCapture(){},getBoundingClientRect:()=>({left:0,top:0,width:100,height:100}),querySelector(){return this},getContext:()=>({clearRect(){},drawImage(){},save(){},restore(){},beginPath(){},lineTo(){},closePath(){},fill(){},stroke(){},fillText(){}})};
   const Scene={ready,fisherVisible,draw:v=>s=v,emit(){},reset(){},atBranch:(x,y)=>x===90&&y===35,atLog:(x,y)=>x===70&&y===42,
      pick:x=>x===260?{kind:'wildlife',id:'kingfisher',species:'kingfisher',z:Trail.WATER+5.65,x:1.72}:
        x===97?{kind:'nest'}:x===348?{kind:'landing',band:2,rail:true}:x===66?{kind:'sammy'}:x===62?{kind:'landing',band:0}:x===65?{kind:'hammer'}:x===77?Trail.trees[0]:x===45?Glade.meadows[0]:x===57?{kind:'height',band:1}:null,
      stir:o=>{if(o.kind!=='meadow')return false;stirs.push(o);return true}
   };
   el('stage').dataset.spatial='true';
   runInNewContext(controller,{Trail,Zwille,Backup,Atlas,Valley,Guide,Photos,...Controls,Scene,navigator:{getGamepads:()=>pads},innerWidth:100,innerHeight:216,createForestProgress,forestStorage:()=>mem,matchMedia:q=>({matches:!q.includes('reduced-motion')||reduced}),
     document:{getElementById:el,addEventListener},window:{addEventListener,portraitView},requestAnimationFrame:cb=>raf=cb,history:{replaceState(){}},location:{hash:link,pathname:'/',search:'',replace:p=>routes.push(p)}});
   await Promise.resolve();
   const frames=(n,hz=60)=>{for(let i=0;i<n;i++)raf(clock+=1000/hz)};
   const press=(code,on=true)=>handlers[on?'keydown':'keyup']({code,preventDefault(){},target:{}});
   const touch=(id,x,y,pid=1)=>el(id).onpointerdown({button:0,currentTarget:el(id),pointerId:pid,clientX:x,clientY:y,preventDefault(){}});
   const lift=(id,pid=1)=>el(id).onpointerup({pointerId:pid});
   if(!menu&&!link){el('stage').dataset.spatial='false';el('help').onclick();el('resume').onclick()}
   frames(3);
   return {get s(){return s},Scene,el,frames,press,touch,lift,handlers,pads,stirs,portraitView}
 }

 // One continuous thumb movement covers all three speeds in both directions.
 // Check the real input handler, especially the area beyond the knob travel.
 for(const device of ['stick','game','pad','keys']){
   mem.setItem(Trail.SAVE,JSON.stringify(at(150)));
   const a=await boot(),pad={mapping:'standard',connected:true,index:0,buttons:[],axes:[0,0]};
   if(device==='pad')a.pads.push(pad);
   if(device==='stick')a.touch('stick',50,50);
   if(device==='game')a.touch('game',22,112);
   if(device==='keys')a.press('ArrowUp');
   for(const k of [0,1,2,1,0]){
     if(device==='keys'){
       for(let n=0;n<3&&a.s.paceId!==k;n++){a.press('KeyR');a.press('KeyR',false)}
     }else if(device==='pad')pad.axes[1]=-[.56,.76,1][k];
     else{
       const free=device==='game',dead=free?8:29*.086;
       const length=dead+[.5,1.08,1.7][k]*(29-dead);
       a.el(device).onpointermove({pointerId:1,clientX:free?22:50,clientY:(free?112:50)-length})
     }
     a.frames(40);
     assert.ok(Math.abs(a.s.speed-Trail.speeds[k])<.01,`${device} ${k} · ${a.s.speed}`);
     assert.equal(a.el('paceReadout').textContent,Trail.paces[k]);
     assert.equal(a.el('stick').dataset.pace,['walk','run','sprint'][k])
   }
   if(device==='keys')a.press('ArrowUp',false);
   else if(device==='pad')pad.axes[1]=0;
   else a.lift(device);
   a.frames(18);
   assert.equal(a.s.speed,0);assert.equal(a.el('stick').dataset.pace,'');
   mem.removeItem(Trail.SAVE);mem.removeItem(Trail.NEST)
 }
 // The side fork stays on this trunk until an actual landing is chosen.
 for(const device of ['touch','keyboard','pad']){
   const t=Trail.trees[0];
   mem.setItem(Trail.SAVE,JSON.stringify({...at(t.z,t.x,t.side),tree:t.id,mode:'top',band:0,alt:4}));
   const a=await boot();
   assert.equal(a.el('detour').hidden,false);
   if(device==='touch'){a.touch('detour');a.lift('detour')}
   if(device==='keyboard'){a.press('KeyN');a.press('KeyN',false)}
   if(device==='pad'){
     const buttons=[];buttons[10]={pressed:true};
     a.pads.push({connected:true,mapping:'standard',index:0,buttons,axes:[0,0]});
     a.frames(4);buttons[10].pressed=false
   }
   a.frames(250);
   assert.equal(a.s.tree,Trail.spurAt(t));assert.equal(a.s.band,1);
   assert.equal(a.el('detourText').textContent,'Waldacht');
   a.press('Space');a.press('ArrowUp');a.frames(24);
   assert.equal(a.s.aimBand,2);a.press('ArrowUp',false);a.press('Space',false);
   a.frames(225);assert.equal(a.s.tree,Trail.partner(Trail.spurAt(t)));
   assert.equal(a.s.alt,5.5);assert.ok(a.s.landed);
   mem.removeItem(Trail.SAVE);mem.removeItem(Trail.NEST)
 }
 // A short press continues the circuit only on release.
 {
   const t=Trail.circuit[0];
   mem.setItem(Trail.SAVE,JSON.stringify({...at(t.z,t.x,t.side),tree:t.id,mode:'top',band:0,alt:4}));
   const a=await boot();
   assert.equal(a.el('onward').hidden,false);
   a.touch('onward');a.frames(12);assert.ok(Trail.canContinue(a.s));a.lift('onward');a.frames(196);
   assert.equal(a.s.tree.id,Trail.circuit[1].id);
   a.press('KeyV');a.frames(9);assert.ok(Trail.canContinue(a.s));a.press('KeyV',false);a.frames(18);
   assert.ok(a.s.relay);
   assert.equal(a.el('what').textContent,'Stopp');
   a.frames(420);
   assert.equal(a.s.tree.id,Trail.circuit[2].id);
   assert.ok(a.s.landed&&!a.el('onward').hidden);
   assert.match(a.el('hint').textContent,/Waldacht 2 \/ 16/);
   assert.match(a.el('hint').textContent,/halten zum Seitenwechsel/);
   const pad={connected:true,mapping:'standard',index:0,buttons:[null,{pressed:true}],axes:[0,0]};
   a.pads.push(pad);a.frames(7);assert.ok(Trail.canContinue(a.s));pad.buttons[1].pressed=false;a.frames(435);
   assert.equal(a.s.tree.id,Trail.circuit[3].id);
   a.touch('drop');a.lift('drop');a.frames(220);
   assert.equal(a.s.mode,'walk');
   assert.ok(a.el('onward').hidden);
   mem.removeItem(Trail.SAVE);mem.removeItem(Trail.NEST)
 }
 // After 400 ms stop on the other side of the same trunk. Holding
 // through the entire turn and releasing there must not add a jump.
 for(const device of ['touch','keyboard','pad']){
   const t=Trail.circuit[0];
   mem.setItem(Trail.SAVE,JSON.stringify({...at(t.z,t.x,t.side),tree:t.id,mode:'top',band:0,alt:4}));
   const a=await boot(),button={pressed:true};
   if(device==='touch'){
     for(const cancel of ['onpointercancel','onlostpointercapture']){
       a.touch('onward');a.frames(8);a.el('onward')[cancel]({pointerId:1});
       a.lift('onward');a.frames(27);assert.ok(Trail.canContinue(a.s))
     }
     a.touch('onward')
   }else if(device==='keyboard'){
     a.press('KeyV');a.frames(10);a.el('pause').onclick();a.el('resume').onclick();
     a.frames(28);a.press('KeyV',false);assert.ok(Trail.canContinue(a.s));
     a.press('KeyV')
   }else a.pads.push({connected:true,mapping:'standard',index:0,buttons:[null,button],axes:[0,0]});
   a.frames(23);assert.ok(Trail.canContinue(a.s));
   a.frames(1);assert.ok(a.s.relay?.stop,device);
   a.frames(240);
   assert.equal(a.s.tree,Trail.oppositeLimb(t));assert.ok(Trail.canContinue(a.s));
   if(device==='touch')a.lift('onward');
   else if(device==='keyboard')a.press('KeyV',false);
   else button.pressed=false;
   a.frames(60);
   assert.equal(a.s.tree,Trail.oppositeLimb(t));assert.ok(Trail.canContinue(a.s));
   mem.removeItem(Trail.SAVE);mem.removeItem(Trail.NEST)
 }
 // At the last fork coming home, the upward stick and the grab button
 // both reach the same underside. The button then changes in place.
 {
   const t=Trail.trees[7];
   for(const byStick of [false,true]){
     mem.setItem(Trail.SAVE,JSON.stringify({...at(t.z,t.x,t.side),tree:t.id,mode:'climb',alt:7.1,azimuth:.72}));
     const a=await boot();
     assert.equal(a.el('grasp').hidden,false);
     assert.equal(a.el('graspText').textContent,'Festhalten');
     if(byStick){a.touch('stick',50,1);a.frames(7);a.lift('stick')}
     else{a.touch('grasp');a.lift('grasp')}
     assert.ok(a.s.hook);
     a.frames(100);
     assert.equal(Math.abs(a.s.wrap),Math.PI);
     assert.equal(a.el('grasp').hidden,false);
     assert.equal(a.el('graspText').textContent,'Auf den Ast');
     assert.equal(a.el('what').textContent,'Absteigen');
     assert.equal(a.el('leapText').textContent,'Springen');
     const here=a.s.inset;
     a.touch('stick',50,4);a.frames(24);a.lift('stick');a.frames(10);
     assert.ok(a.s.inset<here-.22&&Math.abs(a.s.wrap)===Math.PI);
     const stop=a.s.inset;
     if(byStick){a.press('KeyG');a.press('KeyG',false)}
     else{a.touch('grasp');a.lift('grasp')}
     a.frames(72);
     assert.ok(!a.s.wrap&&a.s.inset===stop&&a.el('grasp').hidden);
     a.touch('leap');a.lift('leap');a.frames(12);
     assert.equal(a.s.mode,'swing');
     mem.removeItem(Trail.SAVE);mem.removeItem(Trail.NEST)
   }
 }
 // The real pointer handlers must switch from search to the axe, remember
 // the cut, and still let the same player jump after re-opening the game.
 {
   mem.setItem(Trail.SAVE,JSON.stringify({...at(Trail.LOG.cut-.55,-1.34),axe:true}));
   const a=await boot();
   assert.equal(a.el('what').textContent,'Aufsteigen');
   a.touch('act');a.lift('act');a.frames(28);
   assert.equal(a.el('what').textContent,'Holz hacken');
   a.touch('act');a.lift('act');a.frames(100);
   assert.equal(a.s.album.timberCount,1);
   const b=await boot();
   assert.equal(b.s.mode,'log');assert.equal(b.el('what').textContent,'Absteigen');
   b.touch('leap');b.lift('leap');b.frames(24);
   assert.equal(b.el('what').textContent,'Stopp');
   b.press('Escape');b.press('Escape',false);b.frames(8);
   assert.equal(b.s.logRun,0);
   b.press('Space');b.press('Space',false);b.frames(342);
   assert.equal(b.s.z,Trail.LOG.landing);assert.equal(b.s.mode,'walk');
   assert.equal(Trail.load(mem).z,Trail.LOG.landing);
   assert.equal(Trail.readNest(mem).timberCount,1);
   mem.removeItem(Trail.SAVE);mem.removeItem(Trail.NEST)
 }
 // At 240 Hz every second refresh reuses an existing simulation tick.
 // Keep the 120 Hz physics and verify that pausing stops submissions.
 {
   const fast=await boot(),start=fast.s.time;
   let draws=0;
   fast.Scene.draw=()=>draws++;
   fast.frames(240,240);
   assert.ok(Math.abs(fast.s.time-start-1)<.009);
   assert.ok(draws>=119&&draws<=121);
   fast.press('KeyP');fast.frames(1,240);
   const held=draws;
   fast.frames(240,240);assert.equal(draws,held)
 }

 // The new right-hand orbit must not steal a left thumb. A cancelled
 // orbit or a visit home must never start the object under that finger.
 const data=(key,value)=>({target:{closest:q=>q==='[data-'+key+']'?{dataset:{[key]:String(value)}}:null}});
 // Open the map, climb the courtyard oak, then use each of the two ways
 // to take the plan. No part should be discoverable before this point.
 for(const keyboard of [false,true]){
   const trip=await boot(),ui=trip.el;
   trip.press('KeyM');trip.press('KeyM',false);
   ui('mapTabs').onclick(data('page',3));
   assert.match(ui('copy').innerHTML,/data-trip="tree"/);
   assert.doesNotMatch(ui('copy').innerHTML,/Holzscheit|Ranken|Harz|Gurthalter/);
   ui('copy').onclick(data('trip','tree'));trip.frames(4);
   assert.ok(trip.s.ascent&&ui('takePlan').hidden);
   trip.press('ArrowUp');trip.frames(344);trip.press('ArrowUp',false);trip.frames(6);
   assert.equal(trip.s.alt,12);assert.ok(!ui('takePlan').hidden);
   assert.equal(Trail.kitFinds(trip.s).length,0);
   if(keyboard){trip.press('KeyZ');trip.press('KeyZ',false)}
   else ui('takePlan').onclick();
   trip.frames(3);
   assert.equal(ui('stage').dataset.state,'blueprint');
   assert.equal(ui('heading').textContent,'Zwille');
   assert.match(ui('copy').innerHTML,/data-pattern="map"/);
   assert.ok(Trail.readNest(mem).plan&&Trail.load(mem).album.plan);
   ui('copy').onclick(data('pattern','map'));trip.frames(2);
   assert.equal(ui('stage').dataset.state,'map');
   assert.match(ui('mapTabs').innerHTML,/data-page="3" aria-pressed="true"/);
   assert.match(ui('copy').innerHTML,/Holzscheit.*Ranken.*Harz.*Gurthalter/);
   ui('copy').onclick(data('pin',10));
   assert.match(ui('copy').innerHTML,/Harz.*8 m.*data-follow="10"/);
   ui('copy').onclick(data('follow',10));trip.frames(4);
   assert.equal(ui('stage').dataset.state,'play');
   assert.ok(!trip.s.homeRun);assert.equal(Trail.mapTarget(trip.s).key,'resin');
   assert.equal(Trail.readNest(mem).marker,'kit2');
   mem.removeItem(Trail.NEST);mem.removeItem(Trail.SAVE)
 }
 {
   const current=Trail.create();current.hammer=true;
   Object.assign(current.album,{delivered:31,built:true,plan:true,kit:15,pantry:12});
   const yard=Trail.workshop(current);mem.setItem(Trail.SAVE,JSON.stringify(Trail.snapshot(yard)));
   mem.setItem(Trail.NEST,JSON.stringify(yard.album));
   const visit=await boot(),ui=visit.el;
   assert.equal(ui('what').textContent,'Zwille bauen');assert.ok(ui('sling').hidden);
   visit.press('KeyE');visit.press('KeyE',false);
   assert.equal(ui('stage').dataset.state,'blueprint');assert.ok(Trail.readNest(mem).sling);
   ui('copy').onclick(data('pattern','shoot'));
   assert.equal(ui('stage').dataset.state,'range');assert.equal(ui('range').hidden,false);
   visit.press('Escape');visit.press('Escape',false);visit.frames(3);
   assert.ok(!ui('sling').hidden);assert.ok(Trail.canShoot(visit.s));
   visit.press('KeyZ');visit.press('KeyZ',false);
   assert.equal(ui('stage').dataset.state,'range');ui('closeRange').onclick();
   assert.equal(ui('stage').dataset.state,'play');assert.equal(Trail.readNest(mem).pantry,12);
   mem.removeItem(Trail.SAVE);mem.removeItem(Trail.NEST)
 }
 const demo=await boot();
 assert.equal(demo.el('score').textContent,'0/10');
 demo.touch('act',0,0);demo.lift('act');demo.frames(3);
 assert.equal(Trail.tracking(demo.s),Trail.curios[0]);
 assert.equal(Trail.readNest(mem).tracked,0);
 Trail.traceItem(demo.s,8);
 demo.touch('act',0,0);demo.lift('act');demo.frames(3);
 assert.equal(Trail.tracking(demo.s),Trail.curios[8]);
 Trail.traceItem(demo.s,8);
 demo.el('stage').dataset.spatial='true';
 Object.assign(demo.portraitView,{width:390,height:844});
 demo.touch('game',334,308,7);
 demo.el('game').onpointermove({clientX:223,clientY:358,pointerId:7});
 demo.frames(101);assert.equal(demo.s.z,0);assert.ok(demo.s.orbit.pan>1);
 demo.touch('stick',50,31,9);demo.frames(19);assert.ok(demo.s.speed>1);
 demo.lift('stick',9);demo.el('game').onpointercancel({pointerId:7});demo.frames(202);
 assert.equal(demo.s.orbit.pan,0);
 const old=demo.s,origin=old.z;
 demo.el('supply').onclick();demo.frames(4);
 assert.equal(demo.s.mode,'nest');assert.equal(demo.el('sheet').hidden,true);
 demo.el('album').onclick();demo.frames(2);
 assert.equal(demo.el('stage').dataset.state,'album');
 demo.el('resume').onclick();demo.el('sleep').onclick();demo.frames(71);
 assert.ok(demo.s.sleep>.8);demo.frames(286);assert.equal(old.album.day,2);
 demo.el('leaveNest').onclick();demo.frames(6);assert.equal(demo.s,old);
 assert.equal(old.z,origin);assert.equal(demo.s.album.day,2);
 demo.el('pause').onclick();demo.el('weather').onclick();demo.el('weather').onclick();
 demo.el('resume').onclick();demo.frames(4);assert.equal(demo.s.sky.rain,1);
 assert.equal(Trail.readNest(mem).day,2);
 const find=id=>demo.el('copy').onclick({target:{closest:q=>q==='[data-find]'?{dataset:{find:String(id)}}:null}});
 demo.el('supply').onclick();demo.frames(3);demo.el('album').onclick();
 assert.match(demo.el('copy').innerHTML,/Spur folgen/);
 find(0);demo.frames(3);assert.equal(demo.s,old);
 assert.equal(Trail.tracking(old),Trail.curios[0]);
 assert.equal(Trail.readNest(mem).tracked,0);
 demo.el('compass').onclick();assert.match(demo.el('copy').innerHTML,/Spur beenden/);
 demo.el('copy').onclick(data('follow',1));
 demo.frames(4);assert.equal(Trail.tracking(old),null);
 demo.el('pause').onclick();demo.el('openMap').onclick();
 assert.match(demo.el('mapTabs').innerHTML,/Schätze.*Eicheln.*Gold.*Bauen.*Wege/);
 demo.el('closeMap').onclick();assert.equal(demo.el('stage').dataset.state,'pause');
 demo.press('KeyM');demo.press('KeyM',false);
 demo.el('mapTabs').onclick(data('page',3));
 demo.el('copy').onclick(data('missing','toggle'));
 demo.el('copy').onclick(data('pin',7));assert.match(demo.el('copy').innerHTML,/Hammer/);
 demo.el('copy').onclick(data('follow',7));demo.frames(3);
 assert.equal(Trail.mapTarget(old),Trail.treasure);
 assert.equal(Trail.readNest(mem).marker,'hammer');
 demo.el('compass').onclick();assert.match(demo.el('copy').innerHTML,/data-follow="7">Spur beenden/);
 demo.el('copy').onclick(data('follow',7));demo.frames(3);
 assert.equal(Trail.mapTarget(old),null);
 old.album.items=9;demo.el('supply').onclick();demo.frames(3);demo.el('album').onclick();find(0);
 demo.frames(3);assert.equal(demo.s.exhibit,Trail.curios[0]);
 const angle=demo.s.turntable;
 demo.touch('game',150,340,19);
 demo.el('game').onpointermove({clientX:240,clientY:312,pointerId:19});
 demo.lift('game',19);demo.frames(4);assert.ok(demo.s.turntable-angle>1);
 demo.el('sleep').onclick();demo.frames(4);
 assert.equal(demo.s.exhibit,Trail.curios[3]);assert.equal(demo.s.nap,0);
 demo.el('leaveNest').onclick();demo.frames(4);assert.equal(demo.s.exhibit,null);
 demo.el('leaveNest').onclick();demo.frames(3);assert.equal(demo.s,old);assert.equal(demo.s.z,origin);
 mem.removeItem(Trail.NEST);mem.removeItem(Trail.SAVE);
 const a=await boot(),{s,el,frames,press,touch,lift,handlers}=a;
 const tap=(id,pid=1)=>{touch(id,2,2,pid);lift(id,pid)};
 const key=k=>{press(k);press(k,false)};
 assert.equal(el('drop').hidden,false);assert.equal(el('dropText').textContent,'Rundweg');
 el('pause').onclick();assert.equal(el('viewOptions').hidden,false);
 el('distance').onclick();el('overlay').onclick();
 assert.equal(el('stage').dataset.quiet,'true');
 assert.equal(el('distance').textContent,'Kamera · Nah');
 el('resume').onclick();frames(24);assert.ok(s.camera>.13);
 assert.equal(s.z,0);
 el('pause').onclick();el('distance').onclick();el('overlay').onclick();el('resume').onclick();frames(32);
 assert.ok(s.camera<-.12);assert.equal(el('stage').dataset.quiet,'false');
 el('pause').onclick();el('distance').onclick();el('resume').onclick();frames(50);
 assert.ok(Math.abs(s.camera)<.01);
 key('KeyR');assert.equal(s.paceId,2);key('KeyR');assert.equal(s.paceId,0);
 key('KeyK');frames(38);assert.ok(s.groom);
 const first=s.gesture.id;
 touch('game',66,51);lift('game');assert.ok(s.groom);assert.notEqual(s.gesture.id,first);
 touch('game',66,51);lift('game');frames(36);assert.ok(s.groom);key('KeyK');
 const stickTap=()=>{touch('stick',50,50);lift('stick')};
 stickTap();frames(6);assert.ok(!s.duck);stickTap();assert.ok(s.duck);assert.equal(el('stick').dataset.low,'true');
 key('KeyC');assert.ok(!s.duck);assert.equal(el('stick').dataset.low,'false');
 press('ShiftLeft');press('ArrowUp');frames(21);press('ArrowUp',false);press('ShiftLeft',false);
 assert.ok(s.speed>5);frames(15);assert.equal(el('what').textContent,'Hinein',JSON.stringify(Trail.snapshot(s)));
 tap('act');touch('stick',50,15);frames(210);assert.equal(s.mode,'den');assert.equal(Trail.reachableTool(s),Trail.axe);
 assert.equal(el('act').hidden,false);assert.equal(el('what').textContent,'Graben');assert.equal(el('buttons').hidden,false);assert.equal(el('leap').disabled,false);
 tap('leap');frames(5);assert.ok(s.vault&&s.h>0);
 frames(265);lift('stick');assert.equal(s.mode,'walk');assert.equal(s.crossed,1);assert.equal(el('act').hidden,false);assert.equal(s.axe,false);
 assert.ok(!el('buttons').hidden);frames(10);
 touch('leap',20,10,3);frames(36);assert.ok(s.charging);assert.match(el('leapText').textContent,/ m$/);
 el('leap').onpointercancel({pointerId:3});frames(2);
 assert.ok(!s.charging&&!s.bound);
 press('Space');frames(20);handlers.blur();assert.ok(!s.charging);
 press('Space',false);el('resume').onclick();frames(2);assert.equal(s.bound,null);
 press('Space');frames(3);press('Space',false);frames(3);assert.ok(s.h>0&&s.bound.range<1.1);frames(42);
 touch('stick',50,16);frames(50);touch('leap',20,10,2);frames(48);
 assert.equal(s.charge,Trail.CHARGE);lift('leap',2);assert.ok(s.bound.range>3,JSON.stringify(s.bound));
 frames(72);lift('stick');assert.ok(!s.bound);
 el('compass').onclick();assert.equal(el('stage').dataset.state,'map');
 el('mapTabs').onclick(data('page',4));
 assert.match(el('copy').innerHTML,/Wegprofil/);assert.match(el('copy').innerHTML,/187,5 m/);
 assert.doesNotMatch(el('copy').innerHTML,/NaN|undefined/);el('resume').onclick();frames(3);
 mem.setItem(Trail.SAVE,JSON.stringify(at(Trail.trees[0].z,-1.23)));
 const c=await boot();
 c.touch('act',0,0);c.lift('act');c.frames(136);assert.equal(c.el('branch').hidden,false);assert.equal(c.s.mode,'top');
 c.touch('leap',1,1);c.lift('leap');c.frames(30);
 const airborne=c.s,moment=airborne.elapsed;
 assert.equal(airborne.mode,'swing');
 c.el('supply').onclick();c.frames(9);assert.equal(c.s.mode,'nest');
 assert.equal(airborne.elapsed,moment);
 c.el('leaveNest').onclick();c.frames(Math.ceil((airborne.launch+airborne.duration-moment)*60)+5);assert.equal(c.s,airborne);assert.equal(c.s.mode,'top');assert.equal(c.s.band,0);
 c.press('KeyJ');c.press('KeyJ',false);c.frames(230);assert.equal(Trail.readyBranch(c.s),1);
 c.press('Space');c.press('Space',false);c.frames(149);assert.equal(c.s.band,1);assert.equal(c.s.tree.id,0);
 c.press('KeyE');c.press('KeyE',false);c.frames(300);assert.equal(c.s.mode,'walk');
 mem.setItem(Trail.SAVE,JSON.stringify(at(Trail.dens[0].end+.1)));
 const gestures=await boot();
 gestures.touch('game',66,51);
 gestures.el('game').onpointermove({clientX:66,clientY:-20,pointerId:1});
 gestures.frames(3);gestures.lift('game');assert.equal(gestures.s.groom,0);
 gestures.touch('game',77,12);
 gestures.el('game').onpointermove({clientX:79,clientY:-58,pointerId:1});
 gestures.frames(21);assert.ok(gestures.s.speed>5);
 gestures.touch('game',45,30,2);gestures.lift('game',2);
 assert.equal(gestures.stirs.length,1);gestures.lift('game');
 gestures.frames(16);assert.ok(!gestures.s.intent);
 gestures.touch('game',77,12);gestures.lift('game');gestures.frames(360);
 assert.equal(gestures.s.mode,'top');assert.equal(gestures.s.tree.id,0);
 gestures.touch('stick',50,17);gestures.touch('game',90,35,3);gestures.lift('game',3);
 gestures.frames(152);assert.equal(gestures.s.tree.id,6);assert.equal(gestures.s.mode,'top');assert.equal(gestures.s.band,0);
 gestures.lift('stick');gestures.frames(4);
 gestures.touch('game',90,35);gestures.lift('game');gestures.frames(145);
 assert.equal(gestures.s.tree.id,0);assert.equal(gestures.s.mode,'top');
 assert.equal(gestures.el('drop').hidden,false);
 gestures.touch('drop',12,10);gestures.lift('drop');gestures.frames(28);
 assert.equal(gestures.s.mode,'drop');assert.equal(gestures.el('drop').hidden,true);
 gestures.touch('stick',50,18);gestures.press('Space');gestures.press('Space',false);
 gestures.el('pause').onclick();gestures.frames(16);const heldHeight=gestures.s.h;
 gestures.frames(42);assert.equal(gestures.s.h,heldHeight);
 gestures.el('resume').onclick();gestures.frames(152);
 assert.equal(gestures.s.mode,'walk');assert.equal(gestures.s.tree,null);
 assert.equal(gestures.s.x,0);assert.equal(gestures.s.h,0);assert.equal(gestures.s.z,Trail.trees[0].z+1.57);
 mem.setItem(Trail.SAVE,JSON.stringify({...at(Trail.trees[0].z,-1.96),tree:0,alt:6,mode:'climb'}));
 const heights=await boot();
 heights.portraitView.left=70;
 heights.touch('game',127,20);heights.lift('game');heights.frames(95);
 assert.equal(heights.s.tree.id,0);assert.equal(heights.s.alt,8);
 assert.equal(heights.s.mode,'top');assert.equal(heights.s.band,1);
 heights.touch('game',160,35);heights.lift('game');heights.frames(133);
 assert.equal(heights.s.tree.id,6);assert.ok(heights.s.x>0&&heights.s.z>11);
 heights.touch('game',132,55);heights.lift('game');heights.frames(158);
 assert.equal(heights.s.tree.id,0);assert.equal(heights.s.alt,4);
 mem.setItem(Trail.SAVE,JSON.stringify({...at(Trail.trees[0].z,-1.96),mode:'top',tree:0,band:2,alt:12}));
 const sight=await boot();
 Object.assign(sight.portraitView,{width:390,height:844});sight.el('stage').dataset.spatial='true';
 const pointAt=(id,x=348,y=386)=>sight.el('game').onpointermove({clientX:x,clientY:y,pointerId:id});
 sight.touch('game',348,386,4);sight.frames(16);assert.equal(sight.s.aimBand,2);
 pointAt(4,348,476);sight.frames(20);assert.equal(sight.s.aimBand,1);
 pointAt(4,170,476);sight.frames(3);assert.equal(sight.s.aimBand,null);
 sight.lift('game',4);sight.frames(14);assert.equal(sight.s.mode,'top');
 // On a slow device the last swipe may arrive only as pointerup.
 sight.touch('game',348,386,8);sight.frames(19);
 assert.match(sight.el('hint').textContent,/Ziel auf 12 m · \d,\d m weit/);
 sight.el('game').onpointerup({pointerId:8,clientX:157,clientY:550});
 sight.frames(6);assert.equal(sight.s.mode,'top');assert.equal(sight.s.aimBand,null);
 sight.touch('game',348,386,5);sight.frames(24);
 sight.el('game').onpointercancel({pointerId:5});sight.frames(16);
 assert.equal(sight.s.aimBand,null);assert.equal(sight.s.mode,'top');
 sight.touch('game',348,386,6);sight.frames(21);
 sight.el('pause').onclick();sight.el('resume').onclick();sight.lift('game',6);sight.frames(6);
 assert.equal(sight.s.mode,'top');assert.equal(sight.s.aimBand,null);
 sight.touch('game',348,386,7);pointAt(7,348,562);sight.frames(59);
 assert.equal(sight.s.aimBand,0);sight.lift('game',7);sight.frames(209);
 assert.equal(sight.s.tree.id,6);assert.equal(sight.s.alt,4);
 mem.setItem(Trail.SAVE,JSON.stringify({...at(Trail.trees[0].z,-1.96),mode:'top',tree:0,band:2,alt:12}));
 const keyAim=await boot();
 mem.setItem(Trail.SAVE,JSON.stringify(at(Trail.WATER-2)));
 const pond=await boot({reduced:false,fisherVisible:true});
 Object.assign(pond.portraitView,{width:390,height:844});pond.el('stage').dataset.spatial='true';
 pond.frames(60);assert.match(pond.el('hint').textContent,/Eisvogel am Teich/);
 pond.touch('game',260,320);pond.lift('game');pond.frames(4);
 assert.equal(pond.s.startled.id,'kingfisher');assert.ok(pond.s.diveAt>=0);
 assert.equal(pond.el('hint').textContent,'Ein Eisvogel!');
 const time=pond.s.time;pond.el('pause').onclick();pond.frames(32);
 assert.equal(pond.s.time,time);pond.el('resume').onclick();pond.frames(211);
 assert.equal(pond.s.z,Trail.WATER-2);assert.ok(pond.s.time-pond.s.diveAt>Trail.DIVE_LENGTH);
 // On a stone both the character hit target and the keyboard start
 // drinking. Pausing freezes the action. The existing hop still wins.
 mem.setItem(Trail.SAVE,JSON.stringify({...at(Trail.WATER+12.12),mode:'water',bridge:true,waterDir:-1}));
 const sip=await boot({reduced:false});
 sip.frames(15);assert.ok(Trail.canDrink(sip.s));assert.match(sip.el('hint').textContent,/trinken/i);
 sip.touch('game',66,441);sip.lift('game');sip.frames(5);assert.ok(sip.s.drink);
 const sipTime=sip.s.drink.time;
 sip.el('pause').onclick();sip.frames(29);assert.equal(sip.s.drink.time,sipTime);
 sip.el('resume').onclick();sip.frames(247);assert.equal(sip.s.drink,null);
 sip.press('KeyK');sip.press('KeyK',false);sip.frames(4);assert.ok(sip.s.drink);
 sip.touch('leap',340,735);sip.lift('leap');sip.frames(6);
 assert.equal(sip.s.drink,null);assert.ok(sip.s.flight.to<sip.s.flight.from);
 keyAim.press('Digit2');keyAim.press('Digit2',false);keyAim.frames(160);
 assert.equal(keyAim.s.tree.id,6);assert.equal(keyAim.s.alt,8);
 const highStart=async(band=2)=>{
   mem.setItem(Trail.SAVE,JSON.stringify({...at(Trail.trees[0].z,-1.96),mode:'top',tree:0,band,alt:4*(band+1)}));
   const view=await boot();
   Object.assign(view.portraitView,{width:390,height:844,left:70});
   view.el('stage').dataset.spatial='true';
   return view
 };
 {
   const bridge=Trail.trees[5];
   mem.setItem(Trail.SAVE,JSON.stringify({...at(bridge.z,bridge.x,bridge.side),tree:bridge.id,
     mode:'top',alt:12,band:2,inset:Trail.limbLength(bridge,2)}));
   const jog=await boot();
   jog.press('Digit1');jog.press('Digit1',false);jog.frames(22);
   assert.equal(jog.el('stage').dataset.travel,'runup');
   assert.equal(jog.el('what').textContent,'Stopp');
   assert.equal(jog.el('act').disabled,false);
   jog.touch('act',0,0);jog.lift('act');
   const rest=jog.s.inset;
   assert.equal(jog.s.mode,'top');assert.ok(rest>0&&rest<Trail.limbLength(bridge,2));
   assert.equal(Trail.load(mem).inset,rest);
   for(const key of ['Escape','KeyE']){
     jog.press('Digit2');jog.press('Digit2',false);jog.frames(12);
     assert.ok(Trail.runningUp(jog.s));assert.equal(jog.s.toBand,1);
     jog.press(key);jog.press(key,false);jog.frames(5);
     assert.equal(jog.s.mode,'top');assert.equal(jog.el('stage').dataset.travel,'top')
   }
   assert.ok(jog.s.inset<rest);
   const low=await highStart(0);
   low.press('Space');low.frames(18);assert.equal(low.s.aimBand,0);
   low.press('Escape');low.press('Space',false);
   assert.equal(low.s.mode,'top');assert.equal(low.s.aimBand,null)
 }
 const crown=await highStart();
 const aimAt=(x,y)=>crown.el('leap').onpointermove({clientX:x+70,clientY:y,pointerId:51});
 const pressCrown=()=>crown.touch('leap',360,790,51);
 pressCrown();aimAt(340,562);crown.frames(10);
 assert.equal(crown.s.aimBand,0);assert.match(crown.el('hint').textContent,/8 m tiefer/);
 aimAt(340,475);crown.frames(5);assert.equal(crown.s.aimBand,1);
 aimAt(158,480);crown.frames(3);assert.equal(crown.s.aimBand,null);
 crown.lift('leap',51);assert.equal(crown.s.mode,'top');
 pressCrown();aimAt(340,562);crown.el('leap').onlostpointercapture({pointerId:51});
 crown.lift('leap',51);crown.frames(10);assert.equal(crown.s.mode,'top');
 pressCrown();aimAt(340,475);crown.el('pause').onclick();crown.el('resume').onclick();
 crown.lift('leap',51);crown.frames(4);assert.equal(crown.s.mode,'top');
 pressCrown();crown.el('leap').onpointerup({pointerId:51,clientX:418,clientY:562});
 assert.equal(crown.s.toBand,0);crown.frames(180);
 assert.equal(crown.s.tree.id,6);assert.equal(crown.s.alt,4);
 const tapAcross=await highStart();
 tapAcross.touch('leap',365,789);tapAcross.lift('leap');tapAcross.frames(162);
 assert.equal(tapAcross.s.tree.id,6);assert.equal(tapAcross.s.alt,12);
 const lower=await highStart(1);
 lower.press('Space');lower.press('ArrowDown');lower.frames(10);lower.press('ArrowDown',false);
 assert.equal(lower.s.aimBand,0);lower.press('Escape');lower.press('Space',false);
 assert.equal(lower.s.mode,'top');assert.equal(lower.s.aimBand,null);
 lower.press('Space');lower.press('ArrowDown');lower.press('Space',false);lower.frames(158);
 assert.equal(lower.s.tree.id,6);assert.equal(lower.s.alt,4);
 const padView=await highStart(),padAim={connected:true,mapping:'standard',index:0,buttons:[{pressed:true}],axes:[0,0]};
 padView.pads.push(padAim);padView.frames(14);
 padAim.axes[1]=1;padView.frames(21);assert.equal(padView.s.aimBand,1);
 padAim.axes[1]=0;padView.frames(3);padAim.axes[1]=1;padView.frames(8);assert.equal(padView.s.aimBand,0);
 padAim.buttons[0].pressed=false;padView.frames(186);
 assert.equal(padView.s.tree.id,6);assert.equal(padView.s.alt,4);
 padAim.axes[1]=0;padView.frames(3);padAim.axes[1]=1;padView.frames(16);assert.ok(padView.s.inset>0);padView.frames(70);
 assert.ok(padView.s.alt<4);
 mem.setItem(Trail.SAVE,JSON.stringify({...at(Trail.axe.z-1.11,0),mode:'den',den:0,denDir:1}));
 const axeView=await boot();
 axeView.touch('act',44,63);axeView.lift('act');axeView.frames(226);
 assert.ok(axeView.s.axe&&!axeView.s.hammer);
 assert.equal(mem.getItem(Trail.AXE),'found');assert.ok(Trail.load(mem).axe);
 axeView.el('pause').onclick();assert.match(axeView.el('copy').innerHTML,/Kleine Axt/);
 mem.setItem(Trail.SAVE,JSON.stringify({...at(Trail.treasure.z-.69,1.62),mode:'den',den:1,denDir:1}));
 const hidden=await boot();
 hidden.touch('game',65,60);hidden.lift('game');hidden.frames(2);
 assert.ok(!hidden.s.hammer);assert.notEqual(mem.getItem(Trail.HAMMER),'found');
 hidden.frames(54);assert.equal(hidden.s.mode,'digging');hidden.frames(149);
 assert.ok(hidden.s.hammer);assert.equal(mem.getItem(Trail.HAMMER),'found');
 hidden.el('pause').onclick();assert.match(hidden.el('copy').innerHTML,/Kleiner Hammer/);
 assert.match(hidden.el('copy').innerHTML,/Kleine Axt/);
 hidden.el('again').onclick();assert.match(hidden.el('copy').innerHTML,/Hammer/);
 hidden.el('resume').onclick();assert.ok(hidden.s.hammer);assert.equal(mem.getItem(Trail.HAMMER),'found');
 hidden.el('again').onclick();hidden.el('again').onclick();hidden.frames(4);
 assert.equal(hidden.s.z,0);assert.ok(!hidden.s.hammer);assert.deepEqual(hidden.s.found,[]);
 assert.equal(mem.getItem(Trail.HAMMER),null);assert.ok(!Trail.load(mem).hammer);
 assert.equal(mem.getItem(Trail.AXE),null);assert.ok(!Trail.load(mem).axe);
 mem.setItem(Trail.SAVE,JSON.stringify(at(Trail.OVER)));
 const upper=await boot();
 assert.equal(upper.el('dropText').textContent,'Zum Bach');
 upper.press('KeyF');upper.press('KeyF',false);upper.frames(106);
 assert.equal(upper.s.z,Trail.UNDER);assert.equal(upper.s.mode,'walk');
 mem.setItem(Trail.SAVE,JSON.stringify(at(0)));
 const rotation=await boot();
 rotation.touch('stick',50,18);rotation.frames(36);
 rotation.touch('leap',0,0,9);rotation.frames(15);
 assert.ok(rotation.s.charging);
 const zBefore=rotation.s.z;
 rotation.portraitView.blocked=true;rotation.handlers.portraitchange();
 rotation.frames(120);rotation.lift('leap',9);
 assert.equal(rotation.el('stage').dataset.state,'pause');
 assert.ok(!rotation.s.charging&&!rotation.s.bound);
 assert.equal(Trail.load(mem).z,zBefore);
 rotation.el('resume').onclick();rotation.frames(5);
 assert.equal(rotation.s.z,zBefore);
 rotation.portraitView.blocked=false;rotation.handlers.portraitchange();
 rotation.frames(8);assert.equal(rotation.el('stage').dataset.state,'pause');
 rotation.el('resume').onclick();rotation.frames(38);assert.equal(rotation.s.z,zBefore);
 rotation.portraitView.left=310;
 rotation.touch('game',355,30);rotation.lift('game');
 assert.equal(rotation.stirs.length,1);
 // One gesture selects a new forward direction across every input device.
 for(const device of ['stick','keys','pad']){
   mem.setItem(Trail.SAVE,JSON.stringify(at(120)));
   const b=await boot(),pad={mapping:'standard',connected:true,index:0,buttons:[],axes:[0,0]};
   if(device==='pad')b.pads.push(pad);
   const move=dir=>{
     if(device==='pad')pad.axes[1]=-dir;
     else if(device==='stick'){
       if(dir)b.touch('stick',50,50-dir*37);
       else b.lift('stick')
     }else{
       b.press('ArrowDown',dir<0);b.press('KeyW',dir>0)
     }
   };
   move(-1);b.frames(66);
   assert.equal(Trail.heading(b.s),-1,device);
   const back=b.s.z;assert.ok(back<119,device);
   move(0);b.frames(14);move(1);b.frames(44);
   assert.ok(b.s.z<back-.72,device);
   move(0);b.frames(14);move(-1);b.frames(49);
   assert.equal(Trail.heading(b.s),1,device);assert.ok(b.s.vz>1,device)
 }
 for(const [key,side] of [['ArrowLeft',1],['KeyD',-1]]){
   mem.setItem(Trail.SAVE,JSON.stringify({...at(Trail.JOIN),mode:'fork',yaw:Math.PI}));
   const b=await boot();
   assert.equal(b.el('what').textContent,'Pilzpfad');
   assert.equal(b.el('leapText').textContent,'Farnweg');
   b.press(key);b.frames(2);assert.equal(b.s.side,side)
 }
 // A single finger can shorten or steer an already charged jump. Only the
 // owning pointer can release it, including a move coalesced with pointerup.
 mem.setItem(Trail.SAVE,JSON.stringify(at(125)));
 const aim=await boot();
 Object.assign(aim.portraitView,{width:390,height:844});
 const leap=aim.el('leap');
 const slide=(x,y,pointerId=4)=>leap.onpointermove({clientX:x,clientY:y,pointerId});
 const hold=()=>{aim.touch('leap',280,795,4);aim.frames(50)};
 hold();slide(310,665,18);assert.ok(!aim.s.dragAim);
 slide(280,737);aim.frames(12);
 const half=Trail.plan(aim.s);
 assert.ok(half.range>1&&half.range<2&&aim.s.dragAim);
 assert.equal(aim.el('what').textContent,'Abbrechen');
 aim.lift('leap',18);assert.ok(aim.s.charging);
 slide(280,792);aim.frames(3);assert.equal(leap.dataset.drag,'cancel');
 aim.lift('leap',4);aim.frames(3);
 assert.ok(!aim.s.bound&&!aim.s.dragAim&&!aim.s.charging);
 assert.equal(aim.s.z,125);
 hold();slide(280,687);aim.touch('act',260,730,6);aim.lift('act',6);
 aim.lift('leap',4);aim.frames(3);assert.ok(!aim.s.bound&&!aim.s.charging);
 hold();slide(280,688);leap.onlostpointercapture({pointerId:4});
 assert.ok(!aim.s.charging&&!aim.s.dragAim&&!aim.s.bound);
 aim.press('Space');aim.frames(8);aim.press('Escape');aim.press('Space',false);
 assert.equal(aim.el('stage').dataset.state,'play');assert.ok(!aim.s.bound&&!aim.s.charging);
 hold();slide(255,707);aim.frames(10);assert.ok(aim.s.dx<0);
 leap.onpointerup({pointerId:4,clientX:317,clientY:688});
 assert.ok(aim.s.bound?.aimed&&aim.s.bound.toX>0);
 const goal=aim.s.bound.toZ;aim.frames(56);
 assert.ok(Math.abs(aim.s.z-goal)<.00001);
 mem.setItem(Trail.SAVE,JSON.stringify(at(0)));
 const controllerPlayer=await boot(),pad={mapping:'standard',connected:true,index:0,buttons:[],axes:[0,-1]};
 controllerPlayer.pads.push(pad);controllerPlayer.frames(23);assert.ok(controllerPlayer.s.speed>2);
 pad.buttons[0]={pressed:true};controllerPlayer.frames(6);
 pad.buttons[1]={pressed:true};controllerPlayer.frames(2);
 assert.ok(!controllerPlayer.s.charging&&!controllerPlayer.s.bound&&!controllerPlayer.s.duck);
 pad.buttons=[];controllerPlayer.frames(2);
 pad.buttons[0]={pressed:true};controllerPlayer.frames(18);assert.ok(controllerPlayer.s.charging);
 controllerPlayer.pads.length=0;controllerPlayer.frames(2);
 assert.ok(!controllerPlayer.s.bound&&!controllerPlayer.s.charging);assert.equal(controllerPlayer.el('stage').dataset.state,'pause');
 mem.setItem(Trail.SAVE,JSON.stringify(at(0)));
 mem.setItem(Trail.NEST,JSON.stringify({items:1023}));
 const b=await boot();assert.equal(b.el('score').textContent,'10/10');b.press('KeyW');b.frames(Math.ceil(Trail.FORK/Trail.speeds[1]*60)+60);
 assert.ok(b.s.z>Trail.FORK&&b.s.side);b.frames(Math.ceil((Trail.LENGTH-Trail.FORK)/Trail.speeds[1]*60)+90);
 assert.equal(b.el('stage').dataset.state,'won');assert.ok(createForestProgress(mem).isDone(0));
 assert.match(b.el('copy').innerHTML,/Alle zehn Waldschätze/);
 assert.ok(!createForestProgress(mem).isDone(3));assert.equal(mem.getItem(Trail.SAVE),null);
 const winter=Trail.readNest(mem).pantry;
 assert.ok(winter>=8);
 b.el('visit').onclick();b.frames(2);assert.equal(b.s.mode,'nest');
 b.el('leaveNest').onclick();b.frames(3);assert.equal(b.el('stage').dataset.state,'won');
 assert.equal(Trail.readNest(mem).pantry,winter);
 b.el('again').onclick();assert.equal(b.el('stage').dataset.state,'reset');b.el('again').onclick();b.frames(3);assert.equal(b.s.z,0);assert.equal(b.s.found.length,0);
 assert.equal(mem.getItem('wald61.best'),'93');
 b.el('pause').onclick();b.el('backup').onclick();
 assert.equal(b.el('stage').dataset.state,'backup');
 const incoming=Backup.encode(Trail.snapshot(Trail.create(at(18))),Trail.archive({items:5,day:7}),true,false);
 const fileEvent={target:{files:[{size:incoming.length,text:async()=>incoming}]}};
 await b.el('saveFile').onchange(fileEvent);assert.equal(b.el('stage').dataset.state,'restore');
 b.el('resume').onclick();assert.equal(b.el('stage').dataset.state,'backup');
 assert.notEqual(Trail.readNest(mem).day,7);
 await b.el('saveFile').onchange(fileEvent);b.el('restore').onclick();
 assert.equal(Trail.readNest(mem).day,7);assert.equal(Trail.load(mem).z,18);
 b.el('start').onclick();b.frames(3);assert.equal(b.s.z,18);
 b.el('pause').onclick();b.el('home').onclick();assert.equal(b.el('stage').dataset.state,'title');
 assert.deepEqual(routes,[]);
 const before=mem.getItem(Trail.SAVE);
 b.el('stage').dataset.spatial='true';
 b.el('model').onclick();b.frames(3);assert.ok(b.s.portrait);
 b.el('zoomSammy').onclick();b.frames(15);assert.ok(b.s.zoom>.5);
 b.el('zoomSammy').onclick();b.frames(30);assert.ok(b.s.zoom<.1);
 const initial=b.s.turntable;b.press('ArrowRight');assert.ok(b.s.turntable>initial);
 b.touch('game',12,40,2);b.el('game').onpointermove({clientX:49,clientY:40,pointerId:2});b.lift('game',2);
 assert.ok(b.s.turntable>1);assert.equal(b.s.groom,0);
 b.touch('game',66,51,2);b.el('game').onpointermove({clientX:69,clientY:54,pointerId:2});b.lift('game',2);
 b.frames(3);assert.ok(b.s.groom>0);
 const poseId=b.s.gesture.id;
 b.el('sleep').onclick();b.frames(3);assert.ok(b.s.groom>0);assert.notEqual(b.s.gesture.id,poseId);
 b.el('leaveNest').onclick();assert.equal(b.el('stage').dataset.state,'title');
 assert.equal(mem.getItem(Trail.SAVE),before);assert.deepEqual(routes,[]);
 // Direct title entry with reduced motion, then a swipe and tap at the door.
 b.el('menuNest').onclick();b.frames(3);assert.equal(b.s.mode,'nest');assert.equal(b.s.outside,false);
 b.el('porch').onclick();b.frames(2);assert.ok(b.s.outside);
 b.touch('game',53,60,8);b.el('game').onpointermove({clientX:87,clientY:66,pointerId:8});
 b.lift('game',8);assert.ok(b.s.outside&&b.s.outlook<0);
 b.touch('game',53,60,7);b.el('game').onpointermove({clientX:53,clientY:96,pointerId:7});
 b.lift('game',7);assert.ok(b.s.outside);
 b.touch('game',50,40);b.lift('game');b.frames(2);assert.ok(!b.s.outside);
 b.el('leaveNest').onclick();b.frames(3);assert.equal(b.s.z,18);
 b.press('KeyH');b.press('KeyH',false);b.frames(3);assert.equal(b.s.mode,'nest');
 b.press('KeyH');b.press('KeyH',false);b.frames(3);assert.equal(b.s.z,18);
 const way=await boot({link:'#wegweiser',reduced:false});
 assert.match(way.el('copy').innerHTML,/Seitenwege sind noch gesperrt/);
 assert.match(way.el('copy').innerHTML,/data-trip="1".*Wasserfalltal/);
 assert.doesNotMatch(way.el('copy').innerHTML,/data-trip="[023]"|Pilzwald|Winterwald|Baumwipfelwald/);
 way.el('copy').onclick({target:{closest:q=>q==='[data-trip]'?{dataset:{trip:'3'}}:null}});
 way.frames(3);assert.equal(way.el('stage').dataset.state,'way');
 way.el('copy').onclick({target:{closest:q=>q==='[data-trip]'?{dataset:{trip:'forest'}}:null}});
 way.frames(3);assert.equal(way.s.z,18);assert.ok(!way.s.region);
 const direct=await boot({link:'#zuhause',reduced:false});
 assert.ok(direct.s.outside&&direct.s.entering);direct.frames(162);
 assert.equal(direct.s.mode,'nest');assert.ok(!direct.s.outside);assert.equal(direct.s.fade,0);
 direct.el('porch').onclick();direct.frames(160);assert.ok(!direct.s.entering);
 direct.el('sleep').onclick();direct.frames(16);assert.ok(direct.s.entering&&direct.s.turnIn);
 direct.el('sleep').onclick();direct.frames(20);assert.ok(!direct.s.outside);
 direct.el('leaveNest').onclick();direct.frames(3);assert.equal(direct.s.z,18);
 direct.touch('game',97,45);direct.lift('game');direct.frames(2);assert.equal(direct.s.mode,'nest');
 assert.ok(direct.s.entering);direct.el('leaveNest').onclick();direct.frames(2);
 assert.equal(direct.s.z,18);assert.equal(direct.el('veil').style.opacity,'0');
 let release;
 const delayed=await boot({menu:true,ready:new Promise(ok=>release=ok)});
 delayed.el('menuNest').onclick();delayed.frames(2);
 assert.match(delayed.el('start').textContent,/Zuhause lädt/);
 release();await Promise.resolve();delayed.frames(2);assert.equal(delayed.s.mode,'nest');
 // On a device without WebGL, every entrance must also lead to the
 // loop and the forest action must restore the suspended play session.
 mem.removeItem(Trail.SAVE);mem.removeItem(Trail.NEST);
 const shortWalk=await boot({link:'#zuhause',reduced:false});
 shortWalk.frames(169);
 shortWalk.el('sleep').onclick();shortWalk.frames(76);assert.ok(shortWalk.s.nap>1);
 shortWalk.el('leaveNest').onclick();shortWalk.frames(30);assert.ok(shortWalk.s.afterNap&&shortWalk.s.nap);
 shortWalk.frames(361);assert.equal(shortWalk.s.doorRoute.destination,'forest');
 shortWalk.frames(407);assert.ok(!shortWalk.s.homeRun&&shortWalk.s.mode==='walk'&&shortWalk.s.z<1.6);
 shortWalk.el('supply').onclick();shortWalk.frames(112);assert.ok(shortWalk.s.homeRun);
 shortWalk.frames(146);assert.ok(shortWalk.s.entering);
 shortWalk.frames(260);assert.ok(shortWalk.s.mode==='nest'&&!shortWalk.s.outside);
 mem.removeItem(Trail.SAVE);mem.removeItem(Trail.NEST);
 const visit=await boot(),original=visit.s;
 visit.el('supply').onclick();visit.frames(3);assert.equal(visit.el('porch').hidden,false);
 visit.el('porch').onclick();visit.frames(3);
 assert.ok(visit.s.outside&&!visit.el('circuit').hidden);
 visit.el('circuit').onclick();visit.frames(3);
 assert.equal(visit.s.homeRun,original);assert.equal(visit.el('what').textContent,'Zum Wald');
 assert.equal(visit.el('dropText').textContent,'Hinein');
 visit.press('KeyW');visit.frames(218);visit.press('KeyW',false);visit.frames(16);
 assert.ok(visit.s.walk>8);assert.ok(Trail.load(mem).homeWalk);
 visit.press('KeyE');visit.press('KeyE',false);visit.frames(4);
 assert.equal(visit.s,original);assert.ok(!Trail.load(mem).homeWalk);
 visit.touch('drop',15,30);visit.lift('drop');visit.frames(2);
 assert.equal(visit.s.homeRun,original);
 visit.el('waypost').onclick();visit.frames(3);
 assert.match(visit.el('copy').innerHTML,/Eiche erklimmen/);
 const route=id=>visit.el('copy').onclick({target:{closest:query=>query==='[data-trip]'?{dataset:{trip:id}}:null}});
 for(const e of Trail.exits.filter(e=>e.id!==1)){
   route(String(e.id));assert.equal(visit.el('stage').dataset.state,'way')
 }
 route('ring');visit.frames(5);assert.equal(visit.s.homeRun,original);
 for(const gate of Trail.exits){
   const ring=visit.s;
   Object.assign(ring,{z:gate.z,x:-1.77,vx:0,vz:0});visit.frames(4);
   if(gate.id===1){
     assert.ok(!visit.el('drop').hidden);
     visit.press('KeyF');visit.press('KeyF',false);visit.frames(3);
     assert.equal(visit.s.region?.name,'Wasserfalltal');
     visit.press('KeyE');visit.press('KeyE',false);visit.frames(4);
     assert.ok(visit.s.homeRun&&!visit.s.region);
     continue
   }
   assert.ok(visit.el('drop').hidden);
   visit.press('KeyF');visit.press('KeyF',false);visit.frames(2);
   visit.press('KeyA');visit.frames(28);visit.press('KeyA',false);visit.frames(5);
   assert.equal(visit.s,ring);assert.ok(!visit.s.region);assert.equal(visit.s.x,-Trail.HOME_LIMIT)
 }
 visit.press('KeyB');visit.frames(5);
 const frozenTime=visit.s.time;
 visit.touch('game',44,25);visit.el('game').onpointermove({pointerId:1,clientX:104,clientY:7});visit.lift('game');
 visit.el('closer').onclick();visit.frames(72);
 assert.ok(visit.s.photo.yaw!==0&&visit.s.lensZoom>0);assert.equal(visit.s.time,frozenTime);
 visit.press('Escape');visit.frames(4);assert.ok(!visit.s.photo);assert.equal(visit.s.lensZoom,0);
 visit.el('compass').onclick();visit.frames(4);
 visit.el('mapTabs').onclick(data('page',4));
 assert.match(visit.el('copy').innerHTML,/data-trip="1">Wasserfalltal/);
 assert.doesNotMatch(visit.el('copy').innerHTML,/data-trip="[023]"|Pilzwald|Winterwald|Baumwipfelwald/);
 route('0');assert.equal(visit.el('stage').dataset.state,'map');
 route('tree');visit.frames(4);
 visit.press('ArrowUp');visit.frames(344);visit.press('ArrowUp',false);visit.frames(2);
 assert.equal(visit.s.alt,12);
 visit.press('KeyE');visit.press('KeyE',false);visit.frames(3);
 assert.ok(!visit.s.ascent&&visit.s.homeRun===original);
 visit.touch('act',20,10);visit.lift('act');visit.frames(2);
 assert.equal(visit.s,original);
 visit.press('KeyD');visit.frames(90);visit.press('KeyD',false);visit.frames(3);
 assert.equal(visit.s.homeRun,original);

 // Final delivery with the actual on-screen controls. Verify both
 // checkpoints so a refresh between the last two taps is safe.
 const firstPart=Trail.parts[0],book=Trail.archive({delivered:30});
 mem.setItem(Trail.SAVE,JSON.stringify({...at(firstPart.z,firstPart.x),album:book,hammer:true}));
 mem.setItem(Trail.NEST,JSON.stringify(book));
 const build=await boot();
 const act=()=>{build.touch('act',8,8);build.lift('act');build.frames(4)};
 assert.equal(build.el('what').textContent,'Mitnehmen');act();
 assert.equal(Trail.cargo(build.s),firstPart);
 assert.equal(build.el('waypost').hidden,false);
 assert.equal(build.el('waypost').textContent,'Bauplatz');
 build.el('waypost').onclick();build.frames(4);
 assert.equal(build.el('what').textContent,'Ablegen');act();
 assert.equal(Trail.readNest(mem).delivered,31);
 assert.equal(build.el('what').textContent,'Bauen');act();
 assert.ok(build.s.assembly);build.frames(220);
 assert.equal(build.el('stage').dataset.building,'true');
 assert.ok(!Trail.readNest(mem).built);
 build.frames(60*Trail.BUILD_TIME-170);
 assert.equal(Trail.readNest(mem).built,true);
 assert.equal(build.el('stage').dataset.building,'false');
 assert.equal(build.el('what').textContent,'Zum Wald');act();
 assert.equal(build.s.z,firstPart.z);assert.equal(build.s.album.built,true);
 build.el('compass').onclick();build.frames(4);
 build.el('mapTabs').onclick(data('page',4));
 assert.match(build.el('copy').innerHTML,/Zur Werkbank/);
 assert.match(build.el('copy').innerHTML,/Bau noch mal ansehen/);
 build.el('copy').onclick({target:{closest:q=>q==='[data-trip]'?{dataset:{trip:'replay'}}:null}});
 build.frames(230);
 assert.ok(build.s.assembly?.replay&&Trail.readNest(mem).built);
 build.frames(300);
 assert.ok(!build.s.assembly&&build.s.album.built);
 assert.equal(build.el('what').textContent,'Zum Wald');act();
 assert.equal(build.s.z,firstPart.z);
 const again=await boot();
 assert.equal(again.s.album.built,true);assert.equal(Trail.cargo(again.s),null);

 // Use the live map, pocket shortcut and action button, then reload at
 // the basket. Both keys must describe the same batch of acorns.
 const full=Trail.archive({pantry:19});
 mem.setItem(Trail.SAVE,JSON.stringify({...at(63,0,-1),found:[1,3,7],album:full}));
 mem.setItem(Trail.NEST,JSON.stringify(full));
 const trip=await boot();
 assert.equal(trip.el('waypost').textContent,'Zum Korb');
 trip.el('waypost').onclick();trip.frames(4);
 assert.ok(Trail.byBasket(trip.s));assert.equal(trip.el('what').textContent,'Ablegen');
 trip.touch('act',8,8);trip.lift('act');trip.frames(4);
 assert.equal(Trail.readNest(mem).pantry,22);assert.equal(Trail.load(mem).banked,3);
 const saved=await boot();
 assert.equal(Trail.pocket(saved.s),0);assert.equal(saved.s.album.pantry,22);
 assert.equal(saved.el('what').textContent,'Zum Wald');
 saved.press('KeyE');saved.press('KeyE',false);saved.frames(4);
 assert.equal(saved.s.z,63);assert.equal(saved.s.side,-1);
 saved.el('compass').onclick();saved.frames(4);
 saved.el('mapTabs').onclick(data('page',4));
 assert.match(saved.el('copy').innerHTML,/Vorplatz/);assert.match(saved.el('copy').innerHTML,/22 im Korb/);
 const map=saved.el('overview');map.width=720;map.height=342;
 map.onclick({clientX:35,clientY:52});saved.frames(5);
 assert.ok(Trail.nearHomeDoor(saved.s));assert.equal(saved.s.homeRun.z,63);
 saved.el('waypost').onclick();saved.frames(4);
 saved.el('copy').onclick({target:{closest:q=>q==='[data-trip]'?{dataset:{trip:'bench'}}:null}});
 saved.frames(4);assert.ok(Trail.byBench(saved.s));assert.equal(saved.s.album.pantry,22);

 // Direct link, map and the action pad all use the real controller. A
 // previous forest save remains attached throughout the valley visit.
 const valley=await boot({link:'#wasserfalltal'});
 assert.ok(valley.s.valley);assert.equal(valley.s.homeRun.z,63);
 assert.equal(valley.s.album.pantry,22);
 const pressE=()=>{valley.press('KeyE');valley.press('KeyE',false);valley.frames(5)};
 valley.s.z=36;valley.frames(5);assert.equal(valley.el('what').textContent,'Hebel ziehen');
 pressE();valley.frames(70);assert.equal(valley.s.valley.bridge,1);
 valley.s.z=104;valley.frames(5);assert.equal(valley.el('what').textContent,'Truhe öffnen');
 valley.touch('act',8,8);valley.lift('act');valley.frames(3);
 assert.equal(valley.el('stage').dataset.state,'blueprint');
 assert.equal(valley.el('heading').textContent,'Floß');
 assert.match(valley.el('copy').innerHTML,/Treibholz/);
 valley.el('resume').onclick();valley.frames(3);
 valley.el('pause').onclick();
 assert.match(valley.el('copy').innerHTML,/Kristallhöhle · Bachkiesel 0\/5/);
 assert.match(valley.el('copy').innerHTML,/↑ .*Treibholz/);
 assert.doesNotMatch(valley.el('copy').innerHTML,/Folge dem Bach zur Hängebrücke/);
 valley.el('resume').onclick();valley.frames(3);
 for(const z of [105.6,112.8,117,122]){
   valley.s.z=z;valley.frames(6);pressE()
 }
 assert.equal(Valley.status(valley.s).built,true);
 assert.equal(valley.el('what').textContent,'Floß fahren');
 assert.equal(valley.el('drop').hidden,false);
 assert.equal(valley.el('dropText').textContent,'Tor öffnen');
 valley.press('KeyF');valley.press('KeyF',false);valley.frames(5);
 assert.ok(valley.s.secret);assert.equal(valley.el('dropText').textContent,'Hauptweg');
 assert.equal(valley.el('supplyName').textContent,'Bachkiesel');
 valley.el('compass').onclick();valley.frames(4);
 assert.equal(valley.el('atlasTools').hidden,false);
 assert.equal(valley.el('flagGroup').hidden,true);
 const valleyMap=valley.el('overview');
 valleyMap.onclick({clientX:51,clientY:45});
 assert.match(valley.el('copy').innerHTML,/Floß gebaut/);
 assert.match(valley.el('copy').innerHTML,/Geheimweg/);
 valley.el('copy').onclick(data('raft','open'));
 assert.equal(valley.el('heading').textContent,'Floß');
 const againValley=await boot({menu:true});againValley.el('valleyStart').onclick();againValley.frames(5);
 assert.ok(againValley.s.valley);assert.ok(Valley.status(againValley.s).built);
 assert.equal(againValley.s.z,122);assert.equal(againValley.s.homeRun.z,63);
 assert.ok(againValley.s.secret);
 againValley.el('pause').onclick();
 againValley.Scene.recovering=true;
 againValley.el('resume').onclick();againValley.press('Escape');againValley.frames(5);
 assert.equal(againValley.el('stage').dataset.state,'pause');
 againValley.Scene.recovering=false;
 assert.equal(againValley.el('graphics').textContent,'Grafik · Automatisch');
 againValley.el('graphics').onclick();
 assert.equal(againValley.el('graphics').textContent,'Grafik · Energiesparen');
 const repeat=await boot({menu:true});
 assert.equal(repeat.el('graphics').textContent,'Grafik · Energiesparen');
 repeat.el('graphics').onclick();assert.equal(repeat.el('graphics').textContent,'Grafik · Hohe Qualität');
 repeat.el('graphics').onclick();assert.equal(repeat.el('graphics').textContent,'Grafik · Automatisch');
 repeat.el('help').onclick();
 assert.equal(repeat.el('copy').innerHTML.match(/<summary>/g).length,10)
});

test('The shoreline and log are both continuous walking routes, including the opposite bank',()=>{
 for(const control of ['straight','button','stick','late','change'])for(const side of [-1,1]){
   const {s,run,act,events}=trial();
   s.album.items=1023;
   run(6.14,0,1);assert.equal(Trail.choice(s),1);
   if(control==='button')act();
   if(control==='stick')run(.28,.92,1);
   if(control==='change'){act();run(.45,0,1);act()}
   if(control==='late'){
     run(1.95,0,1);assert.ok(s.z>Trail.WATER&&s.z<Trail.WATER+2);
     run(.12,1,1);assert.equal(s.mode,'water');assert.ok(s.flight.side);
     assert.equal(Trail.create(Trail.snapshot(s)).mode,'walk')
   }
   const cross=!['straight','change'].includes(control);
   run(5.15,0,1);assert.equal(s.bridge,cross,control);
   assert.equal(Trail.create(Trail.snapshot(s)).bridge,cross);
   for(let j=0;j<1600&&!s.side;j++)run(1/120,Trail.forkAhead(s)?side*.49:0,1);
   assert.equal(s.side,side);assert.equal(s.passed,cross);
   assert.equal(events.filter(x=>x==='hop').length,cross?Trail.spans.length:0);
   run((Trail.LENGTH-Trail.FORK)/Trail.speeds[s.paceId]+4,0,1);assert.ok(Trail.won(s),control+' / '+side)
 }
});
test('Reverse entrance, turning round on the log and edge steering do not trap Sammy',()=>{
 for(const cross of [false,true]){
   const {s,run,act,events}=trial(at(Trail.MERGE+3.95));
   run(.68,0,-1);assert.equal(Trail.choice(s),-1);
   if(cross)act();
   run(4.8,0,-1);
   assert.equal(s.bridge,cross);
   run(9.4,0,-1);assert.ok(s.z<Trail.WATER);
   if(s.mode==='den'){assert.equal(s.den.id,0);run(4,0,-1)}
   assert.equal(s.mode,'walk');
   assert.equal(events.includes('river'),cross)
 }
 const t=trial(at(Trail.WATER-2,0));
 t.run(2.7,1,0);assert.equal(t.s.mode,'water');assert.ok(t.s.z>Trail.WATER+Trail.LOG_START);
 t.run(.8,0,-1);const middle=t.s.z;t.run(3);
 assert.ok(middle>=Trail.WATER+Trail.LOG_START&&middle<Trail.WATER+Trail.LOG_END);assert.equal(t.s.z,middle);
 t.run(4,0,-1);assert.ok(t.s.z<Trail.WATER)
});

test('Crown and lower branch touch targets track all portrait sizes, new poses use the correct atlas',async()=>{
 const {jumpMotion}=await import('../dist/ground-jump.js');
 const {jumpLens}=await import('../dist/ground-lens.js');
 const {sheets:base,frames:ordinary}=await import('../dist/sammy.js');
 const {sheets:extra,frames:more,clip}=await import('../dist/atlas.js');
 const {sheets:closeSheets,frames:closeFrames,rear}=await import('../dist/jump-poses.js');
 const {sheets:watchSheets,frames:watchFrames}=await import('../dist/idle-poses.js');
 const {sheets:sillSheets,frames:sillFrames}=await import('../dist/threshold.js');
 const {sheets:turnSheets,frames:turnFrames,near:nearFrames,hearth:hearthFrames}=await import('../dist/turn.js');
 const code=(await file('scene.js')).replace(/^import .*$/gm,'').replace('export const Scene','globalThis.Scene');
 const size=new Map([...base,...extra,...closeSheets,...turnSheets,...sillSheets,...watchSheets].map(([name,w,h])=>[name,[w,h]]));
 let rendered=0,poses=0;
 const loaded=[],requested=new Set(),reactionPages=new Set(more.slice(clip.start).map(([id])=>extra[id][0]));
 class Picture{
   set src(v){
     const [path]=v.split('?');
     this.name=path;
     [this.width,this.height]=size.get(path)||[1254,1254];
     this.complete=true;this.naturalWidth=this.width;
     requested.add(path);
     if(reactionPages.has(path)){
       assert.equal(v,path+revision,'Gesture pages must be refreshed with the build');
       loaded.push(path)
     }
     this.onload?.()
   }
 }
 function canvas(){
   const gradient=()=>({addColorStop(){}});
   const context=new Proxy({
     createLinearGradient:gradient,createRadialGradient:gradient,
     drawImage(img,...args){
       assert.ok(img);assert.ok(args.every(Number.isFinite));
       if(img.name?.includes('motion-')||img.name?.startsWith('wild-')||img.name?.startsWith('leap-')||img.name?.startsWith('turn-')||img.name?.startsWith('focus-')){
         if(img.name.startsWith('wild-'))poses++;
         rendered++;
         assert.ok(args[2]>0&&args[3]>0&&args[6]>0&&args[7]>0);
         assert.ok(args[0]+args[2]<=img.width&&args[1]+args[3]<=img.height)
       }
     }
   },{get:(obj,key)=>obj[key]??(()=>{})});
   return {getContext:()=>context}
 }
 const screen=canvas(),map=canvas();
 let resize;
 const env={jumpMotion,jumpLens,...FallenArt,chopPose,...WaterArt,...LimbArt,...FlowerArt,...OakDetail,...Trail,...Water,...Lens,...Glade,...Habitat,...Walks,mapView,jumpGuide,runGuide,digIcon,ordinary,more,base,extra,clip,closeSheets,closeFrames,rear,turnSheets,turnFrames,nearFrames,hearthFrames,sillSheets,sillFrames,watchSheets,watchFrames,Image:Picture,matchMedia:()=>({matches:false}),
   document:{getElementById:id=>id==='game'?screen:map,createElement:canvas},
   innerWidth:960,innerHeight:540,devicePixelRatio:1,addEventListener:(k,cb)=>{if(k==='resize')resize=cb}};
 runInNewContext(code,env);const scene=env.Scene;await scene.ready;
 assert.deepEqual(loaded,[]);
 assert.ok(!requested.has('./assets/waldrand.webp'));
 assert.ok(closeSheets.every(([name])=>!requested.has(name)));
 assert.ok(extra.every(([name])=>!requested.has(name)));
 assert.ok(base.filter(([name])=>requested.has(name)).length<=16);
 // The bark source has been released by this point. Only the baked
 // texture is available for the long deck and the two side crossings.
 for(const z of [Trail.OVER-7,Trail.OVER,Trail.OVER+7,...Trail.LINKS]){
   const f=trial(at(z,0,z<Trail.JOIN?1:0));
   scene.reset();scene.draw(f.s,0);
   f.s.reverse=1;f.s.yaw=Math.PI;scene.draw(f.s,0)
 }
 const awake=Trail.visitor(Trail.create());
 const homeRoute=Trail.aroundHome(Trail.create());
 for(let i=0;i<16;i++){
   homeRoute.z=Trail.HOME_LENGTH*i/16;
   scene.draw(homeRoute,homeRoute.time)
 }
 awake.outside=true;scene.draw(awake,0);awake.outside=false;
 awake.album.items=1023;scene.draw(awake,0);
 for(const item of Trail.curios){
   const slot=Trail.shelf(item,960/540);
   assert.equal(scene.pick(slot.x*960,slot.y*540-18),item)
 }
 awake.album.items=0;
 for(const id of Object.keys(Trail.reactions)){
   awake.groom=Trail.GROOM-.75;awake.gesture={id,side:1};
   poses=0;scene.draw(awake,0);assert.ok(poses>0,id)
 }
 assert.deepEqual(loaded,[...reactionPages]);
 for(const [w,h,dpr] of [[320,568,2],[360,740,2],[390,844,3],[430,932,3],[540,900,1],[768,1024,2]]){
   Object.assign(env,{innerWidth:w,innerHeight:h,devicePixelRatio:dpr});resize();
   const visitor=Trail.visitor(Trail.create());
   visitor.portrait=true;
   for(let j=0;j<64;j++){
     visitor.turntable=j*Trail.TAU/64;visitor.zoom=j%2;
     rendered=0;scene.draw(visitor,0);assert.ok(rendered>0);
     assert.ok([.3,.4,.5,.6,.7].some(k=>scene.pick(w*k,.5*h)?.kind==='sammy'))
   }
   visitor.portrait=false;visitor.zoom=0;
   visitor.album.items=1023;visitor.album.pantry=17;
   scene.reset();scene.draw(visitor,0);
   visitor.veil=.72;visitor.sleep=1;scene.draw(visitor,1);
   assert.equal(scene.pick(40,40),null);
   for(const [save,kind] of [[at(0),'sammy'],[{...at(Trail.treasure.z-.59,1.59),den:1,mode:'den',denDir:1},'hammer'],[at(.18),'meadow'],[at(2.6,.81),'door'],[at(Trail.dens[0].end+.09),'oak'],[at(Trail.WATER+2),'ripple'],
      [{...at(Trail.axe.z-1.11),den:0,mode:'den',denDir:1},'axe'],
      [{...at(Trail.treasure.z-1.24,1.59),den:1,mode:'den',denDir:1},'cap']]){
     const f=trial(save);scene.reset();scene.draw(f.s,0);
     let found;
     for(let y=1;y<h&&!found;y+=8)for(let x=1;x<w&&!found;x+=8){
       const target=scene.pick(x,y);
       if(target?.kind===kind)found=target
     }
     assert.ok(found,kind+' at '+w+' x '+h);
     if(['meadow','cap','ripple'].includes(kind)){
       assert.ok(scene.stir(found));f.run(.23);scene.draw(f.s,.23);
     }
   }
   for(const key of ['duck','groom','pace']){
     const f=trial(at(1.71));
     f.act(key);f.run(.88,0,key==='pace'?1:0);poses=0;scene.draw(f.s,0);assert.ok(poses>0);
     if(key==='duck'){
       f.run(3.2,0,1);assert.equal(f.s.mode,'den');scene.draw(f.s,0);f.run(6,0,1);scene.draw(f.s,0);
     }
   }
   for(const source of [
      ...Trail.levels.map(([alt],band)=>({...at(Trail.trees[0].z,-1.96),tree:0,band,alt,mode:'top'})),
      at(Trail.OVER),at(Trail.OVER+1.5),at(Trail.LINKS[0],0,-1),at(Trail.LINKS[1],0,1)
   ]){
     const f=trial(source);scene.reset();scene.draw(f.s,0);
     let marked=false;
     for(let y=.26*h;y<.76*h&&!marked;y+=6)for(let x=0;x<w&&!marked;x+=6)marked=scene.pick(x,y)?.kind==='down';
     assert.ok(marked,'Downward marker missing at '+w+' x '+h+' '+JSON.stringify(source));
     f.act('drop');const {prep,duration}=f.s.transit;
     for(const dt of [prep*.85,prep*.15+duration*.42,duration*.56,duration*.02+.14,.3]){
       f.run(dt);rendered=0;scene.draw(f.s,f.s.time);assert.ok(rendered)
     }
     assert.equal(f.s.mode,'walk')
   }
   // Select the actual projected tip on either side of the road, in each camera setting.
   const floorLine=Trail.clamp(1-(Math.max(44,h*.059)+2*Math.max(46,h*.0645)+Math.max(14,h*.024)+53)/h,.506,.657);
   for(const t of [Trail.trees[0],Trail.trees[6]])for(const band of [0,1,2])for(const camera of [-.16,0,.177]){
     const f=trial({...at(t.z,t.x),tree:t.id,band,alt:(band+1)*4,mode:'top'});
     f.s.camera=camera;scene.reset();scene.draw(f.s,0);
     const lens=Lens.lens(f.s,w,h,false,floorLine);
     assert.equal(scene.pick(lens.cx,lens.cy-lens.unit*.4)?.kind,'sammy');
     for(let k=0;k<=band;k++){
       const q=lens.project(t.span-Trail.reachFor(Trail.partner(t),k),(k+1)*4);
       const selected=scene.pick(q.x,q.y);
       assert.equal(selected?.kind,'landing',JSON.stringify({w,h,q,band,k,camera,selected}));
       assert.equal(selected.band,k);
       assert.ok(q.y<h*.692&&q.y>h*.25);
       if(k<band){
         const mid=lens.project(t.span-Trail.reachFor(Trail.partner(t),k)*.46,(k+1)*4-.058);
         assert.equal(scene.pick(mid.x,mid.y)?.band,k)
       }
     }
     assert.ok(Trail.aimAt(f.s,0));f.run(.24);scene.draw(f.s,f.s.time);f.s.aimBand=null;
     f.act('groom');f.run(.86);poses=0;scene.draw(f.s,f.s.time);assert.ok(poses>0);
     assert.ok(Trail.jumpTo(f.s,0,()=>{}));
     f.run(.88);scene.draw(f.s,f.s.time);assert.equal(f.s.groom,0);
     assert.equal(Trail.place(f.s),'Ziel · 4 m')
   }
   // Both heights remain separately tappable through the actual canvas
   // hit test at phone and tablet densities, even from the far bank.
   for(const t of [Trail.trees[0],Trail.trees[6]]){
     const f=trial({...at(t.z,t.x),tree:t.id,alt:6,mode:'climb'});
     scene.reset();scene.draw(f.s,0);
     const visible=new Set();
     for(let y=.18*h;y<h*.69;y+=6)for(let x=w*.31;x<w*.69;x+=7){
       const target=scene.pick(x,y);
       if(target?.kind==='height')visible.add(target.band)
     }
     assert.deepEqual([...visible].sort(),[0,1]);
     f.act('next');f.run(1.7);scene.draw(f.s,f.s.time);
     assert.equal(f.s.band,1)
   }
   for(const k of [0,1]){
     const f=trial({...at(Trail.trees[0].z,-1.96),tree:0,alt:Trail.levels[k][0],mode:'climb'});
     scene.draw(f.s,0);
     let aimed=false;
     for(let y=.30*h;y<.67*h&&!aimed;y+=5)for(let x=.62*w;x<w&&!aimed;x+=5)aimed=scene.atBranch(x,y);
     assert.ok(aimed,'Lower branch can be selected at '+w+' x '+h);
     f.act('branch');f.run(.26);scene.draw(f.s,0);
     f.run(.68);scene.draw(f.s,0);
     f.run(f.s.launch+f.s.duration-.93);scene.draw(f.s,0);assert.equal(f.s.tree.id,6);
   }
   for(const t of Trail.trees)for(const azimuth of [0,Math.PI]){
     const a=trial({...at(t.z,t.x,t.side),tree:t.id,alt:12,azimuth});
     a.run(.44);rendered=0;scene.draw(a.s,0);assert.ok(rendered);
     const dir=Math.sign(Trail.partner(t).x-t.x)*(azimuth?-1:1);
     const goal=Lens.lens(a.s,w,h).project(t.span-Trail.reachFor(Trail.partner(t),2),12);
     assert.ok(goal.x>0&&goal.x<w&&goal.y>0&&goal.y<h);
     const offset=goal.x-w/2;assert.equal(Math.sign(offset),dir);
     assert.ok(scene.atBranch(goal.x,goal.y));
     assert.ok(!scene.atBranch(w/2-offset,goal.y));
     a.act('jump');a.run(.59);rendered=0;scene.draw(a.s,0);assert.ok(rendered);
     a.run(1.81);scene.draw(a.s,0);
     assert.ok(scene.atBranch(w/2-offset,goal.y));
     a.act();a.run(.16);scene.draw(a.s,0);
     a.run(1.7);a.run(.53,1,0);rendered=0;scene.draw(a.s,0);assert.ok(rendered);
     assert.ok(!scene.atBranch(w/2+offset,h*.56));
   }
 }
});

test('Angled jumps can land on former log footprints while staying inside the open lane',()=>{
 for(const h of Trail.finds.slice(24,27))for(const dir of [-1,1]){
   let inside=0;
   for(const lead of [.59,.93,1.26,1.76,2.4])
   for(const pressure of [0,.28,.48,.7])for(let n=-18;n<=18;n++){
     const yaw=n/12;
     const s=Trail.create({...at(h.z-lead*dir,h.x,h.side),yaw:dir===1?yaw:Math.PI-yaw});
     Trail.prepare(s);s.charge=pressure;
     const b=Trail.plan(s);
     if(!b.oak&&Math.abs(b.toZ-h.z)<.59&&Math.abs(b.toX-h.x)<1.02)inside++;
     assert.ok(Math.abs(b.toX)<=2.35)
   }
   assert.ok(inside>30)
 }
});

test('The 330 close camera projections have valid texture rectangles, no frame substitution',async()=>{
 const {sheets,frames}=await import('../dist/jump-poses.js');
 assert.equal(frames.length,330);
 for(const [name] of sheets)assert.ok((await stat(new URL(name,root))).size>0);
 for(const [i,x,y,w,h,dx,dy] of frames){
   assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=sheets[i][1]&&y+h<=sheets[i][2]);
   assert.ok(dx>-240&&dy>-224&&dx+w<240&&dy+h<224)
 }
});

test('Tapping a tree from either approach stops at each branch and jumping has one control',()=>{
 for(const t of Trail.trees) {
   const from=t.z-2.95;
   const tunnel=Trail.dens.find(d=>from>d.z&&from<d.end);
   const {s,run,act,events}=trial(at(tunnel?tunnel.end+.02:from,0,t.side));
   assert.ok(Trail.pointTo(s,t,e=>events.push(e)));run(6);
   assert.equal(s.mode,'top');assert.equal(s.tree,t);assert.equal(s.band,0);
   assert.equal(s.perch,1);assert.equal(s.alt,Trail.branchHeight(t,0));
   for(const k of [1,2]){
     act('next');run(3);
     assert.equal(s.band,k);assert.equal(s.perch,1);assert.equal(s.alt,Trail.branchHeight(t,k));
   }
   act('jump');run(s.launch+s.duration+.05);
   assert.equal(s.tree,Trail.partner(t));assert.equal(s.found.filter(i=>Trail.finds[i].kind==='gold').length,1);
   act('act');run(5.8+Trail.limbLength(s.tree,s.band)*s.tree.chord/s.tree.span/2.72);assert.equal(s.mode,'walk')
 }
});

test('Pointed dig, acorn and tunnel approaches work without holding a second button and cancel on steering',()=>{
 for(const d of Trail.dens)for(const dir of [1,-1]){
   const z=dir>0?d.z:d.end;
   const {s,run}=trial(at(z-1.6*dir));
   assert.ok(Trail.pointTo(s,{kind:'door',den:d.id,z,x:d.x},()=>{}));
   run(2+(d.end-d.z)/1.22);assert.ok(s.crossed&(1<<d.id));assert.equal(s.mode,'walk');
   assert.ok(s.found.some(k=>Trail.finds[k].den===d.id));assert.ok(!s.intent&&!s.duck);
 }
 for(const o of Trail.finds.filter(o=>o.kind==='nut'||o.kind==='dig')){
   const start=o.z-2.5;
   const f=trial(at(start,0,o.side));
   if(f.s.mode!=='walk')continue;
   assert.ok(Trail.pointTo(f.s,o,()=>{}));
   f.run(4);assert.ok(f.s.found.includes(o.id),'missing '+o.kind+' at '+o.z);assert.equal(f.s.intent,null)
 }
 const w=trial(at(Trail.dens[0].end+.1));assert.ok(Trail.pointTo(w.s,Trail.trees[0],()=>{}));
 w.run(.32);w.run(.2,1);assert.equal(w.s.intent,null);
 assert.ok(!Trail.pointTo(w.s,Trail.trees[5],()=>{}))
});

test('Branch camera is continuous across the tree swap on all heights, sides and aspect ratios',()=>{
 for(const t of Trail.trees)for(const azimuth of [0,Math.PI])for(const band of [0,1,2]){
   for(const [w,h] of [[320,740],[390,844],[768,1024]]){
     const {s,act}=trial({...at(t.z,t.x,t.side),tree:t.id,alt:Trail.branchHeight(t,band),mode:'top',band,azimuth});
     const before=Lens.lens(s,w,h);
     const target=before.project(t.span-before.reach,Trail.branchHeight(Trail.partner(t),band));
     assert.ok(target.depth>0&&target.x>0&&target.x<w&&target.y>0&&target.y<h);
     assert.ok(target.u<before.unit);
     act('jump');s.elapsed=s.launch;
     const launch=Lens.lens(s,w,h);
     assert.ok(Math.abs(Math.abs(launch.angle)-.95)<.001);
     s.elapsed+=s.duration*.32;
     assert.ok(Math.abs(Lens.lens(s,w,h).angle)>1.4);
     s.elapsed=s.launch+s.duration-1e-8;
     const atEnd=Lens.lens(s,w,h);
     Trail.step(s,1/120,{x:0,z:0},()=>{});
     const planted=Lens.lens(s,w,h);
     for(const key of ['cx','cy','unit','angle','alt','pano'])assert.ok(Math.abs(planted[key]-atEnd[key])<.001,key);
     for(const [pos,y] of [[0,0],[t.span,s.alt],[t.span-Trail.reachFor(s.tree,band),s.alt]]){
       const a=atEnd.project(pos,y),b=planted.project(t.span-pos,y);
       for(const key of ['x','y','u'])assert.ok(Math.abs(a[key]-b[key])<.002,key)
     }
   }
 }
});

test('A held up stick cannot accidentally skip the landing. Down still works immediately.',()=>{
 for(const band of [0,1,2]){
   const f=trial({...at(Trail.trees[0].z,-1.96),tree:0,band,alt:Trail.levels[band][0],mode:'top'});
   f.act('jump');f.run(2.4,0,1);
   assert.equal(f.s.mode,'top');assert.equal(f.s.tree.id,6);
   assert.equal(f.s.alt,Trail.levels[band][1]);
   f.run(.5,0,-1);assert.ok(f.s.inset>0);f.run(.7,0,-1);assert.equal(f.s.mode,'climb');assert.ok(f.s.alt<Trail.levels[band][1]);
   f.run(5,0,-1);assert.ok(!f.s.tree);
 }
});

test('Both mouse and thumb have a dead zone, an analog range and hysteresis on fast running',()=>{
 const t=Controls.thumb;
 assert.equal(t(1,1,38,true,false).x,0);
 assert.ok(t(0,-17,38,true,false).z>0&&t(0,-17,38,true,false).z<.55);
 assert.ok(!t(0,-42,38,false,false).fast);
 assert.ok(t(0,-66,38,false,false).fast&&t(0,-55,38,false,true).fast);
 assert.ok(!t(0,-41,38,false,true).fast);
 const pad={mapping:'standard',connected:true,axes:[.09,-.08],buttons:[]};
 assert.equal(Controls.readPad(pad).x,0);
 pad.buttons=[{pressed:true},null,{pressed:true},null,null,{pressed:true}];pad.axes=[0,-1];
 assert.deepEqual(Controls.readPad(pad).buttons,['jump','act']);
 assert.ok(Controls.readPad(pad).sprint&&Controls.readPad(pad).hold&&Controls.readPad(pad).z===1);
 assert.deepEqual(Controls.readPad(null).buttons,[])
});

test('A butterfly flees when tapped or approached, then settles without retriggering while Sammy waits',()=>{
 const g=Glade.createGlade(),o=Glade.meadows[0],s=Trail.create();
 assert.ok(g.visit(o,s).dt>1);
 s.x=o.x;s.z=o.z;s.speed=4;s.time=.2;
 assert.equal(g.visit(o,s).dt,0);
 s.time=.8;
 const flight=g.visit(o,s);assert.ok(Math.abs(flight.dt-.6)<1e-8);
 assert.ok(Glade.flutter(0,0,s.time,flight,false).y>Glade.flutter(0,0,s.time,{...flight,power:0},false).y+.6);
 s.time=5;assert.ok(g.visit(o,s).dt>4);
 g.wake(o.id,s.time);assert.equal(g.visit(o,s).dt,0);
 const reduced=Glade.flutter(0,0,.2,flight,true);
 assert.deepEqual(reduced,Glade.flutter(0,0,30,flight,true));
 g.reset();s.z=99;assert.ok(g.visit(o,s).dt>1)
});

test('A save from the previous release keeps the same branch and winter stash',async()=>{
 const w={...at(12.75,-1.96),length:Trail.LEGACY_LENGTH,found:[0,1,2],tree:6,band:1,mode:'top',alt:8.06,azimuth:2.33};
 const m=storage();m.setItem(Trail.SAVE,JSON.stringify(w));
 const s=Trail.create(Trail.load(m));assert.equal(s.tree.id,6);assert.equal(s.mode,'top');
 assert.equal(s.alt,8);assert.deepEqual(s.found,[0,1,2])
});

test('Run or leap directly into each end. Jump inside and across each exit without dropping the arc',()=>{
 for(const d of Trail.dens)for(const dir of [1,-1]){
   const enter=dir>0?d.z:d.end,exit=dir>0?d.end:d.z;
   const opts={...at(enter-dir*1.08,d.x),yaw:dir===1?0:Math.PI};
   const f=trial(opts);
   f.act('jump');
   assert.equal(f.s.bound.opening?.d,d);
   f.run(.316,0,dir);
   assert.equal(f.s.mode,'den');assert.ok(f.s.vault&&f.s.h>.07);
   const reloaded=Trail.create(Trail.snapshot(f.s));
   assert.equal(reloaded.mode,'den');assert.ok(!reloaded.vault&&!reloaded.h);
   f.run(.32,0,dir);assert.equal(f.s.vault,null);assert.equal(f.s.h,0);
   f.act('jump');assert.ok(f.s.vault);f.run(.54,0,dir);
   for(let j=0;j<120*(d.end-d.z)/2&&(exit-f.s.z)*dir>.59;j++)f.run(1/120,0,dir);
   assert.equal(f.events.filter(k=>k==='secret').length,1);
   f.act('jump');f.run(.22,0,dir);
   assert.equal(f.s.mode,'walk');assert.ok(f.s.h>0&&f.s.bound);
   assert.equal(f.s.crossed,1<<d.id);
   assert.ok((Trail.create(Trail.snapshot(f.s)).z-exit)*dir>0);
   f.run(.58);assert.equal(f.s.h,0);assert.equal(f.s.bound,null);
   assert.ok((f.s.z-exit)*dir>1);
   assert.equal(f.events.filter(k=>k==='jump').length,3);
   assert.equal(f.events.filter(k=>k==='land').length,3);
   assert.equal(f.events.filter(k=>k==='enter').length,1);
   assert.equal(f.events.filter(k=>k==='exit').length,1);
   const sprint=trial(opts);sprint.run(.51+(d.end-d.z)/(Trail.speeds[2]*.92),0,dir,false,true);
   assert.equal(sprint.s.crossed,1<<d.id);assert.equal(sprint.s.mode,'walk')
 }
});
test('A charged jump from the centre of either approach lands on the roof',()=>{
 for(const d of Trail.dens)for(const dir of [1,-1]){
   const z=(dir>0?d.z:d.end)-dir*1.2;
   const f=trial({...at(z),yaw:dir===1?0:Math.PI});
   Trail.prepare(f.s);f.run(.76,0,dir);Trail.release(f.s,()=>{});
   assert.ok(f.s.vault.roof);f.run(1);
   assert.equal(f.s.mode,'roof');assert.ok(!f.s.crossed);
   assert.ok((f.s.z-z)*dir>2);assert.equal(f.s.den,d);assert.ok(Trail.deck(f.s)>2.3)
 }
});
test('Every marked oak can catch a direct leap or a running approach. Descend on the same trunk.',()=>{
 for(const tree of Trail.trees)for(const leap of [false,true]){
   const x=tree.x-Math.sign(tree.x)*1.24;
   const axis=Math.sign(tree.x);
   const f=trial({...at(tree.z,x,tree.side),yaw:axis*Math.PI*.5});
   if(leap){
     f.act('jump');assert.equal(f.s.bound?.oak,tree);
     f.run(f.s.bound.duration+.01);assert.ok(f.s.alt>.7&&f.s.mode==='climb')
   }else f.run(.266,axis,0);
   assert.equal(f.s.tree,tree);
   assert.equal(f.events.filter(k=>k==='bark').length,1);
   assert.ok(!f.s.bound&&!f.s.h);
   f.run(2.6);assert.equal(f.s.mode,'top');assert.equal(f.s.band,0);
   f.act();f.run(2);assert.equal(f.s.mode,'walk');assert.equal(f.s.tree,null)
 }
});
test('All 2264 ground, climbing and resting frames are on their own pages.',async()=>{
 const {sheets,frames}=await import('../dist/sammy.js');
 assert.equal(frames.length,2264);
 for(const [name] of sheets)assert.ok((await stat(new URL(name,root))).size>0);
 for(const [id,x,y,w,h,dx,dy] of frames){
   const [,W,H]=sheets[id];
   assert.ok(w>0&&h>0&&x>0&&y>0&&x+w<=W&&y+h<=H);
   assert.ok(dx>-240&&dy>-224&&dx+w<240&&dy+h<224)
 }
 assert.ok((await stat(new URL('forest-air.mp3',root))).size>200000)
});
test('First glance and listening pose are interruptible and never change facing, momentum or goals',()=>{
 const f=trial();f.run(2.09);assert.equal(f.s.poise,1);assert.equal(f.s.z,0);
 f.run(.42,0,1);assert.equal(f.s.poise,0);assert.equal(f.s.openingPose,0);
 assert.ok(f.s.z>.84&&f.s.x===0);f.run(2);assert.equal(f.s.poise,1);
 f.act('groom');f.run(.32);assert.ok(!f.s.poise&&f.s.groom);
 f.run(.22,0,-1);assert.equal(f.s.groom,0)
});


test('The right bank is a jump target with a continuous arc and recoverable takeoff',()=>{
 for(const z of [13.66,14.4,15.9].map(Trail.station)){
   const f=trial(at(z,1.52));Trail.prepare(f.s);f.run(.8,0,1);
   const p=Trail.plan(f.s);assert.ok(p.board&&p.toZ>=Trail.WATER+Trail.LOG_START&&p.toZ<=Trail.WATER+Trail.LOG_END);
   Trail.release(f.s,()=>{});
   for(let j=0;j<125&&!f.s.flight;j++)f.run(1/120);
   assert.equal(f.s.mode,'water');assert.ok(f.s.flight?.side);
   const paused=Trail.create(Trail.snapshot(f.s));
   assert.equal(paused.mode,'walk');assert.equal(paused.z,z);
   f.run(.88);assert.equal(f.s.flight,null);assert.equal(f.s.z,p.toZ);
   assert.equal(f.s.h,0);assert.ok(f.events.includes('stone'));
   f.run(7,0,1);assert.ok(f.s.passed)
 }
 const shore=trial(at(Trail.WATER-2));Trail.prepare(shore.s);shore.run(.8,0,1);
 assert.ok(!Trail.plan(shore.s).board)
});
test('Phone artwork has every movement page. All camera options keep the next branch reachable.',async()=>{
 for(const atlas of ['sammy','atlas']){
   const {sheets}=await import('../dist/'+atlas+'.js');
   for(const [name] of sheets){
     const mobile=await stat(new URL(name,root));
     assert.ok(mobile.size>5000&&mobile.size<800000)
   }
 }
 for(const camera of [-.16,0,.177])for(const [w,h] of [[320,734],[768,1024],[412,915],[540,900]]){
   for(const band of [0,1,2])for(const t of Trail.trees){
     const f=trial({...at(t.z,t.x,t.side),tree:t.id,alt:Trail.branchHeight(t,band),mode:'top',band});
     f.s.camera=camera;
     const rig=Lens.lens(f.s,w,h);
     const target=rig.project(t.span-rig.reach,Trail.branchHeight(Trail.partner(t),band));
     assert.ok(target.x>0&&target.x<w&&target.y>0&&target.y<h)
   }
 }
});
