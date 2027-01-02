import {landscape,treeHouse,ribbon} from './relief.js';
import {paintValley} from './valley-guide.js';
import {bearing,branchLine,branchMarker,sidePaths,windfallMap,chart,flagMark,waymarks} from './field-map.js';
import {mapTarget,targetLane,targetPoint,paperLane,APPROACH,RETURN} from './trail.js';
import {curios,owns,high,crownPosition,spanX,station,HALF_DECK,routePoint,TAU,FORK,JOIN,LENGTH,WATER,MERGE,OVER,LINKS,boughs,trees,dens,finds} from './trail.js';
import {bend,gaps,taken} from './districts.js';
import {homePoint,homeCentre,HOME_LENGTH,HOME_GATE,exits,parts,inForest,bench,basket,SOURCE,SINK,brookAt} from './trail.js';
const {min,max,PI}=Math,lerp=(a,b,t)=>a+(b-a)*t;
const mapXY=q=>[411+7.61*q.x,171+7.72*q.y];
export function mapView(map){
 let lastMap='',terrainKey='';
 const paint=map.getContext('2d');
 // On a phone, one metre of route is about one CSS pixel. Cache the
 // terrain behind the pointer at that scale. The arrow still follows
 // every quarter metre, lateral move and change of direction.
 // Only composite the two layers when the full-size map is opened.
 const mc=map.ownerDocument?.getElementById('needle')?.getContext('2d')||paint;
 let px=0,py=0;
 const point=(z,side=0,local=0)=>{
   const q=routePoint(z,side*.65,local*.65);
   return mapXY(q)
 };
 // Only the visited length of a trail varies with Sammy's position.
 // Keep the fixed survey and its metre marks across compass repaints.
 function section(from,to,side){
   const steps=Math.ceil((to-from)*4);
   return Array.from({length:steps+1},(_,j)=>{
     const z=lerp(from,to,j/steps);
     return point(z,side===2?0:side,side===2?spanX(z)*.53:0)
   })
 }
 function trail(start,end,side){
   const marks=[];
   for(let z=start+.6;z<end;z+=2.54)marks.push(section(z,min(z+1.12,end),side));
   return {start,end,side,marks,track:section(start,end,side)}
 }
 let survey;
 const terrainLines=new Map();
 // Keep the compiled outlines of the three long roads. Their gold
 // progress and endpoints still come from the live route underneath.
 function ink(points){
   if(typeof Path2D!=='function')return null;
   const path=new Path2D();
   path.moveTo(...points[0]);
   for(let j=1;j<points.length;j++)path.lineTo(...points[j]);
   return path
 }
 function routes(){
   return {
     main:trail(0,LENGTH,-1),fork:trail(FORK,JOIN,1),deck:trail(OVER-HALF_DECK,OVER+HALF_DECK,-1),
     channel:section(WATER,MERGE,2),
     brook:Array.from({length:53},(_,i)=>{
       const z=lerp(SOURCE,SINK,i/52);
       return point(z,0,brookAt(z).x)
     })
   }
 }
 function area(s){
   const r=s.region,bg=[r.id,s.album.gems,s.album.valley].join(':'),key=bg+'-'+[Math.round(s.z*4),s.secret,Math.round(s.x*5),s.pathDir,s.reverse>.5].join('-');
   if(lastMap===key)return;
   lastMap=key;
   if(s.valley){
     if(terrainKey!==bg||mc===paint){
       paintValley(paint,s,'base');terrainKey=bg
     }
     if(mc!==paint)mc.clearRect(0,0,720,342);
     paintValley(mc,s,'marker');return
   }
   const at=(z,secret=false,x=0)=>[37+644*z/r.length,195+bend(r,z,secret)*22+x*14+38*Math.sin(z*.12+r.id)];
   if(terrainKey!==bg||mc===paint){
     paint.clearRect(0,0,720,342);terrainKey=bg;
     if(mc!==paint)mc.clearRect(0,0,720,342);
     const ribbon=(from,to,secret,color,width)=>{
       paint.lineWidth=width;paint.lineCap='round';paint.strokeStyle=color;paint.beginPath();
       for(let z=from;z<=to;z+=.125){
         if(r.id===2&&gaps.some(([a,b])=>z>a&&z<b)){paint.moveTo(...at(z,secret));continue}
         paint.lineTo(...at(z,secret))
       }
       paint.stroke()
     };
     ribbon(0,r.length,false,'#efd59c',36);ribbon(0,r.length,false,'#724c31',24);
     paint.setLineDash([5,19]);ribbon(11,33,true,r.color,10);paint.setLineDash([]);
     for(const g of r.finds){
       const p=at(g.z,g.hidden,g.x);
       paint.fillStyle=taken(s,g)?'#213c2e':r.color;paint.strokeStyle='#ffdf94';paint.lineWidth=5;
       paint.beginPath();paint.arc(...p,14,0,TAU);paint.fill();paint.stroke()
     }
   }
   if(mc!==paint)mc.clearRect(px-35,py-35,70,70);
   [px,py]=at(s.z,s.secret,s.x);mc.save();mc.translate(px,py);
   if(s.reverse>.5)mc.rotate(PI);
   mc.fillStyle='#fffcde';mc.strokeStyle='#09271d';mc.lineWidth=6;
   mc.beginPath();mc.moveTo(24,0);mc.lineTo(-16,-16);mc.lineTo(-9,0);mc.lineTo(-16,16);mc.closePath();mc.fill();mc.stroke();mc.restore()
 }
 function radar(s){
   if(s.region&&s.mode!=='nest'){area(s);return}
   const marker=high(s)?crownPosition(s):s;
   const lane=marker===s&&!s.homeRun?paperLane(s,.53):marker.x;
   const run=s.homeRun||s;
   const pin=s.album?.pin,angle=bearing(s);
   const spur=high(s)&&s.tree?.spur;
   const terrain=[!!s.homeRun,Math.floor(run.z),run.side,high(s)?s.band:0,spur?s.tree.index:-1,
    spur?(s.mode==='swing'?s.toBand:s.aimBand):null,s.visited,s.found.length,s.album?.items,s.album?.tracked,
    s.album?.marker,s.album?.cargo,s.album?.delivered,pin?.z,pin?.side].join('|');
   const key=[terrain,Math.round(marker.z*4),s.bridge,Math.round(lane*4),Math.round(angle*21),s.reverse>.5].join('|');
   if(lastMap===key)return;lastMap=key;
   const changed=terrainKey!==terrain;
   if(changed||mc===paint){drawTerrain(paint,run);terrainKey=terrain}
   if(mc!==paint){
     if(changed)mc.clearRect(0,0,720,342);
     else mc.clearRect(px-48,py-48,96,96)
   }
   const clearing=!s.homeRun&&(marker.z<APPROACH||marker.z>LENGTH-RETURN);
   [px,py]=s.homeRun?mapXY(homePoint(marker.z,lane)):high(s)?branchMarker(s,point):clearing?mapXY(routePoint(marker.z,0,lane)):point(marker.z,s.side,lane);
   mc.save();mc.translate(px,py);
   mc.rotate(angle);
   mc.beginPath();mc.arc(0,0,33,0,TAU);mc.fillStyle='#fffcde';mc.fill();
   mc.lineWidth=7;mc.strokeStyle='#351f13';mc.stroke();
   mc.strokeStyle='#682b17';mc.lineWidth=5;mc.fillStyle='#ff581b';mc.beginPath();
   mc.moveTo(36,0);mc.lineTo(-21,-20);mc.lineTo(-13,0);mc.lineTo(-21,20);mc.closePath();mc.fill();mc.stroke();mc.restore()
 }
 function drawTerrain(mc,s){
   // Same centre line as the view through the forest. Compress the side
   // paths a little to keep both loops legible on a small touch screen.
   function path(from,to,side,color,width){
     if(to<=from)return;
     const key=from+'|'+to+'|'+side;
     let line=terrainLines.get(key);
     if(!line){line=section(from,to,side);terrainLines.set(key,line)}
     ribbon(mc,line,[[width,color]])
   }
   function dot(z,side,r,color,x=0){
     mc.fillStyle=color;mc.beginPath();mc.arc(...point(z,side,x),r,0,TAU);mc.fill()
   }
   function road(route){
     const {start,end,side,marks,track}=route;
     // Keep the gold trace on the same samples as the road. Only the
     // exact ends of each visited interval need a fresh projection.
     function visited(from,to){
       if(to<=from)return;
       const density=(track.length-1)/(end-start);
       mc.strokeStyle='#ffdd66';mc.lineWidth=18;
       mc.beginPath();mc.moveTo(...point(from,side));
       for(let i=Math.floor((from-start)*density)+1;i<(to-start)*density;i++)
         mc.lineTo(...track[i]);
       mc.lineTo(...point(to,side));mc.stroke()
     }
     const pens=[[37,'#081d18'],[28,'#fff2ad'],[14,'#c98645']];
     if(route.path===undefined)route.path=ink(track);
     if(route.path){
       for(const [w,color] of pens){
         mc.lineWidth=w;mc.strokeStyle=color;mc.stroke(route.path)
       }
     }else ribbon(mc,track,pens);
     if(side===1){
       if(s.side>0||s.visited&2)visited(start,min(end,s.z))
     }else{
       visited(start,min(end,s.z,FORK));
       if(s.side<0||s.visited&1)visited(max(start,FORK),min(end,s.z,JOIN));
       visited(max(start,JOIN),min(end,s.z))
     }
     mc.strokeStyle='#fff0bf';mc.lineWidth=3.3;
     if(!route.dashes){
       const path=route.path?new Path2D():mc;
       if(!route.path)mc.beginPath();
       for(const pts of marks){
         path.moveTo(...pts[0]);
         for(let j=1;j<pts.length;j++)path.lineTo(...pts[j])
       }
       if(route.path)route.dashes=path
     }
     if(route.dashes)mc.stroke(route.dashes);else mc.stroke()
   }
   mc.clearRect(0,0,720,342);
   landscape(mc,false,true);
   mc.lineCap='round';
   const {main,fork,deck,channel,brook}=survey??=routes();
   road(main);road(fork);
   // Higher ground turns honey coloured. Cool moss-green marks the dips.
   for(const [a,b,color] of [[48,59,'#e5bf74'],[62,68,'#77c6a5'],[91,102,'#e5bf74'],
      [102,124,'#ffd680'],[124,132,'#e5bf74']]){
     path(station(a),station(b),-1,color,7);if(station(b)<JOIN)path(station(a),station(b),1,color,7)
   }
   ribbon(mc,channel,[[18,'#062622'],[10,'#7ae8f0'],[4,'#279bb4']]);
   ribbon(mc,brook,[[10,'#123536'],[6,'#68d3e2'],[2,'#bdeae4']]);
   for(const z of LINKS){
     for(const [color,w] of [['#101e17',22],['#e5b989',13]]){
       mc.lineCap='round';mc.strokeStyle=color;mc.lineWidth=w;mc.beginPath();
       mc.moveTo(...point(z,-1));mc.lineTo(...point(z,1));mc.stroke()
     }
   }
   // Paint the upper span last so the two traversals can be distinguished.
   road(deck);windfallMap(mc,point);
   for(const t of boughs){
     if(!t.branch){
       const [a,p,q,b]=branchLine(t,high(s)&&!s.tree?.spur?s.band:0,point);
       mc.strokeStyle='#bbea8bb8';mc.lineWidth=3.5;mc.beginPath();
       mc.moveTo(...a);mc.lineTo(...p);mc.lineTo(...q);mc.lineTo(...b);mc.stroke()
     }
   }
   sidePaths(mc,s,point,true);
   for(const t of trees){
     dot(t.z,t.side,11.8,'#103723',t.x);dot(t.z,t.side,8.5,'#8dc073',t.x)
   }
   for(const d of dens)path(d.z,d.end,0,'#83ecce',12);
   for(const o of finds)if(!s.found.includes(o.id)){
     if(o.kind==='dig'){
       mc.save();mc.translate(...point(o.z,o.side));mc.rotate(PI/4);
       mc.fillStyle='#ffae87';mc.fillRect(-6,-6,12,12);mc.restore()
     }else{
       dot(o.z,o.side,6.6,'#543812');dot(o.z,o.side,4.76,'#ffde68')
     }
   }
   if(s.album)for(const o of curios)if(!owns(s,o)){
     dot(o.z,o.side,7.6,'#153734',o.x);dot(o.z,o.side,5.5,'#90e8f9',o.x)
   }
   // Closed paths end in wooden crossbars. The main
   // junction stays open and the dot at the sill marks the way inside.
   const ring=(z,x=0)=>mapXY(homePoint(z,x));
   const stroke=(pts,ink,width)=>{
     mc.strokeStyle=ink;mc.lineWidth=width;mc.lineCap='round';mc.beginPath();
     for(const p of pts)mc.lineTo(...p);
     mc.stroke()
   };
   for(const {z,destination} of exits){
     stroke([ring(z),ring(z,-3.18)],'#d6c6a1',9);
     if(!destination.open){
       const rail=[ring(z-.62,-3.18),ring(z+.62,-3.18)];
       stroke(rail,'#35230e',10);stroke(rail,'#f6bd65',5)
     }else{
       mc.fillStyle=destination.color;mc.beginPath();mc.arc(...ring(z,-3.18),8,0,TAU);mc.fill()
     }
   }
   const loop=Array.from({length:81},(_,i)=>ring(i*HOME_LENGTH/80));
   stroke(loop,'#132315',24);stroke(loop,'#ffde97',19);stroke(loop,'#8e5b29',12);
   const apron=[ring(HOME_GATE),ring(basket.z),ring(0),ring(1.6)];
   stroke(apron,'#ffde97',20);stroke(apron,'#996136',12);
   for(const dir of [-1,1]){
     const gate=[point(dir*(dir<0?RETURN:APPROACH)),point(dir*2),ring(dir*.75)];
     stroke(gate,'#ffde97',13);stroke(gate,'#b67b34',7)
   }
   const [hx,hy]=mapXY(homeCentre);
   treeHouse(mc,hx,hy,1.08);mc.fillStyle='#ffecac';
   mc.beginPath();mc.arc(...ring(HOME_GATE,1.52),5,0,TAU);mc.fill()
   const bay=[-.9,0,.9].map(n=>ring(bench.z+n,-.74));
   stroke(bay,'#25160e',26);stroke(bay,'#ffc777',17);
   const [bx,by]=ring(basket.z,.44);
   mc.beginPath();mc.arc(bx,by,9,0,TAU);mc.fillStyle='#613712';mc.fill();
   mc.fillStyle='#ffde90';mc.fillRect(bx-5,by-1,10,6);
   mc.beginPath();mc.arc(bx,by-1,4,Math.PI,TAU);mc.lineWidth=2;mc.strokeStyle='#ffde90';mc.stroke();
   mc.save();mc.textAlign='center';mc.textBaseline='middle';mc.font='bold 22px DM,sans-serif';
   for(const o of parts)if(inForest(s,o)){
     dot(o.z,o.side,16,'#362419',o.x);dot(o.z,o.side,13.3,'#ffca79',o.x);
     mc.fillStyle='#351909';mc.fillText(String(o.id+1),...point(o.z,o.side,o.x))
   }
   mc.restore();
   const find=targetPoint(s,mapTarget(s));
   if(find){
     const [x,y]=point(find.z,targetLane(find),find.x);
     mc.beginPath();mc.arc(x,y,21,0,TAU);
     mc.strokeStyle='#073834';mc.lineWidth=11;mc.stroke();
     mc.strokeStyle='#86fff6';mc.lineWidth=6;mc.stroke();
     dot(find.z,targetLane(find),10,'#b1fffc',find.x)
   }
   const flag=s.album?.pin;
   if(flag)flagMark(mc,...point(flag.z,flag.side,flag.x),1.25)
 }

 return {radar,chart,waymarks,clear(){lastMap=terrainKey=''}}
}
