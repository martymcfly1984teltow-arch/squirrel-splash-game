import {createZombieProgress,forestStorage} from './zombie-progress.js';
import {load as onTrail,readNest,collection,GOAL} from './waldlauf/level0/trail.js';
import {views} from './waldlauf/level0/portrait.js';
const $=id=>document.getElementById(id);
function render(){
 const storage=forestStorage(),progress=createZombieProgress(storage);
 const w=onTrail(storage),album=readNest(storage);
 album.items|=w?.album?.items||0;
 const n=collection({album}).length;
 $('wildText').textContent=n===GOAL?'Alle zehn Waldschätze im Kobel. Folge der Waldacht zur alten Eiche.':
   n?n+' von '+GOAL+' Waldschätzen gefunden. Im Kobel kannst du eine Spur wählen.':'Finde alle zehn Waldschätze und kehre zur alten Eiche zurück.';
 $('verb').textContent=w?'Weitergehen':progress.isDone(0)?'Erneut spielen':'Level 0 spielen'
}
render();
addEventListener('pageshow',render);addEventListener('storage',render);

// Full-size camera projections use a fixed paw pivot. Dragging, tapping or
// using the arrow keys always lands on one exact model angle.
const canvas=$('turn'),ctx=canvas.getContext('2d');
const pages=Array.from({length:1+Math.max(...views.map(row=>row[0]))},(_,i)=>{
 const img=new Image();img.src='./waldlauf/level0/portrait-'+i+'.webp';return img
});
let yaw=43,drag=null,ready=false;
function present(){
 if(!ready)return;
 const i=(Math.round(yaw)%64+64)%64,[id,l,t,w,h,dx,dy]=views[i];
 const base=604,scale=1.71;
 ctx.clearRect(0,0,1000,680);
 ctx.save();ctx.translate(500,base);ctx.scale(1,.217);
 const shade=ctx.createRadialGradient(0,0,7,0,0,268);
 shade.addColorStop(0,'#100803f3');shade.addColorStop(.37,'#130d07b0');shade.addColorStop(1,'#0e070200');
 ctx.fillStyle=shade;ctx.fillRect(-269,-269,538,538);ctx.restore();
 ctx.drawImage(pages[id],l,t,w,h,500+dx*scale,base+dy*scale,w*scale,h*scale);
 canvas.setAttribute('aria-valuenow',String(Math.round(i*360/64)))
}
Promise.all(pages.map(img=>img.decode())).then(()=>{
 ready=true;present();$('model').hidden=false
}).catch(()=>{$('model').hidden=true});
canvas.onpointerdown=e=>{
 if(drag||e.button!==0)return;
 canvas.setPointerCapture(e.pointerId);
 drag={id:e.pointerId,x:e.clientX,from:yaw,moved:false}
};
canvas.onpointermove=e=>{
 if(!drag||drag.id!==e.pointerId)return;
 const dx=e.clientX-drag.x;
 if(Math.abs(dx)>4)drag.moved=true;
 if(drag.moved){yaw=drag.from-66*dx/Math.max(1,canvas.clientWidth);present()}
};
canvas.onpointerup=e=>{
 if(!drag||drag.id!==e.pointerId)return;
 if(!drag.moved)yaw+=8;drag=null;present()
};
canvas.onlostpointercapture=canvas.onpointercancel=()=>{drag=null};
canvas.onkeydown=e=>{
 if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End',' ','Enter'].includes(e.key))return;
 e.preventDefault();
 if(e.key==='Home')yaw=0;
 else if(e.key==='End')yaw=63;
 else yaw+=e.key===' '||e.key==='Enter'?8:['ArrowRight','ArrowUp'].includes(e.key)?1:-1;
 present()
};
