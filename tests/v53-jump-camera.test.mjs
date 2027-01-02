import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {camera,project} from '../dist/follow.js';
import {track,along} from '../dist/forest.js';
import {ActorMesh,dot,distance,sub,times} from '../dist/mesh.js';
import {sammy} from '../dist/animal.js';
import {isGroundJump,jumpLens} from '../dist/ground-lens.js';

const quiet=()=>{},aspect=320/740;
const yaw=f=>Math.atan2(f.focus[2]-f.eye[2],f.focus[0]-f.eye[0]);
function jump({hz=60,id=-1,hold=0,z=120,dir=1,x=0,zoom=0},inspect){
 const s=Object.assign(T.create(),{z,paceId:Math.max(id,0),openingPose:0,pathDir:dir,
   reverse:+(dir<0),yaw:dir<0?Math.PI:0,dz:dir,camera:zoom});
 let f=camera(s,aspect),speed=0,velocity=[0,0,0],n=0;
 function step(check){
   for(let j=0;j<120/hz;j++)T.navigate(s,1/120,{z:+(id>=0),x:0},quiet);
   const last=f,rate=speed,v=velocity;
   f=camera(s,aspect,last,1/hz);
   speed=T.delta(yaw(f),yaw(last))*hz;
   velocity=times(sub(f.eye,last.eye),hz);
   if(check)inspect(s,f,n++,Math.abs(speed-rate)*hz,distance(v,velocity)*hz,Math.abs(f.fov-last.fov)*hz)
 }
 for(let i=0;i<1.6*hz;i++)step(false);
 assert.ok(T.prepare(s));
 for(let i=0;i<hold*hz;i++){
   if(x)T.aimJump(s,{x,z:dir*Math.sqrt(1-x*x),power:Math.min(1,(i+1)/hz/T.CHARGE)});
   step(true)
 }
 const preview=jumpLens(s,T.plan(s));
 T.release(s,quiet);
 assert.ok(isGroundJump(s.bound));
 assert.deepEqual(jumpLens(s,s.bound),preview);
 const duration=s.bound.duration;
 for(let i=0;i<(duration+.32)*hz;i++)step(true);
 assert.ok(!s.bound&&s.mode==='walk')
}

test('V53 · a tap and a full hold keep the shoulder through lift-off and first contact at every pace',()=>{
 for(const id of [-1,0,1,2])for(const hold of [0,.8])for(const hz of [30,60,120]){
   jump({hz,id,hold},(s,f,n,turn,accel,zoom)=>{
     assert.ok(f.motion&&turn<6&&accel<96&&zoom<15,
       `pace ${id} hold ${hold} at ${hz} Hz, frame ${n}: ${turn} rad/s², ${accel} m/s², ${zoom} °/s`);
     const p=project(f,f.hero,1,1);
     assert.ok(p.x>.29&&p.x<.72&&p.y>.31&&p.y<.72);
     const behind=dot(sub(f.eye,f.body.origin),along(s.z));
     assert.ok(f.eye[1]>T.elevation(s.z+behind)+.59)
   })
 }
});

test('V53 · uphill and downhill a diagonal hold frames the mark, tail and paws on a narrow phone',()=>{
 const mesh=new ActorMesh();
 for(const dir of [-1,1])for(const id of [-1,2]){
   jump({dir,id,z:116,hold:.8,x:dir*.36,zoom:id<0?.177:0},(s,f,n)=>{
     if(s.bound){
       const goal=track(s.bound.toZ,s.bound.toX,s.side);
       const p=project(f,goal,1,1);
       assert.ok(p.x>.11&&p.x<.89&&p.y>.16&&p.y<.8)
     }
     if(n%7)return;
     sammy(mesh.clear(),s,f.body,false);
     for(let v=0;v<mesh.n*12;v+=12){
       const p=project(f,mesh.v.subarray(v,v+3),1,1);
       assert.ok(p&&p.x>0&&p.x<1&&p.y>0&&p.y<1,`${dir} pace ${id} frame ${n} at ${p?.x}`)
     }
   })
 }
});

test('V53 · long jumps open the view in advance and give manual control and special transfers priority',()=>{
 const s=Object.assign(T.create(),{z:120,openingPose:0,dz:1});
 const tap=T.plan(s),far=T.plan({...s,takeoff:T.speeds[2],charge:T.CHARGE});
 const widening=(b,t)=>jumpLens(s,{...b,t}).widen;
 assert.ok(widening(tap,.5)<.2);
 assert.ok(widening(far,0)>.38&&widening(far,.5)>.96);
 assert.equal(widening(far,1),0);
 for(const flags of [{gentle:true},{photo:{}},{orbit:{pan:.24,tilt:0}},{dragAim:{cancel:true}}])
   assert.equal(jumpLens({...s,...flags},{...far,t:.5}).widen,0);
 for(const key of ['oak','board','opening','roof','exit','auto','startHeight'])
   assert.equal(jumpLens(s,{...far,[key]:key==='startHeight'?0:true}),null)
});
