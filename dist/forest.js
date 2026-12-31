import * as T from './trail.js';
import {house,makeOakFrame} from './homestead.js';
import {Mesh,MAT as M,add,sub,times,mix,unit,cross,distance,random,U,TAU,rgb} from './mesh.js';
const {sin,cos,abs,min,max,PI}=Math;
export function track(z,x=0,side=0,y=0){
 const r=T.routePoint(z,side,x);
 return [r.x,T.elevation(z)+y,r.y]
}
export const along=z=>{const r=T.routePoint(z);return [r.tx,0,r.ty]};
export const across=z=>cross(along(z),U);
export const base=t=>track(t.z,t.x,t.side);
// A slow twist between the nodes, flattening out again where a limb
// joins the bole. Paw placement samples this exact spine at any height.
export function trunkAt(t,y,root=base(t)){
 const h=Math.min(12,Math.max(0,y)),a=t.id*2.39996+h*.43;
 const drift=(.1+.055*Math.sin(t.id*4.05))*Math.sin(h*PI*.25);
 return add(root,[drift*cos(a),y,drift*sin(a)])
}
export const trunkWidth=T.stemWidth;
export function limb(t,k){
 const a=base(t),b=base(T.partner(t));
 return add(mix(a,b,T.reachFor(t,k)/T.SPAN),U,T.branchHeight(t,k))
}
export const airPoint=(from,to,arc,t)=>add(mix(from,to,t),U,4*arc*t*(1-t));
export function cachePoint(o){
 if(o.kind==='gold')return add(limb(T.trees.find(t=>t.pair===o.tree&&t.branch===1),2),U,.37);
 const h=o.kind==='high'?T.hurdles[o.hurdle].h+.25:o.kind==='dig'?.07:.204;
 return track(o.z,o.x,o.side,h)
}
export const hammer=()=>track(T.treasure.z,T.treasure.x,0,.235);
const flecks=[0xa8ac45,0x718436,0xb5b642,0x606829,0xb0a361,0x8c992f];
function tuft(m,p,size,r){
 for(let j=0;j<7;j++){
   const a=r()*TAU,d=[sin(a),0,cos(a)],x=cross(d,U),o=add(p,d,r()*size*.34);
   const length=size*(.35+r()*.65),c=rgb(flecks[j%6]),b=m.n;
   const n=unit(add(U,d,-.64));
   m.vertex(add(o,x,-size*.064),n,times(c,.49));m.vertex(add(o,x,size*.064),n,times(c,.62));
   m.vertex(add(add(o,d,length*.55),U,length),n,c);m.tri(b,b+1,b+2)
 }
}
function fern(m,p,h,r){
 const a=r()*PI;
 if(distance(p,threshold)<2.06){
   r();r();r();return
 }
 for(let j=0;j<3;j++)m.card(p,h*1.52,h,a+j*PI/3,[8,867,395,362],M.fern,0xe1e6cb,h*(r()-.5)*.8)
}
const rock=(m,p,h,r)=>m.ell(p,[h*(1+r()*.5),h*(.5+r()*.36),h],r()>.36?0x89857a:0x696b46,M.stone,8);
const lanes=T.trees.filter(t=>!t.branch).map(t=>{
 const root=base(t),line=sub(base(T.partner(t)),root);return {root,line}
});
function leaves(m,p,h,r){
 // Keep the playable columns open even when a tall tree on another
 // section of the figure eight would otherwise grow across them.
 if(h>1.3){
   let gap=Infinity;
   for(const {root,line} of lanes){
     const d=sub(p,root);
     if(d[1]>13)continue;
     d[1]=0;
     const nearest=T.clamp((d[0]*line[0]+d[2]*line[2])/(line[0]*line[0]+line[2]*line[2]),0,1);
     gap=min(gap,distance(d,times(line,nearest)))
   }
   h=min(h,(gap-1.11)*1.09)
 }
 const a=r()*TAU;
 // Spread the leaf fans along the outside of a rounded crown. Four
 // samples per fan group keep all existing path seeds unchanged.
 for(let j=0;j<3;j++){
   const lean=r()-.5;
   if(h<.24)continue;
   const angle=a+j*2.39996,side=[cos(angle),0,sin(angle)];
   const o=add(add(p,U,h*(-.36+.127*j)),side,h*(j-1)*.178);
   m.card(o,h*(1.19-.091*j),h*(.74+.28*lean),angle,[630,674,621,484],M.leaves,
     [0x939c6e,0xb7bf82,0xf5ebbd][j],h*(lean*.88+.32))
 }
}
function mushroom(m,p,h,c){
 const q=add(p,U,h*.89);
 m.tube([p,q],[h*.145,h*.095],0xf7dec2,0,6);
 m.ell(q,[h*.59,h*.32,h*.57],c,0,9);
 m.ell(add(q,U,-h*.115),[h*.57,h*.125,h*.55],0xffdea6,0,8)
}
// Reserve the ground around a cache for the mound and the two digging
// paws. Move the verge out locally without reseeding the rest of the wood.
const clearings=[...T.curios.map(o=>track(o.z,o.x,o.side)),...T.finds.filter(o=>o.kind==='dig').map(o=>track(o.z,o.x,o.side)),
 track(T.treasure.z,T.treasure.x)];
// Folded petals and lanceolate leaves share a crease. Tiny flowers
// are built once with their terrain section, never in the animated mesh.
function blade(m,o,d,len,w,up,ink){
 const x=unit(cross(d,U)),n=unit(add(U,d,-up));
 const a=add(add(o,d,len*.53),U,(up+.16)*len*.53);
 const end=add(add(o,d,len),U,len*up);
 const k=m.vertex(o,n,times(rgb(ink),.56));
 m.vertex(add(a,x,-w),unit(add(n,x,-.36)),ink);
 m.vertex(add(a,U,.13*w),n,times(rgb(ink),1.26));
 m.vertex(add(a,x,w),unit(add(n,x,.36)),ink);
 m.vertex(end,n,times(rgb(ink),1.14));
 m.tri(k,k+1,k+2);m.tri(k,k+2,k+3);m.tri(k+1,k+4,k+2);m.tri(k+2,k+4,k+3)
}
function blossom(m,q,height,r,water=false){
 const tint=water?0xffefde:[0xffefd8,0xffd24e,0xb092ff,0xd3c0fb][Math.floor(r()*4)];
 for(let j=0;j<(water?1:4);j++){
   const a=j*2.39+r()*.42,axis=[cos(a),0,sin(a)];
   const root=add(q,axis,j*.069),tip=add(add(root,axis,.081),U,height*(.61+.56*r()));
   if(!water){
     m.tube([root,tip],[.008,.004],0x758542,0,4);
     for(const side of [-1,1])blade(m,mix(root,tip,.31),times(axis,side),.093,.027,.54,0x829e43)
   }
   m.ell(tip,[.023,.024,.023],0xffb019,0,5);
   for(let i=0;i<(water?15:6);i++){
     const a=i*2.39996+.17*j;
     const len=water?.154-i*.005:.057+r()*.024;
     blade(m,tip,[sin(a),0,cos(a)],len,len*.39,water?.19+.068*i:.08+.34*r(),tint)
   }
 }
}
function borders(m,z0){
 const r=random(73+Math.floor(z0*91));
 for(const side of [-1,1])for(let i=0;i<5;i++){
   const z=z0+1.5*(i+r());
   if(abs(z-T.OVER)<6.13||side>0&&z>15.45&&z<34||T.dens.some(o=>z>o.z&&z<o.end))continue;
   const lane=side*(1.46+.47*r());
   const p=track(z,lane,side,-.027);
   if(clearings.some(o=>distance(p,o)<.78))continue;
   blossom(m,p,.28+r()*.27,r)
 }
}
// Close silhouettes on the shoulder of the path. UV.y is the bend weight.
// A separate seed leaves the rest of the woodland unchanged across updates.
function verge(m,z0){
 const r=random(22771+Math.round(z0*83));
 for(const side of [-1,1])for(let i=0;i<8;i++){
   const z=z0+.9375*(i+.22+.55*r());
   if(z>152||abs(z-T.OVER)<6.13||side>0&&z>15.45&&z<34||T.dens.some(o=>z>o.z-.4&&z<o.end+.4))continue;
   const p=track(z,side*(1.19+.57*r()),side,-.028);
   if(clearings.some(o=>distance(p,o)<.73))continue;
   if(i===2||i===6&&r()<.32){
     const phase=r()*TAU,size=.37+.21*r();
     for(let j=0;j<5;j++){
       const a=phase+j*2.39996,h=size*(.81+.4*r());
       const d=[cos(a),0,sin(a)],axis=cross(d,U),ink=mix(rgb(0x578033),rgb(0x99ac3f),r()*.8);
       const arc=t=>add(add(p,d,h*t*(.67+.067*j)),U,h*(1.56-.082*j-.95*t)*t);
       m.grid(1,6,(u,t)=>m.vertex(add(arc(t),axis,(u-.5)*(.012-.008*t)),U,0x899936,u,t,M.sedge));
       for(let k=1;k<=6;k++)for(const sign of [-1,1]){
         const t=k/6-.064,o=arc(t),span=(.044+.19*sin(PI*t))*h;
         const edge=add(add(arc(t+.095),axis,sign*span),U,.023-.033*t);
         const n=unit(add(U,d,t-.72)),c=times(ink,.55+.58*t);
         const q=m.vertex(o,n,c,.5,t,M.sedge);
         m.vertex(add(mix(o,edge,.43),d,-.043*h),n,c,0,t+.043,M.sedge);
         m.vertex(add(mix(o,edge,.53),U,.011),n,times(c,1.22),.5,t+.061,M.sedge);
         m.vertex(add(mix(o,edge,.43),d,.056*h),n,c,1,t+.043,M.sedge);
         m.vertex(edge,n,times(c,1.18),.5,t+.095,M.sedge);
         m.tri(q,q+1,q+2);m.tri(q,q+2,q+3);m.tri(q+1,q+4,q+2);m.tri(q+2,q+4,q+3)
       }
     }
   }else{
     const color=mix(rgb(0x759239),rgb(0xc2b856),r()**3),height=.152+.19*r();
     for(let j=0;j<10;j++){
       const a=r()*TAU,d=[sin(a),0,cos(a)],axis=cross(d,U);
       const root=add(p,d,r()*.12),h=height*(.45+.62*r()),bow=.055+.19*r();
       m.grid(1,2,(u,t)=>{
         const q=add(add(root,d,bow*t*t),U,h*t*(1.42-.42*t));
         m.vertex(add(q,axis,(u-.5)*(.02-.019*t)),unit(add(times(d,-1),U,.26+t)),color,u,t,M.sedge)
       })
     }
   }
 }
}
// Broken outer lip, radially split end grain and ivy on the cross-cut.
function rim(m,d,z,dir){
 const seed=random(443+d.id*71+dir),normal=times(along(z),-dir);
 const at=(a,v,forward)=>add(arch(d,z,a,v),normal,forward);
 for(let j=0;j<47;j++){
   const a=(j-23)*.079+.046*seed();
   const span=.84+.15*seed(),lift=.017+.044*seed();
   const from=at(a,.97,.027),lip=at(a+.018,span,lift);
   m.tube([at(a,1.005,-.33),from,lip,at(a+.023,span-.074,lift*.76)],
    [.041,.039,.028,.004],j%4?0xffdea6:0xb9a25c,M.bark,7);
   // Let the moss spill down over the cracks in the outer ring.
   if(j%7<4){
     const top=at(a,.992,.075);
     m.ell(top,[.094,.071,.102],j%3?0x9ca655:0xb9c161,M.moss,8);
     if(j%4===0)tuft(m,top,.151,seed)
   }
   if(j%3===0){
     const theta=a+.048,depth=.17+.49*seed();
     const split=Array.from({length:6},(_,i)=>{
       const v=1-(1-depth)*i/5;
       return at(theta+.014*sin(i*2.4),v,.03+sin(v*PI)*(.064+.053*sin(theta*13)))
     });
     m.tube(split,[.018,.021,.015,.013,.01,.001],0x462e19,0,4)
   }
   if((j+2*d.id)%6===1||j===25){
     let p=lip;
     const way=j%2?1:-1;
     for(let i=0;i<7;i++){
       const q=at(a+way*i*.024,span-.097*(i+1),.167+.04*sin(.74*i));
       m.tube([p,q],[.009,.008],0x8c8936,0,4);
       const dx=unit(add(normal,across(z),i%2?1.38:-1.38));
       blade(m,q,dx,.077+.05*seed(),.054,-.67,i%3?0x729331:0x99b941);
       p=q
     }
   }
 }
}
function pondPlants(m){
 const r=random(32842);
 for(let j=0;j<42;j++){
   const z=T.WATER+.47+9.91*r(),x=1.67+7.13*r();
   if(abs(x-T.spanX(z))<1.17)continue;
   const p=track(z,x,0,-.157);
   for(let i=0;i<3;i++){
     const a=TAU*(i/3+r()*.096),o=add(p,[cos(a),0,sin(a)],.18);
     const size=.119+.09*r(),c=rgb(i%2?0x628d4a:0x406d39);
     const k=m.vertex(o,U,times(c,.77));
     for(let v=0;v<=15;v++){
       const b=a+v*.39;
       const t=m.vertex(add(o,[cos(b),.028+.037*sin(b*5),sin(b)],size),U,times(c,1+.126*sin(b*3)));
       if(v)m.tri(k,t-1,t)
     }
   }
   if(j%2===0)blossom(m,p,.036,r,true)
 }
 for(let i=0;i<42;i++){
   const z=T.WATER+.36+10.41*r(),x=i%2?8.23+r()*.48:1.55+.28*r();
   if(abs(x-T.spanX(z))<.96)continue;
   const p=track(z,x,0,-.24);
   for(let j=0;j<8;j++){
     const a=TAU*r();
     blade(m,p,[cos(a),0,sin(a)],.16+.1*r(),.016,1.81+1.16*r(),j%2?0x849b37:0x738a37)
   }
   const head=add(p,[.05,.59+.41*r(),0]);
   m.tube([p,head],[.016,.009],0x7d9445,0,4);
   m.tube([head,add(head,U,.18)],[.034,.029],0x804324,0,7)
 }
}
function roads(m,z0,z1,r){
 // Both lanes are cut out of the same ribbon, avoiding coplanar faces
 // at the fork. The upper span stops at the rails above the lower path.
 m.grid(40,30,(u,v,i)=>{
   const z=z0+v*(z1-z0),split=T.split(z),water=z>=T.WATER&&z<T.BANK;
   const bridge=abs(z-T.OVER)<6.5,x=(u*2-1)*((bridge?2.54:6.35)+split);
   const lane=abs(x)-split,margin=max(0,abs(lane)-1.77);
   const verge=bridge?0:T.smooth(margin/1.53)*(.28+.19*sin(z*1.95+x*1.15)+.15*sin(x*3.1+z*.91));
   let lift=verge-max(0,abs(x)-split-4.3)*1.58;
   if(water&&x>1.46)lift-=T.smooth((x-1.46)/.51)*2.1;
   if(z>=T.BANK&&z<T.MERGE&&x>1.69)lift=min(lift,-.13);
   if(i===0||i===40)lift=bridge?-.39:-4.3;
   const p=track(z,x,0,lift),f=along(z);
   const slope=(T.elevation(z+.17)-T.elevation(z-.17))/.34;
   const n=unit(add(U,f,-slope));
   const uv=.5+Math.sign(x)*T.clamp(lane/4.2,-.475,.475);
   const edge=T.smooth((abs(lane)-1.05)/1.44);
   m.vertex(p,n,mix([1.13,1.12,1.07],[.72,.88,.53],edge),uv,z*.21,M.trail)
 });
 for(let side of [-1,1]){
   for(let j=0;j<(z1-z0)*10;j++){
     const z=z0+r()*(z1-z0),lane=1.09+r()*1.62,x=side*(lane+T.split(z));
     if(z>15.5&&z<32&&x>1.26||abs(z-T.OVER)<6.4)continue;
     let p=track(z,x,0,-.021+.16*T.smooth((lane-1.77)/1.53));
     if(clearings.some(o=>distance(p,o)<1.14))p=track(z,x+side*1.21,0,.085);
     tuft(m,p,.12+r()*.34,r);
     if(j%8===0)fern(m,p,.19+r()*.78,r);
     if(j%11===2)rock(m,p,r()*.31+.09,r);
     if(j%29===3)mushroom(m,p,.14+r()*.27,0xd86024)
   }
   for(let j=0;j<(z1-z0)*1.4;j++){
     const z=z0+(j+r())/1.4;
     if(abs(z-T.OVER)<6.2||side===1&&z>14&&z<34)continue;
     const p=track(z,side*(3+r()*2.38+T.split(z)),0,.04);
     if(j%3===0)rock(m,p,.39+r()*.66,r);
     if(j%2)m.card(p,2,1.43,r()*PI,[626,685,625,454],M.leaves,0x879a65);
     if(j%4===0)wildTree(m,p,.22+r()*.55,8.35+r()*5.13,r);
     if(j%4===1)fern(m,p,1+r(),r)
   }
 }
 for(let j=0;j<(z1-z0)*12;j++){
   const z=z0+r()*(z1-z0),x=(r()-.5)*3.42+(r()>.5?1:-1)*T.split(z);
   if(z>16&&z<27&&x>1.45)continue;
   const p=track(z,x,0,.008);
   if(j%6===0)rock(m,p,.014+r()*.048,r);
   else{
     const a=r()*TAU,w=.022+.071*r(),d=[cos(a)*w,0,sin(a)*w],n=cross(d,U);
     const k=m.n,c=rgb([0xa0662e,0xd3984b,0x979341,0xae8553][j%4]);
     const edge=unit(add(U,n,3.8));
     for(const [u,v] of [[-1,0],[-.65,.31],[-.16,.5],[.49,.32],[1,0],[.44,-.29],[-.15,-.41],[-.64,-.25]]){
       const q=add(add(add(p,d,u),n,v),U,.006+.022*v*v+.009*u*u);
       m.vertex(q,edge,times(c,.83+.14*u+.13*v))
     }
     m.vertex(add(p,U,.003),U,times(c,.61));
     for(let i=0;i<8;i++)m.tri(k+8,k+i,k+(i+1)%8)
   }
 }
}
function wildTree(m,p,w,h,r){
 // Keep the living oak's ledge and skylight clear, including the last
 // curve of the path. Relocate a tree without reseeding its neighbours.
 if(distance(p,threshold)<3.05||distance(p,oldOakRoot)<2.57)
   p=add(add(p,homeTree.right,2.52),front,-3.96);
 // The exposed ridge carries a lower surrounding stand than the
 // valley. Keep the high pair above its neighbours, including the
 // downhill view back towards the moss steps.
 const ridge=T.smooth((p[1]-3.2)/4.3);
 h*=1-.47*ridge;
 const q=add(add(p,U,h),[r()-.5,0,r()-.5],3.1);
 const crown=random(Math.floor(abs(p[0]*7417+p[2]*4633)));
 const head=add(q,[crown()-.5,.74,crown()-.5],2.42);
 const drift=[crown()-.5,0,crown()-.5];
 const trunk=v=>add(mix(p,q,v),drift,sin(v*PI*2.4)*sin(v*PI)*1.13);
 const wood=[0xb7b895,0xb5ab94,0x959c89,0xcfbf9d][Math.floor(crown()*4)];
 m.tube([add(p,U,-5),p,add(p,U,1),trunk(.18),trunk(.32),trunk(.46),trunk(.6),trunk(.79),q,head],
   [w*1.3,w*1.51,w*1.07,w*.93,w*.84,w*.78,w*.73,w*.54,w*.32,.019],wood,M.bark,10);
 leaves(m,head,3.8+crown()*1.27,crown);
 const leader=add(q,[crown()-.5,.22,crown()-.5],3.7);
 m.tube([trunk(.79),add(mix(q,leader,.37),U,-.21),leader],
   [w*.43,w*.189,.013],0xb0a588,M.bark,7);
 leaves(m,leader,2.52,crown);
 for(let j=0;j<3;j++){
   const a=j*2.1+r(),dir=[cos(a),.51+r(),sin(a)],o=trunk(.32+.14*j),b=add(o,dir,1.66+r()*2.27);
   const fork=add(add(mix(o,b,.54),U,-.18-.48*crown()),cross(dir,U),crown()*.74-.37);
   m.tube([o,add(mix(o,fork,.47),U,-.13),fork,b],[w*.54,w*.42,w*.32,.034],0xa7ab98,M.bark,7);
   const second=add(add(mix(fork,b,.72),cross(dir,U),1.01),U,.21);
   m.tube([fork,add(mix(fork,second,.61),U,-.3),second],[w*.27,w*.15,.009],0xc0b29c,M.bark,6);
   leaves(m,second,1.88,crown);
   leaves(m,b,2.52+r()*2.86,r);
   const elbow=add(add(fork,cross(dir,U),-.68-crown()),U,.49+crown());
   m.tube([fork,add(mix(fork,elbow,.65),dir,.23),elbow],[w*.215,w*.098,.011],wood,M.bark,5);
   leaves(m,elbow,1.36+crown(),crown)
 }
}
// A curved stem carries opposite leaves. Individual folded blades keep
// their shape when the camera travels right over a fork.
function spray(m,p,dir,h,r){
 const side=unit(cross(dir,U));
 const fork=add(add(p,dir,.44*h),U,.13*h),tip=add(add(p,dir,h),U,.36*h);
 m.tube([p,fork,tip],[.024,.013,.002],0xbdad7a,M.bough,5);
 for(let i=0;i<9;i++){
   const k=i%2?1:-1,t=(i+1)/10;
   const o=t<.44?mix(p,fork,t/.44):mix(fork,tip,(t-.44)/.56);
   const vein=unit(add(add(dir,side,k*(.69+r()*1.14)),U,r()-.31));
   const w=unit(cross(vein,U)),n=unit(cross(w,vein));
   const len=(.16+r()*.14)*(1-.32*t),mid=add(add(o,vein,len*.51),U,.023);
   const end=add(add(o,vein,len),U,-.032);
   const c=rgb([0xa9bf50,0x849731,0x597330,0x83a03c,0x617c37][i%5]);
   for(const j of [-1,1]){
     const b=m.n,normal=unit(add(n,w,.39*j));
     m.vertex(o,normal,times(c,.54),0,0,M.blade);
     m.vertex(add(add(mid,w,j*.235*len),U,-.016),normal,c,1,.5,M.blade);
     m.vertex(end,normal,times(c,1.35),0,1,M.blade);
     m.vertex(mid,normal,times(c,1.16),0,.5,M.blade);m.quad(b,b+1,b+2,b+3)
   }
 }
}
function bough(m,t,k,p,f,l,r){
 const contact=limb(t,k),end=add(contact,U,-.167);
 const sign=(t.id+k)%2?-1:1;
 const at=(d,h=0,x=0)=>add(add(add(end,f,d),U,h),l,sign*x);
 const rise=.29+.13*k+.39*r(),bias=.059+r()*.151;
 const root=trunkAt(t,T.branchHeight(t,k)-rise-.167,p);
 const crotch=add(add(mix(root,end,.29),l,-bias*sign),U,.084);
 const joint=add(add(mix(root,end,.54),l,-bias*.55*sign),U,rise*.23);
 // Preserve a level palm-sized saddle while the outer twigs curl away
 // from the jump corridor. The far tip can point down or toward the light.
 const extension=.51+r()*.84,dip=.49-r()*.84,sweep=.48+r()*.53;
 const branch=[root,crotch,joint,at(-.19,-.026),end,at(.216,-.013,.019),
   at(.292+extension*.11,-.062,.087),at(.37+extension*.22,-.157+dip*.24,sweep*.34),
   at(.38+extension*.32,-.21+dip*.79,sweep*.72),at(.41+extension*.47,-.28+dip,sweep)];
 const radius=[.299+.049*r(),.258,.213,.183,.165,.141,.099,.063,.029,.006];
 m.tube(branch,radius,(j,u)=>times(rgb(0xf8e3c2),.85+.11*sin(5*u*TAU+j*.22)+.04*sin(j)),M.bough,16,1.31);
 // A split in the wood sweeps out of the landing line. A second, older
 // limb points down the path. Both share the seam at the trunk.
 const width=.7+.56*r();
 const fork=at(.052,-.111,-.456*width),outer=at(.31,-.159-.12*dip,-.86*width);
 m.tube([joint,at(-.163,-.09,-.24),fork,at(.18,-.087,-.68*width),outer,at(.49,-.13+dip,-1.07*width)],
   [.15,.113,.087,.055,.033,.004],0xe9d5a5,M.bough,9);
 const spine=unit(add(times(f,-1),l,(.42+r()*.92)*sign));
 const back=add(add(root,spine,1.33+r()*1.31),U,-.82+1.55*r());
 m.tube([root,add(mix(root,back,.3),U,.24),add(mix(root,back,.66),U,.27),back,add(add(back,spine,.77),U,.52)],
   [.255,.206,.158,.092,.008],0xc7c9a5,M.bough,10);
 leaves(m,add(add(back,spine,.91),U,.65),1.69,r);
 const stub=add(add(outer,l,-.38*sign),U,.52+r()*.47);
 m.tube([outer,add(mix(outer,stub,.54),f,.136),stub],[.037,.019,.004],0xdbcb97,M.bough,6);
 spray(m,stub,unit(add(l,f,.5)),.41,r);
 for(const [where,dir,len] of [[branch[7],.78,.41],[branch[8],.59,.48],[fork,-1.14,.47],[outer,-.56,.54],[back,1.4,.58]]){
   spray(m,where,unit(add(times(f,dir>0?.59:-.38),l,dir*sign)),len,r)
 }
 // Cushion moss and broken strips of lichen on the damp, upper surface.
 for(let j=0;j<21;j++){
   const i=1+Math.floor(r()*6),u=r(),a=(r()-.5)*2.12;
   const top=mix(branch[i],branch[i+1],u),w=radius[i]*(1-u)+radius[i+1]*u;
   const o=add(add(top,l,w*.92*sin(a)),U,w*.976*cos(a));
   const len=.047+.084*r();
   m.ell(o,[.07,.019+r()*.018,len],j%4===0?0xb7bd60:0x849435,M.lichen,6,l,U,f);
   if(j%4===0)for(let q=0;q<7;q++){
     const v=add(add(o,l,.08*(r()-.5)),f,.127*(r()-.5)),b=m.n;
     m.vertex(add(v,l,-.007),U,0x5c6421,0,0,M.lichen);
     m.vertex(add(v,l,.007),U,0x83862c,1,0,M.lichen);
     m.vertex(add(add(v,U,.041+.051*r()),l,r()*.057),U,0xcecd54,.5,1,M.lichen);
     m.tri(b,b+1,b+2)
   }
 }
}
function oak(m,t,r,accept){
 const p=base(t),other=base(T.partner(t)),f=unit(sub(other,p)),l=cross(f,U);
 const grow=random(58907+19337*t.id);
 const height=4.2+2.12*grow(),angle=grow()*TAU;
 const axis=unit(add(times(f,-1),l,(t.branch?-1:1)*(.46+grow())));
 const tip=add(trunkAt(t,12+height,p),axis,1.44);
 const hs=[-.6,0,.35,.72,1.14,1.65,2.35,3.2,4,4.8,5.6,6.45,7.3,8,8.8,9.7,10.6,11.3,12];
 const trunk=hs.map(y=>trunkAt(t,y,p)),widths=hs.map(h=>h<0?.77:trunkWidth(h));
 const split=add(add(trunk.at(-1),U,.91),axis,.18);
 const neck=add(mix(split,tip,.45),l,-.33);
 m.tube(trunk,widths,(j,u)=>times(rgb(0xfde9ce),.93+.064*sin(TAU*4*u-.25*j+angle)),M.oak,20,1.28);
 for(let j=0;j<9;j++){
   const a=j*TAU/9,d=[cos(a),0,sin(a)];
   m.tube([add(p,U,.68),add(add(p,d,.57),U,.12),add(p,d,1.05+r()*.46)],[.18,.14,.012],0xd0b28b,M.bark,6)
 }
 for(let k=0;k<3;k++)bough(m,t,k,p,f,l,random(41+t.id*137+k*61));
 // Cull the crown as a whole when the camera is inside its lower
 // forks. Clipping individual twigs would leave them hanging in the air.
 m=new Mesh(3072);
 m.tube([trunk[17],trunk[18],split,neck,add(mix(neck,tip,.65),f,-.21),tip],
   [.309,.32,.294,.209,.118,.016],0xe8dbc4,M.oak,16,1.28);
 // Keep the two leaders on the original seed. Successive subcrowns
 // have independent directions and heights, with a window over the gap.
 leaves(m,tip,3.18,r);leaves(m,neck,2.38,r);
 for(let j=0;j<6;j++){
   const a=angle+j*2.39996;
   const dir=unit(add([cos(a),0,sin(a)],f,-.73)),out=cross(dir,U);
   const origin=j<2?trunk[18]:j<4?split:neck;
   const span=1.97+grow()*1.54;
   const upward=1.82+grow()*1.6+.23*j+T.smooth((p[1]-3)/4)*1.03;
   const end=add(add(origin,dir,span),U,upward);
   const elbow=add(add(mix(origin,end,.39),out,grow()*.73-.36),U,-.21);
   const splitAt=add(add(mix(elbow,end,.49),out,.29),U,.16);
   const baseRadius=.216-.015*j;
   m.tube([origin,add(mix(origin,elbow,.54),U,.12),elbow,splitAt,end],
     [baseRadius,.84*baseRadius,.12,.063,.008],0xdac6a0,M.bark,8);
   leaves(m,end,1.84+grow()*1.14,grow);
   for(const side of [-1,1]){
     const join=side>0?elbow:splitAt;
     const leader=add(add(add(join,out,side*(.66+.77*grow())),U,.47+grow()*1.16),dir,.34+.43*grow());
     m.tube([join,add(mix(join,leader,.61),U,-.13),leader],[.069,.037,.005],0xc6b18c,M.bark,6);
     leaves(m,leader,1.34+grow()*.86,grow);
     if(j<2&&side>0)spray(m,join,out,.64,grow)
   }
 }
 accept({m,origin:split,radius:7,crown:true})
}
export function arch(d,z,angle,outside=0){
 const rx=T.PORTAL+(T.OUTER-T.PORTAL)*outside,ry=1.55+.42*outside;
 const crown=.38+.09*outside;
 return track(z,rx*sin(angle),0,crown+ry*cos(angle))
}
export function capPoint(d,j){
 const side=j%2?1:-1,z=d.z+.34+(d.end-d.z-.68)*(j/9);
 return track(z,side*(1.28+.11*cos(j)),0,.16+.11*sin(j*4))
}
function hollow(m,d,r){
 const length=d.end-d.z;
 // A separate inner lining faces the rider, including the flared rim and
 // roots below the surface. The crown uses the analytical collision ellipse.
 for(let outer=0;outer<2;outer++){
   m.grid(56,24,(u,v)=>{
     const a=(u-.5)*4.1,z=d.z+v*length;
     const n=unit(add(times(across(z),sin(a)),U,cos(a)*1.24));
     const p=arch(d,z,a,outer);
     const moss=outer?T.smooth((1.09-abs(a))/.65)*(.51+.28*sin(z*4+a*7)):0;
     const c=mix(outer?[1.02,.92,.72]:d.id?[.65,.85,.82]:[1.2,.89,.75],[.56,1.04,.26],moss);
     m.vertex(p,times(n,outer?1:-1),c,u*3,v*length*.46,outer?M.bark:d.id?M.bark:M.inner)
   })
 }
 for(const dir of [-1,1]){
   const z=dir>0?d.z:d.end;
   rim(m,d,z,dir);
   m.grid(72,10,(u,v)=>{
     const a=(u-.5)*4.06,n=times(along(z),-dir);
     const p=add(arch(d,z,a,v),n,sin(v*PI)*(.064+.053*sin(a*13)));
     m.vertex(p,n,d.id?0xc0c199:0xffe6c6,u*3,v,d.id?M.bark:M.wood)
   });
   for(let j=0;j<39;j++){
     const a=(r()-.5)*3.54;
     const p=arch(d,z,a,.83+r()*.16),h=.054+r()*.147;
     if(abs(a)>.6||j%3===0)m.ell(p,[h,h*.59,h],j%4?0x88af48:0x5b782c,M.moss,8);
     if(j%3===0)fern(m,p,.13+r()*.39,r);
     if(j%4===0){
       const v=arch(d,z,a,.23+r()*.32);
       const b=arch(d,z,a+.04,1);
       m.tube([add(b,along(z),-dir*.026),add(mix(v,b,.54),along(z),-dir*.129),v],
         [.025,.019,.005],0x51341a,0,4)
     }
   }
   for(const side of [-1,1]){
     const p=track(z,side*2.28,0,.03);
     rock(m,p,.68,r);fern(m,add(p,along(z),-dir*.41),.97,r);
     for(let i=0;i<5;i++){
       const a=side*(.4+i*.171);
       const root=arch(d,z,a,.99),q=track(z+dir*.15,side*(2.5+.09*i),0,.05);
       m.tube([root,arch(d,z+dir*.21,a+.26*side,1.09),q,add(add(q,across(z),side*.72),along(z),-.94*dir)],
         [.069,.113,.171,.037],0xb29b79,M.bark,8)
     }
   }
 }
 // The outer bark has long raised seams. Roots flare at either end,
 // with slivers of moss following the grain rather than crossing it.
 for(let j=0;j<23;j++){
   const a=(j-11)*.137;
   const ribs=Array.from({length:10},(_,i)=>arch(d,d.z+i*length/9,a+.018*sin(j+i*1.5),.979));
   m.tube(ribs,ribs.map((p,i)=>.039+.017*sin(j+i*2)),j%3===0?0x9eae61:0x9b7a56,M.bark,5)
 }
 for(let j=0;j<64;j++){
   const z=d.z+r()*length,side=j%2?1:-1;
   const a=side*(.43+.75*r());
   const p=arch(d,z,a,.99);
   if(j%2)m.ell(p,[.31,.109,.33],0x9acf67,M.moss,8);
   if(j%3===1)tuft(m,p,.16+r()*.16,r);
   if(j%5===0)fern(m,p,.53,r);
   let inner=track(z,side*(1.37+r()*.29),0,.028);
   if(distance(inner,clearings.at(-1))<.87)inner=track(z,side*1.71,0,.023);
   if(j%2)rock(m,inner,.069+r()*.23,r);
   if(j%4===0)m.card(inner,.39,.3,r()*PI,j%8===0?[427,52,385,338]:[835,901,403,285],M.litter);
   if(j%9===1){
     const q=arch(d,z,side*(.96+r()*.56),.018);
     for(let k=0;k<4;k++)m.ell(add(add(q,U,.105*k),along(z),sin(k*2)*.12),[.18,.047,.16],k%2?0xa35d32:0xe69759,M.wood,9)
   }
 }
 for(let j=0;j<10;j++){
   const p=capPoint(d,j);
   m.tube([add(p,U,-.39),p],[.024,.016],0xead7b7,0,7);
   m.ell(p,[.124,.059,.127],d.id?0x74ebce:0xffb03f,d.id?M.light:M.gloss,11)
 }
 if(d.id){
   m.grid(5,22,(u,v)=>{
     const z=d.z+length*v;
     m.vertex(track(z,1.3+.39*u+.11*sin(8*v),0,.018),U,0xb6f8e9,u,v,M.water)
   })
 }
}
function crossings(m,r){
 const {WATER,BANK,MERGE,OVER,spanX}=T;
 pondPlants(m);
 m.grid(16,30,(u,v)=>m.vertex(track(WATER+v*11,1.49+u*7.94,0,-.17),U,0xfffbfd,u,v,M.water));
 for(let j=0;j<24;j++){
   const z=WATER+j*.46,p=track(z,9.12,0,-.12);
   rock(m,p,.59+r(),r);
   if(j%3===0)fern(m,add(p,U,.34),1.26,r)
 }
 const pts=[];
 for(let j=0;j<=14;j++){
   const z=WATER+j*.411;
   pts.push(track(z,spanX(z),0,T.bridgeY(z-WATER)-.36))
 }
 m.tube(pts,pts.map((p,j)=>.37-.009*j/3),0xffe8c1,M.bark,12);
 for(const d of [7.18,8.98,11]){
   const p=track(WATER+d,spanX(WATER+d),0,T.bridgeY(d)-.342);
   m.ell(p,[.83,.347,.71],0xb5b7a3,M.stone,12);tuft(m,add(p,across(WATER+d),.67),.36,r)
 }
 m.grid(12,48,(u,v)=>{
   const z=BANK+v*(MERGE-BANK);
   m.vertex(track(z,spanX(z)+(u-.5)*5.1,0,-.017),U,0xeaf0db,u,z*.21,M.trail)
 });
 for(const z of T.LINKS)for(let j=0;j<=28;j++){
   const x=(j/28*2-1)*T.split(z);
   const p=track(z,x,0,-.114);
   m.tube([add(p,along(z),-.772),add(p,along(z),.772)],[.154,.154],0xffdea6,M.bark,7)
 }
 for(const side of [-1,1]){
   const a=track(OVER-5.8,side*2.18,0,-.28),b=track(OVER+5.8,side*2.18,0,-.28);
   m.tube([a,b],[.25,.25],0xcbb58d,M.bark,8);
   for(let j=0;j<=6;j++){
     const p=track(OVER-5.8+11.6*j/6,side*2.23);
     const lower=T.routePoint(T.UNDER);
     const offset=(p[2]-lower.y)*lower.tx-(p[0]-lower.x)*lower.ty;
     const depth=abs(offset)<2.45?-.39:-5.7;
     m.tube([add(p,U,depth),add(p,U,.64)],[.2,.133],0xe8c98f,M.bark,8);
     if(j%2===0)fern(m,p,.55,r)
   }
   m.tube([add(a,U,.8),add(b,U,.8)],[.078,.078],0xdeba83,M.bark,8)
 }
 for(let j=0;j<30;j++){
   const z=OVER-5.93+j*.4,a=track(z,-2.36,0,-.177),b=track(z,2.36,0,-.177);
   m.tube([a,b],[.205,.205],j%2?0xa38c71:0xe6bf8c,M.bark,8)
 }
 for(const h of T.hurdles){
   const p=add(base(h),U,h.h*.47);
   m.tube([add(p,across(h.z),-.94),p,add(p,across(h.z),.94)],[h.h*.51,h.h*.53,h.h*.46],0xffcc98,M.bark,10)
 }
}
// The old oak stands beyond the verge on the last bend. Its opening is
// not a third obstacle on the path through the two fallen trunks.
const oldOakZ=T.LENGTH-.2;
const front=unit(add(times(along(oldOakZ),-.88),across(oldOakZ),-.53));
const oldOakRoot=track(oldOakZ,3.54);
export const homeTree=makeOakFrame(oldOakRoot,front);
export const threshold=homeTree.door;
function oldOak(m){
 const r=random(1731),p=oldOakRoot;
 house(m,homeTree);
 for(let i=0;i<13;i++){
   const a=i/13*TAU,dir=[cos(a),0,sin(a)];
   if(distance(dir,front)>.826){
     const n=cross(U,dir);
     m.tube([add(p,U,1.96+.48*sin(i)),add(add(p,U,.68),dir,1.27),
       add(add(add(p,U,.21),dir,1.87),n,.43*sin(i)),add(p,dir,2.52)],
     [.367,.34,.213,.043],0xdfc79a,M.oak,10)
   }
   const from=add(p,U,3.98+.414*i);
   const elbow=add(add(from,dir,1.31),U,.34*sin(i*7.7));
   const tip=add(add(from,dir,2.51+.483*r()),U,1.55+1.67*r());
   m.tube([from,elbow,mix(elbow,tip,.423),tip],[.41,.331,.17,.052],0xe9cea5,M.oak,9);
   leaves(m,tip,3.98,r);
   spray(m,mix(tip,elbow,.45),dir,.78,r)
 }
}
// Conservative bounds include leaf sway and a loaded branch. Compute
// them once on upload, keeping the per-frame work independent of polycount.
function bounds(m){
 const low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity];
 for(let i=0;i<m.n*12;i+=12)for(let j=0;j<3;j++){
   const x=m.v[i+j];if(x<low[j])low[j]=x;if(x>high[j])high[j]=x
 }
 return {middle:mix(low,high,.5),extent:add(times(sub(high,low),.5),[.47,.32,.47])}
}
export function forest(upload){
 const accept=chunk=>{
   if(chunk.radius<80)Object.assign(chunk,bounds(chunk.m));
   upload(chunk)
 };
 const r=random(97148);
 const section=(z,radius,fill,isHollow=false)=>{
   const m=new Mesh();fill(m);
   accept({m,origin:track(z),radius,isHollow})
 };
 section(0,100,m=>{
   m.grid(48,2,(u,v)=>m.vertex([cos(u*TAU)*49,(v-.5)*116,sin(u*TAU)*49],U,0xffffff,u*6,v,M.sky));
   m.grid(24,16,(u,v)=>m.vertex([(u-.5)*94,-3.96,(v-.5)*71],U,0x535f3c,u*19,v*13,M.moss));
 });
 for(let i=0;i<21;i++){
   const z=i*7.5;
   section(z+3.75,11,m=>{
     roads(m,z,z+7.5,r);borders(m,z);verge(m,z);
     for(const t of T.trees)if(t.z>=z&&t.z<z+7.5)oak(m,t,r,accept)
   })
 }
 for(const d of T.dens)section((d.z+d.end)/2,8,m=>hollow(m,d,r),true);
 section(25,100,m=>crossings(m,r));
 section(oldOakZ,14,oldOak)
}
