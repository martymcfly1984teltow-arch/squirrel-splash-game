// Run with Node and ImageMagick 7 after setting the current manifest's start_url.
// Each release has its own install page and icons. Never paint over a previous icon.
import {execFileSync} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';

const here=fileURLToPath(new URL('.',import.meta.url));
const root=join(here,'../../dist');
const app=join(root,'app');
const read=path=>readFileSync(path,'utf8');
const writeJSON=(path,object)=>writeFileSync(path,JSON.stringify(object,null,2)+'\n');
const current=join(app,'manifest.webmanifest');
const manifest=JSON.parse(read(current));
const tag=manifest.start_url.match(/^\.\.\/(v[1-9]\d*)\/$/)?.[1];
if(!tag || !existsSync(join(root,tag,'index.html')))throw Error('Missing game for '+manifest.start_url);
const pinned=join(app,tag);
mkdirSync(pinned,{recursive:true});
const sizeList=[180,192,512];
for(const size of sizeList){
  const filename='sammy-'+size+'.png';
  // Keep the approved v55 artwork. Reuse its gold frame with the release number on later builds.
  const label=[join(here,'label.png')];
  if(tag!=='v55')label.push('-fill','#032c5c','-draw','roundrectangle 38,17 276,130 20,20',
    '(', '-background','none','-fill','white','-font','DejaVu-Sans-Bold-Oblique',
    '-pointsize','120','label:'+tag,'-trim','+repage','-resize','226x90',')',
    '-gravity','center','-compose','over','-composite','-gravity','northwest');
  const margin=Math.round(.061*size);
  execFileSync('magick',[join(app,filename),'(',...label,
    '(','-size','310x148','xc:black','-fill','white','-draw','roundrectangle 1,1 308,146 60,60',')',
    '-alpha','off','-compose','CopyOpacity','-composite','-resize',String(Math.round(size*.32)),')',
    '-gravity','southeast','-geometry','+'+margin+'+'+margin,'-compose','over','-composite',
    '-strip','-depth','8','PNG24:'+join(pinned,filename)]);
}
const icons=[192,512].map(size=>({src:'sammy-'+size+'.png',sizes:size+'x'+size,type:'image/png'}));
const fixed={...manifest,id:'/app/'+tag+'/',name:'Squirrel Splash '+tag,
  start_url:'../../'+tag+'/',scope:'../../',icons};
writeJSON(join(pinned,'manifest.webmanifest'),fixed);
writeJSON(current,{...manifest,icons:icons.map(icon=>({...icon,src:tag+'/'+icon.src}))});

function metadata(html,iconDir,manifestDir){
  const href=(rel,url)=>html=html.replace(new RegExp('(<link rel="'+rel+'"[^>]*href=")[^"]+"'),'$1'+url+'"');
  href('apple-touch-icon',iconDir+'sammy-180.png');
  href('icon',iconDir+'sammy-192.png');
  href('manifest',manifestDir+'manifest.webmanifest');
  return html.replace(/(property="og:image" content="https:\/\/[^/]+\/app\/)[^"]+/, '$1'+tag+'/sammy-512.png')
    .replace(/property="og:image:type" content="[^"]+"/,'property="og:image:type" content="image/png"')
    .replace(/(property="og:image:(?:width|height)" content=")\d+"/g,(_,p)=>p+'512"');
}
const template=read(join(app,'index.html'));
function installPage(dir,launch){
  const iconDir=dir===app?'./'+tag+'/':'./';
  const page=metadata(template,iconDir,'./')
    .replace(/<img src="[^"]+"/,'<img src="'+iconDir+'sammy-512.png"')
    .replace(/location\.replace\('[^']+'\)/,"location.replace('"+launch+"')")
    .replace(/class="action play" href="[^"]+"/,'class="action play" href="'+launch+'"')
    .replace(/Testversion \d+/g,'Testversion '+tag.slice(1))
    .replace(/<title>[^<]+<\/title>/,'<title>Squirrel Splash '+tag+' – Sammy auf dem Home-Bildschirm</title>');
  writeFileSync(join(dir,'index.html'),page);
}
installPage(app,manifest.start_url);
installPage(pinned,fixed.start_url);
const home=join(root,'index.html');
writeFileSync(home,metadata(read(home),'./app/'+tag+'/','./app/'));
for(const name of ['index.html','zombie.html']){
  const path=join(root,tag,name);
  const dir='../app/'+tag+'/';
  if(existsSync(path))writeFileSync(path,metadata(read(path),dir,dir));
}
console.log('Squirrel Splash '+tag+' · /app/'+tag+'/');
