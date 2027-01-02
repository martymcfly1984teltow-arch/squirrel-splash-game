// Bake the animated WebGL rig for Canvas devices. Run from the project root
// with node design/reaktionen.mjs. Nothing in this file runs on a phone.
import {createRequire} from 'node:module';
import {pages} from './trim.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {sammy} from '../dist/animal.js';
import {Mesh} from '../dist/mesh.js';
import {raster} from './raster.mjs';
import {visitor,create} from '../dist/trail.js';
import {GROOM,reactions} from '../dist/reactions.js';
import {clip} from '../dist/atlas.js';
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');
// Leave overscan for long whiskers, a bristling tail and raised ears.
// Only cropped pixels ship. The original ground anchor remains fixed.
const margin=24,{cols,rows,steps}=clip;
const w=clip.width+2*margin,h=clip.height+2*margin,cx=clip.cx+margin,cy=clip.cy+margin;
const mesh=new Mesh(52000),{draw,depth,scale,W,H}=raster({...clip,width:w,height:h,cx,cy});
const {cos,sin}=Math;
const s=visitor(create());
const ids=Object.keys(reactions);
function frame(id,t){
 const angle=({listen:2.43,reach:2.67,wash:2.33,wink:2.96,peek:2.93,warm:2.71,yawn:2.48,sneeze:2.41,wave:3.26,brush:2.88,stretch:2.24,pack:2.02,bow:2.53,startle:2.8,no:3.01,watch:2.95,cuddle:2.56,joy:2.87})[id]||2.1;
 const pose={origin:[0,0,0],x:[cos(angle),0,sin(angle)],y:[0,1,0],z:[sin(angle),0,-cos(angle)],
   tree:0,air:0,angle:0,load:0,scale:1,arcTime:-1,pivot:0};
 s.gesture={id,side:1};s.groom=GROOM-t;s.time=t+1.6;
 sammy(mesh.clear(),s,pose,true);
 return draw(mesh)
}
if(process.argv[2]==='--inspect'){
 const inspect=ids.slice(Number(process.argv[3]||0));
 const strip=createCanvas(5*w,inspect.length*h),sk=strip.getContext('2d');
 sk.fillStyle='#213831';sk.fillRect(0,0,strip.width,strip.height);
 sk.imageSmoothingQuality='high';
 for(const [row,id] of inspect.entries())for(const [col,t] of [.36,.67,.91,1.35,1.72].entries()){
   sk.drawImage(frame(id,t),col*w,row*h,w,h)
 }
 writeFileSync('design/reaktionen.png',strip.toBuffer('image/png'))
}else{
 const pack=pages('wild',w,h,cols,rows,78);
 for(const id of ids)for(let f=0;f<steps;f++){
   const t=.16+f*(GROOM-.28)/(steps-1);
   const image=frame(id,t);
   for(let i=0;i<depth.length;i++)if(depth[i]>-Infinity&&
       (i%W<scale||i%W>=W-scale||i<W*scale||i>=W*(H-scale)))throw Error('Clipped '+id+' '+f);
   pack.push(image)
 }
 const {frames,sheets}=pack.finish();
 const atlas='dist/atlas.js',start=readFileSync(atlas,'utf8').split('// Additional Canvas poses')[0];
 const list=frames.map(([page,x,y,l,t,a,b])=>[page,x,y,a,b,l-cx,t-cy]);
 writeFileSync(atlas,start+'// Additional Canvas poses from design/reaktionen.mjs.\n'+
   'export const clip={start:frames.length,width:194,height:160,cx:97,cy:148,size:91,steps:32,cols:8,rows:12};\n'+
   'const initial=sheets.length;\nsheets.push(...'+JSON.stringify(sheets)+');\n'+
   'for(const [page,...cell] of [\n'+list.map(row=>JSON.stringify(row)).join(',\n')+'\n])frames.push([initial+page,...cell]);\n')
}
