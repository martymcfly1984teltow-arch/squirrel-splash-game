import * as T from './trail.js';
import {fork,findArt,stroke,oval,blend,acorn} from './sling-art.js';

export function notes(s){
 return T.hasPlan(s)?'<button class="viewChoice patternNote" data-pattern="open">Bauplan · Zwille · '+(T.hasSling(s)?'am Gurt':T.kitCount(s)+'/4')+'</button>':''
}
export function blueprint(s){
 if(!T.hasPlan(s))return '';
 const done=T.hasSling(s),n=T.kitCount(s);
 const parts=T.kitFinds(s).map(o=>'<li class="'+(T.hasFind(s,o)?'kept':'')+'"><b>'+o.name+'</b><span>'+
   (T.hasFind(s,o)?'✓ Gefunden':o.place)+'</span></li>').join('');
 const text=done?'Die Zwille hängt an Sammys Gurt. In der Zielübung kommen die Eicheln zurück. Dein Wintervorrat bleibt erhalten.':
   n<4?'Jetzt findest du die vier Teile auf den Wilden Pfaden. Die Waldkarte zeigt dir die Fundorte.':
   s.album.built?'Alle Teile sind da. Wähle an der Werkbank „Zwille bauen“.':'Alle Teile sind da. Stelle zuerst die Werkbank an der alten Eiche fertig.';
 const destination=done?(T.canShoot(s)?'<button class="viewChoice" data-pattern="shoot">Zwille ausprobieren</button>':''):
   T.readySling(s)?(T.byBench(s)?'':'<button class="viewChoice" data-trip="bench">Zur Werkbank</button>'):
   !s.region?'<button class="viewChoice" data-pattern="map">Fundorte aufklappen</button>':'';
 return '<div class="pattern"><canvas width="720" height="324" aria-label="Zwille mit Gurthalter auf Sammys Bauplan"></canvas>'+
   (done?'':'<ul>'+parts+'</ul>')+'<p>'+text+'</p>'+destination+
   (s.homeRun&&!T.readySling(s)&&!done?'<button class="viewChoice" data-trip="forest">Zum Wald</button>':'')+'</div>'
}
export function paintPlan(canvas,s){
 const c=canvas?.getContext('2d');if(!c?.createLinearGradient)return;
 c.save();c.scale(2,2);
 c.fillStyle=blend(c,0,0,330,170,'#ce914f','#ffecb3','#ffe1a3','#e2a353');
 c.fillRect(0,0,360,162);
 for(let i=0;i<360;i+=12){
   stroke(c,[[i,0],[i,162]],.65,'#74451b2c');
   stroke(c,[[0,i],[360,i]],.65,'#74451b2c')
 }
 c.strokeStyle='#85492088';c.lineWidth=1;c.strokeRect(6,6,348,150);
 c.setLineDash([3,3]);
 for(const [x,y,a,b] of [[85,48,153,67],[275,48,219,31],[85,114,147,45],[275,114,202,123]])
   stroke(c,[[x,y],[a,b]],1.5,'#814621');
 c.setLineDash([]);
 for(const o of T.kitFinds(s)){
   const x=o.id%2?300:60,y=o.id<2?46:116;
   oval(c,x,y,29,29,T.hasFind(s,o)?'#eef2b6':'#ffe6ae','#ac682b',1.25);
   findArt(c,o.key,x,y,51,o.id%2?.13:-.13);
   if(T.hasFind(s,o)){
     oval(c,x+22,y+17,10,10,'#266042','#ffffca',1);
     stroke(c,[[x+17,y+17],[x+21,y+21],[x+28,y+13]],2.5,'#fff8d8')
   }
 }
 fork(c,180,83,1.08,null,true);c.restore()
}

// Only the practice round owns a projectile. Nothing is withdrawn from the pantry.
const clamp=(v,l,h)=>Math.max(l,Math.min(v,h));
export function newRound(calm=false){
 return {clock:0,calm,hits:0,shots:0,hit:[false,false,false],flight:null,echo:null,aim:null}
}
export function targets(r,w,h){
 const size=Math.min(.126*w,.126*h);
 return [0,1,2].map(i=>{
   const dx=r.calm?0:Math.sin(r.clock*(1.16+i*.18)+i*2)*w*.028;
   const x=w*(.5+(i-1)*.295),y=h*(i===1?.193:.393);
   return {i,x:x+dx,y:y-dx*dx/(2*y),anchor:x,size,done:r.hit[i]}
 })
}
export function fire(r,x,y){
 if(r.flight||r.hits===3||!Number.isFinite(x+y))return false;
 r.shots++;r.aim=null;r.echo=null;
 r.flight={x:clamp(x,0,1),y:clamp(y,0,1),age:0};return true
}
const duration=.42;
export function advance(r,dt,w,h){
 r.clock+=dt;
 if(!r.flight)return null;
 const f=r.flight;f.age+=dt;
 if(f.age<duration)return null;
 const target=targets(r,w,h).find(t=>!t.done&&Math.hypot(t.x-f.x*w,t.y-f.y*h)<t.size*1.08);
 if(target){r.hit[target.i]=true;r.hits++}
 r.flight=null;r.echo={x:f.x,y:f.y,at:r.clock,hit:!!target};
 return r.echo.hit
}
function disc(c,t){
 c.save();c.lineCap='round';
 for(const d of [-1,1]){
   const line=[[t.anchor+d*5,-3],[t.x+d*t.size*.37,t.y-t.size*.75]];
   stroke(c,line,4,'#432010');stroke(c,line,1.8,'#deb678')
 }
 c.translate(t.x,t.y);c.scale(t.size/60,t.size/60);
 c.shadowColor='#0819059c';c.shadowBlur=15;c.shadowOffsetY=8;
 oval(c,0,4,60,60,'#46220b','#2d1408',2);
 c.shadowBlur=c.shadowOffsetY=0;
 oval(c,0,0,60,60,blend(c,-45,-55,0,65,'#ffe19f','#ce833c','#8b4921'),'#633011',2);
 oval(c,0,0,54,54,null,'#ffecb3',1.8);
 oval(c,0,0,49,49,t.done?'#35774c':'#a0381b','#411f11',2);
 oval(c,0,0,38,38,'#ffe9b0','#ffbc56',2);
 oval(c,0,0,26,26,t.done?'#24633f':'#9d2d17','#5d290e',2);
 for(const d of [-1,1]){
   oval(c,d*22,-51,4,5,'#533415','#ffe5b5',1);
   stroke(c,[[d*22,-52],[d*20,-63]],4,'#dfba71')
 }
 if(t.done){
   c.lineJoin='round';
   stroke(c,[[-14,0],[-4,10],[15,-12]],7,'#fff4c2')
 }else acorn(c,0,0,19,-.25);
 c.restore()
}
export function drawRange(c,r,w,h){
 c.clearRect(0,0,w,h);
 c.fillStyle=blend(c,0,0,0,h,'#101c0d91','#6b7b2719','#223c1673','#071b13db');
 c.fillRect(0,0,w,h);
 for(let i=0;i<32;i++){
   const k=r.calm?0:Math.sin(r.clock*.55+i*3);
   oval(c,w*(i*.382%1)+k*5,h*(i*.537%1)+k*9,1+i%3,1+i%3,'#ffe78577')
 }
 c.lineCap=c.lineJoin='round';
 for(const t of targets(r,w,h))disc(c,t);
 const scale=Math.min(w/201,h/364),x=w*.5,y=h*.807;
 const f=r.flight,p=f?clamp(f.age/duration,0,1):0,aim=r.aim||f;
 const tension=r.aim?1:f?Math.max(-.18,1-7*p)*Math.exp(-2*p):0;
 const px=aim?-(aim.x-.5)*53*tension:0,py=-43+tension*34;
 const sx=x+px*scale,sy=y+py*scale;
 const point=t=>[sx+(aim.x*w-sx)*t,sy+(aim.y*h-sy)*t-4*t*(1-t)*h*.095];
 if(r.aim&&!r.calm){
   for(let i=1;i<13;i++){
     const [a,b]=point(i/13);oval(c,a,b,3,3,'#fff8d5','#392514',1)
   }
 }
 fork(c,x,y,scale,[px,py]);
 if(f){
   const [a,b]=point(p);
   acorn(c,a,b,scale*(19-p*12),p*6)
 }else acorn(c,sx,sy-2*scale,17*scale,.18);
 if(r.aim){
   const a=aim.x*w,b=aim.y*h,m=Math.min(23,w*.052);
   oval(c,a,b,m,m,null,'#183518',5);oval(c,a,b,m,m,null,'#fff6b8',2);
   for(const [u,v] of [[1,0],[0,1],[-1,0],[0,-1]])
     stroke(c,[[a+u*m*.7,b+v*m*.7],[a+u*m*1.28,b+v*m*1.28]],2.5,'white')
 }
 if(r.echo&&!r.calm){
   const k=(r.clock-r.echo.at)/.68;
   if(k<1){
     const x=r.echo.x*w,y=r.echo.y*h;
     c.save();c.globalAlpha=1-k;
     if(r.echo.hit)for(let i=0;i<17;i++){
       const a=i*2.4,d=(16+75*k)*(1+(i%3)*.15);
       oval(c,x+Math.cos(a)*d,y+Math.sin(a)*d+k*k*55,2.4,6,i%2?'#fff5b4':'#ffc24d',null,1,a)
     }
     else oval(c,x,y,6+24*k,6+24*k,null,'#fffacc',3);
     c.restore()
   }
 }
}
export function openRange($,calm,sound){
 const canvas=$('rangeCanvas'),c=canvas.getContext('2d'),replay=$('replayRange');
 let r=newRound(calm),pointer=null,rect,current=1;
 const hint=str=>{$('rangeHint').textContent=str};
 const score=()=>{$('rangeScore').textContent=r.hits+' von 3 getroffen · '+r.shots+(r.shots===1?' Schuss':' Schüsse')};
 function reset(){
   pointer=null;r=newRound(calm);current=1;score();
   replay.hidden=true;hint('Tippe auf eine Scheibe oder ziehe zum Zielen und lass los.');
   canvas.focus({preventScroll:true})
 }
 function aim(e){
   const b=canvas.getBoundingClientRect();
   r.aim={x:clamp((e.clientX-b.left)/b.width,0,1),y:clamp((e.clientY-b.top)/b.height,0,1)}
 }
 function release(){
   if(r.aim&&fire(r,r.aim.x,r.aim.y)){sound(null);score();hint('Die Eichel fliegt …')}
 }
 canvas.onpointerdown=e=>{
   if(pointer!==null||r.flight||r.hits===3||e.button>0)return;
   e.preventDefault();pointer=e.pointerId;canvas.setPointerCapture(pointer);aim(e)
 };
 canvas.onpointermove=e=>{if(pointer===e.pointerId)aim(e)};
 canvas.onpointerup=e=>{if(pointer===e.pointerId){aim(e);pointer=null;release()}};
 canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(pointer===e.pointerId){r.aim=null;pointer=null}};
 replay.onclick=reset;reset();
 return {
   key(e){
     if(e.code==='Tab'){
       e.preventDefault();
       const order=[$('closeRange'),canvas,...(replay.hidden?[]:[replay])];
       order[(order.indexOf(e.target)+(e.shiftKey?-1:1)+order.length)%order.length].focus();return
     }
     if(e.target!==canvas||pointer!==null||r.flight||r.hits===3||!rect)return;
     const k=e.code,shoot=k==='Space'||k==='Enter';
     if(!shoot&&!k.startsWith('Arrow'))return;
     e.preventDefault();
     if(!shoot)current=k==='ArrowUp'?1:k==='ArrowLeft'?0:k==='ArrowRight'?2:current===0?2:0;
     const t=targets(r,rect.width,rect.height)[current];
     r.aim={x:t.x/rect.width,y:t.y/rect.height};
     if(shoot&&!e.repeat)release()
   },
   tick(dt){
     rect=canvas.getBoundingClientRect();
     const {width:w,height:h}=rect;if(!w||!h)return;
     const ratio=Math.min(2,window.devicePixelRatio||1);
     if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
       canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);c.setTransform(ratio,0,0,ratio,0,0)
     }
     const hit=advance(r,dt,w,h);
     if(hit!==null){
       sound(hit);score();
       if(r.hits===3){
         hint('Alle drei Scheiben getroffen!');replay.hidden=false;replay.focus({preventScroll:true})
       }else{
         current=r.hit.indexOf(false);
         hint(hit?'Treffer! Ziele auf die nächste rote Scheibe.':'Versuch es noch einmal. Ziele auf eine rote Scheibe.')
       }
     }
     drawRange(c,r,w,h)
   }
 }
}

