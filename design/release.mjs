// Refresh the browser release when the major version or module list changes.
// Relative imports in the Node tests and the art pipeline keep their identity.
import {readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../dist/',import.meta.url));
const major=JSON.parse(readFileSync(root+'../package.json')).version.split('.')[0];
export const revision='?v='+major;
export function release(){
 const names=readdirSync(root).filter(f=>f.endsWith('.js')&&f!=='portrait-mode.js'&&f!=='forest-worker.js').sort();
 const imports=Object.fromEntries(names.map(name=>['./'+name,'./'+name+revision]));
 const map='<script type="importmap">'+JSON.stringify({imports},null,1)+'</script>';
 const tag=(_,left,file)=>left+file+revision;
 const files={};
 const read=name=>readFileSync(root+name,'utf8');
 // All visible stamps and app icons follow the package version.
 const stamp=name=>read(name).replace(/(sammy-v|Sammy V|Waldlauf V|Waldlauf · V|Waldlauf-V|Version |>V)\d+/g,(_,label)=>label+major);
 for(const name of ['manifest.webmanifest','backup.js','game.js'])files[name]=stamp(name);
 files['index.html']=stamp('index.html').replace(/<script type="importmap">[\s\S]*?<\/script>\n?/,'')
   .replace(/((?:href|src)=")([^"?]+\.(?:webmanifest|css|js))(?:\?v=\d+)?"/g,(...args)=>tag(...args)+'"')
   .replace('<script type="module"',map+'\n<script type="module"');
 // Module workers have their own module map, outside that of the document.
 files['forest3d.js']=read('forest3d.js').replace(/(new Worker\(new URL\(')(\.\/forest-worker\.js)(?:\?v=\d+)?/g,tag);
 files['forest-worker.js']=read('forest-worker.js').replace(/((?:from |import\()')(\.\/[\w-]+\.js)(?:\?v=\d+)?/g,tag);
 files['scene.js']=read('scene.js').replace(/a\.decoding='async';a\.src=key(?:\+'\?v=\d+')?/, "a.decoding='async';a.src=key+'"+revision+"'");
 return files
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 for(const [name,value] of Object.entries(release()))writeFileSync(root+name,value)
}
