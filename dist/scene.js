'use strict';
import {sheets as watchSheets,frames as watchFrames} from './idle-poses.js';
import {LOG,chopPose} from './windfall.js';
import {OAK_RAMP,rampX,rampHeight,roofHeight,plan} from './trail.js';
import {jumpLens} from './ground-lens.js';
import {jumpMotion} from './ground-jump.js';
import {logSkin,windfall,splitWood} from './windfall-canvas.js';
import {flowers2D} from './verge.js';
import {thresholdDetail,climbDetail,oakDeck} from './oak-canvas.js';
import {goldenPaws,fernCache,mouseTrails,mousePose} from './seasons.js';
import {jumpGuide,runGuide} from './jump-guide.js';
import {digIcon} from './badges.js';
import {findArt,fork as carrySling} from './sling-art.js';
import {hasPlan,hasSling,canTakePlan,hasFind,kitFinds} from './trail.js';
import {carePose} from './reactions.js';
import {roomMark} from './districts.js';
import {hike,landscape,orbitGrove,woodBundle,workDrawing,basketDrawing,buildCloseup,valley} from './paths-canvas.js';
import {bench,basket,parts,inForest,cargo,brookAt,SOURCE,SINK,canDrink,drinkPose,mapTarget,trailLights} from './trail.js';
import {brookStation,openWater,droplet,FISH,sampleShoal,floatingLeaves,stirWater,lilyPads,padPose,muzzleDrop} from './water.js';
import {waterBand,waterMirror} from './water-art.js';
import {roomLife,roomWindow,atmosphere,thresholdLife} from './habitat.js';
import {mapView} from './map.js';
import {meadows,createGlade,flutter,butterfly} from './glade.js';
import {limbArt,bakeLimb,bakeCollar} from './limb-art.js';
import {branchLift,limbLength,HEIGHT,padTiming,strideLength} from './trail.js';
import {lens,followDrop,chaseLens} from './bough.js';
import {sheets as closeSheets,frames as closeFrames,rear} from './jump-poses.js';
import {sheets as sillSheets,frames as sillFrames} from './threshold.js';
import {sheets as turnSheets,frames as turnFrames,near as nearFrames,hearth as hearthFrames} from './turn.js';
import {UNDER,OVER,HALF_DECK,deck,LINKS,routePoint,elevation,passageAt,woodRadius} from './trail.js';
import {PORCH,DOOR_PATH,curios,owns,bedside,shelf,HOME_RADIUS,HOME_LENGTH,HOME_GATE,homeGap,ringScale,exits,LOAD,SETTLE,denTools,digging,reachableTool} from './trail.js';
import {sheets as base,frames as ordinary} from './sammy.js';
import {sheets as extra,frames as more,clip} from './atlas.js';
import {GROOM,reactions,attention,dens,inDen,branchHeight,highestLanding,metres,reachFor,rung,flightPlan,bandRow,branchSpring,branchFlex,branchRelease,launchCompression,discoveryZoom} from './trail.js';
const sheets=[...base,...extra,...closeSheets],EXTRA=ordinary.length,LEAPS=EXTRA+more.length;
const frames=[...ordinary,...more.map(([sheet,...row])=>[sheet+base.length,...row]),...closeFrames.concat(rear).map(([sheet,...row])=>[sheet+base.length+extra.length,...row])];
import {choice,wantsLog,spanX,spanSlope,offset,WATER,BANK,MERGE,LOG_START,LOG_END,stops,station,bridgeY} from './trail.js';
import {clamp,smooth,split,trees,partner,finds,near,LENGTH,FORK,JOIN,high,TAU,delta,farSide} from './trail.js';
export const Scene=(()=>{
 const canvas=document.getElementById('game');
 let ctx=canvas.getContext('2d',{alpha:true}),landingLayer=null;
 const img={},spr={},deco=[],dust=[],bursts=[];
 const gestures=Object.keys(reactions);
 const {sin,cos,pow,PI,min,max,floor,abs}=Math,lerp=(a,b,t)=>a+(b-a)*t;
 let seed=35297;
 function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 let W,H,scale,horizon,unit,D,earth,shade,sun,flare,glow,world,camX,camZ,span,slope,top,focus,shafts;
 let floorLine=.64,profile=0,sunBottom=0;
 const screenView=globalThis.portraitView;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function surface(w,h){let c=document.createElement('canvas');c.width=w;c.height=h;return c}
 function resize(){
   if(screenView?.blocked&&W)return;
   const w=screenView?.width??innerWidth,h=screenView?.height??innerHeight;
   const density=min(devicePixelRatio||1,Math.sqrt((profile===1?600000:profile===2?1800000:light?1030000:1460000)/(w*h)),2);
   const nextW=Math.round(w*density),nextH=Math.round(h*density);
   if(W===nextW&&H===nextH)return;
   scale=density;
   W=canvas.width=nextW;H=canvas.height=nextH;
   previous=retire(previous);landingLayer=retire(landingLayer);clearGround();lastZone='';hit.length=0;branchTarget=orbit=null;
   // Keep the feet clear of the lower action row, including on short phones.
   floorLine=clamp(1-(max(44,h*.059)+2*max(46,h*.0645)+max(14,h*.024)+53)/h,.506,.657);
   shade=ctx.createRadialGradient(W/2,H*.43,H*.13,W/2,H*.45,Math.hypot(W/2,H*.6));
   shade.addColorStop(0,'#0000');shade.addColorStop(.63,'#07160011');shade.addColorStop(1,'#0211049e');
   const radius=max(W*.27,H*.36);
   sun=ctx.createRadialGradient(W*.53,H*.17,0,W*.53,H*.17,radius);
   sunBottom=min(H,Math.ceil(H*.17+radius)+1);
   sun.addColorStop(0,'#fff6b74f');sun.addColorStop(.52,'#ffec870f');sun.addColorStop(1,'#ffdb6b00');
   // Precompute the feathered edges of the light between the branches.
   if(shafts)return;
   shafts=surface(360,480);
   const c=shafts.getContext('2d');
   for(const [x,w] of [[109,12],[144,33],[193,6],[217,18],[264,43],[308,5]]){
     const g=c.createLinearGradient(x-w,0,x+w,0);
     g.addColorStop(0,'#fff1c100');g.addColorStop(.55,'#fff3b568');g.addColorStop(1,'#ffdb8100');
     c.fillStyle=g;c.fillRect(x-w,0,w*2,480)
   }
   const fade=c.createLinearGradient(0,0,0,480);
   fade.addColorStop(0,'#fff');fade.addColorStop(.51,'#ffffff97');fade.addColorStop(1,'#fff0');
   c.globalCompositeOperation='destination-in';c.fillStyle=fade;c.fillRect(0,0,360,480)
 }
 function skylight(s){
   const {rain=0,fog=0,dusk=0}=s.sky||{};
   const strength=(1-rain*.94)*(.24+.23*fog+.14*dusk);
   if(strength<.04)return;
   ctx.save();ctx.globalAlpha=strength;
   const t=reduce?0:s.time;
   ctx.translate(W*(.31+.041*sin(s.z*.55)+.011*cos(t*.81)),0);
   ctx.transform(1,0,-.34-.18*dusk,1,0,0);
   ctx.drawImage(shafts,0,0,W,.76*H);
   ctx.restore()
 }
 function halo(color){
   const b=surface(128,128),c=b.getContext('2d'),g=c.createRadialGradient(64,64,0,64,64,64);
   for(let i=0;i<color.length;i++)g.addColorStop(i/(color.length-1),color[i]);
   c.fillStyle=g;c.fillRect(0,0,128,128);return b
 }
 // Keep the high-contrast cutouts for playable trees. Distant trees
 // share one softer silhouette, with a split leader fading into haze.
 function woodlandLight(){
   const trees=spr.grove=surface(288,320),c=trees.getContext('2d');
   c.drawImage(spr.oak1,95,89,102,254);
   c.drawImage(spr.crown,0,65,194,132);
   c.drawImage(spr.crown,103,40,185,158);
   c.drawImage(spr.crown,48,0,201,156);
   const tint=c.createLinearGradient(0,0,0,285);
   tint.addColorStop(0,'#ffec9959');tint.addColorStop(.55,'#2c534460');tint.addColorStop(1,'#968f6ab5');
   c.globalCompositeOperation='source-atop';c.fillStyle=tint;c.fillRect(0,0,288,320);
   const mist=c.createLinearGradient(0,113,0,320);
   mist.addColorStop(0,'#fff');mist.addColorStop(1,'#fff0');
   c.globalCompositeOperation='destination-in';c.fillStyle=mist;c.fillRect(0,0,288,320);
   // A footprint of broken light under each overhanging branch. Bake
   // these once so the flecks travel with the ground, even in reverse.
   const leaf=spr.dapple=surface(224,112),b=leaf.getContext('2d');
   b.drawImage(spr.shadow,0,0,224,112);
   for(let i=0;i<62;i++){
     const x=112+cos(i*2.39)*(38+47*sin(i*8)),y=56+sin(i*2.39)*(22+15*cos(i*.39));
     b.save();b.translate(x,y);b.rotate(-.43+.4*sin(i));
     b.globalAlpha=.34+.29*cos(i*3.1);
     b.drawImage(i%3?flare:glow,-13,-5,26,10);
     b.drawImage(flare,2,4,13,6);b.restore()
   }
 }
 function slice(key,parent,x,y,w,h,topFade=false){
   const image=img[parent],k=image.width/630;
   const sprite=surface(Math.round(w*k),Math.round(h*k)),c=sprite.getContext('2d');
   c.drawImage(image,x*k,y*k,w*k,h*k,0,0,sprite.width,sprite.height);
   if(topFade){
     const g=c.createLinearGradient(0,0,0,sprite.height*.225);
     g.addColorStop(0,'#0000');g.addColorStop(1,'#000');
     c.globalCompositeOperation='destination-in';c.fillStyle=g;c.fillRect(0,0,sprite.width,sprite.height)
   }
   spr[key]=sprite
 }
 function bake(){
   slice('oak0','trees',1,20,208,347,true);slice('oak1','trees',212,20,211,344,true);
   slice('oak2','trees',424,20,205,344,true);slice('fern','trees',0,407,209,196);
   slice('roots','trees',1,211,208,156,true);
   slice('moss','trees',210,410,202,192);slice('bush','trees',421,398,208,206);
   slice('log','items',13,9,604,181);slice('rock','items',12,440,341,169);
   slice('nut','items',40,216,145,189);slice('gold','items',236,216,149,189);
   slice('shrooms','items',409,216,202,193);slice('flowers','items',357,429,251,181);
   flare=halo(['#fff9acba','#ffbc2b60','#ffb03d00']);glow=halo(['#ffffe8','#ffe893a0','#ffde6200']);
   spr.shadow=halo(['#110904cf','#1a100a85','#18100200']);
   function take(name,src,x,y,w,h){
     const f=630/img[src].width;
     slice(name,src,x*f,y*f,w*f,h*f)
   }
   take('bough','props',0,140,631,311);
   take('dig','props',639,149,615,339);
   take('hole','props',0,750,624,378);
   take('crown','props',626,685,628,459);
   woodlandLight();
   take('hollow','woodland',0,0,620,605);
   take('grotto','woodland',627,29,627,563);
   take('limb','woodland',0,786,624,313);
   spr.skin=bakeLimb(surface,spr.limb);
   spr.collar=bakeCollar(surface,spr.limb);
   take('stump','woodland',628,662,626,522);
   spr.blue=halo(['#cdfff9','#39d7ff70','#16739a00']);
   for(const [key,x,y,w,h] of [
     ['hammer',47,26,364,376],['cones',427,52,385,338],['twig',838,101,399,285],
     ['toadstools',21,429,344,382],['snail',425,524,404,217],['filix',835,433,414,373],
     ['slate',13,899,400,302],['bonnet',430,867,388,360],['pebbles',835,901,403,285]
   ])take(key,'treasures',x,y,w,h);
   bakeOak();
   spr.fallen=logSkin(surface,spr);
   // The cut-out sprites now own their pixels. Do not retain the six
   // source bitmaps during the much larger terrain composition pass.
   for(const name of ['trees','items','woodland','props','bark','treasures'])delete img[name];
   const tiles=bakeTrail();
   for(let i=0;i<80;i++)dust.push({x:random(),y:random(),r:random(),a:random()*PI*2});
   return tiles
 }
 function stamp(pic,x,y,w,h,opacity=1){
   if(opacity<=0||x+w*.5<0||x-w*.5>W||y<0||y-h>H)return;
   ctx.globalAlpha=opacity;ctx.drawImage(pic,x-w*.5,y-h,w,h);ctx.globalAlpha=1
 }
 function shadow(x,y,w,h,a){stamp(spr.shadow,x,y+h*.5,w,h,a)}
 function twinkle(x,y,w,a){
   const r=w*(.16+.11*sin(world.time*4+x*.03));
   stamp(flare,x,y+w,w*2,w*2,a*.84);
   stamp(glow,x+w*.29,y-w*.24+r,2*r,2*r,a);
   ctx.fillStyle='#fffbd6';ctx.globalAlpha=a;ctx.beginPath();
   for(let i=0;i<8;i++){
     const rad=i%2?r*.15:r*.64;
     ctx.lineTo(x+w*.29+rad*cos(i*PI/4),y-w*.24+rad*sin(i*PI/4))
   }
   ctx.closePath();ctx.fill();ctx.globalAlpha=1
 }
 function nut(x,y,w,isGold,a,phase){
   y-=w*(.18+.09*sin(world.time*3+phase));
   twinkle(x,y-w*.55,w,a);
   stamp(spr[isGold?'gold':'nut'],x,y,w,1.24*w,a)
 }
 function pollen(time){
   if(reduce)return;
   for(const d of dust){
     const t=time*(.4+d.r),x=(d.x+.014*cos(d.a+t*.54))*W;
     const y=((d.y+1-time*(.007+d.r*.014))%1+1)%1*H;
     const r=(.0028+d.r*.0076)*min(H,W);
     stamp(glow,x,y+r,2*r,2*r,.36+.31*sin(t*1.81+d.a))
   }
 }
 // Scale the terrain and render buffer independently of the shared motion sheets.
 const light=typeof navigator!=='undefined'&&(navigator.connection?.saveData||
   navigator.deviceMemory&&navigator.deviceMemory<=4||
   matchMedia('(pointer:coarse)').matches&&min(innerWidth,innerHeight)<510);
 // Keep a grounded, airborne and seated pose for every heading, the
 // default climbing grip and a complete forward stride. The atlas packs
 // these together, followed by full cycles grouped by heading.
 const resident=new Set();
 const pin=n=>resident.add(base[ordinary[n][0]][0]);
 for(const first of [8*40,28*40,2104]){
   for(let i=first;i<first+40;i++)pin(i)
 }
 pin(1440);
 for(let i=0;i<24;i++)pin(i*40);
 // One shared budget for *decoded* optional sheets. A large portrait
 // displaces several small motions, and river frames can be retired
 // after leaving the valley. Keep only the resident poses on reset.
 const pagesByUse=new Map(),limit=(light?12:16)*1024*1024;
 let pixels=0,latest;
 function dropPage(key){
   const image=img[key];
   pixels-=pagesByUse.get(key);
   pagesByUse.delete(key);delete img[key];
   image.onload=null;
   if(!image.complete)image.removeAttribute?.('src');
   if(latest===key)latest=null
 }
 function sheet([key,w,h],gesture=false){
   if(resident.has(key)||latest===key)return img[key];
   const area=w*h;
   latest=key;
   let a=img[key];
   if(a){
     pagesByUse.delete(key);pagesByUse.set(key,area);
     return a
   }
   while(pagesByUse.size&&pixels+area>limit)dropPage(pagesByUse.keys().next().value);
   pixels+=area;pagesByUse.set(key,area);
   a=img[key]=new Image();
   // A photograph has no animation loop to pick up newly loaded poses.
   a.onload=()=>{
     a.onload=null;
     if(img[key]===a&&world?.photo)draw(world,world.time)
   };
   if(gesture){a.decoding='async';a.src=key+'?v=53'}
   else{a.decoding='async';a.src=key}
   return a
 }
 function gesturePage(s){
   const index=clip.start+clip.steps*max(0,gestures.indexOf(s.gesture?.id));
   const a=sheet(extra[more[index][0]],true);
   return a.complete&&a.naturalWidth>0
 }
 function requestPose(n){
   const page=sheet(sheets[frames[n][0]]);
   return page.complete&&page.naturalWidth?page:null
 }
 // The loader and release check use the same literal paths, including
 // the artwork that is needed only by the Canvas fallback.
 const artFiles={
   reviere:'./assets/reviere.webp',kobel:'./assets/kobel-v53.webp',regal:'./assets/regal.webp',
   wohneiche:'./assets/wohneiche.webp',hinterseite:'./assets/hinterseite.webp',rundweg:'./assets/rundweg.webp',
   forest:'./assets/forest.webp',trail:'./assets/trail.webp',trees:'./assets/trees.webp',items:'./assets/items.webp',
   props:'props.webp',brook:'brook.webp',canopy:'canopy.webp',bark:'bark.webp',dens:'dens.webp',
   woodland:'woodland.webp',cascade:'cascade.webp',treasures:'treasures.webp'
 };
 const sources=[...Object.keys(artFiles),...resident,'axe.svg'];
 let arrived=0,baked=0,complete=false;
 // Freeze frequently sampled surfaces one at a time. This also keeps
 // Canvas engines from snapshotting a large source for every log strip.
 async function snapshot(tile){
   try{
     const fixed=await createImageBitmap(tile);
     tile.width=tile.height=1;
     return fixed
   }catch{return tile}
 }
 const ready=Promise.all(sources.map(key=>new Promise((resolve,reject)=>{
   const i=img[key]=new Image();
   i.decoding='async';
   i.onload=()=>{arrived++;i.onload=i.onerror=null;resolve()};
   i.onerror=()=>reject(new Error(key));
   i.src=artFiles[key]??key
 }))).then(async()=>{
   await bake();
   // Freeze the composed terrain pages so each draw samples pixels only.
   // Canvas stays usable in engines without bitmap snapshots.
   if(typeof createImageBitmap==='function'){
     for(const key of ['trunk','skin','collar','log','fallen','oak0','oak1','oak2','fern','flowers','rock','moss','bush','shadow','blue','grove','dapple'])
       spr[key]=await snapshot(spr[key]);
     glow=await snapshot(glow)
   }
   complete=true
 });
 const wrap=z=>z>=0&&z<LENGTH?z:(z%LENGTH+LENGTH)%LENGTH;
 // Sample the continuous track once, then use its local tangent instead of
 // keeping an unrelated series of bends in the perspective view. Height
 // changes affect both the ground texture and all of its contact points.
 const hz=64,N=LENGTH*hz;
 // Only the two centreline coordinates enter the projection. Keep them
 // contiguous instead of retaining a full frame at every 1/64 metre.
 const lineX=new Float64Array(N+1),lineY=new Float64Array(N+1);
 const ahead=new Float32Array(N+1),behind=new Float32Array(N+1);
 for(let i=0;i<=N;i++){
   const z=i/hz,p=routePoint(z),rise=.96*elevation(z);
   lineX[i]=p.x;lineY[i]=p.y;
   ahead[i]=z+rise;behind[i]=z-rise
 }
 // Depth grows in the viewing direction. Keep uphill and downhill
 // lookup tables paired so the ground stays under the same paws.
 function depthProfile(distance){
   const inverse=new Float32Array(N+1);
   for(let i=0,j=0;i<=N;i++){
     const t=i/hz;
     while(j<N-1&&distance[j+1]<t)j++;
     inverse[i]=(j+(t-distance[j])/(distance[j+1]-distance[j]))/hz
   }
   return {distance,inverse}
 }
 const outward=depthProfile(ahead),returning=depthProfile(behind);
 let {distance,inverse}=outward,viewDir=1;
 const depthTo=z=>(z-camZ)*viewDir;
 // On a bend, lead the shoulders slightly into the next projection. Keep
 // the jump, listening pose and special cameras on their own headings.
 const freeTrail=s=>!reduce&&!s.gentle&&!s.photo&&!s.bound&&!s.charging&&!s.transit&&!s.groom&&!s.duck&&
   s.mode==='walk'&&!s.homeRun&&!s.bridge&&!s.assembly;
 const runningWeight=s=>freeTrail(s)?
   s.drive*(1-s.rest)*(1-s.crouch)*(1-s.openingPose)*smooth(s.touchTime/.16):0;
 // The ground has just two depth tables. Keep Sammy on a continuous
 // viewing angle while changing from the outgoing to the incoming table.
 let orbit=null;
 const bearing=s=>orbit?orbit.from+orbit.arc*smooth((s.time-orbit.start)/.33):viewDir<0?PI:0;
 const trailFade=s=>orbit?1-smooth((s.time-orbit.start)/.18):0;
 const viewYaw=s=>s.yaw+(reduce?0:2.22*smooth(s.openingPose))-bearing(s)
   +runningWeight(s)*(.083*s.bank+.061*(s.anticipate||0));
 function sample(table,z,local=wrap(z)){
   const f=local*hz,i=floor(f);
   return z-local+lerp(table[i],table[i+1],f-i)
 }
 let tangent=routePoint(0),camDepth=0;
 function road(z,local=wrap(z)){
   const f=local*hz,i=floor(f);
   const x=lerp(lineX[i],lineX[i+1],f-i)-tangent.x,y=lerp(lineY[i],lineY[i+1],f-i)-tangent.y;
   return (y*tangent.tx-x*tangent.ty)*.44
 }
 function bank(z){
   z=wrap(z);
   if(z>station(92)||z<BANK+1)return 1;
   if(z>=BANK+1&&z<FORK)return -1;
   return 0
 }
 const tx=96,sz=3072,rows=1728;
 let turf,river;
 // Divide the complete circuit evenly so the last tile joins the first.
 const pages=Math.ceil(LENGTH/18),stride=LENGTH/pages;
 // Canvas truncates fractional heights. Use the same whole row count
 // for baking, projecting and wrapping each section in either direction.
 const terrain=[],texels=light?36:48,block=Math.round(stride*texels),rowsPerMetre=block/stride;
 // The fork reaches -7.27 m and the pond reaches +10.38 m. Keep every
 // unique texel at full density; the grass beyond repeats every 2 m.
 // One shared margin replaces eleven copies on each side of the loop.
 const leftBank=light?8:12,rightBank=12,fringe=16-leftBank;
 let grass;
 async function buildTerrain(){
   // The masked sources are read thousands of times while baking. Release
   // these temporary bitmaps as soon as the last tile has consumed them.
   if(typeof createImageBitmap==='function'){
     earth=await snapshot(earth);
     river=await snapshot(river)
   }
   for(let page=0;page<pages;page++){
     const tile=surface((leftBank+rightBank)*texels,block+1),c=tile.getContext('2d');
     c.drawImage(turf,-fringe*texels,0);
     for(let y=0;y<=block;y++){
       const z=page*stride+(block-y)/rowsPerMetre,u=texels,x=leftBank*u;
       const n=rows/block,v=min(rows-n,n*y),dy=1,a=1,fork=split(z);
       c.globalAlpha=1;
       const width=560*u/tx;
       const homeWidth=smooth((5.75-Math.abs(wrap(z+LENGTH/2)-LENGTH/2))/2.1)*2.46;
       const opening=z>=BANK&&z<=MERGE?spanX(z):homeWidth;
     c.drawImage(earth,0,v,560,max(n,.05),x-width/2-fork*u,y,width+opening*u,dy);
     if(fork>.001){
       c.globalAlpha=a*smooth(fork/.6);
       c.drawImage(earth,0,v,560,max(n,.05),x-width/2+fork*u,y,width,dy)
     }
     const brook=brookAt(z);
     if(brook){
       const w=brook.width+.17;
       c.globalAlpha=1;
       c.drawImage(river,0,v,280,max(n,.05),x+(brook.x-w)*u,y,2*w*u,dy)
     }
     const side=bank(z);
     if(side){
       const margin=wrap(z);
       const f=side>0?smooth((margin>BANK+1?margin-station(92):BANK+.5-margin)/2):smooth((FORK-margin)/4);
       const off=side*(4+.22*sin(z*1.1)+1.55*(1-f));
       const wide=smooth((margin-WATER+4)/4)*smooth((BANK+1-margin)/1.8);
       c.globalAlpha=f*a;
       c.drawImage(river,0,v,280,max(n,.05),x+lerp(off-1.42,1.71+.1*sin(margin*3),wide)*u,y,(2.84+5.73*wide)*u,dy)
     }
     }
     // Resolve this tile's drawing commands before queuing the next one.
     terrain.push(typeof createImageBitmap==='function'?await snapshot(tile):tile);
     baked=(page+1)/pages;
     // Yield between tiles on older phones so progress, taps and a
     // change of orientation don't wait for the full loop to be painted.
     if(page+1<pages&&typeof setTimeout==='function')
       await new Promise(resolve=>setTimeout(resolve,0))
   }
   grass=surface(fringe*texels,block+1);
   grass.getContext('2d').drawImage(turf,0,0);
   if(typeof createImageBitmap==='function')grass=await snapshot(grass);
   for(const tile of [turf,earth,river]){
     if(tile.close)tile.close();else tile.width=tile.height=1
   }
   turf=earth=river=null
 }
 let bands=light?384:480,slow=0,quick=0;
 function setQuality(id){
   if(profile===id)return;
   profile=id;slow=quick=0;
   bands=id===1?360:id===2?600:light?384:480;
   resize()
 }
 function frameTime(dt){
   if(profile===2||profile===1&&dt<.037||Math.abs(dt-1/30)<.00155)return;
   if(dt>.027){slow++;quick=0}else if(dt<.019){quick++;slow=max(0,slow-1)}
   if(slow>=15){bands=max(320,bands-80);slow=0}
   if(quick>160){bands=min(560,bands+40);quick=0}
 }
 function bakeTrail(){
   const floorTex=img.trail;
   function tile(c,x,y,flip){
     c.save();c.translate(x,y+(flip?864:0));c.scale(1,flip?-1:1);
     c.drawImage(floorTex,0,0,1024,1024,0,0,560,864);c.restore()
   }
   // The mirrored grass never appears larger than the destination tile.
   // Paint at its final size and copy it 1:1, instead of holding a
   // 3072 x 1728 intermediate and downscaling it eleven times.
   turf=surface(32*texels,block+1);
   const c=turf.getContext('2d');
   c.scale(turf.width/sz,turf.height/rows);
   for(let j=0;j<2;j++)for(let i=0;i<32;i++){
     c.save();c.translate((i+i%2)*96,(j+j%2)*864);c.scale(i%2?-1:1,j?-1:1);
     c.drawImage(floorTex,0,0,154,1024,0,0,97,865);c.restore()
   }
   c.fillStyle='#19290fac';c.fillRect(0,0,sz,rows);
   earth=surface(560,rows);
   const g=earth.getContext('2d');
   for(let i=0;i<2;i++)tile(g,0,864*i,i);
   for(let i=0;i<1100;i++){
     const x=random()*640-40,y=random()*rows;
     g.save();g.translate(x,y);g.rotate(-.53);g.globalAlpha=random()*.33;
     g.drawImage(spr.shadow,-80,-16,160,32);g.restore()
   }
   const edge=g.createLinearGradient(0,0,560,0);
   for(const [p,a] of [[0,'#0000'],[.11,'#000'],[.89,'#000'],[1,'#0000']])edge.addColorStop(p,a);
   g.globalCompositeOperation='destination-in';g.fillStyle=edge;g.fillRect(0,0,560,rows);
   g.globalCompositeOperation='source-atop';g.fillStyle='#14231034';g.fillRect(0,0,560,rows);
   // Filtered light, tiny pieces of bark and fallen beech leaves. Their
   // coordinates are fixed in the terrain tiles, never to the screen.
   const warm=halo(['#fffab0c2','#ffce766b','#f4be6100']);
   for(let i=0;i<56;i++){
     const x=86+random()*392,y=75+random()*(rows-150);
     g.save();g.translate(x,y);g.rotate(-.43);g.globalAlpha=random()*.48;
     g.drawImage(warm,-139,-42,278,84);
     for(let j=0;j<13;j++){
       const w=random()*37+13;
       g.globalAlpha=random()*.33;g.drawImage(warm,random()*200-103,random()*53-29,w,w*.46)
     }
     g.restore()
   }
   for(let i=0;i<930;i++){
     const r=1.35+random()*4.1,x=14+random()*532,y=3+random()*(rows-6);
     if(Math.abs(x-280)<113&&random()<.58)continue;
     g.save();g.translate(x,y);g.rotate(random()*PI);
     g.fillStyle='#0c0603a3';g.beginPath();g.ellipse(.8,2,r*1.6,r*.72,0,0,TAU);g.fill();
     g.fillStyle=['#a2743b','#7e5b3e','#60532b','#cca15d','#c7ba82'][i%5];
     g.beginPath();g.moveTo(-r*1.6,0);g.quadraticCurveTo(0,-r*1.29,r*1.41,.4);g.quadraticCurveTo(r*.21,r,-r*1.6,0);g.fill();
     g.fillStyle='#3023086e';g.fillRect(-r*1.48,-.3,2.4*r,.83);g.restore()
   }
   // Paint once per terrain tile, leaving the worn centre open. Vary
   // both the taper and the side of the main root and its offshoot.
   for(let j=0;j<9;j++){
     const y=123+j*(rows-246)/8;
     g.save();g.translate(j%2?421:139,y);g.rotate(-.28+.17*sin(j));
     g.globalAlpha=.42;g.drawImage(spr.dapple,-261,-85,522,170);g.restore();
     g.save();g.translate(j%2?560:0,91+j*(rows-182)/8+21*sin(j*3.1));
     g.scale((j%2?-1:1)*(.78+.36*cos(j*2.7)),j%3?-1:1);
     g.lineCap='round';
     for(const branch of [1,0]){
       const x=branch?98:12,y=branch?3:-21,tip=branch?-41:48;
       for(const [w,dy,col] of [[15,5,'#20170c8a'],[11,1,'#482f1d'],[7,0,'#805d3c'],[2,-2,'#d9b786']]){
         g.lineWidth=w*(branch?.48:1);
         g.strokeStyle=col;g.beginPath();g.moveTo(x,y+dy);
         g.bezierCurveTo(78,dy+19,144,dy-12,182,dy+tip*.69);g.stroke();
         g.lineWidth*=.42;g.beginPath();g.moveTo(182,dy+tip*.69);
         g.quadraticCurveTo(206,tip,235,tip+dy*.39);g.stroke()
       }
     }
     for(let k=0;k<23;k++){
       g.fillStyle=k%3?'#5c712b99':'#94a843cc';g.beginPath();
       g.ellipse(32+2.7*k,-9+.61*k+6*sin(3*k),5+3*sin(k),4,0,0,TAU);g.fill()
     }
     g.restore()
   }
   river=surface(280,rows);
   const b=river.getContext('2d');
   for(let j=0;j<6;j++){
     b.save();b.translate(0,(j+j%2)*288);b.scale(1,j%2?-1:1);
     const pic=img.brook;
     b.drawImage(pic,.14*pic.width,.582*pic.height,.71*pic.width,.363*pic.height,0,0,280,289);b.restore()
   }
   for(let j=0;j<680;j++){
     const x=140+132*sin(j*1.912),y=8+((j*971.33)%(rows-16)),r=3+4*sin(7*j)**2;
     b.fillStyle=j%3?'#414c3f91':'#97785699';
     b.beginPath();b.ellipse(x,y,r*1.36,r,.42,0,TAU);b.fill();
     b.fillStyle='#ffeca55c';b.beginPath();b.ellipse(x+1,y-r*.41,r*.75,r*.34,.42,0,TAU);b.fill()
   }
   const fade=b.createLinearGradient(0,0,280,0);
   for(const [p,a] of [[0,'#0e201300'],[.08,'#10231a'],[.9,'#122819'],[1,'#152c1800']])fade.addColorStop(p,a);
   b.globalCompositeOperation='destination-in';b.fillStyle=fade;b.fillRect(0,0,280,rows);
   b.globalCompositeOperation='source-atop';
   const deep=b.createLinearGradient(0,0,280,0);
   for(const [p,a] of [[0,'#1d291e86'],[.139,'#102d26ac'],[.35,'#15545686'],[.57,'#276d696c'],[.84,'#123b379b'],[1,'#141e16bd']])
     deep.addColorStop(p,a);
   b.fillStyle=deep;b.fillRect(0,0,280,rows);
   const add=(kind,x,z,w,ratio,side=0)=>{
     if(x>0&&z>WATER-3&&z<MERGE){
       const pond=smooth((z-WATER+3)/3)*smooth((MERGE-z)/6);
       if(z>=BANK&&x<spanX(z)+2.75)return;
       if(x<4.2&&z>WATER-1.6&&z<WATER+1.5)return;
       if(x<4.2&&z>WATER+1.5&&z<BANK+.5){
         if(kind==='shrooms'||kind==='flowers')return;
         x=2.24+.12*sin(z*2.7);w*=.64
       }else x+=pond*6.92
     }
     deco.push({kind,x,z,w,ratio,side})
   };
   for(let z=0;z<LENGTH;z+=.4+.49*random()){
     for(const side of [-1,1]){
       let k=['moss','fern','fern','bush','shrooms','flowers'][floor(random()*6)];
       if(bank(z)===side)k=random()<.62?'moss':'fern';
       if(z>FORK+4&&z<JOIN-4)k=side<0?'fern':random()<.67?'shrooms':'bush';
       let w=({moss:.86,fern:1.27,bush:1.64,shrooms:.59,flowers:.8})[k]*(.63+random()*.86);
       add(k,side*(2.44+random()*.36+w*.34),z,w,k==='moss'?.54:.81,side);
       const outer=bank(z)===side?5.45:3.71;
       add(random()>.54?'bush':'moss',side*(outer+random()),z+.13,1.58+random()*.9,.66,side);
       if(split(z)>2.6){
         const bush=random()>.38?'bush':'fern',x=side*random(),width=1+random()*1.25;
         const brook=brookAt(z);
         if(brook){
           const bank=brook.x+side*(brook.width+.095);
           add('rock',bank,z,.27*width,.68);
           if(bush==='fern')add('fern',bank+.19*side,z+.1,.33*width,.78)
         }else add(bush,x,z,width,.78)
       }
     }
   }
   for(const side of [-1,1])for(let z=2;z<LENGTH;z+=2.78+random()*2.9){
     const x=bank(z)===side?6.7:4.7;
     add('oak'+floor(random()*3),side*(x+random()),z,3.8+random()*1.4,2.52,side);
     add('oak'+floor(random()*3),side*(x+2.7+random()*2),z+1.6,4.7,2.63,side);
   }
   for(const z of [51,54,59,68].map(station))if(!brookAt(z))add('oak'+(z%3),0,z,2.82,3);
   add('home',-2.86,.55,3.61,2.65);
   for(let z=WATER;z<=BANK;z+=.7){
     deco.push({kind:'moss',x:10+.5*cos(z*2.85),z,w:1.75,ratio:.55});
     deco.push({kind:'fern',x:10.47+.4*cos(z*2.1),z,w:1.64,ratio:.83})
   }
   for(let z=BANK;z<=BANK+3;z+=.62)deco.push({kind:'fern',x:3.72,z,w:1.41,ratio:.8});
   deco.push(...meadows,...trees,...curios,...parts,...finds.filter(o=>o.kind==='nut'||o.kind==='dig'));
   for(const d of dens)for(const z of [d.z,d.end]){
     deco.push({kind:'door',den:d.id,x:d.x,z,side:0})
   }
   for(let k=0;k<34;k++){
     const z=UNDER-1+random()*11,x=6.9+random()*6;
     deco.push({kind:k%4?'bush':'oak1',x,z,w:k%4?2.45:4.7,ratio:k%4?.81:2.63})
   }
   // Clear the bridge on both crossings of the figure eight.
   const dir=routePoint(OVER);
   for(let j=deco.length-1;j>=0;j--){
     const o=deco[j];
     if(!/^oak[012]$/.test(o.kind))continue;
     const p=routePoint(o.z,o.side,o.x);
     if(abs(o.z-OVER)<=HALF_DECK||abs(p.x*dir.tx+p.y*dir.ty)<HALF_DECK+2&&abs(p.y*dir.tx-p.x*dir.ty)<5.4)deco.splice(j,1)
   }
   const ext=deco.slice();
   for(const o of ext){
     if(o.z<36)deco.push({...o,z:o.z+LENGTH});
     if(o.z>LENGTH-30)deco.push({...o,z:o.z-LENGTH})
   }
   // The two crossings are fixed, including after the loop is extended.
   for(let j=deco.length-1;j>=0;j--){
     const o=deco[j];
     if(!o.side&&abs(o.x)<2.9&&LINKS.some(z=>abs(z-o.z)<2.35))deco.splice(j,1)
   }
   deco.sort((a,b)=>b.z-a.z);return buildTerrain()
 }
 function camera(s){
   const z=s.z;
   ({distance,inverse}=viewDir>0?outward:returning);
   tangent=routePoint(z);camDepth=sample(distance,z);
   // Ease back as both trails come into view. Avoid a sudden pan on choosing one.
   const junction=smooth(1-Math.abs(z-(viewDir>0?FORK:JOIN))/6);
   const pond=smooth((z-WATER+8)/7)*smooth((MERGE+1-z)/7);
   const portrait=clamp((.88-W/H)*2.65,.45,1);
   // Ease the pull-back off both stops. The filtered lead follows
   // ground velocity and so never zooms on the individual paw strokes.
   const jump=s.bound||(s.charging&&plan(s)),hop=!reduce&&jumpLens(s,jump);
   // The feet compress sharply on contact. Do not zoom the entire forest
   // in and out with that stroke, even when a short hop ends in a sprint.
   const planted=s.groundJump?.landed;
   const low=reduce||hop?0:s.crouch*(planted==null?1:smooth(planted/.2));
   const fast=reduce?0:freeTrail(s)||hop?lerp(s.lead,smooth(s.lead),.55):s.lead;
   const rest=reduce?0:smooth(s.poise),follow=reduce?0:s.sway;
   const look=reduce?0:smooth(s.rest)*s.poise;
   const under=s.bound?.opening?smooth(s.bound.t*1.22):0;
   const closeUp=reduce?0:attention(s);
   unit=min(H*.174,W*.246)*(1-.32*portrait*junction)* (1-(.11+.17*portrait)*pond)*(1+.057*low-.114*fast+.27*closeUp+.127*rest+.095*under);
   const focusJump=hop?hop.widen:reduce||!s.bound||s.gentle||s.photo?0:sin(PI*s.bound.t)**2;
   const stones=reduce||!s.bridge?0:smooth((z-WATER-LOG_END+4)/4)*smooth((BANK+3-z)/3);
   const gradeAt=q=>(elevation(q+3.6*viewDir)-elevation(q-.76*viewDir))/4.36;
   const grade=.5*gradeAt(z)+.25*(gradeAt(z-.53)+gradeAt(z+.53));
   const lookAhead=reduce?0:clamp(grade,-.6,.6);
   const foot=floorLine+.032*lookAhead-.025*pond-.02*fast-.036*closeUp-.012*look+.013*focusJump;
   horizon=H*(floorLine*.502+.105*lookAhead-.046*pond+.026*low-.019*fast+.014*look+.015*under-.064*stones);
   span=H*foot-horizon;
   unit*=(1-.086*focusJump-.076*stones)*(1+(s.camera||0)*(1-.64*pond)*(1-.38*junction));
   const glimpse=smooth((z-SOURCE+4)/6)*smooth((SINK+4-z)/6);
   const notice=reduce||s.photo||s.lensZoom?0:s.notice?.lens||0;
   unit*=(1-.14*glimpse)*(1+.082*notice+.067*discoveryZoom(s));
   const hold=trailFade(s);
   if(hold){
     unit=lerp(unit,orbit.foot.u,hold);
     span=lerp(span,orbit.foot.y-horizon,hold)
   }
   D=span/(unit*.47);top=horizon+span*D/(D+32);
   const crossing=s.mode==='link'?s.transit:null;
   const lane=crossing?s.side*(1-2*smooth(crossing.t)):s.side;
   const bias=crossing?crossing.origin-s.side*split(z):0;
   const shift=crossing?s.x-.203*bias*(1-smooth(crossing.t)):s.x*.797;
   camX=road(z)+s.side*split(z)+shift+offset(s)+s.shift*.78+follow*.41;
   camX+=pond*.23*(1-smooth((z-WATER)/2))*(1-smooth((z-WATER+.85)/.85));
   slope=follow*.115+viewDir*((road(z+9*viewDir)-road(z))/10+lane*(split(z+6*viewDir)-split(z))/8);
   if(!reduce&&!s.gentle&&!s.photo){
     // Look farther through a sprinting bend. Both controls are damped
     // on the simulation clock so individual footfalls never rock the view.
     const flow=smooth(s.coast/1.24);
     const sight=lerp(9,5.8+6*fast,flow);
     const curve=road(z+sight*viewDir)*.9/sight-road(z+9*viewDir)/10;
     slope+=viewDir*.62*curve;
     camX+=.074*s.bank*flow
   }
   camX-=glimpse*lane*.79;slope-=viewDir*glimpse*lane*.19;
   camX+=viewDir*(.21*stones+.16*focusJump);
   if(hop)camX+=.15*focusJump*(jump.toX-s.x)
   if(notice)camX+=.18*notice*(s.notice.item.x-s.x);
   if(s.bridge){
     // Look across the log when there is room, then follow the far bank.
     slope+=spanSlope(z)*smooth((z-WATER)/1.9)*.73-.21*stones
   }
   if(hold){
     const axis=road(z)+s.side*split(z)+s.x+offset(s)+s.shift;
     camX=lerp(camX,axis-viewDir*(orbit.foot.x-W*.5)/unit,hold)
   }
   camZ=z
 }
 function at(x,z,h=0,side=world.side){
   const local=wrap(z),d=z-camZ,k=D/max(D*.28,D+viewDir*(sample(distance,z,local)-camDepth)),u=k*unit;
   return {x:W*.5+viewDir*(x+road(z,local)+(side?side*split(z):0)-camX-slope*d)*u,y:horizon+span*k-h*u,u}
 }
 function cover(pic,cx,cy,zoom=1){
   const factor=max(W/pic.width,H/pic.height)*zoom,w=pic.width*factor,h=pic.height*factor;
   ctx.drawImage(pic,(W-w)*cx,(H-h)*cy,w,h)
 }
 function backdrop(){
   const azimuth=viewDir*(slope*.21+.032*world.x+.075*sin(camZ*.123));
   const look=.48+clamp(azimuth,-.23,.24);
   const clear=max(smooth((camZ-FORK+10)/10)*smooth((JOIN+4-camZ)/11),smooth((camZ-dens[1].end-3.2)/7)*smooth((OVER-.75-camZ)/9));
   const ridge=smooth((elevation(camZ)-3)/5.5);
   // The distant canopy shifts the least. Two silhouettes between it
   // and the live verge give the bend depth on Canvas-only devices.
   cover(img.cascade,look,.36,1.098+.049*cos(camZ*.25));
   if(clear>0){ctx.globalAlpha=clear;cover(img.forest,look,.87,1.21);ctx.globalAlpha=1}
   if(ridge>0){ctx.globalAlpha=.92*ridge;cover(img.canopy,.5+.47*azimuth,.62,1.08);ctx.globalAlpha=1}
   const vista=(1-ridge)*(.47+.11*clear)*(1-.43*(world.sky?.fog||0));
   if(vista>.01){
     // Gaps reveal a cooler stand between the sunlit distance and
     // the trunks on the verge. Both layers share the camera heading.
     for(const side of [-1,1]){
       const x=W*(.5+.34*side-.25*azimuth-.039*viewDir*(world.x+sin(camZ*.17+side)));
       const w=min(.72*W,H*(.34+.08*side));
       stamp(spr.grove,x,horizon+w*.42,w,w*1.11,vista*.73)
     }
     ctx.globalAlpha=vista;
     for(const side of [-1,1]){
       const h=H*(.68+.037*side),w=h*.43;
       const drift=viewDir*(.069*sin(camZ*.234+side*1.7)+.073*world.x);
       const x=W*(.5+.54*side-drift-.31*azimuth)-w*.5;
       ctx.drawImage(spr[side<0?'oak0':'oak2'],x,horizon+.139*H-h,w,h)
     }
     ctx.globalAlpha=1
   }
   const dy=max(1,Math.ceil(H/bands));
   if(viewDir<0){ctx.save();ctx.translate(W,0);ctx.scale(-1,1)}
   // Each strip ends exactly where the next strip starts.
   const first=floor(top),rise=D*span;
   let opacity=1,nearZ=sample(inverse,camDepth+viewDir*(rise/(first-horizon)-D));
   for(let y=first;y<H;y+=dy){
     const z=nearZ,d=z-camZ,u=(y-horizon)/span*unit;
     nearZ=sample(inverse,camDepth+viewDir*(rise/(y+dy-horizon)-D));
     if(d*viewDir>=24)continue;
     const local=wrap(z),x=W*.5+(road(z,local)-camX-slope*d)*u;
     // Keep the visible part of each projected row. Most of
     // the foreground is opaque and can share a single alpha setting.
     const left=max(-16,(-x-1)/u),right=min(16,(W-x+1)/u);
     if(right<=left)continue;
     const v=local*rowsPerMetre,idx=min(terrain.length-1,floor(v/block)),f=v-idx*block;
     const n=clamp(rowsPerMetre*viewDir*(z-nearZ),.28,block);
     // Keep the entire source rectangle inside the texture. Otherwise
     // drawImage also clips the output and sky shines through at the join.
     const row=clamp(block-f-(viewDir<0?n:0),0,block+1-n);
     const alpha=d*viewDir<=7?1:smooth((24-d*viewDir)/17);
     if(alpha!==opacity)ctx.globalAlpha=opacity=alpha;
     const a=max(-leftBank,left),b=min(rightBank,right);
     if(left<a){
       const width=min(right,a)-left;
       ctx.drawImage(grass,(left+16)*texels,row,width*texels,n,x+left*u,y,width*u,dy+.25)
     }
     if(b>a)ctx.drawImage(terrain[idx],(a+leftBank)*texels,row,(b-a)*texels,n,x+a*u,y,(b-a)*u,dy+.25);
     if(right>b){
       const start=max(left,b),width=right-start;
       ctx.drawImage(grass,(start-rightBank)*texels,row,width*texels,n,x+start*u,y,width*u,dy+.25)
     }
   }
   if(viewDir<0)ctx.restore();
   ctx.globalAlpha=1;
 }
 // Only cache an unchanged camera, never a moving stretch of trail. The
 // layer contains no water highlights, animals, plants, hits or weather.
 let terrainFrame=null,stillView=null;
 function clearGround(){
   terrainFrame=retire(terrainFrame);stillView=null
 }
 function ground(){
   const fog=world.sky?.fog||0;
   const same=stillView&&stillView.z===camZ&&stillView.x===camX&&stillView.lane===world.x&&
     stillView.slope===slope&&stillView.unit===unit&&stillView.horizon===horizon&&stillView.span===span&&
     stillView.dir===viewDir&&stillView.bands===bands&&stillView.fog===fog&&stillView.D===D&&stillView.top===top;
   if(!same||landingLayer||previous){
     if(terrainFrame)clearGround();
     stillView={z:camZ,x:camX,lane:world.x,slope,unit,horizon,span,dir:viewDir,bands,fog,D,top};
     backdrop()
   }else{
     if(!terrainFrame){
       terrainFrame=surface(W,H);
       const main=ctx;
       ctx=terrainFrame.getContext('2d');
       try{backdrop()}finally{ctx=main}
     }
     ctx.drawImage(terrainFrame,0,0)
   }
   if(!reduce&&!world.gentle){
     ctx.fillStyle='#fff9d6';
     for(let i=0;i<89;i++){
       let z=camZ+viewDir*(-1.6+((i*.25+50-world.time*.48)%22+22)%22);
       const side=bank(z);
       if(!side)continue;
       const p=at(side*(4+.84*cos(i*67)+.18*sin(z))+(z>WATER&&z<BANK?4.65*(i%13)/13:0),z,0,0);
       if(p.x>W||p.x+.2*p.u<0||p.y>H)continue;
       const width=p.u*(.11+.087*sin(i));
       ctx.globalAlpha=.35+.26*sin(world.time*2+i);
       ctx.fillRect(p.x,p.y,width,max(1,p.u*.009));
       if(i%4===0)ctx.fillRect(p.x+.41*width,p.y+.029*p.u,.56*width,max(.75,p.u*.006))
     }
     ctx.globalAlpha=1
   }
 }
 function medallion(x,y,r,home,lit){
   ctx.save();ctx.translate(x,y);ctx.scale(r,r);
   ctx.beginPath();ctx.arc(0,0,1,0,2*PI);
   ctx.fillStyle=lit?'#b06927':'#2e2817e8';ctx.fill();
   ctx.strokeStyle='#ffe0a2';ctx.lineWidth=.084;ctx.stroke();
   ctx.beginPath();ctx.lineJoin='round';ctx.lineCap='round';ctx.lineWidth=.115;
   if(home){
     for(const [a,b] of [[-.61,-.02],[0,-.55],[.61,-.02],[.45,-.13],[.45,.42],[-.45,.42],[-.45,-.12]])ctx.lineTo(a,b)
   }else for(const v of [-.22,.21]){
     ctx.moveTo(-.39,v+.11);ctx.lineTo(0,v-.2);ctx.lineTo(.39,v+.11)
   }
   ctx.stroke();ctx.restore()
 }
 // Touch targets are recorded after projection, in the same picture that
 // the player sees. Small things retain a fingertip-sized hit area on phones.
 const glade=createGlade(),hit=[],wakes=[];
 function offer(o,x,y,rx,ry,priority=0,label=''){
   if(x<0||y<0||x>W||y>H)return;
   hit.push({o,x,y,rx:max(rx,24*scale),ry:max(ry,24*scale),priority,label})
 }
 function pick(x,y){
   let best=Infinity,chosen=null;
   for(const t of hit){
     const score=Math.hypot((x*scale-t.x)/t.rx,(y*scale-t.y)/t.ry);
     if(score<=1&&score-t.priority<best){best=score-t.priority;chosen=t.o}
   }
   if(chosen||!world||world.homeRun||world.region||!['walk','water','link'].includes(world.mode))return chosen;
   // Invert the very same ground strip as the perspective pass. Perform
   // this only on a tap, after testing Sammy and all interactive objects.
   const k=(y*scale-horizon)/span;
   if(k<=0)return null;
   const z=sample(inverse,camDepth+viewDir*(D/k-D));
   if(Math.abs(z-camZ)>10)return null;
   const lane=viewDir*(x*scale-W*.5)/(k*unit)+camX+slope*(z-camZ)-road(z);
   const brook=brookAt(z);
   if(brook?Math.abs(lane-brook.x)<brook.width&&!LINKS.some(v=>Math.abs(v-z)<.92):openWater(z,lane))
     return {kind:'ripple',x:lane,z,brook:!!brook};
   return null
 }
 function stir(o){
   if(!world||!o)return false;
   if(o.kind==='meadow'){glade.wake(o.id,world.time,o.x-world.x,1.28);return true}
   if(o.kind==='ripple'||o.kind==='cap'){
     if(o.kind==='ripple'){
       const p=routePoint(o.z,0,o.x);
       stirWater(world,{...o,point:p,dx:p.tx,dz:p.ty,strength:.79,radius:0,drift:.097})
     }
     if(wakes.length>=7)wakes.shift();
     wakes.push({...o,time:world.time});
     return true
   }
   return false
 }
 function meadow(o,x,y,u,a){
   const s=world;
   if(o.side&&s.side!==o.side||s.bridge&&o.z<MERGE||u<scale*4)return;
   const wave=glade.visit(o,s),t=reduce?0:s.time;
   const tilt=reduce?0:.05*sin(t*1.52+o.id)+wave.bend;
   shadow(x,y,u*1.14,u*.31,a*.78);
   ctx.save();ctx.translate(x,y);ctx.rotate(tilt);
   ctx.globalAlpha=a;ctx.drawImage(spr.fern,-.5*u,-.51*u,.99*u,.57*u);
   ctx.rotate(tilt*.46);ctx.drawImage(spr.flowers,-.31*u,-.381*u,.66*u,.44*u);ctx.restore();
   if(depthTo(o.z)<5.6&&depthTo(o.z)>-1)flowers2D(ctx,o,x-Math.sign(o.x)*.18*u,y,u,t,profile!==1);
   if(depthTo(o.z)<6.45&&depthTo(o.z)>-1)offer(o,x,y-.21*u,.47*u,.38*u);
   if(depthTo(o.z)>12)return;
   for(let j=0;j<(o.id%3===0?3:2);j++){
     const b=flutter(o.id,j,s.time,wave,reduce),xx=x+b.x*u,yy=y-b.y*u;
     const r=clamp((.138-.013*j)*u,2*scale,min(W,H)*.033);
     shadow(xx,y+.04*u,r*1.83,.41*r,.42*a);
     butterfly(ctx,xx,yy,r,b.phase,b.bank,o.id+j,a,reduce);
     if(depthTo(o.z)<7.88&&depthTo(o.z)>-1)offer(o,xx,yy,1.54*r,1.54*r,.32)
   }
   if(!reduce&&wave.dt<1.46)for(let j=0;j<6;j++){
     const f=wave.dt/1.46,p=j*3.79;
     const xx=x+u*(.29*cos(p)+f*.69*sin(p)),yy=y-u*(.27+.85*f+.17*sin(p));
     stamp(glow,xx,yy,.053*u,.053*u,(1-f)*a)
   }
 }
 function ripple(p,age,strength=1,start=0){
   if(age>1.42||age<0)return;
   ctx.save();
   for(let j=0;j<3;j++){
     const f=(age-j*.139)/1.16;if(f<0||f>1)continue;
     const radius=(start+.044+1.78*f)*p.u;
     ctx.lineWidth=max(scale*.8,.012*p.u);ctx.globalAlpha=(1-f)**2*strength*.57;
     ctx.strokeStyle='#103b49';
     ctx.beginPath();ctx.ellipse(p.x,p.y+.021*p.u,radius,.238*radius,0,0,TAU);ctx.stroke();
     ctx.strokeStyle='#fffee2';
     ctx.beginPath();ctx.ellipse(p.x,p.y,radius,.238*radius,0,0,TAU);ctx.stroke()
   }
   ctx.restore()
 }
 const school=new Float32Array(4*FISH);
 function drift(creek){
   floatingLeaves(reduce&&!world.gentle?{...world,gentle:true}:world,creek,({x,z,size,angle,colour})=>{
     if(depthTo(z)<-2.7||depthTo(z)>14)return;
     const p=at(x,z,.009,0),r=p.u*size;
     if(p.x+r+1<0||p.x-r-1>W||p.y+r+1<0||p.y-r-1>H)return;
     ctx.save();ctx.translate(p.x,p.y);ctx.scale(1,.44);ctx.rotate(angle);
     ctx.fillStyle='#173e39a8';
     ctx.beginPath();ctx.ellipse(r*.19,.39*r,r*1.14,.57*r,0,0,TAU);ctx.fill();
     ctx.fillStyle='#'+colour.toString(16);
     ctx.beginPath();ctx.ellipse(0,0,r,.51*r,0,0,TAU);ctx.fill();
     ctx.fillStyle='#ffce79';ctx.fillRect(-r,0,r*1.76,max(1,.078*r));ctx.restore()
   })
 }
 function pondLife(){
   const s=reduce&&!world.gentle?{...world,gentle:true}:world;
   if(s.z<WATER-7||s.z>BANK+7)return;
   const t=s.gentle?0:s.time;
   // Follow the same curved shoreline as the baked river texture. Keep
   // the sky flashes between the banks, including in the reverse view.
   const step=light||profile===1?.5:.375;
   const edge=z=>1.71+.1*sin(z*3);
   for(let z=WATER+.18;z<BANK-.68;z+=step){
     const d=depthTo(z);
     if(d< -3.2||d>11.8)continue;
     const x=edge(z),next=edge(z+step);
     const a=at(x,z,0,0),b=at(x+8.57,z,0,0);
     if(min(a.x,b.x)>W+unit||max(a.x,b.x)<-unit)continue;
     const left=at(next,z+step,0,0),right=at(next+8.57,z+step,0,0);
     waterBand(ctx,a,b,left,right,z,t*.61,false,light||profile===1)
   }
   if(s.mode==='water'&&s.z>WATER+.28&&s.z<BANK-.41){
     const p=at(s.x+offset(s)+s.shift,s.z,0,0);
     const height=max(0,bridgeY(s.z-WATER)+s.h);
     shadow(p.x+.21*p.u,p.y+.048*p.u,1.93*p.u,.56*p.u,.66/(1+height));
     mirror({x:p.x,y:p.y-height*p.u,u:p.u},p.y,viewYaw(s)-Math.atan(spanSlope(s.z)),t,.51/(1+.53*height))
   }
   sampleShoal(s,school);
   for(let i=0;i<school.length;i+=4){
     const x=school[i],z=school[i+1],d=depthTo(z);
     if(d< -2.7||d>9)continue;
     const a=at(x,z,0,0),r=a.u*.18;
     if(a.x+1.6*r<0||a.x-1.6*r>W||a.y+1.6*r<0||a.y-1.6*r>H)continue;
     const b=at(x+.1*school[i+2],z+.1*school[i+3],0,0);
     shadow(a.x+.29*r,a.y+.36*r,3.3*r,.91*r,.49*smooth((9-d)/4));
     ctx.save();ctx.translate(a.x,a.y);ctx.rotate(Math.atan2(b.y-a.y,b.x-a.x));
     ctx.globalAlpha=.73*smooth((9-d)/4);
     ctx.fillStyle=i%8?'#436865':'#75541f';
     ctx.beginPath();ctx.ellipse(0,0,r,.294*r,0,0,TAU);ctx.fill();
     ctx.fillStyle=i%8?'#a0c4aa':'#e9b55d';
     ctx.beginPath();ctx.ellipse(.08*r,-.074*r,.75*r,.132*r,0,0,TAU);ctx.fill();
     ctx.beginPath();ctx.moveTo(-.31*r,.04*r);ctx.lineTo(-.14*r,.57*r);ctx.lineTo(.22*r,.15*r);ctx.fill();
     ctx.fillStyle='#19312b';ctx.beginPath();ctx.arc(.72*r,-.074*r,.072*r,0,TAU);ctx.fill();
     ctx.fillStyle=i%8?'#acd3bc':'#d69d42';
     ctx.translate(-.86*r,0);ctx.rotate(s.gentle?0:.39*sin(t*10+i));
     ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-.55*r,-.32*r);ctx.lineTo(-.55*r,.32*r);
     ctx.fill();ctx.restore()
   }
   drift(false);
   for(const pad of lilyPads){
     const d=depthTo(pad.z);
     if(d< -2.7||d>11)continue;
     const shy=smooth((2.21-Math.hypot(s.z-pad.z,offset(s)+s.x-pad.x))/1.77);
     const p=padPose(s,pad,pad.phase,shy),a=at(pad.x+p.dx,pad.z+p.dz,p.height+.164,0);
     if(a.x+.61*a.u<0||a.x-.61*a.u>W||a.y+.23*a.u<0||a.y-1.41*a.u>H)continue;
     const air=1-p.rest,t=s.gentle?pad.phase:s.time+pad.phase;
     shadow(a.x+.034*a.u,a.y+.029*a.u,.73*a.u,.26*a.u,.91);
     shadow(a.x+.35*air*a.u*sin(1.7*t),a.y+.03*a.u,.42*a.u,.116*a.u,.67-.4*air);
     ctx.save();ctx.translate(a.x,a.y);ctx.scale(a.u,a.u);ctx.globalAlpha=smooth((11-d)/3);
     const oval=(x,y,w,h,tilt,col)=>{
       ctx.fillStyle=col;ctx.beginPath();ctx.ellipse(x,y,w,h,tilt,0,TAU);ctx.fill()
     };
     oval(0,0,.224,.087,0,'#284622');oval(0,-.015,.217,.082,0,'#72983c');
     oval(-.041,-.047,.139,.032,.02,'#a5bb5d');
     ctx.beginPath();ctx.ellipse(0,.01,.25+.012*sin(2*t),.091,0,.13,2.77);
     ctx.strokeStyle='#b8e4c997';ctx.lineWidth=.009;ctx.stroke();
     for(let j=-2;j<=2;j++)oval(-.15+.026*j,-.08+.007*j*j,.028,.074,j*.56,'#fff6dc');
     oval(-.15,-.062,.035,.02,0,'#ffb82b');
     ctx.translate(air*.35*sin(1.7*t),-.047-air*(.63+.1*sin(t*2.4)+.41*shy));
     for(const side of [-1,1])for(const w of [-1,1]){
       const angle=.29*w+.31*air*sin(28*t);
       oval(side*.086,-.086*sin(angle),.1,.017,-angle*side,'#d8ffffca')
     }
     oval(0,0,.019,.13,.28,'#0e838c');oval(.016,-.069,.029,.035,0,'#55e4d7');
     ctx.restore()
   }
   if(!s.gentle){
     for(const w of s.rings)if(!w.brook)ripple(at(w.x,w.z,0,0),s.time-w.at,w.sip?.69:1);
     ctx.save();ctx.fillStyle='#ddfffd';
     for(const e of s.splashes){
       const age=s.time-e.at,a=routePoint(e.z);
       const lateral=(x,z)=>a.tx*z-a.ty*x,forward=(x,z)=>a.tx*x+a.ty*z;
       const shift=e.drift*age;
       ripple(at(e.x+shift*lateral(e.dx,e.dz),e.z+shift*forward(e.dx,e.dz),0,0),age,e.strength,e.radius);
       for(let j=0;j<Math.ceil(17*e.strength);j++){
         const b=droplet(e,j,age);
         if(!b)continue;
         const p=at(e.x+lateral(b.x,b.z),e.z+forward(b.x,b.z),b.y,0);
         ctx.beginPath();ctx.ellipse(p.x,p.y,p.u*b.size,p.u*1.7*b.size,0,0,TAU);ctx.fill()
       }
     }
     ctx.restore()
   }
 }
 function paint(o,nearby){
   const s=world,d=depthTo(o.z);
   if(d< -D*.57||d>30)return;
   const k=o.kind;
   let a=smooth((25-d)/16)*smooth((d+D*.57)/(D*.14));
   if(k.startsWith('oak')&&k!=='oak')a*=.97*smooth((15-d)/10);
   if(a<.006)return;
   const alt=s.bridge&&o.z>BANK&&o.z<MERGE&&k==='nut'?spanX(o.z):0;
   const {x,y,u}=at(o.x+alt,o.z,0,o.side);
   if(o.side&&s.side&&o.side!==s.side&&split(o.z)>1.1&&k==='oak')a*=.54;
   const w=u*(o.w||3.05);
   if(x+w*.6<0||x-w*.6>W)return;
   if(k==='meadow'){meadow(o,x,y,u,a);return}
   if(d<10.25&&d>-.7&&s.mode==='walk'&&!s.bridge&&!s.bound&&(!o.side||s.side===o.side)){
     if(k==='door'&&((o.z===dens[o.den].z&&o.z>=s.z)||(o.z===dens[o.den].end&&o.z<=s.z)))offer(o,x,y-.82*u,.91*u,.93*u,.14);
     if((k==='nut'||k==='dig')&&!s.found.includes(o.id))offer(o,x,y-.18*u,.52*u,.37*u,.27);
     if(k==='oak'){
       offer(o,x,y-1.08*u,.59*u,.94*u,.24);
       offer(o,x,y-u*2.35,.49*u,.72*u,.08)
     }
   }
   if(k==='door'){wildProps(o,x,y,u,a);return}
   if(k==='part'){
     const item=parts[o.id];
     if(s.mode!=='walk'||s.bridge||o.side!==s.side||!inForest(s,item))return;
     shadow(x,y,u*.86,u*.23,.84*a);
     ctx.save();ctx.globalAlpha=a;
     woodBundle(ctx,item,x,y-.18*u,u*.87,-.19);
     if(d<8.5&&d>-1.28&&!s.bound&&!s.charging){
       const cy=y-u*.71,r=clamp(.17*u,11*scale,21*scale);
       offer(item,x,cy,r,r,.81);offer(item,x,y-u*.21,u*.47,u*.28,.39);
       ctx.fillStyle='#194838';ctx.strokeStyle='#ffcb70';ctx.lineWidth=2*scale;
       ctx.beginPath();ctx.arc(x,cy,r,0,TAU);ctx.fill();ctx.stroke();
       ctx.fillStyle='#ffe9ae';ctx.textAlign='center';ctx.textBaseline='middle';
       ctx.font='bold '+r*1.28+'px sans-serif';ctx.fillText(String(o.id+1),x,cy)
     }
     ctx.restore();twinkle(x,y-u*.19,.45*u,a)
   }else if(k==='curio'){
     if(!owns(s,o)){
       if(d<9&&d>-.5&&s.mode==='walk'&&!s.bridge&&!s.bound&&(!o.side||s.side===o.side))
         offer(curios[o.id],x,y-.14*u,.34*u,.32*u,.29);
       shadow(x,y,u*.49,u*.15,a*.77);trinket(o,x,y-u*.167,u*.167);twinkle(x,y-u*.12,.34*u,a)
     }
   }else if(k==='nut'){
     if(!s.found.includes(o.id)){
       shadow(x,y,u*.58,u*.19,a);nut(x,y,.345*u,false,a,o.id)
     }
   }else if(k==='dig'){
     const dug=s.found.includes(o.id);
     shadow(x,y,1.12*u,.35*u,a);
     if(!dug)twinkle(x,y-.2*u,.51*u,a);
     stamp(spr[dug?'hole':'dig'],x,y+.11*u,u*.92,(dug?.28:s.depth&&s.dig?.id===o.id?.31:.46)*u,a)
   }else if(k==='oak'||k==='home'){
     const home=k==='home',active=!home&&nearby?.kind==='oak'&&nearby.id===o.id;
     const fade=d<-.03?clamp(1+d*1.3,.12,1):1;
     const alpha=a*fade;
     shadow(x,y,w,.64*u,alpha);
     if(home){stamp(img.wohneiche,x,y+.41*u,w*1.22,w*1.83,alpha);thresholdDetail(ctx,s,x,y+.41*u,w*1.22,alpha)}
     else stamp(spr['oak'+(o.id%3)],x,y+.21*u,w,w*2.9,alpha);
     if(d<10.3&&d>-.38){
       if(home)offer({kind:'nest'},x,y-1.08*u,.82*u,1.08*u,.38);
       ctx.globalAlpha=alpha;medallion(x,y-1.08*u,clamp(.238*u,10*scale,35*scale),home,active);ctx.globalAlpha=1;
       if(!home&&!s.found.some(id=>finds[id].tree===o.pair))twinkle(x+.14*u,y-1.37*u,.27*u,alpha)
     }
   }else{
     const tree=k.startsWith('oak');
     if(d<0&&Math.abs(o.x-s.x)<w/u*.65+.64)a*=clamp(1+d*1.4,.15,1);
     shadow(x,y,w*1.22,min(w*.27,u*.64),a*.84);
     const wind=!reduce&&(k==='fern'||k==='flowers'||k==='bush');
     if(wind){
       const push=smooth((2.29-Math.hypot(o.x-s.x,d))/.98);
       const bend=.046*sin(s.time*1.74+.61*o.z)+.018*cos(s.time*3.21+o.x)+.31*Math.sign(o.x-s.x)*push*(.3+s.speed*.16);
       ctx.save();ctx.translate(x,y);ctx.transform(1,0,-bend,1,0,0);ctx.globalAlpha=a;
       ctx.drawImage(spr[k],-w*.5,min(w*.047,.09*u)-w*o.ratio,w,w*o.ratio);ctx.restore()
     }else stamp(spr[k],x,y+(tree?.36*u:min(w*.047,.09*u)),w,w*o.ratio,a)
   }
 }
 // Optional cycles may still be decoding. While running, keep the same
 // paw beat from the nearest loaded walking view rather than a frozen pose.
 function resolvePose(n){
   if(n>=EXTRA+clip.start&&n<LEAPS||requestPose(n))return n;
   if(n>=LEAPS&&n<LEAPS+18&&!world.transit)return 8*40+10;
   if(n>=LEAPS)return n-LEAPS>=202&&n-LEAPS<250?1440:28*40+10;
   if(n>=1944&&n<EXTRA)return 2104+(n-1944)%40;
   if(n>=1704){
     const dir=n>=EXTRA?Math.round((n-EXTRA)%16*2.5)%40:2*((n-1704)%20);
     n=Math.round(world.gait*16)%16*40+dir
   }
   if(n<16*40){
     const base=n-n%40;
     for(const turn of [0,-1,1,-2,2]){
       const id=base+(n%40+turn+40)%40;
       if(img[sheets[frames[id][0]][0]]?.naturalWidth)return id
     }
   }
   if(n>=1632&&n<1648)return 8*40+10;
   if(n>=1440)return 1440;
   return (n>=24*40&&n<34*40?28:8)*40+n%40
 }
 function stampPose(c,n,x,y,u,alpha,image){
   const [page,l,t,w,h,dx,dy]=frames[n];
   const [key,sw,sh]=sheets[page],a=image||img[key],k=a.width/sw,m=a.height/sh;
   c.globalAlpha=alpha;c.drawImage(a,l*k,t*m,w*k,h*m,x+dx*u,y+dy*u,w*u,h*u)
 }
 function pose(n,x,y,u,alpha=1){
   if(alpha<.005)return;
   // Gestures retain the independent tightly trimmed camera.
   if(n<EXTRA+clip.start||n>=LEAPS)u*=96/104;
   stampPose(ctx,resolvePose(n),x,y,u,alpha)
 }
 // Compose at the atlas resolution before drawing over the forest. Two
 // successive source-over draws let the background flash through the coat.
 // Premultiplied weights add to one, even across a turn or a change of gait.
 // Use a single patch, never a screen-sized layer or a pixel readback.
 let patch=null,ink=null,count=0;
 // Four cycles, listening, folding haunches, a pivot step, a brace and a landing.
 const cells=new Int32Array(25),weights=new Float64Array(25),pictures=new Array(25);
 function samplePose(n,w){
   if(w<.002)return;
   const cell=resolvePose(n);
   for(let j=0;j<count;j++)if(cells[j]===cell){weights[j]+=w;return}
   // A later sample can displace an earlier one from the page budget.
   // Hold just its decoded source until the end of this composition.
   pictures[count]=img[sheets[frames[cell][0]][0]];
   cells[count]=cell;weights[count++]=w
 }
 function showPose(x,y,u,opacity=1){
   const total=count;count=0;
   if(!total)return;
   u*=96/104;
   if(total===1){stampPose(ctx,cells[0],x,y,u,opacity,pictures[0]);pictures[0]=null;return}
   let left=0,top=0,right=0,bottom=0,sum=0;
   for(let j=0;j<total;j++){
     const f=frames[cells[j]],dx=f[5],dy=f[6];
     left=min(left,dx);top=min(top,dy);right=max(right,dx+f[3]);bottom=max(bottom,dy+f[4]);
     sum+=weights[j]
   }
   const width=right-left,height=bottom-top;
   if(!patch){
     // All motion projections originate from a 4 m by 4 m camera at 104 px/m.
     patch=surface(416,416);ink=patch.getContext('2d');ink.globalCompositeOperation='lighter'
   }
   ink.clearRect(0,0,width+1,height+1);
   for(let j=0;j<total;j++){
     stampPose(ink,cells[j],-left,-top,1,weights[j]/sum,pictures[j]);
     pictures[j]=null
   }
   ctx.globalAlpha=opacity;ctx.drawImage(patch,0,0,width,height,x+left*u,y+top*u,width*u,height*u)
 }
 const poseFraction=t=>t+.28*(smooth(t)-t);
 function posePair(a,b,d){
   samplePose(a,1-d);samplePose(b,d)
 }
 // Triangulate heading and time together. Steering never freezes the
 // feet and each cycle requires at most three projected samples.
 function poseGrid(a,b,t,heading,views,weight=1){
   if(weight<.002)return;
   const h=floor(heading),i=h%views,j=(h+1)%views;
   const target=smooth(.5+(heading-h-.5)*(views===40?1.55:2.6));
   // Keep the angular velocity even during a moving turn. The same three
   // samples still form a single opaque animal in the composition patch.
   const active=max(runningWeight(world),freeTrail(world)?world.groundGait?.pivot||0:0);
   const turn=lerp(target,poseFraction(heading-h),active*smooth(abs(world.spin)*.68+abs(world.bank)));
   samplePose(a+i,(1-max(t,turn))*weight);
   if(t>turn)samplePose(b+i,(t-turn)*weight);
   else samplePose(a+j,(turn-t)*weight);
   samplePose(b+j,min(t,turn)*weight)
 }
 function paceCycle(start,views,gait,weight,yawForCycle){
   if(weight<.002)return;
   const p=gait*12,i=floor(p);
   poseGrid(start+i%12*views,start+(i+1)%12*views,poseFraction(p-i),yawForCycle*views/40,views,weight)
 }
 // The four gathering poses share the same ground anchor. During a
 // pivot keep some weight on the inside hip while the other feet step.
 function settlePose(s,a,weight,pivot=0){
   if(weight<.002)return;
   if(pivot&&s.groundGait.arc){
     const arc=s.groundGait.arc,brace=(arc.sign<0?34:35)*40;
     // Change supporting diagonals with each half-step around the hip,
     // even if the body is turning on the spot and gait is stationary.
     const t=clamp((s.yaw-arc.from)*arc.sign/arc.length,0,1);
     const step=(2.5*t+(arc.sign<0?.93:.43))%1;
     paceCycle(1704,20,step,.28*weight*pivot,a);
     poseGrid(brace,brace,0,a,40,.72*weight*pivot);
     weight*=1-pivot
   }
   const p=clamp(s.rest*5,0,4);
   if(p===4&&!reduce){
     const r=1.5+1.49*sin(s.time*2.39+.32*sin(s.time*3.1));
     poseGrid((16+floor(r))*40,(17+floor(r))*40,r%1,a,40,weight)
   }else{
     const n=floor(p);
     poseGrid((n===4?16:23-n)*40,(n>=3?16:22-n)*40,p%1,a,40,weight)
   }
 }
 // Four paws on bark. On the valley wall Sammy backs down the rock,
 // keeping his face uphill. A trunk descent instead turns him headfirst.
 function cling(s,x,y,size,alpha,side,profile){
   const gait=s.gait;
   const f=gait*16,step=Math.round(s.grip*12/TAU),index=1440+((step%12+12)%12)*16;
   const a=index+floor(f)%16,b=index+(floor(f)+1)%16;
   const n=24*gait,j=floor(n),page=LEAPS+(cos(s.grip)>0?202:226);
   const p=page+j%24,q=page+(j+1)%24;
   // Avoid dissolving between a sideways and a headfirst grip. If the
   // raking view is late, retain the correctly oriented near view.
   profile=smooth((profile-.25)/.54)*smooth((abs(cos(s.grip))-.86)/.13);
   if(profile&&(!requestPose(p)||!requestPose(q)))profile=0;
   ctx.save();ctx.translate(x,y);
   ctx.save();
   const ready=profile>=1||requestPose(a)&&requestPose(b);
   ctx.rotate(ready?s.grip-step*TAU/12:s.grip);
   shadow(size*.05,0,size*.9,size*1.93,.84*alpha);
   shadow(size*.12,size*.65,size*.8,size*1.5,.57*alpha);
   if(profile<1){
     if(ready)posePair(a,b,poseFraction(f%1));else samplePose(1440,1);
     showPose(0,0,size/96,alpha*(1-profile*profile))
   }
   ctx.restore();
   if(profile){
     ctx.scale(-side,1);
     posePair(p,q,poseFraction(n-j));showPose(0,0,size/96,alpha*profile)
   }
   ctx.restore()
 }
 function transfer(s,x,y,size,side,alpha=1){
   // Follow the intended grip. Moving up from a perch must not start a headfirst descent.
   // The headfirst descent sequence, reflected about the horizontal
   // plane, plants the front paws underneath before the hind pair.
   const reverse=!!s.hook||cos(s.gripTarget)<-.05,offset=reverse?1660:1648;
   const v=smooth(s.perch),p=v*11,idx=floor(p),mix=smooth(p-idx);
   ctx.save();ctx.translate(x,y);
   ctx.rotate(delta(s.grip,reverse&&!s.hook?PI:0)*smooth(1-v*1.6));
   ctx.scale(side,s.hook?-1:1);
   shadow(.05*size,0,lerp(.83,1.56,v)*size,lerp(1.86,.24,v)*size,.85*alpha);
   posePair(offset+idx,offset+min(idx+1,11),mix);
   showPose(0,0,size/96,alpha);
   ctx.restore()
 }
 // Keep the strap, wood and sling on the same side of the bark as
 // Sammy. Use the resident gait while the hand-over atlas decodes.
 function suspended(s,x,y,size,side,profile,v){
   const taking=!!s.hook;
   const reach=taking?smooth(v/.17):1;
   const hand=taking&&requestPose(1660)?1-smooth((v-.81)/.19):0;
   if(reach<1)cling(s,x,y,size,1-reach*reach,side,profile);
   if(reach&&hand)transfer(s,x,y,size,side,reach*hand);
   ctx.save();ctx.translate(x,y);
   const roll=taking?side*PI*.5*(1+v):s.wrap;
   const yaw=side*(taking?-1:cos(roll))*(1.12-PI*smooth(s.backing||0));
   ctx.rotate(roll);
   if(reach&&hand<1){
     const alpha=reach*(1-hand*hand);
     shadow(0,.026*size,1.14*size,.167*size,.8*alpha*abs(cos(roll)));
     bodyPose(0,0,size,side,0,s.speed>.04,false,'top',0,alpha,yaw)
   }
   if(taking)ctx.rotate(s.wrap-roll);
   pack(s,0,0,size,yaw*v,1-v);
   ctx.restore()
 }
 // Additional model projections share the exact same paw contact point.
 function wildPose(s,x,y,k){
   if(s.groom&&GROOM-s.groom>.16){
     // Load in the initial turn. Keep a seated pose if the page is late.
     if(!gesturePage(s)){listen(s,x,y,k,s.look*1.12,1);return 1}
     const n=(clip.steps-1)*clamp((GROOM-s.groom-.16)/(GROOM-.28),0,1),t=smooth(n%1);
     const first=EXTRA+clip.start+clip.steps*max(0,gestures.indexOf(s.gesture?.id));
     ctx.save();ctx.translate(x,y);ctx.scale(s.look,1);
     pose(first+floor(n),0,0,k*1.06,1-t*t);
     if(t)pose(first+min(clip.steps-1,1+floor(n)),0,0,k*1.06,t);
     ctx.restore();return 1
   }
   return 0
 }
 // Listen, breathe and blink on the haunches. All views have the same
 // anchor as the moving rig, so leaving the pose needs no camera cut.
 function listen(s,x,y,k,yaw,v){
   const f=((yaw/TAU*40)%40+40)%40,idx=Math.round(f)%40;
   // The default rear view is close to the camera. Use the actual ear
   // and shoulder sequence once seated. Retain the always-loaded pose
   // while the higher resolution page arrives or the camera turns.
   if(!idx&&v>.96&&s.mode==='walk'&&!s.groom&&!s.charging&&!s.photo&&s.speed<.12&&k>.96){
     const n=reduce||s.gentle?0:Math.round((watchFrames.length-1)*(.5-.5*cos(1.09*s.time)));
     const [page,l,t,w,h,dx,dy]=watchFrames[n],a=sheet(watchSheets[page]);
     if(a.complete&&a.naturalWidth){
       const ratio=k*96/196;
       ctx.globalAlpha=1;
       ctx.drawImage(a,l,t,w,h,x+dx*ratio,y+dy*ratio,w*ratio,h*ratio);
       return
     }
   }
   const beat=s.time%6.21;
   const base=1944+idx;
   const p=4*smooth(v);
   if(p<4)requestPose(base+(floor(p)+1)*40);
   const shift=reduce?0:sin(s.time*1.34+.85)*sin(s.time*2.35);
   const n=p<4?floor(p):4,blink=!reduce&&beat>4.22&&beat<4.337;
   const next=p<4?n+1:blink?7:shift>0?5:6;
   const q=p<4?smooth(p-n):blink?1:smooth(Math.abs(shift));
   posePair(base+n*40,base+next*40,q);
   showPose(x,y,k);
   ctx.globalAlpha=1
 }
 function pack(s,x,y,u,angle=0,climb=0){
   if(hasSling(s)&&!s.nap){
     // Carry it on the strap opposite the bag. Fade only as the shoulder
     // turns behind the body. The clasp follows the diagonal of the belt.
     const visible=smooth((cos(angle)-.35*sin(angle)+.26)/.53);
     if(visible>.01){
       const bob=reduce?0:.023*sin(TAU*s.gait);
       ctx.save();ctx.globalAlpha*=visible;
       ctx.translate(x-u*(.177*cos(angle)+.073*sin(angle)),y-u*(.55+.10*(s.poise||0)+bob)*(1-climb));
       ctx.rotate(-.27+.11*sin(angle)+.12*(s.bagSwing||0));
       carrySling(ctx,0,0,u*.00336,null,true);ctx.restore()
     }
   }
   const o=cargo(s);
   if(!o||s.portrait||s.nap)return;
   const side=sin(angle),bob=reduce?0:.026*sin(TAU*s.gait);
   woodBundle(ctx,o,x-u*.285*side,y-u*(.5+.125*(s.poise||0)+bob)*(1-climb),.84*u,-.156-.48*side)
 }
 function animal(x,y,u,dx,dz,moving,air,mode,phase,opacity=1,heading=null){
   const sip=drinkPose(world);
   if(sip){
     const look=viewDir*sin(sip.yaw)<0?-1:1;
     const a=sip.move,tilt=sip.lower*(.49+.12*sip.lap-.083*sip.swallow)+.063*sip.shake;
     const edge=at(spanX(world.z)+.94*sin(sip.yaw),world.z+.94*cos(sip.yaw),0,0);
     const yaw=lerp(heading,look*1.57,a);
     ctx.save();ctx.translate(lerp(x,edge.x-look*.625*u,a),lerp(y,edge.y-.04*u,a));
     ctx.rotate(look*tilt);
     if(a<1)bodyPose(0,0,u,dx,dz,false,false,mode,phase,1-a,yaw);
     if(a>0)pose(1704+(Math.round(yaw*10/PI)+20)%20,0,0,u/98,a);
     ctx.globalAlpha=1;pack(world,0,0,u,yaw);
     if(!reduce&&world.drink?.time>2.93){
       ctx.fillStyle='#deffff';
       for(let j=0;j<12;j++){
         const bead=muzzleDrop(world,j);
         if(!bead)continue;
         ctx.beginPath();ctx.arc(look*(.63+bead.x+bead.z)*u,-(.44+bead.y)*u,u*bead.size,0,TAU);ctx.fill()
       }
     }
     ctx.restore();return
   }
   bodyPose(x,y,u,dx,dz,moving,air,mode,phase,opacity,heading);
   if(opacity>.5)pack(world,x,y,u,heading??world.yaw)
 }
 function bodyPose(x,y,u,dx,dz,moving,air,mode,phase,opacity,heading){
   const s=world;
   const k=u/96*.977;
   if(mode==='dig'){
     ctx.save();ctx.translate(x,y);
     if(dx<0)ctx.scale(-1,1);
     pose(1632+floor(s.elapsed*32)%16,0,0,k);
     ctx.restore();return
   }
   const yaw=heading??viewYaw(s);
   const a=((yaw*20/PI)%40+40)%40;
   const hop=mode==='walk'?jumpMotion(s):null;
   const motion=mode==='walk'&&!air&&freeTrail(s)&&s.groundGait?.stride!=null?s.groundGait:null;
   let remaining=1;
   if(s.poise>.012&&!s.groom&&!s.charging&&!s.duck&&s.crouch<.03&&s.mode==='walk'&&!air){
     if(motion&&(motion.stride||motion.pivot)){
       // Coming out of a long sit, let the first stride start while
       // the chest folds down instead of cutting to a half-finished step.
       const p=4*smooth(s.poise),base=1944+floor(p)*40;
       remaining=1-s.poise*s.poise;
       poseGrid(base,min(2104,base+40),smooth(p%1),a,40,1-remaining)
     }else{
       if(s.photo&&s.poise>.84&&s.speed<.12)turntable(s,x,y,u,PI-yaw);
       else listen(s,x,y,k,yaw,s.poise);
       return
     }
   }
   if(!air&&(s.mode==='walk'||mode==='den')&&wildPose(s,x,y,k))return;
   if(!air&&(s.mode==='walk'||s.mode==='log'||mode==='den'||mode==='top')){
     // Keep the first contact frame through touchdown. The recovery
     // advances on simulation time even if a display frame is skipped.
     const settle=hop?.recover??.115;
     if((hop||s.plant>0)&&s.touchTime<settle){
       const catchWeight=remaining*(1-smooth(s.touchTime/settle));
       poseGrid(33*40,33*40,0,a,40,catchWeight);
       remaining-=catchWeight
     }
     if(motion){
       settlePose(s,a,remaining*(1-motion.stride),motion.pivot);
       remaining*=motion.stride
     }
     const low=smooth(s.crouch)*remaining,fast=(remaining-low)*smooth(motion?.rapid??s.rapid);
     paceCycle(EXTRA,16,s.gait,low,a);
     paceCycle(EXTRA+192,16,s.gait,fast,a);
     remaining-=low+fast
   }
   let frame=8,blend=0,next=8;
   if(air){
     const t=s.logMount?.t??s.transit?.t??s.bound?.t??s.vault?.t??s.flight?.t??(s.mode==='swing'?phase:clamp(.5-s.vy/8.4,0,1));
     // On a bole the forepaws reach up. Hold the extension until the
     // climbing frames take over instead of showing the floor landing.
     const p=hop?hop.phase:clamp(t,0,1)*(s.bound?.oak?5.7:9);
     frame=24+floor(p);next=min(33,frame+1);blend=poseFraction(p%1)
   }else if(s.plant>0&&(!moving||s.mode==='water')){
     const p=5+3*smooth(1-s.plant/.16);
     frame=floor(p);next=min(8,frame+1);blend=p%1
   }else if(!motion&&!moving&&Math.abs(s.spin)>3.6&&s.rest<.22){
     frame=s.spin<0?34:35
   }else if(!motion&&s.rest>.035&&!s.wrap){
     settlePose(s,a,remaining);remaining=0
   }else if(mode==='top'&&s.boughGait){
     // Play the short step backwards on the return trip. Blend down to
     // the standing grip when the last free paw comes to rest.
     const step=smooth(s.drive)*remaining;
     paceCycle(1704,20,s.gait,step,a);
     remaining-=step
   }else if(motion||moving||s.drive>.1){
     const creep=smooth(motion?.slow??s.creep);
     paceCycle(1704,20,s.gait,creep*remaining,a);
     remaining*=1-creep;
     const p=s.gait*16;frame=floor(p)%16;next=(frame+1)%16;blend=poseFraction(p%1)
   }
   poseGrid(frame*40,next*40,blend,a,40,remaining);
   showPose(x,y,k,opacity);
   ctx.globalAlpha=1
 }
 // Mirror an already decoded pose. A dim reflection must never evict a
 // foreground action sheet or fetch a frame the player cannot yet see.
 function mirror(p,level,yaw,t,opacity){
   const dir=(Math.round(yaw*20/PI)%40+40)%40;
   const frame=world.h>.04?28:world.speed>.05?floor((world.gait||0)*16)%16:8;
   const n=frame*40+dir,key=sheets[frames[n][0]][0];
   const [page,x,y,w,h,dx,dy]=frames[img[key]?.naturalWidth?n:8*40+dir];
   const [url,W0,H0]=sheets[page],a=img[url];
   if(!a?.naturalWidth)return;
   const u=p.u/104,sx=a.width/W0,sy=a.height/H0;
   waterMirror(ctx,a,p.x+(dx+w/2)*u,p.y+(dy+h)*u,w*u,h*u,level,t,opacity,.61,
     x*sx,y*sy,w*sx,h*sy)
 }
 function crossing(s){
   if(camZ<WATER-15.7||camZ>BANK+15.7)return;
   const point=(z,h=bridgeY(z-WATER))=>at(spanX(z),z,h,0);
   for(let j=viewDir>0?stops.length-2:3;j>=3&&j<=stops.length-2;j-=viewDir){
     const z=WATER+stops[j];
     if(depthTo(z)<-D*.68)continue;
     const p=point(z),q=point(z,-.12);
     if(q.y>H+q.u*1.1||q.x+1.09*q.u+scale<0||q.x-1.09*q.u-scale>W)continue;
     waterMirror(ctx,spr.moss,p.x,p.y+.74*p.u,p.u*1.64,p.u*.93,q.y+.11*q.u,
       reduce||s.gentle?0:s.time,.32);
     shadow(q.x,q.y+.12*q.u,q.u*1.98,q.u*.54,.76);
     stamp(spr.moss,p.x,p.y+.74*p.u,p.u*1.64,p.u*.93);
     if(!reduce&&!s.gentle)for(let j=0;j<3;j++){
       const t=(s.time*.48+j/3)%1;
       ctx.strokeStyle='rgba(255,255,225,'+.55*(1-t)+')';ctx.lineWidth=scale*1.35;
       ctx.beginPath();ctx.ellipse(q.x,q.y+q.u*.18,(.72+.35*t)*q.u,(.16+.11*t)*q.u,0,.2*PI,.86*PI);ctx.stroke()
     }
   }
   if(depthTo(viewDir>0?WATER+LOG_END+.63:WATER-.18)<-D*.713)return;
   // Perspective-correct strips of one continuous mossy trunk. The top of
   // the trunk, foot contacts and hop endpoints use the same world coordinates.
   const z0=WATER-.18,z1=WATER+LOG_END+.63;
   const start=viewDir>0?max(z0,camZ-D*.718):z0,end=viewDir>0?z1:min(z1,camZ+D*.718);
   const get=z=>point(z,.29+.049*(z-WATER-LOG_START));
   const pic=spr.log,p=get(start),q=get(end);
   const bankStart=point(start,0),bankEnd=point(end,0);
   ctx.save();ctx.lineCap='round';
   for(let j=0;j<11;j++){
     const f=j/10,x=lerp(bankStart.x,bankEnd.x,f),y=lerp(bankStart.y,bankEnd.y,f);
     const u=lerp(bankStart.u,bankEnd.u,f);
     shadow(x+.18*u,y+.067*u,1.87*u,.77*u,.44)
   }
   ctx.restore();
   const angle=Math.atan2(q.y-p.y,q.x-p.x);
   const len=Math.hypot(q.x-p.x,q.y-p.y);
   if(len>1){
     ctx.save();ctx.translate(p.x,p.y);ctx.rotate(angle);
     const step=max(1.25,len/179),persp=p.u/q.u;
     for(let i=0;i<len;i+=step){
       const f=i/len,u=lerp(p.u,q.u,f),cx=lerp(p.x,q.x,f),cy=lerp(p.y,q.y,f);
       // Enclose the rotated strip, including its overlap with the next
       // one. The first-person end can extend several screens behind us.
       const pad=.73*u+step+2;
       if(cx+pad<0||cx-pad>W||cy+pad<0||cy-pad>H)continue;
       const v=f/(persp+(1-persp)*f);
       const b=min(1,(i+step+.8)/len),t=b/(persp+(1-persp)*b);
       const from=(start-z0+(end-start)*v)/(z1-z0),w=(end-start)*(t-v)/(z1-z0);
       ctx.drawImage(pic,from*pic.width,0,max(.08,w*pic.width),pic.height,i,-.58*u,step+.92,1.31*u)
     }
     ctx.restore()
   }
   if(depthTo(WATER)>-D*.66){
     const a=point(WATER,0);stamp(spr.moss,a.x,a.y+.83*a.u,1.67*a.u,.99*a.u);
     stamp(spr.fern,a.x+.69*a.u,a.y+.4*a.u,1.13*a.u,.8*a.u)
   }
 }
 function returnTarget(s){
   const z=clamp(s.z-2.8,BANK-.65,MERGE-.4);
   return at(s.bridge?.29:spanX(z),z,.05)
 }
 function guide(s){
   const dir=choice(s);
   if(!dir)return;
   const z=max(WATER,s.z);
   const p=dir<0?returnTarget(s):at(spanX(z),z,bridgeY(z-WATER)+.05);
   const glowOn=wantsLog(s),r=clamp(.42*p.u,12*scale,49*scale);
   ctx.strokeStyle=glowOn?'#ffde81':'#ffeeb1c5';ctx.lineWidth=scale*2;
   ctx.beginPath();ctx.ellipse(p.x,p.y,r,r*.37,0,0,PI*2);ctx.stroke();
   if(glowOn)stamp(flare,p.x,p.y+r,3*r,2*r,.93)
 }
 function atLog(x,y){
   if(!world||!choice(world))return false;
   x*=scale;y*=scale;
   if(choice(world)<0){
     const p=returnTarget(world);return Math.hypot(p.x-x,p.y-y)<max(36*scale,p.u)
   }
   for(let z=WATER;z<=WATER+LOG_END+.6;z+=.4){
     const p=at(spanX(z),z,bridgeY(z-WATER));
     if(Math.hypot(p.x-x,p.y-y)<max(28*scale,p.u*.93))return true
   }
   return false
 }
 function landingRing(x,y,r,alpha,blocked=false){
   ctx.save();
   ctx.globalAlpha=alpha;
   ctx.lineWidth=max(scale*1.6,r*.05);ctx.strokeStyle=blocked?'#ff9572':'#ffe9a1';ctx.fillStyle=blocked?'#c73d1626':'#ffb83526';
   ctx.beginPath();ctx.ellipse(x,y,r,.34*r,0,0,TAU);ctx.fill();ctx.stroke();
   ctx.restore()
 }
 function aim(s){
   if(s.charging||s.bound?.aimed)jumpGuide(ctx,s,W,H,at,scale)
 }
 function wildProps(o,x,y,u,a){
   if(o.kind==='door'){
     const d=dens[o.den],r=d.id?.97:1;
     if(world.mode==='roof'&&world.den===d)return;
     // Only one mouth faces the approach. Fade in the other end after passing alongside.
     if(o.z===(viewDir>0?d.end:d.z))a*=smooth(((viewDir>0?world.z-d.z:d.end-world.z)-.5)/2.75);
     if(a<.005)return;
     const front=depthTo(o.z),fade=a*smooth((front+1.6)/1.7);
     shadow(x,y,u*2.7,.64*u,fade);
     const entry=smooth((3.1-front)/2.8)*smooth(1-Math.abs(x-W*.5)/(1.46*u));
     const m=1.84+entry*.36,doorU=u*m;
     stamp(spr[d.art],x,y+.19*doorU,2.42*doorU,1.97*r*doorU,fade);
     // A glimpse of the actual interior down the opening. The little shift
     // through the arch is proportional to the eye's angle to the entrance.
     if(front<11&&fade>.01){
       const ax=x+(d.id?.05:.01)*doorU,ay=y-(d.id?.53:.58)*doorU;
       const rx=(d.id?.522:.635)*doorU,ry=(d.id?.376:.522)*doorU;
       ctx.save();ctx.globalAlpha=fade*(.68+.29*entry);
       ctx.beginPath();ctx.ellipse(ax,ay,rx,ry,0,0,TAU);ctx.clip();
       const dx=clamp((x-W*.5)*.117,-.23*rx,.23*rx);
       ctx.drawImage(img.dens,d.id*627+2,1,623,1252,ax-1.28*rx+dx,ay-2.13*rx,2.56*rx,5.12*rx);
       const g=ctx.createRadialGradient(ax,ay,.28*ry,ax,ay,rx*1.04);
       g.addColorStop(0,'#1b140300');g.addColorStop(.63,'#18100542');g.addColorStop(1,'#0e0a06ed');
       ctx.fillStyle=g;ctx.fillRect(ax-rx,ay-ry,2*rx,2*ry);ctx.restore()
     }
     // Caps and loose stones at the threshold continue into the passage.
     if(front<8){
       const close=fade*smooth((8-front)/3.2);
       if(d.id){
         stamp(spr.slate,x+.81*doorU,y+.12*doorU,.69*doorU,.52*doorU,close);
         stamp(spr.filix,x-.92*doorU,y+.02*doorU,.83*doorU,.75*doorU,close);
         stamp(spr.pebbles,x-.55*doorU,y+.06*doorU,.36*doorU,.245*doorU,close)
       }else{
         stamp(spr.toadstools,x+.79*doorU,y+.08*doorU,.36*doorU,.4*doorU,close);
         stamp(spr.cones,x-.68*doorU,y+.16*doorU,.3*doorU,.27*doorU,close)
       }
     }
     if(front<11&&front>-.3){
       const visible=!world.found.some(k=>finds[k].den===o.den);
       if(visible)twinkle(x-.56*doorU,y-.379*doorU,doorU*.18,fade);
       if(front<2.6)landingRing(x,y-.06*u,u*.45,fade*.9)
     }
   }
 }
 // A single world coordinate per prop keeps the two approaches consistent.
 // Near details move past the camera faster than the mouth of the passage.
 const interiors=[
   [[.33,-1.34,'cones',.62],[.97,1.46,'toadstools',.77],[1.55,-.89,'twig',.52],
    [2.4,-1.46,'toadstools',.72],[2.65,1.13,'cones',.54],[3.83,-1.16,'snail',.36],
    [3.8,1.57,'twig',1.03],[4.53,-1.32,'cones',.61],[5.01,1.39,'filix',1.33],[5.39,-1.7,'filix',1.8],
    [5.97,.92,'snail',.32],[6.58,-1.35,'toadstools',.97],[7.13,1.36,'twig',.75],
    [7.6,-1.18,'cones',.54],[8.02,1.4,'filix',1.5]],
   [[.3,-1.7,'slate',1.25],[.84,1.55,'filix',1.58],[1.26,-1.36,'bonnet',.65],
    [1.73,1.04,'pebbles',.75],[2.39,-1.51,'filix',1.46],[2.91,1.41,'slate',1.04],
    [3.54,-1.16,'bonnet',.6],[3.9,.99,'pebbles',.71],[4.19,1.49,'slate',1.07],
    [4.57,-1.26,'slate',.82],[5.15,1.52,'filix',1.46],[5.52,-1.18,'bonnet',.74],
    [6.22,1.36,'filix',1.2],[6.6,-1.25,'pebbles',.63],[7.2,1.34,'bonnet',.65],
    [7.8,-1.22,'slate',1.2],[8.48,-1.47,'bonnet',.54],[8.96,1.46,'pebbles',.57],
    [9.44,-1.31,'filix',1.38],[10.23,1.36,'slate',1.05],[10.7,-1.23,'bonnet',.61],
    [11.01,1.34,'filix',1.48],[11.52,-1.38,'pebbles',.83]]
 ];
 function tunnel(s){
   const d=s.den,dir=viewDir,k=d.id,len=d.end-d.z;
   const amount=clamp((s.z-(dir>0?d.z:d.end))*dir/len,0,1);
   const side=(s.x-d.x)*dir,u=min(H*.21,W*.27)*(1+(reduce?0:.061*s.crouch)+.7*(s.camera||0)+.064*discoveryZoom(s));
   const foot=H*(floorLine+.014+(reduce?0:.017*s.h));
   const eye=H*(floorLine*.51+.05),stride=foot-eye,leaving=smooth((amount-.67)/.33);
   const bw=max(W*1.12,H*.608)*(1+(reduce?0:.64*smooth(amount)+.94*leaving)),bh=2*bw;
   const cx=W*.5-side*u*.31;
   ctx.drawImage(img.dens,k*627+2,1,623,1252,cx-bw*.5,eye-.423*bh,bw,bh);
   if(leaving>0){
     ctx.globalAlpha=.89*leaving;
     cover(img.cascade,.51+side*.17,.59,1.07);ctx.globalAlpha=1
   }
   function view(z){
     const depth=(z-s.z)*dir,f=1.86/max(.54,1.86+depth);
     return {y:eye+stride*f,u:u*f,x:W*.5-.72*u*side*f,f,depth,
       a:smooth((depth+1.04)/.5)*smooth((4.92-depth)/1.69)*(1-leaving*.85)}
   }
   const t=reduce?0:s.time;
   if(k&&!reduce){
     // Drops strike the stream at fixed spots. Separate ripples follow the paws.
     for(let j=0;j<12;j++){
       const paw=j>7,phase=(paw?s.walk*1.76:t*.74)+j*.371,age=phase%1;
       const q=view(paw?s.z-dir*age*.59:d.z+.44+j*(len-.88)/7);
       if(!q.a||q.y>H||paw&&(!s.speed||s.h>.06))continue;
       const x=q.x+q.u*(paw?.21*cos(j*3):dir*.81*sin(j*4.29));
       if(!paw&&age<.34){
         const y=q.y-(1-pow(age/.34,2))*H*.83;
         ctx.fillStyle='#e7fcffab';ctx.globalAlpha=q.a;
         ctx.fillRect(x,y,max(.009*q.u,scale),q.u*(.045+.37*age))
       }else{
         const r=(paw?age:(age-.34)/.66),w=(.026+r*(paw?.47:.31))*q.u;
         ctx.globalAlpha=q.a*(1-r)*.74;ctx.strokeStyle='#c2fbff';ctx.lineWidth=max(scale*.6,q.u*.012);
         ctx.beginPath();ctx.ellipse(x,q.y,w,w*.23,0,0,TAU);ctx.stroke()
       }
     }
     ctx.globalAlpha=1
   }
   const secret=finds.find(o=>o.den===k);
   if(!s.found.includes(secret.id)){
     const q=view(secret.z);
     if(q.depth>=-.44)nut(q.x,q.y,.41*q.u,true,q.a,1)
   }
   function prop(row,j){
     const [z,across,key,size]=row,q=view(d.z+z);
     if(!q.a)return;
     const x=q.x+q.u*dir*(across+(key==='snail'?.083*sin(t*.43):0));
     const w=q.u*size,art=spr[key],h=w*art.height/art.width,y=q.y+.041*q.u;
     shadow(x,q.y,w*1.19,.28*w,q.a*.88);
     if(key==='bonnet'){
       const pop=wakes.find(o=>o.kind==='cap'&&o.id===j),dt=pop?s.time-pop.time:3;
       const pulse=(1-smooth(dt/2.5))+.17*cos(t*2.6+j)+.21*smooth(1-Math.abs(q.depth));
       const r=w*(.78+.48*pulse),ty=y-.48*h;
       stamp(spr.blue,x,ty+r,2*r,2*r,q.a*(.46+.33*pulse));
       if(q.a>.22)offer({kind:'cap',id:j},x,ty,w*.56,h*.56);
       if(!reduce&&dt<1.6)for(let l=0;l<7;l++){
         const sz=w*.078,up=(dt/1.6)*(1+.43*sin(l));
         stamp(spr.blue,x+w*(.39*sin(l*5)+.26*sin(dt*2+l)),ty-up*w,sz,sz,1-dt/1.6)
       }
     }
     stamp(art,x,y,w,h,q.a)
   }
   const props=interiors[k];
   for(let j=0;j<props.length;j++){
     const n=dir>0?props.length-1-j:j;
     prop(props[n],n)
   }
   const tool=denTools[k];
   if(tool&&!s[tool.kind]){
     const q=view(tool.z),x=q.x+dir*tool.x*q.u;
     if(q.depth>=-1.17&&q.depth<=3.64){
       const w=.85*q.u,stage=s.dig===tool?digging(s):null;
       shadow(x,q.y,w*1.11,w*.3,q.a);
       stamp(spr[stage?.depth>.7?'hole':'dig'],x,q.y+.075*w,w,(.52-.21*(stage?.depth||0))*w,q.a);
       if(stage){
         const v=stage.present;
         if(v>.01)stamp(tool.kind==='axe'?img['axe.svg']:spr.hammer,x-dir*Math.sign(tool.x)*v*w*.22,q.y-v*w*.71,.67*w*v,.67*w*v,q.a)
       }else if(reachableTool(s)===tool){
         twinkle(x-.07*w,q.y-.56*w,.43*w,q.a*(.6+.38*cos(t*3)));
         offer(tool,x,q.y-.29*w,w*.61,w*.52,.5)
       }
     }
   }
   if(!k&&!reduce)for(let j=0;j*.239<len;j++){
     const q=view(d.z+.239*j);if(q.f>2)continue;
     const x=q.x+q.u*1.25*sin(j*9+.31*t),y=q.y-q.u*(1.34+1.08*cos(j*8+.47*t));
     const r=q.u*(.072+.041*sin(t*3+j));
     stamp(glow,x,y+r*.5,r,r,.81*q.a)
   }
   const px=W*.5+1.08*u*side;
   shadow(px,foot,u*1.71,u*.37,.9-.83*s.h);
   animal(px,foot-u*s.h,u,s.dx*dir,dir,!!s.speed,s.h>.001,s.mode==='digging'?'dig':'den',s.walk,1,viewYaw(s));
   if(tool&&reachableTool(s)===tool&&!s.intent&&!s.groom){
     const q=view(tool.z),pad=26*scale;
     const x=clamp(q.x+dir*tool.x*q.u,pad,W-pad);
     const y=clamp(q.y-.49*q.u,.235*H,min(foot-1.11*u,.645*H));
     digIcon(ctx,x,y,scale);
     offer(tool,x,y,pad,pad,1.8,'paw')
   }
 }
 function flecks(s,x,y,u){
   if(reduce||s.speed<2.3||s.h>.01||s.mode!=='walk'||s.duck)return;
   const dir=viewDir*cos(s.yaw),across=viewDir*sin(s.yaw);
   for(let j=0;j<9;j++){
     const f=(s.walk*.81+j*.275)%1;
     const px=x-u*(across*(f*1.19+.23)+(.17+.16*f)*sin(j*3.96));
     const py=y+u*(dir*.26*f-f*(1-f)*(.46+.5*s.rapid));
     ctx.fillStyle=j%3?'#644322':'#c4944f';ctx.globalAlpha=(1-f)*.8;
     ctx.beginPath();ctx.ellipse(px,py,u*(.01+.017*s.rapid),u*.011,j+f*7,0,TAU);ctx.fill()
   }
   ctx.globalAlpha=1
 }
 // Loose leaves and catkins fan out from the paws. Their position stays
 // relative to the landing patch as the camera travels past it.
 function scatter(s){
   if(reduce)return;
   for(const o of wakes)if(o.kind==='leaves'){
     const f=(s.time-o.time)/.89;
     if(f<0||f>1)continue;
     for(let j=0;j<12;j++){
       const t=j*2.39+o.z;
       const p=at(o.x+f*cos(t)*1.23,o.z+f*(.92*sin(t)-.25),f*(1-f)*(.39+.38*(j%4)));
       ctx.save();ctx.translate(p.x,p.y);ctx.rotate(f*6+t);
       ctx.globalAlpha=.89*(1-smooth((f-.52)/.48));ctx.fillStyle=['#7b5427','#c79344','#a4a343'][j%3];
       ctx.beginPath();ctx.ellipse(0,0,.058*p.u,.027*p.u*Math.abs(cos(f*6+t)),0,0,TAU);ctx.fill();ctx.restore()
     }
   }
 }
 // A turquoise ring always leads away from the current level or path.
 // Keep a thumb-sized target around the same point that was drawn.
 function waymark(x,y,r,link=0,alpha=1){
   const b=reduce?0:sin(world.time*3)*r*.08;
   ctx.save();ctx.translate(x,y);ctx.globalAlpha=alpha;
   ctx.lineCap=ctx.lineJoin='round';
   for(const dark of [true,false]){
     ctx.strokeStyle=dark?'#092218b8':'#a2ffe1';
     ctx.lineWidth=max(scale*1.7,r*.071)*(dark?2.45:1);
     ctx.beginPath();ctx.ellipse(0,0,r,.36*r,0,0,TAU);ctx.stroke();
     ctx.save();ctx.translate(0,-.52*r+b);ctx.rotate(-PI*.5*link);
     ctx.beginPath();ctx.moveTo(-.31*r,-.14*r);ctx.lineTo(0,.15*r);ctx.lineTo(.31*r,-.14*r);ctx.stroke();ctx.restore()
   }
   ctx.restore();
   if(alpha>.37)offer({kind:'down'},x,y-.25*r,max(.92*r,24*scale),.83*r,.56)
 }
 function plank(a,b,c,d,i,across=false){
   const pad=max(2,a.u*.026);
   if(max(a.x,b.x,c.x,d.x)<-pad||min(a.x,b.x,c.x,d.x)>W+pad||
     max(a.y,b.y,c.y,d.y)<-pad||min(a.y,b.y,c.y,d.y)>H+pad)return;
   // Texture the boards along their long axis and bevel the exposed edge.
   ctx.save();
   ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.lineTo(c.x,c.y);ctx.lineTo(d.x,d.y);ctx.closePath();
   ctx.fillStyle=['#856141','#755138','#947050','#846447'][i%4];ctx.fill();
   ctx.clip();
   const w=Math.hypot(b.x-a.x,b.y-a.y),h=Math.hypot(a.x-d.x,a.y-d.y);
   if(across){
     // From the shore the grain recedes into the frame. In this view the
     // short sides are no longer perpendicular to the long sides.
     if(h>.01&&w>.01)ctx.transform((d.x-a.x)/h,(d.y-a.y)/h,(a.x-b.x)/w,(a.y-b.y)/w,a.x,a.y)
   }else{
     ctx.translate(a.x,a.y);ctx.rotate(Math.atan2(b.y-a.y,b.x-a.x)+PI*.5)
   }
   ctx.globalAlpha*=.79;
   const wood=spr.trunk,sw=wood.width*.13;
   ctx.drawImage(wood,wood.width*(.08+.088*(i%9)),0,sw,wood.height,-.13*h,-1.1*w,1.32*h,1.21*w);
   ctx.fillStyle=i%4===0?'#37211157':'#ffc35e19';ctx.fillRect(0,-1.1*w,h,1.2*w);
   ctx.restore();
   ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.strokeStyle='#422b1f';ctx.lineWidth=max(.6,a.u*.026);ctx.stroke();
   ctx.beginPath();ctx.moveTo(a.x,a.y+1);ctx.lineTo(b.x,b.y+1);ctx.strokeStyle='#ffeab85e';ctx.lineWidth=max(.7,a.u*.012);ctx.stroke()
 }
 function upperDeck(){
   if(Math.abs(camZ-OVER)>HALF_DECK+15)return;
   const count=40,spacing=2*HALF_DECK/count;
   for(let j=0;j<count;j++){
     const z=OVER+viewDir*(HALF_DECK-j*spacing);
     if(depthTo(z)<-D*.59)break;
     const edge=viewDir*2.41,near=z-viewDir*(spacing+.006);
     const a=at(-edge,z,0,0),b=at(edge,z,0,0),c=at(edge,near,0,0),d=at(-edge,near,0,0);
     ctx.save();ctx.globalAlpha=smooth((15-depthTo(z))/7);plank(a,b,c,d,j);ctx.restore();
     if(j%5===0)for(const side of [-1,1]){
       if(side===1&&Math.abs(z-OVER)<1.9)continue;
       const q=at(side*2.24,z,0,0),u=q.u;
       const tip=at(side*2.24,z,.77,0),next=at(side*2.24,z-5*spacing*viewDir,.77,0);
       ctx.save();ctx.globalAlpha=smooth((15-depthTo(z))/7);ctx.lineCap='round';
       for(const [color,h,width] of [['#35251c',0,.129],['#946439',.012,.084],['#d59e62',.041,.029]]){
         ctx.beginPath();ctx.moveTo(tip.x,tip.y-h*u);ctx.lineTo(next.x,next.y-h*next.u);
         ctx.strokeStyle=color;ctx.lineWidth=max(scale,u*width);ctx.stroke()
       }
       stamp(spr.stump,q.x,q.y+.12*u,.66*u,1.07*u);
       stamp(spr.fern,q.x+.18*u*side,q.y+.21*u,.84*u,.59*u);
       ctx.restore()
     }
   }
 }
 // The two straight legs of the eight have independent distance scales.
 // Project the upper planks and the end of the jump into the lower lens.
 const lowAxis=routePoint(UNDER),highAxis=routePoint(OVER),deckHeight=elevation(OVER);
 const along=lowAxis.tx*highAxis.tx+lowAxis.ty*highAxis.ty;
 const across=lowAxis.tx*highAxis.ty-lowAxis.ty*highAxis.tx;
 const fromDeck=(x,z,h)=>at(across*z+along*x,UNDER+along*z-across*x,deckHeight+h,0);
 function lowerSpan(){
   const d=depthTo(UNDER);
   if(d>15||d< -1.6)return;
   const p=at(0,UNDER,deckHeight,0),root=at(0,UNDER,0,0),u=p.u;
   const a=smooth((15-d)/6)*smooth((d+1.6)/1.4);
   shadow(root.x,root.y,2*HALF_DECK*u,1.7*u,.87*a);
   for(const dir of [-1,1]){
     const x=p.x+dir*u*4.67;
     stamp(spr.oak1,x,root.y+.44*u,u*2.39,u*7.4,a);
     stamp(spr.fern,x-.34*dir*u,root.y+.24*u,1.78*u,u*1.14,a);
     stamp(spr.rock,x,root.y+.45*u,2.2*u,u,a);
     stamp(spr.crown,x,p.y+.54*u,4.24*u,2.89*u,a)
   }
   const edge=2.41*viewDir;
   ctx.save();ctx.globalAlpha=a;ctx.lineCap='round';
   for(let j=0;j<40;j++){
     const z=-HALF_DECK+j*.4;
     plank(fromDeck(-edge,z,0),fromDeck(edge,z,0),
       fromDeck(edge,z+.4,0),fromDeck(-edge,z+.4,0),j,true)
   }
   for(let i=0;i<=8;i++){
     const z=-HALF_DECK+i*2;
     const q=fromDeck(-edge,z,0),cap=fromDeck(-edge,z,.72);
     const post=(c,w,r,o)=>{
       ctx.strokeStyle=c;ctx.lineWidth=q.u*w;ctx.beginPath();
       ctx.moveTo(r.x,r.y);ctx.lineTo(o.x,o.y);ctx.stroke()
     };
     post('#492d18',.17,q,cap);post('#ae8254',.105,q,cap);
     if(i===8)break;
     const next=fromDeck(-edge,z+2,0),rope=fromDeck(-edge,z+2,.72);
     post('#382115',.43,q,next);post('#89613f',.27,q,next);
     post('#e6b876',.027,q,next);post('#4a311f',.1,cap,rope);post('#c79858',.054,cap,rope)
   }
   ctx.restore()
 }
 function crosswalk(z){
   if(depthTo(z)>13||depthTo(z)< -3.2)return;
   const length=split(z)*2-1.6,left=-length/2,n=21;
   const p=at(0,z,0,0);
   shadow(p.x,p.y+.16*p.u,(length+1.7)*p.u,1.48*p.u,.94);
   for(let j=0;j<n;j++){
     const x=left+j*length/n,k=x+length/n+.012;
     plank(at(x,z+.92,0,0),at(x,z-.92,0,0),at(k,z-.92,0,0),at(k,z+.92,0,0),j);
     if(j%6===1){
       const q=at(x,z+.87,0,0);
       stamp(spr.stump,q.x,q.y+.07*q.u,.54*q.u,.52*q.u);
       stamp(spr.fern,q.x+.21*q.u,q.y+.12*q.u,.79*q.u,.65*q.u)
     }
   }
 }
 function paths(){
   if(camZ>SOURCE-18&&camZ<SINK+18){
     ctx.save();ctx.fillStyle='#e2ffff';
     for(let i=0;i<118;i++){
       const z=brookStation(i*1.139+(reduce||world.gentle?0:world.time));
       if(depthTo(z)<-2.7||depthTo(z)>18)continue;
       const water=brookAt(z),p=at(water.x+.8*water.width*sin(i*7.7),z,.016,0);
       if(p.x>W||p.x+.23*p.u<0||p.y>H)continue;
       ctx.globalAlpha=(.43+.32*sin(i*5+z*2))*smooth((18-depthTo(z))/6);
       const len=(.12+.11*water.rapid)*p.u;
       ctx.fillRect(p.x,p.y,len,max(1,p.u*.018));
       if(water.rapid>.3&&i%2===0)ctx.fillRect(p.x-.31*len,p.y+.04*p.u,len*.61,max(1,p.u*.012))
     }
     ctx.restore();
     drift(true);
     if(!reduce&&!world.gentle)for(const w of wakes)if(w.kind==='ripple'&&w.brook){
       const age=world.time-w.time,z=w.z+.45*age,b=brookAt(z);
       if(b&&age<.67){
         const p=at(lerp(w.x,b.x,smooth(age)),z,0,0);
         ripple({...p,u:p.u*.48},age,1-smooth(age/.67))
       }
     }
   }
   upperDeck();
   if(world.mode!=='log')lowerSpan();
   for(const z of LINKS)crosswalk(z);
 }
 function pathTarget(s){
   const p=passageAt(s);
   if(!p||s.mode!=='walk')return;
   const link=p.kind==='link';
   const q=link?at(s.side*(split(p.edge)-1.52),p.edge,0,0):
     p.kind==='cross'?at(1.48,OVER+.58,0,0):at(p.x+.78,p.z,0,0);
   const r=clamp(.46*q.u,14*scale,.085*W);
   const clear=link?W*.5-viewDir*s.side*max(.24*W,Math.abs(q.x-W*.5)):q.x;
   waymark(clamp(clear,r+5*scale,W-r-5*scale),clamp(q.y,.31*H,floorLine*H+r),r,link?-viewDir*s.side:0)
 }

 function fieldMouse(s){
   for(const path of mouseTrails){
     if(depthTo(path.z)<-.86||depthTo(path.z)>7)continue;
     const m=mousePose(s,path),q=at(m.x,m.z);
     shadow(q.x,q.y,.32*q.u,.093*q.u,.63);
     ctx.save();ctx.translate(q.x,q.y-q.u*m.lift);ctx.scale(-Math.sign(path.x)*viewDir*q.u,q.u);
     const spot=(x,y,w,h,color)=>{
       ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,TAU);ctx.fill()
     };
     ctx.strokeStyle='#8c5538';ctx.lineWidth=.016;ctx.lineCap='round';
     ctx.beginPath();ctx.moveTo(-.1,-.059);ctx.bezierCurveTo(-.21,-.055,-.225,.059*m.run,-.316,-.035);ctx.stroke();
     for(const side of [-1,1])spot(side*(.073+.039*m.run),.002,.048,.019,'#cd8d69');
     spot(-.019,-.064,.131,.079,'#805337');spot(.004,-.043,.089,.044,'#d7ad77');
     spot(.1,-.084,.083,.061,'#aa7241');spot(.067,-.14,.043,.049,'#653d29');
     spot(.074,-.14,.028,.033,'#dc9c79');spot(.135,-.096,.015,.017,'#1c130e');
     spot(.139,-.103,.005,.006,'#fff5ce');spot(.181,-.071,.017,.013,'#442514');
     ctx.restore()
   }
 }
 function fernHunt(s){
   if(s.album.fernStar||s.z<8||s.z>24||s.homeRun||s.bridge)return;
   for(const {z,x} of goldenPaws){
     if(depthTo(z)<-1.2||depthTo(z)>7)continue;
     const q=at(x,z);
     ctx.save();ctx.translate(q.x,q.y);ctx.scale(q.u,.57*q.u*viewDir);
     ctx.fillStyle='#ffcb53';ctx.beginPath();ctx.ellipse(0,0,.071,.061,0,0,TAU);ctx.fill();
     for(const i of [-1,0,1]){
       ctx.beginPath();ctx.ellipse(.056*i,-.102+.014*i*i,.022,.031,0,0,TAU);ctx.fill()
     }
     ctx.restore()
   }
   const {x,z}=fernCache;
   if(depthTo(z)<-1.2||depthTo(z)>8)return;
   const q=at(x,z);
   ctx.save();ctx.translate(q.x,q.y);ctx.scale(q.u,q.u);
   ctx.fillStyle='#66401a';ctx.beginPath();ctx.ellipse(0,0,.32,.115,0,0,TAU);ctx.fill();
   for(let j=-3;j<=3;j++){
     ctx.save();ctx.rotate(j*.45+.06*sin(j+(reduce?0:s.time*2)));
     ctx.fillStyle=j%2?'#71ab35':'#96c449';
     for(let k=1;k<7;k++)for(const b of [-1,1]){
       ctx.beginPath();ctx.ellipse(b*.039,-k*.063,.06-.003*k,.023,-b*.48,0,TAU);ctx.fill()
     }
     ctx.restore()
   }
   ctx.restore();stamp(glow,q.x,q.y-.45*q.u,.29*q.u,.31*q.u,.84)
 }
 function tracks(s){
   for(const print of s.traces){
     if(print.side!==s.side||Math.abs(s.z-print.z)>3.6)continue;
     const atFoot=at(print.x+.119*print.paw*cos(print.yaw),print.z-.119*print.paw*sin(print.yaw));
     if(atFoot.y>H+30)continue;
     ctx.save();ctx.translate(atFoot.x,atFoot.y);
     ctx.scale(atFoot.u,.47*atFoot.u);ctx.rotate(print.yaw+(viewDir<0?PI:0));
     if(print.sand){
       ctx.fillStyle='#f1d491';ctx.globalAlpha=.7*(1-smooth((s.time-print.at-4.2)/2.8));
       ctx.beginPath();ctx.ellipse(0,.014,.078,.059,0,0,TAU);ctx.fill()
     }
     ctx.fillStyle=print.sand?'#905e30':print.wet>.18?'#291409':'#513323';ctx.globalAlpha=.66*(1-smooth((s.time-print.at-4.2)/2.8));
     ctx.beginPath();ctx.ellipse(0,0,.052,.045,0,0,TAU);
     for(const i of [-1.5,-.5,.5,1.5]){
       const x=i*.03,y=-.077+.006*i*i;
       ctx.moveTo(x,y);ctx.ellipse(x,y,.012,.021,i*.11,0,TAU)
     }
     ctx.fill();ctx.restore()
   }
 }
 function contactShade(s,x,y,u){
   const yaw=viewYaw(s);
   const dx=sin(yaw),dy=-.42*cos(yaw);
   const height=max(0,s.h),contact=1-smooth(height/.29);
   const reach=.65+.57*(s.sky?.dusk||0),direct=(1-(s.sky?.rain||0)*.82)/(.98+height*2.7);
   const stand=smooth(s.poise),spread=1+.39*height;
   shadow(x,y,u*(.97+.39*Math.abs(dx)),u*.31,.81/(1+height*2.9));
   // Project each paw using the support clocks of the baked gait. A
   // planted pad travels backwards by the terrain distance. The inside
   // pair take shorter steps on a bend. Keep the shadow on the ground.
   const path=freeTrail(s)?s.groundGait:null;
   const stride=runningWeight(s)*(path?.stride??1);
   const slow=path?.slow??max(s.creep,s.crouch),rapid=path?.rapid??s.rapid;
   const length=strideLength(slow,rapid)*s.strideFactor;
   let free=stride*(1-slow);
   for(const front of [false,true]){
     if(contact)for(const j of [-1,1]){
       const {phase:cycle,contact:stance}=padTiming(s.gait,front,j,slow,rapid,path?.delay);
       const swing=smooth((cycle-stance)/(1-stance));
       const clear=smooth((cycle-stance)/.095)*smooth((1-cycle)/.095);
       free=min(free,clear);
       const step=length*(1-j*s.strideTurn)*(stance*.5-cycle+swing);
       const along=(front?.2:-.17)+stride*(step+(front?.028:-.043));
       const wide=j*lerp(.126,front?.108:.134,stride);
       const pad=path?.pivot?path.pads[(j<0?0:2)+Number(front)]:null;
       const angle=pad?yaw+pad.twist*path.pivot:yaw;
       let touch=1-s.drive*(path?.stride??1)*lerp(smooth((cycle-.29)/.22)*smooth((1-cycle)/.23),clear,stride);
       if(pad)touch*=1-pad.lift*path.pivot;
       shadow(x+u*(along*sin(angle)+wide*cos(angle)),y+.42*u*(wide*sin(angle)-along*cos(angle)),
         .29*u,.102*u,.81*contact*touch*(front?1-stand:1))
     }
   }
   for(const [along,lift,w] of [[-.83,.47+.41*stand,.62],[-.47,.36,.63],
     [-.18,.27,.68],[.14,.36+.17*stand,.62],[.31-.16*stand,.56+.31*stand,.54]]){
     const cast=(lift+height)*reach;
     shadow(x+u*(along*dx+cast*.76),y+u*(along*dy+.26*cast),
       w*u*spread,.44*w*u*spread,.44*direct)
   }
   // The brief elastic rise happens only after the last hind toes have
   // left the ground and ends before the first forepaw reaches it.
   return free*(.026+.009*rapid)
 }
 function questPath(s){
   if(s.bridge||s.homeRun)return;
   for(const o of kitFinds(s)){
     if(o.band!=null||o.side!==s.side||hasFind(s,o))continue;
     const depth=depthTo(o.z);
     if(depth<-.98||depth>11)continue;
     const q=at(o.x,o.z),u=q.u,x=q.x,y=q.y;
     const dig=o.buried,phase=s.dig===o?digging(s):null;
     shadow(x,y,.99*u,.24*u,.83);
     if(dig)stamp(spr[phase?.depth>.71?'hole':'dig'],x,y+.11*u,u*.92,(.46-.18*(phase?.depth||0))*u,1);
     else findArt(ctx,'log',x,y-.16*u,.84*u,-.15);
     if(phase)continue;
     twinkle(x,y-.22*u,.48*u,1);
     if(depth>7.5||s.bound||s.charging||s.intent||s.mode!=='walk')continue;
     const pad=24*scale;
     if(dig){
       const tx=clamp(x,pad,W-pad),ty=clamp(y-.59*u,H*.24,H*.66);
       digIcon(ctx,tx,ty,scale);offer(o,tx,ty,pad,pad,1.9,'paw')
     }
     offer(o,x,y-u*.14,max(pad,u*.44),max(pad,u*.28),.93)
   }
 }
 // Project the same bark skin onto the support under the paws. The
 // central passage keeps its ordinary door and separate interior view.
 function oakWood(s){
   const skin=spr.fallen;
   function strip(start,end,halfWidth,ramp){
     const n=ramp?20:32;
     const edge=i=>{
       const z=lerp(start,end,i/n);
       return ramp?at(rampX(z),z,rampHeight(z)-.055,0):at(0,z,roofHeight(0)-.12,0)
     };
     let i=viewDir>0?n:0,a=edge(i);
     for(;i!==(viewDir>0?0:n);i-=viewDir){
       const j=i-viewDir,b=edge(j),dy=b.y-a.y,dx=b.x-a.x;
       const w=halfWidth*(a.u+b.u);
       if(Math.abs(dy)>.05&&max(a.y,b.y)>0&&min(a.y,b.y)<H){
         ctx.save();
         ctx.transform(w,0,dx,dy,a.x,a.y);
         const overlap=.6/Math.abs(dy);
         ctx.drawImage(skin,0,min(i,j)*skin.height/n,skin.width,skin.height/n,-.5,-overlap,1,1+2*overlap);
         ctx.restore()
       }
       a=b
     }
   }
   const ramp=s.z<dens[0].end&&(!s.den||s.den===dens[0]);
   if(ramp&&viewDir<0)strip(OAK_RAMP.foot,OAK_RAMP.lip,.38,true);
   if(s.mode==='roof')strip(s.den.z,s.den.end,2.1,false);
   if(ramp&&viewDir>0)strip(OAK_RAMP.foot,OAK_RAMP.lip,.38,true)
 }
 function walk(s,arrival=null,departure=null){
   camera(s);
   const roof=s.mode==='roof';
   if(roof){
     const b=s.vault,lift=b?b.lift*4*b.t*(1-b.t):0;
     span+=unit*(deck(s)+s.h-lift);
     top=horizon+span*D/(D+32)
   }else if(s.mode==='log'){
     // Raise the ground projection with the camera. The foot anchor stays
     // at the same part of the screen throughout the climb.
     span+=unit*(departure?.height??deck(s));
     top=horizon+span*D/(D+32)
   }
   if(arrival){
     // Look down the actual trail from Sammy's current altitude. Bring
     // the horizon back to the walking position as the paws reach ground.
     const r=smooth((arrival.t-.58)/.42);
     const feet=lerp(arrival.y,horizon+span,r);
     unit=lerp(arrival.u,unit,r);
     horizon=feet-D*.47*unit;
     span=feet-horizon+arrival.h*unit;
     top=horizon+span*D/(D+32)
   }
   if(departure?.skip)return at(s.x,s.z,departure.feet,0);
   ground();pondLife();paths();tracks(s);fernHunt(s);
   // Depth-sorted decorations. Skip the distant side of the loop and stop
   // just behind Sammy instead of testing every object on the whole route.
   let lo=0,hi=deco.length;
   while(lo<hi){
     const mid=(lo+hi)>>1;
     if(deco[mid].z>s.z+25*viewDir)lo=mid+1;else hi=mid
   }
   const active=near(s);
   for(let j=viewDir>0?lo:lo-1;j>=0&&j<deco.length&&depthTo(deco[j].z)>=-D*.57;j+=viewDir)paint(deco[j],active);
   if(arrival)return at(s.x,s.z);
   if(s.mode==='log')lowerSpan();
   if(roof||s.z<dens[0].z)oakWood(s);
   if(camZ>=LOG.start-17&&camZ<LOG.tip+17)
     windfall(ctx,s,spr,at,shadow,depthTo,viewDir,-D*.62,W,H);
   if(departure?.turning)return at(s.x+offset(s)+s.shift,s.z);
   if(departure)return at(s.x,s.z,departure.feet,0);
   // Only the two forest projections crossfade. Keep the paw shadows,
   // the live pose and all interaction markers in front of both views.
   const fade=trailFade(s);
   if(fade&&previous){
     ctx.globalAlpha=fade;ctx.drawImage(previous,0,0,W,H);ctx.globalAlpha=1
   }
   fieldMouse(s);crossing(s);guide(s);pathTarget(s);questPath(s);
   if(mapTarget(s))trailLights(s,(z,x,h,r)=>{
     if(depthTo(z)<-.68||Math.hypot(s.z-z,s.x-x)<.4)return;
     const q=at(x,z,h),size=clamp(r*q.u,.86*scale,3.8*scale);
     ctx.beginPath();ctx.arc(q.x,q.y,size*2.75,0,TAU);ctx.fillStyle='#53ffe337';ctx.fill();
     ctx.beginPath();ctx.arc(q.x,q.y,size,0,TAU);ctx.fillStyle='#bcfff2';ctx.fill()
   });
   const f=s.flight;
   const level=roof||s.mode==='log'?deck(s):s.mode!=='water'?0:f?lerp(f.side?0:bridgeY(f.from-WATER),bridgeY(f.to-WATER),f.t):bridgeY(s.z-WATER);
   const p=at(s.x+offset(s)+s.shift,s.z,level),atPatch=s.mode==='digging';
   if(active){
     const a=at(active.x,active.z);
     ctx.strokeStyle='#ffdb83c9';ctx.lineWidth=scale*2;ctx.beginPath();
     ctx.ellipse(a.x,a.y,a.u*.63,a.u*.21,0,0,2*PI);ctx.stroke()
   }
   aim(s);flecks(s,p.x,p.y,unit);scatter(s);
   const spring=contactShade(s,p.x,p.y,unit);
   if(s.bound?.oak&&s.bound.t>.26){
     approachBark(s,p);return
   }
   if(s.chop){
     const {bend,raise,weight}=chopPose(s.chop.t);
     listen(s,p.x,p.y,unit/96,.97,weight*(.87+.13*raise-.44*bend));
     pack(s,p.x,p.y,unit,.97)
   }else animal(p.x,p.y-(s.h+spring)*unit,unit,s.dx*viewDir,s.dz*viewDir,s.speed>.05,s.h>.01||!!s.logMount,atPatch?'dig':'walk',
     atPatch?s.elapsed:s.walk*.865,1,viewYaw(s)-(s.mode==='water'?Math.atan(spanSlope(s.z)):0));
   if(!s.bridge&&depthTo(LOG.cut)>-D*.46&&depthTo(LOG.cut)<9)
     splitWood(ctx,s,at,p,img['axe.svg'],twinkle,reduce||s.gentle);
   // A finger on Sammy is still a movement stick until released as a tap.
   if(canDrink(s)||s.mode==='walk'&&!s.h&&!s.bound&&!s.charging&&!s.duck){
     const x=p.x,y=p.y,stand=smooth(s.poise),turn=sin(viewYaw(s));
     offer({kind:'sammy'},x+.115*unit*turn,y-unit*(.46+.16*stand),unit*.47,unit*(.51+.16*stand),.61);
     offer({kind:'sammy'},x-.68*unit*turn,y-unit*(.42+.18*stand),.29*unit,.34*unit,.38)
   }
   if(atPatch){
     const phase=digging(s);
     if(phase?.present>.01){
       const x=p.x+viewDir*s.dx*.37*unit,y=p.y-phase.present*unit*.44;
       if(s.dig.kind==='kit')findArt(ctx,'holder',x,y,.46*unit*phase.present);
       else nut(x,y,unit*.31*phase.present,false,1,1)
     }
   }
   if(s.mode==='digging'&&!reduce&&digging(s).scoop>.25){
     for(let i=0;i<13;i++){
       const t=(s.elapsed*3+i*.193)%1;
       ctx.fillStyle=i%2?'#71492c':'#ad7347';ctx.fillRect(p.x+viewDir*s.dx*unit*(.46-t*.86),p.y-t*(1-t)*unit*1.19,unit*.035,unit*.035)
     }
   }
 }
 // One seamless band around the circumference. Bake the extra half-turn and
 // vertical overlap once so a projected strip can cross the zero meridian.
 const TILE=800;
 function bakeOak(){
   const n=TILE,margin=64,patch=surface(n,n),p=patch.getContext('2d');
   const tmp=surface(n+margin,n+margin),g=tmp.getContext('2d');
   g.drawImage(img.bark,0,0,n+margin,n+margin);
   g.globalCompositeOperation='destination-in';
   for(const axis of [0,1]){
     const fade=g.createLinearGradient(axis*n,(1-axis)*n,axis*(n+margin),(1-axis)*(n+margin));
     fade.addColorStop(0,'#000');fade.addColorStop(1,'#0000');
     g.fillStyle=fade;g.fillRect(0,0,n+margin,n+margin)
   }
   for(const y of [n-margin,-margin])for(const x of [n-margin,-margin])p.drawImage(tmp,x,y);
   p.globalCompositeOperation='destination-over';p.fillStyle='#594931';p.fillRect(0,0,n,n);
   const tex=spr.trunk=surface(n*1.52,n*2);
   const c=tex.getContext('2d');
   for(let j=0;j<2;j++)for(let i=0;i<2;i++)c.drawImage(patch,n*i,n*j);
   const base=spr.loam=surface(880,282),gnd=base.getContext('2d');
   gnd.drawImage(img.trail,0,320,1024,478,0,0,880,282);
   gnd.fillStyle='#18210d89';gnd.fillRect(0,0,880,282);
   gnd.globalCompositeOperation='destination-in';
   const fade=gnd.createLinearGradient(0,0,0,116);
   fade.addColorStop(0,'#0000');fade.addColorStop(1,'#000');gnd.fillStyle=fade;gnd.fillRect(0,0,880,282);
   tmp.width=patch.width=1
 }
 function panoramic(pic,theta,p,zoom){
   const f=max(W/pic.width,H/pic.height)*zoom,w=f*pic.width,h=f*pic.height;
   const shift=reduce?0:theta/PI;
   const cx=W*.5+(shift-.5)*w;
   for(let n=-2;n<=2;n++){
     const x=cx+w*n;
     if(x>=W||x+w<=0)continue;
     ctx.save();ctx.translate(x+(n%2?w:0),(H-h)*p);ctx.scale(n%2?-1:1,1);
     ctx.drawImage(pic,0,0,w,h);ctx.restore()
   }
 }
 function trunk(cx,r,root,u,angle,id,alpha){
   if(alpha<.005||cx+r<0||cx-r>W)return;
   const low=min(H,root+.52*u);
   if(low<=0)return;
   const n=TILE,tex=spr.trunk,ht=6.9*u,off=angle/TAU+id*.372;
   const strips=clamp(Math.round(r*.55),34,bands<400?68:128);
   const start=((off-.25)%1+1)%1;
   const sy=((.84-root/ht+id*.137)%1+1)%1;
   const q=low/ht,part=min(1,q);
   ctx.globalAlpha=alpha;
   // Equal arcs become narrow near the silhouette. Use a single shared edge
   // between samples and a subpixel overlap to avoid daylight at the joints.
   let x=cx-r;
   for(let j=0;j<strips;j++){
     const x2=cx-r*cos(PI*(j+1)/strips);
     const l=(start+.5*j/strips)*n,w=.5*n/strips;
     if(x2>0&&x<W){
       ctx.drawImage(tex,l,sy*n,w+.28,n*part,x,0,x2-x+.7,ht*part);
       for(let v=1;v<q;v++){
         const amount=min(1,q-v);
         ctx.drawImage(tex,l,sy*n,w+.28,n*amount,x,v*ht-.4,x2-x+.7,ht*amount+.5)
       }
     }
     x=x2
   }
   const edge=ctx.createLinearGradient(cx-r,0,cx+r,0);
   for(const [a,tint] of [[0,'#fced934e'],[.065,'#ecc87523'],[.22,'#ddcc8217'],[.46,'#172a1817'],[.72,'#141a0c4e'],[.95,'#0e130dc4'],[1,'#151602a2']])edge.addColorStop(a,tint);
   ctx.fillStyle=edge;ctx.fillRect(cx-r,0,r*2+.6,low);
   ctx.globalAlpha=1
 }
 // Knots, mossy forks and shelf fungi are pinned to world angles. Back-facing
 // boughs pass behind the oak. The nearer ones foreshorten as they face us.
 function oak(t,cx,root,u,angle,r,alpha,wide){
   if(alpha<.008||cx+r+u*4<0||cx-r-u*4>W)return;
   const rough=t.id*.941,sy=sin(rough);
   function limbs(front){
     for(let i=0;i<6;i++){
       const level=1.8+i*1.78+.37*sin(rough+3*i),base=root-u*level;
       if(base<-1.35*u||base>H+1.6*u)continue;
       const a=rough+.75+2.42*i-angle,l=sin(a),side=Math.sign(l),depth=cos(a);
       if((depth>0)!==front)continue;
       const span=1+.184*sin(1.94*i+rough)+.124*cos(rough*2.3-i);
       const amt=Math.abs(l),dx=(r*.72+u*1.16*span)*l;
       const fade=alpha*smooth((amt-.18)/.5)*(1-wide*.27);
       const breeze=reduce?0:.024*sin(world.time*1.76+rough+i)+.011*sin(world.time*3.1+i*3);
       const y=base+(.25*depth+breeze*amt)*u;
       if(fade<.006)continue;
       ctx.save();ctx.translate(cx+dx,y);ctx.rotate(-side*(.074+.277*cos(2.44*i+rough)-breeze));
       ctx.scale(side,1);ctx.globalAlpha=fade;
       ctx.drawImage(spr.bough,-1.62*amt*u*span,-.53*u,3.24*amt*u*span,(.74+.2*span)*u);ctx.restore();
       stamp(spr.crown,cx+dx+u*1.55*l*span,y+(.38+1.55*amt*breeze)*u,u*(1.38*span+.3+.98*amt),u*(1.17+.59*amt*span),fade*.97)
     }
   }
   limbs(false);
   trunk(cx,r,root,u,angle,t.id,alpha);
   for(let i=0;i<11;i++){
     const a=rough+2.24+i*2.025-angle,depth=cos(a);
     if(depth<.02)continue;
     const x=cx+r*sin(a),y=root-u*(.95+i*1.057+.33*sin(i*7.7+rough));
     if(y<-.35*u||y>H+.6*u)continue;
     const dim=alpha*smooth(depth*4),size=u*(.26+.098*sin(i*4.63+sy));
     shadow(x+.038*u,y+.012*u,size*1.69,size*.68,dim);
     if((i+t.id)%4===1){
       stamp(spr.shrooms,x,y+.049*u,size*.93,size*.76,dim);
       stamp(spr.moss,x,y+.066*u,size*.94,size*.23,dim)
     }else{
       stamp(spr.moss,x,y+.062*u,size*1.4,size*.4,dim);
       if(i%2)stamp(spr.fern,x,y+.045*u,size*1.39,size*.71,dim*.98)
     }
   }
   limbs(true);
   if(root<H+u*1.14){
     shadow(cx,root+.87*u,u*5.6,u*1.47,alpha);
     stamp(spr.roots,cx,root+1.57*u,4.41*u,2.68*u,alpha);
     stamp(spr.moss,cx-.45*u,root+1.23*u,1.47*u,.71*u,alpha);
     stamp(spr.fern,cx-r*1.24,root+1.45*u,2.21*u,1.21*u,alpha);
     stamp(spr.bush,cx+r*1.54,root+1.53*u,1.95*u,1.41*u,alpha);
     stamp(spr.shrooms,cx+.69*u,root+1.04*u,.48*u,.454*u,alpha)
   }
 }
 let branchTarget=null;
 function atBranch(x,y){
   const b=branchTarget;
   return !!b&&Math.hypot((x*scale-b.x)/b.rx,(y*scale-b.y)/b.ry)<=1
 }
 function sampleLeap(n,weight=1){
   const i=floor(n),d=poseFraction(n-i);
   samplePose(LEAPS+i,(1-d)*weight);
   samplePose(LEAPS+i+1,d*weight)
 }
 function trackedPose(n,x,y,u,sign){
   ctx.save();ctx.translate(x,y);ctx.scale(sign,1);
   sampleLeap(n);
   showPose(0,0,u/96);
   ctx.restore()
 }
 // Keep the incoming side through the catch even though the two trees
 // exchange roles. The first and last flight samples are the actual
 // push and wrist contact, not the crouched ends of the path jump.
 function crossingPose(rig,x,y,size,leaving){
   const first=closeFrames.length,ready=requestPose(LEAPS+first);
   const sign=leaving?rig.side:-rig.side,chase=rig.chase||0;
   ctx.save();ctx.translate(x,y);ctx.scale(sign,1);
   if(leaving&&rig.dt<=0){
     const t=rig.u,turn=smooth(t/.23);
     if(ready){
       samplePose(LEAPS,1-turn);
       sampleLeap(first+7*t,turn)
     }else{
       poseGrid(8*40,24*40,chase,10*(1-chase),40)
     }
   }else if(leaving){
     const n=9*rig.t,i=floor(n);
     const cell=j=>ready&&j===0?LEAPS+first+7:ready&&j===9?LEAPS+first+8:(24+j)*40;
     posePair(cell(i),cell(min(i+1,9)),poseFraction(n-i))
   }else{
     // Keep the first wrist down for the compression. Then turn with
     // the lens into the new direction, on a standing four-paw pose.
     const age=SETTLE-rig.rest,turn=smooth((age-.246)/.124);
     if(ready)sampleLeap(first+8+9*min(1,age/.32),1-turn);
     else samplePose(33*40,1-turn);
     poseGrid(16*40,16*40,0,30+10*chase,40,turn)
   }
   showPose(0,0,size/96);
   ctx.restore()
 }
 // The chase camera turns from profile to rear during the push-off.
 // Use the corresponding joint projections for the push and the first
 // two beats of a catch. Fall back to the walking page while decoding.
 function chasePose(rig,x,y,size,leaving){
   const load=leaving&&rig.dt<=0,age=SETTLE-rig.rest;
   if(load||rig.rest&&age<=.32){
     const frame=closeFrames.length+(load?7*rig.u:8+9*clamp(age/.32,0,1));
     if(requestPose(LEAPS+floor(frame))&&requestPose(LEAPS+Math.ceil(frame)))
       return trackedPose(frame,x,y,size,load?rig.side:1)
   }
   // The walking atlas also has ten rear-facing airborne poses.
   const phase=rig.fly&&rig.dt>=0?24+9*rig.t:leaving?8-3*rig.load:5+3*smooth(rig.land*4);
   const n=floor(phase),next=min(33,n+1);
   const yaw=(1-rig.chase)*6.5*rig.side*(leaving?1:-1);
   poseGrid(n*40,next*40,poseFraction(phase-n),(yaw+40)%40,40);
   showPose(x,y,size/96);
   ctx.globalAlpha=1
 }
 // The profile flight is mirrored. Recovery already has both bearings
 // in the atlas, so mirroring again would reverse the first wrist plant.
 function dropPose(s,x,y,u,dir){
   const b=s.transit,t=b.t,load=clamp(1+(b.elapsed-b.prep)/min(b.prep,LOAD),0,1);
   const branch=b.kind==='bough';
   // Gather a little earlier on a deep fall. Leave both joins and the
   // apex untouched, and start unfolding the wrist just before contact.
   const wrist=branch?smooth((t-.52)/.38):0;
   const flight=t+.17*(1-t)*wrist*b.height/HEIGHT;
   const hand=branch?smooth(1-(1-t)*b.duration/.058):0;
   const phase=t===0?load*17:t<1?lerp(114+63*flight,178,hand):(dir<0?250:178)+23*b.land;
   trackedPose(phase,x,y,u,branch&&t===1?1:dir);
   if(b.land>0&&!reduce){
     const f=b.land;
     for(let i=0;i<13;i++){
       const a=i*2.384+3.1,r=(.32+.34*(1+cos(6.7*i)))*u;
       const dx=cos(a)*r*(.4+f),dy=u*(.18*f*sin(a)-f*(1-f)*(.46+.83*sin(i*8.15)**2));
       ctx.globalAlpha=.88*(1-smooth((f-.4)/.6));
       ctx.fillStyle=['#a36e34','#acb144','#dba551','#604418'][i%4];
       ctx.beginPath();ctx.ellipse(x+dx,y+dy,u*.049,u*.023,a+f*6,0,TAU);ctx.fill()
     }
     ctx.globalAlpha=1
   }
 }
 // Anchor the descent affordance below the current foothold. The
 // launch limb itself is a single uninterrupted strip of tapered bark.
 function descentMark(rig,s){
   if(s.mode!=='top'||s.relay||s.transit||s.aimBand!=null||s.wrap)return;
   const fade=smooth((rig.v-.45)/.46)*smooth(rig.land*3);
   if(!fade)return;
   const p=rig.project(rig.track,rig.alt);
   waymark(p.x,min(p.y+p.u*1.04,floorLine*H+.072*H),.381*p.u,0,fade)
 }
 function shortcut(s){
   const b=s.transit,t=b.t,delta=b.elapsed-b.prep;
   // Stay behind the squirrel while the trunk recedes. The boards turn
   // into the upper trail at the apex, before the front paws touch down.
   const z=b.z-OVER,height=deckHeight+s.h,lift=s.h-b.height*(1-t);
   const from=b.saved||s;
   world={...s,mode:'log',x:lerp(from.x,z*across,t),z:lerp(from.z,UNDER+z*along,t),h:0};
   const start=walk(world,null,{height:height-(reduce?.25:.58)*lift,feet:height,skip:t>=.9});
   world=s;hit.length=0;
   const rig={unit:start.u,cx:start.x,cy:start.y,fly:true,chase:1,side:1,t,
     dt:delta,u:smooth(1+delta/b.prep),load:launchCompression(delta),rest:t===1?SETTLE-.32*b.land:0};
   if(t<=.56){
     shadow(start.x,start.y+lift*unit,.87*unit,.25*unit,.79*(1-smooth(t/.19)));
     chasePose(rig,start.x,start.y,.977*unit,true);
     pack(s,start.x,start.y,unit);
     return
   }
   approachGround(s,rig)
 }
 function descent(s){
   if(s.transit.kind==='shortcut')return shortcut(s);
   const b=s.transit,t=b.t,over=b.kind==='cross',r=reduce?0:1;
   const direction=over?1:s.dx<0?-1:1;
   const run=over?3.16:3.74,shift=smooth(t),lift=sin(t*PI);
   const u=min(W*.221,H*.157)*(1+(s.camera||0)*.44-r*.113*lift);
   const x=W*.5+direction*(shift-.5)*.51*u;
   const y=H*(floorLine-.04-r*.085*lift+.04*shift+.012*r*sin(PI*b.land));
   const floor=y+s.h*u;
   const project=k=>x+direction*(k-run*t)*u;
   cover(over?img.brook:img.cascade,.36+.27*r*shift,.18+.61*r*shift,1.34+.084*r*lift);
   const ground=over?0:1.55;
   if(floor<H+.42*u)ctx.drawImage(spr.loam,0,floor-.42*u,W,max(3.2*u,H-floor+.42*u));
   for(const side of [-1,1]){
     const px=project(side*3.23+1.6);
     stamp(spr.oak0,px,floor+.51*u,2.4*u,8.85*u,.94);
     stamp(spr.fern,px,floor+.34*u,2.23*u,1.43*u);
     stamp(spr.crown,px,floor-3*u,4.79*u,3.8*u,.9)
   }
   const top=floor-b.height*u,edge=project(0);
   if(over){
     const base=project(-.55);
     stamp(spr.oak1,base,floor+.52*u,1.59*u,7.23*u);
     stamp(spr.rock,base,floor+.44*u,1.67*u,.78*u);
     stamp(spr.log,project(-2.01),top+.66*u,5.96*u,1.02*u);
     stamp(spr.fern,project(-.82),top+.19*u,1.36*u,.89*u)
   }else{
     for(let i=0;i<3;i++){
       stamp(spr.rock,project(-1.65),top+(2.31-.53*i)*u,5*u,1.19*u);
       stamp(spr.moss,project(-1.39+i*.37),top+(.38+.07*i)*u,2.19*u,.68*u)
     }
     stamp(spr.fern,project(-1.28),top+.18*u,1.41*u,1.08*u);
     stamp(spr.shrooms,edge-.66*u,top+.06*u,.52*u,.5*u)
   }
   for(let j=0;j<7;j++){
     const px=project(ground+j*.92),fac=.71+.24*cos(j*2.31);
     stamp(j%3?spr.moss:spr.fern,px,floor+.46*u,1.46*u*fac,.77*u*fac);
     if(j%2===1)stamp(spr.flowers,px,floor+.38*u,.68*u,.45*u)
   }
   shadow(x,y+u*(t<.29?s.h-b.height:s.h),1.29*u,.25*u,
     max(1-smooth(t/.23),smooth(1-s.h/1.82)));
   dropPose(s,x,y,.97*u,direction);pack(s,x,y,u,direction*PI/2)
 }
 // Lightweight height markers attach to the same projections as the moss.
 // Each marker is also a generous touch target for a climb in either direction.
 function heightMark(s,tip,k,side,alpha){
   const meters=branchHeight(s.tree,k),chosen=s.ladder===k,here=rung(s)===k;
   const size=clamp(W*.035,12*scale,16*scale);
   const w=size*(s.tree.spur?4.25:meters===12?3.83:3.34),h=size*1.88;
   const x=W*.5+side*clamp((tip.x-W*.5)*side+.22*tip.u,-.054*W,.3*W);
   const y=tip.y-.63*tip.u-h*.5;
   const fade=alpha*smooth((y/H-.135)/.064)*(1-smooth((y/H-.681)/.078));
   if(fade<.012)return;
   ctx.save();ctx.globalAlpha=fade;
   ctx.beginPath();ctx.moveTo(x,y+.34*h);ctx.lineTo(tip.x,tip.y-.08*tip.u);
   ctx.strokeStyle='#ffedb9';ctx.lineWidth=1.5*scale;ctx.stroke();
   ctx.fillStyle='#ffe49c';ctx.beginPath();ctx.arc(tip.x,tip.y-.08*tip.u,2.4*scale,0,TAU);ctx.fill();
   ctx.fillStyle=here?'#ffde8c':'#10261ef0';
   ctx.strokeStyle=chosen||here?'#ffe39a':'#eadcaaad';
   ctx.lineWidth=(chosen?1.9:1)*scale;ctx.beginPath();
   ctx.roundRect(x-w*.5,y-h*.5,w,h,h*.5);ctx.fill();ctx.stroke();
   ctx.fillStyle=here?'#30220c':chosen?'#ffe09a':'#fff9e2';
   ctx.font='600 '+size+'px system-ui, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.fillText(metres(meters),x,y+.035*size);ctx.restore();
   if(fade>.32)offer({kind:'height',band:k},x,y,w*.55,h*.7,.42)
 }
 // The canvas fallback uses the same fixed height rows as the 3D view
 // during a drag, even when the neighbouring oak is on the left.
 function branchGuide(s,goals,rig){
   const fly=s.mode==='swing',j=fly?s.toBand:s.aimBand,other=partner(s.tree),tip=goals[j];
   const a=reachFor(s.tree,s.band),b=s.tree.span-reachFor(other,j);
   const from=branchHeight(s.tree,s.band)+branchLift(s.tree,s.band,0),to=branchHeight(other,j)+branchLift(other,j,0);
   const {arc}=flightPlan(s.tree,s.band,j);
   const x=W-42*scale,gold='#ffde88',ink='#362712';
   ctx.save();
   if(s.inset>0)runGuide(ctx,{x:rig.cx,y:rig.cy},rig.project(a,from,s.band),scale);
   ctx.lineWidth=2*scale;ctx.strokeStyle=ink;ctx.fillStyle=gold;
   let last=tip;
   for(let i=47;i>2;i--){
     const t=i/48,q=rig.project(lerp(a,b,t),lerp(from,to,t)+4*arc*t*(1-t));
     if(Math.hypot(last.x-q.x,last.y-q.y)<11*scale||Math.hypot(q.x-tip.x,q.y-tip.y)<20*scale)continue;
     ctx.beginPath();ctx.arc(q.x,q.y,2.4*scale,0,TAU);ctx.stroke();ctx.fill();last=q
   }
   if(fly){ctx.restore();return}
   landingRing(tip.x,tip.y,max(.48*tip.u,15*scale),1);
   ctx.strokeStyle=gold;ctx.lineWidth=1.5*scale;
   ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold '+14*scale+'px system-ui, sans-serif';
   for(let k=0;k<=highestLanding(s.tree,s.band);k++){
     const y=bandRow(H/scale,k)*scale;
     if(k===j){
       ctx.beginPath();ctx.moveTo(tip.x,tip.y);ctx.lineTo(x,y);ctx.stroke()
     }
     ctx.beginPath();ctx.roundRect(x-34*scale,y-16*scale,68*scale,32*scale,16*scale);
     ctx.fillStyle=k===j?gold:ink;ctx.fill();ctx.stroke();
     ctx.fillStyle=k===j?ink:gold;
     ctx.fillText((k<s.band?'↓ ':k>s.band?'↑ ':'')+metres(branchHeight(other,k)),x,y)
   }
   ctx.restore()
 }
 // Place the height and the full mossy tip in the same touch region.
 // The next tree can be on either side after a return or a half turn.
 function landingChoice(s,tip,k,side,alpha,rig){
   const f=clamp(.035*W,12*scale,16*scale);
   const sz=f*1.95,w=f*(s.tree.spur?5.1:k===2||k<s.band?4.1:3.26);
   const x=clamp(tip.x+side*(.52*tip.u+.5*w),w*.66,W-w*.66);
   const y=tip.y-.27*tip.u;
   const selection={kind:'landing',band:k,rail:true};
   if(k!==s.band){
     landingRing(tip.x,tip.y,max(.463*tip.u,13*scale),.93*alpha);
     twinkle(tip.x,tip.y-.16*tip.u,.216*tip.u,alpha)
   }
   ctx.save();ctx.globalAlpha=alpha;
   ctx.lineWidth=1.4*scale;ctx.strokeStyle='#ffde88';
   ctx.beginPath();ctx.moveTo(tip.x,tip.y);ctx.lineTo(x,y);ctx.stroke();
   ctx.fillStyle='#ffdf99';ctx.beginPath();ctx.roundRect(x-.5*w,y-.5*sz,w,sz,sz*.5);ctx.fill();
   ctx.strokeStyle='#553614';ctx.lineWidth=scale;ctx.stroke();ctx.fillStyle='#312009';
   ctx.font='bold '+f+'px system-ui, sans-serif';ctx.textBaseline='middle';ctx.textAlign='center';
   ctx.fillText((k<s.band?'↓ ':k>s.band?'↑ ':'')+metres(branchHeight(partner(s.tree),k)),x,y+.055*f);ctx.restore();
   offer(selection,x,y,.6*w,.9*sz,.37);
   offer(selection,tip.x,tip.y-.1*tip.u,.64*tip.u,.46*tip.u,.51);
   const tree=partner(s.tree),reach=reachFor(tree,k);
   const mid=rig.project(tree.span-.46*reach,branchHeight(tree,k)+branchLift(tree,k,.54*reach),k);
   offer(selection,mid.x,mid.y,.58*mid.u,.42*mid.u,.41)
 }
 // Blend only the scenery, never two images of Sammy. Once the trail
 // fills the frame, release the temporary layer and draw it directly.
 function approachGround(s,rig){
   const b=s.transit,amount=smooth((b.t-.56)/.34);
   const reverse=+(b.kind==='bough'&&b.direction<0);
   const old=ctx;
   world={...s,mode:'walk',x:b.x,z:b.z,tree:null,transit:null,h:0,alt:0,
     lead:0,shift:0,sway:0,reverse,poise:0,crouch:0,yaw:PI*reverse,dx:0,dz:1-2*reverse};
   let point;
   try{
     if(amount<1){
       landingLayer??=surface(W,H);
       ctx=landingLayer.getContext('2d');
       ctx.clearRect(0,0,W,H)
     }else landingLayer=retire(landingLayer);
     point=walk(world,{t:b.t,u:rig.unit,y:rig.cy,h:s.h})
   }finally{
     ctx=old;world=s;hit.length=0
   }
   if(amount<1){
     ctx.globalAlpha=amount;ctx.drawImage(landingLayer,0,0);ctx.globalAlpha=1
   }
   const x=lerp(rig.cx,point.x,amount),y=lerp(rig.cy,point.y-point.u*s.h,amount);
   const size=lerp((b.kind==='shortcut' ? .977 : .857)*rig.unit,.977*point.u,amount);
   shadow(x,y+s.h*point.u,1.62*size,.29*size,.94*(1-smooth(s.h/2.1)));
   // The final camera faces along the path regardless of the launch side.
   if(b.kind==='shortcut'){
     chasePose(rig,x,y,size,true);pack(s,x,y,size)
   }else dropPose(s,x,y,size,rig.side)
 }
 // Move a single set of paws into the exact grip about to appear on
 // the trunk. Only the scenery dissolves between the two projections.
 function approachBark(s,p){
   const b=s.bound,t=b.t,rail=smooth((t-.26)/.74);
   const grip={...s,tree:b.oak,mode:'climb',azimuth:b.azimuth,alt:b.rise,
     perch:0,grip:0,gripTarget:0,traverse:0,rise:0,h:0,bound:null};
   const rig=lens(grip,W,H,reduce,floorLine),side=rig.side;
   const fade=smooth((t-.45)/.52);
   if(fade){
     const old=ctx;
     try{
       if(fade<1){
         landingLayer??=surface(W,H);
         ctx=landingLayer.getContext('2d');ctx.clearRect(0,0,W,H)
       }
       world=grip;canopy(grip,rig)
     }finally{ctx=old;world=s}
     if(fade<1){
       ctx.globalAlpha=fade;ctx.drawImage(landingLayer,0,0);ctx.globalAlpha=1
     }
   }
   const bark=rig.cx+(.827-.142*rig.p)*rig.unit*.518*rig.spread*side;
   const x=lerp(p.x,bark,rail),y=lerp(p.y-s.h*p.u,rig.cy+(b.rise-s.h)*rig.unit,rail);
   const size=lerp(.977*p.u,1.039*rig.unit,rail);
   const turn=smooth((t-.33)/.31),reach=smooth((t-.57)/.15);
   const yaw=viewYaw(s)+delta(-side*PI*.5,viewYaw(s))*turn;
   if(reach<1)bodyPose(x,y,size/.977,s.dx,s.dz,true,true,'walk',0,1-reach*reach,yaw);
   if(reach)catchPose(grip,x,y,size,side,rig.spread,(t-1)*b.duration,reach);
   pack(s,x,y,size,yaw,reach)
 }
 // Match the same reaching pose on either side of the first front-paw
 // contact. Sink at the shoulders as the rear pair swings onto the bark.
 function catchPose(s,x,y,size,side,profile,age,alpha=1){
   const hold=smooth((age-.012)/.142);
   y+=.046*size*sin(PI*smooth(age/.18));
   if(hold<1)transfer({...s,perch:1-clamp((age+.16)/.23,0,1)},x,y,size,-side,alpha*(1-hold*hold));
   if(hold)cling(s,x,y,size,hold,side,profile)
 }
 function canopy(s,preview=null){
   const normal=preview||chaseLens(lens(s,W,H,reduce,floorLine),s,W,H);
   const rig=s.transit?followDrop(normal,s,W,H,reduce,floorLine):normal;
   const {side,poseAngle:a,pano,project,unit:u,cx,cy,dt,fly,t,v,p,alt,land,rest,load}=rig;
   const leaving=fly&&dt>=-LOAD;
   if(s.transit?.t>=.9){approachGround(s,rig);return}
   const trunkPos=project(0,0),neighbor=partner(s.tree),other=project(s.tree.span,0);
   const root=cy+alt*u*rig.tierScale;
   const radius=lerp(.827-.142*p,.528,v),fade=smooth((p-.313)/.342);
   // Below the crowns we can see the same creek and shafts of sunlight
   // through the gap. Above them only the sunlit hills remain visible.
   const creek=1-fade;
   if(creek>0)panoramic(img.cascade,pano,.76-.61*p,1.14+.055*v);
   if(fade>0){ctx.globalAlpha=fade;panoramic(img.canopy,pano,.85-.65*p,1.13);ctx.globalAlpha=1}
   if(root<H+.42*u)ctx.drawImage(spr.loam,0,root-.42*u,W,max(3.2*u,H-root+.42*u));
   // Paint the hazy trees first. Their slower vertical travel makes
   // the nearest leaves slide past when climbing. Keep both orbits
   // periodic across the camera's full turn.
   const foliage=smooth((alt+.7)/3)*(1-.89*creek)*(1-.48*v);
   const quiet=reduce||s.gentle;
   for(let far=1;far>=0;far--)for(let i=far;i<13;i+=2){
     const phase=i*2.4+(reduce?0:pano),depth=cos(phase);
     const x=W*(.5+(far?.55:.75)*sin(phase));
     const breeze=quiet?0:.023*sin(s.time*1.22+i);
     const y=cy+u*((alt-1.42-i*.65)*(far?.39:.62)+(far?2.45:3.1)+breeze);
     const w=max(W*.412,u*4.9)*(.78+.18*depth);
     const h=w*(far?1.11:.69+.06*sin(i));
     stamp(far?spr.grove:spr.crown,x,y+(far?.4*w:0),w,h,foliage*(far?.49+.09*depth:.78+.16*depth))
   }
   // Cantilevers load during compression and rebound after push-off.
   const bounce=reduce?0:-branchSpring(s);
   const b=s.transit,diving=b?.kind==='bough',air=diving?b.elapsed-b.prep:dt;
   const yieldOfWood=branchFlex(s.tree,s.band);
   const pressure=reduce?0:.046*yieldOfWood*launchCompression(air);
   // The receiving tip is unloaded on the last airborne frame. Transfer
   // the static weight over the first two catches, not at the tree swap.
   const weight=rest?smooth((SETTLE-rest)/.14):1-smooth(t/.18);
   const support=.035*weight+bounce+pressure;
   const flex=support-(reduce?0:branchRelease(yieldOfWood,air));
   const levels=[],goals=[];
   let to;
   const bough=(o,q,isOther)=>{
     const alpha=isOther?rig.spread*(s.transit?1-smooth((s.transit.t-.09)/.34):1):1;
     const visible=isOther?alpha:rig.spread;
     const dir=side*(isOther?-1:1);
     const obstacle=rig.chase&&isOther!==(leaving||fly&&!rest)?rig.chase:0;
     if(alpha*(1-obstacle)>.004)oak(o,q.x,q.y,q.u,isOther?(farSide(s)?PI:0):a,radius*q.u,alpha*(1-obstacle),v);
     for(const k of [0,1,2]){
       const selected=k===(isOther?rig.dest:s.band);
       const tip=limbArt(ctx,spr,rig,o,k,isOther,selected&&!isOther?v*flex:0,visible*(selected?1:1-(rig.chase||0)),H,bands<400);
       if(selected&&isOther)to=tip;
       if(isOther)goals[k]=tip;else levels[k]=tip;
       if(k===2&&!o.spur)stamp(spr.crown,q.x-.65*q.u*dir,tip.y-q.u*1.71,q.u*4.91,q.u*2.75,visible*(1-obstacle))
     }
   };
   branchTarget=null;
   if(other.depth>trunkPos.depth){bough(neighbor,other,true);bough(s.tree,trunkPos,false)}
   else{bough(s.tree,trunkPos,false);bough(neighbor,other,true)}
   if(preview)return;
   if(!rig.chase)descentMark(rig,s);
   if(!s.transit&&!fly)for(const o of kitFinds(s)){
     if(s.tree.spur||o.tree!==s.tree.id||hasFind(s,o))continue;
     const inset=.73*limbLength(s.tree,o.band);
     const pad=project(reachFor(s.tree,o.band)-inset,branchHeight(s.tree,o.band)+branchLift(s.tree,o.band,inset),o.band);
     const k=pad.u,x=pad.x,y=pad.y-.26*k;
     if(y<-k||y>H+k)continue;
     findArt(ctx,o.key,x,y,.68*k);twinkle(x,y,.46*k,1)
   }
   if(diving&&b.t>.56){approachGround(s,rig);return}
   if(s.mode==='climb'&&!s.hook&&v<.35){
     const opacity=(1-smooth(v/.35))*rig.spread;
     for(let k=0;k<levels.length;k++)heightMark(s,levels[k],k,side,opacity);
     const k=rung(s);
     if(k>=0&&opacity>.12){
       const goal=goals[k];
       twinkle(goal.x,goal.y-.22*goal.u,.46*goal.u,opacity);
       landingRing(goal.x,goal.y,.48*goal.u,.94*opacity);
       branchTarget={x:goal.x,y:goal.y,rx:max(.66*goal.u,26*scale),ry:max(.4*goal.u,23*scale)}
     }
   }
   const targetOpacity=s.transit||s.relay||s.detour?0:v*(fly?1-smooth((t-.35)/.48):1)*smooth((land-.41)/.46);
   if(s.band===2&&s.tree.link==null&&!s.found.some(id=>finds[id].tree===s.tree.pair)){
     const gold=goals[2];
     nut(gold.x,gold.y,.449*gold.u,true,targetOpacity*(rig.fall?1-smooth(rig.u):1),1)
   }
   if(!s.transit&&v>.2&&s.band<2){
     const phase=s.tree.pair*14.75+s.time;
     // A pair resting at the tip scatters on the approach.
     for(let j=0;j<2;j++){
       const rush=reduce?0:smooth(t*1.68);
       const px=to.x+side*to.u*(.34*j+.29*cos(phase*1.52+j)+rush*(.64-j*1.26));
       const py=to.y-to.u*(.6+.21*j+.13*sin(phase*2+j)+rush*(1.15+j*.42));
       butterfly(ctx,px,py,.116*to.u,34*phase+j*7,.39*sin(phase*3+j),j,v*smooth(land*1.9)*(1-smooth((t-.43)/.48)),reduce)
     }
   }
   if(fly&&v>.72&&!s.transit){
     if(s.inset>0)branchGuide(s,goals,rig);
     // Keep only the selected tip lit until the forepaws reach it.
     const r=max(13*scale,to.u*(.47+.09*(1-load)));
     landingRing(to.x,to.y,r,targetOpacity);
     twinkle(to.x,to.y-.18*r,.71*r,targetOpacity*.89)
   }
   if(s.mode==='top'&&v>.72&&!s.transit&&targetOpacity>.2){
     if(s.aimBand!=null)branchGuide(s,goals,rig);
     else{
       for(let k=0;k<=highestLanding(s.tree,s.band);k++)landingChoice(s,goals[k],k,side,targetOpacity,rig);
       landingRing(to.x,to.y,.48*to.u,targetOpacity*.88);
       twinkle(to.x,to.y-.25*to.u,.307*to.u,targetOpacity)
     }
     branchTarget={x:to.x,y:to.y-to.u*.22,rx:min(max(.93*to.u,31*scale),max(14*scale,abs(to.x-W*.5)*1.5)),ry:max(.82*to.u,28*scale)}
   }
   const lag=s.relay?0:delta(s.azimuth,a)*(1-v);
   const f=diving?b.t:t;
   const profile=smooth((Math.abs(cos(s.grip))-.84)/.145)*rig.spread*(1-smooth(v/.34));
   // Bind all four paws to the branch until push-off. Continue the
   // tangent through the jump without inheriting the rebounding tip.
   const travel=clamp(1-(s.inset||0)/rig.reach,0,1);
   // Under a steep chase lens the projected bend is foreshortened.
   // Sample the same ring as limbArt instead of applying the overview scale.
   const seat=rig.chase&&project(rig.track,alt-support*travel*travel);
   const off=seat?seat.y+.021*seat.u-cy:v*u*(.021+rig.tierScale*support*travel*travel);
   let py=cy+(diving?off*(1-smooth(f/.24)):off-rig.height*u);
   let px=cx+radius*u*(sin(lag)+.518*profile*side);
   const size=lerp(1.039,.857+.14*smooth(s.band/2)*(1-f)+.14*smooth(rig.dest/2)*f,v)*u;
   // Rotate about the contacts while running along the sloped part.
   // Return to the neutral take-off angle before the flight camera turns.
   const hanging=!!(s.wrap||s.hook);
   let tilt=0;
   // limbArt draws each ring as a vertical strip. Follow its shaded
   // edge, including the taper, before rotating the pose at the claws.
   const depth=s.hook?1:.5-.5*cos(s.wrap||0);
   function contact(d){
     const inset=s.inset-d,layer=branchHeight(s.tree,s.band);
     if(!hanging)return project(rig.track+d,layer+branchLift(s.tree,s.band,inset));
     const load=v*flex*(1-inset/rig.reach)**2;
     const q=project(rig.reach-inset,layer+branchLift(s.tree,s.band,inset)-load);
     q.y+=q.u*(.021+depth*(2*woodRadius(s.tree,s.band,inset)-.042));
     return q
   }
   if(hanging){
     const pad=contact(0);
     if(s.hook){
       const start=project(0,s.hook.alt),bend=.5*PI*v;
       // Grip the collar first, then reach out along the wood.
       px=lerp(start.x+px-cx,pad.x,1-cos(bend));
       py=lerp(start.y,pad.y,sin(bend))
     }else{
       px=pad.x+.52*woodRadius(s.tree,s.band,s.inset)*u*sin(s.wrap);
       py=pad.y
     }
   }
   if(v>.01&&s.inset>.001&&f<.18){
     const ahead=contact(.16),behind=contact(-.16);
     tilt=clamp(Math.atan2(side*(ahead.y-behind.y),max(.15*u,abs(ahead.x-behind.x))),-.52,.52)
        *v*smooth(s.inset/.38)*(1-smooth(f/.18))
     // Use the same delayed counterweight in the sprite view. Keep the
     // rotation centred at the bark even as the wrists take the brake.
     const gait=s.crownGait;
     if(gait&&!reduce&&!s.transit){
       const brake=-min(0,s.heave||0)*cos(PI*smooth(s.backing||0));
       const lean=.119*gait.lean-.064*gait.tip+.062*brake;
       tilt+=side*cos(s.wrap||0)*lean*smooth(s.inset/.58)*v
     }
   }
   if(tilt){
     ctx.save();ctx.translate(px,py);ctx.rotate(tilt);ctx.translate(-px,-py)
   }
   if(hanging)suspended(s,px,py,size,side,profile,v);
   else if(s.transfer?.from.bound?.oak&&s.mode==='climb')catchPose(s,px,py,size,side,profile,s.time-s.transfer.start);
   else if(v<.998){
     const reach=smooth(v/.18);
     if(reach<1)cling(s,px,py,size,1-reach*reach,side,profile);
     if(reach>0)transfer(s,px,py,size,side,reach)
   }
   else if(s.transit){
     const f=s.transit.t;
     shadow(px,py+(f<.23?0:alt*u),1.52*u,.237*u,max(1-smooth(f/.23),smooth(1-alt/1.91)));
     if(rest>0&&rig.recovery<1)trackedPose(60+21*rig.recovery,px,py,size,-side);
     else if(s.poise>.002&&b.elapsed<b.prep-LOAD)listen(s,px,py,size/96,side*1.12,s.poise);
     else dropPose(s,px,py,size,side)
   }else{
     const strength=fly?max(0,1-7*t*(1-t)):1;
     shadow(px,py+rig.height*u,1.34*u,.194*u,.99*strength);
     // The same tap is safe once all four paws have settled on a branch.
     if(!fly&&!rest)offer({kind:'sammy'},px,py-.47*size,.66*size,.64*size,.34);
     if(s.groom&&GROOM-s.groom>.16)wildPose(s,px,py,size/96,0);
     else if(s.groom)listen(s,px,py,size/96,side*1.12,max(s.poise,smooth((GROOM-s.groom)/.16)));
     else if(s.speed>.04&&!rest&&(!fly||dt<-LOAD)){
       const yaw=side*(1.12-PI*smooth(s.backing||0));
       bodyPose(px,py,size,side,0,true,false,'top',0,1,yaw)
     }
     else if(s.poise>.002&&(!fly||dt<-LOAD))listen(s,px,py,size/96,side*1.12,s.poise);
     else if(leaving||rest&&rig.chase)crossingPose(rig,px,py,size,leaving);
     else if(rest>0&&rig.recovery<1)trackedPose(60+21*rig.recovery,px,py,size,-side);
     else if(rest<=0&&!fly&&!reduce){
       const breath=1+.007*sin(s.time*3.3);
       trackedPose(.94+.94*cos(s.time*2.35),px,py,size*breath,side)
     }else trackedPose(0,px,py,size,side)
   }
   if(!hanging)pack(s,px,py,size,side*1.12*v*(1-(rig.chase||0)),1-v);
   if(tilt)ctx.restore();
   if(!reduce&&rest>0){
     for(let j=0;j<10;j++){
       const q=j*2.35+s.tree.id;
       ctx.save();ctx.translate(px+u*(.21*cos(q)+land*sin(q)*1.6),py+u*(2.44*land*land-land*(1.71+.97*sin(q))));
       ctx.rotate(land*5.2+q);
       ctx.globalAlpha=.95*(1-smooth((land-.55)/.45));
       ctx.fillStyle=j%3===0?'#dca03e':j%3===1?'#758533':'#b0be50';
       ctx.beginPath();ctx.ellipse(0,0,.056*u,(.017+.012*cos(q+8*land))*u,0,0,TAU);ctx.fill();ctx.restore()
     }
   }
   if(p>.72)for(const edge of [-1,1]){
     const sway=reduce?0:.064*sin(pano+edge*1.13);
     stamp(spr.crown,W*(.5+edge*.54+sway),H*1.33,u*4.26,u*2.52,.83*smooth((p-.72)/.28))
   }
 }
 const map=mapView(document.getElementById('radar'));
 function emit(kind){
   if(!world||reduce)return;
   if(kind==='land'||kind==='scratch'){
     if(wakes.length>=7)wakes.shift();
     wakes.push({kind:'leaves',time:world.time,x:world.x+offset(world),z:world.z})
   }
   if(!['gold','dig','nut','secret','axe','hammer'].includes(kind))return;
   for(let i=0;i<18;i++)bursts.push({time:world.time,theta:random()*PI*2,rate:random()+.25})
 }
 function trinket(o,x,y,r){
   ctx.save();ctx.translate(x,y);
   ctx.fillStyle='#'+o.color.toString(16).padStart(6,'0');
   ctx.strokeStyle='#4b2a1c';ctx.lineWidth=r*.11;
   ctx.beginPath();
   if(o.key==='cap'||o.key==='morel'){
     ctx.fillRect(-.15*r,-.4*r,.3*r,1.3*r);ctx.ellipse(0,-.4*r,r,.51*r,0,0,TAU)
   }else if(o.key==='wood'||o.key==='drift'){
     ctx.rotate(.58);ctx.rect(-r,-.32*r,r*2,.64*r)
   }else if(o.key==='feather')ctx.ellipse(0,0,.4*r,r,.51,0,TAU);
   else ctx.ellipse(0,0,.81*r,.9*r,0,0,TAU);
   ctx.fill();ctx.stroke();ctx.restore()
 }
 // Pre-rendered views use the same camera axis as the live skeleton.
 // They load only on a visit and never hold up a walk or the title.
 function turnPage(page,pages=turnSheets){return sheet(pages[page])}
 function turntable(s,cx,feet,span,angle){
   const count=turnFrames.length;
   const i=(Math.round(angle/TAU*count)%count+count)%count;
   let frame=turnFrames[i],image=turnPage(frame[0]),resolution=376;
   if(s.portrait&&i===6&&s.zoom>.2){
     // The face is sharp at the reference angle, even on a large phone.
     // Keep the normal rotation frame until the close-up has decoded.
     const blink=reduce?1:Math.abs(s.time%5.87-3.08);
     const f=nearFrames[blink<.047?2:blink<.093?1:0];
     const near=turnPage(f[0]);
     if(near.complete&&near.naturalWidth){
       image=near;frame=f;resolution=680
     }
   }else if(s.portrait&&image.complete)turnPage(turnFrames[(i+3)%count][0]);
   if(!image.complete||!image.naturalWidth){listen(s,cx,feet,span/96,PI-angle,1);return}
   const [,x,y,w,h,dx,dy]=frame,k=span/resolution;
   ctx.drawImage(image,x,y,w,h,cx+dx*k,feet+dy*k,w*k,h*k)
 }
 function portrait(s){
   cover(img.forest,.47,.3,1.5);
   ctx.fillStyle='#0a1c12a2';ctx.fillRect(0,0,W,H);
   skylight(s);pollen(s.time);
   const angle=s.turntable+.29,z=s.zoom||0;
   // Fit the whole silhouette, including the tail, before moving in
   // toward the eyes. Sample both adjacent bounds during a finger drag.
   const count=turnFrames.length,t=((angle/TAU)%1+1)%1*count;
   const left=turnFrames[floor(t)],right=turnFrames[(floor(t)+1)%count];
   const bound=i=>lerp(left[i],right[i],t%1)/376;
   const full=min(.78*W,.41*H,W*.884/bound(3));
   const width=lerp(full,min(1.416*W,.655*H),z);
   const cx=W*.5-width*lerp(bound(5)+bound(3)/2,.061*sin(angle),z);
   const feet=H*.49+width*lerp(.615,.631,z);
   stamp(spr.moss,W*.53,feet+.558*W,1.56*W,.83*W);
   stamp(spr.fern,.012*W,feet+.24*W,.65*W,.42*W);
   stamp(spr.fern,.97*W,feet+.22*W,.52*W,.31*W);
   shadow(cx,feet,.95*width,.17*width,.92);
   offer({kind:'sammy'},cx+.13*width*sin(angle),feet-.63*width,.355*width,.65*width,.75);
   if(s.groom&&GROOM-s.groom>.16)wildPose(s,W*.5,feet,min(width,W*.53)/96,0);
   else{
     turntable(s,cx,feet,width,angle);
     if(hasSling(s))pack(s,cx,feet,width,PI-angle)
   }
   const close=smooth((z-.52)/.48);
   if(close>0){
     // Keep the decorative branch out of the collectible and hit lists.
     ctx.save();ctx.translate(W*.5,feet-.069*width);ctx.rotate(-.108);
     stamp(spr.log,0,.33*width,2.1*width,.376*width,close);
     stamp(spr.moss,0,.124*width,1.37*width,.199*width,close);
     ctx.translate(.148*width,0);ctx.rotate(-.88);
     stamp(spr.nut,0,.061*width,.09*width,.113*width,close);
     ctx.restore()
   }
   ctx.fillStyle=shade;ctx.fillRect(0,0,W,H)
 }
 // The art has transparent padding below the steps. Match their real
 // contact line through the close-up, the camera pullback and the orbit.
 function doorstep(x,y,w,a=1){
   const line=y-.159*w;
   shadow(x,line,.94*w,.113*w,.91*a);
   stamp(spr.dapple,x-.235*w,line+.168*w,.76*w,.206*w,.66*a);
   stamp(flare,x-.284*w,line+.073*w,.4*w,.18*w,.21*a)
 }
 function thresholdPlants(x,y,w,a=1){
   shadow(x+.293*w,y-.112*w,.27*w,.048*w,.83*a);
   stamp(spr.fern,x-.348*w,y-.096*w,.22*w,.157*w,.94*a);
   stamp(spr.pebbles,x+.254*w,y-.104*w,.18*w,.086*w,.93*a);
   stamp(spr.filix,x+.35*w,y-.119*w,.198*w,.133*w,.93*a)
 }
 // A tilted ground plane follows the same angular coordinate as the
 // forest camera. Roots, lamps, gates and the player share this projection.
 function courtyard(s,walk=null){
   if(!walk&&s.assembly?.time>.12&&!s.photo){
     cover(img.forest,.47,.42,1.3);
     ctx.fillStyle='#061d15a3';ctx.fillRect(0,0,W,H);
     skylight(s);pollen(s.time);
     const u=min(W*.488,H*.349),x=W*.47,y=.51*H+.41*u;
     stamp(spr.moss,W*.53,y+.59*W,1.73*W,.93*W);
     stamp(spr.fern,.012*W,y+.2*W,.65*W,.42*W);
     stamp(spr.fern,.97*W,y+.25*W,.52*W,.31*W);
     shadow(x,y,1.87*u,.39*u,.91);
     buildCloseup(ctx,s,x,y,u,(x,y,scale,angle)=>turntable(s,x,y,scale,angle));
     return
   }
   const spread=walk?smooth((walk.doorRoute.t-PORCH)/(DOOR_PATH-PORCH)):1;
   const porch=min(H*.63,W*1.47);
   if(walk&&!walk.doorRoute.fromRing)s={...s,drive:walk.drive,reverse:walk.doorRoute.back,yaw:walk.doorRoute.back*PI};
   const R=HOME_RADIUS,atDoor=1-smooth((Math.abs(homeGap(s.z,HOME_GATE))-.7)/3.3);
   const shop=walk||s.photo?0:(1-smooth((Math.abs(homeGap(s.z,bench.z))-.61)/1.52))*smooth((s.x+.16)/1.45)*(1-.82*s.drive);
   const pantry=walk||s.photo?0:(1-smooth((Math.abs(homeGap(s.z,basket.z))-1.14)/1.52))*(1-.89*s.drive);
   const run=walk?0:smooth(s.drive)*smooth(Math.abs(s.dz)*1.6);
   const twist=lerp(lerp(lerp(.39-.35*atDoor*(1-.84*s.drive),1.37,run)*cos(PI*smooth(s.reverse)),1.24,shop),-.22,pantry)+(s.photo?.yaw??s.orbit.pan);
   const camera=s.z/R-twist,angle=PI/2-twist;
   const zoom=(s.lensZoom||0)+.066*discoveryZoom(s);
   const u=lerp(porch/5.08,min(W*.225,H*.126)*(1+(s.camera||0)*.62)*Math.exp(zoom),spread),tilt=clamp(.51+(s.photo?.pitch??s.orbit.tilt)*.4,.3,.86);
   const radius=(R-s.x)*ringScale(s.z);
   const cx=lerp(W*(.5-(walk?.doorRoute.look||0)*.34),W*.5+sin(twist)*u*(s.photo?radius:lerp(3.48-.63*shop-1.07*pantry,radius,run))+.31*u*pantry,spread);
   const cy=lerp(H*.841-1.93*u,H*floorLine-radius*cos(twist)*u*tilt,spread);
   const point=(z,x=0)=>{
     const a=z/R-camera,r=(R-x)*ringScale(z);
     return {x:cx-r*sin(a)*u,y:cy+r*cos(a)*u*tilt}
   };
   const hero=point(s.z,s.x),x=hero.x,y=hero.y-s.h*u;
   cover(img.forest,lerp(.5+(walk?.doorRoute.look||0)*.31,.5+.37*sin(camera),spread),lerp(.47,.43,spread),lerp(1.43,1.18,spread));
   if(walk){ctx.save();ctx.globalAlpha=smooth(spread*3)}
   ctx.save();ctx.translate(cx,cy);ctx.scale(1,tilt);ctx.rotate(-camera);
   const yard=2.2*R*u;
   ctx.drawImage(img.rundweg,-yard,-yard,2*yard,2*yard);
   ctx.save();ctx.rotate(bench.z/R);ctx.translate(0,R*u);
   const bay=ctx.createRadialGradient(0,0,.7*u,0,0,3.98*u);
   bay.addColorStop(0,'#a78252');bay.addColorStop(.64,'#986f3ddd');bay.addColorStop(1,'#67462500');
   ctx.fillStyle=bay;ctx.fillRect(-4*u,-4*u,8*u,8*u);ctx.restore();
   for(const e of exits){
     ctx.save();ctx.rotate(e.z/R);ctx.globalAlpha=.89;
     ctx.drawImage(img.trail,-1.47*u,(R+1.54)*u,2.94*u,4.2*u);
     ctx.restore()
   }
   // Project shadows with the floor, so they stay fixed beside the
   // workshop and entrance as the camera circles the home oak.
   ctx.globalAlpha=.63*smooth(spread*3);
   for(let j=0;j<7;j++){
     ctx.rotate(TAU/7);
     const a=(j+1)*TAU/7-camera,offset=sin(j*3.2)-.13,r=R+.16+.56*cos(j*2.3);
     const x=cx+u*(offset*cos(a)-r*sin(a)),y=cy+u*tilt*(r*cos(a)+offset*sin(a));
     if(x < -3.64*u||x>W+3.64*u||y < -3.64*tilt*u||y>H+3.64*tilt*u)continue;
     ctx.drawImage(spr.dapple,(offset-3.17)*u,(r-1.77)*u,6.34*u,3.54*u)
   }
   ctx.restore();
   if(walk)ctx.restore();
   // The opposite verge disappears into the forest at the far lip.
   // Dark foliage at the foot of the screen hides the outer map edge.
   const haze=ctx.createLinearGradient(0,0,0,H);
   haze.addColorStop(0,'#1c2715bd');haze.addColorStop(.31,'#32371622');
   haze.addColorStop(.63,'#2d240a00');haze.addColorStop(1,'#0e1e11bd');
   ctx.fillStyle=haze;ctx.fillRect(0,0,W,H);
   const props=[];
   for(let j=0;j<68;j++){
     const z=j*HOME_LENGTH/68,near=j%3===0;
     if(Math.abs(homeGap(z,bench.z))<2.15)continue;
     if(near?Math.abs(homeGap(z,HOME_GATE))<4.64:Math.abs(homeGap(z,0))<4.76||exits.some(e=>Math.abs(homeGap(e.z,z))<1.12))continue;
     const p=point(z,near?2.54:-2.57-.29*cos(j*56));
     const h=.52+.36*sin(7*j+.3)**2;
     props.push({...p,pic:spr[['bush','fern','moss','flowers','fern','shrooms','bush','filix','fern','rock','bonnet'][j%11]],w:(near?1:1.55)*h});
     if(!near&&j%2&&p.y<cy+u*1.1){
       const tree=point(z,-3.22);
       props.push({...tree,pic:spr['oak'+(j%3)],tree:true,w:2.7+.61*sin(j)})
     }
   }
   for(const e of exits)props.push({...point(e.z,-3.6),post:e.z,destination:e.destination});
   props.push({x:cx,y:cy+1.04*u,oak:true});
   const doorAngle=homeGap(camera*R,HOME_GATE)*spread/R;
   props.sort((a,b)=>a.y-b.y);
   for(const o of props){
     const {x,y}=o;
     if(o.oak){
       const face=1-smooth((Math.abs(doorAngle)-.64)/.56);
       const base=cy+1.93*u,doorX=cx+sin(doorAngle)*1.12*u;
       shadow(cx,cy+u*.44,6.45*u,2.77*u,1);
       doorstep(cx,base,5.08*u);
       // Foreshorten the visible entrance as the camera passes the jamb.
       // The far side stays opaque behind it, including on slow devices.
       if(face<1){stamp(img.hinterseite,cx,base,5.08*u,7.62*u);thresholdDetail(ctx,s,cx,base,5.08*u,1-face,true)}
       if(face>0){
         stamp(img.wohneiche,doorX,base,5.08*u,7.62*u,face);
         thresholdDetail(ctx,s,doorX,base,5.08*u,face);
         if(face>.24)offer({kind:'nest'},doorX,base-3.23*u,1.03*u,1.52*u,.41);
         stamp(flare,doorX-u*1.51,base-3.55*u,1.33*u,1.33*u,face*(.39+.08*sin(s.time*2)))
       }
       thresholdPlants(cx,base,5.08*u);
       for(let j=0;j<10;j++){
         const z=j*HOME_LENGTH/10,p=point(z,2.61);
         if(p.y<cy||Math.abs(homeGap(z,HOME_GATE))<4.64||Math.abs(homeGap(z,bench.z))<2.1)continue;
         stamp(j%3?spr.fern:spr.shrooms,p.x,p.y+.28*u,1.24*u,.93*u)
       }
       continue
     }
     if(x<-2*u||x>W+2*u)continue;
     if(o.post!=null){
       const a=o.post/R-camera,b=u*cos(a),d=u*tilt*sin(a);
       ctx.save();ctx.lineCap='round';
       for(const side of [-1,1]){
         const px=x+b*side,py=y+d*side;
         ctx.lineWidth=.138*u;ctx.strokeStyle='#5e351c';ctx.beginPath();
         ctx.moveTo(px,py);ctx.lineTo(px,py-u*1.34);ctx.stroke();
         ctx.fillStyle=o.destination.open?o.destination.color:"#edbb78";ctx.beginPath();ctx.arc(px,py-u*1.36,u*.122,0,TAU);ctx.fill();
         if(o.destination.open)stamp(glow,px,py-u,.69*u,.69*u,.81)
       }
       if(!o.destination.open)for(const h of [.48,.91])for(const [v,col] of [[.17,'#51321a'],[.11,'#aa7446'],[.033,'#e1bd79']]){
         ctx.lineWidth=v*u;ctx.strokeStyle=col;ctx.beginPath();
         ctx.moveTo(x-1.19*b,y-1.19*d-u*h);ctx.lineTo(x+1.19*b,y+1.19*d-u*h);ctx.stroke()
       }
       ctx.restore();continue
     }
     const w=u*o.w;
     if(!o.tree&&y<cy)continue;
     shadow(x,y,w,.29*w,.72);
     stamp(o.pic,x,y+.09*w,w,w*(o.tree?2.83:.79),o.tree?.89:1)
   }
   const plot=!walk&&Math.abs(homeGap(s.z,bench.z))<5?point(bench.z,bench.x):null;
   const bin=!walk&&Math.abs(homeGap(s.z,basket.z))<5?point(basket.z,basket.x):null;
   if(bin){
     if(!s.photo&&Math.abs(homeGap(s.z,basket.z))<3.19)bin.x=max(bin.x-.29*u*pantry,1.34*u);
     basketDrawing(ctx,s,bin.x,bin.y,u,hero);
     offer(basket,bin.x-.36*u,bin.y-.51*u,.88*u,.59*u,.68)
   }
   const inFront=plot&&plot.y>hero.y+.1*u;
   if(plot&&!inFront)workDrawing(ctx,s,plot.x,plot.y,u);
   if(s.charging||s.bound?.aimed){
     jumpGuide(ctx,s,W,H,(x,z,height)=>{
       const p=point(z,x);p.y-=u*height;return p
     },scale)
   }
   if(walk){
     const x=lerp(W*(.5-walk.doorRoute.look*.34),hero.x,spread);
     const y=lerp(H*.841-.168*porch,hero.y,spread),w=lerp(.219*porch,u,spread);
     const jump=sin(PI*clamp((walk.doorRoute.t-2.59)/.45,0,1));
     const yaw=s.yaw-angle,start=PI*(1-smooth(walk.doorRoute.turn));
     shadow(x,y,1.77*w,.4*w,.79-.4*jump);
     if(walk.poise>.84)turntable(walk,x,y,w,.25);
     else animal(x,y-jump*w*.32,w,0,1,true,!!jump,'walk',walk.gait,1,start+delta(yaw,start)*spread);
     return
   }
   shadow(x,hero.y,1.77*u,.4*u,.89/(1+s.h*1.6));
   const yaw=s.yaw-angle;
   offer({kind:'sammy'},x,y-u*.41,u*.61,u*.48,.86);
   if(!s.groom&&!s.bound&&s.poise>.84&&!s.duck&&!s.charging){
     turntable(s,x,y,u,PI-yaw);pack(s,x,y,u,yaw)
   }else animal(x,y,u,s.dx,s.dz,s.speed>.02,!!s.bound,'walk',s.gait,1,yaw);
   if(plot){
     if(inFront)workDrawing(ctx,s,plot.x,plot.y,u);
     offer(bench,plot.x,plot.y-.32*u,.84*u,.48*u,.65)
   }
 }
 function climbOak(s){
   const h=s.alt,top=smooth((h-11.2)/.8),spin=s.photo?.yaw??s.orbit.pan;
   const rise=(s.climbFloat||0)*(1-top);
   const u=min(W*.313,H*.19)*Math.exp((s.lensZoom||0)+.072*top*discoveryZoom(s)),root=H*.566+u*(h+rise);
   const x=W*.48-u*(1.71*top+.32*sin(spin));
   const tilt=s.photo?.pitch??s.orbit.tilt,y=H*.566+tilt*.18*H+rise*u;
   landscape(ctx,img,W,H,2,spin+.1*(h+rise),(h+rise)*.21);
   if(h>9.6){
     ctx.save();ctx.globalAlpha=smooth((h-9.6)/2.4);
     valley(ctx,W,H,spin,tilt);ctx.restore()
   }
   for(const side of [-1,1]){
     const angle=spin+side*1.26,w=min(.93*W,.42*H)*(.91+.15*cos(angle));
     const x=W*(.5+.58*sin(angle));
     const base=H*(.83+.09*tilt)+w*(.86+.08*side)+u*(h+rise-12)*.18;
     stamp(spr.grove,x,base,w,w*1.11,.72*smooth((h-8)/3))
   }
   const v=1-top*.47;
   trunk(x-.23*u,v*u,root,u,spin,0,1);
   for(let j=1;j<=6;j++){
     const a=j*2.35+spin,p=root-j*1.79*u;
     if(p<0||p>H+u)continue;
     stamp(spr.bough,x+1.21*u*cos(a),p,2.16*u,1.08*u,.94);
     stamp(spr.fern,x+1.61*u*cos(a),p-.24*u,.85*u,.61*u,.92)
   }
   const edge=y+(h-12)*u;
   if(edge>-.4*u){
     stamp(spr.limb,x+1.23*u,edge+1.19*u,3.54*u,1.52*u);
     stamp(spr.moss,x+1.28*u,edge+.56*u,2.24*u,.53*u)
   }
   const px=x+.32*u*cos(spin)+1.62*u*top;
   if(edge>-.4*u&&edge<H+u)oakDeck(ctx,x,edge,u);
   climbDetail(ctx,s,x,u,root,spin,edge,H);
   if(top<.5)cling(s,px,y,u,1,-1,.16+.34*sin(spin)**2);
   else{shadow(px,y,1.28*u,.262*u,.88);turntable(s,px,y,u,.65-spin)}
   if(!hasPlan(s)&&edge>-.4*u){
     const tx=min(W-.33*u,x+2.63*u),ty=edge-.29*u;
     findArt(ctx,'plan',tx,ty,.65*u,-.24);twinkle(tx,ty,.4*u,1);
     if(canTakePlan(s))offer({kind:'plan'},tx,ty,.42*u,.39*u,2)
   }
   pack(s,px,y,u,.65-spin,1-top)
 }
 function shelfPiece(item,x,y,side){
   const a=item.id;
   ctx.drawImage(img.regal,a%5*256,floor(a/5)*256,256,256,x-side*.5,y-side*238/256,side,side)
 }
 // A close camera needs denser projections than the trail. Keep the
 // regular walk cycle available while a page is still decoding.
 function doorwayPose(s,x,y,size){
   const {t,turn}=s.doorRoute,back=turn>.5;
   if(t>1.63||turn>.08&&turn<.92)return false;
   const curl=Math.min(1,t/(back?.4:.32));
   const index=curl<1?16+Math.min(6,Math.floor(curl*7)):Math.round(s.gait*16)%16;
   const [page,l,top,w,h,dx,dy]=sillFrames[(back?23:0)+index];
   const image=turnPage(page,sillSheets),k=size/248;
   if(!image.complete||!image.naturalWidth)return false;
   ctx.drawImage(image,l,top,w,h,x+dx*k,y+dy*k,w*k,h*k);return true
 }
 // Lightweight renderer uses exactly the same timing and single set of
 // paw cycles as the spatial path. The jamb opens onto the actual shelf.
 function entrance(s){
   const r=s.doorRoute,t=r.t;
   if(t>=PORCH){
     courtyard(r.ring,s);
   }else{
     const v=bedside(W/H,roomMark(s)),a=smooth(t/1.53);
     const cx=W*(.5-r.look*.34),u=min(H*.63,W*1.47),y=H*.841,dy=y-.739*u;
     const open=smooth((s.doorTime-.277)/.823);
     cover(img.forest,.5+r.look*.31,.47,1.43);
     const w=lerp(v.width*W,.444*u,a),h=lerp(v.height*H,.66*u,a);
     const left=lerp(v.left*W,cx-.222*u,a),top=lerp(v.top*H,dy-.298*u,a);
     const centre=lerp(.5*W,cx,a),level=lerp(.5*H,dy,a);
     const rx=lerp(W*.5,u*.214,a),ry=lerp(H*.5,u*.269,a);
     const oak=ry/.269;
     if(a>.64)doorstep(centre,level+.739*oak,oak,smooth((a-.64)/.36));
     stamp(img.wohneiche,centre,level+.739*oak,oak,oak*1.5);
     thresholdDetail(ctx,s,centre,level+.739*oak,oak);
     if(a>.64)thresholdPlants(centre,level+.739*oak,oak,smooth((a-.64)/.36));
     stamp(flare,centre-.293*oak,level,.26*oak,.26*oak,.36);
     // Keep the entire screen inside the room at the first step. Round
     // the corners as the camera draws back, ending at the circular rim.
     ctx.save();ctx.beginPath();
     const round=Math.sqrt(a),k=1-.447715*round,q=1-round;
     ctx.moveTo(centre+rx*q,level-ry);
     ctx.bezierCurveTo(centre+rx*k,level-ry,centre+rx,level-ry*k,centre+rx,level-ry*q);
     ctx.lineTo(centre+rx,level+ry*q);
     ctx.bezierCurveTo(centre+rx,level+ry*k,centre+rx*k,level+ry,centre+rx*q,level+ry);
     ctx.lineTo(centre-rx*q,level+ry);
     ctx.bezierCurveTo(centre-rx*k,level+ry,centre-rx,level+ry*k,centre-rx,level+ry*q);
     ctx.lineTo(centre-rx,level-ry*q);
     ctx.bezierCurveTo(centre-rx,level-ry*k,centre-rx*k,level-ry,centre-rx*q,level-ry);
     ctx.closePath();ctx.strokeStyle='rgba(53,21,6,'+Math.min(1,3*a)+')';ctx.lineWidth=oak*.036;ctx.stroke();ctx.clip();
     ctx.drawImage(img.kobel,left,top,w,h);
     for(const item of curios)if(owns(s,item)){
       const slot=shelf(item,W/H);
       shelfPiece(item,left+(slot.x-v.left)/v.width*w,top+(slot.y-v.top)/v.height*h,slot.size*w/v.width*256/590)
     }
     thresholdLife(ctx,s,W,H,img.kobel,left-v.left*w/v.width,top-v.top*h/v.height,w/v.width,h/v.height,true);
     if(open<1){
       ctx.translate(cx-.214*u,dy);ctx.scale(cos(open*1.48),1);ctx.translate(-cx+.214*u,-dy);
       stamp(img.wohneiche,cx,y,u,u*1.5)
     }
     ctx.restore();
     const b=clamp((t-1.5)/.98,0,1),x=lerp(v.x*W,cx,a),feet=lerp(v.y*H,y-u*(.479-.311*b),a);
     const size=lerp(H/v.span*v.scale,.219*u,a);
     shadow(x,feet,1.49*size,.25*size,.89);
     const foot=feet-u*.069*sin(2*PI*b)**2;
     if(!doorwayPose(s,x,foot,size)){
       if(s.poise>.84)turntable(s,x,feet,size,lerp(r.roomYaw,.25,a));
       else animal(x,foot,size,0,1,true,false,'walk',s.gait,1,PI*(1-smooth(r.turn)))
     }
   }
   pollen(s.time);ctx.fillStyle=shade;ctx.fillRect(0,0,W,H)
 }
 function nest(s){
   if(!s.portrait&&!s.exhibit)turnPage(s.entering||s.outside&&!s.doorRoute?1:0,sillSheets);
   if(s.doorRoute){entrance(s);return}
   if(s.portrait){portrait(s);return}
   if(s.outside){
     cover(img.forest,.5+s.outlook*.31,.47,1.43);
     const u=min(H*.63,W*1.47),cx=W*(.5-s.outlook*.34),y=H*.841;
     doorstep(cx,y,u);
     stamp(img.wohneiche,cx,y,u,u*1.5);
     thresholdDetail(ctx,s,cx,y,u);
     thresholdPlants(cx,y,u);
     const ax=cx-.293*u,ay=y-.869*u;
     stamp(flare,ax,ay+.13*u,.26*u,.26*u,.32+.06*sin(s.time*2.35));
     if(s.entering){
       const d=s.doorTime,k=smooth((d-.277)/.823);
       const dx=cx-.214*u,dy=y-.739*u;
       ctx.save();ctx.beginPath();ctx.ellipse(cx,dy,.214*u,.269*u,0,0,TAU);ctx.clip();
       ctx.drawImage(img.kobel,cx-.222*u,dy-.298*u,.444*u,.66*u);
       ctx.fillStyle='#ffae3e49';ctx.fillRect(dx,dy-.31*u,.44*u,.66*u);
       ctx.translate(dx,dy);ctx.scale(cos(k*1.48),1);ctx.translate(-dx,-dy);
       stamp(img.wohneiche,cx,y,u,u*1.5);ctx.restore();
       const h=smooth((d-.1)/1.16),feet=y-u*(.168+.31*h+.09*sin(h*PI*2)**2);
       shadow(cx,feet,.43*u,.071*u,.79);
       animal(cx,feet,.223*u,0,1,true,false,'den',h*3,1,PI*(1-smooth(d/.25)))
     }else{
       shadow(cx,y-.168*u,.42*u,.071*u,.95);
       turntable(s,cx,y-.168*u,.219*u,.25)
     }
     pollen(s.time);ctx.fillStyle=shade;ctx.fillRect(0,0,W,H);return
   }
   const aspect=W/H,mark=roomMark(s),v=bedside(aspect,mark,s.gentle);
   ctx.drawImage(img.kobel,v.left*W,v.top*H,v.width*W,v.height*H);
   roomWindow(ctx,s,W,H);
   if(s.exhibit){
     const u=W*.5,h=H*.578;
     ctx.fillStyle='#170e08ce';ctx.fillRect(0,0,W,H);
     ctx.fillStyle='#976139';ctx.beginPath();ctx.ellipse(u,h,.31*W,.044*W,0,0,TAU);ctx.fill();
     shadow(u,h,W*.46,W*.067,.83);
     shelfPiece(s.exhibit,u,h,W*.61);return
   }
   for(const item of curios)if(owns(s,item)){
     const slot=shelf(item,aspect),[sx,sy,tx,ty]=v.crop;
     const x=.5+(slot.x-.5)*sx+.5*tx,y=.5+(slot.y-.5)*sy-.5*ty,side=slot.size*sx*W*256/590;
     shadow(W*x,y*H,.79*side,.135*side,.88);
     shelfPiece(item,W*x,H*y,side);
     if(!s.nap)offer(item,W*x,H*y-side*.29,side*.4,side*.4,1.4)
   }
   const cx=v.x*W,y=v.y*H,u=H/v.span*v.scale;
   if(!s.nap)offer({kind:'sammy'},cx,y-u*.543,.44*u,.57*u,.67);
   shadow(cx-.051*u,y,1.1*u,.186*u,.93);
   const ritual=!s.nap&&typeof carePose==='function'&&carePose(s);
   if(s.drive>.058&&!s.nap){
     const old=s.rest;s.rest=0;
     animal(cx,y,u,0,1,true,false,'walk',s.gait,1,PI-s.roomYaw);s.rest=old
   }else if(s.groom&&GROOM-s.groom>.16)wildPose(s,cx,y,u/96,0);
   else if(ritual&&GROOM-ritual.groom>.16)wildPose(ritual,cx,y,u/96,0);
   else{
     const phase=s.time%6.21;
     const id=s.sleep>.006?6+Math.ceil(s.sleep*5):reduce?0:phase>4.22&&phase<4.337?6:Math.round(2.5+2.5*sin(s.time*1.22));
     const [page,x,sy,w,h,dx,dy]=hearthFrames[id],image=turnPage(page),k=u/390;
     if(image.complete&&image.naturalWidth){
       ctx.save();ctx.translate(cx,y);
       if(mark.turn>.5)ctx.scale(-1,1);
       ctx.drawImage(image,x,sy,w,h,dx*k,dy*k,w*k,h*k);ctx.restore()
     }
     else listen(s,cx,y,u/96,2.58,1)
   }
   ctx.fillStyle='rgba(16,14,32,'+s.veil*.47+')';ctx.fillRect(0,0,W,H);
   const ax=W*(v.left+.676*v.width),ay=H*(v.top+.213*v.height);
   stamp(flare,ax,ay+.18*W,.36*W,.36*W,.15+.04*sin(s.time*1.74)+s.veil*.51);
   pollen(s.time);roomLife(ctx,s,W,H,img.kobel,true)
 }
 function retire(layer){
   if(layer)layer.width=1;
   return null
 }
 let primed=0;
 function draw(s,time){
   if(!s){ctx.clearRect(0,0,W,H);if(glow)pollen(time);return}
   // Prime once on transition. Refreshing several protected pages every
   // frame would evict the actual pose for a different camera angle.
   const group=s.transit?.kind==='shortcut'||s.mode==='log'&&s.z>=LOG.tip-1.6?5:
     s.mode==='swing'?1:s.mode==='climb'||s.transit?.kind==='bough'||s.valley?.climbing||s.ascent?2:
     s.charging||s.bound||s.flight||s.vault||s.logMount?3:s.rapid>.01?4:0;
   if(primed!==group){
     primed=group;
     if(group===1){
       requestPose(LEAPS+closeFrames.length);
       for(let i=25;i<=32;i++)requestPose(i*40)
     }
     else if(group===2){
       requestPose(LEAPS+202);requestPose(LEAPS+226);
       requestPose(1660);
       for(let i=1440;i<1632;i+=48)requestPose(i)
     }else if(group===3){
       if(s.bound?.oak){requestPose(1648);requestPose(LEAPS+202)}
       const yaw=(Math.round(s.yaw*40/TAU)%40+40+(s.reverse>.5?20:0))%40;
       for(let i=24*40;i<34*40;i+=40)requestPose(i+yaw)
     }else if(group===5){
       requestPose(LEAPS+closeFrames.length);
       for(let i=24;i<=33;i++)requestPose(i*40)
     }else if(group===4){
       // Sprint frames span several sheets. Prime once on acceleration.
       const yaw=(Math.round(s.yaw*16/TAU)%16+16+(s.reverse>.5?8:0))%16;
       for(let i=0;i<12;i++)requestPose(EXTRA+192+i*16+yaw)
     }
   }
   if(!s.photo&&s.lensZoom&&!s.homeRun)s={...s,camera:clamp((s.camera||0)+s.lensZoom*.68,-.31,.68)};
   const cheer=(s.time-s.cheerAt)/1.2;
   if(!reduce&&!s.gentle&&cheer>=0&&cheer<1&&!s.groom&&!s.bound&&!s.charging&&s.mode==='walk'&&s.speed<.32){
     s={...s,groom:GROOM-.161-cheer*(GROOM-.282),gesture:{id:'joy'},look:1}
   }
   world=s;hit.length=0;
   if(s.groom&&GROOM-s.groom<=.16)gesturePage(s);
   const den=inDen(s);
   if(stillView&&(s.homeRun||s.region||s.photo||s.ascent||!['walk','log','water','link','digging'].includes(s.mode)||den))clearGround();
   if(s.mode==='nest'){nest(s);return}
   for(let j=wakes.length-1;j>=0;j--)if(s.time-wakes[j].time>2.6)wakes.splice(j,1);
   const zone=s.mode==='drop'&&s.transit?.kind!=='shortcut'?'descent':high(s)?'crowns':den?'den':s.mode==='water'?'brook':'land';
   const facing=s.reverse>.5?-1:1;
   const turn=facing!==viewDir&&zone===lastZone&&!s.homeRun&&!s.region&&!s.ascent&&(zone==='land'||zone==='den'||zone==='brook');
   const ground=zone==='land'&&freeTrail(s)&&!s.blend;
   if(orbit&&(!ground||s.time<orbit.start||s.time-orbit.start>=.33)){
     orbit=null;turnedAt=-1
   }
   if(turn&&ground){
     // Take the outgoing background once, without a second copy of
     // Sammy. An interrupted turn resumes at the current camera angle.
     const from=bearing(s),arc=delta(facing<0?PI:0,from),main=ctx;
     // Keep the outgoing row strips off the visible surface. The two
     // depth tables can sample the same scanline at different offsets.
     previous??=surface(W,H);
     ctx=previous.getContext('2d');
     ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
     let foot;
     try{foot=walk(s,null,{turning:true})}finally{ctx=main;hit.length=0}
     orbit={from,foot,start:s.time,arc:abs(arc)>PI-.001?PI*Math.sign(s.spin||s.steer||1):arc}
   }
   viewDir=facing;
   if(turn)turnedAt=s.time;else if(zone!==lastZone)turnedAt=-1;
   const caught=s.tree&&s.transfer?.from.bound?.oak;
   if(caught&&landingLayer)landingLayer=retire(landingLayer);
   if(!reduce&&!caught&&(turn&&!ground||zone!==lastZone&&lastZone&&s.blend>0)){
     previous??=surface(W,H);
     const layer=previous.getContext('2d');
     layer.globalCompositeOperation='copy';layer.drawImage(canvas,0,0)
   }
   lastZone=zone;
   if(s.photo&&!s.homeRun)orbitGrove(s,ctx,W,H,img,spr,{animal,stamp,shadow,cover,cling});
   else if(s.region)hike(s,ctx,W,H,img,spr,{animal,stamp,twinkle,shadow,offer,cling,sheet,mirror,quiet:reduce,compact:profile===1||light});
   else if(s.ascent)climbOak(s);
   else if(s.homeRun)courtyard(s);else if(high(s)||s.transit?.kind==='bough')canopy(s);else if(s.mode==='drop')descent(s);else if(den)tunnel(s);else walk(s);
   const cave=s.valley&&s.z>=102&&s.z<=126;
   if(!den&&!cave){
     ctx.globalAlpha=1-.86*(s.sky?.rain||0);ctx.fillStyle=sun;ctx.fillRect(0,0,W,sunBottom);
     ctx.globalAlpha=1;
     // Keep the rays behind the resident tree.
     if(!s.homeRun)skylight(s)
   }
   for(let i=bursts.length-1;i>=0;i--){
     const b=bursts[i],dt=s.time-b.time;
     if(dt>.76){bursts.splice(i,1);continue}
     const r=dt*min(W,H)*.29*b.rate,sz=.033*min(W,H);
     stamp(glow,W*.5+r*cos(b.theta),H*.63+r*sin(b.theta)-dt*H*.09,sz,sz,1-dt/.76)
   }
   if(!den&&!cave)pollen(s.time);ctx.fillStyle=shade;ctx.fillRect(0,0,W,H);
   const fade=orbit?trailFade(s):max(s.blend/.43,1-(s.time-turnedAt)/.16);
   if(fade>0&&previous&&!orbit){
     ctx.globalAlpha=smooth(fade);ctx.drawImage(previous,0,0,W,H);ctx.globalAlpha=1
   }else if(previous&&fade<=0)previous=retire(previous);
   if(!den&&!cave&&s.sky){
     const {rain,fog,dusk}=s.region?.id===3?{...s.sky,rain:0}:s.sky;
     if(rain||fog||dusk){
       ctx.fillStyle=rain?'rgba(26,64,78,'+rain*.28+')':fog?'rgba(229,234,225,'+fog*.15+')':'rgba(126,55,42,'+dusk*.25+')';
       ctx.fillRect(0,0,W,H);
       if(rain&&!reduce){
         ctx.beginPath();ctx.strokeStyle='rgba(209,235,255,'+.52*rain+')';ctx.lineWidth=scale;
         for(let j=0;j<82;j++){
           const x=(j*.618+.048*s.time)%1*W,y=(j*.187+s.time*.68)%1*H;
           ctx.moveTo(x,y);ctx.lineTo(x+.005*W,y+.017*H)
         }
         ctx.stroke()
       }
     }
   }
   map.waymarks(ctx,s,W,H,at,hit,scale);
   atmosphere(ctx,s,W,H);
   map.radar(s)
 }
 let previous=null,lastZone='',turnedAt=-1;
 resize();addEventListener('resize',resize);
 return {ready,setQuality,chart:map.chart,get progress(){return complete?100:Math.floor(arrived*74/sources.length+22*baked)},draw,emit,atLog,atBranch,pick,stir,frameTime,reset:()=>{
   glade.reset();hit.length=wakes.length=0;map.clear();bursts.length=0;
   patch=retire(patch);ink=null;count=0;
   world=branchTarget=orbit=null;lastZone='';turnedAt=-1;primed=0;
   previous=retire(previous);landingLayer=retire(landingLayer);clearGround();
   for(const key of pagesByUse.keys())dropPage(key)
 }};
})();
