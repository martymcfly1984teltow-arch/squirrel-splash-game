import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
const base=new URL('../dist/app/',import.meta.url);
const file=name=>readFile(new URL(name,base));
const current=JSON.parse(await file('manifest.webmanifest'));
const tag=current.start_url.match(/^\.\.\/(v[1-9]\d*)\/$/)[1];

for(const prefix of ['',tag+'/']){
 const page=String(await file(prefix+'index.html'));
 const manifest=JSON.parse(await file(prefix+'manifest.webmanifest'));
 const [launch,sharing]=[...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
 const label='/app/'+prefix;
 test(label+' opens the same game at root and from the GitHub project folder',()=>{
  assert.match(page,/rel="manifest" href="\.\/manifest.webmanifest"/);
  assert.match(page,/name="apple-mobile-web-app-capable" content="yes"/);
  assert.equal(manifest.display,'standalone');
  assert.equal(manifest.id,prefix?label:'./');
  for(const path of ['/app/','/squirrel-splash-game/dist/app/']){
   const parent=new URL(path,'https://example.test'),entry=new URL(prefix,parent);
   const scope=new URL(manifest.scope,entry),start=new URL(manifest.start_url,entry);
   assert.equal(start.href,new URL('../'+tag+'/',parent).href);
   for(const url of [entry,start,new URL('./zombie.html',start)])assert.ok(url.href.startsWith(scope.href));
  }
 });
 test(label+' phone and manifest icons use the numbered PNGs at the declared sizes',async()=>{
  const entry=new URL(prefix,base);
  const apple=page.match(/rel="apple-touch-icon" sizes="180x180" href="([^"]+)"/)[1];
  assert.deepEqual(manifest.icons.map(icon=>icon.sizes),['192x192','512x512']);
  for(const {src,sizes} of [...manifest.icons,{src:apple,sizes:'180x180'}]){
   const name='sammy-'+sizes.split('x')[0]+'.png';
   assert.equal(new URL(src,entry).href,new URL(tag+'/'+name,base).href);
   const png=await file(new URL(src,entry));assert.equal(png.subarray(1,4).toString(),'PNG');
   assert.equal(png.readUInt32BE(16)+'x'+png.readUInt32BE(20),sizes);
   assert.ok(!png.equals(await file(name)));
  }
 });
 test(label+' stays visible in browser, launches the game in standalone mode',async()=>{
  for(const [standalone,display] of [[false,false],[true,false],[false,true]]){
   const calls=[];
   runInNewContext(launch,{navigator:{standalone},matchMedia:q=>({matches:display&&q==='(display-mode: standalone)'}),location:{replace:u=>calls.push(u)}});
   assert.deepEqual(calls,standalone||display?[manifest.start_url]:[]);
  }
  assert.ok(String(await file(prefix+manifest.start_url+'index.html')).includes('TESTVERSION '+tag.slice(1)));
  assert.ok(page.includes('href="'+manifest.start_url+'"'));
  assert.ok(page.includes('Testversion '+tag.slice(1)));
  assert.equal(new URL(page.match(/<img src="([^"]+)"/)[1],new URL(prefix,base)).href,new URL(tag+'/sammy-512.png',base).href);
 });
 function setup(navigator){
  const nodes={};
  for(const id of ['copy','share','manual','notice'])nodes[id]={addEventListener:(type,fn)=>nodes[id][type]=fn,focus(){},select(){}};
  runInNewContext(sharing,{URL,document:{getElementById:id=>nodes[id]},navigator,location:{href:'https://example.test'+label+'?source=test#x'}});
  return nodes;
 }
 test(label+' share and copy preserve the chosen link without query or fragment',async()=>{
  const out=[];
  const controls=setup({share:({url})=>out.push(url),clipboard:{writeText:s=>out.push(s)}});
  await controls.share.click();await controls.copy.click();
  assert.deepEqual(out,['https://example.test'+label,'https://example.test'+label]);
  const fallback=setup({});await fallback.share.click();assert.equal(fallback.manual.value,out[0]);
  const cancel=setup({share:()=>{throw {name:'AbortError'}},clipboard:{writeText:s=>out.push(s)}});
  await cancel.share.click();assert.equal(out.length,2);
 });
}
test('V55 keeps its own launch URL and icon even after the rolling version advances',async()=>{
 const fixed=JSON.parse(await file('v55/manifest.webmanifest'));
 assert.equal(fixed.id,'/app/v55/');
 assert.equal(fixed.start_url,'../../v55/');
 assert.equal(fixed.icons[0].src,'sammy-192.png');
 const page=String(await file('v55/index.html'));
 assert.ok(page.includes('href="./sammy-180.png"'));
 assert.ok(page.includes("location.replace('../../v55/')"));
});
test('Install pages, game, side modes and redirects show the current art and correct manifest',async()=>{
 const artwork=await file('squirrel-splash.jpg');
 assert.deepEqual([...artwork.subarray(0,2)],[255,216]);
 assert.ok(!artwork.includes('Exif')&&!artwork.includes('xap/1.0'));
 assert.deepEqual(await file('../apple-touch-icon.png'),await file('sammy-180.png'));
 for(const path of ['index.html','../index.html',tag+'/index.html',...['index.html','zombie.html'].map(p=>current.start_url+p)]){
  const html=String(await file(path)),origin=new URL(path,base);
  const manifest=(path.includes(tag+'/')?tag+'/':'')+'manifest.webmanifest';
  for(const [rel,asset] of [['apple-touch-icon',tag+'/sammy-180.png'],['manifest',manifest],['icon',tag+'/sammy-192.png']]){
   const link=html.split('<link rel="'+rel+'"')[1].split('>')[0];
   assert.equal(new URL(link.match(/href="([^"]+)"/)[1],origin).href,new URL(asset,base).href);
  }
  assert.ok(html.includes('property="og:image" content="https://squirrel-splash-21.enthusiastichelix.chatgpt.site/app/'+tag+'/sammy-512.png"'));
  assert.ok(html.includes('name="apple-mobile-web-app-capable" content="yes"'));
 }
});
