// Map art in surveyed paper coordinates. The terrain is independent of
// the game clock, route markers and zoom. Keep only the last landscape
// for each size. Text, roads and interactive symbols stay vector sharp.
const {sin,cos,PI}=Math,turn=PI*2;
const cache=new Map();
const paper='#fff0c8',ink='#352d20';
function random(seed){
 return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}
function path(c,p,pen,w,fill){
 c.beginPath();c.moveTo(...p[0]);
 for(let i=1;i<p.length;i++)c.lineTo(...p[i]);
 if(fill){c.closePath();c.fillStyle=fill;c.fill()}
 if(pen){c.strokeStyle=pen;c.lineWidth=w;c.stroke()}
}
function oval(c,x,y,rx,ry,col,angle=0){
 c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,angle,0,turn);c.fill()
}
function gradient(c,y,h,cols){
 const g=c.createLinearGradient(0,y,0,y+h);
 cols.forEach((v,i)=>g.addColorStop(i/(cols.length-1),v));
 return g
}
function symbol(c,x,y,k){
 c.save();c.transform(k,0,0,k,x,y);c.lineJoin=c.lineCap='round'
}
function pine(c,x,y,h,sun){
 const w=h*.29;
 oval(c,x+w*.52,y,w*1.35,h*.093,'#1c462f59',.17);
 path(c,[[x,y],[x,y-h*.51]],'#513d25',h*.075);
 for(let i=0;i<3;i++){
   const Y=y-h*(.15+.23*i),a=w*(1-.18*i),tip=y-h*(.62+.19*i);
   path(c,[[x-a,Y],[x-a*.5,Y-h*.22],[x,tip],[x+a*.75,Y-h*.1],[x+a,Y+1],[x,Y+2]],'#234739b8',.8,'#214c3a');
   path(c,[[x-a,Y-1],[x,tip],[x+a*.27,Y-1],[x-a*.28,Y-h*.08]],null,0,sun?'#77a149':'#458155');
   path(c,[[x-a*.63,Y-h*.11],[x,tip],[x-a*.18,Y-h*.14]],null,0,sun?'#c3d767':'#85b467')
 }
}
const crowns=[['#235339','#487f40','#83ad4d','#bbcf66'],['#535c2a','#879432','#bbbf40','#e6d567'],['#814223','#bc5d23','#e29332','#ffce63']];
function crown(c,x,y,w,palette){
 const [shade,leaf,light,top]=palette;
 for(const [dx,dy,r] of [[-.58,.12,.43],[.38,.1,.59],[-.11,.15,.55],[.66,.03,.35],[-.14,-.3,.6]]){
   const X=x+w*dx,Y=y+w*dy,R=r*w;
   oval(c,X,Y,R*1.035,R,shade);
   oval(c,X-R*.1,Y-R*.18,R*.93,R*.86,leaf);
   oval(c,X-R*.27,Y-R*.38,R*.75,R*.63,light);
   oval(c,X-R*.46,Y-R*.6,R*.41,R*.32,top);
 }
}
function wood(c,rand,x,y,w,h,n,size){
 const pts=[];
 for(let i=0;i<n;i++){
   const a=turn*rand(),r=Math.sqrt(rand());
   pts.push([x+r*w*cos(a),y+r*h*sin(a),size*(.6+.7*rand())])
 }
 // Paint cast shadows together so they stay behind the neighbouring trunks.
 for(const [X,Y,H] of pts)oval(c,X+H*.27,Y+H*.1,H*.48,H*.119,'#1c493d3a',.32);
 for(const [X,Y,H] of pts.sort((a,b)=>a[1]-b[1])){
   if(rand()<.68)pine(c,X,Y,H,rand()>.42);
   else{
     oval(c,X+H*.12,Y,H*.47,H*.13,'#24402f55');
     path(c,[[X,Y],[X,Y-H*.43]],'#774727',H*.09);
     crown(c,X,Y-H*.43,H*.39,crowns[rand()<.67?0:rand()<.52?1:2])
   }
 }
}
// The rim, shadow and light shelf give each hill and lake an irregular edge.
function shelf(c,x,y,w,h,spin,cols,seed){
 const p=[];
 for(let j=0;j<88;j++){
   const a=turn*j/88,t=1+.088*sin(a*3+seed)+.057*sin(a*6-1.6*seed)+.032*sin(a*11);
   const u=w*t*cos(a),v=h*t*sin(a);
   p.push([u*cos(spin)-v*sin(spin),v*cos(spin)+u*sin(spin)])
 }
 for(const [k,lift,col] of cols)path(c,p.map(([u,v])=>[x+u*k,y+v*k+lift]),null,0,col);
 return p
}
function hill(c,x,y,w,h,spin,seed,meadow=false){
 const slope=c.createLinearGradient(x-w*.55,y-h,x+w*.42,y+h);
 slope.addColorStop(0,meadow?'#ecd88c':'#d7d777');
 slope.addColorStop(.52,meadow?'#d9d379':'#abc165');
 slope.addColorStop(1,meadow?'#aec36b':'#739f60');
 const edge=shelf(c,x,y,w,h,spin,[[1.03,8,'#31543e52'],[1,5,'#708548'],[1,2,'#a8a454'],[1,0,'#e9df87'],[.975,0,slope]],seed);
 // Short contour lines follow the same irregular ridge as the colour wash.
 for(const [k,start,end,col] of [[.9,37,63,'#fff8b868'],[.82,5,28,'#55693640'],[.76,9,24,'#55693632']]){
   path(c,edge.slice(start,end).map(([u,v])=>[x+k*u,y+k*v]),col,1.2)
 }
}
function grassland(c,seed,height){
 const rand=random(seed);
 for(let i=0;i<175;i++){
   const x=rand()*720,y=rand()*height,h=1.6+rand()*2.9;
   path(c,[[x-h,y-h*.7],[x,y],[x+1,y-h],[x+1.4,y],[x+h,y-h*.6]],'#5a783957',1);
   if(i%4===0){
     oval(c,x+3,y-h,1.85,1.5,'#fff4bf');
     oval(c,x-2,y-h+1,1.6,1.3,'#ffe05c')
   }
 }
}
function pond(c,x,y,w,h,spin,seed,mini){
 const extent=h+w*Math.abs(sin(spin))*.53;
 const water=gradient(c,y-extent,2*extent,['#164f59','#137483','#239da8','#57d3ca','#b3eed3']);
 const edge=shelf(c,x,y,w,h,spin,[[1.14,3,'#536f42'],[1.1,1,'#97af55'],[1.045,0,'#efd496'],[1,0,'#225c5d'],[.97,1,'#9ce8c8'],[.91,.7,water]],seed);
 if(mini)return;
 // The last closed contour is the waterline. Clip the inverted pine
 // silhouettes, wind ripples and white glints to this exact shoreline.
 c.save();c.clip();
 const rand=random(seed);
 for(let i=47;i<86;i+=2){
   const [u,v]=edge[i],X=x+.91*u,Y=y+.91*v,L=h*(.24+rand()*.63),r=w*.066;
   path(c,[[X-r,Y-6],[X+r,Y-6],[X+r*.6,Y+L*.52],[X+r*.2,Y+L*.48],
     [X+1,Y+L],[X-r*.6,Y+L*.66],[X-r*.29,Y+L*.62]],null,0,'#0e454f69')
 }
 for(let i=0;i<46;i++){
   const u=.95*w*(2*rand()-1),v=.85*h*(2*rand()-1);
   const X=x+u*cos(spin)-v*sin(spin),Y=y+u*sin(spin)+v*cos(spin);
   const l=2+rand()*w*.11;
   path(c,[[X-l,Y],[X,Y-.7],[X+l*.6,Y]],i%4?'#d3fff494':'#17576566',i%5?1:1.75)
 }
 c.restore();
 if(h<20)return;
 for(const i of [6,12,31,37]){
   const [u,v]=edge[i],X=x+u*1.04,Y=y+v*1.04;
   oval(c,X,Y,5,2.1,'#345751');
   oval(c,X-1,Y-1.6,4.2,2.1,'#bcb68d');
   path(c,[[X+2,Y-7],[X+4,Y],[X+5,Y-10],[X+5,Y],[X+9,Y-6]],'#456d35',1.45)
 }
}
function peak(c,x,y,w,h){
 const lean=.168*sin(x*1.72),rise=1+.1*cos(x*.27);
 const outline=[[-1,0],[-.7,-.26],[-.48,-.38],[-.34,-.6],[-.19,-.67],[-.14,-.82],[-.09,-.84],[0,-1],[.12,-.91],[.17,-.76],[.22,-.74],[.33,-.55],[.43,-.51],[.72,-.16],[1,0],[.5,.045],[.1,.02],[-.32,.08]];
 // Give every summit its own inclination, keeping snow, scree and
 // facets registered to the same mountain face.
 const rock=(p,col,edge)=>path(c,p.map(([u,v])=>[x+(u-lean*v)*w,y+v*h*rise]),edge,.8,col);
 oval(c,x+w*.15,y+h*.03,w,.15*h,'#1d3f3d52',.06);
 rock(outline,gradient(c,y-h,h,['#9bb2ab','#446863','#254f49']),'#294b43');
 rock([[-1,0],[-.7,-.26],[-.48,-.38],[-.34,-.6],[-.19,-.67],[0,-1],[.08,-.63],[-.16,-.16],[-.41,-.04]],'#b2b58a');
 rock([[-.62,-.13],[-.29,-.58],[-.2,-.63],[0,-1],[-.12,-.49],[-.36,-.31]],'#e0cd98');
 rock([[-.27,.05],[0,-.52],[.08,-.43],[.18,-.21],[.26,0]],'#758c71');
 rock([[0,-1],[.33,-.55],[.42,-.45],[.28,-.48],[.34,-.3],[.08,-.59]],'#819480');
 rock([[-.95,-.01],[-.37,-.35],[-.5,-.17],[-.21,-.26],[-.43,-.04]],'#798e69');
 rock([[-.34,-.6],[-.48,-.38],[-.76,-.22],[-.5,-.43]],'#fbdda0');
 rock([[.06,-.6],[.26,-.32],[.55,-.07],[.33,-.17],[.17,-.22]],'#c5cea081');
 rock([[-.34,-.6],[-.19,-.67],[-.14,-.82],[-.09,-.84],[0,-1],[.12,-.91],[.17,-.76],[.22,-.74],[.28,-.62],[.1,-.74],[.11,-.61],[-.01,-.75],[-.17,-.55],[-.15,-.68]],'#fff4d4');
 rock([[0,-1],[.12,-.91],[.17,-.76],[.22,-.74],[.28,-.62],[.1,-.74],[.11,-.61],[-.01,-.75]],'#c3e1da');
 rock([[.07,-.57],[.12,-.54],[.16,-.44],[.12,-.49],[.09,-.48]],'#d2ded0');
 rock([[.39,-.49],[.43,-.51],[.61,-.3],[.49,-.38],[.53,-.26],[.44,-.38]],'#92aa92');
 rock([[-.08,-.42],[-.02,-.48],[-.1,-.25],[-.18,-.21]],'#ffefbb88');
 rock([[-.79,-.08],[-.61,-.19],[-.35,-.1],[.06,-.15],[.31,-.07],[.59,-.13],[.93,-.02],[.52,.04],[.06,.02],[-.32,.08]],'#34684e6b');
 for(let i=0;i<6;i++){
   const u=.11*i,v=.08*i;
   rock([[u,-.64+v],[u+.18,-.33+v*.63],[u+.12,-.37+v*.63]],'#284d484a')
 }
}
// A trail has several translucent edges. Reuse one path for all of
// them so each station is projected only once, also when zooming.
export function ribbon(c,points,pens){
 c.beginPath();c.moveTo(...points[0]);
 for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
 for(const [w,col,dash] of pens){
   c.lineWidth=w;c.strokeStyle=col;
   if(dash)c.setLineDash(dash);
   c.stroke();
   if(dash)c.setLineDash([])
 }
}
export function trailInk(c,points,mini=false){
 ribbon(c,points,mini?[[39,'#193d2d7a'],[33,'#573717'],[23,'#fff2bc'],[13,'#e3ac60'],[3,'#8e5729',[5,8]]]:
  [[24,'#1b372d5c'],[19,'#66431e'],[15,'#fff0b6'],[10,'#edc278'],[2.1,'#915929',[5,8]]])
}
export function bridge(c,a,b,width,n){
 const l=Math.hypot(b[1]-a[1],b[0]-a[0]),r=width/2;
 c.save();c.translate(...a);c.rotate(Math.atan2(b[1]-a[1],b[0]-a[0]));
 c.fillStyle='#21332466';c.fillRect(4,-r+3,l,width+5);
 c.fillStyle='#492d19';c.fillRect(-2,-r-2,l+4,width+4);
 for(let i=0;i<n;i++){
   const x=i*l/n;
   c.fillStyle=['#d99449','#ebb667','#d89339','#e1a156'][i%4];
   c.fillRect(x,-r,l/n-1.15,width);
   c.fillStyle='#ffd185';c.fillRect(x,-r,1.15,width);
   if(r>6){
     const u=x+l/n*.42;
     path(c,[[u,-r+1],[u+.78,2*sin(i)],[u-.44,r-1]],'#7c381781',.9);
     if(i%3===0)oval(c,u,r*.46,.86,1.75,'#7f421cc2')
   }
 }
 for(const d of [-1,1]){
   const y=d*r;
   path(c,[[0,y],[l,y]],'#533317',4);path(c,[[0,y-1],[l,y-1]],'#f6c47b',1.6);
   for(let j=0;j<=4;j++){
     oval(c,l*j/4,y,2.7,2.7,'#442d19');oval(c,l*j/4-.4,y-.6,1.25,1.25,'#ffc177')
   }
 }
 c.restore()
}
export function treeHouse(c,x,y,k){
 symbol(c,x,y,k);
 oval(c,3,14,24,7,'#392b1744');
 path(c,[[-21,16],[-11,10],[-8,-7],[-19,-18],[0,-11],[13,-16],[7,0],[11,10],[20,15],[7,17],[-2,14]],'#442d16',2,'#985421');
 path(c,[[-16,15],[-7,6],[-4,-3],[-1,-1],[-5,12]],null,0,'#db943e');
 crown(c,-10,-9,14,crowns[0]);crown(c,9,-10,14,crowns[0]);crown(c,0,-18,15,crowns[1]);
 oval(c,1,7,9,10,'#482b17');oval(c,1,7,6.6,7.5,'#ffa942');
 oval(c,0,6,3.8,5.6,'#fff2a1');
 path(c,[[-10,9],[-8,2],[-4,-3],[3,-4],[8,-1]],'#e4a948',1.4);
 path(c,[[10,11],[10,4],[12,9],[17,13]],'#683a1e',1.6);
 path(c,[[-7,-1],[-1,-6],[8,-4]],'#5a431f',3.3);
 path(c,[[-8,-2],[-1,-7],[8,-5]],'#b2c854',1.85);
 path(c,[[-7,16],[9,16]],'#482b17',4);path(c,[[-7,15],[9,15]],'#ffce72',2);c.restore()
}
export function cave(c,x,y,k){
 symbol(c,x,y,k);
 path(c,[[-28,5],[-24,-10],[-16,-22],[-3,-28],[14,-24],[21,-16],[27,5]],'#294d43',2,'#45605a');
 path(c,[[-28,5],[-24,-10],[-16,-22],[-3,-28],[11,-24],[-6,-19],[-14,-7],[-18,4]],null,0,'#a4a982');
 path(c,[[-17,5],[-11,-10],[-2,-16],[9,-13],[16,5]],'#c5be88',2,'#122e30');
 path(c,[[-25,-10],[-16,-23],[-3,-29],[14,-24],[22,-14],[6,-19],[-4,-23]],null,0,'#719a3c');
 path(c,[[-22,-13],[-16,-23],[-2,-27]],'#c8d468',3);
 path(c,[[12,-18],[17,-12],[15,-9],[21,0]],'#263e34',1.6);
 path(c,[[-15,-15],[-21,-8],[-19,-7],[-24,1]],'#64745a',1.5);
 for(const d of [-1,1]){
   path(c,[[d*7,4],[d*9,-6],[d*13,2]],null,0,'#389eae');
   path(c,[[d*7,4],[d*9,-6],[d*10,3]],null,0,'#9bfff1')
 }
 path(c,[[-10,3],[-1,1],[9,4],[0,5]],null,0,'#7cdfd699');
 c.restore()
}
function falls(c,x,y,k){
 symbol(c,x,y,k);
 for(const d of [-1,1]){
   path(c,[[d*5,0],[d*49,0],[d*34,-67],[d*13,-63]],'#3c594c',2,'#364c43');
   for(let j=0;j<4;j++){
     const a=14+6*j,b=-66+j*7;
     path(c,[[d*a,-3],[d*(a-2),b],[d*(a+8),b-4],[d*(a+11),-17]],null,0,j%2?'#738270':'#999e7f');
     path(c,[[d*(a+2),b],[d*(a+3),b+17],[d*(a+8),b+21],[d*(a+6),b+24],[d*(a+10),-18]],'#3a5146a6',1.45);
     oval(c,d*(a+1),b,8,4,'#517333');oval(c,d*(a+1),b-1.5,7,3,'#9bba49')
   }
 }
 oval(c,0,6,36,9,'#207d89');
 oval(c,0,6,32,7,'#c7fff0');
 oval(c,0,5,28,6,'#49b6be');
 path(c,[[-21,0],[-15,-26],[-17,-64],[15,-64],[13,-26],[22,0]],'#2b706b',2,gradient(c,-66,66,['#effff4','#5cc9d0','#2f99b3','#e5fff3']));
 for(let j=-3;j<=3;j++){
   const dx=j*3.8;
   path(c,[[dx,-64],[dx*.92,-46],[dx*1.06,-25+j*3],[dx*1.38,-4]],j%2?'#dcfff6':'#b7fff0a6',j%3?2:3)
 }
 for(let i=0;i<12;i++)oval(c,4.7*i-26,3*cos(i*4),5.2,3.9,i%2?'#ecfff7':'#aff2e4');
 for(let i=0;i<34;i++)oval(c,24*sin(i*7.7),-15*cos(i*.49)**2,1.25,1.1,'#ffffffaa');
 for(let i=0;i<4;i++)oval(c,12*sin(i*2),9+i*3,13-i*2,.8,'#ecfff7d4');
 c.restore()
}
function mountainStream(c,mini){
 const river=Array.from({length:96},(_,i)=>[130+1.65*i+14*sin(i*.075),353-i*3.05]);
 for(const [w,col] of [[38,'#385846'],[34,'#f3db9a'],[29,'#80dbc2'],[23,'#1c9ea1'],[15,'#187e8d']])
   path(c,river,col,w);
 if(mini)return;
 for(let j=0;j<90;j+=3){
   const [x,y]=river[j+2],x0=x+7*sin(j*4.2);
   const span=3+sin(j*3.4)*2;
   path(c,[[x0-span,y-1.6],[x0-2,y+1.5],[x0+2,y+1],[x0+span+1,y-1]],'#a1f2dfc2',1.4);
   if(j%9)path(c,[[x0-4,y+4],[x0,y+3]],'#eefff3d4',1.5);
   if(j%12===0){
     oval(c,x0,y-1,4,3.8,'#163f45');oval(c,x0-1,y-2,3.4,2.4,'#a4a884');
     oval(c,x0-2,y-3,1.6,.9,'#e1e1b4')
   }
 }
}
function relief(c,valley,mini){
 const rand=random(valley?711:428),height=valley||mini?342:438;
 c.save();c.lineJoin=c.lineCap='round';
 c.fillStyle=gradient(c,0,height,valley?['#accab2','#799764','#aabf65','#5f935e','#295f48']:['#f0d998','#dbd785','#a4bc6c','#bdc26b','#efdda4']);
 c.fillRect(0,0,720,height);
 if(!valley&&mini)c.translate(0,-37);
 for(let i=0;i<8;i++){
   const x=i*102-16;
   hill(c,x,312+cos(i*8)*86,125,83,.26,5+i);
   hill(c,x+22,92+sin(i*13.9)*52,122,77,-.32,i)
 }
 for(const [x,y,w,h,t] of (valley?[[116,171,139,112,.25],[302,145,121,96,-.3],[422,233,162,94,.12],[620,142,107,81,.23]]:
  [[256,204,173,104,.14],[546,210,157,122,-.27],[100,208,89,101,-.4],[346,310,149,69,-.32]]))
   hill(c,x,y,w,h,t,x,true);
 if(!mini)grassland(c,valley?407:206,height);
 c.fillStyle=gradient(c,0,111,valley?['#9dccca','#e9edcb99','#c8ebdf00']:['#fbe1a6','#f7eabd61','#f7eabd00']);
 c.fillRect(0,0,720,111);
 if(valley){
   for(const a of [[46,88,81,73],[122,88,94,83],[183,109,68,82],[268,89,116,94],[345,92,81,79],[404,98,104,94],[473,118,99,93],[560,139,104,121],[669,113,110,94]])peak(c,...a);
   mountainStream(c,mini);
   pond(c,128,220,68,36,-.15,8,mini);
   pond(c,445,216,103,43,.18,9,mini);
   shelf(c,308,130,38,86,-.18,[[1.04,1,'#64673f'],[.93,0,'#908457'],[.80,3,'#635b43'],[.68,6,'#274637']],7);
   for(const a of [[15,170,54,94,19,33],[95,128,80,40,20,47],[172,123,30,26,11,31],[315,70,20,19,12,24],[292,226,31,53,12,31],[331,227,49,40,8,35],[353,129,33,51,13,32],[443,108,31,32,12,28],[566,234,41,38,14,35],[669,119,51,42,21,34],[711,249,61,75,27,42]])
     wood(c,rand,...a);
   for(let i=0;i<9;i++)wood(c,rand,86*i,333+20*cos(i*11),63,42,15,42);
   pond(c,407,111,37,8,.01,1,mini);
   falls(c,407,195,1.32);cave(c,481,184,1.16);
   pine(c,23,147,53,true);pine(c,38,140,38,false)
 }else{
   for(const a of [[24,117,86,94],[85,122,64,69],[282,71,63,61],[340,110,83,104],[418,81,65,56],[681,107,72,93],[493,360,87,68]])peak(c,...a);
   for(const a of [[52,156,79,59,25,43],[158,108,60,30,17,34],[264,88,37,21,14,32],[356,98,61,29,25,34],[242,181,54,19,13,27],[446,58,56,52,16,30],[665,79,55,43,16,37],[552,265,54,27,20,37],[712,169,30,60,17,30],[214,260,53,21,9,24],[29,339,63,57,20,44],[185,361,65,31,17,32],[450,339,40,26,11,38],[614,372,136,18,24,31],[690,325,67,53,17,31]])wood(c,rand,...a);
   pond(c,327,307,75,26,-.34,6,mini);
   pond(c,569,108,57,12,.02,8,mini);
   cave(c,652,228,.88);
   pine(c,637,222,39,true);pine(c,621,226,29,false);
   crown(c,137,269,16,crowns[0]);
   cave(c,143,289,.63);
   if(!mini){
     const edge=gradient(c,0,height,['#ffebbea6','#fff0c800','#fff0c800','#fff0c800','#fff0c800','#fff0c800','#fff0c800','#f7e3ae44','#efd098']);
     c.fillStyle=edge;c.fillRect(0,0,720,height)
   }
 }
 for(let i=0;i<(mini?0:1150);i++){
   const x=rand()*720,y=rand()*height;
   c.fillStyle=i%3?'#1e2d2919':'#fffee153';c.fillRect(x,y,1+3*rand(),.5+rand())
 }
 if(mini){
   c.fillStyle='#10352762';c.fillRect(0,0,720,438);
 }
 c.restore()
}
export function landscape(c,valley=false,mini=false){
 if(!c.canvas?.width||!c.createLinearGradient)return;
 const key=mini?'small':'large',h=valley||mini?342:438;
 let layer=cache.get(key);
 if(layer?.valley!==valley){
   const image=c.canvas.ownerDocument?.createElement?.('canvas');
   if(!image?.getContext){relief(c,valley,mini);return}
   const context=image.getContext('2d');
   if(!context){relief(c,valley,mini);return}
   const scale=mini?1:1.5;
   image.width=720*scale;image.height=h*scale;
   context.scale(scale,scale);relief(context,valley,mini);
   layer={valley,image};cache.set(key,layer)
 }
 c.drawImage(layer.image,0,0,720,h)
}
export function lettering(c,txt,x,y,font,color=ink,size=5){
 c.font=font;c.lineJoin='round';c.lineWidth=size;c.strokeStyle=paper;
 c.strokeText(txt,x,y);c.fillStyle=color;c.fillText(txt,x,y)
}
export function frame(c,w,h){
 c.save();
 for(const [inset,col,width] of [[3,'#382717',7],[7,'#ffd891',3],[10,'#624820',1.8]]){
   c.beginPath();c.roundRect(inset,inset,w-2*inset,h-2*inset,14);c.strokeStyle=col;c.lineWidth=width;c.stroke()
 }
 for(const x of [18,w-18])for(const y of [18,h-18]){
   path(c,[[x,y-8],[x+5,y],[x,y+8],[x-5,y]],'#674325',1.6,'#ffe39e');
   path(c,[[x,y-5],[x+2.8,y],[x,y+5]],null,0,'#ab6227')
 }
 c.restore()
}
