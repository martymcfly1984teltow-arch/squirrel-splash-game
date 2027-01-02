import test from 'node:test';
import assert from 'node:assert/strict';
import {ActorMesh,distance,dot,sub,U,X} from '../dist/mesh.js';
import {sammy,earResponse,stopSniff} from '../dist/animal.js';
import {base,trunkAt,trunkWidth,homeTree} from '../dist/forest.js';
import {lookout} from '../dist/expedition.js';
import {camera} from '../dist/follow.js';
import {mousePose} from '../dist/undergrowth.js';
import * as T from '../dist/trail.js';

const mesh=new ActorMesh(24000);
const flat={origin:[0,0,0],x:X,y:U,z:[0,0,-1],air:0,tree:0,scale:1,angle:0,pivot:0,load:0,arcTime:-1};
const walker=opts=>Object.assign(T.create(),{z:13,openingPose:0},opts);
function joints(s,pose=flat,detail=false){
 const result=new Float32Array(27);
 sammy(mesh.clear(),s,pose,detail,result);
 assert.ok(result.every(Number.isFinite));
 assert.ok(mesh.vertices().every(Number.isFinite));
 return result
}

test('V36 · the near ear swivels before the far ear and both settle',()=>{
 for(const side of [-1,1]){
   const s=walker({heardAt:0,heardSide:side,time:.083});
   assert.ok(earResponse(s,side)>.9);
   assert.ok(earResponse(s,-side)<0);
   s.time=.24;
   assert.ok(earResponse(s,-side)>.38);
   assert.equal(earResponse({...s,gentle:true},side),0);
   s.time=.78;
   assert.equal(earResponse(s,-side),0);
   assert.equal(earResponse(s,side),0)
 }
});

test('V36 · stopping after a run samples the air twice and looks around once',()=>{
 const s=walker({z:24});
 for(let i=0;i<80;i++)T.step(s,1/120,{z:1,x:0},()=>{});
 let sniffs=0,above=false,eyeAt,headAt;
 for(let i=0;i<230;i++){
   T.step(s,1/120,{x:0,z:0},()=>{});
   const a=stopSniff(s);
   if(a.inhale>.55&&!above)sniffs++;
   above=a.inhale>.55;
   if(Math.abs(a.eye)>.5)eyeAt??=i;
   if(Math.abs(a.head)>.5)headAt??=i;
   if(above){
     for(const change of [{gentle:true},{groom:1},{drive:1},{charging:true}])
       assert.equal(stopSniff({...s,...change}).inhale,0)
   }
 }
 assert.equal(sniffs,2);
 assert.ok(eyeAt+6<headAt);
 assert.equal(stopSniff(s).head,0);
 assert.equal(T.snapshot(s).stopAt,undefined)
});

test('V36 · the sprint tip follows through independently while the root stays bound',()=>{
 const s=walker({rapid:1,drive:1});
 const rising=joints({...s,tailTipRate:4}),falling=joints({...s,tailTipRate:-4});
 assert.equal(rising[10],falling[10]);
 assert.ok(rising[13]-falling[13]>.15);
 s.gentle=true;
 assert.deepEqual(joints({...s,tailTipRate:4}),joints({...s,tailTipRate:-4}))
});

test('V36 · the wrists extend in flight and the spine rebounds above planted pads',()=>{
 for(const detail of [false,true]){
   const flight=joints(walker(),{...flat,air:1,arcTime:.49},detail);
   for(const i of [20,26])assert.ok(flight[i]<-.862&&flight[i]>-.9);
   const land=t=>joints(walker({touchTime:t,touchForce:.94}),flat,detail);
   const contact=land(0),front=land(.15),hips=land(.24),settling=land(.37);
   assert.ok(front[4]<contact[4]-.075&&hips[1]<front[1]-.02);
   assert.ok(settling[1]>contact[1]&&settling[4]>contact[4]);
   for(const i of [16,19,22,25])for(const frame of [front,hips,settling])
     assert.ok(Math.abs(frame[i]-contact[i])<.001)
 }
});

test('V36 · a planted forepaw grips the same spot around a bend on both types of oak',()=>{
 for(const dir of [-1,1])for(const oak of [false,true]){
   const t=T.trees[3],root=oak?homeTree.root:base(t);
   const s=oak?T.oakClimb(T.create()):T.create({v:1,realm:'wild',mode:'climb',
     alt:5,tree:t.id,x:t.x,z:t.z,side:t.side,found:[]});
   Object.assign(s,{openingPose:0,poise:0,rise:dir,drive:1,grip:dir===1?0:Math.PI});
   let start;
   for(const gait of [.02,.106,.23,.39,.455]){
     s.gait=gait;s.alt=5+dir*T.GRIP_STRIDE*gait;
     const pose=camera(s,.46).body,foot=joints(s,pose).slice(18,21);
     start??=foot;
     const h=foot[1]-root[1];
     const clearance=oak?dot(sub(foot,lookout(homeTree,h)),homeTree.right):
       distance(foot,trunkAt(t,h))-trunkWidth(h);
     assert.ok(clearance/pose.scale>.028&&clearance/pose.scale<.034);
     assert.ok(distance(start,foot)<.006)
   }
 }
});

test('V36 · the construction cheer stays cosmetic and yields to movement',()=>{
 for(const state of [T.atBasket(T.create()),T.journey(T.create(),1)]){
   const s=Object.assign(state,{cheerAt:0,time:.473,openingPose:0,drive:0});
   const before=structuredClone(s);
   const hop=joints(s);
   assert.ok(hop[16]>.17&&hop[22]>.17&&hop[19]>.8&&hop[25]>.8);
   assert.deepEqual(s,before);
   assert.equal(T.snapshot(s).cheerAt,undefined);
   for(const change of [{gentle:true},{time:1.21},{drive:1},{charging:true}]){
     const stop={...s,...change};
     assert.deepEqual(joints(stop),joints({...stop,cheerAt:undefined}))
   }
 }
});

test('V36 · crossing mice clear the path at a sprint, stay on the new verge and respect reduced motion',()=>{
 for(const path of T.mouseTrails)for(const dir of [-1,1]){
   const s=walker({z:path.z-dir*4.55,dz:dir,yaw:dir<0?Math.PI:0});
   const tick=()=>T.step(s,1/120,{z:dir,x:0,sprint:true},()=>{});
   s.gentle=true;tick();
   assert.equal(s.crossingMouse,undefined);
   s.gentle=false;tick();
   const dash=s.crossingMouse;
   assert.equal(dash.dir,dir);
   let last=path.x;
   for(let j=0;j<145;j++){
     tick();
     const mouse=mousePose(s,path);
     assert.ok((mouse.x-last)*Math.sign(path.x)<=0);
     assert.ok(Math.hypot(s.z-mouse.z,s.x-mouse.x)>1);
     assert.ok(mouse.lift>.02&&mouse.lift<.18);
     last=mouse.x
   }
   assert.ok(last*path.x<0&&Math.abs(last)>1.8);
   assert.equal(s.crossingMouse,dash);
   assert.equal(T.snapshot(s).crossingMouse,undefined);
   assert.equal(mousePose({...s,gentle:true},path).x,path.x)
 }
});
