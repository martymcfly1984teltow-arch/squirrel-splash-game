// Details projected onto the 512 × 768 drawing of the old oak. Shared by
// the forest, the rotating courtyard, the approach and the door animation.
const {sin,cos,PI}=Math;
const circle=2*PI;
function dot(c,x,y,w,h,paint,tilt=0){
 c.fillStyle=paint;c.beginPath();c.ellipse(x,y,w,h,tilt,0,circle);c.fill()
}
function thread(c,x,y,u,v,paint,size){
 c.strokeStyle=paint;c.lineWidth=size;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
}
function light(c,x,y,r,warm,alpha){
 c.save();c.globalAlpha*=alpha;
 const g=c.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,warm?'#ffffa4':'#edfff4');g.addColorStop(.33,warm?'#ffb53799':'#94efcb75');g.addColorStop(1,'#ffb33a00');
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore()
}
function leaf(c,x,y,size,angle,i){
 c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size);
 c.fillStyle='#13251177';c.beginPath();
 c.moveTo(0,.09);
 for(const side of [-1,1]){
   const stem=(a,b,d,e,f,g)=>c.bezierCurveTo(a*side,b,d*side,e,f*side,g);
   if(side<0){
     stem(.22,-.06,.53,-.42,.25,-.38);
     stem(.47,-.61,.39,-.76,.18,-.68);
     stem(.24,-.87,.11,-.94,0,-1)
   }else{
     stem(.1,-.93,.27,-.88,.18,-.63);
     stem(.37,-.76,.44,-.57,.23,-.35);
     stem(.55,-.39,.18,.04,0,.09)
   }
 }
 c.closePath();c.fill();
 const g=c.createLinearGradient(-.36,-.5,.4,-.37);
 g.addColorStop(0,i%3?'#a1a936':'#c6c74c');g.addColorStop(.44,'#768822');
 g.addColorStop(.5,'#465b17');g.addColorStop(1,'#243b12');
 c.fillStyle=g;c.fill();
 thread(c,0,.18,0,-.87,'#e1d97694',.034);
 for(let j=0;j<4;j++)thread(c,0,-.12-j*.116,j%2?.21:-.23,-.33-j*.116,'#e9ec915f',.021);
 c.restore()
}
function tit(c,x,y,u,t,face){
 // Anchor the claws to the perch when the head turns.
 c.save();c.translate(x,y);c.scale(u*face,u);c.lineCap='round';
 const lean=.08*sin(t*4.31),look=sin(t*2.7+.3);
 for(const dx of [-.11,.07]){
   thread(c,dx,-.25,dx+.05,-.03,'#513722',.031);
   thread(c,dx+.02,-.016,dx+.14,-.013,'#361d19',.032)
 }
 c.save();c.translate(-.21,-.37);c.rotate(.19+lean*2);
 thread(c,0,0,-.52,.04,'#203744',.13);thread(c,-.04,-.05,-.53,.022,'#69afc1',.039);c.restore();
 dot(c,0,-.377,.342,.26,'#2c433f',-.48);dot(c,.065,-.34,.274,.225,'#e4b42e',-.6);
 dot(c,.135,-.332,.184,.174,'#ffe873',-.6);
 dot(c,-.093,-.438,.277,.145,'#446d71',-.44);
 for(let j=0;j<4;j++)thread(c,-.27+j*.04,-.35,-.1+j*.036,-.465,'#87c6db',.018);
 c.translate(.173,-.606);c.rotate(lean+.17*look);
 dot(c,0,0,.218,.2,'#192e39');dot(c,.022,-.025,.182,.147,'#fff2cd');
 dot(c,-.01,-.136,.159,.079,'#4087ad');dot(c,-.04,-.174,.105,.032,'#83cbd8');
 thread(c,-.134,.034,.145,-.057,'#1c323e',.047);
 dot(c,.097,-.049,.048,.05,'#0e201f');dot(c,.107,-.063,.014,.014,'white');
 c.fillStyle='#392717';c.beginPath();c.moveTo(.187,-.036);c.lineTo(.34,-.03);c.lineTo(.182,.038);c.fill();
 c.restore()
}
export function thresholdDetail(c,s,cx,base,width,opacity=1,back=false){
 if(width<109||opacity<.049)return;
 const t=s.gentle?0:s.time||0,breeze=.66+.54*(s.sky?.wind||0);
 c.save();c.globalAlpha*=opacity;c.translate(cx-width/2,base-1.5*width);c.scale(width/512,width/512);
 if(back){
   if(width>177)tit(c,68,322,37,t,-1);
   c.restore();return
 }
 const pulse=.47+.12*sin(t*4.57)+.049*sin(t*9.2);
 light(c,108,372,62,true,pulse);light(c,250,195,43,true,.22+.053*sin(t*1.93));
 light(c,253,394,48,true,pulse*.59);
 if(width>166){
   // A chased brass acorn suspended from the little door ring.
   c.save();c.translate(255,464);c.rotate(.052*sin(2.3*t)*breeze);
   dot(c,1,13,9,13,'#3117088c');dot(c,0,11,7.7,10,'#773705');
   dot(c,-1.2,11,6,9,'#b8661b');dot(c,-3,11,2,6,'#f1ae4e');dot(c,-4,9,1,2.4,'#ffe9a2');
   dot(c,0,5,9,5.8,'#543010');dot(c,-.4,4,8.6,4.2,'#975915');
   for(let j=-2;j<=2;j++)dot(c,3*j,3+.32*j*j,1.3,1.43,'#f8c46b');
   c.restore();
   for(let k=0;k<4;k++){
     const x=[192,338,140,383][k],y=[156,197,492,410][k],sign=k%2?-1:1;
     for(let i=0;i<5;i++){
       const a=.84+.93*(i%2)+.18*cos(i*9.1+k)+.093*breeze*sin(t*1.73+i*.52+k);
       leaf(c,x-sign*i*6,y+i*9,13+4*sin(2*i+1.6*k),-sign*a,i+k)
     }
   }
   for(let j=0;j<14;j++){
     const x=152+j*15.3,y=268+.0033*(x-251)**2+5*cos(31*j);
     const sparkle=Math.max(0,cos(.73*t+6.97*j))**14;
     dot(c,x,y,1.16,1.84,'#dae9a57a');if(sparkle>.025)light(c,x,y,6,false,sparkle)
   }
   for(const [x,y] of [[86,465],[99,442],[406,460]]){
     c.beginPath();c.ellipse(x,y,Math.abs(0.13*(256-x)),4.27,x<200?-.18:.1,.25,PI*.92);
     c.strokeStyle='#ffc97680';c.lineWidth=1.44;c.stroke()
   }
 }
 if(!s.gentle&&width>238)for(let i=0;i<6;i++){
   const a=t*.82+2.35*i,x=107+36*sin(a)+7*cos(2.3*a),y=367+39*cos(a*.71);
   const v=Math.max(0,sin(a*1.4));if(v<.2)continue;
   light(c,x,y,6,true,v*.74);dot(c,x,y,.81,.94,'#fffdd1')
 }
 c.restore()
}
export function climbDetail(c,s,x,u,root,spin,edge,height){
 const t=s.gentle?0:s.time||0;
 c.save();c.translate(x,root);c.scale(u,u);
 for(let k=0;k<7;k++){
   const z=1.24+k*1.61,side=k%2?-1:1;
   if(root-z*u<-.8*u||root-z*u>height+u)continue;
   c.save();c.translate(-.23+.72*sin(.46*spin+k*2.9),-z);c.rotate(.21*side);
   for(let j=0;j<4;j++){
     dot(c,0,-.029*j,.129-.017*j,.246-.031*j,['#3816097a','#cb773968','#481f16a9','#281206af'][j]);
   }
   c.restore();
   const b=-.23+.84*side;
   for(let j=0;j<6;j++){
     const dx=b+.09*sin(j*1.2+k)+.045*sin(spin+k);
     leaf(c,dx,-z+j*.102,.235+.052*cos(j*37),side*(.83+.8*(j%2))+.09*sin(t*2.1+j),j)
   }
 }
 c.restore();
 if(edge<-.2*u||edge>height+1.2*u)return;
 c.save();c.translate(x+.85*u,edge+.028*u);c.scale(u,u);
 clawTable(c,t);
 c.restore()
}

// Match the summit silhouette in the spatial view. Keep the twig
// below the display and the bird clear of the fossil's pointed end.
function clawTable(c,t){
 c.lineCap=c.lineJoin='round';
 dot(c,0,.026,.467,.112,'#331b0dcc');
 thread(c,-.12,.154,-.666,.12,'#452517',.089);
 thread(c,-.12,.133,-.666,.109,'#aa6830',.049);
 thread(c,-.49,.114,-.64,.099,'#faca7b',.013);
 for(const side of [-1,1]){
   thread(c,side*.26,-.311,side*.26,-.059,'#65381d',.077);
   dot(c,.29*side,.066,.094,.035,'#28130999');
   const a=.27*side,b=.297*side;
   thread(c,a,-.267,b,.036,'#442019',.086);
   thread(c,a,-.265,b,.032,'#b36a31',.062);
   thread(c,a-.013,-.238,b-.014,.019,'#ebad58',.016);
   for(const [x,y] of [[a,-.174],[b,.02]]){
     dot(c,x,y,.053,.031,'#653419');
     dot(c,x,y-.009,.048,.019,y<0?'#e0953e':'#ac632e');
     dot(c,x-.01,y-.014,.029,.009,'#ffe099')
   }
 }
 thread(c,-.26,-.251,.26,-.251,'#733916',.087);
 c.fillStyle='#54291a';c.fillRect(-.404,-.489,.808,.192);
 for(let i=0;i<3;i++){
   const y=-.487+i*.044;
   const grain=c.createLinearGradient(-.36,y,.4,y);
   grain.addColorStop(0,'#c68444');grain.addColorStop(.33,'#f8cc85');grain.addColorStop(1,'#c98e4c');
   c.fillStyle=grain;c.fillRect(-.401,y,.802,.041);
   for(let j=0;j<2;j++){
     c.beginPath();c.moveTo(-.39,y+.012+.015*j);
     c.bezierCurveTo(-.157,y+.046,.016,y-.01,.39,y+.016+.018*j);
     c.lineWidth=.006;c.strokeStyle='#73391680';c.stroke()
   }
 }
 thread(c,-.393,-.326,.393,-.326,'#a86031',.051);
 thread(c,-.4,-.352,.399,-.352,'#ffd181',.015);
 thread(c,-.391,-.314,.39,-.314,'#71391b',.009);
 for(const side of [-1,1]){
   dot(c,.315*side,-.326,.018,.018,'#542c19');
   dot(c,.315*side,-.329,.012,.012,'#ffde81')
 }
 dot(c,0,-.418,.36,.069,'#5d3517');
 dot(c,0,-.43,.355,.067,'#ffc962');
 dot(c,0,-.433,.317,.057,'#215047');
 dot(c,-.024,-.435,.243,.027,'#112924');
 thread(c,-.156,-.43,-.156,-.546,'#d39239',.032);
 thread(c,-.165,-.43,-.165,-.542,'#ffe587',.01);
 // Amber joint, a raised central rib and the sharp inner bevel.
 const horn=c.createLinearGradient(-.12,-.81,.004,-.492);
 horn.addColorStop(0,'#e1a563');horn.addColorStop(.27,'#75412c');horn.addColorStop(.64,'#392323');horn.addColorStop(1,'#15141a');
 c.beginPath();c.moveTo(-.278,-.536);
 c.bezierCurveTo(-.298,-.688,-.158,-.833,.007,-.818);
 c.bezierCurveTo(.19,-.805,.267,-.619,.256,-.454);
 c.bezierCurveTo(.216,-.602,.119,-.681,.018,-.649);
 c.bezierCurveTo(-.069,-.62,-.078,-.54,-.108,-.495);
 c.quadraticCurveTo(-.211,-.437,-.278,-.536);c.closePath();
 c.fillStyle=horn;c.fill();c.strokeStyle='#281817';c.lineWidth=.014;c.stroke();
 c.beginPath();c.moveTo(-.261,-.626);
 c.bezierCurveTo(-.18,-.845,.074,-.86,.186,-.685);
 c.strokeStyle='#ffcb7a';c.lineWidth=.013;c.stroke();
 c.beginPath();c.moveTo(-.199,-.553);
 c.bezierCurveTo(-.169,-.754,.089,-.823,.209,-.604);
 c.strokeStyle='#b78458';c.lineWidth=.009;c.stroke();
 c.beginPath();c.moveTo(-.1,-.507);
 c.bezierCurveTo(-.032,-.693,.122,-.697,.216,-.551);
 c.strokeStyle='#f8ba6e';c.lineWidth=.012;c.stroke();
 for(const [dy,col] of [[0,'#562d1b'],[-.01,'#c37f42'],[-.033,'#f3bf73'],[-.05,'#72503a']]){
   c.beginPath();c.moveTo(-.272,-.5+dy);
   c.quadraticCurveTo(-.22,-.417+dy,-.11,-.479+dy);
   c.strokeStyle=col;c.lineWidth=.028;c.stroke()
 }
 tit(c,-.515,.086,.416,t,1)
}

// Hand-cut boards sit on braces that run back into the real branch.
export function oakDeck(c,x,edge,u){
 c.save();c.translate(x,edge);c.scale(u,u);
 c.lineCap='round';
 for(const [a,h,b] of [[.36,.82,1.09],[1.03,1.39,2.38]]){
   dot(c,a,h+.03,.163,.087,'#230d089c',-.54);
   thread(c,a,h,b,.166,'#432314',.153);thread(c,a,h-.03,b,.136,'#88502a',.107);
   thread(c,a,h-.07,b,.096,'#bd8e46',.023);
   for(let j=0;j<4;j++){
     const v=h-.06+j*.019;
     c.beginPath();c.moveTo(a,v);c.quadraticCurveTo(.5*(a+b)+.023*sin(j*9),.5*(v+.128),b,.103+j*.02);
     c.strokeStyle=j%2?'#55291a99':'#f6c47163';c.lineWidth=.008;c.stroke()
   }
   dot(c,a,h-.018,.046,.048,'#352219');
   dot(c,a,h-.027,.034,.033,'#a17843');dot(c,a-.009,h-.037,.018,.012,'#fae097');
   for(let j=0;j<4;j++)leaf(c,a-.08+.055*j,h+.031+.033*sin(j*6.8),.093+.034*cos(j),1.28+1.3*j,j)
 }
 thread(c,.49,.304,2.79,.138,'#392318',.172);
 c.translate(1.42,0);c.transform(1,-.068,.3,.43,0,0);
 for(let j=-3;j<=3;j++){
   const x=j*.327,f=.86+.066*sin(j*12.23);
   c.fillStyle='#63391e';c.fillRect(x,-.38,.33,f+.154);
   const grain=c.createLinearGradient(x,-.27,x+.164,.49);
   grain.addColorStop(0,j%2?'#b87739':'#e29a50');grain.addColorStop(.51,'#d7a364');grain.addColorStop(1,'#9b572f');
   c.fillStyle=grain;c.fillRect(x,-.4,.316,f);
   for(let i=0;i<8;i++){
     const a=x+.03+.035*i;
     c.strokeStyle=i%3?'#71351463':'#ffce808e';c.lineWidth=.008;
     c.beginPath();c.moveTo(a,-.39);c.bezierCurveTo(a+.034*sin(j+i),-.18,a-.056*cos(i*.88),.12,a+.007,f-.4);c.stroke()
   }
   thread(c,x+.01,f-.41,x+.3,f-.41,'#f3c885',.021);
   for(const v of [-.24,.317]){
     dot(c,x+.14,v,.03,.046,'#522e16');dot(c,x+.135,v-.014,.019,.027,'#ccac6a')
   }
 }
 c.restore()
}
