import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../dist/trail.js';
import {lens,followDrop} from '../dist/bough.js';
const silent=()=>{};
const at=(t,alt,mode='climb',azimuth=0)=>T.create({v:1,realm:'wild',mode,alt,azimuth,band:Math.round(alt/4)-1,
  x:t.x,z:t.z,tree:t.id,side:t.side,found:[0,1]});
function step(s,n=1,x=0,z=0){
  for(let i=0;i<n;i++)T.step(s,1/120,{x,z},silent)
}
const close=(a,b)=>assert.ok(Math.abs(a-b)<.00001,a+' != '+b);

test('All eight crossings lead to the other verge further along the same trail and back',()=>{
  let pairs=0;
  for(const a of T.trees.filter(t=>!t.branch)){
    const b=T.partner(a);
    assert.equal(T.partner(b),a);
    assert.ok(a.x*b.x<0&&b.z>=a.z+6&&b.z<=a.z+2*T.HALF_DECK);
    assert.equal(a.side,b.side);
    close(Math.hypot(a.x-b.x,a.z-b.z),a.span);
    for(const k of [0,1,2]){
      const s=at(a,4*(k+1),'top');
      const sign=Math.sign(b.x-a.x);
      assert.equal(T.crossingSide(s),sign);
      for(const [from,to] of [[a,b],[b,a]]){
        const origin=T.crownPosition(s);
        T.action(s,'jump',silent);
        let last=origin;
        while(s.mode==='swing'){
          step(s);
          const mark=T.crownPosition(s);
          assert.ok(Math.hypot(mark.x-last.x,mark.z-last.z)<T.gapFor(k,from)/(120*s.duration)+.0001);
          assert.ok((mark.z-last.z)*(to.z-from.z)>=-1e-10);
          last=mark
        }
        close(Math.hypot(origin.x-last.x,origin.z-last.z),T.gapFor(k,from));
        assert.equal(s.tree,to);close(s.z,to.z);close(s.x,to.x);
        assert.equal(s.side,to.side);step(s,145)
      }
    }
    pairs++
  }
  assert.equal(pairs,8)
});

test('Original same-side partner saves still restore at the corresponding new trunk',()=>{
  for(const t of T.trees.filter(t=>t.branch)){
    const old=T.partner(t);
    const save={...T.snapshot(at(t,8,'top')),x:old.x,z:old.z+3.75};
    const s=T.create(save);
    assert.equal(s.tree,t);assert.equal(s.mode,'top');assert.equal(s.alt,8);
    assert.deepEqual(s.found,[0,1]);close(s.z,t.z);close(s.x,t.x);
    assert.equal(T.create(T.snapshot(s)).tree,t)
  }
});

test('Selecting a height works above and below, keeps the same trunk and yields to manual steering',()=>{
  for(const t of T.trees){
    const s=at(t,6);
    T.seekLimb(s,2);step(s,16);assert.ok(s.alt>6);
    const y=s.alt;
    step(s,30,1);step(s,30);close(s.alt,y);
    assert.equal(s.ladder,-1);assert.equal(s.turn,0);
    for(const k of [0,1,2]){
      const a=at(t,k===0?10:2);
      T.seekLimb(a,k);step(a,610);
      assert.equal(a.mode,'top');close(a.alt,T.branchHeight(t,k));
      assert.equal(a.tree,t);assert.equal(a.perch,1);
      assert.equal(a.turn,0);assert.equal(a.ladder,-1);
      assert.deepEqual(a.found,[0,1]);
      T.action(a,'jump',silent);T.seekLimb(a,0);step(a,Math.ceil((a.launch+a.duration)*120)+1);
      assert.equal(a.tree,T.partner(t));assert.equal(a.band,k)
    }
  }
});

test('Climbing frames show both trunks and adjacent tiers in portrait, including rear views',()=>{
  for(const t of T.trees)for(const azimuth of [0,Math.PI])
  for(const [w,h] of [[320,568],[360,800],[430,932],[768,1024]])
  for(const camera of [-.16,0,.177]){
    const s=at(t,6,'climb',azimuth);s.camera=camera;
    const r=lens(s,w,h);
    assert.ok(r.unit<=.173*w);
    const near=r.project(0,6),far=r.project(t.span,6);
    assert.ok(Math.abs(near.x-far.x)>.44*w);
    assert.ok(far.x>.09*w&&far.x<.91*w&&far.u<near.u);
    for(const k of [0,1]){
      const y=T.levels[k][s.branch];
      for(const x of [T.reachFor(t,k),t.span-T.reachFor(T.partner(t),k)]){
        const m=r.project(x,y);
        assert.ok(m.x>w*.12&&m.x<w*.88&&m.y>h*.20&&m.y<h*.72,JSON.stringify({w,h,m,k}))
      }
    }
  }
});

test('Orbit is continuous across the meridians, with no change of altitude',()=>{
  const s=at(T.trees[0],6);
  let prev=lens(s,390,844);
  for(let i=0;i<432;i++){
    step(s,1,1);
    const r=lens(s,390,844);
    assert.ok(Math.abs(r.cx-prev.cx)<4);
    assert.ok(Math.abs(T.delta(r.pano,prev.pano))<.04);
    assert.equal(r.alt,6);
    prev=r
  }
  close(T.delta(s.azimuth,0),0)
});

test('Drop tracks the true approach without a camera step, including both ends of a trunk transfer',()=>{
  for(const t of T.trees)for(const azimuth of [0,Math.PI])
  for(const [alt,mode] of [[4,'top'],[8,'top'],[12,'top'],[3.5,'climb'],[8.45,'climb']])
  for(const reduce of [false,true]){
    const s=at(t,alt,mode,azimuth),w=390,h=844;
    const before=lens(s,w,h,reduce);
    T.action(s,'drop',silent);const b=s.transit;
    const view=()=>followDrop(lens(s,w,h,reduce),s,w,h,reduce);
    let r=view();
    for(const key of ['cx','cy','unit','alt'])close(r[key],before[key]);
    let minSize=r.unit,mid;
    for(let i=0;i<465&&s.transit;i++){
      step(s);if(!s.transit)break;
      const next=view();
      assert.ok(Math.abs(next.cx-r.cx)<w*.026);
      assert.ok(Math.abs(next.cy-r.cy)<h*.02);
      assert.ok(Math.abs(next.unit-r.unit)<w*.012);
      if(b.t>0)minSize=Math.min(minSize,next.unit);
      if(!mid&&b.t>.55)mid=next;
      r=next
    }
    if(!reduce){
      assert.ok(mid.unit<.2*w&&mid.cy<.5*h);
      assert.ok(minSize<r.unit)
    }
    // The last sample is up to one 120 Hz tick shy of the final settling frame.
    assert.ok(Math.abs(r.cy-h*.64)<.04);close(r.cx,w*.5);close(r.alt,0);
    assert.equal(s.transit,null);assert.equal(s.mode,'walk')
  }
});
