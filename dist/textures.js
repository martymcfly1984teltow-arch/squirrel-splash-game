// Stream each image into its final GL unit. Do not retain decoded copies of
// the forest in JS once uploaded. Only the hearth is also used by Canvas 2D.
export function upload(gl,i,image){
 const target=gl.TEXTURE_2D,texture=gl.createTexture();
 try{
   gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(target,texture);
   gl.texImage2D(target,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
   gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
   gl.texParameteri(target,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
   // The seamless nap tile (unit 10) has a growth direction. A mirror
   // repeat would reverse the grain halfway along a moving limb.
   const wrap=i===10?gl.REPEAT:gl.MIRRORED_REPEAT;
   gl.texParameteri(target,gl.TEXTURE_WRAP_S,wrap);gl.texParameteri(target,gl.TEXTURE_WRAP_T,wrap);
   gl.generateMipmap(target);
   return texture
 }catch(e){gl.deleteTexture(texture);throw e}
}

export function prepareTextures(gl,urls,limit,progress){
 const handles=[],pending=new Set();
 let hearth,started=0,done=0,settled=false,cancel;
 const ready=new Promise((resolve,reject)=>{
   function abort(error){
     if(settled)return;
     settled=true;
     for(const image of pending){
       image.onload=image.onerror=null;
       image.removeAttribute?.('src')
     }
     pending.clear();
     for(const texture of handles)if(texture)gl.deleteTexture(texture);
     if(error)reject(error);else resolve(null)
   }
   cancel=()=>abort();
   function next(){
     if(settled||started===urls.length)return;
     const i=started++,image=new Image();
     pending.add(image);image.decoding='async';
     image.onload=async()=>{
       if(settled)return;
       image.onload=image.onerror=null;
       try{
         // Complete CPU decoding asynchronously before texImage2D. Some
         // browsers lack decode() or reject it for already usable images.
         if(typeof image.decode==='function'){
           try{await image.decode()}catch(e){if(!image.naturalWidth)throw e}
         }
         if(settled)return;
         pending.delete(image);
         handles[i]=upload(gl,i,image);
         if(i===9)hearth=image;
         else image.removeAttribute?.('src');
         progress(++done);
         if(done===urls.length){
           settled=true;
           resolve({handles,hearth})
         }else next()
       }catch(e){abort(e)}
     };
     image.onerror=()=>abort(new Error('Textur fehlt: '+urls[i]));
     image.src=urls[i]
   }
   for(let i=0;i<limit;i++)next()
 });
 return {ready,cancel}
}
