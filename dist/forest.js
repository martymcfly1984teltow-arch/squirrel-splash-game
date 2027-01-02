import * as T from './trail.js';
import {LOG,logX,logHeight,logSlope} from './windfall.js';
import {BROOK_STEPS,brookRows,lilyPads,frogPad} from './water.js';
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
 const bow=sin(h*PI*.25);
 // The windward side of each segment grows a little faster.
 const shoulder=bow*bow*sin(.53*h+1.65*t.id);
 const drift=(.142+.067*sin(t.id*4.05))*bow+.084*shoulder;
 const twist=.071*bow*sin(.93*h+t.id*1.83)-.045*shoulder;
 return add(root,[drift*cos(a)-twist*sin(a),y,drift*sin(a)+twist*cos(a)])
}
export const trunkWidth=T.stemWidth;
// The two routes from each trunk share a root. Reuse terrain samples when the four
// paws independently probe a curved bough each frame.
const spans=T.boughs.map(t=>{
 const from=base(t),to=base(T.partner(t));
 const right=unit(cross(sub(to,from),U));
 return {from,to,right}
});
export function limb(t,k,inset=0){
 const {from,to}=spans[T.limbIndex(t)],p=mix(from,to,T.limbFraction(t,k,inset));
 p[1]+=T.branchHeight(t,k)+T.branchLift(t,k,inset);
 return p
}
export function branchSection(t,k,inset=0){
 const {right}=spans[T.limbIndex(t)],slope=T.branchProfile(t,k).grade+T.branchSlope(t,k,inset);
 const axis=unit([right[2],slope,-right[0]]);
 const up=cross(right,axis),radius=T.woodRadius(t,k,inset);
 return {right,up,axis,radius,center:add(limb(t,k,inset),up,-radius)}
}
// A lower landing passes the end of the tier above it. Slip beside the
// wood, then return to the saddle with zero lateral speed at paw contact.
// The aiming trace and the rig share this path, including the vertical arc.
export function airPoint(from,to,arc,t){
 const point=add(mix(from,to,t),U,4*arc*t*(1-t));
 const drop=from[1]-to[1];
 if(drop<2.3)return point;
 const right=unit(cross(sub(to,from),U)),forward=cross(U,right);
 const turn=T.smooth(t/.39)*T.smooth((1-t)/(drop>6?.22:.30));
 return add(add(point,right,.58*turn),forward,.08*turn)
}
export function cachePoint(o){
 if(o.kind==='gold')return add(limb(T.trees.find(t=>t.pair===o.tree&&t.branch===1),2),U,.37);
 const h=o.kind==='dig'?.07:.204;
 return track(o.z,o.x,o.side,h)
}
export const toolPoint=o=>track(o.z,o.x,0,.235);
export const hammer=()=>toolPoint(T.treasure);
const flecks=[0xa8ac45,0x718436,0xb5b642,0x606829,0xb0a361,0x8c992f];
function tuft(m,p,size,r){
 // Small tufts use four blades. Consume the same seed sequence so tree
 // silhouettes and landmarks stay put when the detail level changes.
 for(let j=0;j<7;j++){
   if(j>=(size<.3?4:5)){r();r();r();continue}
   const a=r()*TAU,d=[sin(a),0,cos(a)],x=cross(d,U),o=add(p,d,r()*size*.34);
   const length=size*(.35+r()*.65),c=rgb(flecks[j%6]),b=m.n;
   const n=unit(add(U,d,-.64));
   m.vertex(add(o,x,-size*.064),n,times(c,.49));m.vertex(add(o,x,size*.064),n,times(c,.62));
   m.vertex(add(add(o,d,length*.55),U,length),n,c,.5,1,M.sedge);m.tri(b,b+1,b+2)
 }
}
function fern(m,p,h,r,close=false){
 const a=r()*PI;
 if(distance(p,threshold)<2.06){
   r();r();r();return
 }
 for(let j=0;j<3;j++){
   const angle=a+j*PI/3,lean=h*(r()-.5)*.8;
   if(!close){
     m.card(p,h*1.52,h,angle,[8,867,395,362],M.fern,0xe1e6cb,lean);
     continue
   }
   // Only the fronds within reach need a flexible midrib. Keep the
   // original texture rectangle, seeded azimuth and planted baseline.
   const across=[cos(angle),0,sin(angle)],out=cross(U,across),n=unit(add(U,out,.32));
   m.grid(1,2,(u,v)=>{
     const axis=add(add(p,U,h*v),out,lean*v*v);
     m.vertex(add(axis,across,(u-.5)*h*1.52),n,0xe1e6cb,(8+395*u)/1254,(1229-362*v)/1254,M.fern)
   })
 }
}
// Small gravel only needs a pair of irregular rings. Share the poles
// and the seam so there are no collapsed triangles on top of each stone.
const pebble=Array.from({length:5},(_,i)=>[cos(TAU*i/5),sin(TAU*i/5)]);
function rock(m,p,h,r){
 const w=h*(1+r()*.5),rise=h*(.5+r()*.36),c=r()>.36?0x89857a:0x696b46;
 if(h>=.09)return m.ell(p,[w,rise,h],c,M.stone,h<.33?6:8);
 const top=m.vertex(add(p,U,rise),U,c,.5,.5,M.stone);
 const bottom=m.vertex(add(p,U,-rise),[0,-1,0],c,.5,.5,M.stone);
 for(const [a,b] of pebble)for(const side of [1,-1]){
   const y=.42*side+.13*a,f=.87+.082*b;
   m.vertex(add(p,[w*a*f,rise*y,h*b*f]),unit([a/w,y/rise,b/h]),c,.5+.47*a,.5+.47*b,M.stone)
 }
 for(let i=0;i<5;i++){
   const a=top+2+2*i,b=top+2+2*((i+1)%5);
   m.tri(top,b,a);m.quad(a,b,b+1,a+1);m.tri(bottom,a+1,b+1)
 }
}
const lanes=T.boughs.filter(t=>!t.branch).map(t=>{
 const root=base(t),line=sub(base(T.partner(t)),root);return {root,line}
});
function leaves(m,p,h,r,birch=false){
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
   h=max(0,min(h,(gap-1.11)*1.09))
 }
 const a=r()*TAU;
 // The upper parts of a crown catch more light than the inner boughs.
 // Sample in world space so colour drifts gradually across the wood.
 const opening=.5+.5*cos(.38*p[0]-.21*p[2]+p[1]*.53);
 const shade=mix(rgb(0x85a697),rgb(0xdbd47e),opening*(.72+.28*T.smooth((p[1]-6)/12)));
 // Spread the leaf fans along the outside of a rounded crown. Four
 // samples per fan group keep all existing path seeds unchanged.
 for(let j=0;j<3;j++){
   const lean=r()-.5;
   if(h<.24)continue;
   const angle=a+j*2.39996+.41*lean,side=[cos(angle),0,sin(angle)];
   const o=add(add(p,U,h*(-.36+.142*j-.09*abs(lean))),side,h*(j-1)*.218);
   const tint=mix(rgb([0x748970,0xb2b775,0xf4e7ac][j]),shade,.36);
   const fan=(.92+.19*cos(a*3+lean))*(birch?.79:1);
   if(birch){tint[0]*=1.07;tint[1]*=1.16;tint[2]*=.84}
   m.card(o,h*(1.16-.11*j+.29*lean)*fan,h*(.72+.29*lean)/fan,angle,[630,674,621,484],M.leaves,
     tint,h*(lean*.89+.35));
   // Break up the top outline with a small offset fan, never a new
   // layer over the jump lane. No extra random draws change the trail.
   if(j===2&&h>1.82){
     const q=add(add(o,side,-.41*h),U,h*(.12-.13*lean));
     m.card(q,h*.51,h*.39,angle+.94,[630,674,621,484],M.leaves,mix(shade,rgb(0xe4ebb4),.58),.11*h)
   }
 }
}
function mushroom(m,p,h,c){
 const q=add(p,U,h*.89);
 m.tube([p,q],[h*.145,h*.095],0xf7dec2,0,4);
 m.ell(q,[h*.59,h*.32,h*.57],c,0,7);
 m.ell(add(q,U,-h*.115),[h*.57,h*.125,h*.55],0xffdea6,0,6)
}
// Reserve the ground around a cache for the mound and the two digging
// paws. Move the verge out locally without reseeding the rest of the wood.
const clearings=[...T.curios.map(o=>track(o.z,o.x,o.side)),...T.finds.filter(o=>o.kind==='dig').map(o=>track(o.z,o.x,o.side)),
 ...T.denTools.map(o=>track(o.z,o.x))];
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
 for(let j=0;j<(water?1:3);j++){
   const a=j*2.39+r()*.42,axis=[cos(a),0,sin(a)];
   const root=add(q,axis,j*.069),tip=add(add(root,axis,.081),U,height*(.61+.56*r()));
   if(!water){
     m.tube([root,tip],[.008,.004],0x758542,0,3);
     for(const side of [-1,1])blade(m,mix(root,tip,.31),times(axis,side),.093,.027,.54,0x829e43)
   }
   // The receptacle is hidden below the petals. One open fan replaces
   // a sphere, leaving the vertex budget for near-field path detail.
   const center=m.vertex(add(tip,U,.024),U,0xffc333);
   for(const [x,z] of pebble)m.vertex(add(tip,[x,0,z],.024),unit([x,.32,z]),0xe68c11);
   for(let i=0;i<5;i++)m.tri(center,center+1+(i+1)%5,center+1+i);
   for(let i=0;i<(water?15:5);i++){
     const a=i*2.39996+.17*j;
     const len=water?.154-i*.005:.057+r()*.024;
     blade(m,tip,[sin(a),0,cos(a)],len,len*.39,water?.19+.068*i:.08+.34*r(),tint)
   }
 }
}
// Give the broken end and the axe room. Replant at the outer edge so the
// sequence of seed draws, including the rest of the trail, stays unchanged.
const nearHeel=z=>z>LOG.start-.92&&z<LOG.heel+2.42;
const plantLane=(z,x)=>x<0&&nearHeel(z)?-2.57+.39*x:x;
function borders(m,z0){
 const r=random(73+Math.floor(z0*91));
 for(const side of [-1,1])for(let i=0;i<5;i++){
   const z=z0+1.5*(i+r());
   if(abs(z-T.OVER)<T.HALF_DECK+.2||side>0&&z>T.WATER-.55&&z<T.MERGE||T.dens.some(o=>z>o.z&&z<o.end))continue;
   const lane=side*(1.46+.47*r());
   const p=track(z,plantLane(z,lane),side,-.027);
   if(clearings.some(o=>distance(p,o)<.78)||byHome(p))continue;
   blossom(m,p,.28+r()*.27,r)
 }
}
// Close silhouettes on the shoulder of the path. UV.y is the bend weight.
// A separate seed leaves the rest of the woodland unchanged across updates.
function verge(m,z0){
 const r=random(22771+Math.round(z0*83));
 for(const side of [-1,1])for(let i=0;i<8;i++){
   const z=z0+.9375*(i+.22+.55*r());
   if(z>T.LENGTH-5.5||abs(z-T.OVER)<T.HALF_DECK+.2||side>0&&z>T.WATER-.55&&z<T.MERGE||T.dens.some(o=>z>o.z-.4&&z<o.end+.4))continue;
   const p=track(z,plantLane(z,side*(1.19+.57*r())),side,-.028);
   if(clearings.some(o=>distance(p,o)<.73)||byHome(p))continue;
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
 // One anchor per clump keeps petals, pollen and pads together in a wave.
 const anchor=(start,p,reed=false)=>{
   for(let j=start*12;j<m.n*12;j+=12){
     m.v[j+9]=p[0];m.v[j+10]=p[2];m.v[j+11]=reed?M.sedge:M.lily;
     if(reed){m.v[j+9]=.5;m.v[j+10]=T.clamp(m.v[j+1]-p[1],0,1)}
   }
 };
 for(const pad of [...lilyPads,frogPad]){
   const {x,z}=pad;
   const p=track(z,x,0,-.145),start=m.n;
   const k=m.vertex(p,U,0x487632);
   for(let j=0;j<=22;j++){
     const a=j*.267;
     const u=m.vertex(add(p,[.217*cos(a),.011+.006*sin(4*a),.201*sin(a)]),U,
       j%2?0x71a047:0x5c8e46);
     if(j)m.tri(k,u-1,u)
   }
   if(pad!==frogPad)blossom(m,add(p,across(z),-.19),.059,random(342+Math.round(z*61)),true);
   anchor(start,p)
 }
 for(let j=0;j<42;j++){
   const z=T.WATER+.47+(T.CHANNEL-1.09)*r(),x=1.67+7.13*r();
   if(abs(x-T.spanX(z))<1.17||lilyPads.some(o=>Math.hypot(z-o.z,x-o.x)<.54))continue;
   const p=track(z,x,0,-.149),start=m.n;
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
   if(j%2===0)blossom(m,p,.036,r,true);
   anchor(start,p)
 }
 for(let i=0;i<42;i++){
   const z=T.WATER+.36+(T.CHANNEL-.59)*r(),x=i%2?8.23+r()*.48:1.55+.28*r();
   if(abs(x-T.spanX(z))<.96)continue;
   const p=track(z,x,0,-.24),start=m.n;
   for(let j=0;j<8;j++){
     const a=TAU*r();
     blade(m,p,[cos(a),0,sin(a)],.16+.1*r(),.016,1.81+1.16*r(),j%2?0x849b37:0x738a37)
   }
   const head=add(p,[.05,.59+.41*r(),0]);
   m.tube([p,head],[.016,.009],0x7d9445,0,4);
   m.tube([head,add(head,U,.18)],[.034,.029],0x804324,0,7);
   anchor(start,p,true)
 }
}
// Follow the local grade at each point, including on the two inner
// shoulders by the creek. Keep the centre of the trail walkable.
function floorDetail(m,z0){
 const r=random(26341+Math.round(z0*421));
 const dry=(z,sign)=>z>1.3&&z<T.LENGTH-4.3&&abs(z-T.OVER)>T.HALF_DECK+.63&&
   !(sign>0&&z>T.WATER-.7&&z<T.MERGE+.6)&&!T.LINKS.some(k=>abs(z-k)<1.12);
 const hues=[0x724524,0xac6f39,0xd39857,0x9a592a,0x7d622a,0xbc8e58];
 for(const sign of [-1,1]){
   for(let j=0;j<5;j++){
     const z=z0+1.5*(j+r());
     if(!dry(z,sign))continue;
     const dir=sign*(T.split(z)>3.96&&j%2?-1:1);
     const shoulder=.38+1.08*r()+.36*T.flare(z);
     for(let i=0;i<6;i++){
       const a=TAU*r(),length=.067+.134*r(),width=length*(.34+.31*r());
       const lane=dir*(shoulder+.5*(r()-.5)),at=z+.74*(r()-.5);
       const p=track(at,lane,sign,.008+r()*.004);
       if(byHome(p)||clearings.some(q=>distance(q,p)<.32))continue;
       const color=rgb(hues[Math.floor(r()*hues.length)]),curl=(r()-.5)*.81;
       const d=along(at),b=across(at),ca=cos(a),sa=sin(a);
       const n=unit(add(U,d,(T.elevation(at-.1)-T.elevation(at+.1))*5));
       // A raised, folded blade. The fragment shader cuts the lobes
       // and draws the ribs. Wind cannot move these fallen leaves.
       m.grid(1,2,(u,v)=>{
         const x=(2*u-1)*length,y=(2*v-1)*width;
         const dx=x*ca-y*sa,dz=x*sa+y*ca;
         const q=add(add(p,b,dx),d,dz);
         q[1]+=T.elevation(at+dz)-T.elevation(at)+abs(y)*(.24+curl*(v-.5));
         m.vertex(q,unit(add(n,b,.21*(1-2*v))),color,u,v,M.oakLeaf)
       })
     }
   }
   for(let j=0;j<2;j++){
     const z=z0+3.75*(j+.21+.58*r());
     if(!dry(z,sign)||T.flare(z)>.72||T.dens.some(o=>z>o.z-.6&&z<o.end+.6))continue;
     const dir=sign*(T.split(z)>4&&j?-1:1);
     const len=1.48+1.36*r(),angle=(r()-.5)*1.44,phase=r()*TAU;
     const at=(t,fork=0)=>{
       const u=z+t*angle+.13*sin(phase+9*t)+fork;
       const outer=dir<0&&nearHeel(z)?1.35:0;
       return track(u,dir*(2.18+outer-t*len+.068*sin(t*16+phase)),sign,
         -.002+.016*sin(11*t+phase)+.093*(1-T.smooth(t*4))-.054*T.smooth((t-.85)/.15))
     };
     if(byHome(at(0),.9)||clearings.some(q=>distance(q,at(.43))<.64))continue;
     const spine=Array.from({length:8},(_,k)=>at(k/7));
     m.tube(spine,[.157,.112,.094,.084,.057,.049,.034,.009],0xd0b8a5,M.root,6,.49);
     const fork=angle>0?-.63:.63;
     m.tube([spine[2],at(.35,fork*.32),at(.57,fork*.71),at(.64,fork)],
       [.05,.043,.025,.006],0xb79c82,M.root,4,.34);
     rock(m,track(z+.36,dir*(.55+.87*r()),sign,-.023),.052+.036*r(),r)
   }
   // A windfall lies parallel to the bank with a broken branch and
   // a visible cut end. Keep it off crossroads and away from finds.
   const z=z0+3.7;
   if(sign<0&&nearHeel(z))continue;
   if((Math.floor(z0/7.5)%2?1:-1)!==sign||!dry(z-1.6,sign)||!dry(z+1.6,sign)||
     T.dens.some(o=>z>o.z-2.1&&z<o.end+2.1)||T.flare(z)>.48)continue;
   const dir=sign*(z>T.SOURCE&&z<T.SINK?-1:1);
   const trunk=[-1.68,-.96,-.41,.4,1.52].map((t,k)=>track(z+t,dir*(1.9+.16*t+.08*sin(k*2)),sign,.165+.047*k));
   if(trunk.some(p=>byHome(p,1)||clearings.some(q=>distance(p,q)<.61)))continue;
   m.tube(trunk,[.196,.248,.251,.18,.166],0x927c63,M.root,9);
   for(const i of [0,4]){
     const end=trunk[i],f=unit(sub(end,trunk[i?3:1])),a=unit(cross(U,f)),b=cross(f,a);
     const w=i?.162:.19;
     m.ell(end,[w,w,.018],0xb49164,M.endGrain,6,a,b,f)
   }
   const q=add(add(trunk[2],U,.52),across(z),dir*.36);
   m.tube([trunk[2],add(mix(q,trunk[2],.54),U,.064),q],[.09,.071,.028],0xae906b,M.root,5);
   fern(m,add(trunk[1],U,-.064),.48,r)
 }
}
// Give the tangent of the oak circuit and the trail the same earth grain.
// The two grids use different coordinates away from the clearing. Here
// both sample one frame, including the wrap at the end of the forest.
const gateway=T.routePoint(0);
function clearingSoil(m,p,n,tint,u,v,cycle){
 const dx=p[0]-gateway.x,dz=p[2]-gateway.y;
 const across=dz*gateway.tx-dx*gateway.ty,along=dx*gateway.tx+dz*gateway.ty;
 const blend=T.smooth((7.3-abs(along))/2.4)*T.smooth((across+2.55)/2.1)*T.smooth((5.95-across)/2.05);
 const earth=T.clamp(.5+(across-.86)/12,.12,.88);
 const ink=mix(tint,[1.13,1.12,1.07],blend);
 m.vertex(p,n,ink,u+blend*(earth-u),v+blend*(cycle+along*.21-v),M.trail)
}
function roads(m,z0,z1,r){
 // Both lanes are cut out of the same ribbon, avoiding coplanar faces
 // at the fork. The upper span stops at the rails above the lower path.
 const start=T.OVER-T.HALF_DECK,end=T.OVER+T.HALF_DECK;
 // Stop the earth ribbon at each abutment. The gaps in the planking
 // are open to the lower trail, not painted lines over a dirt road.
 // Close samples on the cut banks, longer strips on undivided paths.
 const density=z0<T.MERGE&&z1>T.BANK?4.1:z0<T.SINK+1&&z1>T.SOURCE-1?3.2:2.12;
 const pavement=(lo,hi)=>m.grid(36,Math.ceil((hi-lo)*density),(u,v,i)=>{
   const z=lo+v*(hi-lo),split=T.split(z),water=z>=T.WATER&&hi<=T.BANK;
   // Extend the same ribbon all the way to the outer bank. No second
   // path, overlapping grass skirts or vertical cut through the junction.
   const gap=lo>=T.BANK&&z<T.MERGE?T.spanX(z):0;
   const shoulder=T.smooth((abs(z-T.OVER)-T.HALF_DECK)/3.48);
   const x=(u*2-1)*(2.54+3.81*shoulder+split)+max(0,2*u-1)*gap;
   const lane=max(-x,x-gap)-split,widen=1.02*T.flare(z),margin=max(0,abs(lane)-2.36-widen);
   const verge=shoulder*T.smooth(margin/1.67)*(.26+.139*sin(z*1.61+x*.95)+.11*sin(x*2.7+z*.85));
   let lift=verge-max(0,lane-4.3)*1.58;
   if(z>T.SOURCE-1&&z<T.SINK+1&&abs(x)<4){
     const stream=T.brookAt(T.clamp(z,T.SOURCE,T.SINK));
     const dx=abs(x-stream.x),cut=T.smooth((z-T.SOURCE+.84)/.84)*T.smooth((T.SINK+.84-z)/.84);
     // Keep a low verge between the water and the playable inner lane.
     lift*=1-cut;
     lift+=cut*(stream.y-T.elevation(z)-.255)*(1-T.smooth((dx-stream.width+.065)/.58))
   }
   if(water&&x>1.46)lift-=T.smooth((x-1.46)/.51)*2.1;
   if(gap&&x>=0&&x<=gap+2.36)lift=0;
   if(x>gap+2.68&&lo>=T.BANK&&z<T.UNDER+6.6){
     const inlet=T.smooth((T.UNDER+6.6-z)/2.13);
     lift-=inlet*T.smooth((x-gap-2.68)/.86)*1.06
   }
   if(i===0||i===36)lift=-.39-3.91*shoulder;
   const p=track(z,x,0,lift),f=along(z);
   if(x>1.3&&byHome(p,1.35)){
     // Sink the old verge into the clearing. Preserve the playable
     // shoulder of the approach to the clearing.
     const blend=T.smooth((x-2.39)/.78)*T.smooth((T.HOME_RADIUS+T.HOME_WIDTH/2+1.32-homeDistance(p))/1.32);
     p[1]=min(p[1],p[1]*(1-blend)-.046*blend)
   }
   const slope=(T.elevation(z+.17)-T.elevation(z-.17))/.34;
   const n=unit(add(U,f,-slope));
   const joined=1-T.smooth((split-2.22)/1.43);
   const centre=gap*.5+Math.sign(x)*split*(1-joined);
   const uv=.5+T.clamp((x-centre)/(5.25+1.17*widen+1.58*gap+2.55*joined*split),-.475,.475);
   const edge=T.smooth((max(lane,-lane*(1-joined))-1.29-widen)/1.44);
   let tint=mix([1.13,1.12,1.07],[.72,.88,.53],edge);
   // Contact shade softens and shifts towards the path as the wood rises.
   // Bake it into the dirt instead of adding a coplanar translucent strip.
   if(z>LOG.start-.54&&z<LOG.tip+.76&&x<0){
     const gap=max(0,logHeight(z)-.7);
     const width=.89+.23*gap,dx=x-logX(z)-.1-.18*gap;
     const fade=T.smooth((z-LOG.start+.54)/.89)*T.smooth((LOG.tip+.76-z)/1.21);
     tint=times(tint,1-.58*fade*T.smooth(1-abs(dx)/width)/(1+.66*gap))
   }
   const length=z*39/T.LENGTH;
   if(z<9||z>T.LENGTH-9)clearingSoil(m,p,n,tint,uv,length,z<9?0:39);
   else m.vertex(p,n,tint,uv,length,M.trail)
 });
 if(z0<T.BANK&&z1>T.BANK){pavement(z0,T.BANK);pavement(T.BANK,z1)}
 else if(z0<start)pavement(z0,min(z1,start+.018));
 if(z1>end)pavement(max(z0,end-.018),z1);
 for(let side of [-1,1]){
   for(let j=0;j<(z1-z0)*10;j++){
     const z=z0+r()*(z1-z0),lane=1.09+1.04*T.flare(z)+r()*1.62,x=side*(lane+T.split(z));
     if(z>T.WATER-.5&&z<T.MERGE&&x>1.26||abs(z-T.OVER)<T.HALF_DECK+.2)continue;
     let p=track(z,plantLane(z,x),0,-.021+.16*T.smooth((lane-1.77)/1.53));
     if(clearings.some(o=>distance(p,o)<1.14))p=track(z,x+side*1.21,0,.085);
     const mesh=byHome(p,.6)||side>0&&z>T.LENGTH-6.1?spare.clear():m;
     tuft(mesh,p,.12+r()*.34,r);
     if(j%8===0)fern(mesh,p,.19+r()*.78,r,lane<1.73);
     if(j%11===2)rock(mesh,p,r()*.31+.09,r);
     if(j%29===3)mushroom(mesh,p,.14+r()*.27,0xd86024)
   }
   for(let j=0;j<(z1-z0)*1.4;j++){
     const z=z0+(j+r())/1.4;
     if(abs(z-T.OVER)<T.HALF_DECK+.2||side===1&&z>T.WATER-2&&z<T.MERGE)continue;
     const p=track(z,side*(3+r()*2.38+T.split(z)),0,.04);
     const mesh=byHome(p,1.48)?spare.clear():m;
     if(j%3===0)rock(mesh,p,.39+r()*.66,r);
     if(j%2)mesh.card(p,2,1.43,r()*PI,[626,685,625,454],M.leaves,0x879a65);
     if(j%4===0)wildTree(mesh,p,.22+r()*.55,8.35+r()*5.13,r);
     if(j%4===1)fern(mesh,p,1+r(),r)
   }
 }
 for(let j=0;j<(z1-z0)*12;j++){
   const z=z0+r()*(z1-z0),x=(r()-.5)*3.42+(r()>.5?1:-1)*T.split(z);
   if(z>T.WATER&&z<T.BANK&&x>1.45||abs(z-T.OVER)<T.HALF_DECK)continue;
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
const deckForward=along(T.OVER),deckAcross=across(T.OVER);
// Each flower and its visiting butterfly share the same stem, even when
// the leaf cards sway in the wind.
export const nectar=[5,13,16,25,36,39,42,51,54,59].map(index=>{
 const z=index*2.95+.7,side=z>T.FORK&&z<T.JOIN?(index%2?1:-1):0;
 const root=track(z,(index%2?-1:1)*1.58,side,.015);
 return {index,z,root,tip:add(root,U,.388+.085*sin(index))}
});
function flowers(m,z0){
 for(const {root,tip,index,z} of nectar){
   if(z<z0||z>=z0+7.5)continue;
   m.tube([root,add(mix(root,tip,.45),[1,0,0],.033),tip],[.009,.008,.006],0x819d36,M.solid,4);
   m.ell(tip,[.042,.024,.042],0xf3b732,M.solid,6);
   for(let j=0;j<7;j++){
     const a=TAU*j/7;
     blade(m,tip,[sin(a),0,cos(a)],.116,.048,.12+.17*sin(a),index%3?0xffecba:0xdb93ee)
   }
 }
}
const inBridgeStand=p=>abs(p[0]*deckForward[0]+p[2]*deckForward[2])<T.HALF_DECK+3.1&&
 abs(p[0]*deckAcross[0]+p[2]*deckAcross[2])<5.4;
// Across the bends a shortcut through the crowns can pass several metres
// outside the trail. Clear the real chords, including the seam at station
// zero, from the underside of the first branch up through all three jumps.
const canopyLanes=spans.filter((_,i)=>T.boughs[i].id<T.partner(T.boughs[i]).id)
 .map(({from,to})=>{
   const [dx,dy,dz]=sub(to,from);
   return {from,dx,dy,dz,inv:1/(dx*dx+dz*dz)}
 });
function blocksCanopy(points,radius){
 const clearance=(.97+radius)**2;
 for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],n=Math.ceil(distance(a,b)/.45);
   for(let j=0;j<=n;j++){
     const [x,y,z]=mix(a,b,j/n);
     for(const {from,dx,dy,dz,inv} of canopyLanes){
       const u=x-from[0],v=z-from[2],t=T.clamp((u*dx+v*dz)*inv,0,1);
       if(y-from[1]-dy*t>1.7&&(u-t*dx)**2+(v-t*dz)**2<clearance)return true
     }
   }
 }
 return false
}
// Keep the low sprays out of the line of sight from the uphill chase
// camera to the take-off lip. Preserve the limbs and their random seeds.
const logClearing=track((LOG.heel+LOG.tip)/2,LOG.x,0,logHeight(LOG.tip)+1.6);
function wildTree(m,p,w,h,r){
 // Both halves of the figure eight share the same world coordinates.
 // Leave a clear volume for the deck AND for the side view across the pond.
 if(inBridgeStand(p))m=spare.clear();
 // Keep the living oak's ledge and skylight clear, including the last
 // curve of the path. Relocate a tree without reseeding its neighbours.
 if(distance(p,threshold)<3.05||distance(p,oldOakRoot)<2.57)
   p=add(add(p,homeTree.right,2.52),front,-3.96);
 // The exposed ridge carries a lower surrounding stand than the
 // valley. Keep the high pair above its neighbours, including the
 // downhill view back towards the moss steps.
 const ridge=T.smooth((p[1]-3.2)/4.3);
 h*=1-.47*ridge;
 const q=add(add(p,U,h),[r()-.5,0,r()-.5],2.65+.54*cos(p[0]));
 const crown=random(Math.floor(abs(p[0]*7417+p[2]*4633)));
 const broad=T.smooth((w-.28)/.46),exposure=sin(.47*p[0]-.33*p[2]);
 const head=add(q,[crown()-.5,.99-.46*broad,crown()-.5],2.42);
 const drift=[crown()-.5,0,crown()-.5];
 const trunk=v=>add(add(mix(p,q,v),drift,sin(v*PI*2.4)*sin(v*PI)*(1.43-.45*broad)),[.47,.0,.21],exposure*v*v);
 const birch=w<.49&&sin(1.37*p[0]+p[2])>.16;
 const wood=[0xb7b895,0xb5ab94,0x959c89,0xcfbf9d][Math.floor(crown()*4)];
 const trunkMat=birch?M.birch:M.bark;
 const sprayLeaves=(o,size,rng)=>leaves(m,o,min(size,max(1.48,distance(o,logClearing)-.6)),rng,birch);
 // Check the leaning stem and each fork separately. Drawing a blocked
 // piece into the spare buffer preserves the seeds of all its neighbours.
 const stem=[add(p,U,-5),p,add(p,U,1),trunk(.18),trunk(.32),trunk(.46),trunk(.6),trunk(.79),q,head];
 if(m!==spare&&blocksCanopy(stem,w))m=spare.clear();
 const first=m.n,stand=m;
 m.tube(stem,[w*1.3,w*1.51,w*1.07,w*.93,w*.84,w*.78,w*.73,w*.54,w*.32,.019],wood,trunkMat,birch?7:9);
 // Buttresses on older trees sink into the slope on the downhill side.
 if(broad>.29)for(let k=0;k<4;k++){
   const a=1.571*k+exposure,d=[cos(a),0,sin(a)];
   const q=add(add(p,d,1.35*w),U,.29*w);
   const end=add(add(add(p,d,(2.27+.36*sin(k))*w),U,-.16),cross(U,d),exposure*.24);
   m.tube([add(p,U,.89),q,end],[w*.48,w*.32,.017],wood,M.bark,5)
 }
 sprayLeaves(head,3.14+.92*broad+crown()*1.27,crown);
 const leader=add(q,[crown()-.5,.29-.16*broad,crown()-.5],2.9+1.53*broad);
 if(m!==spare&&blocksCanopy([trunk(.79),leader],w*.43))m=spare.clear();
 m.tube([trunk(.79),add(mix(q,leader,.37),U,-.21),leader],
   [w*.43,w*.189,.013],0xb0a588,trunkMat,6);
 sprayLeaves(leader,2.52,crown);
 m=stand;
 for(let j=0;j<3;j++){
   const a=j*2.31+r()+exposure,dir=[cos(a),.93-.54*broad+.78*r(),sin(a)];
   const o=trunk(.312+.146*j+.047*sin(3.2*p[0]+j*4.1)),b=add(o,dir,(1.31+r()*2.27)*(birch?.63:.79+.4*broad));
   const fork=add(add(mix(o,b,.54),U,-.18-.48*crown()),cross(dir,U),crown()*.74-.37);
   const second=add(add(mix(fork,b,.72),cross(dir,U),.81+.47*broad),U,.21+.38*exposure);
   if(m!==spare&&blocksCanopy([o,fork,b,fork,second],w*.54))m=spare.clear();
   m.tube([o,add(mix(o,fork,.47),U,-.13),fork,b],[w*.54,w*.42,w*.32,.034],0xa7ab98,trunkMat,5);
   m.tube([fork,add(mix(fork,second,.61),U,-.3),second],[w*.27,w*.15,.009],0xc0b29c,M.bark,5);
   sprayLeaves(second,1.88,crown);
   sprayLeaves(b,2.52+r()*2.86,r);
   const elbow=add(add(fork,cross(dir,U),-.68-crown()),U,.49+crown());
   if(m!==spare&&blocksCanopy([fork,elbow],w*.215))m=spare.clear();
   m.tube([fork,add(mix(fork,elbow,.65),dir,.23),elbow],[w*.215,w*.098,.011],wood,M.bark,4);
   sprayLeaves(elbow,1.26+crown(),crown);
   if(j===0&&broad>.36)spray(m,elbow,unit(add(dir,U,-.39)),.73,random(631+Math.floor(h*107)))
   m=stand
 }
 if(m!==spare)(m.crowns??=[]).push({first,end:m.n,root:p[1]+1,height:h+1})
}
// A curved stem carries opposite leaves. Individual folded blades keep
// their shape when the camera travels right over a fork.
function spray(m,p,dir,h,r){
 const side=unit(cross(dir,U));
 const sag=sin(p[2]*2.1+p[0]*3.7);
 const fork=add(add(add(p,dir,.44*h),U,.109*h),side,sag*.07*h),tip=add(add(p,dir,h),U,(.28+.245*sag)*h);
 m.tube([p,fork,tip],[.023,.013,.002],0xbdad7a,M.bough,4);
 for(let i=0;i<9;i++){
   const k=i%2?1:-1,t=(i+1)/10;
   const o=t<.44?mix(p,fork,t/.44):mix(fork,tip,(t-.44)/.56);
   const vein=unit(add(add(dir,side,k*(.69+r()*1.14)),U,r()-.31));
   const w=unit(cross(vein,U)),n=unit(cross(w,vein));
   const len=(.156+r()*.157)*(1-.36*t),mid=add(add(o,vein,len*.47),U,.024);
   const end=add(add(add(o,vein,len),U,-.016-.024*sag),w,len*.085*k);
   const c=rgb([0xa9bf50,0x849731,0x597330,0x83a03c,0x617c37][i%5]);
   for(const j of [-1,1]){
     const b=m.n,normal=unit(add(n,w,.39*j));
     m.vertex(o,normal,times(c,.54),0,0,M.blade);
     const breadth=j*(.184+.04*sag)*len;
     const inner=add(mix(o,mid,.61),w,breadth*.94),outer=add(mix(mid,end,.26),w,breadth);
     m.vertex(add(inner,U,-.014),normal,times(c,.9),1,.29,M.blade);
     m.vertex(add(outer,U,-.016),normal,c,1,.61,M.blade);
     m.vertex(end,normal,times(c,1.27),0,1,M.blade);
     m.vertex(mid,normal,times(c,1.13),0,.47,M.blade);
     m.quad(b,b+1,b+2,b+4);m.tri(b+2,b+3,b+4)
   }
 }
}
// A low cushion conforms to the slope and taper of the wood. Each
// irregular perimeter uses fewer vertices than a floating sphere.
function cushion(m,o,axis,side,n,width,length,depth,c,phase){
 const center=m.vertex(add(o,n,depth),n,times(c,1.16),.5,.5,M.lichen);
 const segments=width<.055?6:8;
 for(let i=0;i<segments;i++){
   const a=i*TAU/segments,v=sin(a),u=cos(a),r=.95+.148*cos(a*3+phase)+.087*sin(a*4-phase);
   const edge=add(add(o,side,width*u*r),axis,length*v*r);
   const normal=unit(add(add(n,side,u*.8),axis,v*.45));
   m.vertex(add(edge,n,-depth*.23),normal,times(c,.72+.096*v),.5+.5*u,.5+.5*v,M.lichen);
   if(i)m.tri(center,center+i,center+i+1)
 }
 m.tri(center,center+segments,center+1)
}
// The landing remains in place while the limb changes direction on both sides.
export function branchGrowth(t,k){
 const r=random(71633+271*t.id+857*k);
 const span=T.reachFor(t,k)-(t.span-T.SPAN)/2;
 const vigor=T.clamp((span-.59)/1.22,0,1);
 return {
   end:T.branchProfile(t,k).end,
   length:(.37+.84*r()+.37*vigor)*(T.bridgeOak(t)?.42:1),
   rise:.27+.141*k+.37*r(),
   sweep:.43+.71*r(),
   dip:.46-.77*r()-.134*vigor,
   crotch:.148+.062*vigor+.038*r(),
   age:.47*r()+.53*vigor,
   forkAngle:.29+.87*r(),reach:.61+1.02*r(),
   snapped:r()<.31
 }
}
// Close a storm break with the actual bark rim, a ragged edge and
// polar end-grain coordinates. No floating disc as the tip recoils.
function brokenEnd(m,point,normal,ring,n,r){
 const heart=add(point,normal,-.018),hub=m.vertex(heart,normal,0x985e35,0,0,M.endGrain);
 for(let j=0;j<=n;j++){
   const ix=(ring+j)*12,edge=m.v.subarray(ix,ix+3);
   const shift=j===n?0:j===0?0:.063*r()**3;
   const lip=add(edge,normal,shift);
   m.v.set(lip,ix);
   m.vertex(mix(heart,lip,.72),normal,0xecc086,j/n,.72,M.endGrain);
   m.vertex(lip,normal,0x73502d,j/n,1,M.endGrain);
   if(j){
     const i=hub+2*j;
     m.tri(hub,i-1,i+1);m.quad(i-1,i,i+2,i+1)
   }
 }
}
function bough(m,t,k,p,f,l,r){
 const tip=T.tipRadius(t,k),end=branchSection(t,k).center;
 const sign=(t.id+k)%2?-1:1;
 // On the upper tiers let the fine tip curl down and away from an
 // incoming dive. The side fork starts farther back on the same limb.
 const at=(d,h=0,x=0)=>{
   if(!k)return add(add(add(end,f,d),U,h),l,sign*x);
   if(x<0)return add(add(add(end,f,d-1.13),U,h),l,sign*x);
   return add(add(add(end,f,.107*Math.tanh(d/.107)),U,h-.384*d),l,.14*d+.68*x)
 };
 const {rise,length:extension,sweep,dip,age,forkAngle,reach,snapped,end:style}=branchGrowth(t,k);
 const forked=style==='fork',split=forked||style==='spur',broken=style==='break';
 const collarLift=.015+.012*r();
 const reachM=T.branchProfile(t,k).length;
 // More rings on the long bridge limbs, including the last 19 cm of
 // taper. These are precisely the cross-sections felt by the pads.
 const steps=reachM>5?[1,.91,.82,.71,.62,.54,.46,.36,.25,.15,.076]:[1,.86,.71,.59,.46,.33,.2];
 const stations=[...steps.map(u=>u*T.reachFor(t,k)),.19*t.span/t.chord,0];
 const rings=stations.map(i=>branchSection(t,k,i));
 const root=rings[0].center,crotch=rings[2].center,joint=rings[steps.indexOf(.46)].center;
 const branch=rings.map(q=>q.center),radius=rings.map(q=>q.radius);
 const lip=branch.length-1,tail=.24+extension*.617;
 // Single tips either dwindle to a bud or end in a weathered break.
 // Spur branches have one low elbow. Only mature forks split twice.
 if(broken){
   branch.push(at(.134,.002,.006),at(.216+.09*age,-.031+.06*dip,.038));
   radius.push(.94*tip,.79*tip)
 }else if(!forked){
   const curl=.86*dip+.18*rise-.13;
   branch.push(at(.162,.002,.008),at(.29*tail+.126,-.042,.1*sweep),
     at(.58*tail+.074,-.105+.4*curl,.18*sweep),at(.84*tail,-.06+.75*curl,.31*sweep),at(tail,curl,.38*sweep));
   radius.push(.89*tip,.68*tip,.077,.034,.007)
 }else{
   branch.push(at(.216,.009,.014),at(.288+extension*.129,-.047,.096),
     at(.316+extension*.254,-.162+dip*.23,sweep*.39),at(.32+extension*.44,-.243+dip*.73,sweep*.71),
     at(tail,-.188+dip,sweep));
   radius.push(tip*.88,.102,.069,.032,.006)
 }
 // The folded collar narrows before the playable bark emerges.
 m.tube([add(root,U,-.204),root,add(mix(root,crotch,.43),U,-collarLift),crotch],
   [.184,.344,.301+.026*age,.213],0xe1ccac,M.bough,11,1.31);
 const n=t.link==null?14:10,first=m.n;
 m.tube(branch,radius,(j,u)=>times(rgb(0xf8e3c2),.85+.11*sin(5*u*TAU+j*.22)+.04*sin(j)),M.bough,n,1.31);
 for(let j=0;j<=lip;j++){
   const ring=first+j*(n+1),contact=limb(t,k,stations[j]);
   let top=ring,best=Infinity;
   for(let i=ring;i<ring+n;i++){
     const a=12*i;
     const d=(m.v[a]-contact[0])**2+(m.v[a+1]-contact[1])**2+(m.v[a+2]-contact[2])**2;
     if(d<best){best=d;top=i}
   }
   m.v.set(contact,top*12);
   if(top===ring)m.v.set(contact,(ring+n)*12)
 }
 if(broken)brokenEnd(m,branch.at(-1),unit(sub(branch.at(-1),branch.at(-2))),m.n-n-1,n,r);
 // On the second side of each fork keep the flight lane open. The
 // adjacent main bough already supplies the fine twigs and leaf fans.
 if(t.link!=null)return;
 // A split in the wood sweeps out of the landing line. A second, older
 // limb points down the path. Both share the seam at the trunk.
 const width=.43+.53*r()+.227*age+.19*reach;
 const fork=at(.052,-.111,-.456*width),outer=at(.31,-.159-.12*dip,-.86*width);
 // A low elbow grows out sideways, then reaches back toward the light.
 // Keep its shoots to the outside of the open gap over the bridge.
 const seat=add(mix(joint,fork,.47),U,-.084*age);
 const crook=at(.123+.119*sweep,-.214+.12*dip,-.665*width);
 const crown=at(.32+.13*forkAngle,.19*rise+.29*dip,-1.19*width);
 if(split)m.tube([joint,seat,fork,crook,outer,at(.382,-.094+.11*dip,-1.04*width),crown],
   [.145,.116,.087,.061,.041,.021,.004],0xe9d5a5,M.bough,9);
 // A decorative rear fork must not grow along the second playable limb.
 const sideBranch=(.26+r()*.81+.33*forkAngle)*sign;
 const onward=unit(sub(base(T.partner(T.oppositeLimb(t))),p));
 const axis=x=>unit(add(times(f,-1),l,x));
 const spine=distance(axis(sideBranch),onward)<.59?axis(-sideBranch):axis(sideBranch);
 const back=add(add(root,spine,.89+reach*.78+r()*1.24),U,-.86+1.58*r());
 m.tube([root,add(mix(root,back,.3),U,.24),add(mix(root,back,.66),U,.27),back,add(add(back,spine,.77),U,.52)],
   [.255,.206,.158,.092,.008],0xc7c9a5,M.bough,10);
 leaves(m,add(add(back,spine,.91),U,.65),1.69,r);
 spray(m,back,unit(add(times(f,.59),l,1.4*sign)),.58,r);
 if(style==='spur')spray(m,crown,unit(add(times(l,-sign),f,.38)),.34,r);
 if(forked){
   const stub=add(add(outer,l,-(.18+.21*forkAngle)*sign),U,.39+.3*rise+r()*.34);
   const knuckle=add(mix(outer,stub,.49),f,.089+.081*age);
   const short=add(add(knuckle,f,-.19-.24*sweep),U,.29*rise);
   m.tube([outer,knuckle,stub],[.037,.019,.004],0xdbcb97,M.bough,6);
   m.tube([knuckle,add(mix(knuckle,short,.42),l,-.059*sign),short],[.017,.012,.002],0xbc9b71,M.bough,5);
   spray(m,stub,unit(add(times(l,-sign),f,.5)),.41,r);
   const laterals=random(52861+39*t.id+738*k);
   // Secondary wood grows away from the contact and turns up at the tip.
   const join=branch[lip+3],outward=unit(add(times(l,sign),f,-forkAngle));
   // Storm damage on secondary branches. Split the end into a pale
   // irregular face and a dark rim, outside the landing saddle.
   const run=(.31+.64*age)*reach;
   const bud=add(add(join,outward,run*(snapped?.58:1)),U,.063+.264*laterals());
   const kink=add(mix(join,bud,.56),U,-.077*run);
   if(snapped){
     m.tube([join,kink,bud],[.072,.061,.048],0xb19976,M.bough,8);
     const axis=unit(sub(bud,kink)),right=unit(cross(axis,U)),top=cross(right,axis);
     const center=m.vertex(add(bud,axis,-.007),axis,0xa36c3b,.5,.5,M.wood);
     for(let j=0;j<8;j++){
       const a=TAU*j/8,n=add(times(right,cos(a)),top,sin(a));
       const edge=add(add(bud,n,.048),axis,.012+.049*laterals());
       m.vertex(edge,unit(add(axis,n,.61)),j%3?0xffdc92:0xd9a974,.5+.48*cos(a),.5+.48*sin(a),M.wood);
       m.tri(center,center+j+1,center+1+(j+1)%8)
     }
   }else{
     m.tube([join,kink,bud],[.051,.032,.004],0xc6b297,M.bough,7);
     spray(m,bud,outward,.31+.34*laterals(),laterals)
   }
   if(age>.38)spray(m,branch[lip+5],unit(add(outward,f,1.34)),.29+.21*age,laterals);
   for(const [where,dir,len] of [[branch[lip+3],.78,.41],[branch[lip+4],.59,.48],[fork,-1.14,.47],[outer,-.56,.54]]){
     spray(m,where,unit(add(times(f,dir>0?.59:-.38),l,dir*sign)),len,r)
   }
 }
 // Small colonies wrap over the shaded shoulder beside the fork. Use a
 // separate seed so extra pads do not move the leaves of the next oak.
 const moss=random(1201+53*t.id+139*k);
 for(let j=0;j<7;j++){
   const u=.18+.104*j+.063*moss(),a=sign*(.57+.48*moss()+.37*sin(5.8*u));
   const axis=unit(sub(joint,crotch)),across=unit(cross(axis,U));
   const n=add(times(cross(across,axis),cos(a)),across,sin(a));
   const o=add(mix(crotch,joint,u),n,.293-.051*u);
   const dye=rgb([0x75852b,0x829534,0x567322,0xa2ad41][j%4]);
   cushion(m,o,axis,unit(cross(axis,n)),n,.042+.038*moss(),.085+.091*moss(),.017+.014*moss(),dye,a)
 }
 // Cushion moss and broken strips of lichen on the damp, upper surface.
 for(let j=0;j<21;j++){
   const i=1+Math.floor(r()*(lip-1)),u=r(),a=(r()-.5)*2.12;
   const top=mix(branch[i],branch[i+1],u),w=radius[i]*(1-u)+radius[i+1]*u;
   const axis=unit(sub(branch[i+1],branch[i])),side=unit(cross(axis,U));
   const n=unit(add(times(cross(side,axis),cos(a)),side,sin(a)));
   const o=add(top,n,w*1.018),across=unit(cross(axis,n));
   const len=.052+.118*r(),depth=.024+r()*.026;
   const tint=rgb([0xc3c47d,0x718433,0x92a93a,0x7d9137][j%4]);
   cushion(m,o,axis,across,n,min(.072,.61*w),len,depth,tint,j);
   if(j%4===0)for(let q=0;q<5;q++){
     const v=add(add(add(o,across,.062*(r()-.5)),axis,len*(r()-.5)),n,depth*.61),b=m.n;
     m.vertex(add(v,l,-.007),U,0x5c6421,0,0,M.lichen);
     m.vertex(add(v,l,.007),U,0x83862c,1,0,M.lichen);
     m.vertex(add(add(v,n,.028+.047*r()),across,r()*.057),U,0xcecd54,.5,1,M.lichen);
     m.tri(b,b+1,b+2)
   }
 }
}
// Broad, open crowns let light down to the understory while narrow
// crowns reach higher. Each silhouette is stable across visits.
export function canopyGrowth(t){
 const seed=random(19317+3671*t.id),slim=seed(),twist=seed()*TAU;
 return {radius:1.15-.34*slim,rise:.83+.35*slim,
   lean:1.51*(seed()-.5),twist,opening:.64+.38*seed()}
}
function oak(m,t,r,accept){
 const p=base(t),other=base(T.partner(t)),f=unit(sub(other,p)),l=cross(f,U);
 const grow=random(58907+19337*t.id);
 const height=4.2+2.12*grow(),angle=grow()*TAU;
 const axis=unit(add(times(f,-1),l,(t.branch?-1:1)*(.46+grow())));
 const form=random(77531+457*t.id),windward=sin(.471*p[0]+.37*p[2]);
 const spread=.73+.6*form(),crownForm=canopyGrowth(t);
 const tip=add(add(trunkAt(t,12+height,p),axis,1.17+.59*spread),l,crownForm.lean);
 const hs=[-.6,0,.35,.72,1.14,1.65,2.35,3.2,4,4.8,5.6,6.45,7.3,8,8.8,9.7,10.6,11.3,12];
 const trunk=hs.map(y=>trunkAt(t,y,p)),widths=hs.map(h=>h<0?.77:trunkWidth(h));
 const split=add(add(trunk.at(-1),U,.91),axis,.18);
 const neck=add(mix(split,tip,.45),l,.46*windward);
 m.tube(trunk,widths,(j,u)=>times(rgb(0xfde9ce),.93+.064*sin(TAU*4*u-.25*j+angle)),M.oak,20,1.28);
 for(let j=0;j<9;j++){
   const a=j*TAU/9+angle+.24*form(),d=[cos(a),0,sin(a)],side=cross(d,U);
   const length=.91+.69*r(),hook=form()-.5;
   const o=add(add(p,d,.48),U,.44),join=add(add(p,d,.66),U,.156),end=add(add(p,d,length),U,-.052);
   m.tube([add(p,U,.72+.45*form()),o,join,add(mix(join,end,.51),side,.23*hook),end],
     [.204,.164+.071*form(),.14,.079,.011],0xd5b996,M.root,7);
   if(j%2)m.tube([join,add(mix(join,end,.38),side,.19),add(end,side,.42)],[.09,.067,.009],0xc2b291,M.bark,5)
 }
 // Moss clings to one damp face and thins towards the crown. The
 // pads stay shallow, following the same curved stem as the climbing rig.
 for(let j=0;j<7;j++){
   const h=.39+1.54*j+.36*form(),a=angle+.52*sin(.67*h);
   for(let i=0;i<5;i++){
     const v=h+.17*i+.09*form(),b=a+.91*(form()-.5),n=[cos(b),0,sin(b)],d=cross(n,U);
     const o=add(trunkAt(t,v,p),n,trunkWidth(v)+.003);
     const shade=mix(rgb(0x697f30),rgb(0xadaf74),.063*j+.33*form());
     cushion(m,o,U,d,n,.048+.081*form(),.09+.12*form(),.024,shade,b)
   }
 }
 for(let k=0;k<3;k++)bough(m,t,k,p,f,l,random(41+t.id*137+k*61));
 const onward=T.oppositeLimb(t),dir=unit(sub(base(T.partner(onward)),p));
 for(let k=0;k<3;k++)bough(m,onward,k,p,dir,cross(dir,U),random(853+t.id*137+k*61));
 // Cull the crown as a whole when the camera is inside its lower
 // forks. Clipping individual twigs would leave them hanging in the air.
 m=new Mesh(3072);
 m.tube([trunk[17],trunk[18],split,neck,add(mix(neck,tip,.65),f,-.21),tip],
   [.309,.32,.294,.209,.118,.016],0xe8dbc4,M.oak,16,1.28);
 // Keep the two leaders on the original seed. Successive subcrowns
 // have independent directions and heights, with a window over the gap.
 leaves(m,tip,3.18*crownForm.radius,r);leaves(m,neck,2.38*crownForm.opening,r);
 for(let j=0;j<6;j++){
   const a=angle+j*2.39996+.24*sin(j*4.2+crownForm.twist);
   const dir=unit(add(add([cos(a),0,sin(a)],f,-.88),l,.21*windward)),out=cross(dir,U);
   const origin=j<2?trunk[18]:j<4?split:neck;
   const lobes=.99+.135*sin(a*3+crownForm.twist);
   const span=(1.87+grow()*1.61)*spread*crownForm.radius*lobes;
   const upward=2.28+grow()*1.62+.23*j+T.smooth((p[1]-3)/4)*1.03-.55*spread;
   const end=add(add(origin,dir,span),U,upward*crownForm.rise+.21*cos(a*3));
   const elbow=add(add(mix(origin,end,.39),out,grow()*.73-.36),U,-.21);
   const splitAt=add(add(mix(elbow,end,.49),out,.29),U,.16);
   const baseRadius=.216-.015*j;
   m.tube([origin,add(mix(origin,elbow,.54),U,.12),elbow,splitAt,end],
     [baseRadius,.84*baseRadius,.12,.063,.008],0xdac6a0,M.bark,8);
   leaves(m,end,(1.84+grow()*1.14)*lobes,grow);
   for(const side of [-1,1]){
     const join=side>0?elbow:splitAt;
     const leader=add(add(add(join,out,side*(.66+.77*grow())),U,.47+grow()*1.16),dir,.34+.43*grow());
     m.tube([join,add(mix(join,leader,.61),U,-.13),leader],[.069,.037,.005],0xc6b18c,M.bark,6);
     leaves(m,leader,1.34+grow()*.86,grow);
     if(j<2&&side>0)spray(m,join,out,.64,grow);
     if(side<0&&j<4){
       // A finer sun-seeking fork under the leaf fans gives the crown
       // a different silhouette from below and from the upper perch.
       const d=unit(add(dir,out,.58+.49*form()));
       const fork=add(add(join,d,.66+.54*form()),U,.42+.48*form());
       m.tube([join,add(mix(join,fork,.57),U,-.162),fork],[.057,.029,.005],0xc6b38d,M.bark,6);
       spray(m,fork,d,.56+.42*form(),form);
       leaves(m,fork,.83+.27*form(),form)
     }
   }
 }
 // The last two trunk rings overlap the climbing mesh. Anchor the
 // collar and bend only the free crown above it.
 m.crowns=[{first:0,end:m.n,root:trunk[18][1]+.31,height:5.2}];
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
// Threads converge on a hub off the walking line. The outer threads
// follow the curved roof. The lower threads sag into the opening.
function cobweb(m,d,z,sign){
 const center=arch(d,z,.57*sign,-.64);
 const anchors=Array.from({length:10},(_,i)=>{
   const a=TAU*i/10;
   return arch(d,z+.31*sin(a),sign*(.57+.56*cos(a)),.03)
 });
 const silk=(a,b,w)=>m.tube([a,b],[w,w],0xb0a992,M.solid,3);
 for(let i=0;i<10;i++){
   const a=anchors[i],b=anchors[(i+1)%10];
   silk(center,a,.0026);
   for(let j=1;j<=4;j++){
     const p=mix(center,a,j*.19),q=mix(center,b,j*.19);
     const mid=add(mix(p,q,.5),U,-.008*j);
     silk(p,mid,.00173);silk(mid,q,.00173);
     if((i*3+j)%7===0)m.ell(mid,[.006,.009,.006],0xbabfa9,M.gloss,4)
   }
 }
}
// A bark-covered limb climbs the left cheek of the hollow oak. Flatten
// the worn crown between the two paw lines and tuck the heel into soil.
function oakRamp(m){
 const {foot,lip,width}=T.OAK_RAMP,r=random(198301);
 const point=(z,a)=>{
   const crest=T.rampX(z),radius=.38-.036*T.smooth((z-foot)/(lip-foot));
   const x=crest+radius*sin(a),c=cos(a),flat=width/radius;
   const drop=c>=0?.28*T.smooth((abs(sin(a))-flat)/(1-flat)):.28-.31*c;
   return track(z,x,0,T.rampHeight(z,x)-drop)
 };
 m.grid(20,28,(u,v)=>{
   const z=foot+(lip-foot)*v,a=(u-.5)*TAU;
   const p=point(z,a),axis=sub(point(z+.008,a),point(z-.008,a));
   const n=unit(cross(sub(point(z,a+.01),point(z,a-.01)),axis));
   const sun=.88+.16*n[1]+.054*cos(a*7-z);
   const moss=T.smooth((abs(a)-.31)/.75)*(.29+.22*sin(7*z-3*a));
   m.vertex(p,n,times(mix([1.13,.97,.76],[.55,.91,.35],moss),sun),u*2,v*2.7,M.pondLog)
 });
 // Moss and short ribs stay clear of both the walking surface and tunnel.
 for(const side of [-1,1])for(let i=0;i<5;i++){
   const z=foot+.5+i*.43+.15*r(),a=side*(.83+.24*r());
   const p=point(z,a);
   m.ell(p,[.078,.048,.095],i%2?0xa0bc64:0x7d9940,M.moss,6);
   const rib=Array.from({length:6},(_,j)=>point(z-.24+j*.092,a+side*(.31+.068*sin(j))));
   m.tube(rib,[.006,.019,.022,.021,.014,.002],0xbc996c,M.bark,5)
 }
 const root=point(lip-.63,-1.92),knee=track(lip-.47,-2.14,0,.92);
 m.tube([root,knee,track(lip-.32,-2.28,0,-.04)],[.18,.134,.09],0x997552,M.root,9);
 fern(m,track(foot+.72,-2.49),.43,r)
}
function hollow(m,d,r){
 if(d===T.dens[0])oakRamp(m);
 const tool=T.denTools[d.id],patch=track(tool.z,tool.x);
 cobweb(m,d,d.z+1.39,-1);cobweb(m,d,d.end-1.6,1);
 const length=d.end-d.z;
 // A separate inner lining faces the rider, including the flared rim and
 // roots below the surface. The crown uses the analytical collision ellipse.
 for(let outer=0;outer<2;outer++){
   m.grid(48,Math.ceil(length*(outer?2.5:5)),(u,v)=>{
     const a=(u-.5)*4.1,z=d.z+v*length;
     const n=unit(add(times(across(z),sin(a)),U,cos(a)*1.24));
     const p=arch(d,z,a,outer);
     if(!outer){
       const warp=sin(v*PI)*(.038+.026*sin(8*a+2.7*z)+.016*cos(21*a-3.4*z));
       p[0]-=warp*n[0];p[1]-=warp*n[1];p[2]-=warp*n[2]
     }
     const moss=outer?T.smooth((1.09-abs(a))/.65)*(.51+.28*sin(z*4+a*7)):0;
     const c=mix(outer?[1.02,.92,.72]:d.id?[.65,.85,.82]:[1.2,.89,.75],[.56,1.04,.26],moss);
     // Foreground-tree clipping would also cut away the roof under the
     // paws. Keep its walkable arc on the same material as the ramp.
     const shell=abs(a)<.8?M.pondLog:M.bark;
     m.vertex(p,times(n,outer?1:-1),c,u*3,v*length*.46,outer?shell:d.id?M.stone:M.inner)
   })
 }
 for(const dir of [-1,1]){
   const z=dir>0?d.z:d.end;
   rim(m,d,z,dir);
   m.grid(84,11,(u,v)=>{
     const a=(u-.5)*4.06,n=times(along(z),-dir);
     // Vary the exposed end, keeping the opening and walkable roof
     // joined to the original collision ellipse along both edges.
     const radial=unit(add(times(across(z),sin(a)),U,cos(a)));
     const ridges=.064+.041*sin(a*13)+.014*cos(47*a+v*3)+.009*sin(73*a);
     const p=add(arch(d,z,a,v),n,sin(v*PI)*ridges);
     const face=unit(add(n,radial,-.36*cos(v*PI)*(.91+.42*sin(a*13))));
     m.vertex(p,face,d.id?0xc0c199:0xffedcd,u*3,v,d.id?M.bark:M.endGrain)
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
     const mouth=d===T.dens[0]&&z===d.z&&side>0;
     const p=track(z+(mouth?.58:0),side*2.28,0,.03);
     rock(m,p,mouth?.24:.68,r);fern(m,add(p,along(z),-dir*.41),mouth?.32:.97,r);
     if(mouth)continue;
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
   if(distance(inner,patch)<.87)inner=track(z,side*1.71,0,.023);
   if(j%2)rock(m,inner,.069+r()*.23,r);
   if(j%4===0)m.card(inner,.39,.3,r()*PI,j%8===0?[427,52,385,338]:[835,901,403,285],M.litter);
   if(!d.id&&j%9===1){
     const q=arch(d,z,side*(.96+r()*.56),.018);
     for(let k=0;k<4;k++)m.ell(add(add(q,U,.105*k),along(z),sin(k*2)*.12),[.18,.047,.16],k%2?0xa35d32:0xe69759,M.wood,9)
   }
 }
 // Tapered rootlets turn along the lower wall. The clear middle lane
 // is wide enough for a running leap in either direction.
 const roots=random(374+d.id);
 for(let i=0;i<Math.floor(length*2.4);i++){
   const j=i%2?1:-1,z=d.z+.43+(length-.9)*roots(),a=roots()*TAU;
   const foot=track(z,j*(1.15+.22*roots()),0,.035);
   if(distance(foot,patch)<.89)continue;
   const side=across(z),f=along(z);
   const elbow=add(add(foot,side,.135*j),U,.13);
   m.tube([arch(d,z,j*(1.13+.28*roots()),-.15),elbow,foot,add(add(foot,f,.35*sin(a)),side,-j*.21)],
     [.049,.059,.03,.004],d.id?0x82734c:0xab8150,M.bark,6);
   m.ell(elbow,[.14,.073,.19],i%3?0x8c9f4b:0x708338,M.moss,7);
   if(i%3===0)fern(m,elbow,.24+roots()*.2,roots);
   for(let k=0;k<4;k++){
     const p=add(add(foot,side,-j*(.12+roots()*.49)),U,-.014+roots()*.011);
     const dir=unit(add(f,side,sin(a+k*7)*1.84));
     blade(m,p,dir,.106,.066,.093,k%2?0xc77729:0x955123)
   }
 }
 // Shallow fissures along the inner timber, or damp faceted rock with
 // luminous mushroom groups. Keep the centre clear across the whole run.
 const seed=random(1978+d.id);
 if(d.id){
   // Broken layers of stone sit just inside the lining. Joints alternate
   // along each course, leaving gaps where the darker substrate shows.
   for(let band=0;band<12;band++){
     let lo=d.z;
     const a0=(band-6)*.282;
     while(lo<d.end-.035){
       const hi=min(d.end,lo+.51+seed()*1.34);
       const bulge=.05+seed()*.11,bias=seed()*.18;
       const slate=mix(rgb(0x45473c),rgb(0x858573),seed());
       const ridge=(u,v)=>{
         const z=lo+(hi-lo)*(.012+.976*v);
         const a=a0+.291*u+.062*sin(z*2.7+band*.21)+bias*(v-.5)*.59;
         const facets=.87+.23*sin(13*u+5*z)+.27*cos(6*u-3*z+band);
         const inset=.015+bulge*facets*min(1,4*u,4-4*u,4*v,4-4*v);
         return arch(d,z,a,-inset)
       };
       m.grid(4,4,(u,v)=>{
         const p=ridge(u,v),ds=sub(ridge(u+.01,v),ridge(u-.01,v));
         const dt=sub(ridge(u,v+.01),ridge(u,v-.01));
         const n=unit(cross(dt,ds)),edge=min(1,4*u,4-4*u,4*v,4-4*v);
         m.vertex(p,n,times(slate,.52+.48*edge),u,v,M.stone)
       });
       lo=hi
     }
   }
 }else for(let j=0;j<29;j++){
   const a=(j-14)*.113,start=seed()*.51,span=.18+seed()*.31;
   const points=Array.from({length:11},(_,i)=>arch(d,d.z+length*(start+span*i/10),a+.038*sin(i*.88+j)+.024*seed(),.009));
   m.tube(points,points.map((_,i)=>.007+(.021+.069*seed())*sin(PI*i/10)),j%3?0xab805e:0x724121,M.inner,5)
 }
 if(!d.id)for(const v of [.26,.54,.79]){
   const z=d.z+length*v,a=.21+.29*cos(11*v);
   for(let i=0;i<3;i++){
     const line=Array.from({length:8},(_,k)=>arch(d,z-.23+.071*k,a+.08*i+.022*sin(k*2),-.175));
     m.tube(line,line.map((p,j)=>.003+.012*sin(PI*j/7)),0xffdc87,M.light,4)
   }
 }
 for(let j=0;j<10;j++){
   const p=capPoint(d,j);
   const side=j%2?1:-1,z=d.z+length*(j+.5)/10;
   if(d.id){
     const root=track(z,side*1.56,0,.03);
     m.ell(root,[.32,.22,.49],0x627947,M.moss,8);
     fern(m,add(root,U,.17),.61,r);
     for(const sign of [-1,1]){
       const q=add(add(p,along(z),.14*sign),U,.085*sign);
       m.tube([add(q,U,-.39),q],[.021,.009],0x92e4eb,0,6);
       m.ell(q,[.076,.042,.071],0x66dfff,M.light,8)
     }
   }else{
     const root=arch(d,z,side*(.98+r()*.61),.012);
     for(let k=0;k<3;k++){
       const q=add(add(root,across(z),-side*(.07+k*.013)),U,k*.078);
       m.ell(add(q,along(z),sin(k*4)*.105),[.18,.042,.187],k===1?0xad5529:0xef9f58,M.wood,9)
     }
   }
   m.tube([add(p,U,-.39),p],[.024,.016],0xead7b7,0,7);
   m.ell(p,[.124,.059,.127],d.id?0x85eaff:0xffb03f,d.id?M.light:M.gloss,11)
 }
 if(d.id){
   m.grid(5,44,(u,v)=>{
     const z=d.z+length*v;
     m.vertex(track(z,1.22+.46*u+.16*sin(16*v),0,.018),U,0xb6f8e9,u,v,M.water)
   })
 }
}
// A bevel catches the sun at the worn leading edge. The inset at the
// last approach keeps the climbable oak just beyond the handrail.
function deckBoard(m,z,j){
 const rng=random(9141+j*19),f=along(z);
 const left=-2.36-.064*rng()+.79*T.smooth((T.OVER-z-6)/1.83);
 const right=2.36+.07*rng()-.79*T.smooth((z-T.OVER-6)/1.83);
 const h=.186+.008*rng(),y=.002+rng()*.006;
 const stain=times([1,.95,.87],.8+.28*rng());
 const outline=[[-h,-.196,-.42,-.75],[-h,-.028,-1,0],[-h+.022,y,-.44,.72],[h-.022,y,.44,.72],[h,-.028,1,0],[h,-.196,.42,-.75],[-h,-.196,-.42,-.75]];
 m.grid(10,6,(u,v,i,k)=>{
   const [l,b,d,a]=outline[k],x=left+(right-left)*u;
   const n=k===2||k===3?U:unit(add(times(f,d),U,a));
   const camber=(.004+.004*sin(j*4.2))*sin(PI*u);
   m.vertex(track(z+l,x,0,b+camber),n,stain,x,l+j*1.0,M.plank)
 });
 for(const x of [left,right]){
   const n=times(across(z),Math.sign(x));
   m.grid(1,1,(u,v)=>m.vertex(track(z+(u-.5)*2*h,x,0,-.194+.18*v),n,0xad875a,u,v,M.wood))
 }
}
function pond(m,r){
 const {WATER,BANK,MERGE,spanX}=T;
 pondPlants(m);
 m.grid(32,76,(u,v)=>m.vertex(track(WATER+v*T.CHANNEL,1.49+u*7.94,0,-.17),U,0xfffbfd,u,v,M.water));
 for(let j=0;j*.46<T.CHANNEL;j++){
   const z=WATER+j*.46,p=track(z,9.12+1.08*T.smooth((z-BANK+2.6)/2),0,-.12);
   rock(m,p,.59+r(),r);
   if(j%3===0)fern(m,add(p,U,.34),1.26,r)
 }
 // Outflow runs on the far side of the bank to the real bridge piers.
 // It stays below the dry return path, including the final merge.
 const pebbles=random(8431);
 const edge=z=>Math.max(3.04,z<MERGE?spanX(z)+2.71:3.04);
 m.grid(9,43,(u,v)=>{
   const z=BANK-.08+v*(T.UNDER+6.12-BANK),x=edge(z)+(2.41+1.19*sin(v*PI))*u+.27*sin(11*v);
   m.vertex(track(z,x,0,-.17),U,0xd1edeb,u,v,M.water)
 });
 for(let i=0;i<=38;i++){
   const v=i/38,z=BANK+v*(T.UNDER+6.04-BANK),x=edge(z)+2.41+1.19*sin(v*PI)+.27*sin(11*v);
   const p=track(z,x,0,-.26);rock(m,p,.41+.38*pebbles(),pebbles);
   if(i%4===0)fern(m,add(p,U,.3),.82,pebbles)
 }
 const pts=[];
 for(let j=0;j<=22;j++){
   const z=WATER+j*(T.LOG_END+.48)/22;
   pts.push(track(z,spanX(z),0,T.bridgeY(z-WATER)-(.37-.009*j/3)))
 }
 // This is a walking surface, so it must survive the foreground tree
 // mask on the return trip. Cap the end with the actual fluted rim.
 const sides=12,first=m.n,end=pts.length-1,tip=pts[end];
 m.tube(pts,pts.map((p,j)=>.37-.009*j/3),0xffe8c1,M.pondLog,sides);
 const face=unit(sub(tip,pts[end-1])),rim=first+end*(sides+1);
 m.grid(sides,4,(u,v,i)=>{
   const offset=(rim+i)*12;
   const p=mix(tip,m.v.subarray(offset,offset+3),v);
   m.vertex(p,face,0xffedcd,u,v,M.pondCap)
 });
 for(const d of T.stops.slice(3)){
   const p=track(WATER+d,spanX(WATER+d),0,T.bridgeY(d)-.342);
   m.ell(p,[.83,.347,.71],0xb5b7a3,M.stone,12);tuft(m,add(p,across(WATER+d),.67),.36,r)
 }
 // Continue soil and roots down to the pool. Without a front sill the
 // water camera can see straight under the landing between the rocks.
 const shore=random(9304);
 m.grid(28,6,(u,v)=>{
   const x=1.28+u*8.58;
   const p=track(BANK+.035-v*(.57+.18*sin(3*x)),x,0,-v*1.05);
   m.vertex(p,unit(add(U,along(BANK),-1)),0x858968,u*5,v,M.stone)
 });
 for(let j=0;j<21;j++){
   const z=BANK+j*.37;
   const x=spanX(z)+3.27+.54*shore();
   const q=track(z,x,0,-.16);
   rock(m,q,.39+.32*shore(),shore);
   if(j%2)fern(m,add(q,U,.31),.71+shore(),shore);
   if(j%4===0)tuft(m,add(q,U,.29),.39,shore)
 }
 for(let j=0;j<28;j++){
   const x=1.44+j*.302;
   if(abs(x-spanX(BANK))<1.03)continue;
   const p=track(BANK-.92-.24*shore(),x,0,-.158);
   rock(m,p,.37+shore()*.45,shore);
   if(j%3===0)fern(m,add(p,U,.21),.89,shore)
 }
}
function rivulet(m){
 const r=random(20615),length=T.SINK-T.SOURCE;
 // The UV coordinate increases downstream so the current always flows
 // with the grade, even when the camera is looking back uphill.
 const rows=brookRows();
 m.grid(6,BROOK_STEPS,(u,v,i,j)=>{
   const {center,normal,side,width,travel,foam,speed}=rows[j];
   const p=add(center,side,(u*2-1)*(width+.31));
   // Let each lip spill first at a different point. Keep the centre
   // and the shore fixed, including the samples used by floating leaves.
   const spray=T.smooth((speed-1.08)/1.23);
   p[1]+=.096*spray*sin(u*TAU)*(sin(3.9*v*length)+.32*sin(u*17));
   // Keep all three channels inside the high-precision half-float range.
   m.vertex(p,normal,[travel/16,foam,speed/2],u,v*length,M.rill)
 });
 // Tilted, broken shelves interrupt the straight edges of the falls.
 // The smaller overhangs face into the flow, leaving a clear channel.
 const ledge=random(18611);
 let drop=0;
 for(let i=1;i<rows.length;i++){
   const row=rows[i];
   if(row.speed<2||rows[i-1].speed>=2)continue;
   const side=++drop%2?1:-1;
   const f=along(row.z),b=row.side;
   const w=.34+.29*ledge(),h=.24+.21*ledge(),d=.33+.24*ledge();
   const p=add(add(row.center,b,side*(row.width+.09-.15*ledge())),U,-.16);
   const points=Array.from({length:8},(_,j)=>{
     const a=j*TAU/8+.17*ledge();
     return [(1-.21*ledge())*cos(a),(1-.18*ledge())*sin(a),.89+.18*ledge()]
   });
   for(const cap of [false,true]){
     if(cap&&drop%3===0)continue;
     const ink=cap?0x526928:drop%2?0x64645b:0x454738;
     const rings=cap?[[.68,.64,.31],[.59,.96,.52],[.081,1.08,1]]:
       [[.73,-1,-.28],[1,.09,.04],[.82,.64,.52],[.19,.94,1]];
     const material=cap?M.moss:M.stone;
     m.grid(8,rings.length-1,(u,v,j,k)=>{
       const [x,z,r]=points[j%8],[span,lift,up]=rings[k];
       const q=add(add(p,b,x*span*w),f,z*span*d);
       q[1]+=h*(lift*r-.31*z*span+.13*side*x*span);
       const n=unit(add(add([0,up,0],b,x*(1-up)),f,z*(1-up)+.23));
       m.vertex(q,n,ink,u,v,material)
     });
     const tip=m.vertex(add(p,U,h*(cap?1.11:.96)),U,ink,.5,1,material);
     for(let j=tip-9;j<tip-1;j++)m.tri(j,j+1,tip)
   }
   const bank=add(add(p,U,h*.54),b,side*w*.67);
   fern(m,bank,.34+drop*.032,random(7501+drop));
   const frond=add(bank,f,.28+.08*sin(drop));
   fern(m,frond,.22+.04*(drop%3),random(7149+drop));
   tuft(m,bank,.23,random(9553+drop))
 }
 // Asymmetric moss caps and a few exposed stones break up the surface.
 for(let i=0;i<34;i++){
   const z=T.SOURCE+(i+.35)*length/34;
   const {x,width,y}=T.brookAt(z);
   for(const side of [-1,1]){
     const d=width+.08+r()*.23;
     const h=.126+r()*.236;
     const p=track(z,side*d+x,0,y-T.elevation(z)+.013);
     const w=h*(1.07+r()*.61),f=along(z),b=across(z);
     m.ell(add(p,U,-.048),[w,h*1.08,h*1.36],i%3?0x837b65:0x514f3e,M.stone,6,b,U,f);
     if((i+side)%3===0){
       const q=add(add(p,U,.572*h),b,side*.022);
       m.ell(q,[w*.84,.383*h,h*1.13],0x859c42,M.moss,6,b,U,f);
       if(i%2)fern(m,add(add(q,b,side*w*.394),U,.047),h*1.64,r)
     }
     if(i>3&&i<30&&i%2===(side>0?1:0)){
       const bank=track(z,x+side*min(width+.88,T.split(z)-2.36-side*x),0,-.014);
       fern(m,bank,.26+.36*r(),r);tuft(m,bank,.245,r)
     }
   }
   if(i%3===0){
     const rift=r()-.5;
     if(rows[Math.round((z-T.SOURCE)*BROOK_STEPS/length)].speed>1.3){
       // A wet outcrop on a fall is rooted in the bank. Only pool
       // stones should stand alone in the middle of the water.
       const sign=i%2?1:-1;
       const p=track(z,x+sign*(width*.77+.15*rift),0,y-T.elevation(z)-.11);
       m.ell(p,[.46,.242,.319],0x615e52,M.stone,7,across(z),U,along(z))
     }else{
       const p=track(z,x+width*rift,0,y-T.elevation(z)-.053);
       m.ell(p,[.173,.132,.178],0x9d9378,M.stone,6)
     }
   }
 }
}
function link(m,z){
 for(let j=0;j<=28;j++){
   const x=(j/28*2-1)*T.split(z);
   const p=track(z,x,0,-.114);
   m.tube([add(p,along(z),-1.1),add(p,along(z),1.1)],[.154,.154],0xffdea6,M.bark,7)
 }
}
function deck(m,r){
 const {OVER,HALF_DECK,spanX}=T;
 for(const side of [-1,1]){
   const a=track(OVER-HALF_DECK,side*2.08,0,-.31),b=track(OVER+HALF_DECK,side*2.08,0,-.31);
   m.tube([a,b],[.25,.25],0xcbb58d,M.bark,8);
   const rail=[];
   for(let j=0;j<=8;j++){
     const z=OVER-HALF_DECK+2*j;
     const p=track(z,side*(side>0&&j===8||side<0&&j===0?1.39:2.17));
     rail.push(add(p,U,.68));
     const lower=T.routePoint(T.UNDER);
     const offset=(p[2]-lower.y)*lower.tx-(p[0]-lower.x)*lower.ty;
     const below=T.UNDER+(p[0]-lower.x)*lower.tx+(p[2]-lower.y)*lower.ty;
     const clear=abs(offset)<2.62||T.onBank(below)&&offset>0&&offset<spanX(below)+2.8;
     const depth=clear?-.39:-5.7;
     m.tube([add(p,U,depth),add(p,U,.64)],[.2,.133],0xe8c98f,M.bark,8);
     if(j%2===0)fern(m,p,.55,r)
   }
   // Extra rings along the rope let the sag and sway stop at each post.
   for(let j=1;j<rail.length;j++){
     const rope=Array.from({length:9},(_,i)=>mix(rail[j-1],rail[j],i/8));
     const first=m.n;
     m.tube(rope,rope.map(()=>.068),0xdeba83,M.rope,9);
     for(let v=first;v<m.n;v++)m.v[v*12+10]=Math.floor((v-first)/10)/8
   }
   for(const p of rail){
     m.ell(p,[.149,.08,.146],0x835e38,M.wood,8);
     for(const h of [-.088,-.12,-.152]){
       const loop=Array.from({length:13},(_,i)=>add(p,[.136*cos(i*TAU/12),h,.136*sin(i*TAU/12)]));
       m.tube(loop,loop.map(()=>.018),0xccab74,M.wood,4)
     }
   }
 }
 for(let j=0;j<2*HALF_DECK/.4;j++){
   const z=OVER-HALF_DECK+.2+j*.4;
   deckBoard(m,z,j)
 }
}
// Sweep a fluted trunk underneath the surveyed paw line. The seam runs
// along the underside. Neither taper nor bark ridges move the crest.
function logRing(z){
 const drift=(logX(z+.04)-logX(z-.04))/.08;
 const axis=unit(add(add(along(z),across(z),drift),U,logSlope(z)));
 const side=unit(cross(axis,U)),up=cross(side,axis);
 const top=track(z,logX(z),0,logHeight(z));
 const radius=.435-.13*(z-LOG.start)/(LOG.tip-LOG.start);
 const center=add(top,up,-radius);
 const skin=angle=>{
   const c=cos(angle),s=sin(angle);
   const a=angle*5+.42*z,b=angle*8-.69*z;
   const wave=.017*(1-c);
   const radial=add(times(up,c),side,s),tangent=add(times(side,c),up,-s);
   const width=radius*(1+wave*(sin(a)+.77*sin(b)));
   const n=unit(add(radial,tangent,-wave*(5*cos(a)+6.16*cos(b))));
   return {p:add(center,radial,width),n}
 };
 return {axis,center,skin,z}
}
function windfall(m){
 const {start,cut,heel,tip}=LOG,r=random(42198);
 const samples=(a,b,n)=>Array.from({length:n},(_,i)=>a+(b-a)*i/n);
 const rings=[...samples(start,cut,7),...samples(cut,heel,7),...samples(heel,tip,34),tip].map(logRing);
 const count=20,first=m.n,last=rings.length-1;
 m.grid(count,last,(u,v,i,j)=>{
   const {axis,skin,z}=rings[j],a=(u-.5)*TAU,{p,n}=skin(a);
   const ridge=.078*sin(5*a+.42*z)+.045*cos(9*a-.69*z);
   const dye=times(rgb(0xffedcd),.84+.18*n[1]+ridge);
   // Splinters project beyond the cut only on the flanks, away from
   // the last two paw placements and the unobstructed take-off line.
   const chip=(j===0||j===last)&&i>0&&i<count&&abs(a)>.58?(j?.145:-.091)*r()**3:0;
   m.vertex(add(p,axis,chip),n,dye,u*2,(z-start)*.55,M.pondLog)
 });
 // Follow every splinter to the lip with polar end-grain UVs, retaining
 // the same rim as the bark on both ends when viewed from the bridge.
 for(const j of [0,last]){
   const ring=first+j*(count+1),{center,axis}=rings[j],face=times(axis,j?1:-1);
   const heart=add(center,face,-.026);
   m.grid(count,4,(u,v,i)=>{
     const k=12*(ring+i),lip=m.v.subarray(k,k+3);
     m.vertex(mix(heart,lip,v),face,0xffe6bc,u,v,M.pondCap)
   })
 }
 // The fallen crown rests on a fork sunk into the far verge. One limb
 // bears the weight, the other kinks back against the direction of fall.
 const seat=logRing(tip-1.42).center;
 const elbow=track(tip-1.68,-2.84,0,1.96);
 const joint=track(tip-1.34,-3.04,0,1.23);
 const toe=track(tip-.73,-3.46,0,-.24);
 m.tube([seat,add(mix(seat,elbow,.31),U,-.12),elbow,joint,toe],
   [.255,.219,.177,.125,.089],0xd4b996,M.root,11);
 m.tube([joint,track(tip-2.24,-3.29,0,.81),track(tip-2.96,-3.23,0,-.25)],
   [.104,.076,.031],0xccb091,M.root,8);
 // Short weathered spurs punctuate the silhouette. No growth projects
 // into the cutting station or the middle of the normal walking lane.
 for(const [z,sign,reach,rise] of [[heel-.8,-1,.87,.32],[heel+1.67,1,.6,.14],
    [heel+3.16,-1,1.05,.48],[tip-3.77,1,.61,.09],[tip-.87,-1,.71,.46]]){
   const {axis,center}=logRing(z),out=times(across(z),sign);
   const knee=add(add(center,out,.41),U,.064);
   const end=add(add(add(center,out,reach),axis,.18),U,rise);
   m.tube([center,knee,end],[.157,.112,.069],0xd4bd9c,M.bough,9);
   brokenEnd(m,end,unit(sub(end,knee)),m.n-10,9,r)
 }
 // Clusters, not a continuous stripe. The islands share the fluting
 // under them and thin out towards the lighter, narrower tip.
 for(let j=0;j<20;j++){
   const z=start+.59+j*(tip-start-1.22)/19,sign=j%3?-1:1;
   if(sign===1&&abs(z-cut)<.81)continue;
   const angle=.79+.51*r();
   for(let i=0;i<5;i++){
     const {axis,skin}=logRing(z+.097*i+.06*r());
     const {p,n}=skin(sign*(angle+.38*(r()-.5)));
     const ink=mix(rgb(0x536e25),rgb(0xb9c75f),.63*r()+.21*sin(i*.82));
     cushion(m,p,axis,unit(cross(axis,n)),n,.047+.053*r(),.09+.085*r(),.027+.029*r(),ink,j+i)
   }
 }
}
// The home tree is the centre of its own level clearing. A scratch mesh
// consumes the original verge seeds without publishing plants in the road.
const spare=new Mesh(),oldOakZ=T.LENGTH;
export function homeTrack(z,x=0,height=0){
 const pt=T.homePoint(z,x);
 return [pt.x,height,pt.y]
}
const oldOakRoot=homeTrack(0,T.HOME_RADIUS);
const front=unit(sub(homeTrack(T.HOME_GATE),oldOakRoot));
const homeDistance=p=>Math.hypot(p[0]-oldOakRoot[0],p[2]-oldOakRoot[2]);
const byHome=(p,pad=0)=>homeDistance(p)<T.HOME_RADIUS+T.HOME_WIDTH/2+pad;
export const homeTree=makeOakFrame(oldOakRoot,front);
export const threshold=homeTree.door;
function courtyard(m){
 const r=random(12742),R=T.HOME_RADIUS,edge=T.HOME_WIDTH/2;
 // A continuous band of path, dappled moss at both edges and skirts
 // under the outer woodland. UVs meet at the forest junction.
 m.grid(120,22,(u,v)=>{
   const z=T.HOME_LENGTH*u,extra=T.outerLimit(z)-T.HOME_LIMIT;
   const x=(edge+1.04)*(1-2*v)-extra*max(0,2*v-1),p=homeTrack(z,x);
   const apron=x<0?extra:1.55*(1-T.smooth((abs(T.homeGap(z,T.HOME_GATE))-5.03)/1.13));
   const fringe=T.smooth((abs(x)-apron-edge+.48)/.93);
   const join=T.smooth((abs(T.homeGap(z,0))-4.46)/1.12);
   const height=fringe*(.14+.078*sin(2*z+x)+.093*sin(4*z-x));
   p[1]=.021+height*(x<0?join:1)-T.smooth((abs(x)-(x<0?extra:0)-edge-.57)/.47)*.22;
   clearingSoil(m,p,U,mix([1.13,1.1,1.02],[.64,.79,.43],fringe*(x<0?join:1)),
     T.clamp(.5-x/((edge+apron)*2.35),.02,.98),u*7,u<.5?0:7)
 });
 m.grid(48,6,(u,v)=>{
   const z=T.HOME_LENGTH*u,d=.1+v*13.8,gap=Math.abs(T.homeGap(z,0));
   const h=-.09+.32*sin(4*u*TAU+2*v)*T.smooth((d-R-edge)/2)-2*T.smooth((d-11)/2.88);
   const p=homeTrack(z,R-d,h-(1-T.smooth((gap-4.46)/1.7))*T.smooth((d-R-edge+.48)/2)*2);
   m.vertex(p,U,0x90a562,p[0]*.37,p[2]*.37,M.moss)
 });
 // Low moss and leaves framing the building plot. Keep the centre
 // clear, including the space for the loose plate on the right.
 const herbs=random(3139),axis=T.homePoint(T.bench.z);
 for(const [x,z] of [[-.67,.87],[.88,1.03],[-.83,-.82],[1.12,-.89]]){
   const mid=add(homeTrack(T.bench.z,T.bench.x+x,.012),[axis.tx,0,axis.ty],-z);
   m.ell(mid,[.207,.065,.169],0x74812c,M.velour,6);
   for(let j=0;j<6;j++){
     const foot=add(mid,[herbs()-.5,.034,herbs()-.5],.49);
     if(j===0)rock(m,foot,.061+herbs()*.02,herbs);
     else tuft(m,foot,.097+.05*herbs(),herbs)
   }
   fern(m,mid,.26+herbs()*.13,herbs)
 }
 for(let j=0;j<90;j++){
   const z=j*T.HOME_LENGTH/90,inside=j%3===0;
   if(abs(T.homeGap(z,T.bench.z))<2.15)continue;
   if(inside?abs(T.homeGap(z,T.HOME_GATE))<4.64:
     abs(T.homeGap(z,0))<4.88||T.homeGate({z}))continue;
   const p=homeTrack(z,(inside?1:-1)*(edge+.23+r()*.37),.038);
   fern(m,p,.39+r()*.49,r);
   if(j%2)rock(m,p,.19+r()*.23,r);
   if(j%7===0)mushroom(m,add(p,U,.11),.26,0xcc6c32);
   if(j%4===2)tuft(m,p,.47,r)
 }
 for(let j=0;j<18;j++){
   const z=(j+.21)*T.HOME_LENGTH/18;
   if(abs(T.homeGap(z,0))<4.96)continue;
   const p=homeTrack(z,-5.7-r()*1.84,-.63);
   const q=add(p,[r()-.5,8+r()*4,r()-.5]);
   m.tube([p,add(p,U,1.91),mix(p,q,.64),q],[.78,.44,.33,.2],0x9a967b,M.bark,8);
   leaves(m,q,5.48,r);leaves(m,mix(p,q,.69),3.64,r);
   m.card(p,4.35,2.52,r()*PI,[626,685,625,454],M.leaves,0x89ab65)
 }
 // Keep the fence beyond the full width of the oak circuit.
 for(const {z,destination} of T.exits){
   const outward=unit(sub(homeTrack(z),oldOakRoot)),side=cross(outward,U);
   const at=(x,d,y)=>add(homeTrack(z,-d,y),side,x);
   m.grid(8,8,(u,v)=>{
     const p=at(2.94*(u-.5),2.13+v*2.82,.012+.28*sin(v*PI)*T.smooth(v*3));
     m.vertex(p,U,0xd6ceab,u,v,M.trail)
   });
   for(const sign of [-1,1]){
     m.tube([at(sign,3.6,.02),at(sign*1.07,3.6,1.44)],[.124,.092],0xd89655,M.wood,8);
     m.ell(at(sign*1.07,3.6,1.46),[.113,.119,.113],destination.open?destination.tint:0xebb977,destination.open?M.light:M.amber,8);
     fern(m,at(sign*1.37,3.34,.08),.86,r)
   }
   if(!destination.open){
     for(const y of [.65,1.09])m.tube([at(-1.25,3.52,y),at(1.25,3.52,y+.064)],[.107,.11],0xf1ba79,M.wood,8);
     continue
   }
   m.tube([at(-1.45,3.54,1.12),at(-.52,3.54,1.12)],[.154,.114],0xe2a162,M.wood,8);
   m.ell(at(-.97,3.38,1.13),[.076,.086,.073],destination.tint,M.light,7)
 }
}
function oldOak(m){
 const r=random(1731),p=oldOakRoot;
 house(m,homeTree);
 const a=homeTree.at;
 m.tube([a(.11,10.32,-.64),a(.05,11.67,-.64),a(.25,12.72,-.56)],[.245,.205,.137],0xe6bc89,M.oak,14);
 m.tube([a(.05,11.52,-.64),a(1.22,11.62,-.64),a(2.42,11.75,-.78)],[.394,.362,.192],0xe6bd89,M.oak,13);
 m.ell(a(1.43,11.874,-.64),[1.39,.116,.64],0x92ad47,M.moss,22,homeTree.right,U,homeTree.front);
 // Split oak slats sit flush with the moss, tied to the supporting limb.
 for(let j=0;j<7;j++){
   const x=.72+.29*j,span=.624+.036*cos(j*2.7);
   m.ell(a(x,11.956,-.64),[.173,.044,span],j%2?0xd0904d:0xe9aa64,M.wood,14,homeTree.right,U,homeTree.front);
   for(const side of [-1,1]){
     m.ell(a(x,11.982,-.64+.417*side),[.024,.012,.024],0x714621,M.wood,6);
     m.ell(a(x,11.927,-.64+.557*side),[.19,.084,.144],j%3?0x748f37:0xb8b741,M.velour,8)
   }
 }
 for(const x of [.67,2.38])for(const side of [-1,1]){
   const p=a(x,11.91,-.64+side*.49);
   m.tube([p,a(x,11.51,-.64+side*.25),a(x,11.43,-.64)],[.035,.035,.032],0xc99851,M.wood,7)
 }
 leaves(m,a(-1.94,12.76,-1.28),2.25,r);
 const shop=unit(sub(homeTrack(T.bench.z),oldOakRoot));
 for(let i=0;i<13;i++){
   const a=i/13*TAU,dir=[cos(a),0,sin(a)];
   if(distance(dir,front)>.826&&distance(dir,shop)>.57){
     const n=cross(U,dir);
     const knee=add(add(add(p,U,.21),dir,1.87),n,.43*sin(i));
     const toe=add(add(p,dir,2.52),n,.17*cos(3*i));
     m.tube([add(p,U,1.96+.48*sin(i)),add(add(p,U,.68),dir,1.27),knee,toe],
       [.367,.34,.213,.043],0xdfc79a,M.oak,10);
     // Moss seams sit on the upper lip. Submerged root ends stay
     // inside the grass shoulder, clear of the full circuit and stairs.
     for(const side of [-1,1]){
       const fork=add(add(knee,n,side*.294),dir,.187);
       const tip=add(add(add(toe,n,.43*side),U,-.083),dir,.13);
       m.tube([knee,fork,tip],[.123,.067,.017],0xddbc8c,M.root,6);
       m.ell(add(add(knee,n,.075*side),U,.165),[.14,.056,.182],0x819743,M.velour,6,n,U,dir)
     }
   }
   const from=add(p,U,3.98+.414*i);
   const elbow=add(add(from,dir,1.31),U,.34*sin(i*7.7));
   const tip=add(add(from,dir,2.51+.483*r()),U,1.55+1.67*r());
   const open=T.smooth((tip[1]-8.2)/2.8);
   tip[1]-=1.35*open;
   m.tube([from,elbow,mix(elbow,tip,.423),tip],[.41,.331,.17,.052],0xe9cea5,M.oak,9);
   leaves(m,tip,3.98-1.56*open,r);
   spray(m,mix(tip,elbow,.45),dir,.78,r)
 }
}
// Conservative bounds include leaf sway and a loaded branch. Compute
// them once on upload, keeping the per-frame work independent of polycount.
export function bounds(m){
 const low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity];
 for(let i=0;i<m.n*12;i+=12)for(let j=0;j<3;j++){
   const x=m.v[i+j];if(x<low[j])low[j]=x;if(x>high[j])high[j]=x
 }
 return {middle:mix(low,high,.5),extent:add(times(sub(high,low),.5),[.47,.32,.47])}
}
// A permanent stand between the solid banks and the distant skyline.
// Leave space around both loops, the sides of each fork and the oak.
// The diameter and bend weight fit in the two unused normal components.
// Billboarding around the vertical axis keeps the roots fixed as the
// camera turns. Share the sky batch, tree atlas and depth buffer.
function woodland(m){
 const samples=[];
 for(let z=0;z<T.LENGTH;z+=1.2){
   const {x,y}=T.routePoint(z);
   samples.push({x,y,r2:(6.85+T.split(z))**2})
 }
 const r=random(90714),cols=[[13,389],[413,405],[842,402]];
 for(let k=-10;k<=10;k++)for(let j=-16;j<=14;j++){
   const x=4.49*(j+.8*r()),z=4.2*(k+.84*r());
   if(byHome([x,0,z],4.6)||samples.some(p=>(p.x-x)**2+(p.y-z)**2<p.r2))continue;
   const [u0,w]=cols[Math.floor(r()*3)],flip=r()<.5;
   const height=11.4+5.33*r()+1.28*sin(z*.44+x*.54);
   const half=height*(.135+.11*r());
   const pigment=times([.83,.924,.758],.71+.46*r());
   m.grid(1,2,(u,v)=>{
     const uv=(u0+w*(flip?1-u:u))/1254;
     m.vertex([x,-4.26+height*v,z],[(2*u-1)*half/5,v,0],pigment,uv,(709-683*v)/1254,M.woodland)
   })
 }
}
export function forest(upload){
 const accept=chunk=>{
   if(!chunk.m.count)return;
   if(chunk.radius<80)Object.assign(chunk,bounds(chunk.m));
   upload(chunk)
 };
 const r=random(97148);
 const section=(z,radius,fill,isHollow=false)=>{
   const m=new Mesh();fill(m);
   accept({m,origin:track(z),radius,isHollow})
 };
 section(0,100,m=>{
   woodland(m);
   m.grid(48,2,(u,v)=>m.vertex([cos(u*TAU)*49,(v-.5)*116,sin(u*TAU)*49],U,0xffffff,u*6,v,M.sky));
   m.grid(1,1,(u,v)=>m.vertex([(u-.5)*146,-3.96,(v-.5)*88],U,0x535f3c,u*19,v*13,M.moss));
 });
 for(let i=0;i*7.5<T.LENGTH;i++){
   const z=i*7.5;
   section(z+3.75,11,m=>{
     roads(m,z,z+7.5,r);borders(m,z);verge(m,z);flowers(m,z);floorDetail(m,z);
     for(const root of T.lowRoots)if(root.z>=z&&root.z<z+7.5){
       const xs=Array.from({length:19},(_,i)=>(i-9)*.237);
       const wood=xs.map(x=>track(T.rootAt(root,x),x,root.side,-.005-.05*T.smooth((abs(x)-1.78)/.38)));
       m.tube(wood,xs.map(x=>T.rootWidth(root,x)),0xc4a280,M.root,7,.94)
     }
     for(const t of T.trees)if(t.z>=z&&t.z<z+7.5)oak(m,t,r,accept)
   })
 }
 for(const d of T.dens)section((d.z+d.end)/2,(d.end-d.z)*.5+5,m=>hollow(m,d,r),true);
 // Bound the water, high bridge and side crossings independently, so the
 // camera can discard the entire set of planks and reeds around the bend.
 section(T.BANK,19,m=>pond(m,r));
 section((LOG.start+LOG.tip)/2,9,windfall);
 section((T.SOURCE+T.SINK)/2,11,rivulet);
 for(const z of T.LINKS)section(z,7,m=>link(m,z));
 section(T.OVER,12,m=>deck(m,r));
 section(oldOakZ,21,courtyard);
 section(oldOakZ,14,oldOak)
}
