import {upload as uploadTexture} from './textures.js';
import {growRegion,skyDome} from './groves.js';
import {growValley} from './valley-forest.js';
import {vertex,fragment,samplers} from './light.js';
import {STRIDE,packStatic} from './static-mesh.js';
import {forest,track,arch,bounds} from './forest.js';
import {WATER,BANK,LOG_END,bridgeY,stops,spanX,OVER,dens,bench,homePoint,partCount,smooth,trees} from './trail.js';
import {Mesh,INSTANCE_FLOATS,lockTemplate} from './mesh.js';
import {cupboard,hearth,portraitPerch} from './cabinet.js';
import {visible,outside} from './follow.js';
import {packWaves,MAX_WAVES,FISH,sampleShoal} from './water.js';

// Submit both stages at once so the driver can compile and link while
// the worker builds the terrain. Query the result once, at first use.
export function prepareProgram(gl){
 const program=gl.createProgram();
 function attach(type,code){
   const shader=gl.createShader(type);
   gl.shaderSource(shader,code);gl.compileShader(shader);
   gl.attachShader(program,shader);gl.deleteShader(shader)
 }
 attach(gl.VERTEX_SHADER,vertex);attach(gl.FRAGMENT_SHADER,fragment);
 gl.linkProgram(program);
 return program
}
export function renderer(gl,images,terrain=null,program=prepareProgram(gl),valleyQueue=null){
 if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
   const log=gl.getProgramInfoLog(program);
   gl.deleteProgram(program);throw Error(log||'WebGL-Programm konnte nicht geladen werden.')
 }
 gl.useProgram(program);
 const loc=name=>gl.getUniformLocation(program,name);
 const uniforms=Object.fromEntries(['vp','eye','hero','shadow','gate','grotto','time','twig','skyState','furWind','damp','bodyScale','portrait','landscape','pressureBoard','opening'].map(name=>[name,loc(name)]));
 const joints=loc('joints[0]'),workLight=loc('workLight'),shop=homePoint(bench.z,bench.x);
 const roomCrop=loc('roomCrop'),glass=loc('glass'),identity=[1,1,0,0],valley=loc('valley');
 const current=loc('riverMotion'),motion=new Float32Array(4);
 const riverView=loc('riverView'),vista=new Float32Array(4);
 const bones=loc('bones[0]'),skin=loc('skin[0]'),coats=new Map();
 const impulses=loc('impulses[0]'),waves=new Float32Array(8*MAX_WAVES);
 const shoal=loc('pondFish[0]'),fish=new Float32Array(4*FISH);
 const reflectedHead=loc('reflectedHead'),faceAxis=new Float32Array(4);
 let wet=false;
 // Browser clients stream while terrain is built. Standalone renderers can
 // still supply their own decoded images instead of prepared texture units.
 const units=images.handles||images.map((image,i)=>uploadTexture(gl,i,image));
 for(let i=0;i<units.length;i++)gl.uniform1i(loc(samplers[i]),i);
 function buffer(staticForest=false){
   const vao=gl.createVertexArray();gl.bindVertexArray(vao);
   const v=gl.createBuffer(),i=gl.createBuffer();
   gl.bindBuffer(gl.ARRAY_BUFFER,v);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,i);
   for(let j=0;j<4;j++){
     gl.enableVertexAttribArray(j);
     if(staticForest)gl.vertexAttribPointer(j,j===1?4:3,[gl.FLOAT,gl.BYTE,gl.HALF_FLOAT,gl.HALF_FLOAT][j],j===1,STRIDE,[0,12,16,22][j]);
     else gl.vertexAttribPointer(j,3,gl.FLOAT,false,48,j*12)
   }
   return {vao,v,i,staticForest,count:0}
 }
 // Positions, normals and UVs move on every stride. Pigments usually
 // stay fixed for thousands of vertices. Compare their actual values,
 // including the last vertex, so a gesture or new prop can change colour
 // without changing topology. Keep all attributes in Float32 precision.
 function streamActors(buf,m){
   if(!buf.pigment){
     for(const j of [0,1,3])gl.vertexAttribPointer(j,3,gl.FLOAT,false,36,j===3?24:j*12);
     buf.pigment=gl.createBuffer();
     gl.bindBuffer(gl.ARRAY_BUFFER,buf.pigment);
     gl.vertexAttribPointer(2,3,gl.FLOAT,false,12,0);
     gl.bindBuffer(gl.ARRAY_BUFFER,buf.v)
   }
   const n=m.n,src=m.v;
   let changed=buf.size!==n;
   if(!buf.pose||buf.pose.length<n*9){
     const capacity=Math.ceil(1.25*n);
     buf.pose=new Float32Array(capacity*9);
     buf.colors=new Float32Array(capacity*3);
     changed=true
   }
   const pose=buf.pose,colors=buf.colors;
   for(let j=0,k=0,c=0;j<n*12;j+=12,k+=9,c+=3){
     pose[k]=src[j];pose[k+1]=src[j+1];pose[k+2]=src[j+2];
     pose[k+3]=src[j+3];pose[k+4]=src[j+4];pose[k+5]=src[j+5];
     pose[k+6]=src[j+9];pose[k+7]=src[j+10];pose[k+8]=src[j+11];
     const r=src[j+6],g=src[j+7],b=src[j+8];
     if(changed||r!==colors[c]||g!==colors[c+1]||b!==colors[c+2]){
       colors[c]=r;colors[c+1]=g;colors[c+2]=b;changed=true
     }
   }
   gl.bufferData(gl.ARRAY_BUFFER,pose.subarray(0,n*9),gl.STREAM_DRAW);
   if(changed){
     gl.bindBuffer(gl.ARRAY_BUFFER,buf.pigment);
     gl.bufferData(gl.ARRAY_BUFFER,colors.subarray(0,n*3),gl.STREAM_DRAW);
     buf.size=n
   }
 }
 function upload(buf,m,hint){
   gl.bindVertexArray(buf.vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf.v);
   if(buf===actors)streamActors(buf,m);
   else gl.bufferData(gl.ARRAY_BUFFER,buf.staticForest?packStatic(m):m.vertices(),hint);
   // Forest sections and both coat presets normally fit in 16 bits.
   // Keep one scratch array for moving meshes and fall back for large ones.
   let indices=m.triangles();
   if(m.n<=65535){
     if(hint===gl.STREAM_DRAW){
       // A step changes positions but normally leaves topology intact.
       // Compare every index, not just the count, before reusing the VAO.
       if(buf.type===gl.UNSIGNED_SHORT&&buf.count===m.count){
         let j=0;
         while(j<m.count&&buf.packed[j]===indices[j])j++;
         if(j===m.count)return
       }
       if(!buf.packed||buf.packed.length<m.count)buf.packed=new Uint16Array(Math.ceil(m.count*1.25));
       buf.packed.set(indices);
       indices=buf.packed.subarray(0,m.count)
     }else indices=new Uint16Array(indices);
     buf.type=gl.UNSIGNED_SHORT
   }else buf.type=gl.UNSIGNED_INT;
   gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,hint);
   buf.count=m.count
 }
 function draw(buf){
   gl.bindVertexArray(buf.vao);gl.drawElements(gl.TRIANGLES,buf.count,buf.type,0)
 }
 function release(buf){
   gl.deleteVertexArray(buf.vao);gl.deleteBuffer(buf.v);gl.deleteBuffer(buf.i)
 }
 // Keep each template and its instances in separate buffers. Single-use
 // keys are avoided: a sphere resolution or one of three coat templates.
 const shapes=new Map();
 function instances(k,{data,count}){
   if(!count)return;
   const key=k<0?data:k;
   let buf=shapes.get(key);
   if(!buf){
     const shape=k<0?lockTemplate(k===-2):new Mesh((k+1)*(Math.max(4,k>>1)+1));
     if(k>0)shape.ell([0,0,0],[1,1,1],0xffffff,-1,k);
     buf=buffer();upload(buf,shape,gl.STATIC_DRAW);
     buf.instances=gl.createBuffer();
     gl.bindBuffer(gl.ARRAY_BUFFER,buf.instances);
     for(let j=0;j<5;j++){
       gl.enableVertexAttribArray(j+4);
       gl.vertexAttribPointer(j+4,j<4?4:3,gl.FLOAT,false,INSTANCE_FLOATS*4,j*16);
       gl.vertexAttribDivisor(j+4,1)
     }
     if(k<0)gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
     shapes.set(key,buf)
   }else{
     gl.bindVertexArray(buf.vao);
     if(k>0)gl.bindBuffer(gl.ARRAY_BUFFER,buf.instances)
   }
   if(k>0)gl.bufferData(gl.ARRAY_BUFFER,data.subarray(0,count*INSTANCE_FLOATS),gl.STREAM_DRAW);
   gl.drawElementsInstanced(gl.TRIANGLES,buf.count,buf.type,0,count)
 }
 function rig(m,key){
   let batch=coats.get(key);
   if(!batch||batch.parts.length!==m.used||batch.parts.some((p,i)=>p!==m.parts[i])){
     batch={buf:batch?.buf||buffer(),parts:m.parts.slice(0,m.used)};
     upload(batch.buf,m.bindPose(),gl.STATIC_DRAW);coats.set(key,batch)
   }
   gl.uniform4fv(bones,m.bones);
   draw(batch.buf)
 }
 gl.uniform4fv(roomCrop,identity);
 // Pond approach, then the pair growing on the two creek banks.
 gl.uniform3fv(loc('bankOaks[0]'),new Float32Array([0,6,8,9].flatMap(id=>{
   const o=trees.find(t=>t.id===id);
   return track(o.z,o.x,o.side)
 })));
 // Shafts enter at fixed points on each actual vault.
 gl.uniform3fv(loc('skylights[0]'),new Float32Array(dens.flatMap(d=>
   [.23,.58,.805].flatMap((t,i)=>arch(d,d.z+t*(d.end-d.z),i===1?-.43:.28,-.056)))));
 // Anchor the current to the actual landing sites, including the log tip.
 gl.uniform4fv(loc('pondLog[0]'),new Float32Array([0,5,11,16,22].flatMap(j=>{
   const d=(LOG_END+.48)*j/22,z=WATER+d,r=.37-.009*j/3;
   return [...track(z,spanX(z),0,bridgeY(d)-r),r]
 })));
 gl.uniform4fv(loc('stones[0]'),new Float32Array(stops.slice(2).flatMap(d=>{
   const z=WATER+d,p=track(z,spanX(z));
   return [p[0],p[2],d===stops[2]?.335:.79,d]
 })));
 gl.uniform4fv(loc('piers[0]'),new Float32Array([-1,1].flatMap(side=>[0,1,2].flatMap(i=>{
   const p=track(OVER-8+2*i,side*2.17);
   return [p[0],p[2],.196,i+side]
 }))));
 const chunks=[],nearby=[],actors=buffer();
 let cabin,key,activeRegion,dome,perch,riverMesh;
 const river=new Map(),free=[];
 let riverFirst,riverLast;
 function packed(buf,{vertices,indices}){
   gl.bindVertexArray(buf.vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf.v);
   gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
   gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
   buf.type=indices instanceof Uint16Array?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT;
   buf.count=indices.length
 }
 const parts=[];
 if(terrain?.length){
   for(const {vertices,indices,...section} of terrain){
     const buf=buffer(true);
     packed(buf,{vertices,indices});
     chunks.push({...section,buf,depth:0})
   }
   terrain.length=0
 }else forest(({m,...section})=>{
   const buf=buffer(true);upload(buf,m,gl.STATIC_DRAW);chunks.push({...section,buf,depth:0})
 });
 gl.enable(gl.DEPTH_TEST);
 gl.clearColor(.71,.81,.76,1);
 return (frame,m,pet)=>{
   gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.uniformMatrix4fv(uniforms.vp,false,frame.vp);
   gl.uniform3fv(uniforms.eye,frame.eye);gl.uniform3fv(uniforms.hero,frame.hero);
   gl.uniform4fv(uniforms.shadow,frame.shadow);gl.uniform4fv(uniforms.gate,frame.gate);
   gl.uniform1f(uniforms.grotto,frame.grotto?1:0);
   const workshop=frame.circuit?partCount(pet)/5:0;
   const floor=pet?.assembly?.time;
   gl.uniform4fv(workLight,[shop.x,shop.y,workshop*(floor!=null?.61+.39*smooth((floor-1.6)/.87):pet?.album?.built?1:.61),frame.craft||0]);
   gl.uniform1f(uniforms.time,frame.time);gl.uniform4fv(uniforms.twig,frame.twig);
   const sky=frame.sky;
   gl.uniform4fv(uniforms.skyState,pet?.gentle&&sky[3]>0?[sky[0],sky[1],sky[2],0]:sky);
   if(frame.hearth||frame.portal)gl.uniform4fv(glass,[
     pet?.sky?.rain||0,Math.max(pet?.sky?.night||0,pet?.veil||0),
     pet?.gentle?0:frame.time,pet?.gentle?0:1
   ]);
   if(pet&&!frame.room&&!pet.region&&!pet.homeRun&&pet.z>WATER-14&&pet.z<BANK+14){
     gl.uniform4fv(shoal,sampleShoal(pet,fish));
     const {sip,z}=frame.body;
     if(pet.mode==='water'||faceAxis[3]){
       faceAxis.set(frame.wetHead?.subarray(0,3)||z);
       faceAxis[3]=pet.mode==='water'?.71+.29*smooth(((sip?.lower||0)-.62)/.38):0;
       gl.uniform4fv(reflectedHead,faceAxis)
     }
   }
   if(wet||pet?.splashes?.length||pet?.rings?.length){
     wet=packWaves(pet,waves)>0;
     gl.uniform4fv(impulses,waves)
   }
   // Stream the tips in body space. Wet hair clumps and lifts less.
   const flow=pet?.furFlow||0,axis=frame.body.z,side=frame.body.x;
   const turn=pet?.ruffSway||0;
   const moisture=Math.max(pet?.damp||0,pet?.valley?.wet||0);
   const freedom=pet?.gentle||frame.room?0:1-.81*moisture;
   gl.uniform4fv(uniforms.furWind,[axis[0]*flow+side[0]*turn,axis[1]*flow+side[1]*turn,axis[2]*flow+side[2]*turn,freedom]);
   const age=pet?.time-(pet?.plankAt??-10);
   let pressure=[0,0,0,0];
   if(age>=0&&age<.52&&pet?.plankForce&&!pet.gentle){
     const center=track(pet.plankZ);
     const bend=.026*pet.plankForce*Math.exp(-age*8.6)*Math.sin(31*age);
     pressure=[center[0],center[2],bend,0]
   }
   gl.uniform4fv(uniforms.pressureBoard,pressure);
   if(frame.joints)gl.uniform3fv(joints,frame.joints);
   gl.uniform1f(uniforms.bodyScale,frame.joints?frame.body.scale:0);
   gl.uniform1f(uniforms.damp,moisture);
   gl.uniform3fv(uniforms.portrait,[0,0,0]);
   const r=frame.region;
   if(frame.valley){
     gl.uniform4fv(valley,frame.valley);
     // A stationary raft has no wake. A diving animal gradually leaves
     // the surface. Keep directions in world space even on the way back.
     motion[0]=pet.valley.raft?0:pet.dx||0;
     motion[1]=pet.valley.raft?(pet.dz<0?1:-1):-(pet.dz??1);
     motion[2]=pet.gentle?0:Math.min(1,Math.max(0,(pet.speed-.06)*.58));
     motion[3]=Math.min(1,Math.max(0,pet.valley.dive||0));
     gl.uniform4fv(current,motion);
     vista[0]=1/gl.drawingBufferWidth;vista[1]=-1/gl.drawingBufferHeight;
     vista[2]=.161*Math.sin(pet.orbit.pan+(pet.photo?.yaw||0));
     vista[3]=-.147*(pet.orbit.tilt||0)-.16*(pet.photo?.pitch||0);
     gl.uniform4fv(riverView,vista)
   }
   gl.uniform4fv(uniforms.landscape,r?[r.id,Math.min(.73,.86*gl.drawingBufferWidth/gl.drawingBufferHeight),
     .116*Math.sin(pet.z*.14+(pet.photo?.yaw||0)+pet.orbit.pan),0]:[-1,0,0,frame.summit||0]);
   gl.uniform4fv(uniforms.opening,[0,0,0,0]);
   // The first tail band identifies Sammy's detail preset. Use one extra
   // buffer for moveable props, even after repeated inventory changes.
   if(m.used)rig(m,m.parts[0]);
   if(m.props?.used)rig(m.props,'props');
   if(m.count){upload(actors,m,gl.STREAM_DRAW);draw(actors)}
   if(m.locks){
     gl.uniform4fv(skin,m.skin);
     instances(-1,m.locks[0]);instances(-2,m.locks[1])
   }
   if(m.spheres)for(const [k,batch] of m.spheres)instances(k,batch);
   if(!frame.valley&&river.size){
     for(const part of river.values())release(part.buf);
     river.clear();riverMesh=null;riverFirst=riverLast=undefined;valleyQueue?.stop()
   }
   if(frame.portal){
     const {root,front}=frame.portal;
     gl.uniform4fv(uniforms.opening,[root[0],root[2],front[0],front[2]])
   }
   if(r){
     if(!dome){
       dome=buffer();const board=new Mesh(8);skyDome(board);upload(dome,board,gl.STATIC_DRAW)
     }
     if(frame.valley){
       // Stage the visible ten-metre slices on demand. A saved game
       // can resume at any station without building the other 140 m.
       const first=Math.max(-10,Math.floor((pet.z-22)/10)*10);
       const last=Math.min(160,Math.floor((pet.z+22)/10)*10);
       if(first!==riverFirst||last!==riverLast||valleyQueue?.needsPlan){
         // Reuse a neighbour when the camera rocks across a boundary.
         for(const [z,part] of river){
           if(z>=first-10&&z<=last+10)continue;
           river.delete(z);free.push(part.buf)
         }
         for(let start=first;start<=last;start+=10)if(!river.has(start)){
           const buf=free.pop()||buffer(true);
           const chunk=valleyQueue?.take(start);
           if(chunk){
             // Once streaming has caught up the local build scratch can go.
             riverMesh=null;
             packed(buf,chunk);
             river.set(start,{buf,middle:chunk.middle,extent:chunk.extent})
           }else{
             // First entry, jumps to a distant save and disabled workers
             // always receive a complete section in the very same frame.
             riverMesh??=new Mesh(9600);
             growValley(mesh=>{
               upload(buf,mesh,gl.STATIC_DRAW);
               river.set(start,{buf,...bounds(mesh)})
             },start,start,riverMesh)
           }
         }
         while(free.length)release(free.pop());
         riverFirst=first;riverLast=last;
         valleyQueue?.plan(first,last,river)
       }
       // Over a submerged animal, blend the translucent ripples on
       // top of its paws. Always keep depth writes on to hide the sky.
       const swim=frame.valley[3]>0&&gl.blendFunc;
       if(swim){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)}
       for(let start=first;start<=last;start+=10){
         const {middle,extent,buf}=river.get(start);
         // The deck swings well beyond the bounds of its lowered pose.
         if(start===40||!outside(frame.vp,middle,extent))draw(buf)
       }
       if(swim)gl.disable(gl.BLEND);
       draw(dome);return
     }
     if(activeRegion!==r){
       let index=0;
       growRegion(r,(mesh,start,end)=>{
         const part=parts[index]??={buf:buffer(true)};
         part.start=start;part.end=end;upload(part.buf,mesh,gl.STATIC_DRAW);index++
       });
       for(;index<parts.length;index++)parts[index].end=-100;
       activeRegion=r
     }
     for(const part of parts)if(part.start<pet.z+22&&part.end>pet.z-22)draw(part.buf);
     draw(dome);return
   }
   if(frame.room){
     if(pet.portrait&&pet.zoom>.01){
       gl.uniform3fv(uniforms.portrait,[1/gl.drawingBufferWidth,1/gl.drawingBufferHeight,pet.zoom]);
       if(pet.zoom>.36){
         if(!perch){
           perch=buffer();
           upload(perch,portraitPerch(new Mesh(5200)),gl.STATIC_DRAW)
         }
         draw(perch);
         if(pet.zoom>=.984)return
       }
     }
     const id=[frame.hearth,pet.album.items,pet.album.gold,pet.album.pantry,pet.found.length,pet.status].join('/');
     if(key!==id){
       cabin??=buffer();
       const room=frame.hearth?hearth(new Mesh(4000),pet,frame.hearth):cupboard(new Mesh(24000),pet);
       upload(cabin,room,gl.STATIC_DRAW);key=id
     }
     if(frame.crop)gl.uniform4fv(roomCrop,frame.crop);
     draw(cabin);
     if(frame.crop)gl.uniform4fv(roomCrop,identity);
     return
   }
   // Draw the nearest opaque sections first. Early depth rejection avoids
   // shading the path and leaf layers behind solid bark or the tunnel.
   nearby.length=0;
   for(let j=1;j<chunks.length;j++){
     const section=chunks[j];
     if(!visible(frame,section))continue;
     const p=section.middle||section.origin,e=frame.eye;
     section.depth=(p[0]-e[0])**2+(p[1]-e[1])**2+(p[2]-e[2])**2;
     nearby.push(section)
   }
   nearby.sort((a,b)=>a.depth-b.depth);
   for(const section of nearby)draw(section.buf);
   draw(chunks[0].buf)
 }
}
