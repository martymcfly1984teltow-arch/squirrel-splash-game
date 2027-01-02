import test from 'node:test';
import assert from 'node:assert/strict';
import {request} from 'node:http';
import {readFile} from 'node:fs/promises';
import {serve} from '../design/dev.mjs';
import {revision} from '../design/release.mjs';

async function preview(t){
 const server=await serve(0);
 t.after(()=>new Promise(resolve=>server.close(resolve)));
 const {address:hostname,port}=server.address();
 assert.equal(hostname,'127.0.0.1');
 return (path,method='GET',headers={})=>new Promise((resolve,reject)=>{
   // The raw request path lets us test traversal before URL normalization.
   request({hostname,port,path,method,headers},res=>{
     const buffers=[];
     res.on('data',chunk=>buffers.push(chunk));
     res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,body:Buffer.concat(buffers)}));
     res.on('error',reject)
   }).on('error',reject).end()
 })
}

test('Dev preview serves the published entry, worker and game assets without caching',async t=>{
 const get=await preview(t);
 const home=await get('/'+revision);
 assert.equal(home.status,200);
 assert.equal(home.headers['cache-control'],'no-store');
 assert.match(home.headers['content-type'],/^text\/html/);
 assert.deepEqual(home.body,await readFile(new URL('../dist/index.html',import.meta.url)));
 for(const [name,type] of [
   ['forest-worker.js'+revision,'text/javascript'],['trail.css'+revision,'text/css'],
   ['manifest.webmanifest','application/manifest+json'],['assets/ui.woff2','font/woff2'],
   ['brook.webp','image/webp'],['forest-air.mp3','audio/mpeg'],['water.wav','audio/wav']
 ]){
   const {status,headers,body}=await get('/'+name,'HEAD');
   assert.equal(status,200,name);
   assert.equal(headers['content-type'].split(';')[0],type);
   assert.ok(Number(headers['content-length'])>0);
   assert.equal(headers['cache-control'],'no-store');
   assert.equal(body.length,0)
 }
});

test('Dev preview rejects write methods, malformed paths and files outside the game',async t=>{
 const get=await preview(t);
 for(const path of ['/assets/','/../README.md','/%2e%2e%2fdist/index.html','/%2e%2e%5cdist/index.html','/.git/config','/missing.webp']){
   assert.equal((await get(path)).status,404,path)
 }
 assert.equal((await get('/%FF')).status,400);
 assert.equal((await get('/','POST')).status,405);
 assert.equal((await get('/','GET',{host:'example.invalid'})).status,403)
});
