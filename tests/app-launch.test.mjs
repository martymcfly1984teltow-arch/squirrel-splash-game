import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
const base=new URL('../dist/app/',import.meta.url);
const file=name=>readFile(new URL(name,base));
const page=String(await file('index.html'));
const manifest=JSON.parse(await file('manifest.webmanifest'));
const [launch,sharing]=[...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
test('Home Screen app and its links work at root and from the GitHub project folder',()=>{
 assert.match(page,/rel="manifest" href=".\/manifest.webmanifest"/);
 assert.match(page,/name="apple-mobile-web-app-capable" content="yes"/);
 assert.equal(manifest.display,'standalone');
 for(const path of ['/app/','/squirrel-splash-game/dist/app/']){
  const entry=new URL(path,'https://example.test');
  const scope=new URL(manifest.scope,entry),start=new URL(manifest.start_url,entry);
  assert.equal(start.href,new URL('../v51/',entry).href);
  assert.equal(new URL(manifest.id,entry).href,entry.href);
  for(const url of [entry,start,new URL('./zombie.html',start)])assert.ok(url.href.startsWith(scope.href));
 }
});
test('Phone icon and both manifest icons are real PNGs of the declared size',async()=>{
 assert.match(page,/rel="apple-touch-icon" sizes="180x180" href=".\/sammy-180.png"/);
 for(const {src,sizes} of [...manifest.icons,{src:'sammy-180.png',sizes:'180x180'}]){
  const png=await file(src);assert.equal(png.subarray(1,4).toString(),'PNG');
  assert.equal(png.readUInt32BE(16)+'x'+png.readUInt32BE(20),sizes);
 }
});
test('Install page stays visible in browser, launches the game in standalone mode',async()=>{
 for(const [standalone,display] of [[false,false],[true,false],[false,true]]){
  const calls=[];
  runInNewContext(launch,{navigator:{standalone},matchMedia:q=>({matches:display&&q==='(display-mode: standalone)'}),location:{replace:u=>calls.push(u)}});
  assert.deepEqual(calls,standalone||display?[manifest.start_url]:[]);
 }
 assert.match(String(await file(manifest.start_url+'index.html')),/TESTVERSION 51/);
 assert.ok(page.includes('href="'+manifest.start_url+'"'));
});
function setup(navigator){
 const nodes={};
 for(const id of ['copy','share','manual','notice'])nodes[id]={addEventListener:(type,fn)=>nodes[id][type]=fn,focus(){},select(){}};
 runInNewContext(sharing,{URL,document:{getElementById:id=>nodes[id]},navigator,location:{href:'https://example.test/app/?source=test#x'}});
 return nodes;
}
test('Share and copy use only the public link and never include the query or fragment',async()=>{
 const out=[];
 const controls=setup({share:({url})=>out.push(url),clipboard:{writeText:s=>out.push(s)}});
 await controls.share.click();await controls.copy.click();
 assert.deepEqual(out,['https://example.test/app/','https://example.test/app/']);
 const fallback=setup({});await fallback.share.click();assert.equal(fallback.manual.value,out[0]);
 const cancel=setup({share:()=>{throw {name:'AbortError'}},clipboard:{writeText:s=>out.push(s)}});
 await cancel.share.click();assert.equal(out.length,2);
});
