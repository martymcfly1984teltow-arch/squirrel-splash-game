import {valleyQueue} from './valley-flow.js';
import {prepareTextures} from './textures.js';
import {renderingBudget} from './quality.js';
import {RenderMesh,U,add} from './mesh.js';
import {levelTextures} from './light.js';
import {moving} from './moving.js';
import {atmosphere,roomLife,thresholdLife} from './habitat.js';
import {lensView} from './expedition.js';
import {camera,project} from './follow.js';
import {waterHit,stirWater} from './water.js';
import {prepareProgram,renderer} from './renderer.js';
import {targets,hit,marks} from './targets.js';
import {track} from './forest.js';
import {mapView} from './map.js';
import {clamp,hearthView} from './trail.js';

// Workers may be disabled in embedded browsers. The renderer can build
// the same terrain locally on failure or after a graphics context reset.
function prepareTerrain(report){
 let finish;
 const ready=new Promise(resolve=>{
   if(typeof Worker!=='function')return resolve(null);
   let worker;
   try{worker=new Worker(new URL('./forest-worker.js?v=42',import.meta.url),{type:'module'})}
   catch{return resolve(null)}
   const sections=[];
   const timer=setTimeout(()=>finish(null),15000);
   finish=result=>{
     clearTimeout(timer);worker.terminate();finish=null;resolve(result)
   };
   worker.onmessage=({data})=>{
     if(!finish)return;
     if(data===null)return finish(sections);
     sections.push(data);report(sections.length)
   };
   worker.onerror=worker.onmessageerror=()=>finish?.(null)
 });
 return {ready,cancel:()=>finish?.(null)}
}

function createScene(){
 const canvas=document.getElementById('game'),surface=document.createElement('canvas');
 const gl=surface.getContext('webgl2',{alpha:false,antialias:true,depth:true,powerPreference:'high-performance'});
 let fallback,progress=0,profile=0;
 const legacy=async()=>{
   fallback=(await import('./scene.js')).Scene;
   await fallback.ready;fallback.setQuality?.(profile);return fallback
 };
 if(!gl)return new Proxy({ready:legacy(),setQuality(id){profile=id;fallback?.setQuality?.(id)},reset(){fallback?.reset()}},{get:(obj,key)=>obj[key]??fallback?.[key]});
 const ctx=canvas.getContext('2d',{alpha:true}),map=mapView(document.getElementById('radar'));
 const compact=(navigator.deviceMemory||8)<=4;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const actors=new RenderMesh(compact?8192:12288);
 const valley=valleyQueue(()=>new Worker(new URL('./forest-worker.js?v=42',import.meta.url),{type:'module',name:'waterfall'}));
 // A dense canopy and Sammy's turntable have very different costs.
 // Neither view should inherit the other's drops or recovery history.
 let forest=renderingBudget(compact),portrait=renderingBudget(compact,true);
 function setQuality(id){
   if(profile===id)return;
   profile=id;
   forest=renderingBudget(compact,false,id);portrait=renderingBudget(compact,true,id);
   fallback?.setQuality?.(id)
 }
 let render,frame=null,presented=null,points=[],effects=[],lastPick,previous=0,hearth,current;
 surface.id='glForest';surface.setAttribute('aria-hidden','true');
 canvas.before(surface);
 let active,restored,retired=false,recovering=false,notify,recoveryTimer;
 function recovered(){
   clearTimeout(recoveryTimer);
   if(recovering){recovering=false;notify?.('ready')}
 }
 async function useCanvas(){
   if(retired)return;
   retired=true;valley.stop();active?.cancel();active=null;hearth=null;render=null;
   clearTimeout(recoveryTimer);
   surface.remove();
   delete document.getElementById('stage').dataset.spatial;
   gl.getExtension?.('WEBGL_lose_context')?.loseContext?.();
   if(recovering)notify?.('canvas');
   await legacy();
   if(current)fallback.draw(current,current.time)
 }
 async function build(){
   let loaded=0,sections=0;
   const update=()=>{progress=Math.floor(72*loaded/levelTextures.length+Math.min(24,sections*.46))};
   const terrain=prepareTerrain(n=>{sections=n;update()});
   const batch=prepareTextures(gl,levelTextures,compact?2:4,n=>{loaded=n;update()});
   const job=active={cancel(){batch.cancel();terrain.cancel()}};
   try{
     const program=prepareProgram(gl);
     const [textures,chunks]=await Promise.all([batch.ready,terrain.ready]);
     if(job!==active||!textures)return;
     hearth=textures.hearth;
     render=renderer(gl,textures,chunks,program,valley);
     progress=100;frame=null;
     document.getElementById('stage').dataset.spatial='true';
     if(current)draw(current)
   }catch(error){
     if(job!==active)return;
     console.warn('3D-Wald nicht verfügbar',error);
     await useCanvas()
   }finally{if(active===job)active=null}
 }
 // Losing a context invalidates the entire job, including callbacks already
 // queued by an image decoder. Restore from the HTTP cache, not a second
 // permanent copy of each decoded image.
 const ready=new Promise((resolve,reject)=>{
   function run(task){
     restored=task;
     return task.then(()=>{
       if(task===restored){recovered();resolve()}
     },error=>{
       if(task!==restored)return;
       if(recovering)notify?.('failed');
       reject(error)
     })
   }
   function rebuild(){return run(build())}
   surface.addEventListener('webglcontextlost',event=>{
     if(retired)return;
     event.preventDefault();
     restored=null;valley.stop();active?.cancel();active=null;render=hearth=null;
     if(document.getElementById('stage').dataset.state==='play')document.getElementById('pause').click();
     recovering=true;notify?.('lost');
     // A browser may never send the restoration event. Keep the game
     // frozen until the alternative renderer has drawn the current pose.
     clearTimeout(recoveryTimer);
     recoveryTimer=setTimeout(()=>{if(recovering&&!retired)run(useCanvas())},8000)
   });
   surface.addEventListener('webglcontextrestored',()=>{if(!retired&&recovering)return rebuild()});
   rebuild()
 });
 function frameTime(dt){
   if(fallback)return fallback.frameTime(dt);
   const quality=current?.portrait?portrait:forest;
   quality.sample(dt)
 }
 function draw(s,time){
   if(fallback)return fallback.draw(s,time);
   if(!s)return;
   current=s;
   if(!render)return;
   const view=globalThis.portraitView;
   const w=view?.width||innerWidth,h=view?.height||innerHeight;
   const quality=s.portrait?portrait:forest;
   const ratio=Math.min(devicePixelRatio||1,2),area=w*h;
   quality.fit(area*ratio*ratio);
   // A photograph only renders on demand. Do not carry a low-resolution
   // running frame into a saved photo or change the live budget for it.
   const pixel=Math.min(ratio,Math.sqrt(quality.ceiling/area));
   const scale=s.photo?pixel:Math.min(ratio,Math.sqrt(quality.budget/area));
   const W=Math.round(w*scale),H=Math.round(h*scale);
   if(surface.width!==W)surface.width=W;
   if(surface.height!==H)surface.height=H;
   // Keep the text, targeting dots and pickup marks sharp. Reallocating
   // the 3D framebuffer should never clear the touch layer.
   const cw=Math.round(w*pixel),ch=Math.round(h*pixel);
   if(canvas.width!==cw||canvas.height!==ch){
     if(canvas.width!==cw)canvas.width=cw;
     if(canvas.height!==ch)canvas.height=ch;
     ctx.setTransform(cw/w,0,0,ch/h,0,0)
   }
   const dt=clamp(s.time-previous,0,.1);previous=s.time;
   if(!frame||dt>0||frame.aspect!==w/h||frame.region!==(s.region||undefined)||!!frame.room!==(s.mode==='nest'&&!s.outside)||!!frame.porch!==!!s.outside){
     frame=camera(s,w/h,frame,dt);frame.aspect=w/h
   }
   while(effects.length&&s.time-effects[0].time>=.82)effects.shift();
   const active=lensView(frame,s,w/h);
   presented=active;
   const nearby=moving(actors.clear(),s,active,!!s.photo||quality.fine,effects);
   render(active,actors,s);
   if(s.photo){points=[];ctx.clearRect(0,0,w,h);atmosphere(ctx,s,w,h);return}
   if(frame.porch){
     points=[];ctx.clearRect(0,0,w,h);
     if(frame.portal&&frame.aperture<1.41){
       const {eye,front,right,scale,aspect}=frame.portal;
       const back=add(eye,front,-5.45*scale),height=hearthView(aspect).span*scale*5.45/3.8;
       const corner=k=>project(active,add(add(back,U,-k*height),right,k*height*aspect),w,h);
       const a=corner(-.5),b=corner(.5);
       if(a&&b)thresholdLife(ctx,s,w,h,hearth,a.x,a.y,b.x-a.x,b.y-a.y)
     }
     return
   }
   if(frame.room){
     ctx.clearRect(0,0,w,h);
     if(frame.hearth)roomLife(ctx,s,w,h,hearth);
     points=targets(s,frame,w,h,nearby);
     return
   }
   points=targets(s,active,w,h,nearby);
   marks(ctx,active,w,h,points,s);
   map.waymarks(ctx,s,w,h,(x,z,y,side)=>project(active,track(z,x,side,y),w,h));
   atmosphere(ctx,s,w,h);map.radar(s)
 }
 function burst(p,color){
   if(reduce||!frame)return;
   if(effects.length>=7)effects.shift();
   effects.push({p,time:frame.time,color})
 }
 return {ready,setQuality,get recovering(){return recovering},
   onRecovery(fn){notify=fn;if(recovering)notify('lost')},
   chart:map.chart,get progress(){return fallback?.progress??progress},frameTime,draw,
   get fisherVisible(){
     const o=points.find(t=>t.item.species==='kingfisher');
     if(!o)return false;
     const w=globalThis.portraitView?.width||innerWidth,h=globalThis.portraitView?.height||innerHeight;
     return o.x>25&&o.x<w-25&&o.y>.24*h&&o.y<.68*h&&hit(points,o.x,o.y)===o
   },
   get lastCamera(){return frame},
   reset(){
     if(fallback)return fallback.reset();
     valley.stop();
     presented=frame=lastPick=current=null;points=[];effects=[];previous=0;map.clear()
   },
   pick(x,y){
     if(fallback)return fallback.pick(x,y);
     lastPick=hit(points,x,y);
     if(lastPick)return lastPick.item;
     const view=globalThis.portraitView,w=view?.width||innerWidth,h=view?.height||innerHeight;
     return waterHit(current,presented,x/w,y/h,w/h)
   },
   atLog:(x,y)=>fallback?.atLog(x,y),atBranch:(x,y)=>fallback?.atBranch(x,y),
   emit(kind){
     if(fallback)return fallback.emit(kind);
     if(!frame)return;
     if(['land','scratch'].includes(kind))burst(add(frame.body.origin,U,.08),0xb7854e);
     if(['nut','secret','high','gold','dig','hammer','axe','curio'].includes(kind))burst(frame.hero,0xffdc71)
   },
   stir(item){
     if(fallback)return fallback.stir(item);
     if(item.kind==='ripple')return stirWater(current,item);
     if(!lastPick||!['cap','meadow'].includes(item.kind))return false;
     burst(lastPick.p,item.kind==='cap'?0x71ffea:0xffe890);return true
   }
 }
}
export const Scene=createScene();
