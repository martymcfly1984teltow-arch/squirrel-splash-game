import {Mesh,X,U,Z,COPPER as coat,MAT as M,add,sub,times,mix,unit,cross,dot,axes,random,TAU,rgb,distance} from './mesh.js';
import {along,base,trunkAt,trunkWidth,branchSection,homeTree} from './forest.js';
import {lookout} from './expedition.js';
import {woodLeft} from './trail.js';
import {expression,GROOM,carePose} from './reactions.js';
import {atBench,onBack} from './carpentry.js';
import {builderPose} from './assembly.js';
import {smooth,clamp,drinkPose,bridgeY,elevation,lowRoots,padClearance,WATER,LOG_START,LOG_END,NAP,SETTLE,padPhase,gripPhase,GRIP_STRIDE,strideLength,digging as digStage} from './trail.js';
const {sin,cos,abs,min,max,PI}=Math;
// A single copper undercoat. Shadows and sunlit guard hairs vary in
// brightness, while the throat and muzzle keep their cream markings.
const copper=rgb(coat),cream=0xffebce;
const fox=rgb(0xd05d23),umber=rgb(0x63280f),wheat=rgb(0xffcb82);
const lerp=(a,b,t)=>a+(b-a)*t;
// A chestnut base, copper mid-coat and honey-coloured guard hairs.
// The same seven shades are used on both versions of the rig.
const hairs=[0x6d2c10,0x993c15,0xe38141,0xb54919,0x823611,0xd66c24,0xab4020].map(rgb);
// Neighbouring guard hairs share a parting. A soft ridge and a dark
// trough run along the plume, separating again near its curled tip.
// Evaluate the comb only when creating the two reusable coats.
function parting(theta,a){
 const t=theta-.41*a+.14*sin(7*a+.62*sin(theta));
 return .55*sin(6*t+1.12*a)+.28*cos(9*t-3.17*a)+.17*sin(15*t+4.4*a)
}
// Use the same tapered volume for the skin and the tips. The thickest
// part is past the first bend, then the tufts close into a soft point.
function plumeRadius(a){
 const taper=smooth((a-.665)/.335);
 return .034*(1-a)+(.192+.201*a)*sin(PI*a)**.549*(1-.31*taper)+.004
}

// A change of direction travels from the base to the end of the brush.
// The long hairs at the crest keep floating after the short ones settle.
// Both waves use the actual stride or contact age so they also work for
// the offline poses, without relying on the previous render frame.
export function brushWave(a,phase,pace,age,force){
 const length=smooth((a-.08)/.92),end=smooth((a-.43)/.57);
 const trail=phase-.61-4.15*length;
 const landing=force*rebound(age-.036-.172*length);
 const turn=pace*sin(trail);
 return {
   side:length*(.031*turn+.032*landing)+end*(.028*pace*sin(trail-.93)-.016*landing),
   lift:end*(.042*pace*cos(trail-.59)-.052*landing),
   bend:length*(.13*turn-.19*landing)
 }
}

// Tapered locks with independent root, bend and glint. They are anchored in
// local coordinates so they move with the skin instead of sparkling at rest.
// vertex() immediately copies its arguments. The temporary point and shade
// can be reused across every strand without keeping a second layer of roots.
const hairPoint=[0,0,0],hairShade=[0,0,0];
function edgeVertex(m,p,w,d,n,c,tint,u,v){
 for(let i=0;i<3;i++){
   hairPoint[i]=p[i]+w[i]*d;
   hairShade[i]=c[i]*tint
 }
 m.vertex(hairPoint,n,hairShade,u,v,M.hair)
}
function lock(m,o,middle,tip,w,n,c,half,detail=true,tuft=false){
 // U from 2 to 3 denotes a wisp of fine fibres. Keep these coordinates
 // straight through the bend so the strands continue over the triangle seam.
 const k=m.n,u=tuft?2:0;
 edgeVertex(m,o,w,-half,n,c,detail?.83:.998,u,0);
 edgeVertex(m,o,w, half,n,c,detail?.87:1.02,u+1,0);
 if(detail){
   const span=tuft?.357:.5;
   const bendWidth=half*(tuft?.714:.433);
   edgeVertex(m,middle,w,bendWidth,n,c,1,u+.5+span,.56);
   edgeVertex(m,middle,w,-bendWidth,n,c,1,u+.5-span,.56);
   edgeVertex(m,tip,w,0,n,c,1.15,u+.5,1);
   m.quad(k,k+1,k+2,k+3);m.tri(k+2,k+3,k+4)
 }else{
   edgeVertex(m,tip,w,0,n,c,1.16,u+.5,1);m.tri(k,k+1,k+2)
 }
}
// A finished joint is immutable. Keep only the vertices and indices it uses
// rather than retaining the scratch capacity of every combed patch. The
// renderer still rebases these small indices when combining the whole coat.
function finishPatch(mesh){
 if(mesh.v.length!==mesh.n*12)mesh.v=mesh.vertices().slice();
 const indices=mesh.triangles();
 mesh.i=mesh.n<=65536?new Uint16Array(indices):indices.slice();
 return mesh
}
// Bend the tail by transporting 22 bands along its spine. In each
// band the hair roots share a local coordinate system. The tip motion
// is added in the vertex shader. No random locks are rebuilt per frame.
const coats=new Map(),rings=new Map();
// The crest changes radius and direction every frame. Its angular ripples
// and highlights are fixed within each of the 23 rings.
function brushRings(width,rows){
 if(rings.has(width))return rings.get(width);
 const sections=Array.from({length:rows+1},(_,j)=>{
   const a=j/rows,fullness=sin(PI*a)**.62;
   return Array.from({length:width+1},(_,i)=>{
     const angle=i*TAU/width+.23*a,c=cos(angle),s=sin(angle);
     // An amber edge on the long dorsal locks opens into a paler tip.
     // Carry the darker chestnut roots into the valleys between clumps.
     const sun=smooth((c+.25)/1.21),tip=smooth((a-.76+.036*c)/.24);
     const band=parting(angle,a),ridge=band*fullness;
     const tint=times([1.049,.846+.136*sun+.224*tip,.733+.194*sun+.319*tip],
       .798+.119*c+.173*a+.148*ridge+.142*tip);
     // Carry the texture around the turn too. Both ends of the ring
     // still address the same texel, including where the curl narrows.
     const u=i/width+.079*a+.019*sin(8*a)+.012*ridge;
     return {c,s,tint,u,spread:1+.065*ridge-.064*fullness}
   })
 });
 rings.set(width,sections);
 return sections
}
function brushBands(detail){
 if(coats.has(detail))return coats.get(detail);
 const r=random(907),silk=random(903),edgeFur=random(1569),bands=[];
 for(let j=0;j<22;j++){
   // The roots sit inside the rump. Spend more of the fixed vertex
   // count at the crest and taper the density at the very last ring.
   const count=detail?(j<4?85:j>19?89:128):(j<4?57:j>19?58:72);
   const m=new Mesh(count*(detail?5:3));
   const b=X,h=U,f=Z,center=[0,0,0],scale=1;
   const a=j/22,fullness=sin(PI*a)**.62;
   const radius=plumeRadius(a);
   for(let i=0;i<count;i++){
     const theta=(i+r())*TAU/count;
     const n=add(times(b,cos(theta)),h,sin(theta)),w=cross(n,f);
     const tuft=parting(theta,a);
     const o=add(add(center,f,r()*.065*scale),n,radius*(.858+.069*r()+.041*tuft));
     // Neighbouring fibres turn together, then separate as they reach
     // the silhouette. Draw the ends back into the curl near the tip.
     const guard=detail&&i%5===0;
     const fan=guard||i%3===0||i%7===2;
     const long=guard||i%11===2;
     const len=scale*(.029+r()*.065+.014*tuft+(long?.049:fan?.026:0))*(.54+.46*fullness);
     // At the outer bend the short nap hugs the changing diameter.
     const taper=clamp((plumeRadius(min(.999,a+.054))-radius)/.085,-.63,.65);
     const spread=(.293+r()*.178+.086*tuft)*(.6+.4*fullness)+.83*taper;
     const curl=(r()-.49)*.205+.41*cos(6*theta-2*a+.84*sin(7*a))-.169*fullness;
     const bend=add(add(add(o,n,len*(spread*.55+.234)),f,.57*len),w,len*curl*.21);
     const tip=add(add(add(o,n,len*spread),f,len),w,len*curl);
     const sunlit=.5+.5*cos(theta+1.6*a);
     // Longer cinnamon guard hairs lie over the darker, softer base.
     const edge=smooth((len-.062)*17)*(.124+.23*sunlit);
     const under=times(hairs[Math.floor(r()*hairs.length)],.81+r()*.129+.129*a+.114*cos(theta)+.07*tuft);
     // Buff-tipped hairs along the outer turn, occasional dark awns
     // higher than their neighbours. Break up a uniformly bright halo.
     const c=long&&i%4===0?mix(under,umber,.58):
       mix(under,wheat,edge+.042*fullness+.11*smooth((a-.81)/.18));
     const tufted=fan;
     const width=(.00058+.00096*r())*scale;
     const across=tufted?unit(add(w,n,.64*sin(theta*15-5*a))):w;
     lock(m,o,bend,tip,across,n,c,tufted?.009+.006*abs(tuft):width,guard,tufted)
   }
   // A sparse second layer follows the outer contour. Cache it with the
   // undercoat so it costs just a transform when the tail moves.
   if(j>2 && j<21)for(let k=0;k<(detail?16:6);k++){
     const a0=(k+silk())*2.39996+.61*j,n=[cos(a0),sin(a0),0],w=cross(n,f);
     const o=times(n,.872*radius),l=(.055+silk()*.067)*(.6+.4*fullness);
     const end=add(add(add(o,n,l*(.298+silk()*.167-.36*smooth((a-.61)/.36))),f,l),w,.014*cos(a0*6+j*.39));
     const bend=add(mix(o,end,.54),n,.012*fullness);
     const fan=k%3!==0;
     lock(m,o,bend,end,w,n,mix(fox,wheat,.104+silk()*.491),fan?.0093:.00076,detail,fan)
   }
   // Follow the moving outer crest. Tilt the ribbons across the normal
   // so that gaps between the long guard hairs are visible in profile.
   if(j>=11&&j<=15)for(let k=0;k<21;k++){
     const theta=(k+.73*edgeFur()-10.5)*.163+.19*cos(j*2.7);
     const n=[cos(theta),sin(theta),0],w=cross(n,f);
     const drift=-.023-.027*edgeFur()+.014*sin(7*theta-3*a);
     const length=.041+.025*edgeFur()-.009*abs(j-13);
     const l=.046+.021*edgeFur(),root=add(times(n,.861*radius),f,.027*edgeFur());
     const mid=add(add(add(root,n,length*.62),w,drift*.31),f,l*.56);
     const tip=add(add(add(root,n,length),w,drift),f,l);
     const across=unit(add(w,n,.37+.69*edgeFur()));
     const colour=mix(times(copper,.85),rgb(0xffb354),.16+.31*edgeFur());
     lock(m,root,mid,tip,across,n,colour,.007+.005*edgeFur(),true,true)
   }
   bands.push(finishPatch(m))
 }
 coats.set(detail,bands);
 return bands
}
function brush(m,p,x,s,pose,seat,drive,phase,low,detail,gesture,drink,pelvis){
 const {air,scale,arcTime,tree,pivot}=pose;
 const bands=brushBands(detail),t=s.time,rows=bands.length,width=detail?22:14;
 const sleep=s.sleep||0,wind=s.mode==='nest'||s.gentle?0:s.sky.wind;
 // Continue the airborne wave through the instant the pose switches
 // from swing to perch. The base brakes first and the tip catches up.
 const recovery=s.impact>0?1-smooth((SETTLE-s.impact)/.5):0;
 const carry=s.mode==='swing'&&!s.impact?smooth((arcTime-.81)/.19):recovery;
 const airborneWave=s.mode==='swing'?1:smooth((1-arcTime)/.23);
 const stream=smooth(air*.9);
 const balance=s.plume*(1-sleep)+.096*(s.sight||0);
 const shake=s.mode==='nest'?0:shakeWeight(s);
 const lift=clamp(.235+.74*seat+.093*(1-drive)-.17*stream-.065*low-.16*tree,0,1);
 const trail=tree*(1-.55*smooth(-s.rise));
 const hanging=tree*clamp(s.rise,-1,1);
 const age=s.impact>0?SETTLE-s.impact:s.touchTime??1;
 const recoilWeight=s.gentle?0:s.impact>0?.61+.39*(s.catchForce||0):s.touchForce||0;
 const wrap=abs(gesture.wrap),flank=Math.sign(gesture.wrap);
 const curve=[],sweepAngles=[],flourish=(1-tree)*(1-s.openingPose);
 const upright=seat*(1-sleep)*(1-air)*(1-tree);
 // A squirrel draws its tail into an S at rest. The last third flexes a
 // little later than the base, especially just after all four feet land.
 const settle=1-smooth((s.touchTime??1)/.49);
 const flick=upright*(.52+.48*sin(t*1.63))*smooth((sin(t*3.04)-.41)*1.8);
 const wet=wetCoat(s);
 const free=(1-tree)*(1-low)*(1-gesture.weight)*(1-seat)*(1-.68*wet);
 const spring=free*(s.tailBase||0),tip=free*(s.tailTip||0);
 const trot=free*(1-air)*(1-s.creep);
 const soar=leapSpan(arcTime,air);
 // Delay the wave progressively towards the tip. Swing away from the head
 // during take-off and tuck out of the landing line on the receiving limb.
 // The brush streams straight back while airborne and balances an
 // upright silhouette on the perch. Keep the whole sweep for gestures.
 const glide=s.mode==='swing'?air:0;
 const perchBalance=s.mode==='top'?upright*(1-gesture.weight):0;
 const energy=s.gentle?0:(1-gesture.weight)*(1-tree)*(1-low)*(1-.72*wet)*(1-sleep);
 const pace=energy*drive*(1-.59*air)*(1-s.creep);
 // Let the light tip continue the last bound while the thicker root
 // brakes. Both rates come from the physics springs, never frame deltas.
 const reboundSpeed=energy*(1-air)*(1-seat)*clamp(
   .026*(s.tailTipRate||0)-.013*(s.tailBaseRate||0),-.104,.104);
 const springBeat=pace*(.4+.6*s.rapid);
 // Let the first vertebrae follow the moving sacrum. Blend out before
 // the main crest so an extending hip doesn't drag the whole tail along.
 const seatBone=sub(pelvis,p(0,.295,-.164));
 const followHip=(1-sleep)*(1-wrap)*(1-drink)*(1-seat)*(1-gesture.weight);
 for(let j=0;j<=rows;j++){
   const a=j/rows,wave=sin(phase-a*4.2-.4)*drive;
   const delayedFur=brushWave(a,phase,pace+.49*springBeat,age,energy*recoilWeight);
   sweepAngles.push(delayedFur.bend);
   // The base follows the pelvis. A late wave reaches the tip after
   // toe-off, with a shallower sweep in the low passages.
   const trailBeat=drive*(1-low)*(1-s.creep)*(.065+.029*s.rapid)*sin(phase-(4.17+.47*wet)*a+.49);
   const rudder=air*smooth((arcTime-.4-.18*a)/.29)*a*a;
   const pulse=arcTime>=0?airborneWave*sin(PI*clamp(arcTime*1.18-.38*a,0,1)):recovery*sin(PI*clamp(1.18-.38*a,0,1));
   const delayed=arcTime>=0?airborneWave*sin(PI*clamp(arcTime-.28*a,0,1)):recovery*sin(PI*.28*a);
   // A diving spine pitches the tail upward on its own. Lag the tip
   // behind that rotation and sweep it clear of the landing line.
   const counter=pose.angle*.46*a-.057*recovery*(1-recovery)*4*a*a;
   const slopeBack=arcTime>0?smooth((arcTime-.38)/.44):0;
   const sweep=sin(1.91*a)*(.264+.154*flourish*seat+.142*air+.053*flourish+.106*delayed);
   const brake=sin(PI*smooth((arcTime-.58-.09*a)/.43))*air;
   const follow=arcTime>=0?smooth((arcTime-.035-.22*a)/.27)*smooth((1.05-arcTime)/.24):
     s.tree?recovery*smooth(.05/.24):0;
   const waveBack=pose.load*.089+.139*brake-.133*pulse+.066*carry-.062*wet;
   const dip=age>.62?0:sin(PI*clamp((age-.121*a)/.496,0,1))**2*(s.impact>0?1:s.touchForce||0);
   // The base turns with the pelvis. The last third continues the last
   // stroke independently, then folds over in the seated silhouette.
   const end=smooth((a-.49)/.51);
   const followThrough=end*recoilWeight*rebound(age-.149*a)*(1-wet*.51);
   const floatBack=end*free*(1-s.creep)*(.087*sin(PI*clamp((arcTime-.47-.19*a)/.46,0,1))*air
     -.062*dip+.022*sin(phase-5.8*a)*drive);
   const answer=gesture.sweep*sin(2.4*a)+gesture.tip*end;
   const recoil=free*end*clamp((s.tailBase||0)-(s.tailTip||0),-.54,.54);
   const inertia=((s.plumeSpeed||0)*.033*a*a+.052*sin(phase-5.3*a)*drive*a*a)*(1-seat)*(1-tree);
   // Keep the tip outside the turn until the supporting hind leg has
   // caught up. The horizontal counterweight follows the tighter step
   // on bark as well as a direction change on the path.
   const trailTurn=s.gentle?0:a*a*(1-wrap)*(1-gesture.weight)*(1-seat)*(1-.51*wet)*
     (.156*tree*s.drive*sin(phase-4.1*a-1.42)-.056*clamp((s.bankRate||0)*.27,-1,1)*drive
       +.098*s.creep*drive*sin(phase-3.57*a-.6));
   // The free end still hangs towards gravity when Sammy turns on
   // the branch. Keep clear of the bark as the hind feet change grip.
   const hang=(s.wrap||0),sag=smooth((a-.16)/.84);
   const side=answer-inertia+.168*sin(hang)*sag-sweep*(1-.64*trail-.811*glide-.56*perchBalance)+a*a*(.074*sin(t*1.92+a*3.1)+.037*sin(t*3.1)+.24*pivot-.136*seat)
     -trot*(.144*smooth(a/.72)+.073*sin(phase-3*a)*drive-.094*end)-.167*tip*end-.105*recoil
     +tree*.114*sin(phase-a*4.25)*a*s.drive+.082*s.traverse*tree*a+.085*rudder
     -s.sway*.34*a+balance*a*(.24+.76*a)-.076*flourish*a*air+.094*a*glide+.08*slopeBack*air*a;
   // Rise beside the rump, arch away from the back and let the tip
   // fall clear of the crest. It should read as a hook even in profile.
   const arch=-.241-.27*(1-(1-a)**5)-.667*smooth((a-.34)/.75);
   // The final vertebrae curl back toward the body. Stiffen the curve
   // near the root and let the tip unwind as the spine stretches out.
   const hook=end*(1-sleep)*(1-wrap)*(1-.83*air)*(1-.6*tree)*(1-.48*wet);
   const flexTip=hook*(.63+.48*upright-.27*drive+
     (s.gentle?0:.14*sin(phase-1.6)*drive+.09*sin(t*2.28)));
   const rear=lerp(-.241-1.088*a+.247*lift*a*a-.049*lift*sin(a*TAU),arch,upright)
     +.084*spring*sin(a*PI)+.17*tip*end-.078*soar*a-.34*floatBack
     +.053*flick*end-.047*trail*a+.043*settle*a*a-.087*stream*a+.045*delayed-.044*hanging*end+.031*followThrough
     -.121*hook+.051*flexTip*smooth((a-.84)/.16);
   // The base drives the jump. The crest travels towards the tip after
   // takeoff, then the tip rolls down as the front pads find the branch.
   const crest=air*smooth((arcTime-.08-.23*a)/.27)*smooth((.98-arcTime)/.35);
   const rise=.127*sin(PI*a)+.039*a+lift*(.663*a-.142*sin(TAU*a)-.146*smooth((a-.72)/.28))
     +crest*(.135*sin(PI*a)+.113*smooth(a/.7)-.072*end);
   const high=.247+.097*air*smooth(a/.74)+lerp(rise,.731*smooth(a/.71)-.254*smooth((a-.656)/.43),upright)
     +trot*(.264*smooth(a/.64)-.108*end)+.232*spring*sin(PI*a)+.288*tip*end-.104*recoil
     +end*(reboundSpeed+.036*springBeat*sin(phase-5.3*a-.84))
     +.094*upright*sin(PI*a)-.124*flexTip*smooth((a-.69)/.31)
     +soar*(.042*sin(PI*a)+.066*end)-.084*wet*a*a+floatBack-.045*followThrough
     +gesture.lift*sin(a*2.15)+.067*flick*end+.067*settle*a*a*sin(13.4*(s.touchTime||0)-1.9*a)
     -(s.heave||0)*.148*a*a+counter+a*a*waveBack+
     .078*delayed*a+.093*abs(balance)*a+.052*tree*a*sin(phase-3.85*a)*s.drive
     -.14*follow*end-.064*tree*end+.072*tree*a*sin(PI*a)*sin(phase-1.6*a)*s.drive
     -(.073+.052*(s.catchForce||0))*dip*end+.12*(1-cos(hang))*sag+.102*rudder+trailBeat*(.48+.52*a)+.083*hanging*s.drive*end+
     a*(.11*wave+.046*sin(t*2.24-a*4.53)+.093*pulse-.046*stream-.056*wave*a)-.112*low+.042*pivot;
   // Curl the plume around the flank for sleep. The end responds to
   // gusts several frames later than the base.
   const drift=s.gentle?0:(s.ruffSway||0)-.039*a*(s.ruffRate||0);
   const swish=(.075*flick+.036*upright*sin(t*2.7-a*3.9))*a*a+wind*.051*a*a*(1-.46*wet)*sin(3.2*t-4.1*a)+.038*waveBack*a
     -.112*drift*a*a*(1-.71*wet)*(1-tree)*(1-gesture.weight)+.26*drink*smooth(a/.68);
   // At the portrait perch the brush settles beside the shoulder,
   // keeping both ear tufts visible from the front.
   const portrait=s.portrait||s.atHearth?(1-gesture.weight)*upright*smooth(a/.58):0;
   const aside=portrait*(s.atHearth?.5:.221)-(s.album?.cargo&&!s.portrait ? .255 : 0)*smooth(a/.63);
   let point=p(lerp(side+swish+aside+trailTurn+delayedFur.side+.124*a*shake*sin(29*t-a*4)+.065*a*a*(s.bank||0),.33*sin(a*PI*.87),sleep),
     lerp(high-(s.portrait?.192:.102)*portrait+delayedFur.lift+.178*drink*sin(PI*a),.083+.068*sin(a*PI)+.011*sin(t*2.35-a),sleep),
     lerp(rear+.23*drink*a*a,-.237-.238*sin(a*PI*1.37)+.33*a*a,sleep));
   if(a<.48&&followHip)point=add(point,seatBone,.71*followHip*(1-smooth(a/.48)));
   if(wrap){
     const u=smooth(a),w=smooth((a-.56)/.44);
     // Swing around the flank before curling across the chest. Interpolating
     // straight through the torso would bury the brush halfway into the turn.
     const arc=p(flank*(.427*sin(2.03*a)-.262*w+.235*(1-wrap)*u),
       .225+.079*sin(a*PI)+.219*w-.043*gesture.comb*w,
       -.241+.581*u+.081*w+.063*abs(gesture.tip)*w);
     point=mix(point,arc,wrap)
   }
   if(s.valley?.swim){
     // The brush floats just below the neck rather than rising as in
     // a sprint. A wave moves down it, lagging the diagonal paw pair.
     const y=.302+.087*sin(a*PI)-.063*(s.valley.dive||0);
     const wave=s.gentle?0:sin(t*8.6-5.3*a);
     point=p(.12*wave*a+.056*s.bank*a,y+.032*a*wave,-.222-a*1.091)
   }
   if(s.practice)point=s.practice.tail(point,a);
   curve.push(point)
 }
 let previous,transport=x;
 const profile=brushRings(width,rows),normal=[0,0,0],point=[0,0,0];
 for(let j=0;j<=rows;j++){
   const center=curve[j],a=j/rows;
   const f=unit(sub(curve[min(rows,j+1)],curve[max(0,j-1)]));
   const b=unit(cross(f,transport)),h=transport=unit(cross(b,f));
   const fullness=sin(PI*a)**.62;
   const bundle=1-.185*wet*fullness-.216*sleep-.072*soar-.114*wrap-.073*low;
   const radius=scale*bundle*plumeRadius(a)*(.982-.036*fullness);
   const ring=m.n;
   for(let i=0;i<=width;i++){
     const {c,s,tint,spread,u}=profile[j][i];
     for(let k=0;k<3;k++){
       normal[k]=b[k]*c+h[k]*s;
       point[k]=center[k]+normal[k]*(radius*spread)
     }
     m.vertex(point,normal,tint,u,a,M.plume);
     if(i&&previous!==undefined)m.quad(previous+i-1,previous+i,ring+i,ring+i-1)
   }
   previous=ring;
   if(j<rows){
     // Look ahead two rings along the moving brush. Long hairs follow
     // the curve of its crest instead of sticking past it in a straight line.
     const chord=unit(sub(curve[min(rows,j+2)],center));
     // Shear the free ends across the spine. The roots remain secured
     // in their original ring while the longer tufts swing past it.
     const lay=unit(add(mix(f,chord,.79),h,sweepAngles[j]));
     m.joint(bands[j],center,b,h,lay,scale*bundle)
   }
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
// A long, level reach between the active push and the catch. Release the
// rear feet first so there is time to gather before a short landing.
export function leapSpan(t,air){
 // Unfold straight out of the ankle push and hold the profile longer.
 return air*smooth((t-.051)/.216)*smooth((.789-t)/.215)
}
// Shape each diagonal independently. The leading wrist unfolds first
// and the opposite hock gathers under the belly before impact.
export function flightCycle(t,side,air){
 const u=t+.031*side;
 const phase=(a,b,c,d)=>air*smooth((u-a)/(b-a))*smooth((d-u)/(d-c));
 const reach=air*smooth((u-.499)/.26);
 return {
   kick:phase(.003,.149,.302,.686),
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
// A local sound first swivels the closer pinna. The far one folds
// back slightly, then opens towards the same source after a short lag.
export function earResponse(s,side){
 if(s.gentle||!s.heardSide||s.heardAt==null)return 0;
 const t=s.time-s.heardAt;
 if(t<0||t>=.74)return 0;
 const near=side===s.heardSide;
 const age=near?t:t-.105;
 const track=smooth(age/.087)*smooth((.61-age)/.244);
 const spring=sin(28*age)*smooth(age/.09)*smooth((.4-age)/.26);
 return (near?1:.56)*(track+.17*spring)-(near?0:.32*sin(PI*smooth(t/.184)))
}
// Follow a real stop with a pair of short sniffs, then a side glance.
// The eyes lead the turn. Running and player gestures take over smoothly.
const noSniff={dip:0,inhale:0,eye:0,head:0};
export function stopSniff(s){
 if(s.stopAt==null||s.gentle||s.mode!=='walk'||s.bound||s.charging||s.transit||
   s.assembly||s.ascent||s.valley?.swim||s.valley?.raft||s.valley?.climbing||
   s.valley?.swing!=null||s.groom||s.duck||s.scent||s.notice)return noSniff;
 const age=s.time-s.stopAt;
 if(age<=.08||age>=1.22)return noSniff;
 const w=(1-smooth(s.drive))*(1-s.openingPose);
 const side=sin(s.stopAt*4.74)>=0?1:-1;
 const look=t=>side*w*smooth((t-.37)/.26)*smooth((1.12-t)/.37);
 return {dip:w*smooth((age-.08)/.22)*smooth((.72-age)/.31),
   inhale:w*scentPulse(age+.19),eye:look(age),head:look(age-.09)}
}
// Use the same joyful hop as the gesture album, without drawing a card,
// changing the physics body, or blocking the next input.
function celebration(s){
 if(s.cheerAt==null||s.gentle||s.mode!=='walk'||s.groom||s.releasePose||
   s.bound||s.charging||s.assembly||s.duck||s.valley?.raft||s.valley?.swim)return null;
 const t=(s.time-s.cheerAt)/1.2;
 if(t<0||t>=1||s.drive>.92)return null;
 const action=expression({groom:GROOM*(1-t),gesture:{id:'joy',side:1,seated:s.poise}});
 const weight=1-smooth(s.drive/.92);
 for(const key of ['weight','seat','left','right','hop','up','pitch','ears','lids','jaw','lift','sweep','tip','roll'])
   action[key]*=weight;
 return action
}
// Resolve nearby butterflies in Sammy's own coordinates. Smooth weights
// avoid switching abruptly between two insects or across a camera turn.
export function watchWings(s,pose,visitors){
 if(!visitors?.length||s.mode!=='walk'||s.gentle||s.h||s.bound||s.charging||s.transit||s.groom)return null;
 const {x,z,origin}=pose;
 const quiet=(1-smooth(s.drive))*(1-s.openingPose)*(1-smooth(s.crouch));
 const free=quiet*(s.startled?smooth((s.time-s.startled.at-1.42)/.53):1);
 if(free<=0)return null;
 let weight=0,turn=0,rise=0;
 for(const {q} of visitors){
   const dx=q[0]-origin[0],dz=q[2]-origin[2],dy=q[1]-origin[1]-.5;
   const forward=dx*z[0]+dz*z[2],side=dx*x[0]+dz*x[2];
   const r=Math.hypot(dx,dz,dy),w=smooth((3.89-r)/1.9)*smooth((forward+.13)/.84);
   if(!w)continue;
   weight+=w;turn+=w*clamp(Math.atan2(side,forward),-1,1);
   rise+=w*clamp(dy/max(.59,r),-.6,.76)
 }
 if(!weight)return null;
 const k=free/max(1,weight),bearing=turn*k;
 return {eye:bearing,ear:.94*bearing,head:.74*bearing,rise:rise*k}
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
 // Swing through with the fingers drawn in, then reach for the ground.
 // Value and slope vanish at lift-off and on contact.
 const roll=lift*sin(TAU*v);
 return {travel:stride*(contact*.5-u+smooth(v)),lift,pressure,kick,roll,plant:u<contact}
}
// A pad compresses, springs back and settles. Offsetting this same wave
// along the spine keeps the head, ear tips and brush out of lockstep.
export function rebound(age){
 if(age<=0||age>=.47)return 0;
 const u=age/.47;
 return sin(TAU*u)*smooth(u/.18)*(1-smooth((u-.24)/.76))
}
// A pair of short inhalations. The second lift is smaller. Breathe at
// the nose first, then let the whisker fan open with a slight delay.
export function scentPulse(time){
 const t=time%2.54;
 const inhale=(start,duration)=>sin(PI*smooth((t-start)/duration))**2;
 return inhale(.39,.24)+.77*inhale(.62,.27)+.48*inhale(1.46,.32)
}
// Sample the wood beneath this ankle, not beneath the centre of the rib
// cage. Keep the pad's longitudinal station on the original contact plane
// as well as the correct distance from the local, curved centreline.
export function gripOnLimb(s,section,foot,clearance){
 const {center,axis}=section;
 const advance=dot(sub(foot,center),axis);
 const inset=max(0,s.inset-advance*Math.hypot(axis[0],axis[2])*s.tree.span/s.tree.chord);
 const ring=branchSection(s.tree,s.band,inset);
 const offset=sub(foot,ring.center),drift=dot(offset,axis);
 // Remove only the part along the stride. On a bend the cross section
 // is displaced by a few millimetres, even when the ankle stays still.
 const radial=unit(add(offset,axis,-drift));
 const r=ring.radius+clearance;
 const radius=Math.sqrt(max(0,r*r-drift*drift));
 const normal=unit(add(radial,ring.axis,-dot(radial,ring.axis)));
 return {point:add(add(ring.center,axis,drift),radial,radius),normal}
}
// Sample each paw at its own height. A loaded pad keeps its lateral
// coordinate in the cross-section of the wood as the body crosses a
// bend. The contact normal includes both taper and the stem's lean.
function gripOnTrunk(s,pose,root,hold,clearance){
 const {origin,y}=pose;
 const h=hold[1]-root[1],tangent=unit(cross(U,y));
 const across=dot(sub(hold,origin),tangent);
 if(s.ascent){
   // The old oak's lookout follows the *outside* of the climbing route.
   const ledge=lookout(homeTree,clamp(h,0,12));
   const slope=sub(lookout(homeTree,clamp(h+.03,0,12)),lookout(homeTree,clamp(h-.03,0,12)));
   const normal=unit(add(homeTree.right,U,-dot(slope,homeTree.right)/.06));
   return {point:add(add(ledge,tangent,across),homeTree.right,clearance),normal}
 }
 const wood=s.tree,axis=trunkAt(wood,h,root),radius=trunkWidth(h);
 const a=clamp(across/(radius+clearance),-.88,.88);
 const radial=unit(add(times(y,Math.sqrt(1-a*a)),tangent,a));
 const slope=sub(trunkAt(wood,h+.03,root),trunkAt(wood,h-.03,root));
 const rise=dot(slope,radial)+trunkWidth(h+.03)-trunkWidth(h-.03);
 const normal=unit(add(radial,U,-rise/.06));
 return {point:add(axis,radial,radius+clearance),normal}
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
// Store the pigment on the undeformed hide. Re-evaluating the chest
// boundary from a stretched spine made it drift across the coat mid-leap.
const jacket=[
 [-.239,.01,.018,0],[-.214,.099,.098,0],[-.159,.166,.177,0],[-.08,.207,.215,0],
 [0,.216,.224,0],[0,.2,.207,.18],[0,.173,.185,.39],
 [0,.167,.172,.6],[0,.176,.182,.81],[0,.17,.171,1],
 [.08,.143,.152,1],[.125,.109,.124,1],[.162,.058,.071,1],[.176,.015,.021,1]
].map(([end,w,d,u])=>({end,w,d,u,bend:sin(PI*u)**2,rest:end+.394*u}));
function stain(q,h,tint=1){
 const saddle=smooth((h-.32)*1.71)*smooth((q+.22)*5);
 const chest=smooth((-h-.248+.047*sin(q*22))*5.16)*smooth((q+.214)*6.5);
 const sun=1.066-.247*saddle+.063*sin(17*q+2*h);
 const autumn=smooth((h+.29)*4)*(1-saddle)*smooth((q+.23)*6);
 return times(mix(times(mix(copper,fox,.461*autumn),sun),rgb(cream),chest),tint)
}
const guardRows=new Map();
function guardRow(width){
 if(guardRows.has(width))return guardRows.get(width);
 const row=Array.from({length:width+1},(_,i)=>{
   const a=TAU*i/width,h=sin(a);
   return {c:cos(a),h,shades:jacket.map(r=>stain(r.rest,h))}
 });
 guardRows.set(width,row);return row
}
let flank;
function guides(){
 if(flank)return flank;
 const r=random(683);
 return flank=Array.from({length:1260},(_,i)=>{
   const j=1+Math.floor(r()*11),v=r(),angle=r()*TAU;
   const c=cos(angle),h=sin(angle),guard=i%6===0;
   const ridge=sin(9*angle+.71*(v+j)+.42*cos(4*angle));
   const length=(.012+r()*.026+(guard?.017:0))*(1-.26*smooth((-h-.6)*3))*(1+.14*ridge);
   const comb=.174*ridge+.114*cos(4*angle-.65*j);
   const rise=.086+r()*.137,tint=.734+.412*r()+(guard?.158:0)+.064*ridge;
   const lo=jacket[j],hi=jacket[j+1];
   const shade=stain(lerp(lo.rest,hi.rest,v),h+comb*.54,tint);
   const bend=sin(PI*lerp(lo.u,hi.u,v))**2;
   return {j,v,c,h,guard,length,comb,rise,shade,bend}
 })
}
function normalise(v){
 const length=1/(Math.sqrt(dot(v,v))||1);
 for(let i=0;i<3;i++)v[i]*=length
}
function mantle(m,a,b,x,up,f,scale,detail,arch,inhale,belly,lengthen,flow,wet){
 const span=distance(a,b)/scale;
 const sections=jacket.map(({end,w,d,u})=>{
   const q=end+span*u,chest=smooth((q+.06)/.32);
   const waist=smooth((q+.14)/.28)*smooth((span-q)/(span*.53));
   return [q,w*(1+chest*inhale+waist*belly*.58-.072*waist*lengthen),
     d*(1+chest*inhale*.73+waist*belly-.105*waist*lengthen)]
 });
 const width=detail?28:20,row=guardRow(width);
 // Keep one set of scratch vectors per pose. A detailed flank has 1,260
 // locks and rebuilding each root, tip and basis with fresh arrays can
 // otherwise trigger collections in the middle of a stride.
 const root=[0,0,0],n=[0,0,0],dir=[0,0,0],across=[0,0,0],tip=[0,0,0],bend=[0,0,0];
 const frame=(out,u,v,w)=>{
   for(let i=0;i<3;i++)out[i]=x[i]*u+up[i]*v+f[i]*w
 };
 const anchor=(w,d,q,c,h,lean,bend)=>{
   frame(root,w*c,h*d+arch*bend,q);
   for(let i=0;i<3;i++)root[i]=a[i]+scale*root[i];
   frame(n,c,h,lean);normalise(n)
 };
 m.grid(width,sections.length-1,((u,v,i,j)=>{
   const [q,w,d]=sections[j],{c,h,shades}=row[i];
   const p=sections[max(0,j-1)],next=sections[min(sections.length-1,j+1)];
   const lean=((p[1]-next[1])*c*c+(p[2]-next[2])*h*h)/(next[0]-p[0]);
   anchor(w,d,q,c,h,lean,jacket[j].bend);
   m.vertex(root,n,shades[j],u,v,M.fur)
 }));
 const locks=guides(),count=detail?locks.length:539;
 // The live renderer deforms the same immutable guides in the vertex
 // shader. CPU rendering and the sprite baker retain the reference below.
 if(m.mantle)return m.mantle(locks,count,detail,sections,a,x,up,f,scale,arch,flow,wet);
 for(let i=0;i<count;i++){
   const {j,v,c,h,guard,length,rise,shade,comb}=locks[i],lo=sections[j],hi=sections[j+1];
   const q=lerp(lo[0],hi[0],v),w=lerp(lo[1],hi[1],v),d=lerp(lo[2],hi[2],v);
   const dw=(lo[1]-hi[1])*c,dh=(lo[2]-hi[2])*h;
   anchor(w,d,q,c,h,(dw*c+dh*h)/(hi[0]-lo[0]),locks[i].bend);
   frame(dir,dw,dh-.016,lo[0]-hi[0]);normalise(dir);
   across[0]=dir[1]*n[2]-dir[2]*n[1];
   across[1]=dir[2]*n[0]-dir[0]*n[2];
   across[2]=dir[0]*n[1]-dir[1]*n[0];
   normalise(across);
   // Lay the hairs down from the shoulders back. Only the free end
   // bends. The roots stay on the deforming skin, even when soaked.
   const fan=flow*(.76+.24*h);
   const len=length*scale*(1+.18*fan-.19*wet);
   const lift=(rise+.07)*(1-.65*fan-.26*wet)*len,curve=(.149-.064*fan-.071*wet)*len;
   for(let k=0;k<3;k++){
     tip[k]=root[k]+dir[k]*len+n[k]*lift+across[k]*(len*comb);
     if(guard)tip[k]+=n[k]*.0018*(1-wet)*(1-fan)*scale;
     if(guard&&detail)bend[k]=lerp(root[k],tip[k],.45)+n[k]*curve
   }
   lock(m,root,bend,tip,across,n,shade,(guard?.0061:.00106)*scale,guard&&detail,guard)
 }
}
// Bind the face by horizontal sections, from the crown to the chin.
// Each row holds the landmark height in the reference, the half-width,
// front and rear depths and the depth of the cheekbone. The muzzle is
// rounded separately, leaving room for the mouth, nose and eyelids.
const skulls=new Map();
const profile=[
 [275,.006,.006,-.024,-.009],[285,.055,.048,-.062,-.01],
 [312,.102,.088,-.106,-.011],[353,.135,.123,-.134,-.008],
 [404,.156,.151,-.151,-.006],[442,.163,.16,-.16,-.006],
 [470,.166,.163,-.167,-.005],[498,.167,.169,-.17,-.003],
 [515,.168,.175,-.171,-.002],[538,.17,.185,-.171,0],
 [558,.174,.199,-.169,.002],[579,.18,.217,-.165,.006],
 [599,.186,.23,-.162,.009],[621,.191,.236,-.157,.014],
 [648,.192,.237,-.153,.019],[669,.189,.236,-.146,.022],
 [692,.183,.231,-.14,.026],[712,.172,.223,-.13,.031],
 [731,.157,.218,-.112,.037],[753,.133,.201,-.091,.045],
 [771,.102,.177,-.06,.054],[788,.065,.141,-.02,.067],
 [799,.036,.112,.033,.077],[804,.003,.079,.069,.073]
];
function surface(j,a){
 const [row,w,front,back,mid]=profile[j],q=cos(a),x=w*sin(a);
 const cheek=smooth((row-520)/102)*smooth((803-row)/65);
 const ridge=smooth((row-534)/64)*smooth((636-row)/39);
 const bridge=Math.exp(-((x/.046)**2));
 // Feather the temple into the brow so the far eye sits within the
 // silhouette, even in a three-quarter view.
 const brow=.018*Math.exp(-(((abs(x)-.094)/.06)**2+((row-451)/56)**2));
 const hollow=.013*Math.exp(-(((abs(x)-.108)/.057)**4+((row-518)/54)**4));
 // Paired muzzle pads meet below the nose. The space in between leaves
 // room for the philtrum and the upper lip to move during a sniff.
 const muzzle=.021*Math.exp(-(((abs(x)-.037)/.036)**2+((row-661)/41)**2));
 const lip=.008*Math.exp(-(((abs(x)-.032)/.043)**2+((row-711)/11)**2));
 const z=mid+(q>0?front-mid:mid-back)*q+max(0,q)*(brow-hollow-
    .014*ridge*(1-bridge)+.02*cheek*Math.exp(-(((abs(x)-.087)/.046)**2))+muzzle-lip);
 return [x,(548-row)/1530+.015*smooth((row-685)/119),z]
}
function skull(detail){
 if(skulls.has(detail))return skulls.get(detail);
 const m=new Mesh(detail?9400:4560),r=random(924);
 const width=detail?56:36,last=profile.length-1;
 const normal=(j,a)=>unit(cross(sub(surface(min(last,j+1),a),surface(max(0,j-1),a)),
   sub(surface(j,a+.012),surface(j,a-.012))));
 // UVs wrap around the cheek. The reverse side takes the pigment and
 // grain of the temple. Both sides meet at the center of the forehead.
 m.grid(width,last,(u,v,i,j)=>{
   const a=TAU*u,[row]=profile[j],p=surface(j,a),n=normal(j,a);
   const phi=Math.acos(cos(a)),back=smooth((phi-1.83)/1.31);
   const cap=417+91*smooth((543-row)/151)+77*smooth((364-row)/52)+93*smooth((row-686)/116);
   const low=351+81*smooth((row-320)/480);
   const proj=635+1530*(.556*p[2]-.831*abs(p[0]))-8*sin(2*phi);
   const temple=max(cap,proj)+max(0,cap-proj)*.13;
   // Follow the pale pads below the eyes. Sample the plain cheek just
   // in front of the whisker follicles. The mouth and bristles are
   // articulated separately, so a second painted smile must not show.
   // The reference is a three-quarter view. Past the cheekbone the
   // projection flattens out. Re-wrap the nap over the temple by arc
   // distance so a side view never stretches one column across the skull.
   const templeWrap=smooth((phi-1.08)/.84)*smooth((row-322)/139);
   const azimuth=439+68*sin((phi-1.6)*2.34)+.11*(row-501);
   const plane=lerp(lerp(temple,azimuth,templeWrap),541+145*back,back);
   // Keep the entire crown on copper fur, clear of the backlit tips
   // and the outside silhouette in the photograph.
   const forehead=row+64*(1-smooth((row-275)/169));
   const ty=lerp(min(forehead+8*sin(phi*4)*smooth((row-534)/64)
     -23*templeWrap*sin(3*phi+row*.007),778),low,back);
   // Stay on the copper side of the photographed ear's dark hollow.
   const tx=plane+smooth((506-ty)/87)*smooth((550-plane)/84)*82;
   const jaw=smooth((row-675)/112);
   const mask=smooth((row-490)/52)*smooth((621-row)/65)*smooth((phi-.51)/.37)*(1-back);
   const brow=smooth((row-375)/58)*smooth((474-row)/43)*smooth((phi-.4)/.59)*(1-back);
   // A narrow warm blaze above the nose widens across the forelock.
   // Darker temples and pale eye rings frame the eyes without drawing
   // anything on the moving lids or the wet cornea.
   const blaze=smooth((.5-phi+.062*sin(row*.05))/.44)*smooth((596-row)/97);
   const pale=jaw+.48*blaze+.82*brow;
   m.vertex(p,n,times([1.019,.946+.115*pale,.905+.194*pale],
     .985-.063*back+.046*jaw-.148*mask+.113*brow+.088*blaze),tx,ty,M.cheek)
 });
 // Grow separate tapered guard hairs along the skull. Leave the lids
 // and the muzzle free of long hairs, even on the low detail rig.
 for(let k=0;k<(detail?2080:963);k++){
   const j=Math.floor(r()*(last-1)),row=profile[j][0];
   const a=TAU*r(),sn=sin(a),cs=cos(a);
   if(cs>.33&&row>410&&row<577)continue;
   const o=mix(surface(j,a),surface(j+1,a),r()),n=normal(j,a);
   const bib=smooth((row-546+16*sin(6*a)+11*cos(13*a))/88)*smooth((cs+.41)/.99);
   const side=abs(sn),fan=side*smooth((row-530)/142);
   const crown=smooth((465-row)/152);
   const comb=.13*sin(8*a+.045*row)+.074*sin(21*a-.021*row);
   const dir=unit([sn*(.17+.28*fan)+comb,clamp((519-row)/124,-.63,.67)-.26*side,-.91+.26*fan]);
   const l=(.006+.012*r())*(.94+.28*fan)*(.47+.53*smooth((1-cs)*2.4)+.28*crown);
   const tint=mix(times(k%3?fox:copper,.83+.17*sin(14*a+.031*row)),rgb(cream),bib);
   const end=add(add(o,n,l*(.138+.25*r()+.12*crown+.18*fan)),dir,l);
   const w=.00037+.00042*r(),tuft=k%2===0;
   const axis=unit(add(cross(n,dir),n,.43*sin(78*a)));
   lock(m,o,null,end,axis,n,times(tint,.72+.577*r()),tuft?.0046:w,false,tuft)
 }
 // Fan cheek fur sideways from the pads, with a much shorter and
 // lighter nap under the chin. Keep a clean edge along each eyelid.
 for(const side of [-1,1])for(let i=0;i<(detail?290:128);i++){
   const j=11+Math.floor(r()*11),a=side*(.16+1.26*r());
   const o=mix(surface(j,a),surface(j+1,a),r()),n=normal(j,a);
   const length=(.008+.021*r())*(1-.34*smooth((j-16)/3)),h=.09+.31*r()+.34*smooth((j-14)/4);
   const along=unit([side*cos(a),-h,-abs(sin(a))]);
   const tip=add(add(o,along,length),n,.0019+.0051*r()+.0036*smooth((j-16)/4)+.004*abs(sin(a)));
   const c=mix(fox,rgb(cream),smooth((j-10.2+sin(a*8)*.69)/3.2));
   const axis=unit(add(cross(n,along),n,.31*cos(a*8)));
   lock(m,o,null,tip,axis,n,times(c,.75+.492*r()),i%2?.00055:.0047,false,i%2===0)
 }
 // The fine orbital hairs turn rigidly with the skull. Only the lids,
 // pupils and highlights need to be rebuilt during a glance. Sammy's
 // local forward axis is reflected, hence the reversed cross products.
 const rim=random(837),count=detail?124:52;
 for(const j of [-1,1]){
   const gaze=unit([j*.65,.049,.758]);
   const across=unit(cross(U,gaze)),vertical=cross(gaze,across);
   const socket=[j*.11,.023,.137];
   const orb=(x,y,d)=>add(socket,axes(across,vertical,gaze,j*x,y,d));
   for(let k=0;k<count;k++){
     const a=TAU*(k+rim())/count,dx=cos(a),dy=sin(a);
     const q=orb(.052*dx,.046*dy+.003*dx,-.002);
     const tip=orb(.058*dx+.006,.051*dy+.003*dx+.003*rim(),-.004);
     const c=mix(rgb(0xffebcc),rgb(0xab4418),rim()*(.53-.26*dy));
     lock(m,q,null,tip,axes(across,vertical,gaze,-j*dy,dx,0),gaze,c,.00137,false)
   }
 }
 skulls.set(detail,finishPatch(m));return m
}
// Give the ear one continuous silhouette. The rolled edge stands proud
// of the dark concha. Beyond it the two sides meet in a swept brush.
// The listening pose rotates this local frame, including every fibre.
const ears=new Map();
function pinna(detail,side){
 const key=detail?side:2*side;
 if(ears.has(key))return ears.get(key);
 const m=new Mesh(detail?2470:950),r=random(side>0?342:734);
 function shell(a,v){
   const q=cos(a),f=sin(a),span=sin(PI*v)**.58;
   const tip=smooth((v-.52)/.48),bow=sin(PI*v);
   const w=.078*span*(1-.48*v)+.001;
   const x=.009*bow+.008*tip-.007*sin(TAU*v)+q*w;
   const face=smooth((f-.25)/.74);
   const cup=face*smooth(v/.33)*smooth((.847-v)/.35);
   const z=w*(.87*f-.99*cup)+.014*bow-.038*tip;
   const y=.282*v;
   const n=unit([q*(1-2.27*cup),.56*(2*v-1)+.26*tip*f,f]);
   const shade=.883-.527*cup-.125*(1-smooth(v/.53))+.261*abs(q)+.083*tip;
   return {p:[x,y,z],n,c:times(copper,shade)}
 }
 m.grid(detail?28:20,detail?19:14,(u,v)=>{
   const {p,n,c}=shell(TAU*u,v);
   // U from four to five selects the curled, peach-coloured inner
   // ear. Keep the fine grain fixed to the cup when the ears turn.
   m.vertex(p,n,c,4+u,v,M.fur)
 });
 for(let i=0;i<(detail?182:75);i++){
   const a=i%2?TAU*r():.31+2.53*r(),v=.065+r()*.641;
   const {p,n,c}=shell(a,v),len=.024+.078*r();
   const tip=shell(a+.068*sin(4*a),v+len).p;
   const end=add(tip,n,.002+.005*r());
   const tuft=i%3===0,edge=smooth((abs(cos(a))-.24)/.54);
   const rim=mix(c,wheat,edge*smooth(sin(a)*3)*(.35+.26*tuft));
   lock(m,p,null,end,[sin(a),0,-cos(a)],n,times(rim,.874+.34*r()+.117*edge),tuft?.006:.00118,false,tuft)
 }
 // Comb the tips backwards in a shallow arc, with an uneven, soft edge.
 const count=detail?191:131;
 for(let i=0;i<count;i++){
   const a=TAU*r(),v=.465+.217*r(),{p,n}=shell(a,v);
   // Unequal plumes taper into several slightly separated pencils.
   // A short bronze fringe surrounds the darker, longer central tuft.
   const fan=(r()-.5)*.038;
   const lockWave=sin(a*5+.82*side);
   const sweep=.034*cos(a)+fan+.007*lockWave;
   const length=.299+.028*r()-.039*smooth(abs(sweep)*16)-.004*abs(sin(a))+.01*lockWave;
   // The two ear crests sweep back, away from their respective rims.
   const flare=smooth((length-.268)/.078);
   const end=[.005+sweep+.019*flare,length,-.039+.024*sin(a)-.014*r()-.059*flare];
   const bow=[.019*cos(a)-.011,.007,.018+.011*r()];
   const autumn=mix(fox,umber,flare*.81);
   const c=mix(times(autumn,.642+.418*r()+.15*lockWave),wheat,(i%7===0?.52:.32)*(1-.68*flare));
   const tuft=i%3===0,wisp=.00079+.00109*r(),half=tuft?.0064:wisp;
   if(!detail){lock(m,p,null,end,X,n,c,half,false,tuft);continue}
   // Three sections carry the soft arc up beyond the dark inner cup.
   // The free tip gets more sky light as it turns away from the head.
   const k=m.n;
   for(const u of [0,.38,.72]){
     const point=add(mix(p,end,u),bow,4*u*(1-u));
     const normal=unit(add(n,U,.59*u)),w=half*(1-.79*u);
     for(const side of [-1,1])m.vertex(add(point,X,w*side),normal,
       times(c,.78+.39*u),tuft?2.5+.5*side*(1-.79*u):.5+.5*side,u,M.hair)
   }
   m.vertex(end,unit(add(n,U,.84)),times(c,1.22),tuft?2.5:.5,1,M.hair);
   m.quad(k,k+1,k+3,k+2);m.quad(k+2,k+3,k+5,k+4);m.tri(k+4,k+5,k+6)
 }
 ears.set(key,finishPatch(m));return m
}
// Local forearm nap follows the elbow–wrist axis, including rotations
// during grooming. Scale the length with the joint distance, not the width.
const sleeves=new Map();
function sleeve(front,detail){
 const upper=front==='upper';
 const key=(upper?4:2*Number(front))+Number(detail);
 if(sleeves.has(key))return sleeves.get(key);
 const count=upper?(detail?302:160):(detail?261:112),r=random(882+key),mesh=new Mesh(3*count);
 const radius=upper?.086:front?.06:.048;
 for(let i=0;i<count;i++){
   const a=TAU*r(),u=.02+.89*r(),n=[cos(a),sin(a),0];
   const w=upper?(u<.28?lerp(.073,radius,u/.28):lerp(radius,.066,(u-.28)/.72)):
     u<.38?radius*(front?1:.85+.15*u/.38):lerp(radius,.036,(u-.38)/.62);
   const tangent=cross(n,Z),q=add(times(n,w),Z,u);
   const guard=i%3===0,lap=.008*sin(6*a+u*4.8)+.007*(r()-.5);
   const end=add(add(add(q,n,(upper?.002:.0015)+.006*r()+(guard?.0028:0)),Z,.027+.07*r()+(guard?.021:0)),tangent,lap);
   const c=times(copper,.816-.061*u+.153*sin(a*7-u*3)+.069*cos(a*19-u*2)+(guard?.26:0));
   const width=guard?unit(add(tangent,n,.74*cos(9*a))):tangent;
   lock(mesh,q,null,end,width,n,times(i&&i%4?mix(c,fox,.25):c,.796+.421*r()),guard?.0073:.00092,false,guard)
 }
 sleeves.set(key,finishPatch(mesh));
 return mesh
}
// Each body part has a fixed groom. Bend the whole patch together with
// its limb, preserving the placement of the roots on a flexing haunch.
const combs=new Map();
function combMap(part,base,count,rx,ry,rz,length,cut=1,bibWidth=0){
 const id=part+count;
 if(combs.has(id))return combs.get(id);
 const r=random(count*987),m=new Mesh(count*3+(bibWidth?(bibWidth+1)*13:0));
 const flow=base===cream||base===0xf1d6b3?.39:.71;
 for(let j=0;j<count;j++){
   const a=TAU*r(),b=1.97*(r()-.41);
   const ox=cos(a)*cos(b),oy=sin(b),oz=sin(a)*cos(b);
   if(oy<-.68)continue;
   const len=length*(.28+.58*r()),tint=.732+.476*r();
   if(oz>cut)continue;
   const n=[ox,oy,oz],q=[rx*ox,ry*oy,rz*oz],w=unit(cross(n,Z));
   const nap=sin(a*7+oy*3.1);
   const tip=add(add(add(q,n,len*(.32+.09*nap)),Z,-len*flow),U,-(1.35-flow)*len);
   tip[0]+=len*(.21*nap+(bibWidth?.37:.16)*ox);
   const shade=bibWidth?mix(rgb(cream),wheat,.16-.125*nap):j>3?mix(rgb(base),fox,.32+.18*nap):rgb(base);
   const pigment=times(shade,tint*(.989+.114*oy-.066*oz));
   const tuft=j%2===1;
   lock(m,q,null,tip,w,n,pigment,tuft?.0048:part==='ruff'?.00072:.00087,false,tuft)
 }
 // The cream bib and its fur already share the same transform. Its
 // centre sits 16 mm above the ruff's origin, including during a sip.
 if(bibWidth)m.grid(bibWidth,12,(u,v)=>{
   const a=TAU*u,h=sin(a),c=cos(a),recess=sin(PI*v)**.47;
   const pt=[c*.138*recess,(v-.548)*.36+.016,h*.119*recess];
   const n=unit([c,2*v-1,h]),tint=1.126-.308*v+.021*h;
   const pale=smooth((h+.41+.083*sin(14*v+3*c))*1.81);
   m.vertex(pt,n,times(mix([.773,.46,.248],[1.032,1.077,1.136],pale),tint),677+79*c+7*sin(6*v+4*c),961-133*v,M.coat)
 });
 combs.set(id,finishPatch(m));return m
}
// Bend the elbow in the sagittal plane, away from the ribs. During
// recovery the wrist can get very close to the shoulder. Preserve the
// two segment lengths by increasing the bend instead of shrinking the
// upper arm. A rounded lower limit avoids a snap at full extension.
function elbowArc(root,foot,lateral,side,size){
 const arm=sub(foot,root),axis=unit(arm);
 const out=add(lateral,axis,-dot(axis,lateral));
 const bend=unit(add(cross(axis,lateral),out,.31*side));
 const spare=.295**2-dot(arm,arm)/(size*size);
 const radius=.5*size*Math.sqrt(.5*(spare+Math.sqrt(spare*spare+.000052))+.00057);
 return add(mix(root,foot,.47),bend,radius)
}
// A continuous sleeve over the shoulder, elbow and wrist. Use two
// short fillets around the elbow so the fur flows through the joint
// even when the paw folds back towards the chest.
function foreleg(m,root,knee,foot,scale,detail,rest,lateral,reach){
 const up=mix(knee,root,.31),down=mix(knee,foot,.33);
 const fillet=t=>mix(mix(up,knee,t),mix(knee,down,t),t);
 const path=[mix(root,knee,-.16),root,mix(root,knee,.28),mix(root,knee,.52),
    up,fillet(.25),fillet(.5),fillet(.75),down,mix(knee,foot,.59),mix(knee,foot,.88),foot];
 const widths=[.034,.073,.086,.081,.073,.069,.066,.064,.061,.055,.041,.035];
 m.tube(path,widths.map((w,i)=>w*scale*(.92+.016*rest-.115*reach*smooth(i/8))),i=>times(copper,.887+.058*sin(i*.58)),M.fur,detail?14:10);
 const axis=sub(knee,root),across=unit(cross(lateral,axis));
 // The coat extends right to the elbow, with its length driven by
 // the current shoulder-to-elbow distance just like the lower sleeve.
 const width=.92+.016*rest-.072*reach;
 m.joint(sleeve('upper',detail),root,times(across,width),
   times(unit(cross(axis,across)),width),times(axis,1/scale),scale)
}
// Two flat, bevelled strips hug the moving torso. Follow the surface
// tangent around the shoulder so the trim stays parallel on both bends.
function harness(m,center,x,back,spine,size,detail,fit){
 const bands=detail?40:28;
 for(const side of [-1,1]){
   const section=angle=>{
     const a=cos(angle),b=sin(angle),rise=side*.128;
     const normal=add(times(x,a),back,b);
     const tangent=unit(axes(x,back,spine,-.186*b,.196*a,-rise*b));
     const across=unit(cross(normal,tangent));
     const layer=.012*smooth((abs(b)-.81)/.19)*(side>0?1:0);
     const shoulder=smooth((side*a-.51)/.49);
     const mid=add(center,axes(x,back,spine,a*(.189+layer-.01*shoulder-.011*fit),b*(.2+layer-.028*fit),rise*a),size);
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
   for(const angle of side>0?[-.5*PI+.468]:[.5*PI+.42,-.5*PI+.44]){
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
function satchel(m,bag,flap,stud,x,back,spine,size,open=0){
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
 const lid=p=>{
   if(!open)return p;
   const hinge=point(bag,-.016,.1,0),d=sub(p,hinge);
   const a=open*1.6,u=dot(d,x),v=dot(d,back);
   return add(add(p,x,(cos(a)-1)*u-sin(a)*v),back,sin(a)*u+(cos(a)-1)*v)
 };
 if(open)m.ell(point(bag,.007,.097,0),[.041,.009,.093],0x2a1005,M.leather,11,x,back,spine);
 const lip=(u,t)=>{
   const edge=u*2-1;
   return lid(point(flap,-.052+.083*smooth(t*2.5),.059-.12*t+.022*edge**4*t,.109*edge))
 };
 m.grid(12,7,(u,v)=>{
   const n=unit(add(x,back,2.4*(1-smooth(v*2.8))));
   m.vertex(lip(u,v),n,0x69311b,u,v-1,M.leather)
 });
 const welt=Array.from({length:13},(_,i)=>lip(i/12,1));
 m.tube(welt,welt.map(()=>.0036*size),0x71381d,M.leather,5);
 stud=lid(stud);
 const tab=[point(bag,.052,-.103,0),point(bag,.064,-.067,0),point(bag,.07,-.034,0),stud];
 m.tube(tab,[.009*size,.012*size,.013*size,.012*size],0x471909,M.leather,7);
 m.ell(stud,[.009*size,.015*size,.015*size],0xbb803f,M.gold,10,x,back,spine);
 const buckle=[[-.016,-.016],[-.016,.016],[.016,.016],[.016,-.016],[-.016,-.016]]
   .map(([u,v])=>point(bag,.069,-.064+v,u));
 m.tube(buckle,buckle.map(()=>.0036*size),0xb97e30,M.gold,6)
}
function wetCoat(s){
 return max(s.damp||0,s.valley?.wet||0)
}
function shakeAge(s){
 return s.valley?.shake>0?1-s.valley.shake:s.time-(s.shakeAt??-10)
}
function shakeWeight(s){
 const age=shakeAge(s);
 return smooth(age/.137)*smooth((.83-age)/.359)*(s.gentle?.34:1)
}
// A trail of beads travels over the changing cross sections of the
// brush. During a shake the damp outer tufts release the droplets in
// order along the moving spine. Keep a single batch for the whole coat.
function beads(m,s,path,head,hx,hy,hz,size,detail){
 const {shake,swim,dive,wet}=s.valley;
 if(wet<.04&&!shake||dive>.2)return;
 const count=detail?16:9;
 const age=shakeAge(s);
 for(let i=0;i<count;i++){
   const j=i%2?1:-1;
   const a=(i*.618034+.395)%1;
   const delay=.049+a*.411,dt=age-delay;
   const airborne=!s.gentle&&shake>0&&dt>0;
   if(airborne&&dt>.53)continue;
   const w=airborne?smooth((.53-dt)/.23):wet;
   const r=size*(.005+.0046*abs(sin(i*1.98)))*smooth(w*2.6);
   // Sample three of every four roots from the transported brush.
   let p;
   if(i%4){
     const k=6+Math.floor(a*13);
     const f=unit(sub(path[k+1],path[k-1])),b=unit(cross(f,hx)),up=cross(b,f);
     const u=k/(path.length-1);
     const angle=1.48*j+.71*cos(i*4.3)-.35*sin(.75*s.time+i);
     const n=add(times(up,sin(angle)),b,cos(angle));
     p=add(path[k],n,plumeRadius(u)*size*(.91-.17*wet))
   }else{
     // Two beads under each soft cheek, below the moving eye line.
     p=add(head,axes(hx,hy,hz,i%8?.184:-.184,-.097+.024*a,.067+.067*a),size)
   }
   if(airborne){
     const v=add(times(hx,(1.55+.87*a)*j),U,1.02+a*.91);
     p=add(add(p,v,dt*size),U,-4.91*size*dt*dt)
   }else if(!swim&&!s.gentle){
     const trail=(s.time*.79+i*.438)%1;
     p=add(p,U,-size*(.013*trail+.24*smooth((trail-.85)/.15)**2))
   }
   // Round sky reflection at the crown, narrow refracted pool light
   // below. Six sides across is enough for the few pixels of a bead.
   const k=m.n;
   m.vertex(add(p,U,r*1.26),U,0xf4ffff,0,0,M.gloss);
   m.vertex(add(p,U,-r*(airborne?1.11:1.68)),times(U,-1),0x88dde8,0,0,M.gloss);
   for(let row=0;row<2;row++)for(let q=0;q<6;q++){
     const angle=q*PI/3;
     const n=[sin(angle),row?-.36:.52,cos(angle)];
     m.vertex(add(p,n,r*(row?1:.79)),unit(n),row?0x477786:0xc2e0e9,0,0,M.gloss)
   }
   for(let q=0;q<6;q++){
     const a=k+2+q,b=k+2+(q+1)%6;
     m.tri(k,a,b);m.quad(a,a+6,b+6,b);m.tri(k+1,b+6,a+6)
   }
 }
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
// A single column has the same outline over all rows of the eye and lids.
// The blink changes only the heights of the two lid margins.
const eyes=new Map();
function eyeGrid(detail){
 if(eyes.has(detail))return eyes.get(detail);
 const nx=detail?22:14,ny=detail?12:8;
 const columns=Array.from({length:nx+1},(_,i)=>{
   const angle=i/nx*PI,q=-cos(angle),curve=sin(angle);
   const a=.041*q;
   return {a,q,curve,base:-.007+.003*q-.009*curve,cap:.0165-.0125*(a/.044)**2}
 });
 const tints=Array.from({length:ny+1},(_,j)=>{
   const h=j/ny,rim=.643+.416*sin(h*PI)**.57;
   return times([1+.21*(1-h),.974+.106*(1-h),.927+.188*h],rim)
 });
 // Only the free margins move. Cache texture locations, pigmentation
 // and the little roll in the skin between them and the socket.
 const lids=[false,true].map(top=>{
   const rows=Array.from({length:5},(_,r)=>{
     const v=r/4,shade=lerp(top?.381:.519,1.015,smooth(v*3.1));
     const tone=times([1,.98,.962],shade);
     const nodes=columns.map(({q,curve,a})=>({
       x:a*(1+.43*v),h:(top?.076:-.046)*curve-.007+.003*q,
       tx:594-q*(74+34*v),ty:518-12*q+(top?-1:1)*curve*(top?57+41*v:46+21*v)
     }));
     return {tone,nodes,t:v*(.37+.63*v),rise:.0034*sin(v*PI)}
   });
   return {top,rows}
 });
 const grid={nx,ny,columns,tints,lids};
 eyes.set(detail,grid);
 return grid
}
export function sammy(m,s,pose,detail=true,shade=null,visitors=null,wetHead=null){
 const {origin,x,y,z,tree,air,angle,load,arcTime,pivot}=pose;
 const size=pose.scale||1;
 const {time:t,gait}=s;
 const valley=s.valley,swim=valley?.swim,paddle=t*8.6;
 const diving=valley?.dive||0;
 const grasp=valley?.swing!=null;
 const pendulum=grasp?sin((valley.swing-.5)*PI):0;
 const drive=swim||grasp?0:s.mode==='walk'?lerp(s.drive,smooth(s.drive),.55):s.drive;
 // These secondary actions never seize the controls or advance the gesture deck.
 const script=s.atHearth&&!s.groom&&!s.roomTarget&&s.drive<.04?carePose(s):null;
 const sip=pose.sip||drinkPose(s),drink=sip?.move||0,lower=sip?.lower||0,lap=sip?.lap||0,swallow=sip?.swallow||0;
 const flickWater=sip?.shake||0;
 const action=celebration(s)||expression(script||s),engaged=max(action.weight,drink);
 const g=sip?{...action,jaw:.023*lap,lids:.19*lower+.49*swallow+.41*abs(flickWater),
   ears:-.037*lower+.023*swallow-.047*abs(flickWater),bristle:.004*lap+.009*flickWater}:action;
 const rotating=s.portrait&&!s.gentle&&!s.closeUp?(s.turnWeight||0)*(1-engaged):0;
 const weightShift=rotating?rotating*sin(6*s.turntable):0;
 const pillow=s.atHearth?(s.pillow||0):0;
 const shake=s.mode==='nest'?0:shakeWeight(s);
 const ripple=(lag=0)=>shake*sin(shakeAge(s)*29-lag);
 const listen=watchWings(s,pose,visitors)||listenTo(s);
 const stop=stopSniff(s);
 const explore=(1-engaged)*(1-air)*(1-tree)*(1-shake)*(1-min(1,abs(listen.head)*2));
 const skyward=(listen.rise||0)*(1-engaged);
 const toward=listen.head*(1-engaged);
 const cleaning=(s.idleGroom||0)*(1-engaged),sleep=s.sleep||0;
 const alertness=s.sniffing*(1-cleaning)*(1-s.openingPose);
 const dit=1-smooth(abs(s.listen-.435)/.18);
 const flinch=sin((.68-s.listen)*16)*dit;
 // On an eight-metre descent Sammy catches the lip first and tucks in
 // the hips. Interpolate through contact, including the last airborne frames.
 const snag=s.impact?(s.arrivalDrop===2?1-smooth((SETTLE-s.impact-.032)/.288):0):
   s.mode==='swing'&&s.band-s.toBand===2?smooth((arcTime-.851)/.149):0;
 // Store force in the haunches and unfurl into the long profile pose.
 const soar=leapSpan(arcTime,air);
 const coil=load*(1-air),launch=air*(1-smooth((arcTime-.15)/.23));
 // Lead take-off with the wrists while the rear toes still push against
 // the bark. The extension crosses t=0 without a break in the motion.
 const pushTime=s.mode==='swing'?s.elapsed-s.launch:-1;
 const springOff=smooth((pushTime+.13)/.13)*(1-smooth(pushTime/.111));
 const rearPush=smooth((pushTime+.102)/.122)*(1-smooth((pushTime-.02)/.118));
 // On a live branch, changing modes happens in one simulation tick.
 // Ease the side-to-side balance out during the approach, and only
 // bring it back once the weight has passed to the receiving branch.
 const stance=s.mode==='top'?1:s.tree&&s.mode==='swing'?1-smooth(s.elapsed/min(.21,s.launch||.21)):0;
 const supported=s.tree&&s.impact?smooth((SETTLE-s.impact)/.34):1;
 const perch=(1-tree)*(1-air)*(1-engaged)*(1-sleep)*stance*supported;
 const balance=perch*(.019+.013*s.band)*sin(t*2.65+.54*s.band);
 const phase=TAU*gait,step=sin(phase),double=cos(phase);
 const work=digStage(s),digging=work?.scoop||0,slow=max(s.creep,tree,s.crouch);
 const sniff=work?.sniff||0,show=work?.present||0;
 const rake=sin((work?.cycle||0)*TAU)*digging;
 const support=supportCycle(gait,max(slow,smooth(abs(s.sideStep||0)*2)),s.rapid,size);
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
 const bark=tree>.001?(s.ascent?homeTree.root:s.tree?base(s.tree):null):null;
 const thrust=air*(1-smooth((arcTime-.12)/.57));
 const gather=air*smooth((arcTime-.46)/.37);
 const settleT=s.impact>0?SETTLE-s.impact:0;
 const paws=[];
 const freePaws=s.unpack>0?1:s.nap?smooth(min(s.nap,NAP-s.nap)/.232):0;
 const holdNut=s.atHearth?(1-freePaws)*(1-smooth((s.drive||0)*2))*(1-smooth(engaged*2.7))*(1-smooth(sleep*3)):0;
 // Let the wrists bear the first load while the hind legs are still
 // above the moss. Steeper arrivals need a deeper, longer compression.
 const force=s.catchForce||0;
 const settle=s.impact>0?sin(PI*smooth(settleT/(.295+.108*force))):0;
 // Fast initial give, then a slower return to standing. The hind feet
 // arrive at the second pulse of the branch instead of settling in sync.
 const yieldAt=(t,press,release)=>smooth(t/press)*(1-smooth((t-press)/release));
 const chestCatch=s.impact>0?(.74+.43*force)*yieldAt(settleT,.081+.032*force,.244+.058*force):0;
 const hipCatch=s.impact>0?(.71+.49*force)*yieldAt(settleT-.077-.036*force,.117,.283+.032*force):0;
 const catchLag=s.impact>0?1-smooth(settleT/(.166+.082*force)):s.mode==='swing'?smooth((arcTime-.907)/.093):0;
 // The wrists yield before the haunches. Do not snap all four legs
 // straight into a crouch on the very first grounded frame.
 const touch=s.touchTime??1,weight=s.touchForce||0;
 const wrist=weight*sin(PI*smooth(touch/.192));
 const haunch=weight*sin(PI*smooth((touch-.074)/.304));
 // Let the shoulders travel over the planted wrists, then lower the rump
 // on the next beat. Neither offset is applied to the four contact pads.
 const braceForward=.045*chestCatch-.017*hipCatch+.023*wrist;
 const landing=s.impact>0?settle*(.68+.31*force):.53*wrist+.45*haunch;
 const squat=lerp(s.crouch*smooth(touch/.106),s.crouch,s.duck||s.den?1:0);
 const braking=(s.braking||0)*(1-air)*(1-tree);
 const compression=max(load,squat,landing,s.compression||0,.42*braking);
 const reachForward=smooth((arcTime-.46)/.34);
 const arch=air*sin(PI*smooth((arcTime-.27)/.54))**2*(1-soar);
 const push=air*(1-reachForward),catching=air*reachForward;
 const extension=air*(.55+.45*sin(PI*arcTime))+.22*thrust-.19*gather;
 const low=clamp(compression+.27*digging+.45*sniff,0,1);
 const craft=s.assembly?builderPose(s.assembly.time):null,build=craft?.weight||0;
 const seat=swim||grasp?0:max(max(smooth(s.poise),smooth(s.openingPose))*(1-low)*(1-tree)*(1-air),g.seat,show*.92,build)*(1-sleep)*(1-drink);
 // Fold the resting elbows against the flanks, wrists together just below
 // the buckles. Release both forearms for every interactive contact.
 const watch=s.sight||0;
 const rest=seat*(1-engaged)*(1-show)*(1-build)*(1-watch)*(1-cleaning)*(1-holdNut)*(1-pillow);
 const running=drive*(1-air)*(1-tree);
 const settleAge=s.impact>0?settleT:touch;
 const elasticity=s.gentle?0:s.impact>0?.61+.39*force:weight;
 const absorb=elasticity*rebound(settleAge-.026);
 const give=elasticity*rebound(settleAge-.087);
 // Bend at the wrists, then at the hips. Keep both sets of pads in
 // contact when the released load lifts the spine back into the stride.
 const damp=(1-.48*running)*(1-.78*squat)*(1-tree)*(1-engaged);
 const yieldChest=.029*damp*absorb;
 const yieldHips=.034*damp*give;
 const rail=(1-smooth(abs(s.sideStep||0)*2))*running*(s.gentle?0:1);
 const press=(i)=>rail*(support.right[i].ground.pressure-support.left[i].ground.pressure);
 const chestShift=press(1),hipShift=press(0);
 // The rear pair lands under the abdomen before driving into the
 // longest suspended phase. Both rhythms follow distance, not time.
 const bound=running*(1-slow),flex=cos(phase+1.27)*bound;
 const catchFront=bound*support.front,catchHind=bound*support.hind,kick=bound*support.drive;
 // The shoulders travel ahead of the haunches in suspension. Round the
 // spine only on recovery, while the rear pair passes under the chest.
 const float=max(0,flex)*(.64+.36*s.rapid),round=max(0,-flex);
 const bob=(.043+.025*s.rapid)*(-step-.36*cos(2*phase))*bound+.014*cos(phase*2)*slow*running
   +.047*kick-.022*catchFront-.014*catchHind+.026*float+.019*round;
 const breath=lerp(.009*sin(t*3.8)+.004*sin(t*6.6)+.0045*rest*sin(t*2.62-.21),.016*sin(t*2.35)-.003*cos(t*4.7),sleep);
 // The leading scapula rolls first, followed by the opposite hip.
 // Keep the planted feet and the in-air trajectory independent of this.
 const shoulderRoll=s.gentle?0:.011*running*sin(phase-.73)+.007*rest*sin(t*1.83)+.013*chestShift;
 const actionWeight=(1-seat)*(1-engaged)*(1-digging)*(1-sleep)*(1-build)*(s.gentle?0:1);
 const shoulderWork=actionWeight*max(running,climb,air,landing,springOff,.79*catchLag);
 // Let the scapula slide under the coat, earlier than the opposite hip.
 // A hand that has taken the load stays fixed while the chest rolls.
 const transfer=actionWeight*(.46*chestShift-.24*hipShift+.52*shift);
 // A slow step shifts the rib cage over the supporting wrist, then
 // transfers the load to the opposite hip. At rest settle to either
 // side in long breaths, keeping both ankles planted.
 const ponder=s.gentle?0:rest*(1-s.openingPose)*(.65*sin(1.71*t)+.35*sin(.79*t+.62));
 const walking=rail*slow*(1-low)*(1-engaged);
 const foreLoad=walking*chestShift,backLoad=walking*hipShift;
 const weightLine=.019*foreLoad+.012*backLoad+.014*ponder;
 const ringLoad=s.gentle?0:climb*(support.right[1].bark.draw-support.left[1].bark.draw);
 const inspecting=watch*(1-engaged)*(1-air);
 const downLook=clamp(s.depression||0,0,2)*(1-engaged)*(1-air);
 // The long back and narrower profile show most clearly in the middle
 // of a leap. Leave the grip, planted soles and resting seat in place.
 const stretch=air*sin(PI*clamp(arcTime,0,1));
 const stride=.023*(1-seat)*(1-tree)*(1-sleep)+.013*stretch+(.084+.036*s.rapid)*flex+.03*kick+.156*extension-.038*arch+.041*running+.059*extend+.024*digging+.022*launch-.036*coil+.021*soar;
 const lean=(s.heave||0)*(1-air)*(1-seat);
 const bank=(s.bank||0)*(1-air)*(1-tree)*(1-seat);
 const hangingGrip=1-cos(s.wrap||0),crossStep=s.sideStep||0;
 const hold=s.tree&&!s.transit&&s.perch===1&&s.inset>0&&!s.impact&&
   (s.mode==='top'||s.mode==='swing'&&pushTime<0)?smooth(woodLeft(s)/.47):0;
 const wood=hold?branchSection(s.tree,s.band,s.inset):null;
 const lateralStep=crossStep*cos(PI*smooth(s.backing||0));
 const sidling=smooth(abs(crossStep)*2);
 const lift=bob+.53*breath-.099*low-.039*seat-.016*rest+.015*pivot-.018*brace-.113*sleep-.018*watch-.022*hangingGrip+
   (craft?build*(craft.lift-.112*craft.bend):0);
 const bracePull=.5-.5*cos(PI*snag);
 const forward=unit(add(times(z,cos(angle)),y,sin(angle))),up=unit(add(times(y,cos(angle)),z,-sin(angle)));
 const p=(a,b,c)=>add(origin,axes(x,up,forward,a,b+g.hop,c),size);
 const ground=s.mode==='walk'&&!s.homeRun&&!s.bound&&!s.transit&&!s.bridge&&!s.region&&!s.h&&!s.openingPose&&!tree&&!air;
 const tangent=ground?along(s.z):null;
 const rootStep=ground&&lowRoots.find(r=>r.side===s.side&&abs(r.z-s.z)<1.22);
 const E=(center,w,h,d,c,mat=M.fur,k=12)=>m.ell(center,[w*size,h*size,d*size],c,mat,k,x,up,forward);
 const limb=(a,b,w,tip,c)=>m.tube([a,mix(a,b,.38),b],[w*.85,w,tip].map(q=>q*size),c,M.fur,9);
 let pelvis=p(.028*step*running+twist-.027*bank-.18*g.side-.71*shoulderRoll,.295+lift+.026*flex+.022*haul+.028*arch+.019*lean-.037*haunch-.036*braking+.043*digging+.045*catchLag-.023*coil+.021*launch-.132*bracePull-.043*hipCatch+.014*thrust-.036*catchHind-.026*stepUp,
   -.164-.52*stride+.064*load-.126*bracePull+.034*sleep+.043*gatherHips+.026*arch+.027*cling-.023*stepUp+.036*rearPush);
 pelvis=add(add(pelvis,up,size*(.029*rearPush-.011*give-.027*hipCatch-yieldHips)),x,size*(.014*hipShift+.007*chestShift));
 pelvis=add(pelvis,x,size*(.022*backLoad-.009*foreLoad+.011*ponder-.016*ringLoad));
 let shoulder=p(g.side+shoulderRoll-.028*step*running-.83*twist+.067*bank+.029*crossStep+.019*digging*sin(PI*(work?.cycle||0))-build*(craft?.sway||0),
   .336+lift+g.up-.026*lean-.058*wrist+.263*seat+.019*rest-.033*double*bound-.023*haul+breath+.028*push+.052*springOff-.013*catching-.033*catchLag-.054*snag-.039*chestCatch-.052*sleep-.036*cleaning
   -.042*sniff-.046*digging+.018*rake-.027*climb-.026*pull+.026*coil+.012*descent-.034*cling-.033*catchFront+.026*kick-.107*build*(craft?.bend||0),
   .148+g.lean+stride+.038*lean-.172*seat-.026*rest-.061*load+.047*springOff+.024*rake+.031*catchLag-.131*bracePull-.046*sleep+.057*watch+build*(craft?.lean||0));
 shoulder=add(shoulder,forward,size*(.018*absorb-.012*give-.009*catchFront+braceForward));
 shoulder=add(shoulder,up,-(.026*chestCatch+yieldChest+.023*explore*stop.dip)*size);
 shoulder=add(shoulder,x,size*(weightLine+.023*ringLoad));
 // The rear pads anchor the hips while the wrists fold over the rim.
 // Aim the mouth at the same water plane for all three stepping stones.
 if(drink){
   pelvis=mix(pelvis,p(0,.27+.32*breath,-.218),drink);
   shoulder=mix(shoulder,p(0,.27-.127*lower-.009*lap+.013*swallow,.222),drink)
 }
 if(swim){
   const stroke=s.gentle?0:sin(paddle);
   pelvis=p(.019*stroke,.301+.009*sin(2*paddle),-.199);
   shoulder=p(-.028*stroke,.421+.018*cos(2*paddle)-.057*diving,.225)
 }else if(grasp){
   pelvis=p(.023*pendulum,.312,-.158+.177*pendulum);
   shoulder=p(0,.723,-.035+.071*pendulum)
 }else if(valley?.shake>0){
   shoulder=add(shoulder,x,.054*ripple(1.13)*size);
   pelvis=add(pelvis,x,.039*ripple(1.88)*size)
 }
 if(s.practice)shoulder=add(shoulder,s.practice.sway,size);
 let neck=add(add(shoulder,up,(.074+.028*seat-.012*rest+.017*pull-.014*downLook+.02*abs(toward)-.018*soar)*size),forward,(.096+.029*catching+.023*extend+.027*inspecting+.022*soar+.012*float)*size);
 if(lower)neck=mix(neck,p(0,.224-bridgeY(s.z-WATER)-.018*lap+.026*swallow,.375),lower);
 const brushPath=brush(m,p,x,s,pose,seat,running,phase,low,detail,g,drink,pelvis);
 looseLeaves(m,brushPath,s,size);

 // Haunches, scapulae and the softer ventral line deform around the spine.
 const spine=unit(sub(shoulder,pelvis)),back=unit(cross(x,spine));
 const mid=mix(pelvis,shoulder,.56);
 const lag=.011*(s.bank||0)-.018*wrist+.016*running*sin(phase-.76)+.016*air+.019*climb*sin(phase-.71)-.012*rake-.23*g.up+.018*flex;
 const tap=g.check*(.5+.5*cos((GROOM-s.groom-.887)*14.9));
 // The leather bag hangs from the crossing, a few frames behind each stride.
 const swing=(s.bagSwing||0)+.13*running*sin(phase-1.32)+.084*(s.bank||0)+.16*air*(gather-thrust)-.11*wrist+.09*haunch+.23*angle*air;
 // Gravity keeps the pouch upright when the torso rises. The load
 // fastened to the back still follows the plane of the shoulder blades.
 const tilt=swing+seat*1.092;
 const clothUp=add(times(back,cos(tilt)),spine,sin(tilt)),clothForward=cross(clothUp,x);
 const sway=-.132*sin(swing)-.011*haunch+.012*air*(gather-thrust);
 const bag=add(mid,axes(x,back,spine,.194+.014*Math.abs(swing)-.009*soar,.054+.102*(1-cos(swing))+lag-.015*tap+.012*seat-.037*soar,sway-.023*seat),size);
 if(s.practice)s.practice.gear(m,mid,x,back,spine,bag);
 else if((s.album?.cargo&&!s.portrait||s.album?.sling)&&sleep<.32){
   const packUp=add(times(back,cos(swing)),spine,sin(swing));
   onBack(m,s,mid,x,packUp,cross(packUp,x),size)
 }
 const flap=add(add(bag,x,.043*size),clothUp,.042*size);
 const stud=add(add(flap,x,.035*size),clothUp,-.031*size);
 const flexion=.048*coil+.021*launch+.015*abs(ripple(1.34))+.036*catchHind+.026*catchFront-.012*kick+.023*sleep+.018*cling+.035*round+.023*haunch-.011*soar;
 const flow=s.gentle?0:clamp((s.furFlow||0)+.41*soar+.079*running*sin(phase-.91),-.43,1);
 const quiet=(1-drive)*(1-air)*(1-engaged)*(1-tree)*(s.gentle?.19:1);
 const lung=breath*1.83+quiet*.024*sin(t*3.8);
 const belly=quiet*(.028*sin(t*3.8-.84)+.011*sin(t*2.35-.32));
 mantle(m,pelvis,shoulder,x,back,spine,size,detail,flexion,lung,belly,soar+.65*float,flow,wetCoat(s));
 // Ruff under the jaw, flowing into the pale chest.
 const ruff=add(add(shoulder,forward,.076*size),up,(.021*seat-.117*lower)*size);
 limb(shoulder,neck,.149,.124,coat);
 // Lead a turn with the eyes. Two small glances and an ear flick can
 // continue independently when the rest of the body is at rest.
 const inspect=s.mode==='nest'&&!s.entering&&!s.portrait&&!s.nap;
 const attention=inspect?smooth((sin(.895*t)-.357)/.53)*(1-engaged):0;
 // A quick look precedes the turn of the head and a single listening
 // ear. Hold the gaze briefly before easing back towards the trail.
 const idle=s.gentle?0:rest*(1-sleep)*(1-s.openingPose);
 const checkAt=t%7.83-1.11;
 const peek=delay=>idle*smooth((checkAt-delay)/.178)*smooth((1.36+delay-checkAt)/.39);
 const find=s.mode==='walk'&&!s.gentle&&!s.bound&&!s.charging&&!s.homeRun?s.notice:null;
 const interest=(find?.head||0)*(1-engaged)*(1-air);
 const bearing=find?.bearing||0;
 const curious=peek(.154)*sin(t*.65);
 const glance=(s.portrait?.22:1)*(.102*sin(t*2.15)+(.074+.18*seat)*sin(t*.71)+.213*curious)*(1-watch)*(1-.89*engaged);

 const turn=.104*rotating+.026*weightShift+.32*(s.anticipate||0)+.37*ripple()+.08*(s.listen||0)*sin(11*t)+(s.atHearth?-.145*(1-engaged)+.08*attention:.263*attention)+.155*(s.bank||0)+.87*alertness*s.scentSide+.24*flinch-.48*sleep+
   (.84-.48*alertness)*glance*(1-air)*(1-tree)*(1-digging)-.22*s.sway+.53*s.openingPose+.023*s.spin*(1-air)*(1-tree)+
   .34*pivot+.32*s.traverse*tree+.054*sin(phase-.82)*climb+.73*show*s.dx*(s.reverse>.5?1:-1)+
   (s.tree ? .49 : s.mode==='nest'?0:s.look*.43)*engaged;
 const swivel=s.practice?.look??(lerp(clamp(Math.atan(turn)+g.yaw+.63*toward+.78*bearing*interest+.51*explore*stop.head,-1.34,1.34),craft?.look||0,build)*(1-drink)+.34*flickWater);
 const hf=add(times(forward,cos(swivel)),x,sin(swivel)),right=unit(cross(hf,up));
 const nod=.061*rest-.21*pillow-.032*shake+.039*(s.sniffing||0)*sin(t*22)+(s.portrait?.018:.052)*sin(t*2.62)+.054*attention+(s.portrait?.015:.069)*seat-.164*low-.302*digging+.066*rake-.435*sniff-.206*show+.037*tree+.082*descent-.112*load+g.pitch-.37*angle-.12*catching+.055*s.openingPose-
   .24*alertness*(.81+.17*sin(17*t))-.264*cleaning-.17*sleep+.117*snag+.106*load-.08*(s.toBand<s.band&&s.mode==='swing'?load:0)-.216*(s.depression||0)-.037*watch+.101*(s.vista||0)
   -.077*gather+.084*chestCatch+.039*brace+.058*climb*sin(phase+.88)+.06*thrust+.078*lean+.067*wrist-.041*haunch+.036*double*bound
   +explore*(-.23*stop.dip+.104*stop.inhale+.077*abs(stop.head));
 const pitch=swim?.147-.32*diving+.031*sin(paddle):grasp?.174-.126*pendulum:s.practice?.nod??lerp(lerp(nod-.043*soar+.028*float+.35*skyward-.192*interest+.046*abs(flickWater)-.034*absorb+.029*give,(craft?.nod||0)+.023*sin(3*t),build),
   sip?.pitch||0,lower);
 const hz=add(times(hf,cos(pitch)),up,sin(pitch));
 const roll=(.32*ripple(.69)+g.roll+.056*scapula-.078*bank+.021*step*running+balance*1.72-.137*toward+.047*downLook-.084*curious-.12*bearing*interest-.21*flickWater+.148*sin(s.wrap||0)
   -.026*foreLoad-.033*ponder-.024*ringLoad)*(1-lower);
 const hx=add(times(right,cos(roll)),cross(right,hz),sin(roll)),hy=cross(hx,hz);
 // Let the neck take up the sharpest part of the stride and the first
 // forepaw contact. The eyes settle before the hind legs straighten.
 const steady=.021*catchFront+.012*catchHind-.009*kick+.018*absorb-.012*give
   +actionWeight*(.018*chestCatch+.011*wrist-.016*kick+.011*cling);
 let head=add(add(neck,up,size*(.069+.028*seat+.009*sin(t*3)-.54*bob+steady+.017*haul-.024*digging-.017*sniff-.063*sleep-.025*cleaning)),hf,size*.026);
 if(lower)head=mix(head,p(0,.198-bridgeY(s.z-WATER)-.039*lap+.043*swallow,.481),lower);
 // The receiver shader uses exactly the same joints as the visible
 // model, including its loaded, airborne and hand-planted poses.
 if(shade){
   shade.set(pelvis,0);shade.set(shoulder,3);shade.set(head,6);
   shade.set(brushPath[10],9);shade.set(brushPath[19],12)
 }
 const sniffBeat=(1-sleep)*(1-engaged)*smooth((sin(t*1.73)-.48)*2);
 const breathWeight=s.gentle?0:(1-sleep)*(1-engaged)*(1-air)*(1-drink)*(.27+.28*seat+.45*alertness+.67*interest);
 const inhale=breathWeight*scentPulse(t)+explore*stop.inhale;
 const noseTwitch=g.nose+.0035*(.31+.74*sniffBeat+1.45*alertness+sniff+digging+.22*seat)*sin(t*22.6)*sin(t*3.9)+.0055*inhale;
 const faceSize=size*(1.085+.059*seat-.043*stretch);
 if(valley)beads(m,s,brushPath,head,hx,hy,hz,size,detail);
 const H=(a,b,c)=>add(head,axes(hx,hy,hz,a,b,c),faceSize);
 const face=(a,b,c,w,h,d,col,mat=M.fur,k=12)=>m.ell(H(a,b,c),[w*faceSize,h*faceSize,d*faceSize],col,mat,k,hx,hy,hz);
 m.joint(skull(detail),head,hx,hy,hz,faceSize);
 // The chin moves with the jaw. A narrow, curved mouth sits behind
 // the two whisker pads and opens for licking and yawning.
 const part=smooth(g.jaw/.05);
 if(part>.001)face(0,-.127-g.jaw,.159-.22*g.jaw,.067,.028,.043,0xe8c08f,M.fur,16);
 if(g.jaw>.0001){
   face(0,-.109-.43*g.jaw,.211,.035+.01*part,.005+.52*g.jaw,.014,0x391c16,0,14);
   face(0,-.112-.76*g.jaw,.222,.027,.002+.006*part,.01,0xd78a79,0,10)
 }
 const nose=-.045+noseTwitch;
 // Share the final animated face direction and nose tip with the
 // reflection and spray, including the roll and flick after drinking.
 if(wetHead){wetHead.set(hz);wetHead.set(H(0,nose-.015,.259),3)}
 const noseRows=[[-.025,.002,.003],[-.019,.008,.009],[-.008,.019,.016],
   [.001,.026,.018],[.009,.027,.016],[.014,.024,.013],[.018,.016,.009],[.021,.003,.002]];
 m.grid(20,noseRows.length-1,(u,v,i,j)=>{
   const a=u*TAU,[dy,w,d]=noseRows[j],c=cos(a),g=sin(a);
   const shine=smooth((dy+.004)/.022);
   m.vertex(H(c*w*(1+.064*inhale),nose+dy,.244+g*d+.0021*inhale),unit(axes(hx,hy,hz,c,(v-.5)*2.38,g)),
     [.811+.253*shine,.837+.26*shine,.857+.265*shine],833-1310*c*w,619-dy*1360,M.coat)
 });
 m.tube([H(0,nose-.015,.257),H(0,-.076,.247),H(0,-.088,.243),H(0,-.099,.234)],
   [.00155,.00116,.00076,.00081].map(a=>a*faceSize),0x704126,M.fur,5);
 const slowBlink=smooth((.13-abs((t+.41)%6.87-.22))/.094);
 // Blink sooner when a bright opening comes into view.
 const exitBlink=s.den&&!s.gentle?smooth((.226-abs((s.denDir>0?s.den.end-s.z:s.z-s.den.z)-.59))/.193):0;
 const spontaneous=pose.blink??max(exitBlink,slowBlink,.88*smooth((.064-abs((t+1.3)%8.17-.09))/.05),smooth((.089-abs((t+.76)%3.73-.11))/.067));
 const blinkAtRest=craft?smooth((.105-abs(s.assembly.time-3.013))/.079)+smooth((.09-abs(s.assembly.time-6.83))/.068):0;
 const opening=1-.79*shake-.968*lerp(spontaneous,blinkAtRest,build)*(1-abs(g.wink))-sleep-.41*cleaning-.19*wrist-.17*chestCatch-g.lids;
 const inspectFind=(find?.eyes||0)*(1-engaged)*(1-air);
 // Let the gaze rest on the trail between events. Look towards a
 // nearby discovery first, holding the eyes steadier as the head turns.
 const scanning=s.gentle?0:.114*sin(1.57*t)*(1-engaged)*(1-inspecting)*(1-drive)*(1-inspectFind);
 const focus=clamp(.17*s.spin+.24*tree*s.traverse+.18*bank+scanning+g.eye+flinch+.44*attention+.82*listen.eye*(1-engaged)+.66*peek(0)*sin(t*.65)+bearing*(1.08*inspectFind-.46*interest)+.79*stop.eye*explore,-1,1)*(1-sleep)*(1-air);
 const verticalGaze=g.gaze-.66*drink+.36*swallow-.63*downLook+.38*climb*(1-descent)+.29*abs(toward)+.55*skyward-.73*inspectFind+.23*interest;
 m.joint(combMap('head',coat,detail?348:151,.184,.174,.181,.017,-.29),head,hx,hy,hz,size);
 m.joint(combMap('ruff',0xf1d6b3,detail?446:177,.139,.174,.123,.039,1,detail?26:18),add(ruff,up,-.016*size),x,up,forward,size);
 m.joint(combMap('neck',coat,detail?156:62,.14,.136,.124,.053,.53),mix(neck,shoulder,.58),x,up,forward,size);
 const {nx,ny,columns,tints,lids}=eyeGrid(detail);
 const lowerLid=[],upperLid=[],height=.049+.005*build+.003*abs(curious)+.002*inspectFind;
 for(const side of [-1,1]){
   const j=side;
   const blink=max(.025,opening-max(0,j*g.wink));
   const padLift=.37*noseTwitch+.003*part+.007*(craft?.proud||0)*build+.0013*interest;
   face(j*(.014+.001*inhale),nose-.003,.258+.002*inhale,.0051+.001*inhale,.0033,.0021,0x110b09,M.gloss,8);
   const smile=[
     H(0,-.099,.234),H(j*.013,-.101+padLift,.235),H(j*.028,-.102+padLift,.236),
     H(j*.044,-.099+1.17*padLift,.235),H(j*.055,-.095+1.27*padLift,.234),H(j*.064,-.09+1.42*padLift,.233)
   ];
   m.tube(smile,[.0016,.0022,.0023,.0019,.0014,.00047].map(a=>a*faceSize),(i)=>mix(rgb(0x47200f),rgb(0xad7343),i/5),M.fur,5);
   // Asymmetrical almond opening. The temporal corner is round, the
   // inner corner low. Lids slide over the fixed convex eyeball so the
   // reflection and the pupil retain their proportions through a blink.
   const gaze=unit(axes(hx,hy,hz,j*.65,.049,.758));
   const alongEye=unit(cross(gaze,hy)),vertical=cross(alongEye,gaze);
   const socket=H(j*.11,.023,.137);
   // Each eye has hundreds of vertices. Reuse these two vectors and
   // keep only the margin points needed later for the lash tubes.
   const point=[0,0,0],normal=[0,0,0];
   const ocular=(u,v,d,dx,dy,pigment,tx,ty,material)=>{
     for(let k=0;k<3;k++){
       point[k]=socket[k]+faceSize*(j*u*alongEye[k]+v*vertical[k]+d*gaze[k]);
       normal[k]=j*dx*alongEye[k]+dy*vertical[k]+gaze[k]
     }
     normalise(normal);
     m.vertex(point,normal,pigment,tx,ty,material)
   };
   const closed=1-blink;
   // The lids follow the pupil. The outer corner is anchored, while
   // the brow follows a glance with a smaller, asymmetric movement.
   const lookUp=clamp(verticalGaze,-1,1)*.005;
   const earCue=earResponse(s,j);
   const widen=.0045*max(0,j*focus)+.0028*max(0,earCue)*(1-engaged);
   for(let i=0;i<=nx;i++){
     const {q,curve,base}=columns[i];
     const crease=base+curve*(.003*closed+lookUp*blink);
     lowerLid[i]=crease-(.013-.002*q)*curve*blink;
     upperLid[i]=crease+(height+widen)*curve*(1+.045*q)*blink
   }
   const depth=(i,y)=>columns[i].cap-.0125*(y/.046)**2;
   m.grid(nx,ny,(u,v,i,row)=>{
     const {a}=columns[i],y=lerp(lowerLid[i],upperLid[i],v);
     const sx=611-951*a-9.2*j*focus,sy=509-1066*y+8*verticalGaze;
     ocular(a,y,depth(i,y),a*13,y*14,tints[row],sx,sy,M.eye)
   });
   for(const {top,rows} of lids){
     const arc=[],widths=[];
     // Skin from the lid margin to the orbital bone. Fill the entire
     // opening with brow fur on a closed eye, without scaling the iris.
     m.grid(nx,rows.length-1,(u,v,i,row)=>{
       const {nodes,t,rise,tone}=rows[row],{x,h,tx,ty}=nodes[i];
       const b=top?upperLid[i]:lowerLid[i],y=lerp(b,h,v);
       ocular(x,y,lerp(depth(i,b)+.001,-.022,t)+rise,x*11,y*11,tone,tx,ty,M.coat);
       if(row===0){
         arc.push(add(point,gaze,.0008*faceSize));
         widths.push(faceSize*(.00097+(top?.00244:.00048)*columns[i].curve))
       }
     });
     m.tube(arc,widths,top?0x24120d:0x633626,M.fur,5)
   }
   // The front rim folds round the darker ear cup, topped by a swept plume.
   const alert=sin((t+j*.454)*2.97);
   const quiver=.018*(1-engaged)*(1-sleep)*smooth((alert-.86)/.14)*sin(t*27+j);
   const listening=max(smooth((sin(t*2.37+.53*j)-.79)*4.76)*seat,
     max(0,j*listen.ear),.39*inspecting)*(1-engaged);
   const listenBack=.054*smooth((cos(t*2.39+1.79*j)-.79)/.21)*(1-sleep)*(1-engaged);
   const twitch=sleep*.049*sin(t*34+j)*smooth((cos(t*3.47+1.1*j)-.907)/.093);
   const flick=twitch+.045*ripple(j*.45)+.052*(s.listen||0)*sin(15*t+j)+quiver-listenBack+.037*(1-sleep)*(1-engaged)*sin(t*25)*smooth(8*(cos(t*2.7+j*1.06)-.87))+.052*listening*(1-sleep)-.064*flinch*(j>0?1:.5)-.185*sleep+.034*alertness+.012*sin(t*5.36+j)-.045*smooth((alert-.85)/.15)-.038*digging+g.ears+j*g.tilt-.085*air-.029*climb+.019*watch-.029*lean-.052*wrist+.027*haunch+.017*running*sin(phase-.7*j);
   const breeze=s.atHearth||s.gentle?0:.012*(s.sky?.wind||0)*sin(2.16*t+.72*j);
   const trail=elasticity*rebound(settleAge-.054-.012*j);
   const slipstream=s.gentle?0:.054*bound*s.rapid+.036*soar+.021*climb;
   const lag=breeze+.017*climb*sin(phase-.89)+.022*running*sin(phase-1.2)-.024*chestCatch+.014*hipCatch-.028*flow+.019*soar+.024*trail-.014*give-slipstream;
   const ear=H(j*.114,.048,-.025);
   const scoop=max(0,j*curious);
   const hear=earCue*(1-engaged)*(1-sleep)*(1-.6*air);
   const source=(s.heardSide||0)*hear;
   const tip=H(j*(.136+.019*listening+.024*scoop)-.022*(s.gentle?0:s.ruffSway||0)+.048*source,.287,-.029+flick+lag+.044*scoop+.057*hear);
   const pole=unit(sub(tip,ear));
   const facing=unit(cross(pole,add(hx,hz,-j*.355-.55*source)));
   const edge=unit(cross(facing,pole));
   m.joint(pinna(detail,j),ear,times(edge,j),pole,facing,faceSize);
   for(let k=0;k<(detail?6:4);k++){
     const root=.052+.006*cos(k*8.46)+.0023*k;
     const a=H(j*root,-.043-.0061*k+.0019*sin(1.47*k+j)+padLift,.241+.005*sin(.65*k)-.0012*k);
     if(detail){
       const k=m.vertex(add(a,hz,.0016*size),hz,0x743714,0,0,M.fur);
       for(const dx of [-1,1])for(const dy of [-1,1])
         m.vertex(add(a,axes(hx,hy,hz,dx,dy,0),.0019*size),hz,0xb78056,0,0,M.fur);
       m.tri(k,k+1,k+2);m.tri(k,k+2,k+4);m.tri(k,k+4,k+3);m.tri(k,k+3,k+1)
     }
     const flick=breathWeight*scentPulse(t-.037-.008*k)+.86*explore*stop.inhale;
     const probe=.62*interest+.33*j*bearing*inspectFind+.71*flick;
     const b=H(j*(.209+.024*sin(k*7.9)+.0065*k-.017*probe),-.029-.026*k+.006*sin(t*3+k)+.008*cos(4.2*k)+noseTwitch+.67*g.bristle*(2-k)+.008*wrist+.004*breath+.012*flick+.006*(2-k)*probe,.211-.009*k-.018*s.spin*j*.11-.028*(s.heave||0)+g.bristle-.047*air-.013*climb-.019*running+.008*watch+.037*probe);
     const feel=.009*sin(t*9.4+j*.48-.31*k)*(.53*alertness+sniff+inspecting+abs(toward)+.36*running)
       +(s.gentle?0:.006*running*sin(phase-.39*k+j*.24));
     const bow=.014+.005*sin(2.93*k+j*.26)+noseTwitch*.75+feel+.006*flick;
     const point=u=>add(add(mix(a,b,u),hy,4*u*(1-u)*bow*size),hz,.018*sin(PI*u)*size);
     m.tube([a,point(.2),point(.41),point(.64),point(.82),b],[.00075,.00068,.00059,.00049,.0003,.00008].map(a=>a*size),
       (i)=>mix(rgb(k%3?0x552c1b:0x885230),rgb(0xffcd83),smooth(i/5)*.81),M.fur,3)
   }
   for(const front of [false,true]){
     const joint=front?shoulder:pelvis;
     const {ground:pace,bark:grip}=(j<0?support.left:support.right)[+front];
     const cycle=running*pace.lift;
     // The leading paws leave first. The rear pair kick, fold beneath
     // the belly and plant a moment after the front pair on the next limb.
     const {kick:toeOff,tuck,fold,reach,fingers,hock,catchPad}=flightCycle(arcTime,j,air);
     const relief=grip.lift*climb,pressure=grip.draw*climb;
     const planted=pace.pressure*running;
     const splay=grip.open*climb;
     const cushion=s.impact>0?1-smooth(settleT/(.07+.032*force-.018*j)):
       (s.mode==='swing'?smooth((arcTime-.93)/.07):0);
     const trailing=weight*sin(PI*smooth(touch/(.211+.023*j)));
     // Keep a grounded pad travelling by the actual length of one
     // trail stride even when the climbing model is scaled up for height.
     const stepLength=(s.strideFactor||1)*(1-j*(s.strideTurn||0))/size;
     const lead=(front?.228+.104*springOff:-.213)+pace.travel*running*(1-sidling)*stepLength;
     const flare=smooth((arcTime-.61)/.19)*air*(s.mode==='swing'?1:0);
     const spread=front?.019*catching+.023*fingers+.018*flare:.026*catching+.021*tuck;
     // Keep the paws offset by a few frames. Open the wrists for flight
     // and fold the hocks first on the approach to the next branch.
     const reachOut=leapSpan(arcTime+(front?.012:-.014)+.012*j+(front?0:.047*smooth((arcTime-.4)/.19)),air);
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
     // Hocks pass outside the body on recovery. Delay the lift until
     // the toes roll off, and start extending the wrist before contact.
     const release=pace.roll*running*(1-sidling);
     const carry=cycle*(1-sidling)*(1-engaged);
     const zz=lead+stride+(front?-.051:.076)*low+(front?.026:-.027)*coil+.046*j*turnStep+
       (front?-.036:-.055)*release+
       recover*(front?-.064:.131)*(.73+.27*s.rapid)-(front?.039:.17)*bound*pace.kick;
     const floor=.036+(.085+.031*s.rapid+.024*j*bank)*cycle+toes+.066*turnStep+recover*(front?.045:.018)+glide*(front?.093:.024)+(front?.091*springOff:0)
       -.015*release-(front?0:.036*tuck);
     // Counter-steer only during the free swing. The narrow, rounded
     // log calls for a shorter lateral stance and lower contact points.
     const log=s.mode==='water'&&!s.flight&&s.z>=WATER+LOG_START-.01&&s.z<=WATER+LOG_END+.01?1:0;
     const lateral=j*((front?.108:.134)*(1-.24*log-.29*(s.tree?1-tree:0))+spread+
       (front?.009:.027+.034*bound)*carry)+.038*bank*cycle+
       clamp(.39*pace.travel*Math.sign(lateralStep)*sidling,-.071,.071);
     const roll=log*1.34*(1-pace.lift)*lateral*lateral;
     const catchUp=front?0:.043*trailing;
     // Lift the heel before leaving the twig, rolling over the balls
     // of the hind feet. The vertical and forward offsets share the
     // rotation below, so the toe tip is the fixed centre of the roll.
     const heel=front?0:actionWeight*.49*rearPush;
     let foot=p(lateral,floor-roll+catchUp+.085*sin(heel),
       zz-.038*bank*j*cycle+braking*(front?.028:.096)+.085*(1-cos(heel)));
     if(front&&s.impact>0&&j>0){
       // The first palm bears weight until the other wrist plants.
       // Match the exact reach at t=1 and yield as the hips descend.
       const fixed=(1-smooth((settleT-.061)/.105))*(1-snag);
       foot=mix(foot,p(lateral,.036,.293),fixed)
     }
     if(reachOut){
       const float=sin(PI*clamp((arcTime-.2)/.58,0,1));
       const extended=front?p(j*(.122+.016*float),.231-.021*j+.023*float,.861+.014*j+.023*float):
         p(j*(.146-.016*float),.103+.026*j-.019*float,-.864+.048*j-.032*float);
       foot=mix(foot,extended,reachOut)
     }
     if(tangent){
       // The tangent of a single spine is a poor approximation across a
       // rounded lip. Follow the actual grade at each supporting pad.
       const z=s.z+(foot[0]-origin[0])*tangent[0]+(foot[2]-origin[2])*tangent[2];
       const local=s.x+(foot[2]-origin[2])*tangent[0]-(foot[0]-origin[0])*tangent[2];
       const clearance=rootStep?padClearance(rootStep,local,z,pace.lift*running):0;
       foot[1]+=clearance;
       const error=elevation(z)+.035*size+clearance-foot[1];
       foot[1]+=clamp(error,-.128,.128)*(1-smooth(pace.lift*3)*running)*(1-seat)*(1-pivot)*(1-smooth(g.hop*5))
     }
     let padNormal=up;
     if(tree){
       const reach=(front?.268:-.204)+grip.travel*drive+(front?.026:-.023)*descent;
       const pad=front?.165:.176;
       // Wrap the digits around the curved surface rather than placing
       // the feet on a flat vertical wall.
       const spread=pad+drive*(grip.lift*(front?.067:.041)+grip.open*.021+grip.hook*.013);
       const inset=.029-(valley?.climbing?0:(spread**2)*size*1.14);
       const press=.003*(1-grip.lift)+.004*grip.draw*drive;
       const rotateAnkle=front?0:.026*smooth(-s.rise);
       let hold=p(j*(spread+rotateAnkle),inset-press+.091*grip.lift*drive,reach);
       if(bark){
         const contact=gripOnTrunk(s,pose,bark,hold,(.036-press+.089*grip.lift*drive)*size);
         const wrap=smooth((tree-.28)/.72);
         hold=mix(hold,contact.point,wrap);
         padNormal=unit(mix(up,contact.normal,wrap*(1-.65*grip.lift*drive)))
       }
       foot=mix(foot,hold,tree)
     }
     if(!front){
       const step=rotating*max(0,j*weightShift)**2;
       foot=mix(foot,p(j*.142,.031+.24*g.hop+.023*step,.015-.34*g.hop+.033*step),max(seat,sleep));
       foot=mix(foot,p(j*.118,-.104,-.46),bracePull)
     }
     if(front){
       foot=mix(foot,p(j*(.064+.017*watch),.397+breath+.009*sin(t*3+j)-.038*watch+.8*g.up,.189+.042*watch+.86*g.lean),seat);
       // The wrists nestle against the cream bib, just far enough apart
       // for the two sets of claws to pass as Sammy shifts his weight.
       const bobble=s.gentle?0:.008*sin(t*2.35-.76*j)+.003*sin(t*4.7);
       foot=mix(foot,p(j*(.08+.31*bobble)+.011*ponder,.405+breath+bobble+.006*j*ponder,.188+.56*bobble),rest);
       if(holdNut)foot=mix(foot,p(j*.077,.396+breath,.221),holdNut);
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
     if(drink){
       const reach=smooth((drink-(j<0?.08:0))/.92);
       const toe=front?p(j*.126,-.042,.151):p(j*.149,.066,-.224);
       foot=mix(foot,add(toe,up,.064*sin(PI*reach)*size),reach)
     }
     // The opposite rear pad supplies the push as a wrist recovers.
     // Keep the entire stroke under the surface, even while treading.
     const stroke=paddle+(j>0?PI:0)+(front?0:PI+.54);
     if(swim){
       const reach=.68+.32*s.drive;
       foot=p(j*(.151+.041*sin(stroke)),.135+.111*reach*sin(stroke),
         (front?.229:-.323)+.16*reach*cos(stroke))
     }else if(grasp&&!front){
       foot=p(j*.113,.078+.073*abs(pendulum),-.21+.331*pendulum+.025*j)
     }
     const hand=front&&(grasp?{
       at:p(j*.042,1.065+j*.035,.174),
       elbow:p(j*.226,.895,.119+.041*pendulum),
       curl:.39,angle:-j*1.3
     }:s.practice?.hands[j]);
     if(hand)foot=hand.at;
     const contact=front?(j<0?g.left:g.right):0;
     // Keep the loaded pads on their ring as the chest moves. Peel
     // each wrist away separately and open the fingers in the free step.
     const palm=hold*(1-sleep)*(front?1-max(seat,cleaning,engaged):1)*(1-smooth(g.hop*5));
     const plant=palm*(1-smooth(cycle/.7));
     if(palm){
       const grip=gripOnLimb(s,wood,foot,size*(.033-.003*pace.pressure*running+.071*cycle));
       foot=mix(foot,grip.point,palm*(1-.63*cycle));
       padNormal=unit(mix(up,grip.normal,palm*(1-.55*cycle)))
     }
     const bend=front?-.092+.049*rest+.074*air-.042*digging-.018*climb-.055*pressure-.052*relief-.042*cycle-.046*chestCatch+.066*contact-.072*fold+.017*fingers:
       .132-.116*toeOff+.038*pressure+.061*relief+.031*cycle+.045*hipCatch+.057*tuck+.038*catchHind-.104*bound*pace.kick;
     let knee=hand?hand.elbow:add(add(add(mix(joint,foot,.47),x,j*size*((front?.068:.089)+.044*pressure+.026*relief)),forward,lerp(bend,front?-.034:.039,reachOut)*size),
       up,lerp(front?-.021-.066*contact-.017*scapula*j+.039*relief+.025*fold:.059+.018*haul+.024*tuck,front?-.026:.012,reachOut)*size);
     if(!front){
       const hip=add(add(mix(joint,knee,.48),x,j*.044*size),up,(.023-.038*seat)*size);
       const tension=clamp(.48*braking+.24*bound*pace.kick+.65*coil+.66*haunch+.51*pressure+.41*launch+.46*climb*grip.draw,0,1);
       const depth=.161+.024*seat+.019*toeOff-.009*tension+.016*reachOut;
       const breadth=.117+.026*tension-.02*reachOut,high=.166+.018*tension-.01*toeOff+.013*seat-.041*reachOut;
       E(hip,breadth,high,depth,coat,M.fur,16);
       m.joint(combMap('hip',coat,detail?505:221,.105,.148,.142,.032),
         hip,times(x,breadth/.105),times(up,high/.148),times(forward,depth/.142),size)
     }
     // The scapula slides under the coat, but a planted hand stays fixed.
     let root=add(add(joint,x,j*(.101+(front?.028*rest:0))*size),forward,(front?.038*splay-.026*pressure+.032*fingers+.013*reachOut:0)*size);
     if(front){
       if(shoulderWork){
         const reach=clamp(dot(sub(foot,joint),forward)/size,-.31,.31);
         root=add(root,forward,size*shoulderWork*(.106*reach-.019*planted+.016*relief));
         root=add(root,up,size*(.022*j*transfer+shoulderWork*(.014*planted-.011*cycle)))
       }
       // A short humerus starts at the sliding shoulder blade, not the
       // centre of the rib cage. Move it towards each fixed pad and take
       // up the bend as the arm extends. Never move a planted paw, tool,
       // cheek contact or vine to compensate for the shorter upper limb.
       const span=distance(root,foot)/size;
       const slide=min(.235,.116/max(.001,span));
       const inset=mix(root,foot,slide);
       const extension=smooth((span-.22)/.23);
       knee=mix(add(knee,sub(inset,root),.49),mix(inset,foot,.48),.24+.32*extension);
       root=inset;
       if(grasp){
         // Lift the forearms around the cheeks instead of through the head.
         root=p(j*.149,.791,.028+.046*pendulum);
         knee=hand.elbow
       }
       const tucked=hand?0:max(rest,holdNut);
       if(tucked){
         root=mix(root,p(j*.131,.512+breath,.004),tucked);
         knee=mix(knee,p(j*.145,.383+breath,.047),tucked)
       }
       if(shoulderWork&&!hand){
         const guide=elbowArc(root,foot,x,j,size);
         knee=mix(knee,guide,shoulderWork*(.77-.35*reachOut))
       }
       foreleg(m,root,knee,foot,size,detail,rest,x,reachOut)
     }else{
       const elbow=.056-.011*seat;
       limb(root,knee,.093,elbow,coat);
       E(knee,elbow,elbow,elbow,coat,M.fur,8)
     }
     // Break the long rear shin at the hock. It straightens during
     // push-off and folds beneath the thigh when catching the next limb.
     let ankle=knee;
     if(!front){
       const foldBack=lerp(.069+.036*seat+.036*tuck+.034*relief-.056*toeOff+.024*coil-.043*rearPush,.012,reachOut);
       const gather=actionWeight*(.024*carry+.038*hipCatch+.017*planted+.027*tuck);
       ankle=add(add(mix(knee,foot,.54),forward,-size*(foldBack+gather)),up,(.015+.025*pressure+.41*gather)*size);
       limb(knee,ankle,.062,.043,coat);
       E(ankle,.042,.042,.042,coat,M.fur,8)
     }
     if(!front)limb(ankle,foot,.047,.036,coat);
     const axis=sub(foot,ankle),across=unit(cross(x,axis));
     const taper=front?.92-.115*reachOut:1;
     m.joint(sleeve(front,detail),ankle,times(across,taper),times(unit(cross(axis,across)),taper),times(axis,1/size),size);
     const curlBase=front?lerp(.83*seat-.51*rest-.57*holdNut+.52*catching+.48*digging-.31*show+.61*relief-.23*splay+.116*pressure+
       .45*snag+.92*fold+.72*recover-.36*reach-.109*fingers-.58*glide*fold,j<0?g.lc:g.rc,contact):
       .84*toeOff-.22*tree+.31*gather-.52*tuck-.21*relief+.81*bound*pace.kick-.32*hock-.22*grip.hook*climb;
     const flexToes=rail*pace.roll*(front?.339:.257)*(1-contact);
     const curl=swim?.73-.64*cos(stroke):hand?hand.curl:lerp(curlBase+flexToes+.091*(1-cycle)*hangingGrip+.089*plant+heel,front?.304+.049*j:PI-.336+.052*j,reachOut);
     const hindTurn=front?.188*bank*cycle+contact*(swivel-.18*j)-j*(.24*seat*(1-engaged)*(1-build)+.31*rest):tree*smooth(-s.rise)*(1-.55*grip.lift)*j*1.94+j*.217*seat;
     const toeAngle=hand?hand.angle:hindTurn+j*plant*(front?.17:.135)+.22*lateralStep*palm+j*.28*flexToes
       +j*((front?-.12:.19)*carry+(front?.15:-.23)*relief+.126*grip.open*climb);
     const span=add(times(forward,cos(toeAngle)),x,sin(toeAngle));
     const sideAxis=unit(cross(span,padNormal)),flat=cross(padNormal,sideAxis);
     const pawForward=add(times(flat,cos(curl)),padNormal,-sin(curl)),pawUp=cross(sideAxis,pawForward);
     const pad=(at,w,h,d,c,mat,k)=>m.ell(at,[w*size,h*size,d*size],c,mat,k,sideAxis,pawUp,pawForward);
     if(shade)shade.set(foot,15+(j<0?0:6)+(front?3:0));
     // Four short fingers in front, five longer toes behind. The heel
     // spreads as it takes weight, with shorter digits along the edges.
     const loadPad=clamp(planted+pressure+(front?chestCatch:hipCatch),0,1);
     pad(foot,(front?.045:.054)+.004*loadPad,.033-.003*loadPad,front?.053:.083,coat,M.fur,10);
     const digits=front?4:5;
     for(let k=0;k<digits;k++){
       const off=k-(digits-1)*.5;
       // Flex the digits into the curved bark from the sides in. On
       // approach the foreclaws open, then wrap around the branch.
       const pressDigit=tree*(1-grip.lift)*smooth((grip.draw+.27*grip.hook-.052*(1.5-off))/.51);
       const gripLog=log*(1-pace.lift)*(.54+.24*j*off);
       const clasp=plant*(.42+.073*off*j+.12*hangingGrip);
       const hookIn=(grasp&&front?.76:0)+clasp+gripLog+.59*pressDigit+pressure*(.69+.38*abs(off))+.32*grip.hook*climb+(front?.8*chestCatch:.56*hipCatch);
       const spread=.018+.002*loadPad+.006*tree*(1-grip.lift)+.006*splay+
         .008*fingers-.003*fold+.004*gripLog+.009*reachOut+palm*(.002+.005*cycle);
       const edge=abs(off)/(front?1.5:2);
       const toe=add(add(add(foot,sideAxis,off*spread*size),pawForward,
         size*((front?.047:.073)-.014*edge*edge+.009*fingers-.005*hookIn+.006*pressDigit)),
         pawUp,size*(.008*splay-.009*hookIn-.004*pressDigit-.009*loadPad));
       pad(toe,.0128-.001*edge,.014,.032-.003*edge,0x9e461e,M.fur,6);
       {
         const tip=add(add(toe,pawForward,size*.024),pawUp,.005*size);
         const hook=(reach,depth)=>add(add(tip,pawForward,reach*size),pawUp,-depth*size);
         m.tube([tip,hook(.015,.002+.003*hookIn),hook(.024-.004*hookIn,.016+.013*hookIn-.008*fingers)],
           [.0077*size,.0056*size,.00064*size],k=>k===0?0x552c1a:k===1?0x966347:0xd9ae79,M.gloss,detail?4:3)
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
 if(off<.56&&(!s.atHearth||sleep<.32))harness(m,mix(pelvis,shoulder,.72),x,back,spine,size,detail,soar+.51*float);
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
 }else if(!s.atHearth||sleep<.32)satchel(m,bag,flap,stud,x,clothUp,clothForward,size,s.practice?.open)
 if(paws.length===2)return add(add(mix(paws[0],paws[1],.5),forward,.044*size),up,.061*size)
}
