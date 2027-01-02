import {jumpGuide,runGuide} from './jump-guide.js';
import * as Valley from './valley.js';
import {digIcon} from './badges.js';
import * as T from './trail.js';
import {seatOf} from './cabinet.js';
import {signPoint} from './basket.js';
import {project} from './follow.js';
import {track,homeTrack,base,limb,threshold,airPoint} from './forest.js';
import {add,U,distance} from './mesh.js';

const {max,min,abs}=Math;
// All touch coordinates are in CSS pixels. A target that would fall outside
// a narrow phone can have a short leader, with a matching hit box.
export function targets(s,frame,w,h,nearby){
 const list=[];
 const point=p=>project(frame,p,w,h);
 function offer(p,item,label='',r=25,priority=1,pin=false){
   const q=point(p);
   if(!q||q.depth>(item.kind==='nest'?22:16))return;
   const width=label?max(23,label.length*3.8+14):r;
   const x=pin?T.clamp(q.x,width+9,w-width-9):q.x;
   const y=pin?T.clamp(q.y,.223*h,.718*h):q.y;
   if(x<-r||y<-r||x>w+r||y>h+r)return;
   list.push({x,y,px:q.x,py:q.y,rx:width,ry:label?22:r,p,label,item,priority})
 }
 function offerSammy(priority){
   const {origin,y,z,scale}=frame.body;
   const d=distance(frame.hero,frame.eye);
   const r=T.clamp(h*.31*scale/d*(1+1.35*(s.zoom||0)),29,w*(s.portrait?.31:.237)),item={kind:'sammy'};
   offer(frame.hero,item,'',r,priority);
   offer(add(frame.hero,z,.28*scale),item,'',r*.83,priority);
   if(s.poise>.3||s.groom||s.openingPose||frame.room){
     offer(add(add(origin,y,.79*scale),z,.134*scale),item,'',r*.94,priority)
   }
 }
 if(frame.room){
   if(!s.nap&&!s.exhibit&&!s.portrait){
     for(const item of T.collection(s))offer(add(seatOf(item,frame.hearth),U,.097),item,'',25,1)
   }
   if(!s.nap&&!s.exhibit)offerSammy(0);
   return list
 }
 if(s.mode==='digging'||s.mode==='swing'||s.hook||s.transit||s.vault||s.bound)return list;
 if(s.homeRun){
   if(s.valley&&!s.charging&&s.valley.swing==null&&!s.valley.diveTime){
     for(const p of Valley.props){
       if(!Valley.visible(s,p)||abs(p.z-s.z)>5)continue;
       const h=({chest:.39,bench:.62,lever:.9})[p.id]??.11;
       const position=T.groundAt(s.region,p.z,p.x,false,p.h+h);
       const pos=point(position);
       const next=Valley.point(s),id=({chest:'plan',lever:'bridge',bench:'built'})[p.id]||p.id;
       const edge=next?.id===id&&pos&&(pos.x<23||pos.x>w-23);
       offer(position,{kind:'valleyProp',id:p.id},edge?p.name:'',31,10,edge)
     }
     for(const p of Valley.available(s))if(Valley.framed(s,p))
       offer(T.groundAt(s.region,p.z,p.x,false,p.h),{kind:'valleyShot',id:p.id},'',28,9);
   }
   for(const [p,o] of nearby)if(o.kind==='plan')offer(p,o,'',39,9);
   if(!s.charging&&!s.assembly){
     if(!s.region&&!s.ascent&&abs(T.homeGap(s.z,T.basket.z))<4.2){
       const p=homeTrack(T.basket.z,T.basket.x,.39);
       offer(p,T.basket,'',39,9);
       offer(signPoint,T.basket,'',34,9);
       if(!T.byBasket(s))offer(add(p,U,.92),T.basket,'Korb',28,8,true)
     }
     if(!s.region&&!s.ascent&&abs(T.homeGap(s.z,T.bench.z))<4.2){
       const p=homeTrack(T.bench.z,T.bench.x,.46);
       offer(add(p,U,.61),T.bench,s.album.built?'Werkbank':'Bauplatz · '+T.partCount(s)+'/5',39,8,true);
       offer(p,T.bench,'',33,4)
     }
     if(!s.region&&!s.ascent&&abs(T.homeGap(s.z,T.HOME_GATE))<5.4)offer(threshold,{kind:'nest'},'Kobel',32,6);
     offerSammy(7)
   }
   return list
 }
 if(T.high(s)){
   if(s.relay||s.detour)return list;
   const k=T.readyBranch(s),other=T.partner(s.tree);
   const onBranch=k>=0&&s.perch>.75;
   // During the turn the previous tree is still behind the camera. Keep
   // the landing clear and reveal the new set of choices together.
   if(onBranch&&s.impact>.18)return list;
   for(let j=0;j<3;j++){
     if(j<=T.highestLanding(s.tree,k)){
       const p=limb(other,j);
       const label=T.metres(T.branchHeight(other,j)),q=point(p);
       if(onBranch){
         const x=w-42,y=T.bandRow(h,j);
         // Very low limbs are below the field of view. Leave a short
         // downward cue here instead of drawing a line across Sammy.
         const anchored=q&&q.y<h*.71&&q.y>h*.17&&q.x>0&&q.x<w;
         list.push({x,y,px:anchored?q.x:x,py:anchored?q.y:y+(j<k?23:0),
           rx:36,ry:min(29,T.bandSpacing(h)*.495),p,label,item:{kind:'landing',band:j,rail:true},priority:10})
       }else offer(p,{kind:'landing',band:j},label,23,10,true);
       if(q&&q.y<h*.75&&q.y>h*.15&&distance(p,frame.hero)>.8){
         const hero=point(frame.hero);
         if(!hero||Math.hypot(q.x-hero.x,q.y-hero.y)>32)offer(p,{kind:'landing',band:j},'',26,9,false)
       }
     }
     if(j!==k){
       const p=add(base(s.tree),U,T.branchHeight(s.tree,j));
       const q=point(p);
       if(onBranch){
         const x=42,y=h*.32+(2-j)*Math.max(46,h*.095);
         list.push({x,y,px:x,py:y,rx:29,ry:22,p,label:T.metres(T.branchHeight(s.tree,j)),
           item:{kind:'height',band:j},priority:6})
       }else if(q&&(q.y>h*.17&&q.y<h*.76||k>=0&&j===k+1))offer(p,{kind:'height',band:j},T.metres(T.branchHeight(s.tree,j)),23,6,true)
     }
   }
   if(k>=0){
     const down=add(limb(s.tree,k),U,-.81);
     if(onBranch){
       const x=42,y=h*.675;
       list.push({x,y,px:x,py:y,rx:24,ry:22,p:down,label:'↓',item:{kind:'down'},priority:8})
     }else offer(down,{kind:'down'},'↓',22,4,true)
   }
 }else{
   const dir=T.heading(s);
   function digTarget(p,o){
     if(s.intent?.obj===o||s.groom||s.charging)return;
     // Keep a thumb-sized choice above the soil when the body covers it.
     const raised=add(p,U,.233);
     offer(raised,o,'paw',25,8,true);
     offer(p,o,'',29,4)
   }
   for(const [p,o] of nearby){
     if(o.kind==='kit'){
       if((o.z-s.z)*dir>=-1.28&&Math.abs(o.z-s.z)<8.6&&!s.charging&&s.intent?.obj!==o){
         if(o.buried)digTarget(p,o);
         else{offer(add(p,U,.337),o,'Holzscheit',30,8,true);offer(p,o,'',32,5)}
       }
       continue
     }
     if(o.kind==='part'){
       const ahead=(o.z-s.z)*dir;
       if(ahead>=-1.28&&ahead<8.5&&!s.charging&&s.intent?.obj!==o&&T.inForest(s,o)){
         offer(add(p,U,.36),o,'Teil '+(o.id+1),32,8,true);
         offer(p,o,'',29,4)
       }
       continue
     }
     if(o.species==='kingfisher'){
       // Keep him easy to tap between the reeds, behind route choices.
       if(s.mode==='walk'||s.mode==='water')offer(p,o,'',29,2.5);
       continue
     }
     if(T.denTools.includes(o)){
       if(T.reachableTool(s)===o)digTarget(p,o);
       continue
     }
     if(o.kind==='nut'||o.kind==='dig'||o.kind==='curio'){
       if(!T.onPath(s,o)||(o.z-s.z)*dir<-.56||abs(o.z-s.z)>9||s.mode!=='walk')continue;
       if(T.dens.some(d=>s.z<d.z&&o.z>d.z||s.z>d.end&&o.z<d.end))continue;
       if(o.kind==='dig')digTarget(p,o);else offer(p,o,'',o.kind==='curio'?28:22,3)
     }else offer(p,o,'',20,1)
   }
   if(s.bridge&&T.choice(s)===-1&&!s.charging&&!s.groom&&!s.bound){
     const z=Math.max(T.BANK-.75,s.z-3.1);
     offer(track(z,.33,0,.32),{kind:'shore'},'Uferweg',30,5,true)
   }
   if(s.mode==='walk'&&!s.bridge&&!s.charging&&!s.groom){
     for(const d of T.dens){
       const z=dir===1?d.z:d.end,gap=(z-s.z)*dir;
       if(gap<0||gap>8.3)continue;
       const gate={x:0,z,den:d.id};
       offer(track(z,0,0,2.38),{kind:'roof',...gate},'Aufs Dach',32,9,true);
       offer(track(z,0,0,.92),{kind:'door',leap:true,...gate},'Hinein',32,9,true)
     }
     for(const t of T.trees){
       const ahead=(t.z-s.z)*dir;
       if(!T.onPath(s,t)||ahead<-.39||ahead>7.5)continue;
       if(T.dens.some(d=>s.z<=d.z&&t.z>d.z||s.z>=d.end&&t.z<d.end))continue;
       offer(add(base(t),U,1.33),t,'↑',33,5,true);
       for(const y of [.36,.81,1.79,2.32])offer(add(base(t),U,y),t,'',26,2)
     }
     if(T.homeJunction(s)){
       const p=homeTrack(dir*1.71,-.42,.65),q=point(p);
       if(q){
         const x=dir>0?w-59:59,y=h*.344;
         list.push({x,y,px:q.x,py:q.y,rx:46,ry:23,p,label:'Vorplatz',item:{kind:'yard'},priority:2})
       }
     }
     if(s.z>T.LENGTH-15.35||s.z<3.8){
       const screen=point(threshold);
       if(screen&&screen.depth>1&&screen.x>-w*.08&&screen.x<w*1.08){
         offer(add(threshold,U,1.36),{kind:'nest'},'Kobel',32,6,true);
         for(const height of [-.69,0,.68,1.83]){
           offer(add(threshold,U,height),{kind:'nest'},'',T.clamp(h*.5/screen.depth,31,74),5)
         }
       }
     }
     if(T.choice(s)){
       const z=dir>0?T.clamp(s.z+2.3,T.WATER+.9,T.WATER+3.5):T.clamp(s.z-3.1,T.BANK+2,T.MERGE-.8);
       offer(track(z,T.spanX(z),0,.41),{kind:'log'},'Zum Ast',29,5,true)
     }
   }
 }
 if(!s.charging)offerSammy(7);
 // Keep separate buttons while the lens pulls away from a perch.
 const labels=list.filter(o=>o.item.kind==='landing'&&o.label).sort((a,b)=>a.item.band-b.item.band);
 for(let i=1;i<labels.length;i++)labels[i].y=min(labels[i].y,labels[i-1].y-45);
 for(let i=labels.length-1;i>=0;i--)labels[i].y=max(labels[i].y,h*.223+(labels.length-i-1)*45);
 return list.sort((a,b)=>a.priority-b.priority)
}
export function hit(list,x,y){
 let chosen,best=Infinity;
 for(const t of list){
   const dx=(x-t.x)/t.rx,dy=(y-t.y)/t.ry;
   // The outer corners of the fixed rail also belong to the button.
   const d=t.item.rail?max(dx*dx,dy*dy):dx*dx+dy*dy;
   if(d<=1&&d-t.priority<best){best=d-t.priority;chosen=t}
 }
 return chosen
}

// Sample the same world-space parabola as the animation. In a rear view
// the arc is strongly foreshortened. Space the dots in screen pixels and
// leave an opening in front of the ears.
function trajectory(ctx,frame,w,h,s){
 const flying=s.mode==='swing',j=flying?s.toBand:s.aimBand;
 const t=flying?T.clamp((s.elapsed-s.launch)/s.duration,0,1):0;
 if(t>=.83||s.impact>.18)return;
 const start=limb(s.tree,s.band),end=limb(T.partner(s.tree),j);
 const {arc}=T.flightPlan(s.tree,s.band,j);
 const hero=project(frame,frame.hero,w,h),dest=project(frame,end,w,h);
 if(!dest||!hero)return;
 ctx.save();
 const visibility=flying?max(s.sight,T.smooth(s.elapsed/.18))*T.smooth((.83-t)/.33):T.smooth(s.sight*1.6);
 ctx.globalAlpha=visibility;
 if(s.inset>0)runGuide(ctx,project(frame,frame.body.origin,w,h),project(frame,start,w,h));
 ctx.lineWidth=1.6;
 ctx.strokeStyle='#422813aa';ctx.fillStyle='#ffdf86';
 let last=dest;
 for(let i=63;i>=64*t;i--){
   const q=project(frame,airPoint(start,end,arc,i/64),w,h);
   if(!q||Math.hypot(q.x-last.x,q.y-last.y)<11||Math.hypot(q.x-dest.x,q.y-dest.y)<20)continue;
   if(((q.x-hero.x)/(.136*w))**2+((q.y-hero.y+.03*h)/(.145*h))**2<1)continue;
   const phase=s.gentle?0:max(0,1-abs(i/64-((s.time*.89)%1))/.146);
   ctx.beginPath();ctx.arc(q.x,q.y,2+1.4*phase,0,Math.PI*2);ctx.stroke();ctx.fill();last=q
 }
 // Keep the destination registered to the branch while the lens moves.
 // The ring closes on approach, then clears the paws before contact.
 const dx=(dest.x-hero.x)/(.15*w),dy=(dest.y-hero.y)/(.133*h);
 ctx.globalAlpha=visibility*(flying?T.smooth((Math.hypot(dx,dy)-.64)/.48):1);
 const a=18-6*t+(s.gentle?0:1.55*Math.sin(s.time*4.8));
 const aspect=.42+.39*T.clamp((frame.eye[1]-end[1])/dest.depth,0,1);
 ctx.beginPath();ctx.ellipse(dest.x,dest.y,a,a*aspect,0,0,Math.PI*2);
 ctx.lineWidth=5;ctx.stroke();ctx.strokeStyle='#ffdf86';ctx.lineWidth=2.8;ctx.stroke();
 ctx.fillStyle='#ffba2973';ctx.fill();
 ctx.fillStyle='#fff5cd';ctx.beginPath();ctx.arc(dest.x,dest.y,3,0,Math.PI*2);ctx.fill();
 ctx.restore()
}
export function marks(ctx,frame,w,h,items,s){
 ctx.clearRect(0,0,w,h);
 const v=ctx.createRadialGradient(w*.5,h*.44,.17*h,w*.5,h*.42,.65*h);
 v.addColorStop(0,'#00000000');v.addColorStop(1,'#0c180fa6');
 ctx.fillStyle=v;ctx.fillRect(0,0,w,h);
 const preview=s.mode==='top'&&s.aimBand!=null;
 if(preview||s.mode==='swing')trajectory(ctx,frame,w,h,s);
 if(s.charging||s.bound?.aimed||s.vault?.aimed){
   jumpGuide(ctx,s,w,h,(x,z,height)=>{
     const p=s.region?T.groundAt(s.region,z,x,s.secret,height+.04):
       s.homeRun?homeTrack(z,x,height+.022):track(z,x,s.side,height);
     return project(frame,p,w,h)
   })
 }
 ctx.textAlign='center';ctx.textBaseline='middle';
 for(const item of items){
   if(!item.label)continue;
   const {label,x,y,px,py,rx}=item;
   const gold=['landing','roof','dig','hammer','axe','bench','part','basket','yard'].includes(item.item.kind);
   const target=preview&&item.item.kind==='landing'&&item.item.band===s.aimBand;
   if(preview&&!target&&item.item.kind!=='landing')continue;
   const accent=gold?'#ffdb8a':'#abfadd';
   const big=label.length===1;
   ctx.lineWidth=1.5;ctx.strokeStyle=accent;
   if((!preview||target)&&Math.abs(px-x)+Math.abs(py-y)>7){
     ctx.globalAlpha=.68;ctx.beginPath();ctx.moveTo(T.clamp(px,0,w),T.clamp(py,h*.16,h*.82));ctx.lineTo(x,y);ctx.stroke();ctx.globalAlpha=1;
     if(!preview&&item.item.kind==='landing'&&s.perch>.75){
       ctx.beginPath();
       if(Math.abs(x-px)<1){ctx.moveTo(x-3,py-3);ctx.lineTo(x,py);ctx.lineTo(x+3,py-3)}
       else ctx.ellipse(px,py,9,4,0,0,Math.PI*2);
       ctx.stroke()
     }
   }
   if(label==='paw'){digIcon(ctx,x,y);continue}
   // Keep the full touch area while leaving the ring clear on small phones.
   const radius=big?15:target?19:16,width=big?15:preview&&w<360?30:target?rx+2:rx;
   ctx.beginPath();
   if(ctx.roundRect)ctx.roundRect(x-width,y-radius,width*2,radius*2,radius);
   else ctx.rect(x-width,y-radius,width*2,radius*2);
   ctx.fillStyle=target?'#ffde88':gold?'#362712e8':'#0b2b21e8';ctx.fill();ctx.stroke();
   ctx.fillStyle=target?'#311801':accent;ctx.font=big?'700 18px DM,sans-serif':'700 14px DM,sans-serif';
   const tier=item.item.kind==='landing'?item.item.band-s.band:0;
   ctx.fillText((tier<0?'↓ ':tier>0?'↑ ':'')+label,x,y+.8)
 }
}
