// The render mesh and its optical image share the same world coordinates.
// Each fall is [distance along the route, side, width, drop] in metres.
import {centre,stones} from './valley.js';
export const cascades=[
 [20,-1,1.9,3.8],[32,1,1.8,4.7],[44,-1,3.57,7.2],
 [58,1,2.4,6.8],[72,-1,4,9.3],[90,1,2.34,6.52]
];
const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
const rise=(z,a,b,w)=>ease((z-a+w)/w)*ease((b+w-z)/w);
export const bank=z=>2.54+2.6*rise(z,38,75,4)+2.57*rise(z,83,100,6);
export const tiers=[[99.82,-.19,7.9,6.26,1.53],[102.16,5.92,5.84,4.76,.94],[104.02,10.48,4.9,3.68,.74]];
export const fallX=(z,side)=>centre(z)+side*(bank(z)-.4);
export const tierX=z=>centre(100)+.33*Math.sin(z);
const vec=v=>'vec4('+v.map(n=>n.toFixed(5)).join(',')+')';
export const stoneLoci=stones.map(p=>[centre(p.z)+p.x,-p.z,p.r,p.h]);
export const fallLoci=cascades.map(([z,s,w,h])=>[fallX(z,s),-z,w*s,h]);
export const loci=(name,rows)=>'const vec4 '+name+'['+rows.length+']=vec4['+rows.length+']('+rows.map(vec).join(',')+');';

// Keep at most one CPU-side neighbour beyond either end of the visible
// valley. The worker gets one job at a time, so a change of direction or
// a distant checkpoint cannot leave a long queue of obsolete sections.
export function valleyQueue(spawn){
 let worker,pending,disabled=false,planned=false;
 const wanted=new Set(),ready=new Map();
 function stop(){
   worker?.terminate();worker=pending=null;
   wanted.clear();ready.clear();planned=false
 }
 function fail(){disabled=true;stop()}
 function pump(){
   if(disabled||pending!=null)return;
   for(const z of wanted){
     if(ready.has(z))continue;
     try{
       if(!worker){
         const active=worker=spawn();
         active.onmessage=({data})=>{
           if(active!==worker)return;
           if(!data||data.start!==pending){fail();return}
           if(wanted.has(pending))ready.set(pending,data);
           pending=null;pump()
         };
         active.onerror=active.onmessageerror=()=>{if(active===worker)fail()}
       }
       pending=z;
       worker.postMessage(z)
     }catch{fail()}
     return
   }
 }
 function plan(first,last,resident){
   if(disabled)return;
   planned=true;
   wanted.clear();
   if(last<160&&!resident.has(last+10))wanted.add(last+10);
   if(first> -10&&!resident.has(first-10))wanted.add(first-10);
   for(const start of ready.keys())if(!wanted.has(start))ready.delete(start);
   pump()
 }
 function take(start){
   wanted.delete(start);
   const part=ready.get(start);ready.delete(start);
   return part
 }
 // A trip to the title or photo menu can end the worker while the same
 // GPU window is still resident. Refill its edges on the first frame back.
 return {plan,take,stop,get needsPlan(){return !planned&&!disabled}}
}
