import {landscape,bridge,lettering,frame} from './relief.js';
import {stage,sections,status,props,available,point,visible,entrances,pathChoice} from './valley.js';
import {taken,tally} from './districts.js';

const materials=props.filter(p=>['wood','wood2','vine'].includes(p.id));
const chest=props.find(p=>p.id==='chest'),bench=props.find(p=>p.id==='bench');
const heading=s=>s.pathDir??(s.reverse>.5?-1:1);
const metres=z=>String(z).replace('.',',')+' m';
const distance=d=>metres(d<10?Math.round(d*10)/10:Math.round(d));
// On a wall a fresh upward input climbs. During an uninterrupted descent
// from the summit, holding the same input continues downhill.
function direction(s,target){
 const dir=s.valley.climbing&&!s.valley.descending?1:heading(s);
 const dz=target.z-s.z;
 if(target.via&&pathChoice(s))return 'Hier';
 if(Math.abs(dz)<.1||target.bit&&Math.abs(dz)<.5){
   const dx=target.x-s.x;
   if(target.bit&&Math.abs(dx)>.55)return (dx*heading(s)>0?'→ ':'← ')+distance(Math.abs(dx));
   return 'Hier'
 }
 return (dz*dir>0?'↑ ':'↓ ')+distance(Math.abs(dz))
}
function nearest(s,items){
 let best,dist=Infinity;
 for(const p of items){
   const d=Math.abs(p.z-s.z);
   if(d<dist||d===dist&&(p.z-s.z)*heading(s)>0){best=p;dist=d}
 }
 return best
}
function raftTarget(s,a){
 if(a.built)return null;
 if(!a.plan)return chest;
 return nearest(s,materials.filter(p=>!a[p.id]))||bench
}
// Direct the player to the entrance before pointing along the secret path.
// A locked gate can only be opened at the lake, even on the way back.
function pebbleTarget(s,p,a){
 if(p.hidden&&!s.secret){
   const z=a.secret&&s.z>p.z?entrances[1]:entrances[0];
   return {z,name:a.secret?'Geheimweg':'Tor',via:true}
 }
 return {...p,name:p.locked&&!a.gem?'Kiesel im Moos':'Kiesel '+(p.i+1)}
}
const cue=(s,target)=>direction(s,target)+' · '+target.name;
export function routeHint(s){
 if(!s.valley)return '';
 const a=status(s),part=raftTarget(s,a);
 const last=s.region.finds[4];
 if(s.secret&&!taken(s,last))return cue(s,pebbleTarget(s,last,a));
 if(part&&s.z>=102&&s.z<=124)return cue(s,part);
 const pebble=nearest(s,s.region.finds.filter(p=>!taken(s,p)));
 const next=pebble&&pebbleTarget(s,pebble,a);
 if(part&&s.z<151&&(!next||Math.abs(part.z-s.z)<Math.abs(next.z-s.z)))return cue(s,part);
 if(!next)return '';
 return cue(s,next)+(next.via?' zum fünften Kiesel':'')
}
export function valleyHint(s){
 if(s.valley.swing!=null)return 'Halte dich an der Ranke fest';
 if(s.valley.dive)return 'Gleich geht es zurück an die Oberfläche';
 const item=point(s),gate=pathChoice(s);
 if(gate&&!s.secret&&!taken(s,s.region.finds[4]))return gate.name+' · Zum fünften Kiesel';
 if(item&&!['dive','board','leave','path'].includes(item.id))return item.hint;
 if(s.valley.climbing)return s.valley.descending?'Weiter halten zum Abstieg':'Am Fels · ↑ hinauf · ↓ hinab';
 if(s.z>164)return routeHint(s)||'Talblick · Alle fünf Bachkiesel gefunden';
 const aim=available(s)[0];
 if(aim&&!['gem','secret'].includes(aim.id))return 'Zwille · '+aim.name;
 if(s.valley.shake>.1)return 'Sammy schüttelt das Wasser ab';
 if(s.z<4&&!tally(s))return 'Folge dem Bach und finde fünf Bachkiesel';
 if(s.z>52&&s.z<63&&taken(s,s.region.finds[2]))return 'Auf dem Stamm die Mitte halten';
 if(s.z>78&&s.z<102&&!status(s).plan&&taken(s,s.region.finds[3]))
   return direction(s,chest)+' · Truhe hinter dem Wasserfall';
 const route=routeHint(s);
 if(route)return route;
 if(s.valley.raft)return 'Lenke das Floß zum anderen Ufer';
 return item?.hint||''
}
function nextPart(s){
 const target=raftTarget(s,status(s));
 if(!target)return 'Dein Floß wartet am Gebirgsbach und am Höhlensee.';
 return cue(s,target)+' bei '+metres(target.z)
}
function entry(s,p,found,target=p){
 const name=p.name+' · '+metres(p.z);
 const route=target.via&&pathChoice(s);
 const line=found?'✓ Gefunden':route?route.name:direction(s,target)+(target.via?' zum '+target.name:'');
 return '<li'+(found?' class="kept"':'')+'><b>'+name+'</b><span>'+line+'</span></li>'
}
const materialList=(s,a)=>'<ul>'+materials.map(p=>entry(s,p,a[p.id])).join('')+'</ul>';
export function journal(s){
 const a=status(s),current=stage(s);
 const found=tally(s),loot=s.region.finds.map((p,i)=>entry(s,{...p,name:'Kiesel '+(i+1)},taken(s,p),pebbleTarget(s,p,a))).join('');
 return '<div class="valleyBook pattern"><div class="toRing"><strong>'+current.name+'</strong><span>'+Math.round(s.z)+' / '+s.region.length+' m</span></div>'+
 '<div class="pathButtons"><button class="viewChoice" data-trip="ring">Zur Eiche</button><button class="viewChoice" data-trip="forest">Zum Wald</button></div>'+
 '<h3>'+(a.built?'Floß gebaut':a.plan?'Bauplan · Floß':'Hinter dem Wasserfall')+'</h3>'+
 '<p>'+nextPart(s)+'</p>'+
 (a.plan&&!a.built?materialList(s,a):'')+
 (a.plan?'<button class="viewChoice" data-raft="open">Bauplan ansehen</button>':'')+
 '<h3>Bachkiesel · '+found+' / 5</h3><ul>'+loot+'</ul>'+
 (!taken(s,s.region.finds[4])?'<p>'+(s.secret?'Bleib auf dem Geheimweg bis zum fünften Kiesel.':a.secret?'Wähle bei 121 oder 137 m den Geheimweg zum fünften Kiesel.':'Öffne bei 121 m am Höhlensee das Tor zum fünften Kiesel.')+'</p>':'')+
 '<h3>Weg durchs Tal</h3><ol>'+sections.map(p=>'<li'+(current.z===p.z?' class="here"':'')+'>'+p.name+'<span>'+p.z+' m</span></li>').join('')+'</ol>'+
 '<p>Am Bach und im See kannst du schwimmen und tauchen. Die Ranke trägt dich über die Schlucht. Am Fels kletterst du mit dem Stick.</p>'+
 '<h3>Zwille · '+a.targets+' / 3 Scheiben</h3><p>'+(s.album.sling?'Lege die Zwille an, sobald das Ziel in Reichweite ist.':'Mit Sammys Zwille kannst du im Tal auch Ziele treffen. Du kannst die Brücke am Hebel öffnen und den Weg ohne Zwille erkunden.')+'</p>'+
 '<ul>'+[['Frucht',a.fruit,11],['Hängebrücke',a.bridge,38],['Verborgener Kiesel',a.gem,92],['Geheimweg',a.secret,121]].map(([name,ok,z])=>entry(s,{name,z},ok)).join('')+'</ul></div>'
}
export function raftCard(s){
 const a=status(s);
 return '<div class="pattern"><canvas width="720" height="286" aria-label="Bauzeichnung für ein Floß aus Treibholz und Ranken"></canvas>'+
 materialList(s,a)+'<p>'+nextPart(s)+'</p><p>Auf dem Floß kannst du den Höhlensee und den Gebirgsbach befahren. Steuere mit dem Stick oder den Pfeiltasten.</p></div>'
}
export function paintRaft(canvas){
 const c=canvas?.getContext('2d');if(!c?.createLinearGradient)return;
 const ink='#613617',grad=(y,h,a,b,d)=>{
   const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,a);g.addColorStop(.52,b);g.addColorStop(1,d);return g
 };
 c.save();c.scale(2,2);
 c.fillStyle=grad(0,143,'#efc581','#ffe9b2','#daa364');c.fillRect(0,0,360,143);
 const line=(x,y,X,Y,col,w=1)=>{c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()};
 for(let j=0;j<360;j+=12){line(j,0,j,143,'#75442122');line(0,j,360,j,'#75442122')}
 c.lineCap='round';c.strokeStyle='#90562788';c.strokeRect(5,5,350,133);
 for(const x of [126,242])line(x-42,80,x+15,31,ink,10);
 for(let i=0;i<6;i++){
   const x=126-i*10+(i%2)*3,y=34+i*11;
   line(x,y,x+153,y+23,ink,17);
   line(x,y,x+153,y+23,'#b87138',14);
   line(x,y-4,x+153,y+19,'#ecb062',3);
   line(x,y+3,x+153,y+26,'#904324',1);
   c.beginPath();c.ellipse(x,y,7,8,.35,0,Math.PI*2);c.fillStyle='#ffcc85';c.fill();c.strokeStyle=ink;c.stroke();
   c.beginPath();c.ellipse(x,y,3,4,.35,0,Math.PI*2);c.strokeStyle='#ae612b';c.stroke();
   for(const at of [22,132]){
     const h=y+at*.15;
     line(x+at+5,h-6,x+at-5,h+6,'#40321b',7);
     line(x+at+5,h-6,x+at-5,h+6,'#829134',4);
     line(x+at+4,h-6,x+at-6,h+6,'#ced96b',1)
   }
 }
 c.setLineDash([3,3]);line(32,42,113,62,ink);line(307,95,246,74,ink);c.setLineDash([]);
 for(const [x,y,t] of [[35,42,'1'],[310,95,'2']]){
   c.fillStyle=ink;c.beginPath();c.arc(x,y,11,0,Math.PI*2);c.fill();c.fillStyle='#fff7c0';c.font='bold 14px DM, sans-serif';c.textAlign='center';c.fillText(t,x,y+5)
 }
 c.restore()
}
// Draw the same course on the small compass and in the full-size field journal.
export function paintValley(c,s,layer='all'){
 if(!c.createLinearGradient)return;
 const mini=layer!=='all',aspect=mini?1:438/342;
 const chart=(z,alt=false)=>[36+648*z/s.region.length,aspect*(181+49*Math.sin(z*.078-.65)+23*Math.sin(z*.16)+(alt?-59*Math.sin(Math.PI*(z-121)/16):0))];
 function ribbon(from,to,w,col,alt=false){
   c.lineWidth=w;c.strokeStyle=col;c.beginPath();
   for(let z=from;z<=to;z+=.5)c.lineTo(...chart(z,alt));
   c.stroke()
 }
 function dot(x,y,r,fill,border='#122d23'){
   c.fillStyle=fill;c.strokeStyle=border;c.lineWidth=4;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();c.stroke()
 }
 c.save();c.lineCap='round';c.lineJoin='round';
 if(layer!=='marker')landscape(c,true,mini);
 // The overview is taller than the compass. Stretch only the surveyed
 // locations and their terrain. Keep numbers, labels and pins round.
 if(!mini)c.scale(1,1/aspect);
 if(layer!=='marker'){
   ribbon(0,168,mini?39:23,'#193d2d7a');ribbon(0,168,mini?33:19,'#573717');
   ribbon(0,168,mini?23:14,'#fff2bc');ribbon(0,168,mini?13:8,'#e3ac60');
   c.setLineDash([5,8]);ribbon(0,168,mini?3:2,'#8e5729');c.setLineDash([]);
   bridge(c,chart(38),chart(52),mini?20:14,10);
   // The vine crosses open space. A dashed arc distinguishes the
   // crossing from the wooden deck and the two walkable paths.
   ribbon(67,75,mini?29:19,'#243830');
   c.setLineDash([6,5]);ribbon(67,75,mini?9:6,'#acdd72');c.setLineDash([]);
   ribbon(121,137,mini?19:13,'#392346',true);
   c.setLineDash([7,6]);ribbon(121,137,mini?11:7,'#ebbbff',true);c.setLineDash([]);
   for(const z of [121,137])dot(...chart(z),mini?10:6,'#efd2ff','#361f44');
   const [u,v]=chart(s.region.length);
   c.beginPath();c.moveTo(u,v);c.lineTo(u,v-41);c.lineWidth=5;c.strokeStyle='#48301e';c.stroke();
   c.beginPath();c.moveTo(u,v-41);c.lineTo(u-31,v-34);c.lineTo(u,v-25);c.closePath();
   c.fillStyle='#ff6235';c.fill();c.lineWidth=2;c.stroke();
   for(const p of s.region.finds){
     const [x,y]=chart(p.z,p.hidden),found=taken(s,p),r=mini?20:15;
     dot(x+1,y+2,r,'#153e37','#2a291e66');
     dot(x,y,r,found?'#1e6440':'#b8fcfe',found?'#f3edc1':'#0a3846');
     if(found){
       c.lineWidth=4;c.strokeStyle='#fffadc';c.beginPath();c.moveTo(x-7,y);c.lineTo(x-1,y+6);c.lineTo(x+8,y-6);c.stroke()
     }else if(!mini){
       c.textAlign='center';c.textBaseline='middle';c.font='700 21px DM,sans-serif';c.fillStyle='#0a3445';
       c.fillText(String(p.i+1),x,y+1)
     }
   }
   for(const p of props)if(visible(s,p)){
     const [x,y]=chart(p.z);
     if(mini||!['bench','chest'].includes(p.id)){
       dot(x,y+25,mini?11:7,p.id==='lever'?'#ffda65':'#f59051');
       continue
     }
     c.save();c.translate(x,y+35);c.fillStyle='#4b2d15';
     if(p.id==='chest'){
       c.beginPath();c.roundRect(-15,-12,30,24,5);c.fill();
       c.fillStyle='#dc7231';c.fillRect(-12,-9,24,6);c.fillRect(-12,0,24,9);
       c.fillStyle='#ffcf57';c.fillRect(-10,-10,3,19);c.fillRect(7,-10,3,19);
       c.fillRect(-3,-4,6,6)
     }else{
       c.fillRect(-12,-5,7,17);c.fillRect(6,-5,7,17);c.fillRect(-16,-11,32,12);
       c.fillStyle='#ffcc75';c.fillRect(-13,-8,26,6);
       c.fillStyle='#bd762c';c.fillRect(-10,1,3,9);c.fillRect(8,1,3,9)
     }
     c.restore()
   }
   if(!mini){
     c.textAlign='center';c.textBaseline='middle';
     for(const [x,y,name] of [[115,273,'Gebirgsbach'],[288,58,'Schlucht'],[410,85,'Wasserfall'],[468,290,'Höhlensee'],[626,62,'Talblick']])
       lettering(c,name,x,y*aspect,'italic 700 24px Fraunces,serif','#123a34',6);
     frame(c,720,438)
   }
 }
 if(layer==='base'){c.restore();return}
 const [x,y]=chart(s.z,s.secret);c.translate(x,y);
 if(heading(s)<0)c.rotate(Math.PI);
 if(mini)c.scale(1.64,1.64);
 dot(0,0,18,'#fffce0','#57351c');
 c.fillStyle='#ff5a19';c.strokeStyle='#62210b';c.lineWidth=3.5;c.beginPath();c.moveTo(23,0);c.lineTo(-12,-12);c.lineTo(-7,0);c.lineTo(-12,12);c.closePath();c.fill();c.stroke();c.restore()
}
