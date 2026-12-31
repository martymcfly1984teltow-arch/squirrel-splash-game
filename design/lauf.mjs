// Project the articulated rig into tightly packed pages for Canvas devices.
// Run from the repository root with node design/lauf.mjs.
import {createRequire} from 'node:module';
import {writeFileSync,readFileSync,readdirSync,unlinkSync} from 'node:fs';
import {sammy} from '../dist/animal.js';
import {Mesh,TAU,cross} from '../dist/mesh.js';
import {create,visitor,smooth,RAKE,SCOOP} from '../dist/trail.js';
import {raster} from './raster.mjs';
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');
const {floor,sin,cos,min,max,PI}=Math;
const mesh=new Mesh(52000),base=create();
base.openingPose=0;
function frame(index,family){
 const s={...base,time:1.75,drive:0},pose={origin:[0,0,0],tree:0,air:0,angle:0,load:0,scale:1,arcTime:-1,pivot:0};
 let yaw=index%40*TAU/40,pitch=0;
 if(family==='portrait'){
   Object.assign(s,visitor(base),{portrait:true,time:1.65});
   yaw=PI-index*TAU/64
 }else if(family==='fast'){
   s.drive=1;s.rapid=+(index>=192);s.crouch=1-s.rapid;
   s.gait=floor(index%192/16)/12;s.time=1.6+s.gait*.42;
   yaw=index%16*TAU/16
 }else if(index<1440){
   const phase=floor(index/40);
   if(phase<16){
     s.drive=1;s.gait=phase/16;s.time=1.49+.53*s.gait
   }else if(phase<20){
     s.time=1.6+(phase-16)*.44
   }else if(phase<24){
     s.drive=(phase-20)/4;s.gait=.32;s.crouch=.13*s.drive
   }else if(phase<34){
     const t=(phase-24)/9;
     pose.arcTime=t;pose.air=smooth(t*6)*smooth((1-t)*6);
     pose.angle=pose.air*(.39-.79*t);s.gait=t<.5?.92:.31;s.drive=1;
     s.crouch=.36*(1-pose.air)
   }else{s.bank=phase===34?-.8:.8;s.spin=5*s.bank;s.drive=.54}
 }else if(index<1632){
   s.mode='climb';s.drive=1;s.rise=1;s.gait=index%16/16;
   pitch=PI/2;pose.tree=1;yaw=floor((index-1440)/16)*TAU/12
 }else if(index<1648){
   s.mode='digging';s.elapsed=RAKE+SCOOP*(1+2*index%32/16);s.time=s.elapsed;
   yaw=PI/2
 }else if(index<1672){
   const t=(index-1648)%12/11;
   pitch=(1-t)*PI/2;pose.tree=1-t;yaw=(index>=1660?PI:0)*(1-t)+PI*.5*t
 }else if(index<1704){
   pitch=PI/2;pose.tree=1;s.drive=1;s.rise=index<1688?1:-1;
   yaw=(index<1688?0:PI)+.37;s.gait=index%16/16
 }else if(index<1944){
   s.creep=s.drive=1;s.gait=floor((index-1704)/20)/12;
   yaw=(index-1704)%20*TAU/20;s.time=1.6+.84*s.gait
 }else{
   const stage=floor((index-1944)/40);
   s.poise=min(1,stage/4);s.time=stage===7?3.08:stage===6?2.36:stage===5?.49:1.6;
   yaw=(index-1944)%40*TAU/40
 }
 pose.y=[0,cos(pitch),sin(pitch)];
 pose.z=[sin(yaw),sin(pitch)*cos(yaw),-cos(pitch)*cos(yaw)];
 pose.x=cross(pose.z,pose.y);
 sammy(mesh.clear(),s,pose,true);
 return mesh
}
function pack(family,count,unit=96){
 const cx=2*unit,cy=2*unit,w=2*cx,h=2*cy;
 const {draw,pixels}=raster({width:w,height:h,cx,cy,size:unit,portrait:family==='portrait'},2);
 const frames=[],sheets=[],prefix=family==='fast'?'wild-run':family==='portrait'?'turn':'motion';
 const width=family==='portrait'?1950:1370,limit=family==='portrait'?1830:1440;
 const data=new Uint8ClampedArray(width*limit*4);
 let x=2,y=2,line=0;
 function flush(){
   const key=prefix+'-'+sheets.length+'.webp',height=y+line+2;
   const paper=createCanvas(width,height),ctx=paper.getContext('2d');
   const bitmap=ctx.createImageData(width,height);bitmap.data.set(data.subarray(0,width*height*4));
   ctx.putImageData(bitmap,0,0);
   let quality=89,encoded;
   do{encoded=paper.toBuffer('image/webp',quality);quality-=4}while(encoded.length>=798000&&quality>=69);
   if(encoded.length>=800000)throw Error('Oversized page '+key);
   writeFileSync('dist/'+key,encoded);sheets.push([key,width,height]);
   console.log(key,frames.length,encoded.length);
   data.fill(0);x=y=2;line=0
 }
 for(let i=0;i<count;i++){
   const model=frame(i,family);
   let l=w,r=0,t=h,b=0;
   for(let j=0;j<model.n*12;j+=12){
     const a=cx+model.v[j]*unit,d=cy-(model.v[j+1]-.08*model.v[j+2])*unit;
     l=min(l,a);r=max(r,a);t=min(t,d);b=max(b,d)
   }
   l=floor(l)-1;t=floor(t)-1;r=Math.ceil(r)+2;b=Math.ceil(b)+2;
   if(l<1||r>w||t<1||b>h||!Number.isFinite(l+t+r+b))throw Error('Clipped '+family+' '+i+' '+[l,r,t,b]);
   const a=r-l,d=b-t;
   if(x+a+2>width){y+=line+3;line=0;x=2}
   if(y+d+2>limit)flush();
   draw(model);
   for(let v=0;v<d;v++){
     const j=((v+t)*w+l)*4;
     data.set(pixels.data.subarray(j,j+a*4),((y+v)*width+x)*4)
   }
   frames.push([sheets.length,x,y,a,d,l-cx,t-cy]);line=max(line,d);x+=a+3
 }
 if(line)flush();
 const used=new Set(sheets.map(([key])=>key));
 for(const key of readdirSync('dist')){
   if(new RegExp('^'+prefix+'-[0-9]+\\.webp$').test(key)&&!used.has(key))unlinkSync('dist/'+key)
 }
 return 'export const sheets='+JSON.stringify(sheets)+';\nexport const frames=[\n'+frames.map(row=>JSON.stringify(row)).join(',\n')+'\n];\n'
}
if(!process.argv[2]||process.argv[2]==='portrait')writeFileSync('dist/turn.js',pack('portrait',64,284));
if(!process.argv[2]||process.argv[2]==='fast'){
 const original=readFileSync('dist/atlas.js','utf8');
 writeFileSync('dist/atlas.js',original.split('export const sheets')[0]+pack('fast',384)+'\n'+original.slice(original.indexOf('// Additional Canvas poses')));
 for(let i=1;i<=3;i++)if(readdirSync('dist').includes('wild-'+i+'.webp'))unlinkSync('dist/wild-'+i+'.webp')
}
if(!process.argv[2]||process.argv[2]==='motion')writeFileSync('dist/sammy.js',pack('motion',2264));
