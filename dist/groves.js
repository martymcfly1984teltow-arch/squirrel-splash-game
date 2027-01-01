import {Mesh,MAT as M,U,X,Z,add,sub,cross,unit,times,random,TAU} from './mesh.js';
import {groundAt,ridge,bridges,spanAt,gaps,pathWidth,lowLogs,taken} from './districts.js';
const {sin,cos,min,max,abs,PI}=Math;
const SKY=38,FROST=39,ICE=40,PLUME=41,SPOTS=42;
export function skyDome(m){
 m.grid(1,1,(u,v)=>m.vertex([2*u-1,2*v-1,0],Z,0xffffff,u,1-v,SKY))
}
function mushroom(m,p,h,blue,rand){
 const a=rand()*.21;
 const head=add(p,[a*h,h,0]);
 m.tube([p,add(p,[0,h*.49,0]),head],[.162,.097,.074].map(x=>x*h),0xefcd97,M.wood,10);
 m.ell(head,[.55*h,.069*h,.55*h],blue?0x49e2cd:0xffdfa1,blue?M.light:M.solid,11);
 const c=add(head,U,h*.041);
 m.ell(c,[.59*h,.274*h,.59*h],blue?0x236494:0xcb3513,SPOTS,14);
 for(let j=0;j<12;j++){
   const t=j*2.39,y=.16+.72*rand(),d=.585*h*Math.sqrt(1-y*y),q=h*(.015+.043*rand());
   m.ell(add(c,[cos(t)*d,y*.273*h,sin(t)*d]),[q,q*.57,q],blue?0x74ffec:0xffecbd,blue?M.light:M.solid,5)
 }
}
function prop(m,o,w,h,tile,side=X){
 m.grid(1,1,(u,v)=>m.vertex(add(add(o,side,(u-.5)*w),U,h*v),Z,0xffffff,(tile%2+.006+.988*u)/2,(Math.floor(tile/2)+.994-v*.988)/2,43))
}
function fir(m,p,h){
 prop(m,p,h*.92,h,0);
 prop(m,p,h*.87,h*.97,0,Z);
 prop(m,add(p,U,-.16),2.88,1.96,1)
}
function walk(m,r,start,end,secret){
 const tree=r.id===2,water=r.id===1,winter=r.id===3;
 const rand=random(13131+start*441+r.id),base=(z,x,h=0)=>groundAt(r,z,x,secret,h);
 const dir=z=>unit(sub(base(z+.08,0),base(z-.08,0)));
 const pos=z=>pathWidth(r,z,secret);
 const terrain=(z,x,v)=>{
   const w=pos(z),outside=max(0,abs(x)-w);
   const lift=water&&spanAt(z)&&!secret?0:outside*(.12+.05*sin(.67*z+x*.27));
   return base(z,x,lift+v)
 };
 for(let i=start;i<end;i+=.25){
   const z=i+.125;
   if(tree&&gaps.some(([a,b])=>z>a&&z<b))continue;
   if(water&&!secret&&spanAt(z)){
     const a=base(i,0,-.07),b=base(i+.248,0,-.07);
     m.grid(1,1,(u,v)=>m.vertex(base(i+u*.233,2.34*(v-.5),0),U,(i*4)%3?0xffbe75:0xcb9258,v*2,u,M.wood));
     m.tube([add(a,X,-1.15),add(a,X,1.15)],[.098,.097],0xcb894d,M.wood,7);
     for(const side of [-1,1]){
       const p=add(a,X,side*1.12),q=add(b,X,side*1.12);
       if(i%1===0)m.tube([add(p,U,-.16),add(p,U,.84)],[.057,.042],0xfed491,M.wood,6);
       m.tube([add(p,U,.73),add(q,U,.73)],[.035,.035],0xdea45f,M.wood,5);
       m.tube([p,q],[.058,.061],0xa67142,M.wood,5)
     }
     continue
   }
   if(tree){
     const a=base(i,0,-.82),b=base(i+.26,0,-.82);
     const width=pos(i);
     m.grid(15,1,(u,v)=>{
       const t=u*TAU,p=add(v?b:a,[width*1.25*sin(t),.824*cos(t),0]);
       m.vertex(p,[sin(t),cos(t),0],0xf6d095,u*2,(i+v*.26)*.23,M.oak)
     });
     m.grid(4,1,(u,v)=>m.vertex(base(i+v*.26,(u-.5)*width*1.91,-.085*Math.abs(u-.5)),U,0xaabb59,u,i*.31+v*.08,M.moss));
     continue
   }
   const ice=winter&&!secret&&(z>14&&z<29||z>41&&z<54);
   const width=secret?2:water?2.45:5.2;
   m.grid(16,1,(u,v)=>{
     const x=(u-.5)*2*width,d=i+v*.25;
     const inside=abs(x)<pos(z);
     const mat=ice&&inside?ICE:winter?FROST:inside||secret?M.trail:M.ground;
     const c=winter?(inside?0xd4e8fb:0xecfbff):inside?0xffdfa5:0xb6be72;
     m.vertex(terrain(d,x,secret?.041:0),U,c,.5+x*.196,d*.25,mat)
   })
 }
 for(let z=start+.53;z<end;z+=.91){
   if(tree&&gaps.some(([a,b])=>z>a&&z<b)||!secret&&water&&spanAt(z))continue;
   for(const side of [-1,1]){
     if(!secret&&side<0&&z>10&&z<34)continue;
     const w=pos(z),x=side*(w+(tree?-.04:rand()*.37));
     const p=terrain(z,x,-.08);
     if(!winter){
       const h=.29+rand()*.49;
       for(let j=0;j<2;j++)m.card(p,h*1.55,h,j*PI*.52+.2,[8,867,395,362],M.fern,tree?0xe8a95c:0xdbeca1);
       if(r.id===0&&rand()<.4)mushroom(m,p,.28+rand()*.56,rand()>.5,rand);
       for(let j=0;j<6;j++){
         const a=terrain(z+.32*rand(),x-side*.36,.013);
         const tip=add(a,[.07*side,.12+rand()*.21,.054]);
         const b=m.vertex(a,X,0x446013,0,0,M.sedge);
         m.vertex(add(a,Z,.045),X,0x849522,0,0,M.sedge);
         m.vertex(tip,U,0xadca4c,.5,1,M.sedge);m.tri(b,b+1,b+2)
       }
     }
     if(!tree){
       const a=.22+rand()*.47;
       m.ell(p,[a,a*.67,a*.81],0xa6a090,M.stone,8);
       if(winter)m.ell(add(p,U,.31*a),[a,.45*a,.86*a],0xeaf9ff,FROST,8)
     }
   }
 }
 if(secret){
   // A second hollow trunk is tucked behind each fork. Its outlet and
   // ceiling follow the very same bends as the path and the animal.
   for(let j=0;j<5;j++){
     const a=17.5+1.83*j;
     m.grid(23,5,(u,v)=>{
       const t=(u-.5)*3.45,z=a+v*1.84;
       const d=1.82+.14*cos(t*7+z*2);
       m.vertex(base(z,d*sin(t),2.02*cos(t)),[-sin(t),-cos(t),0],0xb89569,u*3,v,M.oak)
     });
     mushroom(m,base(a,1.14*(j%2?1:-1)),.39+.29*rand(),true,rand)
   }
   return
 }
 for(let z=start+1.75;z<end;z+=3.27){
   for(const side of [-1,1]){
     const p=base(z,side*(3.52+rand()*2.9)+(z>=10&&z<=34&&side<0?-5:0),-.45);
     if(r.id===0){
       const height=1.97+rand()*3.24;
       if(rand()>.54)prop(m,p,height*.94,height,2);
       else mushroom(m,p,height,false,rand)
     }
     if(winter){fir(m,p,4.2+rand()*6.4);continue}
     if(water){
       m.ell(add(p,U,-1),[1.1,1.22,1.36],0x4c564b,M.stone,8);
       if(rand()>.51)continue
     }
     const foot=add(p,U,tree?-15:-1.4);
     m.tube([foot,p,add(p,U,4.7),add(p,[.67,10,0])],[1.14,.77,.54,.43],tree?0xb77134:0x9d8b63,M.oak,9);
     m.card(add(p,U,tree?-2:-.1),5.18,4,0,[626,685,625,454],M.leaves,tree?0xeaa566:0xa4ad7e);
     if(tree)m.tube([add(p,U,-.66),base(z,0,-.98)],[.62,.31],0xe8b870,M.oak,9)
   }
 }
 if(water){
   m.grid(2,5,(u,v)=>m.vertex([27*(u-.5),-1.09,-start-(end-start)*v],U,0x5ca7a1,u*2,v*2,M.water));
   for(const z of [6,29,53,71])if(z>=start&&z<end){
     const p=base(z,3.98);
     m.grid(10,12,(u,v)=>m.vertex(add(p,[2.64*(u-.5),6.5*v-1.1,1.2*(1-v)**3]),Z,0xd1ffff,u,v,PLUME))
   }
 }
 if(r.id===0||winter)for(const z of lowLogs)if(z>=start&&z<end){
   m.tube([base(z,-2),base(z,0),base(z,2)],[.13,.205,.16],0xb78143,M.bark,9);
   if(winter)m.tube([base(z,-2,.11),base(z,0,.13),base(z,2,.1)],[.073,.092,.057],0xffffff,FROST,7)
 }
}
export function growRegion(r,store){
 const m=new Mesh(28000);
 for(let j=-10;j<=r.length+6;j+=10){
   m.clear();walk(m,r,j,j+10,false);store(m,j,j+10)
 }
 m.clear();walk(m,r,11,33,true);store(m,11,33)
}
export function movingGrove(m,s){
 const r=s.region,t=s.time;
 if(r.id===3||r.id===0)for(const z of [5,36,55]){
   if(abs(z-s.z)>16)continue;
   const o=groundAt(r,z,1.53,false,.026);
   prop(m,o,1.12,1.08,3);
   m.ell(o,[.35,.014,.15],0x56493a,M.solid,8)
 }
 for(const p of r.finds){
   if(taken(s,p)||abs(p.z-s.z)>16)continue;
   const o=groundAt(r,p.z,p.x,!!p.hidden,.34+.046*sin(t*3+p.i));
   if(r.id===0)mushroom(m,add(o,U,-.17),.296,true,random(p.i+12));
   if(r.id===1)m.ell(o,[.162,.116,.14],0x79dbee,M.gloss,15);
   if(r.id===2){
     const d=unit([.65*cos(t),1,.65*sin(t)]),x=unit(cross(d,Z));
     m.ell(o,[.092,.295,.042],0xffb937,M.gold,11,x,d,cross(x,d));
     m.tube([add(o,d,-.38),add(o,d,.18)],[.012,.003],0xffedad,M.solid)
   }
   if(r.id===3)for(let i=0;i<3;i++){
     const v=[.22*cos(i*PI/3),.22*sin(i*PI/3),0];
     m.tube([sub(o,v),add(o,v)],[.029,.026],0xa5ffff,M.light,6)
   }
   for(let i=0;i<7;i++){
     const a=t*2+i*TAU/7;
     m.ell(add(o,[cos(a)*.223,.3*sin(a*2+t),sin(a)*.207]),[.016,.031,.016],0xffed94,M.light,5)
   }
 }
 for(const v of s.traces){
   const k=1-(s.time-v.at)/7;if(k<.06)continue;
   const p=groundAt(r,v.z,v.x+v.paw*.105,!!v.secret,.035);
   m.ell(p,[.054*k,.009,.087*k],r.id===3?0x7d99ba:0x47341b,M.solid,6)
 }
}
