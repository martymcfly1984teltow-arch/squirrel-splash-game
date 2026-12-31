import {Mesh,X,U,Z,MAT as M,add,sub,times,mix,unit,cross,axes,random,TAU,rgb,distance} from './mesh.js';
import {base,trunkAt,trunkWidth} from './forest.js';
import {expression} from './reactions.js';
import {smooth,clamp,SETTLE,digging as digStage} from './trail.js';
const {sin,cos,abs,min,max,PI}=Math;
const coat=0xa8542a,cream=0xffebce;
const lerp=(a,b,t)=>a+(b-a)*t;
const hairs=[0x843717,0xb86832,0xc47736,0xa74d20,0x7d3119,0xc8844e,0x9d4821].map(rgb);

// Tapered locks with independent root, bend and glint. They are anchored in
// local coordinates so they move with the skin instead of sparkling at rest.
function lock(m,o,middle,tip,w,n,c,half,detail=true){
 const k=m.n;
 m.vertex(add(o,w,-half),n,times(c,detail?.83:.998),0,0,M.hair);
 m.vertex(add(o,w, half),n,times(c,detail?.87:1.02),1,0,M.hair);
 if(detail){
   m.vertex(add(middle,w,.52*half),n,c,1,.59,M.hair);
   m.vertex(add(middle,w,-.52*half),n,c,0,.59,M.hair);
   m.vertex(tip,n,times(c,1.22),.5,1,M.hair);
   m.quad(k,k+1,k+2,k+3);m.tri(k+2,k+3,k+4)
 }else{
   m.vertex(tip,n,times(c,1.16),.5,1,M.hair);m.tri(k,k+1,k+2)
 }
}
// Bend the tail by transporting 22 bands along its spine. In each
// band the hair roots share a local coordinate system. The tip motion
// is added in the vertex shader. No random locks are rebuilt per frame.
const coats=new Map();
function brushBands(detail){
 if(coats.has(detail))return coats.get(detail);
 const r=random(907),bands=[];
 for(let j=0;j<22;j++){
   const count=detail?96:53;
   const m=new Mesh(count*(detail?5:3));
   const b=X,h=U,f=Z,center=[0,0,0],scale=1;
   const a=j/22,fullness=sin(PI*a)**.62;
   const radius=.034*(1-a)+(.119+.049*a)*fullness+.004;
   for(let i=0;i<count;i++){
     const theta=(i+r())*TAU/count;
     const n=add(times(b,cos(theta)),h,sin(theta)),w=cross(n,f);
     const o=add(add(center,f,r()*.049*scale),n,radius*(.84+.187*r()));
     const tuft=sin(7*theta-2*a+.94*sin(10*a));
     const len=scale*(.117+r()*.062+.028*tuft)*(.58+.42*fullness);
     const spread=(.218+r()*.192+.124*tuft)*(.41+.59*fullness);
     const curl=(r()-.47)*.129+.164*cos(7*theta-2*a);
     const bend=add(add(add(o,n,len*spread*.865),f,.48*len),w,len*curl*.36);
     const tip=add(add(add(o,n,len*spread),f,len),w,len*curl);
     const c=times(hairs[Math.floor(r()*hairs.length)],.86+r()*.104+.114*a+.164*cos(theta)+.061*tuft);
     lock(m,o,bend,tip,w,n,c,(.0048+.0056*r())*scale,detail)
   }
   bands.push(m)
 }
 coats.set(detail,bands);
 return bands
}
function brush(m,p,x,s,pose,seat,drive,phase,low,detail,gesture){
 const {air,scale,arcTime,tree,pivot}=pose;
 const bands=brushBands(detail),t=s.time,rows=bands.length,width=detail?22:14;
 const sleep=s.sleep||0,wind=s.mode==='nest'?0:s.sky.wind;
 const recovery=s.impact>0?1-smooth((SETTLE-s.impact)/.5):0;
 const stream=smooth(air*.9);
 const balance=s.plume*(1-sleep)+.096*(s.sight||0);
 const lift=clamp(.235+.74*seat+.093*(1-drive)-.17*stream-.065*low-.16*tree,0,1);
 const trail=tree*(1-.55*smooth(-s.rise));
 const curve=[],flourish=(1-tree)*(1-s.openingPose);
 const upright=seat*(1-sleep)*(1-air)*(1-tree);
 // A squirrel draws its tail into an S at rest. The last third flexes a
 // little later than the base, especially just after all four feet land.
 const settle=1-smooth((s.touchTime??1)/.49);
 const flick=upright*(.52+.48*sin(t*1.63))*smooth((sin(t*3.04)-.41)*1.8);
 // Delay the wave progressively towards the tip. Swing away from the head
 // during take-off and tuck out of the landing line on the receiving limb.
 for(let j=0;j<=rows;j++){
   const a=j/rows,wave=sin(phase-a*4.2-.4)*drive;
   const pulse=arcTime>=0?sin(PI*clamp(arcTime*1.18-.38*a,0,1)):recovery*sin(PI*clamp(1.18-.38*a,0,1));
   const delayed=arcTime>=0?sin(PI*clamp(arcTime-.28*a,0,1)):recovery*sin(PI*.28*a);
   // A diving spine pitches the tail upward on its own. Lag the tip
   // behind that rotation and sweep it clear of the landing line.
   const counter=pose.angle*.46*a-.057*recovery*(1-recovery)*4*a*a;
   const slopeBack=arcTime>0?smooth((arcTime-.38)/.44):0;
   const sweep=sin(1.91*a)*(.264+.154*flourish*seat+.142*air+.053*flourish+.106*delayed);
   const brake=sin(PI*smooth((arcTime-.58-.09*a)/.43))*air;
   const waveBack=pose.load*.116+.18*brake-.126*pulse+.078*recovery;
   // The base turns with the pelvis. The last third continues the last
   // stroke independently, then folds over in the seated silhouette.
   const end=smooth((a-.49)/.51);
   const answer=gesture.sweep*sin(2.4*a)+gesture.tip*end;
   const side=answer-sweep*(1-.64*trail)+a*a*(.074*sin(t*1.92+a*3.1)+.037*sin(t*3.1)+.24*pivot-.136*seat)
     +tree*.079*sin(phase-a*4.25)*a*s.drive+.082*s.traverse*tree*a
     -s.sway*.34*a+balance*a*(.24+.76*a)-.076*flourish*a*air+.08*slopeBack*air*a;
   // Rise beside the rump, arch away from the back and let the tip
   // fall clear of the crest. It should read as a hook even in profile.
   const arch=-.241-.27*(1-(1-a)**5)-.659*smooth((a-.34)/.75);
   const rear=lerp(-.241-1.088*a+.247*lift*a*a-.049*lift*sin(a*TAU),arch,upright)
     +.053*flick*end-.047*trail*a+.043*settle*a*a-.141*stream*a+.045*delayed;
   const rise=.127*sin(PI*a)+.039*a+lift*(.663*a-.142*sin(TAU*a)-.146*smooth((a-.72)/.28));
   const high=.247+lerp(rise,.731*smooth(a/.71)-.254*smooth((a-.656)/.43),upright)
     +gesture.lift*sin(a*2.15)+.067*flick*end+.067*settle*a*a*sin(13.4*(s.touchTime||0)-1.9*a)
     -(s.heave||0)*.148*a*a+counter+a*a*waveBack+
     .078*delayed*a+.093*abs(balance)*a+.065*tree*a*sin(phase-3*a)*s.drive+
     a*(.11*wave+.046*sin(t*2.24-a*4.53)+.093*pulse-.046*stream-.056*wave*a)-.112*low+.042*pivot;
   // Curl the plume around the flank for sleep. The end responds to
   // gusts several frames later than the base.
   const swish=(.062*flick+.036*upright*sin(t*2.7-a*3.9))*a*a+wind*.051*a*a*sin(3.2*t-4.1*a)+.038*waveBack*a;
   curve.push(p(lerp(side+swish,-.62*sin(a*PI*.88),sleep),
     lerp(high,.153+.063*sin(a*PI)+.019*sin(t*2.35-a),sleep),
     lerp(rear,-.246-.16*sin(a*TAU)+.58*a*a,sleep)))
 }
 let previous,transport=x;
 for(let j=0;j<=rows;j++){
   const center=curve[j],a=j/rows;
   const f=unit(sub(curve[min(rows,j+1)],curve[max(0,j-1)]));
   const b=unit(cross(f,transport)),h=transport=unit(cross(b,f));
   const fullness=sin(PI*a)**.62;
   const radius=scale*(.034*(1-a)+(.119+.049*a)*fullness+.004);
   const ring=m.n;
   for(let i=0;i<=width;i++){
     const angle=i*TAU/width+.23*a,n=add(times(b,cos(angle)),h,sin(angle));
     const c=mix(rgb(0x703322),rgb(0xc87b42),.34+.23*cos(angle)+.23*a);
     m.vertex(add(center,n,radius),n,c,i/width,a,M.fur);
     if(i&&previous!==undefined)m.quad(previous+i-1,previous+i,ring+i,ring+i-1)
   }
   previous=ring;
   if(j<rows)m.place(bands[j],center,b,h,f,scale)
 }
}
// A gripping paw travels against the body until it releases. A cubic
// swing returns it to the next hold with the same boundary velocity.
function gripCycle(gait,j,front,size){
 const stride=.76/size;
 const u=(gait+(front?0:.468)+(j===1?(front?.109:.075):0))%1;
 const fraction=front?.553:.517;
 const v=clamp((u-fraction)/(1-fraction),0,1);
 return {travel:stride*(fraction*.5-u+smooth(v)),lift:sin(PI*v)**2}
}
// A planted paw travels at exactly the speed of the ground, backwards
// relative to the body. Stagger the pairs at a walk and draw both hind
// paws beneath the chest during the short airborne phase of a bound.
export function footfall(gait,front,side,slow,rapid){
 const stride=lerp(lerp(1.43,.88,slow),1.94,rapid);
 const delay=(side<0?lerp(.071,.5,slow):0)+(front?0:lerp(.564,.48,slow));
 const u=(gait+delay+.11)%1;
 const contact=lerp(front?.292:.276,.535,slow)-.066*rapid;
 const v=clamp((u-contact)/(1-contact),0,1);
 return {travel:stride*(contact*.5-u+smooth(v)),lift:sin(PI*v)**2,plant:u<contact}
}
// The upper coat flows along one continuous surface from rump to
// shoulders. Rings widen at the haunches, with a cream ventral stripe.
function mantle(m,a,b,x,up,f,scale,detail){
 const span=distance(a,b)/scale;
 const sections=[
   [-.238,.01,.018],[-.215,.103,.106],[-.159,.163,.167],[-.08,.199,.204],
   [0,.208,.213],[span*.18,.2,.208],[span*.39,.182,.194],
   [span*.6,.176,.186],[span*.81,.174,.179],[span,.167,.171],
   [span+.08,.143,.152],[span+.125,.109,.124],[span+.162,.058,.071],[span+.176,.015,.021]
 ];
 const r=random(683),width=detail?28:20;
 const color=(u,h)=>{
   const tint=mix(rgb(0x904120),rgb(0xb46734),smooth((u+.075)*2.65));
   const chest=smooth((-h-.49)*3.94)*smooth((u+.207)*6.5);
   return mix(times(tint,1-.10*h+.09*sin(17*u+2*h)),rgb(cream),chest)
 };
 m.grid(width,sections.length-1,((u,v,i,j)=>{
   const [q,w,d]=sections[j],c=cos(u*TAU),h=sin(u*TAU);
   const p=sections[max(0,j-1)],n=sections[min(sections.length-1,j+1)];
   const lean=((p[1]-n[1])*c*c+(p[2]-n[2])*h*h)/(n[0]-p[0]);
   m.vertex(add(a,axes(x,up,f,c*w,h*d,q),scale),unit(axes(x,up,f,c,h,lean)),color(q,h),u,v,M.fur)
 }));
 const count=detail?1030:390;
 for(let i=0;i<count;i++){
   const j=1+Math.floor(r()*11),v=r(),angle=r()*TAU;
   const c=cos(angle),h=sin(angle),lo=sections[j],hi=sections[j+1];
   const q=lerp(lo[0],hi[0],v),w=lerp(lo[1],hi[1],v),d=lerp(lo[2],hi[2],v);
   const root=add(a,axes(x,up,f,w*c,h*d,q),scale);
   const n=unit(axes(x,up,f,c,h,((lo[1]-hi[1])*c*c+(lo[2]-hi[2])*h*h)/(hi[0]-lo[0])));
   const dir=unit(axes(x,up,f,(lo[1]-hi[1])*c,(lo[2]-hi[2])*h-.016,lo[0]-hi[0]));
   const len=(.025+r()*.039)*scale*(1-.41*smooth((-h-.6)*3));
   const tip=add(add(root,dir,len),n,(.114+r()*.128)*len);
   const tint=times(color(q,h),.912+.187*r());
   lock(m,root,null,tip,unit(cross(dir,n)),n,tint,.0037*scale,false)
 }
}
// The undercoat stays in skin coordinates through changes of heading.
// Eyes, ears, whiskers, nose and eyelids are articulated separately.
const skulls=new Map();
function skull(detail){
 if(skulls.has(detail))return skulls.get(detail);
 const m=new Mesh(detail?7300:3600),hx=X,hy=U,hz=Z,size=1;
 const H=(x,y,z)=>[x,y,z];
 // Taper from the crown to the nose using elliptical sections. The warm
 // brow blends through the cheek into the pale throat under the jaw.

 const rings=[
   [-.185,.011,.014,.017],[-.157,.017,.105,.114],[-.09,.021,.149,.153],
   [-.019,.012,.156,.165],[.037,.014,.15,.15],[.079,.004,.142,.135],
   [.113,-.007,.132,.122],[.146,-.019,.114,.107],[.177,-.038,.103,.091],[.21,-.046,.078,.073],
   [.243,-.056,.057,.048],[.263,-.057,.021,.022]
 ];
 function faceColor(depth,c,g){
   const cheek=smooth((-g-.144+.11*sin(depth*22))*2.37)*smooth((depth+.101)*6.5);
   const bridge=smooth((depth+.056)*3.65);
   const base=mix(rgb(0x8c3918),rgb(0xbf642a),bridge);
   const socket=Math.exp(-((depth-.112)**2*209+(g-.195)**2*5.7))*abs(c);
   const muzzle=smooth((depth-.112)*10)*smooth((-g+.56)*1.45);
   const stripe=Math.exp(-((g+.28)**2*20))*smooth((depth+.08)*7);
   const brow=Math.exp(-((depth-.096)**2*281+(g-.536)**2*49))*abs(c);
   const accent=Math.exp(-((depth-.146)**2*278+(g+.198)**2*26))*abs(c);
   const copper=times(base,.982-.59*socket+.122*stripe+.086*sin(depth*22.2+g*1.6));
   const color=mix(mix(copper,rgb(0xffcc88),.51*brow+.44*accent),rgb(0xf4c996),muzzle*.835);
   return mix(color,rgb(0xffebc1),cheek)
 }
 const width=detail?32:22;
 for(let j=0;j<rings.length;j++){
   const [depth,height,w,h]=rings[j];
   const a=rings[max(0,j-1)],b=rings[min(j+1,rings.length-1)];
   for(let i=0;i<=width;i++){
     const theta=i*TAU/width,c=cos(theta),g=sin(theta);
     const o=H(w*c,height+h*g,depth);
     const slope=((a[2]-b[2])*c*c+(a[3]-b[3])*g*g+(a[1]-b[1])*g)/(b[0]-a[0]);
     const normal=unit(axes(hx,hy,hz,c,g,slope));
     const col=faceColor(depth,c,g);
     const id=m.vertex(o,normal,col,i/width,j/rings.length,M.fur);
     if(i&&j)m.quad(id-width-2,id-width-1,id,id-1)
   }
 }
 // A short undercoat radiates out along the cheekbones. Each hair rests
 // against two adjacent sections, following the taper of the snout.
 const comb=random(924);
 for(let j=2;j<rings.length-1;j++){
   const [z0,y0,w0,h0]=rings[j],[z1,y1,w1,h1]=rings[j+1];
   const count=detail?174:74;
   for(let i=0;i<count;i++){
     const a=TAU*(i+comb())/count,c=cos(a),g=sin(a),v=comb();
     const z=lerp(z0,z1,v),w=lerp(w0,w1,v),h=lerp(h0,h1,v);
     const o=H(w*c,lerp(y0,y1,v)+h*g,z);
     const n=unit(axes(hx,hy,hz,c,g,((w0-w1)*c*c+(h0-h1)*g*g+(y0-y1)*g)/(z1-z0)));
     const tangent=unit(axes(hx,hy,hz,c*(w0-w1),y0-y1+g*(h0-h1)-.003-.01*abs(c),z0-z1));
     const len=size*(.019+comb()*.031)*(.71+.67*abs(c))*(1-.48*smooth((z-.13)*9));
     const tip=add(add(o,tangent,len),n,len*(.118+.159*comb()));
     const tint=times(faceColor(z,c,g),.852+.301*comb());
     lock(m,o,null,tip,unit(cross(tangent,n)),n,tint,.0023*size,false)
   }
 }

 // Fine cheek fans and facial streaks follow the zygomatic arch.
 const r=random(4381);
 for(const j of [-1,1])for(let i=0;i<(detail?236:86);i++){
   const h=r(),u=r(),a=.023+.109*u;
   const o=H(j*(.151-.019*u-.013*h),-.074+.107*h,a);
   const n=unit([j,-.48+.59*h,.13]);
   const tip=add(add(add(o,n,.014+r()*.021),hz,-.036-.029*r()),hy,-.022);
   const tint=mix(rgb(0xf9dfad),rgb(0x9a532d),smooth((h-.06)*1.45));
   lock(m,o,null,tip,hy,n,times(tint,.78+r()*.34),.0025,false)
 }
 // Two short, swept cream stripes sit below the eyes. Short tufts at the
 // bridge of the nose keep the pale muzzle separate from the whiskers.
 for(const side of [-1,1])for(let i=0;i<(detail?94:38);i++){
   const u=r(),y=-.036+.018*r()+.024*(u-.5)**2;
   const start=H(side*(.153-.036*u),y,.055+.108*u);
   const normal=unit([side,-.16,.45]);
   const tip=add(start,[side*.008,-.007-r()*.006,-.019-r()*.018]);
   lock(m,start,null,tip,U,normal,times(rgb(0xfbd398),.73+.26*r()),.002,false)
 }
 skulls.set(detail,m);return m
}
// Cache the immutable comb directions on each limb. The individual
// vertices follow the articulated joints without per-frame re-seeding.
const combs=new Map();
function combMap(count){
 if(combs.has(count))return combs.get(count);
 const r=random(count*987),points=[];
 for(let j=0;j<count;j++){
   const a=TAU*r(),b=1.97*(r()-.41);
   const ox=cos(a)*cos(b),oy=sin(b),oz=sin(a)*cos(b);
   if(oy<-.68)continue;
   points.push([ox,oy,oz,.66+.6*r(),.88+.261*r()])
 }
 combs.set(count,points);return points
}
export function sammy(m,s,pose,detail=true){
 const {origin,x,y,z,tree,air,angle,load,arcTime,pivot}=pose;
 const size=pose.scale||1;
 const {time:t,drive,gait}=s;
 const g=expression(s),engaged=g.weight;
 const cleaning=(s.idleGroom||0)*(1-engaged),sleep=s.sleep||0;
 const alertness=s.sniffing*(1-cleaning)*(1-s.openingPose);
 const dit=1-smooth(abs(s.listen-.435)/.18);
 const flinch=sin((.68-s.listen)*16)*dit;
 // On an eight-metre descent Sammy catches the lip first and tucks in
 // the hips. Interpolate through contact, including the last airborne frames.
 const snag=s.mode==='swing'&&s.band-s.toBand===2?smooth((arcTime-.851)/.149):
   s.impact&&s.arrivalDrop===2?1-smooth((SETTLE-s.impact-.032)/.288):0;
 const phase=TAU*gait,step=sin(phase),double=cos(phase);
 const work=digStage(s),digging=work?.scoop||0,slow=max(s.creep,tree,s.crouch);
 const sniff=work?.sniff||0,show=work?.present||0;
 const rake=sin((work?.cycle||0)*TAU)*digging;
 const climb=tree*drive,brace=sin(phase-.58)*climb;
 // Alternate loading the shoulder and the hip against the bark. The
 // paws are projected onto the actual stem separately below.
 const haul=climb*sin(phase+.89),scapula=climb*cos(phase-.23);
 const descent=tree*smooth(-s.rise);
 const twist=climb*(.035*sin(phase-.94)+s.traverse*.042);
 const bark=tree>.001&&s.tree?base(s.tree):null;
 const thrust=air*(1-smooth((arcTime-.12)/.57));
 const gather=air*smooth((arcTime-.46)/.37);
 const settleT=s.impact>0?SETTLE-s.impact:0;
 const paws=[];
 const settle=s.impact>0?sin(PI*smooth(settleT/(.315+.035*(s.arrivalDrop||0)))):0;
 const chestCatch=s.impact>0?sin(PI*smooth(settleT/.226)):0;
 const hipCatch=s.impact>0?sin(PI*smooth((settleT-.065)/.342)):0;
 const catchLag=s.impact>0?1-smooth((SETTLE-s.impact)/.218):s.mode==='swing'?smooth((arcTime-.907)/.093):0;
 // The wrists yield before the haunches. Do not snap all four legs
 // straight into a crouch on the very first grounded frame.
 const touch=s.touchTime??1,weight=s.touchForce||0;
 const wrist=weight*sin(PI*smooth(touch/.226));
 const haunch=weight*sin(PI*smooth((touch-.061)/.287));
 const landing=s.impact>0?settle*.85:.53*wrist+.45*haunch;
 const squat=lerp(s.crouch*smooth(touch/.106),s.crouch,s.duck||s.den?1:0);
 const compression=max(load,squat,landing,s.compression||0);
 const reachForward=smooth((arcTime-.46)/.34);
 const fold=air*sin(PI*smooth((arcTime-.22)/.53))**2;
 const push=air*(1-reachForward),catching=air*reachForward;
 const extension=air*(.55+.45*sin(PI*arcTime))+.22*thrust-.19*gather;
 const low=clamp(compression+.27*digging+.45*sniff,0,1);
 const seat=max(max(s.poise,s.openingPose)*(1-low)*(1-tree)*(1-air),g.seat,show*.92)*(1-sleep);
 const running=drive*(1-air)*(1-tree);
 // The rear pair lands under the abdomen before driving into the
 // longest suspended phase. Both rhythms follow distance, not time.
 const bound=running*(1-slow),flex=cos(phase+1.17)*bound;
 const bob=(.036+.021*s.rapid)*(-step-.36*cos(2*phase))*bound+.014*cos(phase*2)*slow*running;
 const watch=s.sight||0;
 const breath=lerp(.009*sin(t*3.8)+.004*sin(t*6.6),.012*sin(t*2.35),sleep);
 const stride=.079*flex+.11*extension+.045*brace+.024*digging;
 const lean=(s.heave||0)*(1-air)*(1-seat);
 const bank=(s.bank||0)*(1-air)*(1-tree)*(1-seat);
 const lift=bob+.53*breath-.099*low-.039*seat+.015*pivot-.018*brace-.113*sleep-.018*watch;
 const bracePull=.5-.5*cos(PI*snag);
 const forward=unit(add(times(z,cos(angle)),y,sin(angle))),up=unit(add(times(y,cos(angle)),z,-sin(angle)));
 const p=(a,b,c)=>add(origin,axes(x,up,forward,a,b,c),size);
 const E=(center,w,h,d,c,mat=M.fur,k=12)=>m.ell(center,[w*size,h*size,d*size],c,mat,k,x,up,forward);
 const limb=(a,b,w,tip,c)=>m.tube([a,mix(a,b,.38),b],[w*.85,w,tip].map(q=>q*size),c,M.fur,9);
 const pelvis=p(.028*step*running+twist-.027*bank-.18*g.side,.295+lift+.026*flex+.026*haul+.019*lean-.026*haunch+.043*digging+.045*catchLag-.132*bracePull-.043*hipCatch+.014*thrust,
   -.164-.52*stride+.045*load-.126*bracePull+.034*sleep+.028*climb*double);
 const shoulder=p(g.side-.028*step*running-.83*twist+.067*bank+.019*digging*sin(PI*(work?.cycle||0)),
   .336+lift+g.up-.026*lean-.037*wrist+.263*seat-.033*double*bound-.023*haul+breath+.028*push-.013*catching-.033*catchLag-.054*snag-.039*chestCatch-.052*sleep-.036*cleaning
   -.042*sniff-.046*digging+.018*rake-.026*climb+.012*descent,
   .148+g.lean+stride+.038*lean-.172*seat-.061*load+.024*rake+.031*catchLag-.131*bracePull-.046*sleep+.057*watch);
 const neck=add(add(shoulder,up,(.074+.028*seat)*size),forward,.096*size);
 brush(m,p,x,s,pose,seat,running,phase,low,detail,g);

 // Haunches, scapulae and the softer ventral line deform around the spine.
 const spine=unit(sub(shoulder,pelvis)),back=unit(cross(x,spine));
 const mid=mix(pelvis,shoulder,.56);
 mantle(m,pelvis,shoulder,x,back,spine,size,detail);
 // Ruff under the jaw, flowing into the pale chest.
 const ruff=add(shoulder,forward,.09*size);
 E(ruff,.121,.137,.107,cream,M.fur,16);
 limb(shoulder,neck,.143,.116,coat);
 // Lead a turn with the eyes. Two small glances and an ear flick can
 // continue independently when the rest of the body is at rest.
 const inspect=s.mode==='nest'&&!s.entering&&!s.portrait&&!s.nap;
 const attention=inspect?smooth((sin(.895*t)-.357)/.53)*(1-engaged):0;
 const glance=(.102*sin(t*2.15)+(.074+.18*seat)*sin(t*.71))*(1-watch)*(1-.89*engaged);

 const turn=.263*attention+.155*(s.bank||0)+.87*alertness*s.scentSide+.24*flinch-.48*sleep+
   (.84-.48*alertness)*glance*(1-air)*(1-tree)*(1-digging)-.22*s.sway+.53*s.openingPose+.023*s.spin*(1-air)*(1-tree)+
   .34*pivot+.32*s.traverse*tree+.054*sin(phase-.82)*climb+.73*show*s.dx*(s.reverse>.5?1:-1)+
   (s.tree ? .49 : s.mode==='nest'?0:s.look*.43)*engaged;
 const swivel=clamp(Math.atan(turn)+g.yaw,-1.34,1.34);
 const hf=add(times(forward,cos(swivel)),x,sin(swivel)),right=unit(cross(hf,up));
 const nod=.052*sin(t*2.62)+.054*attention+.069*seat-.164*low-.302*digging+.066*rake-.435*sniff-.206*show-.082*tree+.149*descent-.112*load+g.pitch-.37*angle-.12*catching+.055*s.openingPose-
   .24*alertness*(.81+.17*sin(17*t))-.264*cleaning-.17*sleep+.117*snag+.106*load-.08*(s.toBand<s.band&&s.mode==='swing'?load:0)-.216*(s.depression||0)-.037*watch+.101*(s.vista||0)
   -.125*gather+.095*chestCatch+.034*brace+.078*lean+.067*wrist-.041*haunch+.036*double*bound;
 const hz=add(times(hf,cos(nod)),up,sin(nod));
 const roll=g.roll+.056*scapula-.078*bank+.021*step*running;
 const hx=add(times(right,cos(roll)),cross(right,hz),sin(roll)),hy=cross(hx,hz);
 const head=add(add(neck,up,size*(.069+.028*seat+.009*sin(t*3)-.43*bob+.017*haul-.024*digging-.017*sniff-.063*sleep-.025*cleaning)),hf,size*.026);
 const noseTwitch=g.nose+.0037*(.4+2.2*alertness+sniff+digging+.3*seat)*sin(t*22.6)*sin(t*3.9);
 const H=(a,b,c)=>add(head,axes(hx,hy,hz,a,b,c),size);
 const face=(a,b,c,w,h,d,col,mat=M.fur,k=12)=>m.ell(H(a,b,c),[w*size,h*size,d*size],col,mat,k,hx,hy,hz);
 m.place(skull(detail),head,hx,hy,hz,size);
 const r=random(837);
 // The lower lip peeks out just below the paired whisker pads.
 face(0,-.101-g.jaw,.193-.38*g.jaw,.071,.042,.058,0xf9e4c2,M.fur,16);
 face(0,-.075,.26,.0026,.019,.004,0x633f31,M.fur,8);
 // A flattened triangular rhinarium with a single soft reflection.
 const nose=-.05+noseTwitch;
 const noseRows=[[-.014,.004,.002],[-.005,.018,.009],[.006,.026,.012],[.012,.021,.009],[.016,.005,.003]];
 m.grid(16,4,(u,v,i,j)=>{
   const a=u*TAU,[dy,w,d]=noseRows[j],c=cos(a),g=sin(a);
   m.vertex(H(c*w,nose+dy,.265+g*d),unit(axes(hx,hy,hz,c,(v-.5)*2.65,g)),
     j>2?0x50342b:0x301f1b,u,v,M.gloss)
 });
 face(-.005,nose+.011,.274,.006,.0014,.0015,0xc89777,M.light,6);
 const slowBlink=smooth((.13-abs((t+.41)%6.87-.22))/.094);
 const blink=max(.025,1-.968*max(slowBlink,smooth((.089-abs((t+.76)%3.73-.11))/.067))-sleep-.41*cleaning-.19*wrist-.17*chestCatch-g.lids);
 const focus=clamp(.17*s.spin+.36*sin(1.57*t)*(1-engaged)+g.eye+flinch+.44*attention,-1,1)*(1-sleep)*(1-air);
 // Groom the coat in the local frame of each moving part. The comb turns
 // away from the face and follows the flank down to the hock.
 const nap=(center,rx,ry,rz,right,upward,axial,base,count,length,cut)=>{
   for(const [ox,oy,oz,len,tint] of combMap(count)){
     if(oz>cut)continue;
     const n=axes(right,upward,axial,ox,oy,oz);
     const q=add(center,axes(right,upward,axial,rx*ox,ry*oy,rz*oz),size);
     const w=unit(cross(n,axial)),l=length*len*size;
     const tip=add(add(add(q,n,l*.27),axial,-l*.71),upward,-.54*l);
     const pigment=times(rgb(base),tint);
     lock(m,q,null,tip,w,n,pigment,.0032*size,false)
   }
 };
 nap(head,.154,.164,.163,hx,hy,hz,coat,detail?410:174,.023,.34);
 nap(ruff,.12,.136,.107,x,up,forward,cream,detail?216:92,.036,1);
 for(const side of [-1,1]){
   const j=side;
   face(j*.032,-.074,.212,.045,.036,.048,0xeccda2,M.fur,16);
   face(j*.013,nose+.002,.274,.0057,.0032,.0027,0x1b1411,0,8);
   m.tube([H(0,-.088,.257),H(j*.012,-.094,.254),H(j*.026,-.097,.248),H(j*.038,-.094,.243)],
     [.0022,.0025,.0019,.0004].map(a=>a*size),0x6a381e,M.fur,5);
   // A shallow convex cornea lies under two independent lids. Clip the
   // iris by closing the lids, leaving the round pupil itself unchanged.
   const gaze=unit(axes(hx,hy,hz,j*.697,.068,.715));
   const alongEye=unit(cross(gaze,hy)),vertical=cross(alongEye,gaze);
   // cross(gaze,hy) follows the camera's right; the third basis vector
   // can be tipped slightly towards the temple without tilting the pupil.
   const socket=H(j*.113,.018,.12);
   const orb=(x,y,d)=>add(socket,axes(alongEye,vertical,gaze,x,y,d),size);
   const socketFur=(z,w,h,d,c)=>m.ell(orb(0,0,z),[w*size,h*size,d*size],c,M.fur,16,alongEye,vertical,gaze);
   socketFur(-.007,.061,.058,.019,0x934519);
   socketFur(-.001,.051,.048,.016,0xdda263);
   const outline=(u,side)=>{
     const x=.045*(2*u-1),arc=Math.sqrt(max(0,1-(2*u-1)**2));
     const h=(-.004+.006*j*(1-2*u))+(.0028+.034*blink)*side*arc;
     return [x,h,.0135+.0045*arc]
   };
   const nx=detail?22:14,ny=detail?14:8;
   m.grid(nx,ny,(u,v)=>{
     const [a,b]=outline(u,-1),[,d]=outline(u,1);
     const y=lerp(b,d,v),rho=clamp((a/.045)**2+((y+.003)/.042)**2,0,1);
     const depth=.0148+.0137*(1-rho);
     const n=unit(axes(alongEye,vertical,gaze,a*17,y*17,1));
     const pupil=((a-.0055*focus)/.029)**2+((y-.001)/.028)**2;
     const band=clamp(1.05-rho*.51-y*7.9,.26,1);
     const spokes=.86+.11*cos(21*Math.atan2(y,a))+.08*sin(35*Math.atan2(y,a));
     let c=mix(rgb(0x090604),times(rgb(0x985424),band*spokes),smooth((pupil-.91)*2.45));
     c=mix(c,rgb(0x251313),smooth((rho-.74)*4.1));
     m.vertex(orb(a,y,depth),n,c,u,v,M.eye)
   });
   for(const side of [-1,1]){
     const arc=[],widths=[];
     for(let i=0;i<=14;i++){
       const u=i/14,[x,y,d]=outline(u,side);
       arc.push(orb(x,y,d+.006*(1-blink)));
       widths.push(size*(.0017+(side>0?.0047:.0026)*sin(PI*u)))
     }
     m.tube(arc,widths,side>0?0x311a12:0x68401e,M.fur,6)
   }
   if(blink>.5){
     const glint=(x,y,r,c)=>m.ell(orb(x,y,.028),[r,r*.82,.0021].map(a=>a*size),c,M.light,7,alongEye,vertical,gaze);
     glint(-.009+focus*.002,.013*blink,.0078*blink,0xfffcf4);
     glint(-.018,.006*blink,.0026,0xe1e7eb);
     glint(.013,-.012*blink,.0022,0xe0b86f)
   }
   for(let k=0;k<(detail?39:19);k++){
     const u=(k+.5)/(detail?39:19),a=(u-.5)*1.62;
     const q=orb(.051*sin(a),.045*cos(a),.007);
     const dir=unit(add(times(hz,-1),hy,-.21+.04*(k%5)));
     lock(m,q,null,add(q,dir,.039*size),hy,gaze,rgb(k%4?0xb6743a:0xdfa467),.0025*size,false)
   }
   // The front rim folds round the darker ear cup, topped by a swept plume.
   const alert=sin((t+j*.454)*2.97);
   const listening=smooth((sin(t*2.37+.53*j)-.79)*4.76)*seat*(1-engaged);
   const flick=.052*listening*(1-sleep)-.064*flinch*(j>0?1:.5)-.067*sleep+.034*alertness+.012*sin(t*5.36+j)-.045*smooth((alert-.85)/.15)-.038*digging+g.ears+j*g.tilt-.085*air-.029*climb+.019*watch-.029*lean-.052*wrist+.027*haunch+.017*running*sin(phase-.7*j);
   const ear=H(j*.098,.078,-.051),middle=H(j*(.126+.012*listening),.178,-.059+flick*.53),tip=H(j*(.148+.028*listening),.266,-.073+flick);
   const pole=unit(sub(tip,ear)),frontEar=unit(cross(pole,hx));
   const earShape=(off,w,h,d,c)=>m.ell(add(middle,frontEar,off*size),
       [w*size,h*size,d*size],c,M.fur,14,hx,pole,frontEar);
   m.tube([ear,mix(ear,middle,.52),middle,tip],[.05*size,.063*size,.048*size,.016*size],0x8e4625,M.fur,14);
   earShape(.025,.044,.08,.024,0xd99054);
   // A narrow fringe breaks up the rim, down to the inner ear.
   for(let i=0;i<(detail?82:36);i++){
     const a=TAU*(i+r())/(detail?82:36),q=cos(a),v=sin(a);
     const o=add(add(add(middle,frontEar,.041*size),hx,q*.034*size),pole,v*.07*size);
     const tip=add(add(add(o,hx,q*size*.011),frontEar,.009*size),pole,size*(.019+.019*r()));
     const shade=times(rgb(i%3?0xce803f:0xf1ba80),.76+.31*r());
     lock(m,o,null,tip,hx,frontEar,shade,.0026*size,false)
   }
   earShape(.037,.032,.066,.016,0x5d3527);
   earShape(.047,.019,.042,.009,0x995738);
   for(let k=0;k<(detail?88:36);k++){
     const fan=(r()-.5)*.077;
     const start=H(j*(.126+fan),.163+.049*r(),-.073+flick*.67+.054*(r()-.42));
     const plume=H(j*(.171+.033*listening+1.03*fan+.015*r()),.307+r()*.082-1.57*abs(fan),-.121+flick+.091*(r()-.5));
     const col=times(rgb(k%3?0x76361f:0xbe753e),.92+.19*r());
     lock(m,start,add(add(mix(start,plume,.49),hz,.009*size),hx,-j*.017*size),plume,hx,unit(add(hz,hy,.51)),col,.006*size)
   }
   for(let k=0;k<(detail?6:3);k++){
     const a=H(j*(.061+.003*k),-.054-.006*k,.236-.004*k);
     if(detail)E(a,.0027,.0027,.0027,0x694529,0,5);
     const b=H(j*(.196+.017*sin(k*7.9)+.012*k),-.029-.028*k+.004*sin(t*3+k)+.47*g.nose,.251-.017*k+g.bristle);
     const bend=add(mix(a,b,.42),hy,(.012+.006*sin(3*k)+noseTwitch*.85)*size);
     m.tube([a,bend,add(mix(a,b,.73),hy,.013*size),b],[.00141,.00096,.00059,.00018].map(a=>a*size),
       k%3?0x876349:0xd9b991,0,4)
   }
   for(const front of [false,true]){
     const joint=front?shoulder:pelvis;
     const pace=footfall(gait,front,j,slow,s.rapid);
     const cycle=running*pace.lift;
     // The leading paws leave first. The rear pair kick, fold beneath
     // the belly and plant a moment after the front pair on the next limb.
     const pushOff=smooth((arcTime-.018+.026*j)*6.6)*smooth((.76-arcTime+j*.047)*3.45);
     const toeOff=air*pushOff;
     const lead=(front?.228:-.213)+pace.travel*running;
     const spread=(front?.026:.034)*catching;
     // Wrists fold at the top of the leap and extend again before
     // landing. The two sides reach a few frames apart.
     const reach=air*smooth((arcTime-.53+j*.025)/.23);
     const stride=front?.307*push+.263*catching+.056*catchLag+j*.027*air-.149*fold:
       .106*catching-.346*toeOff-.118*catchLag+j*.034*air;
     const toes=front?.162*push+.057*catching+.018*j*air+.048*fold-.028*reach:.143*toeOff+.201*catching+.107*catchLag;
     const turnStep=pivot*max(0,sin(pivot*TAU+j+(front?0:PI)));
     // Only offset pads in swing. Leave the ground speed of a planted
     // paw unchanged during compression, extension and braking.
     const recover=cycle*(1-slow);
     const zz=lead+stride+(front?-.051:.076)*low+.046*j*turnStep+
       recover*(front?-.064:.109)*(.73+.27*s.rapid);
     const floor=.036+(.088+.042*s.rapid+.024*j*bank)*cycle+toes+.066*turnStep+recover*(front?.056:.048);
     let foot=p(j*((front?.108:.134)+spread)+.029*bank*cycle,floor,zz-.025*bank*j*cycle);
     const grip=gripCycle(gait,j,front,size);
     if(tree){
       const reach=(front?.268:-.204)+grip.travel*drive+(front?.026:-.023)*descent;
       const pad=front?.135:.157;
       // Wrap the digits around the curved surface rather than placing
       // the feet on a flat vertical wall.
       const spread=pad+grip.lift*drive*.032;
       const inset=.029-(spread**2)*size*1.14;
       const press=(1-grip.lift)*(.004+.003*sin(5*phase+j));
       const rotateAnkle=front?0:.026*smooth(-s.rise);
       let hold=p(j*(spread+rotateAnkle),inset-press+.091*grip.lift*drive,reach);
       if(bark){
         // Project onto the real stem at this paw's individual elevation.
         // Keep the pads in contact while the arms and elbows move.
         const height=hold[1]-bark[1],axis=trunkAt(s.tree,height,bark);
         const dir=unit(sub(hold,axis)),radius=trunkWidth(height)+(.025-press+.089*grip.lift*drive)*size;
         hold=mix(hold,add(axis,dir,radius),smooth(tree))
       }
       foot=mix(foot,hold,tree)
     }
     if(!front){
       foot=mix(foot,p(j*.142,.031,.015),max(seat,sleep));
       foot=mix(foot,p(j*.118,-.104,-.46),bracePull)
     }
     if(front){
       foot=mix(foot,p(j*(.048+.017*watch),.329+breath+.012*sin(t*3+j)-.049*watch+.8*g.up,.204+.053*watch+.86*g.lean),seat);
       // Short, alternating strokes from chin to cheek at rest.
       const wash=.5+.5*sin(t*12.7+j*.57);
       foot=mix(foot,H(j*(.069+.048*wash),-.128+.169*wash,.194-.124*wash),cleaning);
       foot=mix(foot,p(j*.084,.038,.193),sleep);
       foot=mix(foot,p(j*.086,.028,.021),snag);
       if(g.left&&j<0)foot=mix(foot,H(g.lx,g.ly,g.lz),g.left);
       if(g.right&&j>0)foot=mix(foot,H(g.rx,g.ry,g.rz),g.right);
       if(work){
         const u=(work.cycle*.5+(j<0?.5:0))%1;
         const pull=smooth((u-.085)/.336)-smooth((u-.49)/.478);
         const press=smooth((u+.05)/.21)*smooth((.59-u)/.21);
         const lift=sin(PI*clamp((u-.48)/.52,0,1))**2;
         const mound=.12*(1-work.depth);
         const path=p(j*(.09+.056*pull),.05+.102*lift+.075*(1-press)+mound*(1-pull),.47-.288*pull);
         foot=mix(foot,path,digging);
         foot=mix(foot,p(j*.093,.356+breath,.28),show);
         paws.push(foot)
       }
     }
     const contact=front?(j<0?g.left:g.right):0;
     const bend=front?-.092+.071*air-.042*digging-.036*climb-.042*cycle-.038*chestCatch+.066*contact:
       .132-.103*toeOff+.033*climb+.031*cycle+.045*hipCatch;
     const knee=add(add(add(mix(joint,foot,.47),x,j*size*(front?.068:.089)),forward,bend*size),
       up,(front?-.021-.066*contact-.017*scapula*j:.059+.018*haul)*size);
     if(!front){
       const hip=add(add(mix(joint,knee,.48),x,j*.044*size),up,(.023-.035*seat)*size);
       const depth=.151+.036*seat+.017*toeOff;
       E(hip,.116,.147,depth,0x985032,M.fur,16);
       nap(hip,.116,.146,depth,x,up,forward,0xa15932,detail?398:156,.055,1)
     }
     const root=add(joint,x,j*.101*size);
     if(front){
       const upper=add(mix(root,knee,.25),x,j*.013*size);
       E(upper,.076,.097,.083,0xb36231,M.fur,12);
       nap(upper,.076,.096,.083,x,up,forward,coat,detail?117:60,.026,1)
     }
     limb(root,knee,front?.067:.093,front?.05:.061,coat);
     limb(knee,foot,front?.047:.054,.032,0xad5729);
     const curl=front?lerp(1.06*seat+.52*catching+.48*digging-.54*show+.49*grip.lift*climb+
       .45*snag+.79*fold+.72*recover-.29*reach,j<0?g.lc:g.rc,contact):
       .84*toeOff-.32*tree+.29*gather;
     const hindTurn=front?.188*bank*cycle+contact*(swivel-.18*j):tree*smooth(-s.rise)*(1-.55*grip.lift)*j*1.94+j*.217*seat;
     const span=add(times(forward,cos(hindTurn)),x,sin(hindTurn));
     const pawForward=add(times(span,cos(curl)),up,-sin(curl)),sideAxis=unit(cross(span,up)),pawUp=cross(sideAxis,pawForward);
     const pad=(at,w,h,d,c,mat,k)=>m.ell(at,[w*size,h*size,d*size],c,mat,k,sideAxis,pawUp,pawForward);
     pad(foot,front?.045:.054,.032,front?.058:.085,0x96471c,M.fur,10);
     for(let k=0;k<4;k++){
       const off=k-1.5;
       const toe=add(add(foot,sideAxis,off*(.019+.004*tree*(1-grip.lift))*size),pawForward,size*((front?.042:.067)-.008*abs(off)));
       pad(toe,.013,.014,.034,0x72371b,M.fur,6);
       if(detail){
         const tip=add(toe,pawForward,size*.027);
         const hook=(reach,depth)=>add(add(tip,pawForward,reach*size),pawUp,-depth*size);
         m.tube([tip,hook(.013,.003),hook(.02,.016)],
           [.0065*size,.0047*size,.0008*size],0x392215,M.gloss,5)
       }
     }
   }
 }
 // Leather shoulder loop, folded flap, strap and brass stud.
 const belt=mix(pelvis,shoulder,.67);
 for(const side of [-1,1]){
   const loop=[];
   for(let j=0;j<=26;j++){
     const a=j/26*TAU;
     loop.push(add(belt,axes(x,back,spine,.18*cos(a),.192*sin(a),.122*side*cos(a)),size))
   }
   m.tube(loop,loop.map(()=>.016*size),0x6a391e,M.leather,6)
 }
 const clasp=add(belt,back,-.201*size);
 const corners=[[0,.038],[.036,0],[0,-.038],[-.036,0],[0,.038]].map(([u,v])=>add(clasp,axes(x,up,spine,u,0,v),size));
 m.tube(corners,corners.map(()=>.0058*size),0xc79757,M.gloss,6);
 const fastening=add(belt,back,.202*size);
 E(fastening,.029,.009,.033,0xba803a,M.gold,8);
 const lag=.011*(s.bank||0)-.018*wrist+.016*running*sin(phase-.76)+.016*air+.019*climb*sin(phase-.71)-.012*rake-.23*g.up+.018*flex;
 const bag=add(add(mid,x,.181*size),back,(.052+lag)*size);
 m.ell(bag,[.065*size,.113*size,.135*size],0x542c1c,M.leather,14,x,back,spine);
 const flap=add(add(bag,x,.043*size),back,.042*size);
 m.ell(flap,[.032*size,.061*size,.126*size],0x9c613b,M.leather,14,x,back,spine);
 const trim=[[-.113,.023],[-.086,-.023],[0,-.058],[.086,-.023],[.113,.023]]
   .map(([z,y])=>add(flap,axes(x,back,spine,.021,y,z),size));
 m.tube(trim,trim.map(()=>.004*size),0xe0b57a,M.leather,5);
 E(add(add(flap,x,.032*size),back,-.021*size),.013,.018,.018,0xffc15e,M.gold,8);
 if(paws.length===2)return add(add(mix(paws[0],paws[1],.5),forward,.044*size),up,.061*size)
}
