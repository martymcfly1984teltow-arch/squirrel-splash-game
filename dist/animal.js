import {Mesh,X,U,Z,MAT as M,add,sub,times,mix,unit,cross,axes,random,TAU,rgb,distance} from './mesh.js';
import {base,trunkAt,trunkWidth} from './forest.js';
import {expression,GROOM} from './reactions.js';
import {smooth,clamp,SETTLE,padPhase,digging as digStage} from './trail.js';
const {sin,cos,abs,min,max,PI}=Math;
const coat=0xa74820,cream=0xffe6bf;
const lerp=(a,b,t)=>a+(b-a)*t;
const hairs=[0x712509,0xac4917,0xb45a1f,0x9c3c0e,0x732007,0xda8043,0x943411].map(rgb);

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
 const r=random(907),silk=random(903),bands=[];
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
     const tuft=.78*sin(7*theta-2*a+.94*sin(10*a))+.39*cos(4*theta+5*a);
     const len=scale*(.117+r()*.062+.028*tuft)*(.58+.42*fullness);
     const spread=(.218+r()*.192+.124*tuft)*(.41+.59*fullness);
     const curl=(r()-.47)*.129+.164*cos(7*theta-2*a);
     const bend=add(add(add(o,n,len*spread*.865),f,.48*len),w,len*curl*.36);
     const tip=add(add(add(o,n,len*spread),f,len),w,len*curl);
     const sunlit=.5+.5*cos(theta+1.6*a);
     // Longer cinnamon guard hairs lie over the darker, softer base.
     const edge=smooth((len-.126)*21)*(.18+.21*sunlit);
     const under=times(hairs[Math.floor(r()*hairs.length)],.805+r()*.153+.138*a+.171*cos(theta)+.079*tuft);
     const c=mix(under,rgb(0xe48436),edge);
     lock(m,o,bend,tip,w,n,c,(.0032+.0042*r())*scale,detail)
   }
   // A sparse second layer follows the outer contour. Cache it with the
   // undercoat so it costs just a transform when the tail moves.
   if(j>2 && j<21)for(let k=0;k<(detail?16:6);k++){
     const a0=(k+silk())*2.39996+.61*j,n=[cos(a0),sin(a0),0],w=cross(n,f);
     const o=times(n,.936*radius),l=(.134+silk()*.081)*(.6+.4*fullness);
     const end=add(add(add(o,n,l*(.4+silk()*.107)),f,l),w,.012*cos(a0*6+j));
     const bend=add(mix(o,end,.47),n,.028*fullness);
     lock(m,o,bend,end,w,n,mix(rgb(0xa14119),rgb(0xffba70),silk()*.78),.0019,detail)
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
 const hanging=tree*clamp(s.rise,-1,1);
 const age=s.impact>0?SETTLE-s.impact:s.touchTime??1;
 const wrap=abs(gesture.wrap),flank=Math.sign(gesture.wrap);
 const curve=[],flourish=(1-tree)*(1-s.openingPose);
 const upright=seat*(1-sleep)*(1-air)*(1-tree);
 // A squirrel draws its tail into an S at rest. The last third flexes a
 // little later than the base, especially just after all four feet land.
 const settle=1-smooth((s.touchTime??1)/.49);
 const flick=upright*(.52+.48*sin(t*1.63))*smooth((sin(t*3.04)-.41)*1.8);
 const wet=s.damp||0;
 // Delay the wave progressively towards the tip. Swing away from the head
 // during take-off and tuck out of the landing line on the receiving limb.
 // The brush streams straight back while airborne and balances an
 // upright silhouette on the perch. Keep the whole sweep for gestures.
 const glide=s.mode==='swing'?air:0;
 const perchBalance=s.mode==='top'?upright*(1-gesture.weight):0;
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
   const follow=arcTime>=0?smooth((arcTime-.035-.22*a)/.27)*smooth((1.05-arcTime)/.24):0;
   const waveBack=pose.load*.089+.139*brake-.133*pulse+.066*recovery-.062*wet;
   const dip=age>.62?0:sin(PI*clamp((age-.121*a)/.496,0,1))**2*(s.impact>0?1:s.touchForce||0);
   // The base turns with the pelvis. The last third continues the last
   // stroke independently, then folds over in the seated silhouette.
   const end=smooth((a-.49)/.51);
   const answer=gesture.sweep*sin(2.4*a)+gesture.tip*end;
   const inertia=(s.plumeSpeed||0)*.023*a*a*(1-seat)*(1-tree);
   const side=answer-inertia-sweep*(1-.64*trail-.811*glide-.56*perchBalance)+a*a*(.074*sin(t*1.92+a*3.1)+.037*sin(t*3.1)+.24*pivot-.136*seat)
     +tree*.079*sin(phase-a*4.25)*a*s.drive+.082*s.traverse*tree*a
     -s.sway*.34*a+balance*a*(.24+.76*a)-.076*flourish*a*air+.094*a*glide+.08*slopeBack*air*a;
   // Rise beside the rump, arch away from the back and let the tip
   // fall clear of the crest. It should read as a hook even in profile.
   const arch=-.241-.27*(1-(1-a)**5)-.659*smooth((a-.34)/.75);
   const rear=lerp(-.241-1.088*a+.247*lift*a*a-.049*lift*sin(a*TAU),arch,upright)
     +.053*flick*end-.047*trail*a+.043*settle*a*a-.087*stream*a+.045*delayed-.044*hanging*end;
   const rise=.127*sin(PI*a)+.039*a+lift*(.663*a-.142*sin(TAU*a)-.146*smooth((a-.72)/.28));
   const high=.247+lerp(rise,.731*smooth(a/.71)-.254*smooth((a-.656)/.43),upright)
     +gesture.lift*sin(a*2.15)+.067*flick*end+.067*settle*a*a*sin(13.4*(s.touchTime||0)-1.9*a)
     -(s.heave||0)*.148*a*a+counter+a*a*waveBack+
     .078*delayed*a+.093*abs(balance)*a+.052*tree*a*sin(phase-3.85*a)*s.drive
     -.14*follow*end-.064*tree*end+.072*tree*a*sin(PI*a)*sin(phase-1.6*a)*s.drive
     -.086*dip*end+
     a*(.11*wave+.046*sin(t*2.24-a*4.53)+.093*pulse-.046*stream-.056*wave*a)-.112*low+.042*pivot;
   // Curl the plume around the flank for sleep. The end responds to
   // gusts several frames later than the base.
   const swish=(.062*flick+.036*upright*sin(t*2.7-a*3.9))*a*a+wind*.051*a*a*(1-.46*wet)*sin(3.2*t-4.1*a)+.038*waveBack*a;
   // At the portrait perch the brush settles beside the shoulder,
   // keeping both ear tufts visible from the front.
   const aside=s.portrait?(1-gesture.weight)*upright*smooth(a/.58)*.79:0;
   let point=p(lerp(side+swish+aside,-.62*sin(a*PI*.88),sleep),
     lerp(high,.153+.063*sin(a*PI)+.019*sin(t*2.35-a),sleep),
     lerp(rear,-.246-.16*sin(a*TAU)+.58*a*a,sleep));
   if(wrap){
     const u=smooth(a),w=smooth((a-.56)/.44);
     // Swing around the flank before curling across the chest. Interpolating
     // straight through the torso would bury the brush halfway into the turn.
     const arc=p(flank*(.427*sin(2.03*a)-.262*w+.235*(1-wrap)*u),
       .225+.079*sin(a*PI)+.219*w-.043*gesture.comb*w,
       -.241+.581*u+.081*w+.063*abs(gesture.tip)*w);
     point=mix(point,arc,wrap)
   }
   curve.push(point)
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
     const c=mix(rgb(0x722406),rgb(0xb75118),.34+.23*cos(angle)+.23*a);
     m.vertex(add(center,n,radius),n,c,i/width,a,M.fur);
     if(i&&previous!==undefined)m.quad(previous+i-1,previous+i,ring+i,ring+i-1)
   }
   previous=ring;
   if(j<rows)m.place(bands[j],center,b,h,f,scale)
 }
 return curve
}
// A gripping paw travels against the body until it releases. A cubic
// swing returns it to the next hold with the same boundary velocity.
export function gripCycle(gait,j,front,size){
 const stride=.76/size;
 const u=(gait+(front?0:.482)+(j===1?(front?.132:.082):0))%1;
 const fraction=front?.553:.517;
 const v=clamp((u-fraction)/(1-fraction),0,1);
 // Moving the elbow does not drag the pad. Open the digits just
 // before contact, then curl the claws around the bark under load.
 const lift=sin(PI*v)**2;
 const draw=u<fraction?sin(PI*u/fraction)**2:0;
 const open=sin(PI*smooth((v-.43)/.57))**2;
 return {travel:stride*(fraction*.5-u+smooth(v)),lift,draw,open,plant:u<fraction}
}
// Shape each diagonal independently. The leading wrist unfolds first
// and the opposite hock gathers under the belly before impact.
export function flightCycle(t,side,air){
 const u=t+.031*side;
 const phase=(a,b,c,d)=>air*smooth((u-a)/(b-a))*smooth((d-u)/(d-c));
 const reach=air*smooth((u-.499)/.26);
 return {
   kick:phase(.012,.202,.331,.715),
   tuck:phase(.31,.601,.735,.981),
   fold:phase(.204,.451,.49,.726),
   fingers:phase(.562,.781,.853,1.04),reach
 }
}
// A quick saccade, the nearer ear and then the head. All three are
// local to the pose. They never turn the stick, camera or collision body.
export function listenTo(s){
 const last=s.startled;
 if(!last||!last.bearing||!['walk','water'].includes(s.mode)||s.gentle)
   return {eye:0,ear:0,head:0};
 const t=s.time-last.at;
 const free=(1-smooth(s.drive))*(1-s.openingPose)*(1-smooth(s.h*4))*(1-smooth(s.crouch));
 const follow=last.bearing*free*smooth(t/.09)*smooth((1.57-t)/.52);
 return {eye:follow,ear:follow*smooth((t-.05)/.12),head:follow*smooth((t-.087)/.24)}
}
// A planted paw travels at exactly the speed of the ground, backwards
// relative to the body. Stagger the pairs at a walk and draw both hind
// paws beneath the chest during the short airborne phase of a bound.
export function footfall(gait,front,side,slow,rapid){
 const stride=lerp(lerp(1.43,.88,slow),1.94,rapid);
 const delay=(side<0?lerp(.071,.5,slow):0)+padPhase(front,slow);
 const u=(gait+delay)%1;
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
   const tint=mix(rgb(0x914425),rgb(0xbb6d32),smooth((u+.075)*2.65));
   const saddle=smooth((h-.43)*2.02)*smooth((u+.22)*5);
   const chest=smooth((-h-.49)*3.94)*smooth((u+.207)*6.5);
   return mix(times(tint,1.02-.21*saddle+.066*sin(17*u+2*h)),rgb(cream),chest)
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
   const guard=i%5===0;
   const len=(.026+r()*.038+(guard?.026:0))*scale*(1-.32*smooth((-h-.6)*3));
   const tip=add(add(root,dir,len),n,(.114+r()*.128)*len);
   const tint=times(color(q,h),.84+.252*r()+(guard?.183:0));
   const arch=guard&&detail;
   const bend=arch?add(mix(root,tip,.45),n,.123*len):null;
   lock(m,root,bend,tip,unit(cross(dir,n)),n,tint,(guard?.0027:.0037)*scale,arch)
 }
}
// The undercoat stays in skin coordinates through changes of heading.
// Eyes, ears, whiskers, nose and eyelids are articulated separately.
const skulls=new Map();
function skull(detail){
 if(skulls.has(detail))return skulls.get(detail);
 const m=new Mesh(detail?9900:4200),hx=X,hy=U,hz=Z,size=1;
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
   const cheek=smooth((-g-.112+.116*sin(depth*22))*2.13)*smooth((depth+.101)*6.5);
   const bridge=smooth((depth+.056)*3.65);
   const base=mix(rgb(0x872d0d),rgb(0xc15b21),bridge);
   const socket=Math.exp(-((depth-.112)**2*209+(g-.195)**2*5.7))*abs(c);
   const muzzle=smooth((depth-.112)*10)*smooth((-g+.56)*1.45);
   const stripe=Math.exp(-((g+.28)**2*20))*smooth((depth+.08)*7);
   const brow=Math.exp(-((depth-.096)**2*281+(g-.536)**2*49))*abs(c);
   const accent=Math.exp(-((depth-.146)**2*278+(g+.198)**2*26))*abs(c);
   const blaze=Math.exp(-(c*c*7+(depth-.13)**2*79))*smooth((g+.14)*2.5);
   const copper=times(base,1.022-.61*socket+.122*stripe+.146*blaze+.076*sin(depth*22.2+g*1.6));
   const color=mix(mix(copper,rgb(0xffcc88),.88*brow+.6*accent),rgb(0xf7d5a5),muzzle*.91);
   return mix(color,rgb(0xffe5bd),cheek)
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
   const count=detail?199:82;
   for(let i=0;i<count;i++){
     const a=TAU*(i+comb())/count,c=cos(a),g=sin(a),v=comb();
     const z=lerp(z0,z1,v),w=lerp(w0,w1,v),h=lerp(h0,h1,v);
     const o=H(w*c,lerp(y0,y1,v)+h*g,z);
     const n=unit(axes(hx,hy,hz,c,g,((w0-w1)*c*c+(h0-h1)*g*g+(y0-y1)*g)/(z1-z0)));
     const tangent=unit(axes(hx,hy,hz,c*(w0-w1),y0-y1+g*(h0-h1)-.003-.01*abs(c),z0-z1));
     const len=size*(.017+comb()*.032)*(.71+.67*abs(c))*(1-.48*smooth((z-.13)*9));
     const tip=add(add(o,tangent,len),n,len*(.118+.159*comb()));
     const tint=times(faceColor(z,c,g),.824+.331*comb()+.069*cos(28*a-11*z));
     const fine=detail&&i%7===0&&z<.156;
     const end=fine?add(add(tip,n,len*.127),tangent,len*.34):tip;
     lock(m,o,fine?add(mix(o,end,.52),n,.0046):null,end,unit(cross(tangent,n)),n,
       fine?mix(tint,rgb(0xffcb8b),.22):tint,(fine?.0019:.0023)*size,fine)
   }
 }

 // Fine cheek fans and facial streaks follow the zygomatic arch.
 const r=random(4381);
 for(const j of [-1,1])for(let i=0;i<(detail?236:86);i++){
   const h=r(),u=r(),a=.023+.109*u;
   const o=H(j*(.151-.019*u-.013*h),-.074+.107*h,a);
   const n=unit([j,-.42+.59*h,.13]);
   const tip=add(add(add(o,n,.013+r()*.019),hz,-.033-.03*r()),hy,-.014-.011*u);
   const tint=mix(rgb(0xf9dfad),rgb(0x9a532d),smooth((h-.06)*1.45));
   lock(m,o,null,tip,hy,n,times(tint,.78+r()*.34),.0025,false)
 }
 // Thin copper tips follow the forehead out towards each temple. Bind
 // them once, leaving the movable lid and the cornea uncovered.
 for(const side of [-1,1])for(let i=0;i<(detail?97:35);i++){
   const u=r(),angle=.51+u*.88,depth=.104-.059*u-.014*r();
   const n=unit([side*cos(angle),sin(angle),.32]);
   const start=H(side*.146*cos(angle),.004+.14*sin(angle),depth);
   const tint=mix(rgb(0x9c461d),rgb(0xffc475),r()*.8);
   const tip=add(start,[side*.012,.013+.008*u,-.02-.015*r()]);
   lock(m,start,null,tip,[side*sin(angle),-cos(angle),0],n,tint,.0021,false)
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
 // The white chin fans out under the jaw. Progressively longer guard
 // hairs follow the jaw line towards the darker ruff, away from the nose.
 for(const j of [-1,1])for(let i=0;i<(detail?174:62);i++){
   const u=r(),a=.29+1.11*r(),depth=.076+.122*u;
   const w=.144-.053*u,h=.136-.022*u;
   const start=H(j*w*sin(a),-.021-h*cos(a),depth);
   const n=unit([j*sin(a),-cos(a),.31]);
   const tip=add(start,[j*(.013+.018*r()),-.014-.022*r(),-.032-.035*r()]);
   const tint=mix(rgb(0xffedcd),rgb(0xce8b47),smooth((a-1.06)*2.83));
   lock(m,start,null,tip,unit(cross(n,Z)),n,times(tint,.81+.28*r()),.0021,false)
 }
 skulls.set(detail,m);return m
}
// Local forearm nap follows the elbow–wrist axis, including rotations
// during grooming. Scale the length with the joint distance, not the width.
const sleeves=new Map();
function sleeve(front,detail){
 const key=2*Number(front)+Number(detail);
 if(sleeves.has(key))return sleeves.get(key);
 const count=detail?148:58,r=random(882+key),mesh=new Mesh(3*count);
 const radius=front?.047:.054;
 for(let i=0;i<count;i++){
   const a=TAU*r(),u=.02+.89*r(),n=[cos(a),sin(a),0];
   const w=u<.38?radius*(.85+.15*u/.38):lerp(radius,.032,(u-.38)/.62);
   const q=add(times(n,w),Z,u),end=add(add(q,n,.001+.006*r()),Z,.092+.106*r());
   const c=mix(rgb(0xbf7237),rgb(0x82401e),u);
   lock(mesh,q,null,end,cross(n,Z),n,times(c,.77+.46*r()),.0026,false)
 }
 sleeves.set(key,mesh);
 return mesh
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
// Two flat, bevelled strips hug the moving torso. Follow the surface
// tangent around the shoulder so the trim stays parallel on both bends.
function harness(m,center,x,back,spine,size,detail){
 const bands=detail?40:28;
 for(const side of [-1,1]){
   const section=angle=>{
     const a=cos(angle),b=sin(angle),rise=side*.128;
     const normal=add(times(x,a),back,b);
     const tangent=unit(axes(x,back,spine,-.186*b,.196*a,-rise*b));
     const across=unit(cross(normal,tangent));
     const layer=.011*smooth((abs(b)-.81)/.19)*(side>0?1:0);
     const mid=add(center,axes(x,back,spine,a*(.186+layer),b*(.196+layer),rise*a),size);
     const point=(u,v,h)=>add(mid,axes(across,tangent,normal,u,v,h),size);
     return {point,normal,across,tangent}
   };
   const edge=[[-1,-.005],[-1,.001],[-.83,.005],[0,.006],[.83,.005],[1,.001],[1,-.005]];
   const row=edge.length;
   for(let j=0;j<=bands;j++){
     const {point,normal,across}=section(j/bands*TAU);
     for(let i=0;i<row;i++){
       const [u,h]=edge[i],n=unit(add(normal,across,u**7*2));
       const tint=Math.abs(u)===1?0x35150a:u?0x783719:0x5e2916;
       const t=m.vertex(point(.021*u,0,h),n,tint,.5+.5*u,2+j/bands,M.leather);
       if(i&&j)m.quad(t-row-1,t-row,t,t-1)
     }
   }
   // Place the top buckle to one side of the crossing. A second catch
   // faces the chase camera and follows the roll of the back.
   const {point}=section(side>0?-.5*PI+.475:.5*PI+.42);
   const brass=0xcb8b3c;
   const rim=[[-.02,-.023],[.02,-.023],[.027,-.016],[.027,.016],[.02,.023],
     [-.02,.023],[-.027,.016],[-.027,-.016],[-.02,-.023]].map(([u,v])=>point(u,v,.009));
   m.tube(rim,rim.map(()=>.005*size),brass,M.gold,7);
   m.tube([point(0,-.024,.012),point(0,-.01,.014),point(0,0,.006)],
     [.0038,.0032,.0027].map(q=>q*size),0xebaf54,M.gold,5);
   if(detail)for(const d of [.03,.052,.074]){
     const a=side>0?-.5*PI+.475-d/.22:.5*PI+.42+d/.22;
     const hole=section(a);
     m.ell(hole.point(0,0,.006),[.0034*size,.0043*size,.001*size],0x281208,M.leather,6,
       hole.across,hole.tangent,hole.normal)
   }
 }
}
function satchel(m,bag,flap,stud,x,back,spine,size){
 const point=(base,u,v,w)=>add(base,axes(x,back,spine,u,v,w),size);
 // A soft-sided gusset, broader at the base, with a folded flap.
 const rim=[[-.108,-.079],[-.082,-.113],[.061,-.12],[.095,-.093],[.099,.089],
   [.061,.12],[-.082,.113],[-.108,.079],[-.108,-.079]];
 const layer=[[-.054,.05],[-.048,.86],[-.031,1],[.034,1],[.058,.88],[.063,.06]];
 m.grid(8,5,(u,v,i,j)=>{
   const [y,z]=rim[i],[a,r]=layer[j];
   const n=unit(axes(x,back,spine,(j<2?-1:j>3?1:0),y*9*r,z*7*r));
   m.vertex(point(bag,a,r*y,r*z),n,j===2?0x3e1a0c:0x602713,u,v,M.leather)
 });
 const lip=(u,t)=>{
   const edge=u*2-1;
   return point(flap,-.052+.083*smooth(t*2.5),.059-.12*t+.022*edge**4*t,.109*edge)
 };
 m.grid(12,7,(u,v)=>{
   const n=unit(add(x,back,2.4*(1-smooth(v*2.8))));
   m.vertex(lip(u,v),n,0x79391d,u,v,M.leather)
 });
 const welt=Array.from({length:13},(_,i)=>lip(i/12,1));
 m.tube(welt,welt.map(()=>.004*size),0xa65d2d,M.leather,5);
 const tab=[point(bag,.043,-.102,0),point(bag,.063,-.067,0),point(bag,.071,-.034,0),stud];
 m.tube(tab,[.009*size,.012*size,.013*size,.012*size],0x471909,M.leather,7);
 m.ell(stud,[.009*size,.017*size,.017*size],0xd19142,M.gold,10,x,back,spine)
}
export function sammy(m,s,pose,detail=true,shade=null){
 const {origin,x,y,z,tree,air,angle,load,arcTime,pivot}=pose;
 const size=pose.scale||1;
 const {time:t,drive,gait}=s;
 const g=expression(s),engaged=g.weight;
 const listen=listenTo(s);
 const toward=listen.head*(1-engaged);
 const cleaning=(s.idleGroom||0)*(1-engaged),sleep=s.sleep||0;
 const alertness=s.sniffing*(1-cleaning)*(1-s.openingPose);
 const dit=1-smooth(abs(s.listen-.435)/.18);
 const flinch=sin((.68-s.listen)*16)*dit;
 // On an eight-metre descent Sammy catches the lip first and tucks in
 // the hips. Interpolate through contact, including the last airborne frames.
 const snag=s.mode==='swing'&&s.band-s.toBand===2?smooth((arcTime-.851)/.149):
   s.impact&&s.arrivalDrop===2?1-smooth((SETTLE-s.impact-.032)/.288):0;
 // Store force in the haunches just before release. At the top of
 // the arc the wrists fold while the hips overtake the shoulders.
 const coil=load*(1-air),launch=air*(1-smooth((arcTime-.15)/.23));
 const perch=(1-tree)*(1-air)*(1-engaged)*(1-sleep)*(s.mode==='top'?1:0);
 const balance=perch*(.019+.013*s.band)*sin(t*2.65+.54*s.band);
 const phase=TAU*gait,step=sin(phase),double=cos(phase);
 const work=digStage(s),digging=work?.scoop||0,slow=max(s.creep,tree,s.crouch);
 const sniff=work?.sniff||0,show=work?.present||0;
 const rake=sin((work?.cycle||0)*TAU)*digging;
 const climb=tree*drive,brace=sin(phase-.58)*climb;
 // Alternate loading the shoulder and the hip against the bark. The
 // paws are projected onto the actual stem separately below.
 const haul=climb*sin(phase+.89),scapula=climb*cos(phase-.23);
 // Front paws support the body first. As the hind feet come under the
 // pelvis the neck and shoulders reach for the next pair of holds.
 const pull=climb*cos(phase-1.15),extend=climb*sin(phase-2.02);
 const gatherHips=climb*sin(phase-.85);
 const descent=tree*smooth(-s.rise);
 const twist=climb*(.044*sin(phase-.94)+s.traverse*.046)+balance;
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
 const arch=air*sin(PI*smooth((arcTime-.27)/.54))**2;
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
 const breath=lerp(.009*sin(t*3.8)+.004*sin(t*6.6),.016*sin(t*2.35)-.003*cos(t*4.7),sleep);
 const inspecting=watch*(1-engaged)*(1-air);
 const downLook=clamp(s.depression||0,0,2)*(1-engaged)*(1-air);
 const stride=(.074+.029*s.rapid)*flex+.12*extension-.069*arch+.059*extend+.024*digging+.022*launch-.026*coil;
 const lean=(s.heave||0)*(1-air)*(1-seat);
 const bank=(s.bank||0)*(1-air)*(1-tree)*(1-seat);
 const lift=bob+.53*breath-.099*low-.039*seat+.015*pivot-.018*brace-.113*sleep-.018*watch;
 const bracePull=.5-.5*cos(PI*snag);
 const forward=unit(add(times(z,cos(angle)),y,sin(angle))),up=unit(add(times(y,cos(angle)),z,-sin(angle)));
 const p=(a,b,c)=>add(origin,axes(x,up,forward,a,b+g.hop,c),size);
 const E=(center,w,h,d,c,mat=M.fur,k=12)=>m.ell(center,[w*size,h*size,d*size],c,mat,k,x,up,forward);
 const limb=(a,b,w,tip,c)=>m.tube([a,mix(a,b,.38),b],[w*.85,w,tip].map(q=>q*size),c,M.fur,9);
 const pelvis=p(.028*step*running+twist-.027*bank-.18*g.side,.295+lift+.026*flex+.022*haul+.028*arch+.019*lean-.026*haunch+.043*digging+.045*catchLag-.023*coil+.021*launch-.132*bracePull-.043*hipCatch+.014*thrust,
   -.164-.52*stride+.064*load-.126*bracePull+.034*sleep+.043*gatherHips+.026*arch);
 const shoulder=p(g.side-.028*step*running-.83*twist+.067*bank+.019*digging*sin(PI*(work?.cycle||0)),
   .336+lift+g.up-.026*lean-.037*wrist+.263*seat-.033*double*bound-.023*haul+breath+.028*push-.013*catching-.033*catchLag-.054*snag-.039*chestCatch-.052*sleep-.036*cleaning
   -.042*sniff-.046*digging+.018*rake-.027*climb-.026*pull+.026*coil+.012*descent,
   .148+g.lean+stride+.038*lean-.172*seat-.061*load+.024*rake+.031*catchLag-.131*bracePull-.046*sleep+.057*watch);
 const neck=add(add(shoulder,up,(.074+.028*seat+.017*pull-.014*downLook+.02*abs(toward))*size),forward,(.096+.029*catching+.023*extend+.027*inspecting)*size);
 const brushPath=brush(m,p,x,s,pose,seat,running,phase,low,detail,g);

 // Haunches, scapulae and the softer ventral line deform around the spine.
 const spine=unit(sub(shoulder,pelvis)),back=unit(cross(x,spine));
 const mid=mix(pelvis,shoulder,.56);
 const lag=.011*(s.bank||0)-.018*wrist+.016*running*sin(phase-.76)+.016*air+.019*climb*sin(phase-.71)-.012*rake-.23*g.up+.018*flex;
 const tap=g.check*(.5+.5*cos((GROOM-s.groom-.887)*14.9));
 const sway=.013*running*sin(phase-1.08)-.012*haunch+.016*air*(gather-thrust);
 const bag=add(mid,axes(x,back,spine,.177,.045+lag-.015*tap,sway),size);
 const flap=add(add(bag,x,.043*size),back,.042*size);
 const stud=add(add(flap,x,.035*size),back,-.031*size);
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
 const swivel=clamp(Math.atan(turn)+g.yaw+.63*toward,-1.34,1.34);
 const hf=add(times(forward,cos(swivel)),x,sin(swivel)),right=unit(cross(hf,up));
 const nod=.052*sin(t*2.62)+.054*attention+.069*seat-.164*low-.302*digging+.066*rake-.435*sniff-.206*show+.037*tree+.082*descent-.112*load+g.pitch-.37*angle-.12*catching+.055*s.openingPose-
   .24*alertness*(.81+.17*sin(17*t))-.264*cleaning-.17*sleep+.117*snag+.106*load-.08*(s.toBand<s.band&&s.mode==='swing'?load:0)-.216*(s.depression||0)-.037*watch+.101*(s.vista||0)
   -.077*gather+.084*chestCatch+.039*brace+.058*climb*sin(phase+.88)+.06*thrust+.078*lean+.067*wrist-.041*haunch+.036*double*bound;
 const hz=add(times(hf,cos(nod)),up,sin(nod));
 const roll=g.roll+.056*scapula-.078*bank+.021*step*running+balance*1.72-.137*toward+.047*downLook;
 const hx=add(times(right,cos(roll)),cross(right,hz),sin(roll)),hy=cross(hx,hz);
 const head=add(add(neck,up,size*(.069+.028*seat+.009*sin(t*3)-.43*bob+.017*haul-.024*digging-.017*sniff-.063*sleep-.025*cleaning)),hf,size*.026);
 // The receiver shader uses exactly the same joints as the visible
 // model, including its loaded, airborne and hand-planted poses.
 if(shade){
   shade.set(pelvis,0);shade.set(shoulder,3);shade.set(head,6);
   shade.set(brushPath[10],9);shade.set(brushPath[19],12)
 }
 const noseTwitch=g.nose+.0037*(.4+2.2*alertness+sniff+digging+.3*seat)*sin(t*22.6)*sin(t*3.9);
 const H=(a,b,c)=>add(head,axes(hx,hy,hz,a,b,c),size);
 const face=(a,b,c,w,h,d,col,mat=M.fur,k=12)=>m.ell(H(a,b,c),[w*size,h*size,d*size],col,mat,k,hx,hy,hz);
 m.place(skull(detail),head,hx,hy,hz,size);
 const r=random(837);
 // The lower lip peeks out just below the paired whisker pads.
 face(0,-.103-g.jaw,.193-.22*g.jaw,.064,.039,.058,0xf9e4c2,M.fur,16);
 const part=smooth(g.jaw/.05);
 if(g.jaw>.0001){
   // The mouth opens behind the muzzle. Let the tongue ride the jaw.
   face(0,-.1-.48*g.jaw,.231,.031+.011*part,.006+.51*g.jaw,.019,0x431d21,0,14);
   face(0,-.102-.86*g.jaw,.243,.027,.002+.006*part,.01,0xd78a79,0,10)
 }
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
 const spontaneous=max(slowBlink,smooth((.089-abs((t+.76)%3.73-.11))/.067));
 const opening=1-.968*spontaneous*(1-abs(g.wink))-sleep-.41*cleaning-.19*wrist-.17*chestCatch-g.lids;
 const focus=clamp(.17*s.spin+.24*tree*s.traverse+.18*bank+.36*sin(1.57*t)*(1-engaged)*(1-inspecting)+g.eye+flinch+.44*attention+.82*listen.eye*(1-engaged),-1,1)*(1-sleep)*(1-air);
 const verticalGaze=g.gaze-.63*downLook+.38*climb*(1-descent)+.29*abs(toward);
 // Groom the coat in the local frame of each moving part. The comb turns
 // away from the face and follows the flank down to the hock.
 const nap=(center,rx,ry,rz,right,upward,axial,base,count,length,cut)=>{
   for(const [ox,oy,oz,len,tint] of combMap(count)){
     if(oz>cut)continue;
     const n=axes(right,upward,axial,ox,oy,oz);
     const q=add(center,axes(right,upward,axial,rx*ox,ry*oy,rz*oz),size);
     const w=unit(cross(n,axial)),l=length*len*size;
     const flow=base===cream?.39:.71;
     const tip=add(add(add(q,n,l*.294),axial,-l*flow),upward,-(1.25-flow)*l);
     const pigment=times(rgb(base),tint*(.989+.114*oy-.066*oz));
     lock(m,q,null,tip,w,n,pigment,.0032*size,false)
   }
 };
 nap(head,.154,.164,.163,hx,hy,hz,coat,detail?410:174,.023,.34);
 nap(ruff,.12,.136,.107,x,up,forward,cream,detail?349:119,.051,1);
 nap(mix(neck,shoulder,.58),.14,.136,.124,x,up,forward,0xb76735,detail?156:62,.046,.53);
 for(const side of [-1,1]){
   const j=side;
   const blink=max(.025,opening-max(0,j*g.wink));
   const padLift=.53*noseTwitch+.004*part;
   face(j*.032,-.074+padLift,.212+.24*g.nose,.045,.036,.048,0xf4d9af,M.fur,16);
   nap(H(j*.033,-.074+padLift,.212),.045,.036,.048,hx,hy,hz,0xfde5c5,detail?103:35,.012,1);
   face(j*.013,nose+.002,.274,.0057,.0032,.0027,0x1b1411,0,8);
   m.tube([H(0,-.088,.257),H(j*.012,-.095+padLift,.254),H(j*.026,-.098+padLift,.248),H(j*.038,-.093+padLift,.243)],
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
   const awake=smooth((blink-.061)/.67);
   socketFur(-.001,.053,.049,.016,mix(rgb(0xac5a29),rgb(0xe2a86b),awake));
   // Broken pale eye ring. The darker line on the upper lid remains
   // visible when blinking, while the lower hairs blend into the cheek.
   const count=detail?101:46;
   for(let i=0;i<count;i++){
     const a=TAU*(i+.33)/count,dy=sin(a),dx=cos(a);
     const q=orb(.049*dx,.044*dy-.002,.009+.0014*sin(11*a));
     const tip=orb(.059*dx+.008*j,.054*dy-.006,.005+.004*cos(21*a));
     const c=mix(rgb(0xfde5b6),rgb(0xb46a32),smooth((dy+.33)*.96)+.08*(1-awake));
     lock(m,q,null,tip,axes(alongEye,vertical,gaze,-dy,dx,0),gaze,times(c,.91+.11*sin(i*7)),.0023*size,false)
   }
   const outline=(u,side)=>{
     const x=.046*(2*u-1),arc=Math.sqrt(max(0,1-(2*u-1)**2));
     // The upper lid sweeps farther than the lower one.
     const h=(-.004+.003*j*(2*u-1))-.013*(1-blink)*arc+(.0006+blink*(side>0?.038:.026))*side*arc;
     return [x,h,.0135+.0045*arc]
   };
   const nx=detail?24:16,ny=detail?16:10;
   m.grid(nx,ny,(u,v)=>{
     const [a,b]=outline(u,-1),[,d]=outline(u,1);
     const y=lerp(b,d,v),rho=clamp((a/.046)**2+((y+.003)/.042)**2,0,1);
     const depth=.0148+.0137*(1-rho);
     const n=unit(axes(alongEye,vertical,gaze,a*17,y*17,1));
     // Turn the iris towards the muzzle. A crescent of warm sclera
     // remains visible at the temple when the gaze is straight ahead.
     const ix=a+.009*j-.009*focus,iy=y-.001-.006*verticalGaze;
     const radius=Math.hypot(ix,iy),phi=Math.atan2(iy,ix);
     const spokes=(.88+.12*cos(19*phi)+.11*sin(32*phi))*clamp(.79-iy*15,.37,1);
     const pupil=.018+.003*(s.mode==='nest'||s.den?1:s.sky?.dusk||0);
     let c=mix(rgb(0x100907),times(rgb(0xb05b20),spokes),smooth((radius-pupil)*260));
     c=mix(c,rgb(0x2c1106),smooth((radius-.029)*205));
     const sclera=times(rgb(0xe8c9a9),.61+.28*sin(PI*v)-.18*rho);
     c=mix(c,sclera,smooth((radius-.034)*264));
     c=mix(c,rgb(0x401b0c),smooth((rho-.85)*6.5));
     const sheen=smooth((v-.52)*3)*smooth((1-v)*5.3)*(.08+.058*awake)*(1-sleep);
     c=mix(c,rgb(s.mode==='nest'?0xedb577:0xb8ddee),sheen);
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
   if(blink>.32){
     const glint=(x,y,r,c)=>m.ell(orb(x,y,.028),[r,r*.82,.0021].map(a=>a*size),c,M.light,7,alongEye,vertical,gaze);
     const glisten=smooth((blink-.32)/.54);
     const offset=.004*focus-.0034*swivel-.006*j;
     glint(-.01+offset,.014*blink-.009*(1-blink),.0058*glisten,0xfffcf4);
     glint(-.019+offset,.006*blink-.009*(1-blink),.0028*glisten,0xe1e7eb);
     glint(.013+offset,-.012*blink,.0024*glisten,0xe0b86f)
   }
   for(let k=0;k<(detail?39:19);k++){
     const u=(k+.5)/(detail?39:19),a=(u-.5)*1.62;
     const q=orb(.051*sin(a),.045*cos(a),.007);
     const dir=unit(add(times(hz,-1),hy,-.21+.04*(k%5)));
     lock(m,q,null,add(q,dir,.039*size),hy,gaze,rgb(k%4?0xb6743a:0xdfa467),.0025*size,false)
   }
   // The front rim folds round the darker ear cup, topped by a swept plume.
   const alert=sin((t+j*.454)*2.97);
   const quiver=.018*(1-engaged)*(1-sleep)*smooth((alert-.86)/.14)*sin(t*27+j);
   const listening=max(smooth((sin(t*2.37+.53*j)-.79)*4.76)*seat,
     max(0,j*listen.ear),.39*inspecting)*(1-engaged);
   const flick=quiver+.052*listening*(1-sleep)-.064*flinch*(j>0?1:.5)-.067*sleep+.034*alertness+.012*sin(t*5.36+j)-.045*smooth((alert-.85)/.15)-.038*digging+g.ears+j*g.tilt-.085*air-.029*climb+.019*watch-.029*lean-.052*wrist+.027*haunch+.017*running*sin(phase-.7*j);
   const ear=H(j*.098,.088,-.051),middle=H(j*(.126+.012*listening),.178,-.059+flick*.53),tip=H(j*(.148+.028*listening),.266,-.073+flick);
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
   earShape(.037,.032,.066,.016,0x52200f);
   earShape(.047,.019,.042,.009,0x823715);
   for(let k=0;k<(detail?88:36);k++){
     const fan=(r()-.5)*.077;
     const start=H(j*(.126+fan),.163+.049*r(),-.073+flick*.67+.054*(r()-.42));
     const lag=.017*climb*sin(phase-.89)+.022*running*sin(phase-1.2)-.024*chestCatch+.014*hipCatch;
     const plume=H(j*(.151+.033*listening+1.04*fan+.018*r()),.317+r()*.071-1.41*abs(fan),-.107+flick*1.14+lag+.064*(r()-.5));
     const col=times(rgb(k%4?0x983810:0xd67429),.85+.22*r());
     lock(m,start,add(add(mix(start,plume,.49),hz,.016*size),hx,j*.019*size),plume,hx,unit(add(hz,hy,.51)),col,k%4?.0046*size:.0019*size)
   }
   for(let k=0;k<(detail?6:4);k++){
     const a=H(j*(.059+.003*k),-.055-.006*k+padLift,.239-.004*k);
     if(detail)E(a,.0027,.0027,.0027,0x694529,0,5);
     const b=H(j*(.244+.016*sin(k*7.9)+.012*k),-.02-.03*k+.004*sin(t*3+k)+noseTwitch+.67*g.bristle*(2-k)+.008*wrist,.251-.017*k+g.bristle-.047*air-.013*climb-.019*running+.008*watch);
     const feel=.007*sin(t*9.4+j*.48-.31*k)*(.53*alertness+sniff+inspecting+abs(toward));
     const bow=.019+.011*sin(3*k)+noseTwitch*.85+feel;
     const point=u=>add(add(mix(a,b,u),hy,4*u*(1-u)*bow*size),hz,.011*sin(PI*u)*size);
     m.tube([a,point(.24),point(.5),point(.76),b],[.00139,.00113,.00089,.00059,.00014].map(a=>a*size),
       k%3?0x552f1e:0xd9b991,0,4)
   }
   for(const front of [false,true]){
     const joint=front?shoulder:pelvis;
     const pace=footfall(gait,front,j,slow,s.rapid);
     const cycle=running*pace.lift;
     // The leading paws leave first. The rear pair kick, fold beneath
     // the belly and plant a moment after the front pair on the next limb.
     const {kick:toeOff,tuck,fold,reach,fingers}=flightCycle(arcTime,j,air);
     const grip=gripCycle(gait,j,front,size);
     const relief=grip.lift*climb,pressure=grip.draw*climb;
     const splay=grip.open*climb;
     const cushion=s.impact>0?1-smooth(settleT/(.109-.029*j)):
       (s.mode==='swing'?smooth((arcTime-.93)/.07):0);
     const trailing=weight*sin(PI*smooth(touch/(.185+.023*j)));
     const lead=(front?.228:-.213)+pace.travel*running;
     const flare=smooth((arcTime-.61)/.19)*air*(s.mode==='swing'?1:0);
     const spread=front?.019*catching+.023*fingers+.018*flare:.026*catching+.021*tuck;
     // Wrists fold at the top of the leap and extend again before
     // landing. The two sides reach a few frames apart.
     const stride=front?.319*push+.31*catching+.065*catchLag+j*.038*air-.158*fold+.04*reach:
       .086*catching-.35*toeOff-.093*catchLag+j*.034*air+.18*tuck;
     const toes=front?.153*push+.068*catching-.029*j*air+.058*fold-.021*reach+.03*cushion*(1-j):
       .151*toeOff+.127*catching+.094*catchLag+.113*tuck+.059*trailing;
     const turnStep=pivot*max(0,sin(pivot*TAU+j+(front?0:PI)));
     // Only offset pads in swing. Leave the ground speed of a planted
     // paw unchanged during compression, extension and braking.
     const recover=cycle*(1-slow);
     const zz=lead+stride+(front?-.051:.076)*low+(front?.026:-.027)*coil+.046*j*turnStep+
       recover*(front?-.064:.109)*(.73+.27*s.rapid);
     const floor=.036+(.088+.042*s.rapid+.024*j*bank)*cycle+toes+.066*turnStep+recover*(front?.056:.048);
     let foot=p(j*((front?.108:.134)+spread)+.029*bank*cycle,floor,zz-.025*bank*j*cycle);
     if(tree){
       const reach=(front?.268:-.204)+grip.travel*drive+(front?.026:-.023)*descent;
       const pad=front?.165:.176;
       // Wrap the digits around the curved surface rather than placing
       // the feet on a flat vertical wall.
       const spread=pad+drive*(grip.lift*.044+grip.open*.013);
       const inset=.029-(spread**2)*size*1.14;
       const press=.003*(1-grip.lift)+.004*grip.draw*drive;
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
       foot=mix(foot,p(j*.142,.031+.24*g.hop,.015-.34*g.hop),max(seat,sleep));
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
       if(g.check&&j>0)foot=mix(foot,add(add(stud,x,(.054-.022*tap)*size),up,.034*size),g.check);
       if(g.comb&&j*g.wrap>0){
         const u=clamp((-(j<0?g.ly:g.ry)-.195)/.138,0,1);
         const fur=mix(brushPath[21],brushPath[15],u);
         foot=mix(foot,add(add(fur,x,j*.071*size),up,(.144+.034*u)*size),g.comb)
       }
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
     const bend=front?-.092+.074*air-.042*digging-.018*climb-.055*pressure-.052*relief-.042*cycle-.046*chestCatch+.066*contact-.072*fold+.017*fingers:
       .132-.116*toeOff+.038*pressure+.061*relief+.031*cycle+.045*hipCatch+.057*tuck;
     const knee=add(add(add(mix(joint,foot,.47),x,j*size*((front?.068:.089)+.044*pressure+.026*relief)),forward,bend*size),
       up,(front?-.021-.066*contact-.017*scapula*j+.039*relief+.025*fold:.059+.018*haul+.024*tuck)*size);
     if(!front){
       const hip=add(add(mix(joint,knee,.48),x,j*.044*size),up,(.023-.035*seat)*size);
       const depth=.148+.029*seat+.017*toeOff;
       E(hip,.113,.144,depth,0x994924,M.fur,16);
       nap(hip,.113,.144,depth,x,up,forward,0xa75226,detail?425:167,.051,1)
     }
     // The scapula slides under the coat, but a planted hand stays fixed.
     const root=add(add(joint,x,j*.101*size),forward,(front?.038*splay-.026*pressure+.032*fingers:0)*size);
     if(front){
       const upper=add(mix(root,knee,.25),x,j*.013*size);
       E(upper,.076,.097,.083,0xb36231,M.fur,12);
       nap(upper,.076,.096,.083,x,up,forward,coat,detail?117:60,.037,1)
     }
     limb(root,knee,front?.067:.093,front?.05:.061,coat);
     // Break the long rear shin at the hock. It straightens during
     // push-off and folds beneath the thigh when catching the next limb.
     let ankle=knee;
     if(!front){
       const foldBack=.069+.036*seat+.036*tuck+.034*relief-.056*toeOff+.024*coil;
       ankle=add(add(mix(knee,foot,.54),forward,-size*foldBack),up,(.015+.025*pressure)*size);
       limb(knee,ankle,.062,.043,0xa1542b)
     }
     limb(ankle,foot,front?.047:.045,.032,0xad5729);
     const axis=sub(foot,ankle),across=unit(cross(x,axis));
     m.place(sleeve(front,detail),ankle,across,unit(cross(axis,across)),times(axis,1/size),size);
     const curl=front?lerp(1.06*seat+.52*catching+.48*digging-.54*show+.61*relief-.23*splay+.116*pressure+
       .45*snag+.92*fold+.72*recover-.36*reach-.109*fingers,j<0?g.lc:g.rc,contact):
       .84*toeOff-.22*tree+.31*gather-.52*tuck-.21*relief;
     const hindTurn=front?.188*bank*cycle+contact*(swivel-.18*j):tree*smooth(-s.rise)*(1-.55*grip.lift)*j*1.94+j*.217*seat;
     const span=add(times(forward,cos(hindTurn)),x,sin(hindTurn));
     const pawForward=add(times(span,cos(curl)),up,-sin(curl)),sideAxis=unit(cross(span,up)),pawUp=cross(sideAxis,pawForward);
     const pad=(at,w,h,d,c,mat,k)=>m.ell(at,[w*size,h*size,d*size],c,mat,k,sideAxis,pawUp,pawForward);
     if(shade)shade.set(foot,15+(j<0?0:6)+(front?3:0));
     pad(foot,front?.045:.054,.032,front?.058:.085,0x96471c,M.fur,10);
     for(let k=0;k<4;k++){
       const off=k-1.5;
       // Flex the digits into the curved bark from the sides in. On
       // approach the foreclaws open, then wrap around the branch.
       const hookIn=pressure*(.6+.35*abs(off))+(front?.8*chestCatch:.56*hipCatch);
       const toe=add(add(add(foot,sideAxis,off*(.018+.006*tree*(1-grip.lift)+.006*splay+.008*fingers-.003*fold)*size),pawForward,
         size*((front?.042:.067)-.008*abs(off)+.009*fingers-.005*hookIn)),pawUp,size*(.008*splay-.009*hookIn));
       pad(toe,.013,.014,.034,0x72371b,M.fur,6);
       if(detail){
         const tip=add(toe,pawForward,size*.027);
         const hook=(reach,depth)=>add(add(tip,pawForward,reach*size),pawUp,-depth*size);
         m.tube([tip,hook(.013,.003+.003*hookIn),hook(.02-.004*hookIn,.016+.008*hookIn-.009*fingers)],
           [.0065*size,.0047*size,.0008*size],0x392215,M.gloss,5)
       }
     }
   }
 }
 harness(m,mix(pelvis,shoulder,.72),x,back,spine,size,detail);
 satchel(m,bag,flap,stud,x,back,spine,size);
 if(paws.length===2)return add(add(mix(paws[0],paws[1],.5),forward,.044*size),up,.061*size)
}
