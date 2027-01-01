// Coordinates in the ink drawing, independent of screen size and DPR.
// The gesture keeps the same map point underneath the midpoint of a
// moving pair of fingers, even when pinch and pan happen together.
import {clamp} from './trail.js';
import {nearestStation} from './field-map.js';

const width=720,height=438,maxZoom=4;
const fit=(x,y,k)=>({
 x:clamp(x,width/(2*k),width-width/(2*k)),
 y:clamp(y,height/(2*k),height-height/(2*k)),k
});
const middle={x:width/2,y:height/2};
export const initialView=()=>({...middle,k:1});
export function paperPoint(view,pt){
 return {x:view.x+(pt.x-middle.x)/view.k,y:view.y+(pt.y-middle.y)/view.k}
}
export function changeView(view,scale,from=middle,to=from){
 const k=clamp(view.k*scale,1,maxZoom);
 const fixed=paperPoint(view,from);
 return fit(fixed.x-(to.x-middle.x)/k,fixed.y-(to.y-middle.y)/k,k)
}
function gesture(fingers){
 const [a,b]=fingers.values();
 if(!b)return {...a,span:1};
 return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,span:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}
}
export function controls($,{active,draw,readFlag,saveFlag,select,schedule=cb=>requestAnimationFrame(cb)}){
 const map=$('overview'),flagButton=$('mapFlag'),flagText=$('flagLabel');
 const minus=$('mapMinus'),plus=$('mapPlus'),reset=$('mapReset'),erase=$('flagClear');
 const fingers=new Map();
 let view=initialView(),origin,drag=false,placing=false,queued=false;
 const position=e=>{
   const box=map.getBoundingClientRect();
   const scale=Math.min(box.width/width,box.height/height);
   return {x:middle.x+(e.clientX-box.left-box.width/2)/scale,
           y:middle.y+(e.clientY-box.top-box.height/2)/scale,scale}
 };
 function sync(){
   const flag=readFlag();
   const label=placing?'Weg antippen':flag?flag.z.toLocaleString('de-DE',{maximumFractionDigits:1})+' m':'Fähnchen';
   flagText.textContent=label;
   flagButton.setAttribute('aria-pressed',String(placing));
   flagButton.setAttribute('aria-label',placing?'Setzen abbrechen':flag?'Fähnchen bei '+label+' versetzen':'Fähnchen setzen');
   flagButton.title=placing?'Abbrechen':flag?'Fähnchen versetzen':'Einen Ort auf dem Weg merken';
   erase.hidden=!flag||placing;
   reset.textContent=Math.round(100*view.k)+' %';
   minus.disabled=view.k<=1;plus.disabled=view.k>=maxZoom;
   map.dataset.zoom=String(view.k>1);map.dataset.place=String(placing)
 }
 function change(next){
   view=next;
   // Avoid rebuilding the parchment on every event in a pointer burst.
   if(queued)return;
   queued=true;
   schedule(()=>{
     queued=false;
     if(active()){draw(view);sync()}
   })
 }
 function cancel(){
   fingers.clear();drag=false;placing=false;origin=null
 }
 function open(){
   cancel();view=initialView();sync()
 }
 function focus(point){
   if(!point||view.k<=1)return;
   view=fit(point.x,point.y,view.k)
 }
 function put(pt){
   saveFlag(nearestStation(pt.x,pt.y));
   placing=false;sync();draw(view)
 }
 flagButton.onclick=()=>{
   if(!active())return;
   placing=!placing;sync();
   if(placing)map.focus({preventScroll:true})
 };
 erase.onclick=()=>{
   if(!active())return;
   saveFlag(null);placing=false;sync();draw(view);
   flagButton.focus({preventScroll:true})
 };
 minus.onclick=()=>change(changeView(view,1/1.6));
 plus.onclick=()=>change(changeView(view,1.6));
 reset.onclick=()=>change(initialView());
 map.onwheel=e=>{
   if(!active()||!e.deltaY)return;
   e.preventDefault();
   const scale=Math.exp(-clamp(e.deltaY*(e.deltaMode?.08:.0028),-.4,.4));
   change(changeView(view,scale,position(e)))
 };
 map.onpointerdown=e=>{
   if(!active()||e.button!==0||fingers.size>=2)return;
   const pt=position(e);
   if(!fingers.size){origin=pt;drag=false}else drag=true;
   fingers.set(e.pointerId,pt);map.setPointerCapture(e.pointerId)
 };
 map.onpointermove=e=>{
   if(!active()||!fingers.has(e.pointerId))return;
   const pt=position(e);
   if(!drag&&Math.hypot(pt.x-origin.x,pt.y-origin.y)*pt.scale<5)return;
   drag=true;
   const before=gesture(fingers);
   fingers.set(e.pointerId,pt);
   const after=gesture(fingers);
   if(fingers.size>1||view.k>1)change(changeView(view,after.span/before.span,before,after))
 };
 map.onpointerup=e=>{
   if(fingers.has(e.pointerId)){
     map.onpointermove(e);
     fingers.delete(e.pointerId)
   }
 };
 map.onpointercancel=map.onlostpointercapture=e=>{
   if(fingers.delete(e.pointerId))drag=true
 };
 map.onclick=e=>{
   if(!active()||drag)return;
   const p=position(e),pt=paperPoint(view,p);
   if(pt.x<0||pt.x>width||pt.y<0||pt.y>height)return;
   if(placing)put(pt);
   else select(pt.x,pt.y,p.scale*view.k)
 };
 map.onkeydown=e=>{
   if(!active())return;
   const d=74/view.k;
   switch(e.key){
     case '+':case '=':change(changeView(view,1.6));break;
     case '-':change(changeView(view,1/1.6));break;
     case '0':case 'Home':change(initialView());break;
     case 'ArrowUp':change(fit(view.x,view.y-d,view.k));break;
     case 'ArrowDown':change(fit(view.x,view.y+d,view.k));break;
     case 'ArrowLeft':change(fit(view.x-d,view.y,view.k));break;
     case 'ArrowRight':change(fit(view.x+d,view.y,view.k));break;
     case 'Enter':case ' ':if(!placing)return;put(view);break;
     default:return
   }
   e.preventDefault();e.stopPropagation()
 };
 return {open,cancel,focus,get view(){return view}}
}
