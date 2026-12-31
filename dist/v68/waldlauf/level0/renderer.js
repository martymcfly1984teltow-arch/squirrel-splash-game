import {vertex,fragment,samplers} from './light.js';
import {forest} from './forest.js';
import {Mesh} from './mesh.js';
import {cupboard} from './cabinet.js';
import {visible} from './follow.js';

export function renderer(gl,images){
 const program=gl.createProgram();
 function attach(type,code){
   const shader=gl.createShader(type);
   gl.shaderSource(shader,code);gl.compileShader(shader);
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
   gl.attachShader(program,shader);gl.deleteShader(shader)
 }
 attach(gl.VERTEX_SHADER,vertex);attach(gl.FRAGMENT_SHADER,fragment);
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 const loc=name=>gl.getUniformLocation(program,name);
 const uniforms=Object.fromEntries(['vp','eye','hero','shadow','gate','time','twig','skyState'].map(name=>[name,loc(name)]));
 images.forEach((image,i)=>{
   const target=gl.TEXTURE_2D;
   gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(target,gl.createTexture());
   gl.texImage2D(target,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
   gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
   gl.texParameteri(target,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
   gl.texParameteri(target,gl.TEXTURE_WRAP_S,gl.MIRRORED_REPEAT);gl.texParameteri(target,gl.TEXTURE_WRAP_T,gl.MIRRORED_REPEAT);
   gl.generateMipmap(target);gl.uniform1i(loc(samplers[i]),i)
 });
 function buffer(){
   const vao=gl.createVertexArray();gl.bindVertexArray(vao);
   const v=gl.createBuffer(),i=gl.createBuffer();
   gl.bindBuffer(gl.ARRAY_BUFFER,v);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,i);
   for(let j=0;j<4;j++){
     gl.enableVertexAttribArray(j);gl.vertexAttribPointer(j,3,gl.FLOAT,false,48,j*12)
   }
   return {vao,v,i,count:0}
 }
 function upload(buf,m,hint){
   gl.bindVertexArray(buf.vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf.v);
   gl.bufferData(gl.ARRAY_BUFFER,m.vertices(),hint);
   // Forest sections and both coat presets normally fit in 16 bits.
   // Keep one scratch array for moving meshes and fall back for large ones.
   let indices=m.triangles();
   buf.type=gl.UNSIGNED_INT;
   if(m.n<=65535){
     if(hint===gl.STREAM_DRAW){
       if(!buf.packed||buf.packed.length<m.count)buf.packed=new Uint16Array(Math.ceil(m.count*1.25));
       buf.packed.set(indices);
       indices=buf.packed.subarray(0,m.count)
     }else indices=new Uint16Array(indices);
     buf.type=gl.UNSIGNED_SHORT
   }
   gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,hint);
   buf.count=m.count
 }
 function draw(buf){
   gl.bindVertexArray(buf.vao);gl.drawElements(gl.TRIANGLES,buf.count,buf.type,0)
 }
 const chunks=[],actors=buffer();
 let cabin,key;
 forest(({m,...section})=>{
   const buf=buffer();upload(buf,m,gl.STATIC_DRAW);chunks.push({...section,buf})
 });
 gl.enable(gl.DEPTH_TEST);
 gl.clearColor(.71,.81,.76,1);
 return (frame,m,pet)=>{
   gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.uniformMatrix4fv(uniforms.vp,false,frame.vp);
   gl.uniform3fv(uniforms.eye,frame.eye);gl.uniform3fv(uniforms.hero,frame.hero);
   gl.uniform4fv(uniforms.shadow,frame.shadow);gl.uniform4fv(uniforms.gate,frame.gate);
   gl.uniform1f(uniforms.time,frame.time);gl.uniform4fv(uniforms.twig,frame.twig);
   gl.uniform4fv(uniforms.skyState,frame.sky);
   upload(actors,m,gl.STREAM_DRAW);draw(actors);
   if(frame.room){
     const id=[pet.album.items,pet.album.gold,pet.album.pantry,pet.found.length,pet.status].join('/');
     if(key!==id){
       cabin??=buffer();upload(cabin,cupboard(new Mesh(24000),pet),gl.STATIC_DRAW);key=id
     }
     draw(cabin);return
   }
   for(let j=1;j<chunks.length;j++)if(visible(frame,chunks[j]))draw(chunks[j].buf);
   draw(chunks[0].buf)
 }
}
