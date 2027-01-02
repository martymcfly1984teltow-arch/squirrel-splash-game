// Project the articulated rig into tightly packed pages for Canvas devices.
// Run from the repository root with node design/lauf.mjs.
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {writeFileSync,readFileSync,readdirSync,unlinkSync} from 'node:fs';
import {sammy} from '../dist/animal.js';
import {Mesh,TAU,cross} from '../dist/mesh.js';
import {create,visitor,smooth,launchCompression,LOAD,RAKE,SCOOP,SETTLE} from '../dist/trail.js';
import {raster} from './raster.mjs';
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');
const {floor,sin,cos,min,max,PI}=Math;
const mesh=new Mesh(52000),base=create();
base.openingPose=0;
// Match the Canvas branch camera. Offsets are also used by trackedPose,
// water steps and the two side views of the bark in scene.js.
function leap(s,pose,i){
 let yaw=PI*.5,pitch=0;
 // Keep the 330 original side views addressable. During the chase,
 // rotate with the camera through push-off and follow the first paw
 // contact from behind before rejoining the standard recovery.
 if(i<18||i>=330&&i<338){
   const t=i<18?i/17:(i-330)/7;
   if(i>=330)yaw=1.02*(1-smooth(t));
   s.mode='swing';s.elapsed=t*LOAD;s.launch=LOAD;pose.arcTime=0;
   pose.load=launchCompression(s.elapsed-s.launch);
 }else if(i>=338){
   const age=.32*(i-338)/9;
   s.mode='top';s.impact=SETTLE-age;s.time+=age;yaw=0
 }else if(i<60||i>=114&&i<178||i>=274){
   const drop=i>=114&&i<178;
   const t=drop?(i-114)/63:i>=274?(i-274)/55:(i-18)/41;
   s.mode='swing';s.launch=0;s.elapsed=t*.84;pose.arcTime=t;
   pose.air=smooth(t*7.9)*smooth((1-t)*7.1);
   const v=drop?.29-1.42*t:i>=274?.28-1.19*t:.63-1.26*t;
   pose.angle=pose.air*max(-.88,min(.6,v));
   if(drop)yaw*=1-.56*smooth(t);
   s.time+=t*.84
 }else if(i<82){
   const t=(i-60)/21,turn=smooth((t*SETTLE-.081)/(SETTLE-.081));
   s.mode='top';s.impact=SETTLE*(1-t);s.time+=t*SETTLE;
   pose.pivot=sin(turn*PI);yaw+=turn*PI
 }else if(i<114){
   s.mode='water';s.drive=1;s.gait=(i-82)%16/16;
   yaw=i>=98?-PI*.5:PI*.5;s.time+=s.gait*.39
 }else if(i<202||i>=250){
   const t=(i<202?i-178:i-250)/23;
   yaw=PI*.22*(1-smooth(t))*(i<202?1:-1);
   s.impact=SETTLE*(1-t);s.time+=t*SETTLE
 }else{
   const down=i>=226;
   pitch=PI*.5;yaw=down?PI+.32:.32;
   s.mode='climb';s.drive=1;s.rise=down?-1:1;
   s.gait=(i-202)%24/24;s.time+=s.gait*.72;pose.tree=1
 }
 return {yaw,pitch}
}
function frame(index,family){
 const s={...base,time:1.75,drive:0},pose={origin:[0,0,0],tree:0,air:0,angle:0,load:0,scale:1,arcTime:-1,pivot:0};
 let yaw=index%40*TAU/40,pitch=0;
 if(family==='watch'){
   // Actual seated poses at the most common chase-camera heading.
   // Bake the whole listening movement rather than stretching one frame.
   s.poise=1;s.time=.79+index/12;s.still=2+s.time;yaw=0
 }else if(family==='river'){
   // Slim the wet brush and pose the real rig for swimming and hanging.
   // Keep the 8-way swim in its own pages, loaded only at a pool.
   const swim=index<64,grasp=index>=64&&index<80;
   const shake=index>=80,wet=grasp?0:1;
   s.valley={wet,swim,dive:0,swing:grasp?(index-64)/15:null,shake:shake?1-(index%12)/12:0};
   s.drive=swim?.78:0;
   s.time=swim?(index%8)/8*TAU/8.6:1.75+index*.018;
   yaw=swim?floor(index/8)*PI/4:grasp||index<92?0:PI
 }else if(family==='leap'){
   ({yaw,pitch}=leap(s,pose,index))
 }else if(family==='sill'){
   // Near the moving camera a full stride covers several hundred pixels.
   // Bake the actual paws and the two turns into the rug pose in both views.
   const back=index>=23,n=index%23,gather=n>=16?1-(n-16)/7:0;
   Object.assign(s,visitor(base),{atHearth:true,poise:smooth(gather),drive:1-smooth(gather),
     gait:n<16?n/16:.33*(1-gather),time:1.76+n*.037});
   const heading=back?0:PI;
   yaw=heading+(PI-.53-heading)*smooth(gather)
 }else if(family==='hearth'){
   Object.assign(s,visitor(base),{atHearth:true,time:1.55+index*.17});
   pose.blink=index===6?1:0;
   if(index>6)s.sleep=(index-6)/5;
   yaw=index>6?PI-1.09:PI-.53-.043*sin(index*.88)
 }else if(family==='portrait'||family==='detail'){
   Object.assign(s,visitor(base),{portrait:true,time:1.65});
   if(family==='detail'){
     pose.blink=[0,.53,1][index];s.zoom=1;index=6
   }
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
 // Bake the steady airflow from the live rig at each pace. A Canvas
 // frame has no physics history of its own.
 s.furFlow=s.drive*(.47+.39*s.rapid);
 sammy(mesh.clear(),s,pose,true);
 return mesh
}
// Keep the public frame numbers stable. The Canvas renderer needs every
// direction of three basic poses immediately, then a whole stride at one
// heading, not all forty headings for each successive step.
function packingOrder(family,count){
 const order=new Set();
 if(family==='motion'){
   for(const first of [8*40,28*40,2104]){
     for(let i=first;i<first+40;i++)order.add(i)
   }
   order.add(1440);
   for(let j=0;j<40;j++){
     const yaw=j%2?40-(j+1)/2:j/2;
     for(let frame=0;frame<24;frame++)order.add(frame*40+yaw)
   }
 }
 for(let i=0;i<count;i++)order.add(i);
 return order
}
// A little extra sampling for phone close-ups. The 96-unit logical
// pivot stays fixed so the gait and all paw contact points stay in sync.
function pack(family,count,unit=104){
 const near=family==='detail',portrait=family==='watch'||family==='portrait'||family==='hearth'||family==='sill'||near;
 const cx=near?Math.ceil(1.59*unit):2*unit,cy=near?Math.ceil(1.38*unit):2*unit;
 const w=2*cx,h=near?Math.ceil(unit*1.6):2*cy;
 const {draw,pixels}=raster({width:w,height:h,cx,cy,size:unit,portrait},2);
 const frames=[],sheets=[],prefix=family==='watch'?'watch':family==='river'?'river':family==='sill'?'sill':family==='hearth'?'hearth':family==='fast'?'wild-run':near?'focus':portrait?'turn':family==='leap'?'leap':'motion';
 // Three seated poses per row keep all twelve hearth frames together,
 // including the longer ear tufts, on a single page under 2048 px.
 const width=family==='hearth'?1624:portrait?1950:1370;
 const limit=family==='hearth'?2020:portrait?1920:1440;
 const data=new Uint8ClampedArray(width*limit*4);
 let x=2,y=2,line=0,packed=0;
 function flush(){
   const height=y+line+2;
   const paper=createCanvas(width,height),ctx=paper.getContext('2d');
   const bitmap=ctx.createImageData(width,height);bitmap.data.set(data.subarray(0,width*height*4));
   ctx.putImageData(bitmap,0,0);
   let quality=near?94:portrait?88:79,encoded;
   do{encoded=paper.toBuffer('image/webp',quality);quality-=4}while(encoded.length>=798000&&quality>=69);
   if(encoded.length>=800000)throw Error('Oversized page '+prefix+' '+sheets.length);
   // A change in one pose can repack an entire page. Never let a browser
   // use the previous pixels at the new frame coordinates.
   const tag='-'+createHash('sha256').update(encoded).digest('hex').slice(0,12);
   const key=prefix+'-'+sheets.length+tag+'.webp';
   writeFileSync('dist/'+key,encoded);sheets.push([key,width,height]);
   console.log(key,packed,encoded.length);
   data.fill(0);x=y=2;line=0
 }
 for(const i of packingOrder(family,count)){
   if(family==='sill'&&i===23&&line)flush();
   const model=frame(i,family);
   let l=w,r=0,t=h,b=0;
   for(let j=0;j<model.n*12;j+=12){
     const a=cx+model.v[j]*unit,d=cy-(model.v[j+1]-.08*model.v[j+2])*unit;
     l=min(l,a);r=max(r,a);t=min(t,d);b=max(b,d)
   }
   l=floor(l)-1;t=floor(t)-1;r=Math.ceil(r)+2;b=Math.ceil(b)+2;
   // A folded hind paw may sit just above the bottom of the projection.
   // Keep the pivot inside each landing frame as the camera turns.
   if(family==='leap'&&i>=330)b=max(b,cy+1);
   if(l<1||r>w||t<1||b>h||!Number.isFinite(l+t+r+b))throw Error('Clipped '+family+' '+i+' '+[l,r,t,b]);
   const a=r-l,d=b-t;
   if(x+a+2>width){y+=line+3;line=0;x=2}
   if(y+d+2>limit)flush();
   draw(model);
   for(let v=0;v<d;v++){
     const j=((v+t)*w+l)*4;
     data.set(pixels.data.subarray(j,j+a*4),((y+v)*width+x)*4)
   }
   frames[i]=[sheets.length,x,y,a,d,l-cx,t-cy];packed++;line=max(line,d);x+=a+3
 }
 if(line)flush();
 const used=new Set(sheets.map(([key])=>key));
 for(const key of readdirSync('dist')){
   if(new RegExp('^'+prefix+'-[0-9]+(?:-[a-f0-9]{12})?\\.webp$').test(key)&&!used.has(key))unlinkSync('dist/'+key)
 }
 if(portrait)return {sheets,frames};
 const describe=(name,rows)=>'export const '+name+'=[\n'+rows.map(row=>JSON.stringify(row)).join(',\n')+'\n];\n';
 const rear=family==='leap'?describe('rear',frames.splice(330)):'';
 return 'export const sheets='+JSON.stringify(sheets)+';\n'+describe('frames',frames)+rear
}
if(!process.argv[2]||['portrait','hearth'].includes(process.argv[2])){
 let sheets,frames,near;
 if(process.argv[2]==='hearth'){
   const old=await import('../dist/turn.js');
   sheets=old.sheets.filter(([name])=>!name.startsWith('hearth-'));
   frames=old.frames;near=old.near
 }else{
   const turn=pack('portrait',64,376),focus=pack('detail',3,680);
   sheets=[...turn.sheets,...focus.sheets];frames=turn.frames;
   near=focus.frames.map(([page,...rest])=>[page+turn.sheets.length,...rest])
 }
 const home=pack('hearth',12,400);
 const hearth=home.frames.map(([page,...rest])=>[page+sheets.length,...rest]);
 const data={sheets:[...sheets,...home.sheets],frames,near,hearth};
 writeFileSync('dist/turn.js',Object.entries(data).map(([k,value])=>'export const '+k+'=[\n'+
   value.map(r=>JSON.stringify(r)).join(',\n')+'\n];\n').join(''))
}
if(!process.argv[2]||process.argv[2]==='watch'){
 const group=pack('watch',24,196);
 writeFileSync('dist/idle-poses.js',Object.entries(group).map(([k,value])=>'export const '+k+'=[\n'+
   value.map(r=>JSON.stringify(r)).join(',\n')+'\n];\n').join(''))
}
if(!process.argv[2]||process.argv[2]==='sill'){
 const group=pack('sill',46,248);
 writeFileSync('dist/threshold.js',Object.entries(group).map(([k,value])=>'export const '+k+'=[\n'+
   value.map(r=>JSON.stringify(r)).join(',\n')+'\n];\n').join(''))
}
if(!process.argv[2]||process.argv[2]==='leap')writeFileSync('dist/jump-poses.js',pack('leap',348));
if(!process.argv[2]||process.argv[2]==='fast'){
 const original=readFileSync('dist/atlas.js','utf8');
 writeFileSync('dist/atlas.js',original.split('export const sheets')[0]+pack('fast',384)+'\n'+original.slice(original.indexOf('// Additional Canvas poses')));
 for(let i=1;i<=3;i++)if(readdirSync('dist').includes('wild-'+i+'.webp'))unlinkSync('dist/wild-'+i+'.webp')
}
if(!process.argv[2]||process.argv[2]==='river')writeFileSync('dist/river-poses.js',pack('river',104));
if(!process.argv[2]||process.argv[2]==='motion')writeFileSync('dist/sammy.js',pack('motion',2264));
