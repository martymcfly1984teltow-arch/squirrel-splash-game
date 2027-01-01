// The same fork is used on the belt, the illustrated pattern and the range.
// All artwork uses local coordinates so the small details scale on high-DPI screens.
const {sin,cos,PI}=Math;
export function stroke(c,points,width,color){
 c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(...points[0]);
 for(const p of points.slice(1)){
   if(p.length===4)c.quadraticCurveTo(...p);
   else if(p.length===6)c.bezierCurveTo(...p);
   else c.lineTo(...p)
 }
 c.stroke()
}
export function oval(c,x,y,w,h,fill,border,line=1,a=0){
 c.beginPath();c.ellipse(x,y,w,h,a,0,PI*2);
 if(fill){c.fillStyle=fill;c.fill()}
 if(border){c.strokeStyle=border;c.lineWidth=line;c.stroke()}
}
export function blend(c,x,y,w,h,...stops){
 const g=c.createLinearGradient(x,y,w,h);
 stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));return g
}
export function acorn(c,x,y,size,angle){
 c.save();c.translate(x,y);c.rotate(angle);c.scale(size/24,size/24);
 const shade=blend(c,-16,-7,15,2,'#733310','#e68625','#ffbf57','#a64c16','#542107');
 oval(c,0,3,16,20,shade,'#351807',2);
 oval(c,0,22,2.4,3,'#562e11');
 stroke(c,[[0,-16],[0,-24,7,-24]],4,'#53280c');
 oval(c,0,-10,19,10,blend(c,0,-20,0,-2,'#f1bc64','#925122','#461f09'),'#461e0a',2);
 for(let i=-2;i<=2;i++)stroke(c,[[i*6-3,-12],[i*6,-8],[i*6+3,-12]],1.5,'#ffcc7c9e');
 oval(c,-6,5,2.1,5.9,'#ffeba39a');c.restore()
}
function mount(c){
 const band=blend(c,-21,0,21,0,'#351506','#8a4923','#c77936','#753011','#3e1a09');
 c.beginPath();c.roundRect(-20,11,40,43,[5,5,12,12]);c.fillStyle=band;c.fill();
 c.strokeStyle='#321705';c.lineWidth=3;c.stroke();
 stroke(c,[[-17,19],[-21,28,0,32],[22,27,17,19]],9,'#55200a');
 c.setLineDash([2,4]);stroke(c,[[-15,33],[-14,46,-7,48],[9,48],[15,45,15,33]],1.4,'#ffcb71');c.setLineDash([]);
 for(const y of [26,44])oval(c,0,y,5,5,blend(c,0,y-6,0,y+6,'#ffffb3','#e9922e','#84410e'),'#411f0d',1.7)
}
export function fork(c,px,py,scale,pouch=null,holder=false){
 c.save();c.translate(px,py);c.scale(scale,scale);c.lineCap=c.lineJoin='round';
 if(holder)oval(c,0,32,24,17,'#351609');
 for(const d of [-1,1]){
   c.save();c.scale(d,1);
   const p=[[0,55],[1,17,0,0],[4,-16,23,-25,27,-37],[34,-48,32,-62]];
   stroke(c,p,19,'#421d0b');stroke(c,p,15,'#924417');
   stroke(c,p,11,'#cc7629');stroke(c,p,6,'#ed9842');
   stroke(c,[[2,-5],[13,-24,33,-29,34,-56]],2,'#ffcf76');
   stroke(c,[[6,-5],[27,-26,35,-28,36,-57]],1.6,'#903616');
   oval(c,32,-62,8,4,'#ffce87','#53240e',2);
   oval(c,32,-62,4,1.8,null,'#ba6523',1);
   for(let j=0;j<4;j++){
     const y=-57+j*4;
     stroke(c,[[24,y],[32,y+3,40,y-1]],5,'#394319');
     stroke(c,[[25,y-.7],[32,y+2,39,y-1]],2.5,j%2?'#b8bd56':'#859532')
   }
   oval(c,29,-43,3.8,5.9,'#d17412','#6c3109',1);oval(c,28,-45,1.7,2.1,'#ffdc62');
   c.restore()
 }
 for(let i=0;i<7;i++){
   const y=7+6*i;
   stroke(c,[[-8,y],[0,y+6,10,y+2]],8,'#49200c');
   stroke(c,[[-8,y],[0,y+6,10,y+2]],5.8,'#844021');
   stroke(c,[[-8,y],[0,y+6,10,y+2]],1,'#ce8343')
 }
 oval(c,0,54,10,4,'#f3ac4a','#55200a',2);
 const [x,y]=pouch||[0,-45];
 for(const d of [-1,1]){
   const band=[[32*d,-54],[x+10*d,y]];
   stroke(c,band,4.2,'#3c350d');stroke(c,band,2.5,'#a4b243');stroke(c,band,1,'#e1e781')
 }
 oval(c,x,y,14,7,'#723317','#381507',2);
 if(holder)mount(c);
 c.restore()
}
export function findArt(c,key,x,y,size,rotation=0){
 c.save();c.translate(x,y);c.rotate(rotation);c.lineCap=c.lineJoin='round';c.scale(size/100,size/100);
 switch(key){
  case 'plan':{
   c.fillStyle=blend(c,0,-30,0,30,'#ae6530','#ffefb9','#ffd47d','#995423');
   c.fillRect(-41,-34,82,68);
   for(const v of [-1,1]){
     const h=32*v;
     stroke(c,[[-49,h],[49,h]],9,'#622906');
     stroke(c,[[-40,h],[40,h]],16,'#864012');
     stroke(c,[[-40,h],[40,h]],13,blend(c,0,h-8,0,h+8,'#bf783c','#fff0ad','#b9752d'))
   }
   stroke(c,[[0,-37],[0,38]],8,'#932619');
   oval(c,0,0,15,15,'#ad3021','#7c2010',3);oval(c,0,-1,10,10,null,'#ef6f37',2);
   stroke(c,[[-5,-6],[0,0],[5,-6],[0,0],[0,7]],3,'#ffdd83');break
  }
  case 'log':{
   const p=[[-31,5],[29,-2]];
   stroke(c,p,39,'#481c0c');stroke(c,p,35,'#90441d');
   stroke(c,[[-29,-4],[29,-12]],7,'#ca7937');
   stroke(c,[[-29,11],[29,5]],4,'#642607');
   stroke(c,[[-3,-7],[6,-24]],14,'#713815');oval(c,6,-24,6,3,'#f6ba65');
   oval(c,-32,5,14,19,'#f3b35f','#672c0b',2);
   for(let i=1;i<4;i++)oval(c,-34+i,5,3*i,4.3*i,null,'#994b1b',1.65);break
  }
  case 'holder':c.scale(1.7,1.7);c.translate(0,-32);mount(c);break;
  case 'vine':{
   for(let j=0;j<4;j++){
     const k=[0,5*j-8,35,20];
     oval(c,...k,null,'#314517',7,-.31);oval(c,...k,null,j%2?'#9eb13f':'#708625',4,-.31)
   }
   stroke(c,[[16,7],[24,-22,35,-37]],4,'#43551b');
   oval(c,12,-26,16,7,'#8baa39','#44581d',2,.95);
   oval(c,34,-18,14,6,'#acbd48','#44581d',2,-.55);
   stroke(c,[[-19,7],[-12,32]],7,'#b5762b');break
  }
  case 'resin':{
   for(const d of [1,-1,0]){
     c.save();c.translate(24*d,13*Math.abs(d));if(d)c.scale(.61,.61);
     c.beginPath();c.moveTo(4,-43);c.bezierCurveTo(-3,-21,-25,-7,-24,9);
     c.bezierCurveTo(-20,51,31,34,22,3);c.quadraticCurveTo(6,-16,4,-43);
     c.fillStyle=blend(c,-16,-8,18,14,'#fff484','#ffc138','#df630c','#ffbe1e');
     c.fill();c.strokeStyle='#934208';c.lineWidth=3;c.stroke();
     oval(c,-13,4,4,9,'#fff5b0',null,1,.41);oval(c,10,23,3,2,'#ffdf67');c.restore()
   }break
  }
 }
 c.restore()
}
