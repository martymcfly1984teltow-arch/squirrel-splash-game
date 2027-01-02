// Local preview of the same static root as the published game. The
// release checker and artwork generators stay outside this root.
import {createServer} from 'node:http';
import {open,realpath} from 'node:fs/promises';
import {extname,isAbsolute,relative,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {pipeline} from 'node:stream/promises';

const dist=fileURLToPath(new URL('../dist/',import.meta.url));
const types=new Map(Object.entries({
 '.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8',
 '.webmanifest':'application/manifest+json','.txt':'text/plain; charset=utf-8',
 '.woff2':'font/woff2','.webp':'image/webp','.jpeg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml',
 '.mp3':'audio/mpeg','.wav':'audio/wav'
}));
export async function serve(port=8080,root=dist){
 const base=await realpath(root);
 const server=createServer(async(req,res)=>{
   res.setHeader('Cache-Control','no-store');
   res.setHeader('X-Content-Type-Options','nosniff');
   const stop=code=>{res.writeHead(code);res.end()};
   const host=req.headers.host?.split(':')[0];
   if(host!=='127.0.0.1'&&host!=='localhost')return stop(403);
   if(req.method!=='GET'&&req.method!=='HEAD'){
     res.setHeader('Allow','GET, HEAD');return stop(405)
   }
   let handle;
   try{
     const path=decodeURIComponent(req.url.split('?')[0]);
     if(!path.startsWith('/')||path.includes('\\')||path.includes('\0')||path.split('/').some(s=>s.startsWith('.')))return stop(404);
     const name=path==='/'?'index.html':path.slice(1);
     const mime=types.get(extname(name));
     if(!mime||isAbsolute(name))return stop(404);
     const file=await realpath(resolve(base,name)),rel=relative(base,file);
     if(isAbsolute(rel)||rel==='..'||rel.startsWith('..'+sep))return stop(404);
     handle=await open(file,'r');
     const info=await handle.stat();
     if(!info.isFile())return stop(404);
     res.writeHead(200,{'Content-Type':mime,'Content-Length':info.size});
     if(req.method==='HEAD')return res.end();
     await pipeline(handle.createReadStream(),res)
   }catch(error){
     if(res.headersSent||res.destroyed)return;
     if(error instanceof URIError)return stop(400);
     if(['ENOENT','ENOTDIR','EACCES','ELOOP'].includes(error.code))return stop(404);
     console.error(error);stop(500)
   }finally{await handle?.close()}
 });
 return new Promise((resolve,reject)=>{
   server.once('error',reject);
   server.listen(port,'127.0.0.1',()=>{server.off('error',reject);resolve(server)})
 })
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const port=Number(process.argv[2]??8080);
 if(!Number.isInteger(port)||port<0||port>65535)throw Error('Port zwischen 0 und 65535 angeben.');
 const server=await serve(port);
 console.log('Sammy Waldlauf läuft unter http://127.0.0.1:'+server.address().port+'/')
}
