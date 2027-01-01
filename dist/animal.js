import {Mesh,X,U,Z,COPPER as coat,MAT as M,add,sub,times,mix,unit,cross,axes,random,TAU,rgb,distance} from './mesh.js';
import {base,trunkAt,trunkWidth} from './forest.js';
import {expression,GROOM,carePose} from './reactions.js';
import {atBench,onBack} from './carpentry.js';
import {builderPose} from './assembly.js';
import {smooth,clamp,WATER,LOG_START,LOG_END,NAP,SETTLE,padPhase,gripPhase,GRIP_STRIDE,strideLength,digging as digStage} from './trail.js';
const {sin,cos,abs,min,max,PI}=Math;
// A single copper undercoat. Shadows and sunlit guard hairs vary in
// brightness, while the throat and muzzle keep their cream markings.
const copper=rgb(coat),cream=0xffe4b7;
const lerp=(a,b,t)=>a+(b-a)*t;
const hairs=[.67,.88,1.02,.92,.72,1.16,.83].map(t=>times(copper,t));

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
   const radius=.029*(1-a)+(.162+.071*a)*fullness+.006;
   for(let i=0;i<count;i++){
     const theta=(i+r())*TAU/count;
     const n=add(times(b,cos(theta)),h,sin(theta)),w=cross(n,f);
     const o=add(add(center,f,r()*.049*scale),n,radius*(.84+.187*r()));
     const tuft=.78*sin(7*theta-2*a+.94*sin(10*a))+.39*cos(4*theta+5*a);
     const len=scale*(.095+r()*.091+.035*tuft)*(.58+.42*fullness);
     const spread=(.18+r()*.177+.103*tuft)*(.41+.59*fullness);
     const curl=(r()-.47)*.129+.164*cos(7*theta-2*a);
     const bend=add(add(add(o,n,len*spread*.865),f,.48*len),w,len*curl*.36);
     const tip=add(add(add(o,n,len*spread),f,len),w,len*curl);
     const sunlit=.5+.5*cos(theta+1.6*a);
     // Longer cinnamon guard hairs lie over the darker, softer base.
     const edge=smooth((len-.126)*21)*(.18+.21*sunlit);
     const under=times(hairs[Math.floor(r()*hairs.length)],.805+r()*.153+.138*a+.171*cos(theta)+.079*tuft);
     const c=mix(under,rgb(0xf29a50),edge+.058*fullness);
     lock(m,o,bend,tip,w,n,c,(.0012+.00178*r())*scale,detail)
   }
   // A sparse second layer follows the outer contour. Cache it with the
   // undercoat so it costs just a transform when the tail moves.
   if(j>2 && j<21)for(let k=0;k<(detail?16:6);k++){
     const a0=(k+silk())*2.39996+.61*j,n=[cos(a0),sin(a0),0],w=cross(n,f);
     const o=times(n,.936*radius),l=(.134+silk()*.081)*(.6+.4*fullness);
     const end=add(add(add(o,n,l*(.4+silk()*.107)),f,l),w,.012*cos(a0*6+j));
     const bend=add(mix(o,end,.47),n,.028*fullness);
     lock(m,o,bend,end,w,n,mix(copper,rgb(0xffba70),silk()*.62),.00098,detail)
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
 const shake=s.mode==='nest'?0:shakeWeight(s);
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
   // The base follows the pelvis. A late wave reaches the tip after
   // toe-off, with a shallower sweep in the low passages.
   const trailBeat=drive*(1-low)*(1-s.creep)*(.061+.028*s.rapid)*sin(phase-3.8*a+.49);
   const rudder=air*smooth((arcTime-.4-.18*a)/.29)*a*a;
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
   const inertia=((s.plumeSpeed||0)*.028*a*a+.046*sin(phase-5.3*a)*drive*a*a)*(1-seat)*(1-tree);
   const side=answer-inertia-sweep*(1-.64*trail-.811*glide-.56*perchBalance)+a*a*(.074*sin(t*1.92+a*3.1)+.037*sin(t*3.1)+.24*pivot-.136*seat)
     +tree*.114*sin(phase-a*4.25)*a*s.drive+.082*s.traverse*tree*a+.085*rudder
     -s.sway*.34*a+balance*a*(.24+.76*a)-.076*flourish*a*air+.094*a*glide+.08*slopeBack*air*a;
   // Rise beside the rump, arch away from the back and let the tip
   // fall clear of the crest. It should read as a hook even in profile.
   const arch=-.241-.27*(1-(1-a)**5)-.659*smooth((a-.34)/.75);
   const rear=lerp(-.241-1.088*a+.247*lift*a*a-.049*lift*sin(a*TAU),arch,upright)
     +.053*flick*end-.047*trail*a+.043*settle*a*a-.087*stream*a+.045*delayed-.044*hanging*end;
   // The base drives the jump. The crest travels towards the tip after
   // takeoff, then the tip rolls down as the front pads find the branch.
   const crest=air*smooth((arcTime-.08-.23*a)/.27)*smooth((.98-arcTime)/.35);
   const rise=.127*sin(PI*a)+.039*a+lift*(.663*a-.142*sin(TAU*a)-.146*smooth((a-.72)/.28))
     +crest*(.135*sin(PI*a)+.113*smooth(a/.7)-.072*end);
   const high=.247+.097*air*smooth(a/.74)+lerp(rise,.731*smooth(a/.71)-.254*smooth((a-.656)/.43),upright)
     +gesture.lift*sin(a*2.15)+.067*flick*end+.067*settle*a*a*sin(13.4*(s.touchTime||0)-1.9*a)
     -(s.heave||0)*.148*a*a+counter+a*a*waveBack+
     .078*delayed*a+.093*abs(balance)*a+.052*tree*a*sin(phase-3.85*a)*s.drive
     -.14*follow*end-.064*tree*end+.072*tree*a*sin(PI*a)*sin(phase-1.6*a)*s.drive
     -.086*dip*end+.102*rudder+trailBeat*(.48+.52*a)+.083*hanging*s.drive*end+
     a*(.11*wave+.046*sin(t*2.24-a*4.53)+.093*pulse-.046*stream-.056*wave*a)-.112*low+.042*pivot;
   // Curl the plume around the flank for sleep. The end responds to
   // gusts several frames later than the base.
   const swish=(.075*flick+.036*upright*sin(t*2.7-a*3.9))*a*a+wind*.051*a*a*(1-.46*wet)*sin(3.2*t-4.1*a)+.038*waveBack*a;
   // At the portrait perch the brush settles beside the shoulder,
   // keeping both ear tufts visible from the front.
   const portrait=s.portrait||s.atHearth?(1-gesture.weight)*upright*smooth(a/.58):0;
   const aside=portrait*(s.atHearth?.5:.331)-(s.album?.cargo&&!s.portrait ? .255 : 0)*smooth(a/.63);
   let point=p(lerp(side+swish+aside+.124*a*shake*sin(29*t-a*4)+.065*a*a*(s.bank||0),.33*sin(a*PI*.87),sleep),
     lerp(high-.102*portrait,.083+.068*sin(a*PI)+.011*sin(t*2.35-a),sleep),
     lerp(rear,-.237-.238*sin(a*PI*1.37)+.33*a*a,sleep));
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
   const bundle=1-.138*wet*fullness-.14*sleep;
   const radius=scale*bundle*(.029*(1-a)+(.162+.071*a)*fullness+.006);
   const ring=m.n;
   for(let i=0;i<=width;i++){
     const angle=i*TAU/width+.23*a,n=add(times(b,cos(angle)),h,sin(angle));
     const c=times([1,.96,.93],.99+.12*cos(angle)+.116*a);
     m.vertex(add(center,n,radius),n,c,i/width,a,M.plume);
     if(i&&previous!==undefined)m.quad(previous+i-1,previous+i,ring+i,ring+i-1)
   }
   previous=ring;
   if(j<rows)m.joint(bands[j],center,b,h,f,scale*bundle)
 }
 return curve
}
// A gripping paw travels against the body until it releases. A cubic
// swing returns it to the next hold with the same boundary velocity.
export function gripCycle(gait,j,front,size){
 const stride=GRIP_STRIDE/size;
 const u=(gait+gripPhase(front,j))%1;
 const fraction=front?.553:.517;
 const v=clamp((u-fraction)/(1-fraction),0,1);
 // Moving the elbow does not drag the pad. Open the digits just
 // before contact, then curl the claws around the bark under load.
 const lift=sin(PI*v)**2;
 const draw=u<fraction?sin(PI*u/fraction)**2:0;
 const hook=sin(PI*smooth((v-.67)/.33))**2;
 const open=sin(PI*smooth((v-.43)/.57))**2;
 return {travel:stride*(fraction*.5-u+smooth(v)),lift,draw,open,hook,plant:u<fraction}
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
   fingers:phase(.562,.781,.853,1.04),reach,
   // Rotate the forearm down before contact. Keep each hock folded
   // past the wrist plant so the rear pair can land underneath.
   catchPad:phase(.69,.879,.94,1.05),hock:phase(.515,.72,.883,1.04)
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
 const stride=strideLength(slow,rapid);
 const delay=(side<0?lerp(.071,.5,slow):0)+padPhase(front,slow);
 const u=(gait+delay)%1;
 const contact=lerp(front?.292:.276,.535,slow)-.066*rapid;
 const v=clamp((u-contact)/(1-contact),0,1);
 const lift=sin(PI*v)**2;
 const pressure=u<contact?sin(PI*u/contact)**2:0;
 const kick=lift*(1-smooth((v-.14)/.42));
 return {travel:stride*(contact*.5-u+smooth(v)),lift,pressure,kick,plant:u<contact}
}
// Resolve support once per pose. A bound has two distinct beats. The
// chest catches first, then the hind pair pass underneath and extend.
export function supportCycle(gait,slow,rapid,size=1){
 const pair=(side,front)=>({ground:footfall(gait,front,side,slow,rapid),bark:gripCycle(gait,side,front,size)});
 const left=[pair(-1,false),pair(-1,true)],right=[pair(1,false),pair(1,true)];
 const mean=(i,key,prop)=>(left[i][key][prop]+right[i][key][prop])*.5;
 const weight=p=>p[1].bark.draw+.57*p[0].bark.draw;
 return {left,right,front:mean(1,'ground','pressure'),hind:mean(0,'ground','pressure'),
   drive:mean(0,'ground','kick'),grasp:mean(1,'bark','draw'),push:mean(0,'bark','draw'),
   balance:weight(right)-weight(left)}
}
// The upper coat flows along one continuous surface from rump to
// shoulders. Rings widen at the haunches, with a cream ventral stripe.
// Breathing changes the anchor positions, not the distribution, colour
// variation or direction of the guard hairs. Both quality levels use a
// prefix of the same deterministic pattern.
let flank;
function guides(){
 if(flank)return flank;
 const r=random(683);
 return flank=Array.from({length:1140},(_,i)=>{
   const j=1+Math.floor(r()*11),v=r(),angle=r()*TAU;
   const c=cos(angle),h=sin(angle),guard=i%6===0;
   const length=(.024+r()*.036+(guard?.034:0))*(1-.32*smooth((-h-.6)*3));
   return {j,v,c,h,guard,length,rise:.114+r()*.128,tint:.84+.252*r()+(guard?.183:0)}
 })
}
function mantle(m,a,b,x,up,f,scale,detail,arch,inhale){
 const span=distance(a,b)/scale;
 const sections=[
   [-.238,.01,.018],[-.215,.103,.106],[-.159,.163,.167],[-.08,.199,.204],
   [0,.208,.213],[span*.18,.2,.208],[span*.39,.173,.181],
   [span*.6,.168,.174],[span*.81,.169,.175],[span,.167,.171],
   [span+.08,.143,.152],[span+.125,.109,.124],[span+.162,.058,.071],[span+.176,.015,.021]
 ];
 // Keep roots and guide hairs on the same breathing, flexing spine.
 const backAt=q=>arch*sin(PI*clamp(q/span,0,1))**2;
 for(const ring of sections){
   const chest=smooth((ring[0]+.06)/.32);
   ring[1]*=1+chest*inhale;ring[2]*=1+chest*inhale*.73
 }
 const width=detail?28:20;
 const color=(u,h)=>{
   const saddle=smooth((h-.43)*2.02)*smooth((u+.22)*5);
   const chest=smooth((-h-.43)*3.94)*smooth((u+.207)*6.5);
   return mix(times(copper,1.04-.092*saddle+.034*sin(17*u+2*h)),rgb(cream),chest)
 };
 m.grid(width,sections.length-1,((u,v,i,j)=>{
   const [q,w,d]=sections[j],c=cos(u*TAU),h=sin(u*TAU);
   const p=sections[max(0,j-1)],n=sections[min(sections.length-1,j+1)];
   const lean=((p[1]-n[1])*c*c+(p[2]-n[2])*h*h)/(n[0]-p[0]);
   m.vertex(add(a,axes(x,up,f,c*w,h*d+backAt(q),q),scale),unit(axes(x,up,f,c,h,lean)),color(q,h),u,v,M.fur)
 }));
 const locks=guides(),count=detail?locks.length:418;
 for(let i=0;i<count;i++){
   const {j,v,c,h,guard,length,rise,tint}=locks[i],lo=sections[j],hi=sections[j+1];
   const q=lerp(lo[0],hi[0],v),w=lerp(lo[1],hi[1],v),d=lerp(lo[2],hi[2],v);
   const root=add(a,axes(x,up,f,w*c,h*d+backAt(q),q),scale);
   const n=unit(axes(x,up,f,c,h,((lo[1]-hi[1])*c*c+(lo[2]-hi[2])*h*h)/(hi[0]-lo[0])));
   const dir=unit(axes(x,up,f,(lo[1]-hi[1])*c,(lo[2]-hi[2])*h-.016,lo[0]-hi[0]));
   const len=length*scale;
   const tip=add(add(root,dir,len),n,rise*len);
   const pigment=times(color(q,h),tint);
   const arch=guard&&detail;
   const bend=arch?add(mix(root,tip,.45),n,.123*len):null;
   lock(m,root,bend,tip,unit(cross(dir,n)),n,pigment,(guard?.0014:.0021)*scale,arch)
 }
}
// Bind the face by horizontal sections, from the crown to the chin.
// Each row holds the landmark height in the reference, the half-width,
// front and rear depths and the depth of the cheekbone. The muzzle is
// rounded separately, leaving room for the mouth, nose and eyelids.
const skulls=new Map();
const profile=[
 [303,.009,.006,-.024,-.009],[313,.059,.044,-.066,-.01],
 [335,.099,.085,-.106,-.011],[366,.129,.117,-.134,-.008],
 [411,.149,.147,-.151,-.006],[446,.158,.158,-.16,-.006],
 [472,.162,.163,-.167,-.005],[498,.164,.169,-.17,-.003],
 [515,.165,.175,-.171,-.002],[538,.167,.185,-.171,0],
 [558,.17,.199,-.169,.002],[579,.175,.217,-.165,.006],
 [599,.179,.231,-.162,.011],[621,.181,.235,-.157,.015],
 [648,.18,.235,-.153,.019],[669,.176,.233,-.146,.02],
 [692,.169,.227,-.14,.021],[712,.159,.216,-.131,.024],
 [731,.147,.206,-.116,.028],[753,.132,.188,-.099,.034],
 [771,.111,.163,-.077,.041],[788,.076,.128,-.045,.046],
 [799,.045,.089,-.014,.045],[804,.003,.049,.039,.043]
];
function surface(j,a){
 const [row,w,front,back,mid]=profile[j],q=cos(a),x=w*sin(a);
 const cheek=smooth((row-520)/102)*smooth((803-row)/65);
 const ridge=smooth((row-534)/64)*smooth((636-row)/39);
 const bridge=Math.exp(-((x/.046)**2));
 const z=mid+(q>0?front-mid:mid-back)*q+max(0,q)*(
    -.031*ridge*(1-bridge)+.021*cheek*Math.exp(-(((abs(x)-.082)/.043)**2)));
 return [x,(548-row)/1530,z]
}
function skull(detail){
 if(skulls.has(detail))return skulls.get(detail);
 const m=new Mesh(detail?9200:4300),r=random(924);
 const width=detail?56:36,last=profile.length-1;
 const normal=(j,a)=>unit(cross(sub(surface(min(last,j+1),a),surface(max(0,j-1),a)),
   sub(surface(j,a+.012),surface(j,a-.012))));
 // UVs wrap around the cheek. The reverse side takes the pigment and
 // grain of the temple. Both sides meet at the center of the forehead.
 m.grid(width,last,(u,v,i,j)=>{
   const a=TAU*u,[row]=profile[j],p=surface(j,a),n=normal(j,a);
   const phi=Math.acos(cos(a)),back=smooth((phi-1.83)/1.31);
   const cap=404+114*smooth((543-row)/151)+75*smooth((364-row)/52)+102*smooth((row-686)/116);
   const low=351+81*smooth((row-320)/480);
   const proj=635+1530*(.556*p[2]-.831*abs(p[0]))-8*sin(2*phi);
   const temple=max(cap,proj)+max(0,cap-proj)*.13;
   const muzzle=smooth((row-567)/26)*smooth((723-row)/36);
   const tx=lerp(temple-smooth((temple-700)/139)*muzzle*58,541+145*back,back);
   const ty=lerp(max(316,min(row,786)),low,back);
   m.vertex(p,n,times([1,.997,.995],1.027-.057*back),tx,ty,M.cheek)
 });
 // Grow separate tapered guard hairs along the skull. Leave the lids
 // and the muzzle free of long hairs, even on the low detail rig.
 for(let k=0;k<(detail?2210:928);k++){
   const j=Math.floor(r()*(last-1)),row=profile[j][0];
   const a=TAU*r(),sn=sin(a),cs=cos(a);
   if(cs>.33&&row>410&&row<577)continue;
   const o=mix(surface(j,a),surface(j+1,a),r()),n=normal(j,a);
   const bib=smooth((row-562)/127)*smooth((cs+.76)/.72);
   const side=abs(sn),fan=side*smooth((row-530)/142);
   const dir=unit([sn*(.19+.44*fan),clamp((504-row)/97,-.85,1)-.22*side,-.84+.26*fan]);
   const l=(.007+.015*r())*(.87+.42*fan)*(.39+.61*smooth((1-cs)*2.1));
   const tint=mix(copper,rgb(0xffdaa1),bib);
   const end=add(add(o,n,l*(.28+.32*r())),dir,l);
   lock(m,o,null,end,unit(cross(n,dir)),n,times(tint,.81+.42*r()),.00049+.00052*r(),false)
 }
 skulls.set(detail,m);return m
}
// Local forearm nap follows the elbow–wrist axis, including rotations
// during grooming. Scale the length with the joint distance, not the width.
const sleeves=new Map();
function sleeve(front,detail){
 const key=2*Number(front)+Number(detail);
 if(sleeves.has(key))return sleeves.get(key);
 const count=detail?245:92,r=random(882+key),mesh=new Mesh(3*count);
 const radius=front?.047:.054;
 for(let i=0;i<count;i++){
   const a=TAU*r(),u=.02+.89*r(),n=[cos(a),sin(a),0];
   const w=u<.38?radius*(.85+.15*u/.38):lerp(radius,.032,(u-.38)/.62);
   const q=add(times(n,w),Z,u),end=add(add(q,n,.001+.006*r()),Z,.092+.106*r());
   const c=times(copper,1.02-.085*u);
   lock(mesh,q,null,end,cross(n,Z),n,times(c,.77+.46*r()),.0026,false)
 }
 sleeves.set(key,mesh);
 return mesh
}
// Each body part has a fixed groom. Bend the whole patch together with
// its limb, preserving the placement of the roots on a flexing haunch.
const combs=new Map();
function combMap(part,base,count,rx,ry,rz,length,cut=1){
 const id=part+count;
 if(combs.has(id))return combs.get(id);
 const r=random(count*987),m=new Mesh(count*3);
 const flow=base===cream||base===0xf1d6b3?.39:.71;
 for(let j=0;j<count;j++){
   const a=TAU*r(),b=1.97*(r()-.41);
   const ox=cos(a)*cos(b),oy=sin(b),oz=sin(a)*cos(b);
   if(oy<-.68)continue;
   const len=length*(.66+.6*r()),tint=.88+.261*r();
   if(oz>cut)continue;
   const n=[ox,oy,oz],q=[rx*ox,ry*oy,rz*oz],w=unit(cross(n,Z));
   const tip=add(add(add(q,n,len*.294),Z,-len*flow),U,-(1.25-flow)*len);
   const pigment=times(rgb(base),tint*(.989+.114*oy-.066*oz));
   lock(m,q,null,tip,w,n,pigment,.00157,false)
 }
 combs.set(id,m);return m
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
     const shoulder=smooth((side*a-.51)/.49);
     const mid=add(center,axes(x,back,spine,a*(.183+layer-.009*shoulder),b*(.193+layer),rise*a),size);
     const point=(u,v,h)=>add(mid,axes(across,tangent,normal,u,v,h),size);
     return {point,normal,across,tangent}
   };
   const edge=[[-1,-.005],[-1,.001],[-.83,.005],[0,.006],[.83,.005],[1,.001],[1,-.005]];
   const row=edge.length;
   for(let j=0;j<=bands;j++){
     const {point,normal,across}=section(j/bands*TAU);
     for(let i=0;i<row;i++){
       const [u,h]=edge[i],n=unit(add(normal,across,u**7*2));
       const tint=Math.abs(u)===1?0x2d1106:u?0x632e19:0x482017;
       const t=m.vertex(point(.022*u,0,h),n,tint,.5+.5*u,2+j/bands,M.leather);
       if(i&&j)m.quad(t-row-1,t-row,t,t-1)
     }
   }
   // Place the top buckle to one side of the crossing. A second catch
   // faces the chase camera and follows the roll of the back.
   const brass=0xd89639;
   for(const angle of side>0?[-.5*PI+.53]:[.5*PI+.42,-.5*PI+.57]){
     const {point}=section(angle);
     const rim=[[-.02,-.023],[.02,-.023],[.027,-.016],[.027,.016],[.02,.023],
       [-.02,.023],[-.027,.016],[-.027,-.016],[-.02,-.023]].map(([u,v])=>point(u,v,.009));
     m.tube(rim,rim.map(()=>.0059*size),brass,M.gold,7);
     m.tube([point(0,-.024,.012),point(0,-.01,.014),point(0,0,.006)],
       [.0038,.0032,.0027].map(q=>q*size),0xebaf54,M.gold,5);
     if(detail)for(const d of [.03,.052,.074]){
       const a=angle-Math.sign(-angle)*d/.22;
       const hole=section(a);
       m.ell(hole.point(0,0,.006),[.0034*size,.0043*size,.001*size],0x281208,M.leather,6,
         hole.across,hole.tangent,hole.normal)
     }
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
function shakeWeight(s){
 const age=s.time-(s.shakeAt??-10);
 return smooth(age/.137)*smooth((.83-age)/.359)*(s.gentle?.34:1)
}
function looseLeaves(m,curve,s,size){
 if(!s.tailBits||!curve.length||s.portrait)return;
 for(let j=0;j<3;j++){
   const k=smooth((s.tailBits-.28*j)*4);
   if(k<=0)continue;
   const p=curve[Math.round((curve.length-1)*(.46+.175*j))];
   const q=add(p,[j===1?-.115:.112,.124,-.026],size);
   const length=size*.067*k,angle=.91+2*j+.26*sin(s.time*6+j);
   const f=[cos(angle),.47,sin(angle)],w=unit(cross(f,U));
   const b=m.n,c=[0xcb651d,0xc0ad33,0x89972a][j];
   m.vertex(add(q,f,-length),U,c,0,0,M.wing);
   m.vertex(add(q,w,-length*.58),U,c,0,0,M.wing);
   m.vertex(add(q,f,length),U,c,0,0,M.wing);
   m.vertex(add(q,w,length*.58),U,c,0,0,M.wing);
   m.vertex(add(q,U,.25*length),U,0xffc248,0,0,M.wing);
   for(let i=0;i<4;i++)m.tri(b+i,b+(i+1)%4,b+4)
 }
}
export function sammy(m,s,pose,detail=true,shade=null){
 const {origin,x,y,z,tree,air,angle,load,arcTime,pivot}=pose;
 const size=pose.scale||1;
 const {time:t,drive,gait}=s;
 // These secondary actions never seize the controls or advance the gesture deck.
 const script=s.atHearth&&!s.groom&&!s.roomTarget&&s.drive<.04?carePose(s):null;
 const g=expression(script||s),engaged=g.weight;
 const rotating=s.portrait&&!s.gentle&&!s.closeUp?(s.turnWeight||0)*(1-engaged):0;
 const weightShift=rotating?rotating*sin(6*s.turntable):0;
 const pillow=s.atHearth?(s.pillow||0):0;
 const shake=s.mode==='nest'?0:shakeWeight(s);
 const ripple=(lag=0)=>shake*sin((s.time-(s.shakeAt??-10))*29-lag);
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
 const support=supportCycle(gait,slow,s.rapid,size);
 const climb=tree*drive,brace=sin(phase-.58)*climb;
 const cling=support.grasp*climb,stepUp=support.push*climb,shift=support.balance*climb;
 // Alternate loading the shoulder and the hip against the bark. The
 // paws are projected onto the actual stem separately below.
 const haul=climb*sin(phase+.89),scapula=climb*cos(phase-.23);
 // Front paws support the body first. As the hind feet come under the
 // pelvis the neck and shoulders reach for the next pair of holds.
 const pull=climb*cos(phase-1.15),extend=climb*sin(phase-2.02);
 const gatherHips=climb*sin(phase-.85);
 const descent=tree*smooth(-s.rise);
 const twist=climb*(.031*sin(phase-.94)+s.traverse*.046)+balance-.023*shift+.012*weightShift;
 const bark=tree>.001&&s.tree?base(s.tree):null;
 const thrust=air*(1-smooth((arcTime-.12)/.57));
 const gather=air*smooth((arcTime-.46)/.37);
 const settleT=s.impact>0?SETTLE-s.impact:0;
 const paws=[];
 const freePaws=s.unpack>0?1:s.nap?smooth(min(s.nap,NAP-s.nap)/.232):0;
 const holdNut=s.atHearth?(1-freePaws)*(1-smooth((s.drive||0)*2))*(1-smooth(engaged*2.7))*(1-smooth(sleep*3)):0;
 const settle=s.impact>0?sin(PI*smooth(settleT/(.315+.035*(s.arrivalDrop||0)))):0;
 const chestCatch=s.impact>0?sin(PI*smooth(settleT/.226)):0;
 const hipCatch=s.impact>0?sin(PI*smooth((settleT-.065)/.342)):0;
 const catchLag=s.impact>0?1-smooth((SETTLE-s.impact)/.218):s.mode==='swing'?smooth((arcTime-.907)/.093):0;
 // The wrists yield before the haunches. Do not snap all four legs
 // straight into a crouch on the very first grounded frame.
 const touch=s.touchTime??1,weight=s.touchForce||0;
 const wrist=weight*sin(PI*smooth(touch/.192));
 const haunch=weight*sin(PI*smooth((touch-.074)/.304));
 const landing=s.impact>0?settle*.85:.53*wrist+.45*haunch;
 const squat=lerp(s.crouch*smooth(touch/.106),s.crouch,s.duck||s.den?1:0);
 const braking=(s.braking||0)*(1-air)*(1-tree);
 const compression=max(load,squat,landing,s.compression||0,.42*braking);
 const reachForward=smooth((arcTime-.46)/.34);
 const arch=air*sin(PI*smooth((arcTime-.27)/.54))**2;
 const push=air*(1-reachForward),catching=air*reachForward;
 const extension=air*(.55+.45*sin(PI*arcTime))+.22*thrust-.19*gather;
 const low=clamp(compression+.27*digging+.45*sniff,0,1);
 const craft=s.assembly?builderPose(s.assembly.time):null,build=craft?.weight||0;
 const seat=max(max(s.poise,s.openingPose)*(1-low)*(1-tree)*(1-air),g.seat,show*.92,build)*(1-sleep);
 const running=drive*(1-air)*(1-tree);
 // The rear pair lands under the abdomen before driving into the
 // longest suspended phase. Both rhythms follow distance, not time.
 const bound=running*(1-slow),flex=cos(phase+1.17)*bound;
 const catchFront=bound*support.front,catchHind=bound*support.hind,kick=bound*support.drive;
 const bob=(.038+.026*s.rapid)*(-step-.36*cos(2*phase))*bound+.014*cos(phase*2)*slow*running
   +.056*kick-.018*catchFront-.019*catchHind;
 const watch=s.sight||0;
 const breath=lerp(.009*sin(t*3.8)+.004*sin(t*6.6),.016*sin(t*2.35)-.003*cos(t*4.7),sleep);
 const inspecting=watch*(1-engaged)*(1-air);
 const downLook=clamp(s.depression||0,0,2)*(1-engaged)*(1-air);
 // The long back and narrower profile show most clearly in the middle
 // of a leap. Leave the grip, planted soles and resting seat in place.
 const stretch=air*sin(PI*clamp(arcTime,0,1));
 const stride=.021*(1-seat)*(1-tree)*(1-sleep)+.013*stretch+(.081+.032*s.rapid)*flex+.038*kick+.168*extension-.038*arch+.017*running+.059*extend+.024*digging+.022*launch-.026*coil;
 const lean=(s.heave||0)*(1-air)*(1-seat);
 const bank=(s.bank||0)*(1-air)*(1-tree)*(1-seat);
 const lift=bob+.53*breath-.099*low-.039*seat+.015*pivot-.018*brace-.113*sleep-.018*watch+
   (craft?build*(craft.lift-.112*craft.bend):0);
 const bracePull=.5-.5*cos(PI*snag);
 const forward=unit(add(times(z,cos(angle)),y,sin(angle))),up=unit(add(times(y,cos(angle)),z,-sin(angle)));
 const p=(a,b,c)=>add(origin,axes(x,up,forward,a,b+g.hop,c),size);
 const E=(center,w,h,d,c,mat=M.fur,k=12)=>m.ell(center,[w*size,h*size,d*size],c,mat,k,x,up,forward);
 const limb=(a,b,w,tip,c)=>m.tube([a,mix(a,b,.38),b],[w*.85,w,tip].map(q=>q*size),c,M.fur,9);
 const pelvis=p(.028*step*running+twist-.027*bank-.18*g.side,.295+lift+.026*flex+.022*haul+.028*arch+.019*lean-.037*haunch-.036*braking+.043*digging+.045*catchLag-.023*coil+.021*launch-.132*bracePull-.043*hipCatch+.014*thrust-.036*catchHind-.026*stepUp,
   -.164-.52*stride+.064*load-.126*bracePull+.034*sleep+.043*gatherHips+.026*arch+.027*cling-.023*stepUp);
 const shoulder=p(g.side-.028*step*running-.83*twist+.067*bank+.019*digging*sin(PI*(work?.cycle||0))-build*(craft?.sway||0),
   .336+lift+g.up-.026*lean-.058*wrist+.263*seat-.033*double*bound-.023*haul+breath+.028*push-.013*catching-.033*catchLag-.054*snag-.039*chestCatch-.052*sleep-.036*cleaning
   -.042*sniff-.046*digging+.018*rake-.027*climb-.026*pull+.026*coil+.012*descent-.034*cling-.033*catchFront+.026*kick-.107*build*(craft?.bend||0),
   .148+g.lean+stride+.038*lean-.172*seat-.061*load+.024*rake+.031*catchLag-.131*bracePull-.046*sleep+.057*watch+build*(craft?.lean||0));
 const neck=add(add(shoulder,up,(.074+.028*seat+.017*pull-.014*downLook+.02*abs(toward))*size),forward,(.096+.029*catching+.023*extend+.027*inspecting)*size);
 const brushPath=brush(m,p,x,s,pose,seat,running,phase,low,detail,g);
 looseLeaves(m,brushPath,s,size);

 // Haunches, scapulae and the softer ventral line deform around the spine.
 const spine=unit(sub(shoulder,pelvis)),back=unit(cross(x,spine));
 const mid=mix(pelvis,shoulder,.56);
 const lag=.011*(s.bank||0)-.018*wrist+.016*running*sin(phase-.76)+.016*air+.019*climb*sin(phase-.71)-.012*rake-.23*g.up+.018*flex;
 const tap=g.check*(.5+.5*cos((GROOM-s.groom-.887)*14.9));
 // The leather bag hangs from the crossing, a few frames behind each stride.
 const swing=(s.bagSwing||0)+.17*running*sin(phase-1.32)+.084*(s.bank||0)+.16*air*(gather-thrust)-.11*wrist+.09*haunch;
 const clothUp=add(times(back,cos(swing)),spine,sin(swing)),clothForward=cross(clothUp,x);
 const sway=-.132*sin(swing)-.011*haunch+.012*air*(gather-thrust);
 const bag=add(mid,axes(x,back,spine,.177+.014*Math.abs(swing),.045+.102*(1-cos(swing))+lag-.015*tap,sway),size);
 if(s.album?.cargo&&sleep<.32&&!s.portrait)onBack(m,s,mid,x,clothUp,clothForward,size);
 const flap=add(add(bag,x,.043*size),clothUp,.042*size);
 const stud=add(add(flap,x,.035*size),clothUp,-.031*size);
 const flexion=.048*coil+.021*launch+.015*abs(ripple(1.34))+.036*catchHind+.026*catchFront-.012*kick+.023*sleep+.018*cling;
 mantle(m,pelvis,shoulder,x,back,spine,size,detail,flexion,breath*1.83);
 // Ruff under the jaw, flowing into the pale chest.
 const ruff=add(shoulder,forward,.082*size);
 // An unbroken bib from the chin down to the strap crossing.
 m.grid(detail?26:18,12,(u,v)=>{
   const a=TAU*u,h=sin(a),c=cos(a),recess=Math.sin(PI*v)**.47;
   const pt=axes(x,up,forward,c*.132*recess,(v-.51)*.302,h*.112*recess);
   const n=unit(axes(x,up,forward,c,2*v-1,h));
   const tint=1.026-.183*v+.069*h;
   m.vertex(add(ruff,pt,size),n,times([1,.99,.976],tint),686+54*c,956-102*v,M.coat)
 });
 limb(shoulder,neck,.143,.116,coat);
 // Lead a turn with the eyes. Two small glances and an ear flick can
 // continue independently when the rest of the body is at rest.
 const inspect=s.mode==='nest'&&!s.entering&&!s.portrait&&!s.nap;
 const attention=inspect?smooth((sin(.895*t)-.357)/.53)*(1-engaged):0;
 const glance=(s.portrait?.14:1)*(.102*sin(t*2.15)+(.074+.18*seat)*sin(t*.71))*(1-watch)*(1-.89*engaged);

 const turn=.104*rotating+.026*weightShift+.32*(s.anticipate||0)+.37*ripple()+.08*(s.listen||0)*sin(11*t)+(s.atHearth?-.145*(1-engaged)+.08*attention:.263*attention)+.155*(s.bank||0)+.87*alertness*s.scentSide+.24*flinch-.48*sleep+
   (.84-.48*alertness)*glance*(1-air)*(1-tree)*(1-digging)-.22*s.sway+.53*s.openingPose+.023*s.spin*(1-air)*(1-tree)+
   .34*pivot+.32*s.traverse*tree+.054*sin(phase-.82)*climb+.73*show*s.dx*(s.reverse>.5?1:-1)+
   (s.tree ? .49 : s.mode==='nest'?0:s.look*.43)*engaged;
 const swivel=lerp(clamp(Math.atan(turn)+g.yaw+.63*toward,-1.34,1.34),craft?.look||0,build);
 const hf=add(times(forward,cos(swivel)),x,sin(swivel)),right=unit(cross(hf,up));
 const nod=-.21*pillow-.032*shake+.039*(s.sniffing||0)*sin(t*22)+(s.portrait?.018:.052)*sin(t*2.62)+.054*attention+(s.portrait?.015:.069)*seat-.164*low-.302*digging+.066*rake-.435*sniff-.206*show+.037*tree+.082*descent-.112*load+g.pitch-.37*angle-.12*catching+.055*s.openingPose-
   .24*alertness*(.81+.17*sin(17*t))-.264*cleaning-.17*sleep+.117*snag+.106*load-.08*(s.toBand<s.band&&s.mode==='swing'?load:0)-.216*(s.depression||0)-.037*watch+.101*(s.vista||0)
   -.077*gather+.084*chestCatch+.039*brace+.058*climb*sin(phase+.88)+.06*thrust+.078*lean+.067*wrist-.041*haunch+.036*double*bound;
 const pitch=lerp(nod,(craft?.nod||0)+.023*sin(3*t),build);
 const hz=add(times(hf,cos(pitch)),up,sin(pitch));
 const roll=.32*ripple(.69)+g.roll+.056*scapula-.078*bank+.021*step*running+balance*1.72-.137*toward+.047*downLook;
 const hx=add(times(right,cos(roll)),cross(right,hz),sin(roll)),hy=cross(hx,hz);
 const head=add(add(neck,up,size*(.069+.028*seat+.009*sin(t*3)-.43*bob+.017*haul-.024*digging-.017*sniff-.063*sleep-.025*cleaning)),hf,size*.026);
 // The receiver shader uses exactly the same joints as the visible
 // model, including its loaded, airborne and hand-planted poses.
 if(shade){
   shade.set(pelvis,0);shade.set(shoulder,3);shade.set(head,6);
   shade.set(brushPath[10],9);shade.set(brushPath[19],12)
 }
 const sniffBeat=(1-sleep)*(1-engaged)*smooth((sin(t*1.73)-.48)*2);
 const noseTwitch=g.nose+.0041*(.36+1.12*sniffBeat+2.2*alertness+sniff+digging+.3*seat)*sin(t*22.6)*sin(t*3.9);
 const faceSize=size*(1.069+.045*seat-.034*stretch);
 const H=(a,b,c)=>add(head,axes(hx,hy,hz,a,b,c),faceSize);
 const face=(a,b,c,w,h,d,col,mat=M.fur,k=12)=>m.ell(H(a,b,c),[w*faceSize,h*faceSize,d*faceSize],col,mat,k,hx,hy,hz);
 m.joint(skull(detail),head,hx,hy,hz,faceSize);
 const r=random(837);
 // The chin moves with the jaw. A narrow, curved mouth sits behind
 // the two whisker pads and opens for licking and yawning.
 const part=smooth(g.jaw/.05);
 if(part>.001)face(0,-.127-g.jaw,.159-.22*g.jaw,.067,.028,.043,0xe8c08f,M.fur,16);
 if(g.jaw>.0001){
   face(0,-.109-.43*g.jaw,.211,.035+.01*part,.005+.52*g.jaw,.014,0x391c16,0,14);
   face(0,-.112-.76*g.jaw,.222,.027,.002+.006*part,.01,0xd78a79,0,10)
 }
 const nose=-.048+noseTwitch;
 const noseRows=[[-.023,.002,.003],[-.016,.009,.009],[-.007,.019,.013],
   [.002,.026,.016],[.009,.028,.015],[.015,.026,.012],[.019,.018,.009],[.021,.003,.003]];
 m.grid(20,noseRows.length-1,(u,v,i,j)=>{
   const a=u*TAU,[dy,w,d]=noseRows[j],c=cos(a),g=sin(a);
   m.vertex(H(c*w,nose+dy,.239+g*d),unit(axes(hx,hy,hz,c,(v-.5)*2.38,g)),
     [.94,.888,.84],833-1340*c*w,619-dy*1270,M.coat)
 });
 m.tube([H(0,nose-.015,.241),H(0,-.083,.235),H(0,-.103,.224)],
   [.0021,.0014,.001].map(a=>a*faceSize),0x6a391e,0,5);
 const slowBlink=smooth((.13-abs((t+.41)%6.87-.22))/.094);
 // Blink sooner when a bright opening comes into view.
 const exitBlink=s.den&&!s.gentle?smooth((.226-abs((s.denDir>0?s.den.end-s.z:s.z-s.den.z)-.59))/.193):0;
 const spontaneous=pose.blink??max(exitBlink,slowBlink,.88*smooth((.064-abs((t+1.3)%8.17-.09))/.05),smooth((.089-abs((t+.76)%3.73-.11))/.067));
 const blinkAtRest=craft?smooth((.105-abs(s.assembly.time-3.013))/.079)+smooth((.09-abs(s.assembly.time-6.83))/.068):0;
 const opening=1-.79*shake-.968*lerp(spontaneous,blinkAtRest,build)*(1-abs(g.wink))-sleep-.41*cleaning-.19*wrist-.17*chestCatch-g.lids;
 const focus=clamp(.17*s.spin+.24*tree*s.traverse+.18*bank+.36*sin(1.57*t)*(1-engaged)*(1-inspecting)+g.eye+flinch+.44*attention+.82*listen.eye*(1-engaged),-1,1)*(1-sleep)*(1-air);
 const verticalGaze=g.gaze-.63*downLook+.38*climb*(1-descent)+.29*abs(toward);
 m.joint(combMap('head',coat,detail?348:151,.184,.174,.181,.017,-.29),head,hx,hy,hz,size);
 m.joint(combMap('ruff',0xf1d6b3,detail?458:182,.133,.151,.113,.038),ruff,x,up,forward,size);
 m.joint(combMap('neck',coat,detail?156:62,.14,.136,.124,.046,.53),mix(neck,shoulder,.58),x,up,forward,size);
 for(const side of [-1,1]){
   const j=side;
   const blink=max(.025,opening-max(0,j*g.wink));
   const padLift=.53*noseTwitch+.004*part+.011*(craft?.proud||0)*build;
   face(j*.015,nose-.004,.251,.0041,.0026,.0023,0x1a0f0b,M.gloss,8);
   const smile=[
     H(0,-.103,.224),H(j*.012,-.106+padLift,.222),H(j*.029,-.105+padLift,.22),
     H(j*.043,-.102+1.48*padLift,.219),H(j*.059,-.094+1.76*padLift,.215)
   ];
   m.tube(smile,[.0015,.0022,.0023,.0018,.00045].map(a=>a*faceSize),0x522d17,0,6);
   // Asymmetrical almond opening. The temporal corner is round, the
   // inner corner low. Lids slide over the fixed convex eyeball so the
   // reflection and the pupil retain their proportions through a blink.
   const gaze=unit(axes(hx,hy,hz,j*.691,.042,.722));
   const alongEye=unit(cross(gaze,hy)),vertical=cross(alongEye,gaze);
   const socket=H(j*.111,.021,.133);
   const orb=(x,y,d)=>add(socket,axes(alongEye,vertical,gaze,j*x,y,d),faceSize);
   const closed=1-blink;
   const outline=(u,top)=>{
     const q=-cos(u*PI),arc=sin(u*PI);
     const x=.043*q;
     const baseline=-.016+.009*q-.005*arc;
     const height=top?(.053+.01*build)*arc*(1+.123*q):-.0074*arc;
     const y=baseline+height*blink+.0025*arc*closed;
     return [x,y]
   };
   const depth=(x,y)=>.0146-.008*((x/.043)**2+(y/.043)**2);
   const nx=detail?22:14,ny=detail?12:8;
   m.grid(nx,ny,(u,v)=>{
     const [a,b]=outline(u,false),[,d]=outline(u,true);
     const y=lerp(b,d,v);
     const n=unit(axes(alongEye,vertical,gaze,j*a*13,y*14,1));
     const sx=599-1280*a-6*j*focus,sy=512-1230*y+5*verticalGaze;
     const dim=.82+.246*sin(v*PI)**.46;
     m.vertex(orb(a,y,depth(a,y)),n,[dim,dim,dim],sx,sy,M.eye)
   });
   for(const top of [false,true]){
     const arc=[],widths=[];
     // Skin from the lid margin to the orbital bone. Fill the entire
     // opening with brow fur on a closed eye, without scaling the iris.
     m.grid(nx,5,(u,v,i,row)=>{
       const [a,b]=outline(u,top),curve=sin(PI*u);
       const ox=a;
       const h=(top?.071:-.022)*curve-.016+.009*(ox/.043);
       const x=lerp(a,a*1.35,v),y=lerp(b,h,v);
       const normal=unit(axes(alongEye,vertical,gaze,j*x*11,y*11,1));
       const d=depth(a,b)+.001;
       const shade=lerp(top?.58:.76,.96,smooth(v*2.7));
       const tone=times([1,.98,.962],shade);
       const angle=PI*u;
       const tx=593+cos(angle)*(71+22*v);
       const ty=518+16*cos(angle)+(top?-1:1)*curve*(top?66+26*v:47+16*v);
       m.vertex(orb(x,y,lerp(d,-.016,v*v)+.0016*sin(v*PI)),normal,tone,tx,ty,M.coat);
       if(row===0){
         arc.push(orb(a,b,d+.0008));widths.push(faceSize*(.0012+(top?.0024:.00055)*curve))
       }
     });
     m.tube(arc,widths,top?0x24120d:0x633626,M.fur,5)
   }
   for(let k=0;k<(detail?124:52);k++){
     const a=TAU*(k+r())/(detail?124:52),dx=cos(a),dy=sin(a);
     const q=orb(.047*dx,.044*dy+.003*dx,.003);
     const tip=orb(.054*dx+.009,.05*dy+.003*dx+.005*r(),-.004);
     const c=mix(rgb(0xffdfa4),rgb(0xad4f1b),r()*.83);
     lock(m,q,null,tip,axes(alongEye,vertical,gaze,-j*dy,dx,0),gaze,c,.00084*faceSize,false)
   }
   // The front rim folds round the darker ear cup, topped by a swept plume.
   const alert=sin((t+j*.454)*2.97);
   const quiver=.018*(1-engaged)*(1-sleep)*smooth((alert-.86)/.14)*sin(t*27+j);
   const listening=max(smooth((sin(t*2.37+.53*j)-.79)*4.76)*seat,
     max(0,j*listen.ear),.39*inspecting)*(1-engaged);
   const listenBack=.054*smooth((cos(t*2.39+1.79*j)-.79)/.21)*(1-sleep)*(1-engaged);
   const twitch=sleep*.049*sin(t*34+j)*smooth((cos(t*3.47+1.1*j)-.907)/.093);
   const flick=twitch+.045*ripple(j*.45)+.052*(s.listen||0)*sin(15*t+j)+quiver-listenBack+.037*(1-sleep)*(1-engaged)*sin(t*25)*smooth(8*(cos(t*2.7+j*1.06)-.87))+.052*listening*(1-sleep)-.064*flinch*(j>0?1:.5)-.185*sleep+.034*alertness+.012*sin(t*5.36+j)-.045*smooth((alert-.85)/.15)-.038*digging+g.ears+j*g.tilt-.085*air-.029*climb+.019*watch-.029*lean-.052*wrist+.027*haunch+.017*running*sin(phase-.7*j);
   // Cupped pinnae. The back is convex, the inner bowl recedes
   // behind its russet rim. Both surfaces share a moving outer edge.
   const ear=H(j*.102,.057,-.027),tip=H(j*(.118+.02*listening),.27,-.037+flick);
   const pole=unit(sub(tip,ear)),frontEar=unit(cross(pole,hx));
   const earPoint=(x,y,z)=>add(ear,axes(hx,pole,frontEar,j*x,y,z),faceSize);
   const steps=detail?26:18,rows=detail?15:11;
   m.grid(steps,rows,(u,v)=>{
     const a=TAU*u,q=cos(a),f=sin(a),span=sin(PI*v)**.57;
     const w=.068*span*(1-.28*v)+.006,lip=.5+.5*max(0,f);
     const hollow=smooth((f-.25)/.69)*sin(PI*v)**.65;
     const d=w*f*(f<0?.76:.81)-.044*hollow;
     const p=earPoint(w*q,v*.22,d);
     const n=unit(axes(hx,pole,frontEar,j*q*(1-2.19*hollow),.81*(v-.5),f));
     const inner=f>=0;
     const tx=inner?445-65*q*span:452-52*q;
     const ty=inner?460-287*v:443-286*v;
     const shade=inner?.68+.29*lip+.58*abs(q):1.38;
     m.vertex(p,n,[shade,shade,shade],tx,ty,M.coat)
   });
   for(let i=0;i<(detail?148:69);i++){
     const a=TAU*r(),q=cos(a),f=sin(a),v=.04+.89*r(),span=sin(PI*v)**.57;
     const w=.067*span*(1-.28*v)+.0055;
     const o=earPoint(w*q,v*.22,w*.59*f);
     const end=earPoint(q*(w+.007*r()),v*.22+.025+.021*r(),w*.73*f-.004);
     const n=unit(axes(hx,pole,frontEar,q*j,.06,f));
     const c=times(copper,(i%4?.69:.96)+.4*r());
     lock(m,o,null,end,unit(cross(n,pole)),n,c,.0013*faceSize,false)
   }
   const breeze=s.atHearth||s.gentle?0:.012*(s.sky?.wind||0)*sin(2.16*t+.72*j);
   const lag=breeze+.017*climb*sin(phase-.89)+.022*running*sin(phase-1.2)-.024*chestCatch+.014*hipCatch;
   // Give the tuft a tapering core so that individual guard hairs
   // remain legible against a window or a bright sky.
   m.grid(16,10,(u,v)=>{
     const a=TAU*u,t=v*v,dx=.03*t-.012*sin(PI*v);
     const w=.041*(1-t)*(.97+.09*sin(PI*v));
     const p=earPoint(dx+w*cos(a),.157+.126*v,w*.72*sin(a)-.051*t+lag*v);
     const n=unit(axes(hx,pole,frontEar,j*cos(a),.16+.48*v,sin(a)));
     m.vertex(p,n,[1,.91,.85],450-21*t-29*cos(a),231-160*v,M.coat)
   });
   const hairs=detail?255:146;
   for(let k=0;k<hairs;k++){
     const spread=(r()-.5)*.089,layer=r(),length=.084+.065*r()-.055*smooth(abs(spread)*21);
     const start=earPoint(spread,.137+.042*r(),(layer-.54)*.04);
     const plume=earPoint(spread*1.21+.014+.033*r()+.011*listening,.17+length,-.071+lag+(layer-.51)*.065);
     const c=times(copper,(k%5?.73:1.04)+.43*r());
     const normal=unit(axes(hx,pole,frontEar,j*spread*24,.52,layer*2-1));
     const bend=add(add(mix(start,plume,.61),hz,.032*faceSize),hx,-j*.022*faceSize);
     lock(m,start,bend,plume,hx,normal,c,(k%4?.0013:.00083)*faceSize,detail)
   }
   for(let k=0;k<(detail?6:4);k++){
     const a=H(j*(.053+.002*k),-.041-.007*k+padLift,.216-.001*k);
     if(detail)E(a,.0027,.0027,.0027,0x694529,0,5);
     const b=H(j*(.227+.016*sin(k*7.9)+.011*k),-.02-.03*k+.004*sin(t*3+k)+noseTwitch+.67*g.bristle*(2-k)+.008*wrist+.004*breath,.251-.017*k-.018*s.spin*j*.11-.028*(s.heave||0)+g.bristle-.047*air-.013*climb-.019*running+.008*watch);
     const feel=.007*sin(t*9.4+j*.48-.31*k)*(.53*alertness+sniff+inspecting+abs(toward)+.36*running);
     const bow=.019+.011*sin(3*k)+noseTwitch*.85+feel;
     const point=u=>add(add(mix(a,b,u),hy,4*u*(1-u)*bow*size),hz,.011*sin(PI*u)*size);
     m.tube([a,point(.24),point(.5),point(.76),b],[.00099,.00085,.00064,.00042,.00011].map(a=>a*size),
       k%3?0x673c20:0xc79561,0,4)
   }
   for(const front of [false,true]){
     const joint=front?shoulder:pelvis;
     const {ground:pace,bark:grip}=(j<0?support.left:support.right)[+front];
     const cycle=running*pace.lift;
     // The leading paws leave first. The rear pair kick, fold beneath
     // the belly and plant a moment after the front pair on the next limb.
     const {kick:toeOff,tuck,fold,reach,fingers,hock,catchPad}=flightCycle(arcTime,j,air);
     const relief=grip.lift*climb,pressure=grip.draw*climb;
     const splay=grip.open*climb;
     const cushion=s.impact>0?1-smooth(settleT/(.109-.029*j)):
       (s.mode==='swing'?smooth((arcTime-.93)/.07):0);
     const trailing=weight*sin(PI*smooth(touch/(.211+.023*j)));
     const lead=(front?.228:-.213)+pace.travel*running;
     const flare=smooth((arcTime-.61)/.19)*air*(s.mode==='swing'?1:0);
     const spread=front?.019*catching+.023*fingers+.018*flare:.026*catching+.021*tuck;
     // Wrists fold at the top of the leap and extend again before
     // landing. The two sides reach a few frames apart.
     const longJump=stretch*smooth((arcTime-.1)/.29)*smooth((.89-arcTime)/.28);
     const glide=air*smooth((arcTime-.18)/.21)*smooth((.77-arcTime)/.226);
     const stride=front?.158*longJump+.061*stretch+.319*push+.31*catching+.065*catchLag+j*.038*air-.194*fold+.04*reach-.081*catchPad+glide*(.15*fold+.031):
       .086*catching-.26*longJump-.062*stretch-.39*toeOff-.093*catchLag+j*.034*air+.14*tuck+.068*hock-glide*(.052+.083*tuck);
     const toes=front?.153*push+.046*longJump+.068*catching-.029*j*air+.058*fold-.021*reach+.03*cushion*(1-j):
       .151*toeOff+.127*catching+.094*catchLag+.113*tuck+.059*trailing+.036*hock;
     const turnStep=pivot*max(0,sin(pivot*TAU+j+(front?0:PI)));
     // Only offset pads in swing. Leave the ground speed of a planted
     // paw unchanged during compression, extension and braking.
     const recover=cycle*(1-slow);
     const zz=lead+stride+(front?-.051:.076)*low+(front?.026:-.027)*coil+.046*j*turnStep+
       recover*(front?-.064:.131)*(.73+.27*s.rapid)-(front?.039:.17)*bound*pace.kick;
     const floor=.036+(.088+.042*s.rapid+.024*j*bank)*cycle+toes+.066*turnStep+recover*(front?.056:.048)+glide*(front?.093:.024);
     // Counter-steer only during the free swing. The narrow, rounded
     // log calls for a shorter lateral stance and lower contact points.
     const log=s.mode==='water'&&!s.flight&&s.z>=WATER+LOG_START-.01&&s.z<=WATER+LOG_END+.01?1:0;
     const lateral=j*((front?.108:.134)*(1-.24*log)+spread)+.038*bank*cycle;
     const roll=log*(1-pace.lift)*lateral*lateral*1.34;
     const catchUp=front?0:.043*trailing;
     let foot=p(lateral,floor-roll+catchUp,zz-.038*bank*j*cycle+braking*(front?.028:.096));
     if(tree){
       const reach=(front?.268:-.204)+grip.travel*drive+(front?.026:-.023)*descent;
       const pad=front?.165:.176;
       // Wrap the digits around the curved surface rather than placing
       // the feet on a flat vertical wall.
       const spread=pad+drive*(grip.lift*.051+grip.open*.021+grip.hook*.013);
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
       const step=rotating*max(0,j*weightShift)**2;
       foot=mix(foot,p(j*.142,.031+.24*g.hop+.023*step,.015-.34*g.hop+.033*step),max(seat,sleep));
       foot=mix(foot,p(j*.118,-.104,-.46),bracePull)
     }
     if(front){
       foot=mix(foot,p(j*(.048+.017*watch),.329+breath+.012*sin(t*3+j)-.049*watch+.8*g.up,.204+.053*watch+.86*g.lean),seat);
       // Rest the wrists apart so the two brass clasps remain visible.
       const relax=seat*(1-engaged)*(1-show)*(1-build)*(1-watch)*(1-cleaning);
       const bobble=s.gentle?0:.012*sin(t*2.35-.76*j)+.004*sin(t*4.7);
       foot=mix(foot,p(j*(.096+.43*bobble),.321+breath+bobble,.263+.56*bobble),relax);
       if(holdNut)foot=mix(foot,p(j*.077,.378+breath,.218),holdNut);
       // Short, alternating strokes from chin to cheek at rest.
       const wash=.5+.5*sin(t*12.7+j*.57);
       foot=mix(foot,H(j*(.069+.048*wash),-.128+.169*wash,.194-.124*wash),cleaning);
       foot=mix(foot,p(j*.084,.038,.193),sleep);
       if(pillow){
         const press=.5+.5*cos(s.nap*25+1.57*j);
         const tuck=smooth((s.nap-.91)/.31);
         foot=mix(foot,p(j*.103,.046+.086*press+.052*tuck,.322+.04*press-.231*tuck),pillow)
       }
       foot=mix(foot,p(j*.086,.028,.021),snag);
       if(g.left&&j<0)foot=mix(foot,H(g.lx,g.ly,g.lz),g.left);
       if(g.right&&j>0)foot=mix(foot,H(g.rx,g.ry,g.rz),g.right);
       if(g.check&&j>0)foot=mix(foot,add(add(stud,x,(.054-.022*tap)*size),up,.034*size),g.check);
       if(g.comb&&j*g.wrap>0){
         const u=clamp((-(j<0?g.ly:g.ry)-.195)/.138,0,1);
         const fur=mix(brushPath[21],brushPath[15],u);
         foot=mix(foot,add(add(fur,x,j*.071*size),up,(.144+.034*u)*size),g.comb)
       }
       if(build)foot=mix(foot,atBench(...(j>0?craft.right:craft.left)),build);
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
       .132-.116*toeOff+.038*pressure+.061*relief+.031*cycle+.045*hipCatch+.057*tuck+.038*catchHind-.104*bound*pace.kick;
     const knee=add(add(add(mix(joint,foot,.47),x,j*size*((front?.068:.089)+.044*pressure+.026*relief)),forward,bend*size),
       up,(front?-.021-.066*contact-.017*scapula*j+.039*relief+.025*fold:.059+.018*haul+.024*tuck)*size);
     if(!front){
       const hip=add(add(mix(joint,knee,.48),x,j*.044*size),up,(.023-.035*seat)*size);
       const tension=clamp(.48*braking+.24*bound*pace.kick+.65*coil+.66*haunch+.51*pressure+.41*launch+.46*climb*grip.draw,0,1);
       const depth=.142+.017*seat+.017*toeOff-.009*tension;
       const breadth=.105+.023*tension,high=.148+.017*tension-.01*toeOff;
       E(hip,breadth,high,depth,coat,M.fur,16);
       m.joint(combMap('hip',coat,detail?570:221,.105,.148,.142,.039),
         hip,times(x,breadth/.105),times(up,high/.148),times(forward,depth/.142),size)
     }
     // The scapula slides under the coat, but a planted hand stays fixed.
     const root=add(add(joint,x,j*.101*size),forward,(front?.038*splay-.026*pressure+.032*fingers:0)*size);
     if(front){
       const upper=add(mix(root,knee,.25),x,j*.013*size);
       E(upper,.076,.097,.083,coat,M.fur,12);
       m.joint(combMap('shoulder',coat,detail?117:60,.076,.096,.083,.037),upper,x,up,forward,size)
     }
     limb(root,knee,front?.067:.093,front?.05:.061,coat);
     E(knee,front?.049:.058,front?.049:.058,front?.049:.058,coat,M.fur,8);
     // Break the long rear shin at the hock. It straightens during
     // push-off and folds beneath the thigh when catching the next limb.
     let ankle=knee;
     if(!front){
       const foldBack=.069+.036*seat+.036*tuck+.034*relief-.056*toeOff+.024*coil;
       ankle=add(add(mix(knee,foot,.54),forward,-size*foldBack),up,(.015+.025*pressure)*size);
       limb(knee,ankle,.062,.043,coat);
       E(ankle,.042,.042,.042,coat,M.fur,8)
     }
     limb(ankle,foot,front?.047:.045,.032,coat);
     const axis=sub(foot,ankle),across=unit(cross(x,axis));
     m.joint(sleeve(front,detail),ankle,across,unit(cross(axis,across)),times(axis,1/size),size);
     const curl=front?lerp(1.06*seat+.52*catching+.48*digging-.54*show+.61*relief-.23*splay+.116*pressure+
       .45*snag+.92*fold+.72*recover-.36*reach-.109*fingers-.58*glide*fold,j<0?g.lc:g.rc,contact):
       .84*toeOff-.22*tree+.31*gather-.52*tuck-.21*relief+.81*bound*pace.kick-.32*hock-.22*grip.hook*climb;
     const hindTurn=front?.188*bank*cycle+contact*(swivel-.18*j)-j*.24*seat*(1-engaged)*(1-build):tree*smooth(-s.rise)*(1-.55*grip.lift)*j*1.94+j*.217*seat;
     const span=add(times(forward,cos(hindTurn)),x,sin(hindTurn));
     const pawForward=add(times(span,cos(curl)),up,-sin(curl)),sideAxis=unit(cross(span,up)),pawUp=cross(sideAxis,pawForward);
     const pad=(at,w,h,d,c,mat,k)=>m.ell(at,[w*size,h*size,d*size],c,mat,k,sideAxis,pawUp,pawForward);
     if(shade)shade.set(foot,15+(j<0?0:6)+(front?3:0));
     pad(foot,front?.045:.054,.032,front?.058:.085,coat,M.fur,10);
     for(let k=0;k<4;k++){
       const off=k-1.5;
       // Flex the digits into the curved bark from the sides in. On
       // approach the foreclaws open, then wrap around the branch.
       const pressDigit=tree*(1-grip.lift)*smooth((grip.draw+.27*grip.hook-.052*(1.5-off))/.51);
       const gripLog=log*(1-pace.lift)*(.54+.24*j*off);
       const hookIn=gripLog+.59*pressDigit+pressure*(.69+.38*abs(off))+.32*grip.hook*climb+(front?.8*chestCatch:.56*hipCatch);
       const toe=add(add(add(foot,sideAxis,off*(.018+.006*tree*(1-grip.lift)+.006*splay+.008*fingers-.003*fold+.004*gripLog)*size),pawForward,
         size*((front?.042:.067)-.008*abs(off)+.009*fingers-.005*hookIn+.006*pressDigit)),pawUp,size*(.008*splay-.009*hookIn-.004*pressDigit));
       pad(toe,.013,.014,.034,0xa4481b,M.fur,6);
       if(detail){
         const tip=add(toe,pawForward,size*.027);
         const hook=(reach,depth)=>add(add(tip,pawForward,reach*size),pawUp,-depth*size);
         m.tube([tip,hook(.013,.003+.003*hookIn),hook(.02-.004*hookIn,.016+.012*hookIn-.009*fingers)],
           [.0065*size,.0047*size,.0008*size],0x392215,M.gloss,5)
       }
     }
   }
 }
 // The acorn rests between both paws and lowers as they open for a gesture.
 if(holdNut>.01){
   const centre=p(0,.405+breath-.06*(1-holdNut),.244);
   const a=.081*holdNut;
   E(centre,a,a*1.36,a,0xd99038,M.wood,15);
   const cap=add(centre,up,.84*a*size);
   E(cap,a*1.09,a*.56,a*1.09,0x71442b,M.bark,16);
   E(add(cap,up,.57*a*size),a*.14,a*.31,a*.14,0x794221,M.wood,8);
   for(let j=0;j<12;j++){
     const phase=TAU*j/12,dir=add(times(x,sin(phase)),forward,cos(phase));
     E(add(cap,dir,a*size*.97),a*.153,a*.18,a*.153,0x996136,M.wood,6)
   }
 }
 const off=s.atHearth&&pose.pack?s.unpack||0:0;
 if(off<.56&&(!s.atHearth||sleep<.32))harness(m,mix(pelvis,shoulder,.72),x,back,spine,size,detail);
 if(off>0){
   const b=add(mix(bag,pose.pack.point,off),U,size*.083*sin(PI*off));
   const k=lerp(size,pose.pack.size,off),face=unit(mix(x,[-.32,.08,.944],off));
   const axis=unit(cross(unit(mix(clothUp,U,off)),face)),top=cross(face,axis);
   const lip=add(add(b,face,.043*k),top,.042*k);
   satchel(m,b,lip,add(add(lip,face,.035*k),top,-.031*k),face,top,axis,k);
   const loop=Array.from({length:15},(_,j)=>{
     const a=PI*j/14;
     return add(b,axes(face,top,axis,-.022-.032*sin(a),.045+.128*sin(a)*off,.102*cos(a)),k)
   });
   m.tube(loop,loop.map(()=>k*.011),0x642e16,M.leather,6)
 }else if(!s.atHearth||sleep<.32)satchel(m,bag,flap,stud,x,clothUp,clothForward,size)
 if(paws.length===2)return add(add(mix(paws[0],paws[1],.5),forward,.044*size),up,.061*size)
}
