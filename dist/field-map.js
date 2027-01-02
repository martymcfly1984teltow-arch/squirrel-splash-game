// The folded chart and the signs share symbols and the trail survey.
// All measurements are from the sign, not from the moving camera.
import * as T from './trail.js';
import {landscape,bridge,treeHouse,lettering,frame,ribbon,trailInk} from './relief.js';
import {findArt} from './sling-art.js';
const {sin,cos,PI,abs,min,max}=Math;
const ink='#47351f',moss='#245735',rust='#a13821',gold='#fac56c',paper='#f7e7b9';
function line(c,points,color,width,fill){
 c.beginPath();c.moveTo(...points[0]);
 for(let j=1;j<points.length;j++)c.lineTo(...points[j]);
 if(fill){c.closePath();c.fillStyle=fill;c.fill()}
 if(width){c.strokeStyle=color;c.lineWidth=width;c.stroke()}
}
function spot(c,x,y,r,color,border,width=2){
 c.beginPath();c.arc(x,y,r,0,T.TAU);c.fillStyle=color;c.fill();
 if(border){c.strokeStyle=border;c.lineWidth=width;c.stroke()}
}
function motif(c,side,x,y,size){
 c.save();c.translate(x,y);c.scale(size/16,size/16);
 if(side<0){
   line(c,[[-8,14],[-4,5],[3,-5],[11,-14]],moss,2.4);
   for(let i=0;i<5;i++){
     const x=-6+3.45*i,y=8-4.39*i,n=1-.12*i;
     for(const sign of [-1,1]){
       c.beginPath();c.moveTo(x,y);
       c.quadraticCurveTo(x+(sign>0?6:-9)*n,y+(sign>0?6:-3)*n,x+(sign>0?14:-4)*n,y+(sign>0?.4:-13)*n);
       c.quadraticCurveTo(x+(sign>0?6:1)*n,y+(sign>0?-4:-5)*n,x,y);
       c.fillStyle=i%2?'#467534':moss;c.fill()
     }
   }
 }else if(side>0){
   line(c,[[-3,0],[-5,12],[0,14],[6,12],[3,0]],ink,1.8,'#fff3cd');
   c.beginPath();c.moveTo(-14,2);c.bezierCurveTo(-10,-19,10,-19,14,2);
   c.quadraticCurveTo(0,6,-14,2);c.fillStyle=rust;c.fill();c.stroke();
   for(const [a,b] of [[-6,-3],[0,-8],[6,-2]])spot(c,a,b,1.9,'#ffecbd')
 }else{
   line(c,[[-13,0],[0,-13],[13,0],[10,0],[10,11],[-10,11],[-10,0]],ink,2.4,'#a9622e');
   c.fillStyle='#ffdc8c';c.fillRect(-3,2,6,9)
 }
 c.restore()
}
// The ramp sits on the low bank. Only the dashed jump reaches the planks.
export function windfallMap(c,point){
 const {start,tip,landing}=T.LOG;
 const path=Array.from({length:10},(_,i)=>{
   const z=start+(tip-start)*i/9;
   return point(z,0,T.logX(z))
 });
 ribbon(c,path,[[10,'#392718'],[7,'#a36331'],[2.2,'#deaf67']]);
 spot(c,...path[0],5.3,'#ffdb95',ink,2);
 ribbon(c,[path.at(-1),point(landing)],[[4,ink,[4,4]],[2,'#ffeb99',[4,4]]])
}
const start=T.OVER-T.HALF_DECK,end=T.OVER+T.HALF_DECK;
export const posts=[
 {z:T.WATER-5,dir:1,x:1.55,to:T.WATER,name:'Teich'},
 {z:T.FORK-4,dir:1,x:-1.64,to:T.FORK,fork:true},
 {z:T.JOIN+2,dir:-1,x:1.67,to:T.JOIN,fork:true},
 {z:82,dir:1,x:-1.61,to:T.JOIN,name:'Waldacht',side:-1},
 {z:82,dir:1,x:1.61,to:T.JOIN,name:'Waldacht',side:1},
 {z:start-5,dir:1,x:1.65,to:start,name:'Holzbrücke'},
 {z:end+5,dir:-1,x:-1.65,to:end,name:'Holzbrücke'},
 {z:T.LENGTH-5,dir:1,x:1.61,to:T.LENGTH,name:'Kobel'},
 {z:3,dir:-1,x:-1.56,to:0,name:'Kobel'}
];
function plank(c,name,metres,side,lean){
 c.save();c.rotate(lean*.035);c.scale(lean,1);
 line(c,[[-91,-18],[-45,-20],[10,-18],[75,-19],[96,0],[74,20],[8,18],[-91,19],[-86,8],[-92,6]],'#3c240e',4,'#da9a56');
 line(c,[[-86,-15],[-52,-17],[70,-16],[89,0]],'#ffda8b',2.4);
 line(c,[[-86,14],[-43,12],[14,14],[72,12],[87,2]],'#995221',1.8);
 for(const x of [-82,69])spot(c,x,0,2.2,'#633715');
 c.scale(lean,1);
 const badge=side!==null;
 if(badge){spot(c,-57,0,14,paper);motif(c,side,-57,0,13)}
 c.fillStyle='#371e0c';c.font='700 21px DM,sans-serif';c.textBaseline='middle';c.textAlign='center';
 c.fillText(name+' '+metres+' m',badge?12:-3,1,badge?103:131);c.restore()
}
export function waymarks(c,s,w,h,project){
 if(s.homeRun||s.region||s.photo||s.bridge||!['walk','fork'].includes(s.mode))return;
 const dir=T.heading(s);
 c.save();c.lineCap='round';c.lineJoin='round';
 for(const t of T.trees){
   const d=(t.z-s.z)*dir;
   if(d<.3||d>10||!T.onPath(s,t))continue;
   const a=project(t.x,t.z-.36*dir,2.05,t.side),b=project(t.x,t.z-.36*dir,1.05,t.side);
   if(!a||!b||a.x<0||a.x>w||a.y<h*.16||a.y>.78*h)continue;
   const r=T.clamp((b.y-a.y)*.177,6,18);
   c.globalAlpha=T.smooth((10-d)/2);
   spot(c,a.x,a.y,r,paper,'#684123',r*.16);
   if(t.side)motif(c,t.side,a.x,a.y,r*.89);
   else line(c,[[a.x-r*.56,a.y+r*.28],[a.x,a.y-r*.42],[a.x+r*.56,a.y+r*.28]],moss,r*.31);
 }
 for(const p of posts){
   const d=(p.z-s.z)*dir;
   if(p.dir!==dir||d<-.25||d>12||p.side&&s.side!==p.side)continue;
   const a=project(p.x,p.z,1.55,p.side||0),b=project(p.x,p.z,0,p.side||0);
   if(!a||!b||a.x<0||a.x>w||a.y<h*.158||a.y>.73*h)continue;
   const scale=min(w/455,.93,max(.37,(b.y-a.y)/173));
   const x=T.clamp(a.x,98*scale,w-98*scale),y=a.y;
   c.save();c.globalAlpha=T.smooth((12-d)/3)*T.smooth((d+.25)/1.4);
   line(c,[[b.x,b.y],[x,y-24*scale]],'#452811',14*scale);
   line(c,[[b.x,b.y-3],[x,y-22*scale]],'#9c6336',8*scale);
   c.translate(x,y);c.scale(scale,scale);
   const length=Math.round(abs(p.to-p.z));
   if(p.fork){
     plank(c,'Farnweg',length,-1,-dir);c.translate(0,44);
     plank(c,'Pilzpfad',length,1,dir)
   }else plank(c,p.name,length,p.name==='Kobel'?0:p.side||null,-Math.sign(p.x)*dir);
   c.restore()
 }
 c.restore()
}
// Fixed ink coordinates keep the clearing tap area and symbols aligned.
const xy=p=>[411+7.61*p.x,208+7.72*p.y];
const point=(z,side=0,x=0)=>xy(T.routePoint(z,side,x));
const points=(a,b,n,fn)=>Array.from({length:n+1},(_,i)=>fn(a+(b-a)*i/n,i));
// The paper survey is immutable. Pan, zoom and album filters change
// the canvas transform and markers, never these two paths or streams.
let survey;
function routes(){
 const trail=(a,b,side)=>points(a,b,Math.ceil((b-a)*2.6),(z,i)=>point(z,side,.099*sin(1.7*i)+.052*cos(i*.75)));
 return {
   main:trail(0,T.LENGTH,-1),fork:trail(T.FORK,T.JOIN,1),
   brook:points(T.SOURCE,T.SINK,84,z=>point(z,0,T.brookAt(z).x)),
   channel:points(T.WATER,T.MERGE,42,z=>point(z,0,.61*T.spanX(z)))
 }
}
// A bookmark belongs to one of the two branches of the eight. Work in
// paper coordinates, then save an ordinary forest station, not pixels.
export function nearestStation(x,y){
 let best=Infinity,flag=null;
 function check(z,side){
   const [u,v]=point(z,side),d=(u-x)**2+(v-y)**2;
   if(d<best||z===T.OVER&&d===best){best=d;flag={z,x:0,side}}
 }
 for(let i=0;i<=Math.ceil(4*T.LENGTH);i++){
   const z=min(T.LENGTH,i/4);
   if(z>T.FORK&&z<T.JOIN){check(z,-1);check(z,1)}
   else check(z,0)
 }
 return flag
}
export function bearing(s){
 if(T.high(s)&&s.tree){
   const a=s.tree,b=T.partner(a);
   const p=point(a.z,a.side,a.x),q=point(b.z,b.side,b.x);
   const turn=s.impact>0?PI*(1-T.smooth((T.SETTLE-s.impact-.081)/(T.SETTLE-.081))):0;
   return Math.atan2(q[1]-p[1],q[0]-p[0])+turn*Math.sign(b.x-a.x)+PI*(s.backing||0)
 }
 const path=s.homeRun?T.homePoint(s.z,s.x):T.routePoint(s.z,s.side,s.x);
 return Math.atan2(path.ty,path.tx)+(s.yaw||0)
}
export function flagMark(c,x,y,scale=1){
 c.save();c.translate(x,y);c.scale(scale,scale);
 spot(c,0,0,6,'#ffe9a8','#382457',3);
 line(c,[[0,-2],[0,-39]],'#fff9e2',8);
 line(c,[[0,-2],[0,-39]],'#382457',4);
 line(c,[[0,-39],[24,-39],[18,-31],[24,-23],[0,-23]],'#382457',2.7,'#994fd4');
 line(c,[[3,-36],[17,-36]],'#efc0ff',2.2);c.restore()
}
// The same little field sketches appear on the parchment, on the
// selected card and alongside their corresponding rows in the list.
export function treasureIcon(c,key,x,y,size){
 if(['log','resin','vine','holder','plan'].includes(key)){
   findArt(c,key,x,y,size,key==='log'?-.48:key==='plan'?-.18:0);
   return
 }
 c.save();c.translate(x,y);c.scale(size/32,size/32);
 c.lineCap=c.lineJoin='round';
 const b='#58341a',light='#fff4c0',brown='#b7642b';
 function oval(x,y,w,h,fill,angle=0,edge=b){
   c.beginPath();c.ellipse(x,y,w,h,angle,0,T.TAU);c.fillStyle=fill;c.fill();
   if(edge){c.strokeStyle=edge;c.lineWidth=1.6;c.stroke()}
 }
 function shape(points,color,edge=b){line(c,points,edge,1.7,color)}
 switch(key){
   case 'hazel':
     shape([[-10,-5],[-13,-11],[-6,-9],[-6,-14],[0,-10],[5,-14],[5,-9],[12,-12],[9,-4]],'#7c9a32','#415721');
     shape([[-10,-6],[0,-8],[9,-6],[10,2],[6,9],[0,13],[-7,9],[-11,3]],brown);
     oval(-3,-.4,4,6,'#efaa56',.27,null);oval(-6,-3,1.3,2.4,light,.36,null);break;
   case 'walnut':
     oval(-3,0,8,11,'#dd9b47',.24);oval(3,0,8,11,'#efbf71',-.24);
     line(c,[[0,-11],[-2,-5],[1,-1],[-2,5],[0,11]],b,2.3);
     for(const i of [-1,1])line(c,[[4*i,-6],[7*i,-3],[4*i,2],[6*i,5]],'#a15222',1.8);
     break;
   case 'amber':
     shape([[-13,2],[-8,-9],[2,-13],[11,-6],[12,3],[6,11],[-5,12]],'#dc5d13');
     shape([[-9,-1],[-6,-7],[2,-10],[8,-4],[7,4],[0,9],[-8,6]],'#ffac13','#f38616');
     line(c,[[-8,-2],[-5,-7],[1,-9]],light,3);
     line(c,[[2,-3],[5,0],[1,1],[2,4],[-3,2]],brown,2);break;
   case 'morel':
     shape([[-3,0],[4,0],[6,11],[1,14],[-5,11]],light);
     oval(0,-4,8.5,10,'#e69a42');
     for(const [a,d] of [[-3,-8],[3,-8],[0,-3],[-5,-2],[5,-2],[-3,2],[3,2]])oval(a,d,1.5,2.2,b,0,null);
     break;
   case 'wood':
     c.rotate(.65);shape([[-5,-11],[5,-11],[5,10],[0,13],[-5,10]],'#fff5d5');
     oval(0,-11,5,2.6,'#deb980');
     for(const k of [-1,1])for(const a of [-4,3])line(c,[[k*5,a+k],[k,a+k+.5]],b,1.6);
     break;
   case 'feather':
     shape([[-8,8],[-9,-1],[-5,-8],[3,-12],[12,-13],[10,-5],[3,-3],[8,-3],[6,2],[-2,7]],'#1e98ae','#08455a');
     shape([[-7,5],[-6,-2],[-2,-7],[7,-10]],'#83fff4','#83fff4');
     line(c,[[-12,13],[-5,4],[8,-9]],'#123f51',2.2);break;
   case 'crystal':
     shape([[-9,-4],[1,-14],[9,-6],[6,10],[-3,13],[-9,9]],'#50b6ca','#185470');
     shape([[-8,-4],[1,-13],[-2,-3],[-3,11],[-8,8]],'#ccfff7','#e8fffe');
     line(c,[[-2,-3],[8,-6],[4,8]],'#187598',1.6);
     line(c,[[1,-11],[6,-6]],'#e5fffe',2.5);break;
   case 'cap':
     shape([[-3,-2],[4,-2],[2,8],[6,12],[-4,12]],'#e8c5ed','#6a3961');
     oval(0,-4,12,6,'#884bb2',-.24,'#572a66');
     oval(-1,-6,9,3.8,'#df9ae8',-.24,null);oval(1,-6,4,1.9,'#773d91',-.24,null);break;
   case 'cone':
     c.rotate(.36);
     for(let j=0;j<4;j++)for(let i=0;i<j%2+2;i++){
       const a=(i-.5-(j%2)*.5)*7,d=-10+6*j;
       shape([[a-4,d],[a,d-4],[a+4,d],[a,d+6]],j%2?brown:'#e9a458')
     }
     break;
   case 'drift':
     shape([[-13,7],[-6,0],[-7,-9],[-3,-6],[-1,-2],[9,-10],[14,-7],[5,1],[2,2],[9,4],[5,7],[-3,6],[-10,12]],'#c68143');
     line(c,[[-9,7],[0,1],[9,-6]],light,2.2);break;
 }
 c.restore()
}
// Both maps share the crossing frame. Draw the solid branches out to
// their actual take-off pads and reserve the dashes for the open gap.
function tip(t,k,a,b){
 const {along,side}=t.stations[k],x=(b[0]-a[0])/t.chord,y=(b[1]-a[1])/t.chord;
 return [a[0]+x*along-y*side,a[1]+y*along+x*side]
}
export function branchLine(t,k,project,target=k){
 const u=T.partner(t),a=project(t.z,t.side,t.x),b=project(u.z,u.side,u.x);
 return [a,tip(t,k,a,b),tip(u,target,b,a),b]
}
// Trace both approaches separately. Only the gap is dashed. The same
// geometry and selected level are used for the pocket map and the chart.
export function sidePaths(c,s,project,mini=false){
 const active=T.high(s)&&s.tree?.spur;
 const lines=T.spurs.filter(t=>!(t.index%2)).map(t=>{
   const chosen=active&&Math.floor(t.index/2)===Math.floor(s.tree.index/2);
   const k=chosen?s.band:1;
   const j=chosen?(s.mode==='swing'?s.toBand:s.aimBand??k):k;
   return branchLine(chosen?s.tree:t,k,project,j)
 });
 c.strokeStyle=mini?'#75f7df':'#086662';c.lineWidth=mini?3.5:4.7;c.beginPath();
 for(const [a,p,q,b] of lines){
   c.moveTo(...a);c.lineTo(...p);c.moveTo(...q);c.lineTo(...b)
 }
 c.stroke();c.setLineDash([3,5]);c.beginPath();
 for(const [,p,q] of lines){c.moveTo(...p);c.lineTo(...q)}
 c.stroke();c.setLineDash([])
}
export function branchMarker(s,project){
 const t=s.tree,k=s.band,swing=s.mode==='swing';
 const [a,p,q]=branchLine(t,k,project,swing?s.toBand:k);
 const v=T.smooth(s.perch),reach=v*(1-(s.inset||0)/t.reach[k]);
 // Rotate the scaled branch vector a quarter turn to obtain the local
 // lateral direction on either map, at the same scale as the pad.
 const bend=v*T.branchCurve(t,k,s.inset)/T.branchProfile(t,k).length;
 const offset=[(a[1]-p[1])*bend,(p[0]-a[0])*bend];
 const air=swing?T.clamp((s.elapsed-s.launch)/s.duration,0,1):0;
 return a.map((x,i)=>(x+(p[i]-x)*reach+offset[i])*(1-air)+q[i]*air)
}
// Distances here are in the original 720 × 438 ink coordinates. A
// leader joins displaced numbers back to the exact surveyed position.
function pinLayout(page,sammy,flag){
 const placed=[];
 const reserved=[[22,24,237,67],[453,22,619,56],[164,186,329,258],
   [336,105,477,147],[468,187,634,222],[35,287,145,320],[252,337,337,370]];
 for(const row of page.all){
   const o=row.item;
   const at=point(o.z,T.targetLane(o),o.x);
   if(o.kind==='gold'){
     const t=T.partner(o),p=point(t.z,t.side,t.x);
     at[0]=(at[0]+p[0])/2;at[1]=(at[1]+p[1])/2
   }
   let best=Infinity,location;
   const gap=o.kind==='curio'||o.kind==='kit'?61:44;
   for(let d=0;d<151&&d<best;d+=8)for(let i=0;i<(d?24:1);i++){
     const a=i*PI/12,x=at[0]+d*sin(a),y=at[1]+d*cos(a);
     if(x<38||x>682||y<38||y>(gap===61?347:354))continue;
     if(Math.hypot(sammy[0]-x,sammy[1]-y)<(gap===61?53:46))continue;
     if(placed.some(p=>Math.hypot(p.x-x,p.y-y)<(o.kind==='kit'&&p.row.item.kind!=='kit'?50:gap)))continue;
     const crowded=reserved.some(([l,t,r,b])=>x>l-16&&x<r+16&&y>t-16&&y<b+16);
     const byFlag=flag&&Math.hypot(x-flag[0]-8,y-flag[1]+24)<53;
     const cost=d+(crowded?86:0)+(byFlag?150:0);
     if(cost<best){best=cost;location={x,y}}
   }
   placed.push({...location,at,row})
 }
 return placed.filter(p=>page.rows.includes(p.row))
}
function markers(c,page,sammy,flag){
 const pins=pinLayout(page,sammy,flag);
 for(const {x,y,at} of pins)if(Math.hypot(x-at[0],y-at[1])>9){
   line(c,[at,[x,y]],paper,6);line(c,[at,[x,y]],ink,2.7);spot(c,...at,4,ink)
 }
 for(const {x,y,row} of pins){
   const selected=row===page.selected;
   const color=row.done?'#43613c':selected?'#923018':'#124e4a';
   const sketch=row.item.kind==='curio'||row.item.kind==='kit';
   if(selected)spot(c,x,y,sketch?28:23,'#ffe79d',ink,2.5);
   if(sketch){
     spot(c,x,y,22,'#fff2cf',color,4);
     treasureIcon(c,row.item.key,x,y,38);
     spot(c,x+17,y+14,13.4,color,'#fff2c7',1.8);
     c.font='700 20px DM,sans-serif';c.fillStyle='#fffae5';c.fillText(String(row.number),x+17,y+15)
   }else{
     spot(c,x,y,18,color,'#fff2c7',2);
     c.font='700 23px DM,sans-serif';c.fillStyle='#fffae5';c.fillText(String(row.number),x,y+1)
   }
   if(row.done){
     spot(c,x+12,y-13,8.6,'#edffd2',moss,2);
     line(c,[[x+8,y-13],[x+11,y-10],[x+16,y-16]],moss,2.8)
   }
   if(row.active)spot(c,x-12,y-13,6,'#69fffa','#155153',2)
 }
 return pins
}
export function chart(c,s,page,view){
 c.save();c.scale(c.canvas.width/720,c.canvas.height/438);
 if(view?.k>1){
   c.translate(360,219);c.scale(view.k,view.k);c.translate(-view.x,-view.y)
 }
 c.lineJoin=c.lineCap='round';c.textAlign='center';c.textBaseline='middle';
 landscape(c);
 const label=(title,x,y,size=23,fill=ink)=>{
   lettering(c,title,x,y,'italic 700 '+size+'px Fraunces,serif',fill,size>25?7:5)
 };
 const {main,fork,brook,channel}=survey??=routes();
 trailInk(c,main);trailInk(c,fork);
 for(const [course,w] of [[brook,7],[channel,10]]){
   ribbon(c,course,[[w+4,'#174f58'],[w,'#8de6ca'],[w-3,'#309fae'],[1.65,'#b3efddaf',[7,9,2,16]]]);
   c.beginPath();
   for(let i=4;i<course.length-1;i+=6){
     const [x,y]=course[i];
     const shift=1.5*sin(i);
     c.moveTo(x-3+shift,y-.9);c.lineTo(x+shift,y+.8);c.lineTo(x+2+shift,y-.5)
   }
   c.strokeStyle='#dffff5e6';c.lineWidth=1.35;c.stroke()
 }
 for(const z of T.LINKS)bridge(c,point(z,-1),point(z,1),10,10);
 for(const d of T.dens)ribbon(c,points(d.z,d.end,18,z=>point(z)),[[14,ink],[10,'#649d84']]);
 // The long wooden bridge crosses the lower footpath. The trees mark
 // the ends of the deck, never an intermediate crossing of the eight.
 bridge(c,point(start),point(end),22,20);
 windfallMap(c,point);
 const lines=T.boughs.filter(t=>!t.branch).map(t=>branchLine(t,T.high(s)&&!s.tree?.spur?s.band:0,point));
 c.strokeStyle=moss;c.lineWidth=4.2;c.beginPath();
 for(const [a,p,q,b] of lines){
   c.moveTo(...a);c.lineTo(...p);c.moveTo(...q);c.lineTo(...b)
 }
 c.stroke();c.setLineDash([5,6]);c.lineWidth=3.8;c.beginPath();
 for(const [,p,q] of lines){c.moveTo(...p);c.lineTo(...q)}
 c.stroke();c.setLineDash([]);
 sidePaths(c,s,point);
 for(const t of T.trees){
   const p=point(t.z,t.side,t.x);
   spot(c,...p,8.5,'#4e8b3c','#193f28',2.8);spot(c,p[0]-1.5,p[1]-2,4.4,'#a8cd4d')
 }
 const ring=z=>xy(T.homePoint(z));
 ribbon(c,points(0,T.HOME_LENGTH,76,ring),[[17,ink],[13,gold],[2,'#ac6b32',[4,7]]]);
 for(const end of [-T.RETURN,T.APPROACH]){
   const mouth=[point(end),point(end*.5),ring(end*.32)];
   ribbon(c,mouth,[[13,gold],[2,'#ac6b32',[4,7]]])
 }
 for(const o of T.exits){
   line(c,[ring(o.z),xy(T.homePoint(o.z,-2.16))],ink,5);
   if(o.destination.open)spot(c,...xy(T.homePoint(o.z,-2.16)),7,o.destination.color,ink,2);
   else line(c,[-.72,.72].map(v=>xy(T.homePoint(o.z+v,-2.16))),rust,5)
 }
 treeHouse(c,...xy(T.homeCentre),1.14);
 const run=s.homeRun||s;
 const interactive=page&&page.group!==4;
 if(!interactive){
   for(const o of T.finds)if(!run.found.includes(o.id)&&o.kind!=='gold'){
     const [x,y]=point(o.z,o.side,o.x);
     if(o.kind==='dig')line(c,[[x,y-6],[x+6,y],[x,y+6],[x-6,y]],ink,2,'#d56d44');
     else spot(c,x,y,4.6,gold,ink)
   }
   for(const o of T.curios)if(!T.owns(s,o))spot(c,...point(o.z,o.side,o.x),6,'#91e7e5','#184649');
   for(const part of T.parts)if(T.inForest(s,part)){
     const [x,y]=point(part.z,part.side,part.x);
     spot(c,x,y,12,'#fcce78',ink);c.fillStyle=ink;c.font='bold 19px DM,sans-serif';c.fillText(String(part.id+1),x,y)
   }
   const tracked=T.targetPoint(run,T.mapTarget(s));
   if(tracked)spot(c,...point(tracked.z,T.targetLane(tracked),tracked.x),14,'#0000','#117983',4);
 }
 label('Wilde Pfade',137,49,35,'#193d2d');
 label('Teich',295,354,24,'#124355');
 label('Holzbrücke',411,120,22);
 label('16 m',410,145,21);
 label('Kobel',89,304);
 for(const [side,name,x,y] of [[-1,'Farnweg',532,43],[1,'Pilzpfad',544,206]]){
   motif(c,side,x-48,y,19);label(name,x+23,y+1,24,side>0?rust:moss)
 }
 line(c,[[176,222],[198,199],[319,198],[315,245],[197,246]],ink,3,'#f3bc6b');
 label('Vorplatz',252,223,25);
 const p=s.homeRun?xy(T.homePoint(s.z,s.x)):T.high(s)?branchMarker(s,point):
   point(s.z,s.side,T.paperLane(s,.61));
 const mark=s.album?.pin,flag=mark&&point(mark.z,mark.side,mark.x);
 const pins=interactive?markers(c,page,p,flag):[];
 if(flag)flagMark(c,...flag);
 c.save();c.translate(...p);c.rotate(bearing(s));
 spot(c,0,0,16,'#fff9de',ink,2.6);
 const arrow=[[23,0],[-9,-10],[-5,0],[-9,10],[23,0]];
 line(c,arrow,'#fff6d5',6);line(c,arrow,'#8e2513',2,'#ee5524');c.restore();
 c.fillStyle='#ffedbeed';c.fillRect(0,378,720,60);
 line(c,[[8,379],[712,379]],'#76552f',2.2);
 const legend=interactive?[[44,'#cc4820','Sammy'],[191,'#124e4a','Offen'],[322,'#923018','Auswahl'],[503,'#43613c','Gefunden']]:
  [[45,'#cc4820','Sammy'],[195,'#507439','Kletterbaum'],[422,'#91e7e5','Schatz'],[563,gold,'Eichel']];
 for(const [x,color,title] of legend){
   spot(c,x,399,7,color,ink);c.font='700 22px DM,sans-serif';c.fillStyle=ink;c.textAlign='left';c.fillText(title,x+15,400)
 }
 frame(c,720,438);c.restore();return pins
}
