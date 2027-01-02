import test from 'node:test';
import assert from 'node:assert/strict';
import {stat} from 'node:fs/promises';
import {levelTextures,samplers} from '../dist/light.js';
import {upload} from '../dist/textures.js';
import {ActorMesh,MAT,X,U} from '../dist/mesh.js';
import {sammy} from '../dist/animal.js';
import {create} from '../dist/trail.js';

test('V41 · guard hairs use one small seamless tile, with mipmaps and no mirrored growth',async()=>{
 const slot=samplers.indexOf('napMap'),file=levelTextures[slot];
 assert.ok(file);
 const tile=await stat(new URL('../dist/'+file,import.meta.url));
 assert.ok(tile.size>0&&tile.size<160*1024);
 const wrap=[],mips=[];
 const gl={TEXTURE_WRAP_S:1,TEXTURE_WRAP_T:2,REPEAT:3,MIRRORED_REPEAT:4,TEXTURE_2D:5,
   createTexture:()=>({}),activeTexture(){},bindTexture(){},texImage2D(){},
   texParameteri:(target,name,value)=>{if(name===1||name===2)wrap.push(value)},
   generateMipmap:target=>mips.push(target)};
 for(let i=0;i<levelTextures.length;i++){
   wrap.length=0;upload(gl,i,{});
   assert.deepEqual(wrap,i===slot?[3,3]:[4,4])
 }
 assert.equal(mips.length,levelTextures.length)
});

test('V41 · closed mantle, fixed hair roots and attached muzzle through extension and recovery',()=>{
 const mesh=new ActorMesh(24000);
 for(const detail of [false,true]){
   let reference;
   for(const t of [0,.16,.51,.85,1]){
     const s=Object.assign(create(),{openingPose:0,drive:1,rapid:1,gait:t,time:2+t});
     const pose={origin:[0,0,0],x:X,y:U,z:[0,0,-1],scale:1,tree:0,air:Math.sin(Math.PI*t),angle:0,pivot:0,load:0,arcTime:t};
     sammy(mesh.clear(),s,pose,detail);
     const {v,n}=mesh,skin=[],poles=new Map();
     for(let i=0;i<n*12;i+=12){
       if(v[i+11]!==MAT.fur||v[i+9]<2||v[i+9]>3)continue;
       skin.push(v[i+9],v[i+10]);
       const h=v[i+10];
       if(h!==0&&h!==1)continue;
       const pos=v.slice(i,i+3);
       if(poles.has(h))assert.deepEqual(pos,poles.get(h));
       else poles.set(h,pos)
     }
     assert.equal(poles.size,2);
     if(reference)assert.deepEqual(skin,reference);
     reference=skin;
     const skull=mesh.parts.slice(0,mesh.used).find(p=>p.v[11]===MAT.cheek);
     let bridge=0;
     for(let i=0;i<skull.n*12;i+=12)if(skull.v[i+11]===MAT.cheek)bridge=Math.max(bridge,skull.v[i+2]);
     assert.ok(bridge>.27&&bridge<.302)
   }
 }
});
