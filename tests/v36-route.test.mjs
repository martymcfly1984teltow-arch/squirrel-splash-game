import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import * as V from '../dist/valley.js';
import * as Guide from '../dist/valley-guide.js';
import {encode,decode} from '../dist/backup.js';

const quiet=()=>{};
function valley(z,flags=32){
 const s=T.journey(T.create(),1);
 s.z=z;s.album.valley=flags;V.enter(s);
 return s
}
function drive(s,frames,z=0,x=0,emit=quiet){
 for(let f=0;f<frames;f++)T.navigate(s,1/120,{x,z},emit)
}
function reload(s){
 return T.create(decode(encode(T.snapshot(s),s.album,false,false)).checkpoint)
}

test('V36 · One pull turns in the valley, persists while saving, and mirrors the lateral stick',()=>{
 const s=valley(9);
 let turns=0;
 const note=k=>{if(k==='turnAround')turns++};
 drive(s,1,-1,0,note);
 const restored=reload(s);
 assert.equal(T.heading(restored),-1);
 drive(restored,120,1,.3);assert.ok(restored.z<8&&restored.x<0);
 drive(s,41,-1,0,note);drive(s,42);drive(s,120,1,0,note);
 assert.equal(turns,1);assert.ok(s.z>5.7&&s.z<6);
 drive(s,120,-1,0,note);assert.equal(turns,2);assert.ok(s.z>7)
});

test('V36 · Turning once and pushing forward crosses the wall, both pools and the vine on the return trip',()=>{
 const s=valley(168),events=[];
 const emit=k=>events.push(k);
 drive(s,1,-1,0,emit);drive(s,12);
 let water=false,wall=false;
 for(let f=0;f<120*90&&s.z>0;f++){
   if(s.z===75&&s.valley.swing==null)V.act(s,emit);
   drive(s,1,1,0,emit);
   wall||=s.valley.climbing;water||=s.valley.swim;
   assert.equal(T.heading(s),-1)
 }
 assert.ok(wall&&water);assert.equal(s.z,0);
 assert.equal(events.filter(k=>k==='turnAround').length,1);
 assert.equal(events.filter(k=>k==='jump').length,1);
 const climber=valley(137);
 drive(climber,120,-1);assert.ok(climber.z<136);
 drive(climber,20);drive(climber,240,1);assert.ok(climber.z>137);
 drive(climber,7*120,-1);assert.ok(climber.z<132);
 drive(climber,8);const foot=climber.z;
 drive(climber,120,1);assert.ok(climber.z<foot-1)
});

test('V36 · The gate remains available while building and boarding, including at the automatic stop',()=>{
 const s=valley(118,47); // bridge, plan, two logs and vines
 assert.equal(V.pathChoice(s),null);
 assert.ok(!V.usePath(s,quiet));
 for(let i=0;i<480&&s.z<122;i++)drive(s,1,1);
 assert.ok(s.z>=122&&s.wait>0);
 assert.equal(V.point(s).id,'built');
 assert.equal(V.pathChoice(s).name,'Tor öffnen');
 assert.ok(V.act(s,quiet));assert.equal(V.point(s).id,'board');
 assert.equal(V.pathChoice(s).id,'secret');
 T.action(s,'drop',quiet);
 assert.ok(s.secret&&V.status(s).secret&&V.status(s).built);
 assert.equal(V.pathChoice(s).name,'Hauptweg');
 assert.equal(V.point(s).id,'board');
 const restored=reload(s);assert.ok(restored.secret);
 assert.ok(V.usePath(s,quiet)&&!s.secret);
 assert.ok(V.usePath(s,quiet)&&s.secret);
 drive(s,480,1);assert.ok(s.album.gems&s.region.finds[4].bit);
 assert.equal(V.pathChoice(s),null);
 assert.ok(V.act(restored,quiet));
 assert.equal(V.pathChoice(restored),null);assert.ok(!V.usePath(restored,quiet));
 assert.ok(!restored.secret)
});

test('V36 · A forward input sails away from each dock. Reduced motion keeps the deck level',()=>{
 for(const z of [13,34.2,106,122]){
   const s=valley(z,63);s.gentle=true;
   assert.ok(V.act(s,quiet));drive(s,120);
   const from=s.z,h=V.bodyOffset(s);
   assert.ok(s.valley.raft);
   drive(s,120,1);assert.ok(s.valley.raft);
   assert.ok((s.z-from)*(z===13||z===106?1:-1)>2);
   assert.equal(V.bodyOffset(s),h);
   const ring=T.courtyard(s);
   assert.ok(ring.gentle&&T.backToRun(ring).gentle)
 }
});

test('V36 · The map and HUD give relative directions without revealing the raft recipe prematurely',()=>{
 const s=valley(104);
 assert.doesNotMatch(Guide.journal(s),/Treibholz|Ranken/);
 V.act(s,quiet);
 assert.equal(Guide.valleyHint(s),'↑ 1,6 m · Treibholz');
 assert.match(Guide.journal(s),/105,6 m<\/b><span>↑ 1,6 m/);
 assert.match(Guide.raftCard(s),/112,8 m<\/b><span>↑ 8,8 m/);
 s.z=112.8;V.act(s,quiet);
 assert.equal(Guide.routeHint(s),'↑ 4,2 m · Treibholz');
 s.z=117;V.act(s,quiet);
 assert.equal(Guide.routeHint(s),'↓ 11 m · Treibholz');
 s.pathDir=-1;
 assert.equal(Guide.routeHint(s),'↑ 11 m · Treibholz');
 s.z=105.6;V.act(s,quiet);
 assert.equal(Guide.routeHint(s),'↓ 16 m · Werkbank')
});

test('V36 · The last pebble is reached via the correct entrance, even from the summit',()=>{
 const s=valley(168,63);
 s.album.gems=s.region.finds.slice(0,4).reduce((mask,p)=>mask|p.bit,0);
 assert.match(Guide.valleyHint(s),/^↓ 47 m · Tor/);
 assert.match(Guide.journal(s),/129 m<\/b><span>↓ 47 m zum Tor/);
 s.z=122;V.usePath(s,quiet);
 assert.equal(Guide.routeHint(s),'↑ 7 m · Kiesel 5');
 s.z=168;s.secret=false;s.pathDir=-1;
 assert.match(Guide.routeHint(s),/^↑ 31 m · Geheimweg/);
 s.z=137;V.enter(s);assert.ok(V.usePath(s,quiet));
 assert.equal(Guide.routeHint(s),'↓ 8 m · Kiesel 5');
 s.z=129;s.x=.95;V.enter(s,{secret:true});
 assert.equal(Guide.routeHint(s),'→ 1 m · Kiesel 5');
 s.album.gems|=s.region.finds[4].bit;
 assert.equal(Guide.routeHint(s),'')
});

test('V36 · Day four names the old oak and awards the three acorns only there',()=>{
 const s=valley(167.9);s.album.day=4;
 const task=()=>T.dayTask(s.album),emit=k=>T.recordTask(s.album,k);
 assert.match(task().title,/alten Eiche.*12 m/);
 drive(s,100,1,0,emit);assert.equal(s.z,168);assert.equal(task().count,0);
 const oak=T.oakClimb(s);
 drive(oak,120*9,1,0,emit);
 assert.equal(oak.alt,12);assert.equal(task().count,1);
 assert.equal(s.album.pantry,3);assert.equal(emit('lookout'),false);
 assert.equal(s.album.pantry,3)
});
