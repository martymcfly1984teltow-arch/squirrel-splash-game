import {stepCrown} from './branch-step.js';
import {stepPath,stepPads} from './ground-step.js';
import {isGroundJump} from './ground-lens.js';
export {padTiming} from './ground-step.js';
import {regions,stepRegion,tripPlan,slippery,spanAt,gaps} from './districts.js';
import {LOG,logX,logHeight,logSlope,onLog,nearLog,boardLog,stepLog,logAction} from './windfall.js';
import {collectTimber,hasTimber} from './seasons.js';
export {LOG,logX,logHeight,logSlope,atHeel,atTip,nearLog} from './windfall.js';
export const canCutLog=s=>s.axe&&!hasTimber(s,LOG.id);
import * as Valley from './valley.js';
import {BUILD_TIME,cues,mark} from './assembly.js';
export {BUILD_TIME,buildLabel,buildView} from './assembly.js';
export * from './districts.js';
import {field,archive,sky,trailLife,owns,curios,splash,tracking,traceItem,parts,cargo,inForest,ALL_PARTS,pocket,turnBack} from './seasons.js';
import {react,repertoire,lowerPaws,RELEASE} from './reactions.js';
import {LENGTH,LEGACY_LENGTH,OVER,UNDER,HALF_DECK,WATER,BANK,MERGE,CHANNEL,LOG_START,LOG_END,spans,stops,dens,station} from './course.js';
export * from './course.js';
export * from './hearth.js';
export * from './seasons.js';
export {react,repertoire,GROOM,attention,reactionText,reactions} from './reactions.js';
// Distance follows the figure-eight trail. x is local to the current path, so the
// player can keep walking straight through bends or explore either verge.
export const stemWidth=h=>.403-.0063*h+.25*smooth((1.37-h)/1.31);
export const GOAL=curios.length,FORK=station(39),JOIN=station(72),HEIGHT=12;
export const HAMMER='sammy-waldlauf.hammer.1';
export const AXE='sammy-waldlauf.axe.1';
export const treasure={kind:'hammer',den:1,z:station(79.14),x:.86,side:1};
export const axe={kind:'axe',den:0,z:dens[0].z+3.06,x:-.83,side:-1};
export const denTools=[axe,treasure];
// Timing is shared by the hands, loose soil, sound, lens and reward.
export const SCOOP=.245, STROKES=5, RAKE=.51, REVEAL=RAKE+SCOOP*STROKES, DIG_TIME=REVEAL+.86;
export const SAVE='sammy-waldlauf.trail.1';
export const CHARGE=.7,LOAD=.34,SETTLE=1.08;
export const speeds=[1.24,2.78,5.25],paces=['Gehen','Laufen','Sprint'];
export const SPRINT_PULL=1.61;
const crossingSpeeds=[1.16,2.36,3.54],limbSpeeds=[1.21,2.72,3.8],gripSpeeds=[.59,1.32,1.87];

// Return the multiplier for the steering vector. At a constant pull the
// speed is the same in every direction. A finger can travel past the knob,
// while a physical stick ends at one. Both have a steady jogging interval.
function paceRate(s,i,rates=speeds){
 if(i.sprint)return rates[2];
 if(!i.analog||s.intent)return rates[s.paceId];
 const touch=i.pull!=null;
 const amount=touch?i.pull:Math.min(1,Math.hypot(i.x,i.z));
 const [walk,run,fast]=rates;
 // Match the gentle initial response, then flatten the slope at walking pace.
 if(amount<=.4)return walk/.45;
 if(amount<.5)return walk*(1-(.5-amount)**2/.09)/amount;
 const start=touch?.83:.69,end=touch?1.26:.81,edge=touch?SPRINT_PULL:1;
 const speed=amount<start?mix(walk,run,smooth((amount-.5)/(start-.5))):
   mix(run,fast,smooth((amount-end)/(edge-end)));
 return speed/Math.min(1,amount)
}
// The two hollow trunks span the full width of the trail. The render mesh
// and the collision surfaces share these radii and the same centre line.
export const PORTAL=1.74, OUTER=2.68, INSIDE=1.08, DECK=1.32;
export const roofHeight=x=>.47+1.97*Math.sqrt(Math.max(0,1-(x/OUTER)**2));
// A fallen limb on the outside of the bend. Its heel clears the first
// buried acorn and its shoulder meets the existing roof without a step.
export const OAK_RAMP={foot:1.04,lip:dens[0].z,width:.22};
const rampProgress=z=>smooth((z-OAK_RAMP.foot)/(OAK_RAMP.lip-OAK_RAMP.foot));
export const rampX=z=>-2.13+1.03*rampProgress(z);
export const rampHeight=(z,x=rampX(z))=>rampProgress(z)*roofHeight(x);
export const onRamp=s=>s.mode==='roof'&&s.den===dens[0]&&s.z<OAK_RAMP.lip&&!s.vault?.roof&&!s.vault?.exit;
function rampLimit(z){
 const clear=smooth((z-OAK_RAMP.foot-.34)/.53)*smooth((OAK_RAMP.lip-z-.25)/.79);
 return mix(-2.35,rampX(z)+.55,clear)
}
const previousLevels=[[3.72,3.32],[7.44,8.06],[12,12]];
export const levels=[[4,4],[8,8],[12,12]];
export const SPAN=4.78; // V26 spacing for migration and the Canvas overview
// Walking distance is radial. Project only the component towards the
// opposite trunk onto the route. One metre along an oblique limb is
// still one metre under the paws.
export const reachFor=(tree,k)=>tree.reach[k];
export const reachAlong=(t,k)=>t.stations[k].along*t.span/t.chord;
export const gapFor=(k,t,j=k)=>t.span-reachAlong(t,k)-reachAlong(partner(t),j);
export function landingDistance(tree,k,target=k){
 const a=tree.stations[k],b=partner(tree).stations[target];
 return Math.hypot(tree.chord-a.along-b.along,a.side+b.side)
}
// Distance back from the tip in trail coordinates. At a tree Sammy
// clears the bark by 58 cm, including on inside curves of the trail.
export const limbLength=(t,k)=>Math.max(0,reachFor(t,k)-.58*t.span/t.chord);
export const limbFraction=(t,k,inset=0)=>(t.stations[k].along*(1-inset/t.reach[k])-Math.sin(t.stations[k].yaw)*branchCurve(t,k,inset))/t.chord;
export const woodLeft=s=>(s.inset||0)*s.tree.chord/s.tree.span;
// The last load-bearing ring supports the paws. The unbranched end
// beyond that ring is shared by the bark mesh and the Canvas silhouette.
export const tipRadius=(t,k)=>.189-.022*k+.004*Math.sin(2.4*t.id+.77*k);
export const tipScale=u=>1-u*(.52+.48*u);
// Cross-section of the walkable wood in metres. The same rings are
// used to build the bark and to place the paws around its circumference.
export function woodRadius(t,k,inset){
 const g=branchProfile(t,k),u=clamp(inset/g.reach,0,1);
 // Longer limbs thicken at the trunk. Keep the transition smooth even
 // on short branches, where a fixed-length taper can create a bulge.
 const lip=tipRadius(t,k)+.015*smooth(u*g.length/.37);
 return mix(lip,g.girth,u*(1+.14*(1-u)))
}
// Leave space for the shoulders next to the trunk and for a flat
// take-off at the narrow end. The inner margin is used to turn upright.
function gripRoom(s){
 const {tree:t,band:k,inset}=s,left=woodLeft(s);
 return Math.min((limbLength(t,k)-inset)*t.chord/t.span-.07,
   left-.08,(woodRadius(t,k,inset)-.166)*16)
}
// On compact limbs shorten the recovery zone at both ends, preserving
// the minimum bark diameter and the margins for the claws themselves.
export const gripMargin=s=>Math.min(.32,.23*(branchProfile(s.tree,s.band).length-.58));
export const canWrap=s=>s.mode==='top'&&s.perch===1&&s.perched&&!s.impact&&gripRoom(s)>gripMargin(s);
export const branchHeight=(t,k)=>t.spur?2.5+1.5*k:levels[k][t.branch];
export const metres=n=>String(+n.toFixed(1)).replace('.',',')+' m';
export function rung(s){
 if(s.mode!=='climb'||s.perch>.1||s.hook)return -1;
 return levels.findIndex((a,k)=>k!==2&&Math.abs(branchHeight(s.tree,k)-s.alt)<(s.tree.spur?.71:1.17))
}
export function mouth(s){
 if(s.homeRun||s.mode!=='walk'||s.h||s.bound||s.bridge)return null;
 for(const d of dens)for(const dir of [1,-1]){
   const z=dir>0?d.z:d.end,gap=(z-s.z)*dir;
   if(gap>=-.001&&gap<=3.35&&(dir*s.dz>=-.1||gap<.24))return {d,dir,z,gap}
 }
 return null
}
export const inDen=s=>s.mode==='den'||(s.mode==='digging'&&!!s.den);
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const smooth=t=>(t=clamp(t,0,1),t*t*(3-2*t));
// Widen the shoulders before the two Y junctions and keep a shared
// stretch past the centre line for a last, gentle course correction.
export const flare=z=>Math.max(...[FORK,JOIN,WATER,MERGE,...LINKS].map(k=>1-smooth((Math.abs(z-k)-2.15)/3.82)));
export const forkAhead=s=>s.homeRun||s.side||s.mode!=='walk'&&s.mode!=='den'||s.bridge?0:
 s.z>=FORK-6.35&&s.z<=FORK&&s.dz>=-.1?1:s.z>=JOIN&&s.z<=JOIN+6.35&&s.dz<=.1?-1:0;
export const split=z=>4.35*smooth((z-FORK)/10)*smooth((JOIN-z)/10);
// The loop consists of four straight tangents and two matching circular bends.
// Use distance along the trail for input and saves, world coordinates for the
// map and camera. The two visits to the centre have separate elevations.
export const LINKS=[47,64].map(station);
// Only the creek cascades between the two footbridges. The banks
// follow the same gentle slope underneath all seven pools.
export const SOURCE=LINKS[0]-.28,SINK=LINKS[1]+.83;
const brookHigh=1.08,brookFall=1.68,abutment=1.2;
const crest=LINKS[0]+abutment,foot=LINKS[1]-abutment;
// The sound and the lens use the fall of the banks over several
// metres so they never pulse with individual water ripples.
export const brookGrade=z=>smooth((elevation(z-1.6)-elevation(z+1.6))/.48);
export function brookAt(z){
 if(z<SOURCE||z>SINK)return null;
 const t=z-SOURCE,edge=smooth(t/2.4)*smooth((SINK-z)/2.4);
 const x=edge*(.55*Math.sin(.53*t)+.21*Math.sin(1.48*t));
 const width=Math.min(split(z)-2.4-Math.abs(x),.58+edge*(.16+.135*Math.cos(t*1.41)+.067*Math.sin(2.84*t)));
 const fall=7*hillside((z-crest)/(foot-crest)),pool=Math.floor(fall);
 const drop=smooth((fall-pool-.43)/.14);
 const y=brookHigh-.23-brookFall/7*(pool+drop);
 return {x,width,y,rapid:4*drop*(1-drop)}
}
const centre=1.65,tangent=Math.sqrt(centre*centre-1),angle=Math.asin(1/centre);
const radius=LENGTH/(2*(2*tangent+Math.PI+2*angle));
const straight=radius*tangent,co=Math.cos(angle),si=Math.sin(angle);
export function routePoint(z,side=0,lane=0){
 const t=((z-UNDER)%LENGTH+LENGTH)%LENGTH;
 const mirror=t<LENGTH/2?1:-1,d=t% (LENGTH/2);
 let x,y,tx,ty;
 if(d<straight){tx=co;ty=-si;x=d*tx;y=d*ty}
 else if(d>LENGTH/2-straight){tx=-co;ty=-si;x=(d-LENGTH/2)*tx;y=(d-LENGTH/2)*ty}
 else{
   const a=(d-straight)/radius-angle;
   tx=Math.cos(a);ty=Math.sin(a);
   x=radius*(centre+ty);y=-radius*tx
 }
 const offset=side*split(z)+lane;
 return {x:x*mirror-ty*offset,y:y+tx*mirror*offset,tx:tx*mirror,ty}
}
// The home circuit is tangent to the right verge at station zero. Positive
// lateral input is towards the tree. Arc length lives in its own coordinate
// system, never advancing the main quest or crossing the finish line.
const OLD_RING=5*Math.PI*2;
export const HOME_RADIUS=5.55,HOME_LENGTH=2*Math.PI*HOME_RADIUS,HOME_WIDTH=5.16,HOME_LIMIT=2.16;
export const HOME_GATE=HOME_LENGTH-3.65;
export const exits=[.156,.335,.527,.708].map((turn,id)=>({id,z:turn*HOME_LENGTH,destination:regions[id]}));
export const wrapHome=z=>((z%HOME_LENGTH)+HOME_LENGTH)%HOME_LENGTH;
export const homeGap=(z,target)=>wrapHome(z-target+HOME_LENGTH/2)-HOME_LENGTH/2;
// A bay between the last gate and the front steps. Its extra walking
// space, terrain edge, planting and jump limit all follow the same curve.
export const bench={kind:'bench',z:HOME_GATE-3.08,x:1.72};
export const basket={kind:'basket',z:HOME_GATE+2.84,x:2.48};
const homeStops={
 bench:{z:bench.z+.64,x:.887,yaw:2.03},
 basket:{z:basket.z-.79,x:.88,yaw:1.16},
 ring:{z:HOME_GATE,x:.08},room:{z:HOME_GATE,x:1.54}
};
// Convert the spot just behind the worktop to the curved home path.
const radiusAtBench=HOME_RADIUS-bench.x-mark.x;
const stanceAngle=Math.atan2(-mark.z,radiusAtBench);
const stance={z:bench.z+HOME_RADIUS*stanceAngle,x:HOME_RADIUS-Math.hypot(radiusAtBench,mark.z)};
export const apron=z=>1-smooth((Math.abs(homeGap(z,bench.z+.32))-1.04)/1.04);
export const outerLimit=z=>HOME_LIMIT+1.57*apron(z);
export const byBench=s=>!!s.homeRun&&!s.ascent&&!s.region&&s.mode==='walk'&&
 Math.abs(homeGap(s.z,bench.z))<1.38&&s.x>-.16;
export const byBasket=s=>!!s.homeRun&&!s.ascent&&!s.region&&s.mode==='walk'&&
 Math.abs(homeGap(s.z,basket.z))<1.27&&s.x>-.52;
// A closed gate still has a place in the forest, but never offers travel.
export const homeGate=s=>s.region||s.ascent?null:exits.find(b=>Math.abs(homeGap(s.z,b.z))<1.6);
export function homeBranch(s){
 const gate=homeGate(s);
 return gate?.destination.open?gate:null
}
// Both approaches share the full mouth of the clearing. Stop short
// of the hollow trunk so that the door retains its own controls.
// The return side opens out early. The other end stops at the hollow.
export const APPROACH=3.78,RETURN=5.1;
const forestMouth=z=>z<APPROACH||z>LENGTH-RETURN;
export const homeJunction=s=>!s.homeRun&&s.mode==='walk'&&!s.bound&&!s.h&&!s.charging&&!s.intent&&
 forestMouth(s.z);
export const homeCentre=routePoint(0,0,HOME_RADIUS+2.18);
// Ease the far shoulder around the projecting cheek of the hollow.
// The inverse uses the same scale, so a change of path never relocates Sammy.
export function ringScale(z){
 const t=homeGap(z,0);
 return 1-.114*smooth((t-.53)/3.48)*(1-smooth((t-4.01)/3.48))
}
export function homePoint(z,lane=0){
 const t=z/HOME_RADIUS,c=Math.cos(t),v=Math.sin(t),a=homeCentre;
 const tx=a.tx*c-a.ty*v,ty=a.ty*c+a.tx*v;
 const radius=(HOME_RADIUS-lane)*ringScale(z);
 return {x:a.x+ty*radius,y:a.y-tx*radius,tx,ty}
}
export function aroundHome(run,atDoor=true){
 if(run.homeRun)return run;
 const s=createBase();
 const z=run.z>LENGTH-RETURN?run.z-LENGTH:run.z;
 const facing=!atDoor&&run.reverse>.5?-1:1;
 return Object.assign(s,{homeRun:run,z:atDoor?HOME_GATE:wrapHome(z),openingPose:0,
   album:run.album,sky:run.sky,hammer:run.hammer,axe:run.axe,found:run.found,visited:run.visited,round:run.round,
   paceId:run.paceId,camera:run.camera,gentle:run.gentle,repertoire:run.repertoire,damp:run.damp,wetPaws:run.wetPaws,tailBits:run.tailBits,
   yaw:facing<0?Math.PI:0,reverse:+(facing<0),dz:facing,homeDistance:0})
}
// The two paths overlap in a clearing. Transfer the world point and the
// tangent frame, never a fixed spawn position or a fresh input state.
function polar(p){
 const a=homeCentre,dx=p.x-a.x,dy=p.y-a.y;
 const angle=Math.atan2(dx*a.tx+dy*a.ty,dx*a.ty-dy*a.tx);
 const z=wrapHome(angle*HOME_RADIUS);
 return {z,x:HOME_RADIUS-Math.hypot(dx,dy)/ringScale(z)}
}
function projectTrail(p){
 let z=0;
 for(let j=0;j<6;j++){
   const a=routePoint(z);
   z+=(p.x-a.x)*a.tx+(p.y-a.y)*a.ty
 }
 const a=routePoint(z);
 return {z:z<0?z+LENGTH:z,x:(p.y-a.y)*a.tx-(p.x-a.x)*a.ty}
}
export const clearing=s=>!!s.homeRun&&!s.region&&!s.ascent&&Math.abs(homeGap(s.z,0))<4.46;
// The last step towards the actual door is deliberately radial. Even
// on the inner edge of the loop a held diagonal keeps running past it.
export const atDoor=(s,input)=>!!s.homeRun&&!s.region&&!s.ascent&&s.status==='play'&&s.mode==='walk'&&
 !s.bound&&!s.charging&&!s.h&&!s.transit&&!s.seekDoor&&!(s.doorGrace>0)&&Math.abs(homeGap(s.z,HOME_GATE))<.87&&s.x>1.49&&
 Math.abs(input.z)<.29&&input.x*heading(s)>.57;
export const intoCircle=s=>polar(routePoint(s.z,0,s.x));
export const intoForest=s=>projectTrail(homePoint(s.z,s.x));
function carry(s,n,at,from,to){
 const d=delta(Math.atan2(from.ty,from.tx),Math.atan2(to.ty,to.tx));
 const c=Math.cos(d),a=Math.sin(d);
 n.pathDir=s.pathDir;n.pullAction=s.pullAction;
 for(const key of ['walk','time','gait','strideFactor','strideTurn','drive','still','creep','coast','rapid','lead','sway','damp','plume','plumeSpeed',
   'tailBase','tailBaseRate','tailTip','tailTipRate','furFlow','furRate','ruffSway','ruffRate',
   'braking','anticipate','bank','bankRate','bagSwing','bagVelocity','heave','heaveRate','touchTime','touchForce','compression','wetPaws','tailBits',
   'shakeAt','shakeDue','listen','callAt','poise','rest','reverse','spin','speed','steer','duck','crouch','sky','album','camera','gentle'])
   if(s[key]!==undefined)n[key]=s[key];
 Object.assign(n,at,{openingPose:0,dx:c*s.dx+a*s.dz,dz:c*s.dz-a*s.dx,vx:c*s.vx+a*s.vz,vz:c*s.vz-a*s.vx,
   yaw:s.yaw+d,orbit:{...s.orbit},handoff:.48,wait:0,shift:0,blend:0,traces:s.traces.slice(),lastSwitch:s.time});
 return n
}
export function crossMeadow(s,enter,button=false){
 if(s.mode!=='walk'||s.h||s.bound||s.charging||s.transit||s.intent||s.groom||s.status!=='play')return s;
 if(enter&&homeJunction(s)){
   const at=intoCircle(s);
   if(!button&&(at.x< -outerLimit(at.z)||at.x>HOME_LIMIT))return s;
   const n=aroundHome(s,false);
   if(button){
     n.enterArc=at.x;
     at.x=clamp(at.x,-.82,.82)
   }
   return carry(s,n,at,routePoint(s.z),homePoint(at.z))
 }
 if(!enter&&clearing(s)){
   const at=intoForest(s);
   if(at.x>2.35||at.x< -2.35||!forestMouth(at.z))return s;
   if(at.z<APPROACH&&at.x>doorWidth(dens[0].z-at.z))return s;
   const old=s.homeRun;
   if(button&&(!homeJunction(old)||old.status!=='play'))return s;
   const n=homeJunction(old)?backToRun(s):Object.assign(createBase(),{
     found:old.found,banked:old.banked,hammer:old.hammer,axe:old.axe,round:old.round,crossed:old.crossed,visited:old.visited,repertoire:old.repertoire,paceId:s.paceId
   });
   if(at.z>LENGTH-RETURN&&old.z<LENGTH/2)n.backLoop=true;
   if(at.z<APPROACH)n.backLoop=false;
   return carry(s,n,at,homePoint(s.z),routePoint(at.z))
 }
 return s
}
// The shortcuts drive the same locomotion as the thumbstick. They are
// interrupted by the first deliberate input and never change world position.
export function guideHome(s,target){
 if(target!=='forest'&&!Object.hasOwn(homeStops,target))return false;
 if(s.region||s.ascent||s.mode!=='walk'||s.bound||s.charging||s.h||s.intent||s.groom||s.transit||s.assembly||s.status!=='play')return false;
 if(!s.homeRun&&!homeJunction(s))return false;
 if(target==='forest'&&!s.homeRun)return false;
 s.seekDoor=target==='forest'?null:target;
 s.headToTrail=target==='forest';
 s.walkToStart=false;s.reachedDoor=false;s.duck=false;
 return true
}
// The selected direction is discrete. Never use the interpolated angle of
// the camera to decide if a held stick should turn the player again.
export const heading=s=>s.mode==='water'?s.waterDir:s.pathDir??(s.reverse>.5?-1:1);
export function navigate(s,dt,input,emit){
 if(s.status!=='play')return s;
 const water=s.mode==='water';
 const axis=water&&Math.abs(input.z)<.16&&Math.abs(input.x)>.26?input.x:input.z;
 if(axis>-.1)s.pullAction=null;
 if(s.valley?.climbing){
   // Keep a continuous walk from the summit moving down the wall. Once
   // released, the vertical stick is literal again: up climbs, down descends.
   if(axis<.1)s.valley.descending=false;
   if(axis<-.1){s.pathDir=-1;s.pullAction='turn'}
   else if(axis>.1&&!s.valley.descending)s.pathDir=1;
   return travel(s,dt,s.valley.descending?{...input,z:-axis}:input,emit)
 }
 if(s.valley?.swing!=null)return travel(s,dt,input,emit);
 if(s.ascent||s.region&&!s.valley||high(s)||s.mode==='drop'||s.assembly||s.mode==='digging'||s.chop||s.logCut){
   // Down on a trunk means descend. Do not spend the same press on
   // another turn when the feet reach the path.
   if(axis<-.2)s.pullAction='busy';
   return travel(s,dt,input,emit)
 }
 if((s.seekDoor||s.headToTrail||s.walkToStart||s.intent)&&Math.hypot(input.x,input.z)<=.15){
   s.pathDir=undefined;
   return travel(s,dt,input,emit)
 }
 let dir=heading(s);
 const pulling=axis<-.24&&(water||-axis>=Math.abs(input.x)*.5);
 if(pulling&&!s.pullAction&&!s.bound&&!s.flight&&!s.vault&&!s.transit&&!s.dragAim){
   dir=-dir;s.pullAction='turn';
   turnBack(s);s.wishUntil=0;s.laneStart=null;
   s.dx=0;s.dz=dir;
   if(water){s.waterDir=dir;s.pace=0;s.wait=Math.max(.135,s.wait)}
   emit('turnAround')
 }
 s.pathDir=dir;
 const forward=axis<0?(s.pullAction==='turn'?-axis:0):axis;
 const z=forward*dir,x=water?0:input.x;
 return travel(s,dt,z===input.z&&x===input.x?input:{...input,z,x},emit)
}
// Travel takes a route coordinate for z. Guided walks already supply
// their own world-space x, while manual steering follows the new view.
export function travel(s,dt,input,emit){
 if(s.doorGrace>0)s.doorGrace-=dt;
 let steer=false;
 if(s.walkToStart||s.headToTrail||s.seekDoor){
   const interrupt=Math.hypot(input.x,input.z)>.18||s.mode!=='walk'||s.bound||s.charging||s.intent||s.groom||s.transit;
   if(interrupt){
     s.seekDoor=null;s.headToTrail=s.walkToStart=false
   }else if(s.seekDoor){
     if(!s.homeRun){
       const gap=s.z>LENGTH*.5?s.z-LENGTH:s.z;
       input={z:clamp(-gap*1.25,-1,1),x:1-smooth((Math.abs(gap)-.81)/.86)}
     }else{
       const goal=homeStops[s.seekDoor],gap=homeGap(s.z,goal.z),enter=s.seekDoor==='room';
       const reach=goal.x;
       if(Math.abs(gap)<.32&&Math.abs(reach-s.x)<.12){
         s.reachedDoor=enter;s.seekDoor=null
       }else{
         const lane=mix(reach,.06,smooth((Math.abs(gap)-.26)/1.13));
         input={z:clamp(-gap*2.85,-1,1),x:clamp((lane-s.x)*3,-1,1)}
       }
     }
     steer=true
   }else if(s.headToTrail){
     const gap=homeGap(s.z,0);
     input={z:clamp(-gap*1.92,-1,1),x:-.93*smooth((2.35-Math.abs(gap))/.8)};
     steer=true
   }else if(s.walkToStart){
     const gap=s.z>LENGTH*.5?s.z-LENGTH:s.z;
     if(gap*s.walkToStart>=.91)s.walkToStart=false;
     else{input={z:s.walkToStart,x:-.72*smooth(s.x/.93)};steer=true}
   }
 }
 const reverse=s.pathDir!=null?s.pathDir<0:input.z<-.16||Math.abs(input.z)<=.16&&s.reverse>.5;
 const mirror=!steer&&reverse&&(!s.region||s.valley)&&!s.ascent&&['walk','den','roof','fork'].includes(s.mode);
 let i=mirror?{...input,x:-input.x}:input;
 // At the tips of the clearing a radial step would miss the other
 // road. Guide a held lateral input around the lip, in either view.
 if(!steer&&s.mode==='walk'&&!s.bound&&!s.h&&Math.abs(i.z)<.43&&Math.abs(i.x)>.32){
   if(clearing(s)&&i.x<0&&s.x<-.8){
     const gap=homeGap(s.z,0);
     if(Math.abs(gap)>2.35)i={...i,z:-Math.sign(gap)*Math.abs(i.x)*.89}
   }
 }
 // A sustained reach into the mouth of a crosswalk commits the crossing.
 // An ordinary diagonal correction must still leave room to run past it.
 if(s.mode==='walk'&&s.side&&-s.side*i.x>.56&&s.x*s.side<-.46&&s.time>(s.linkFree??-1)&&passageAt(s)?.kind==='link'){
   startTransit(s,emit,true)
 }
 step(s,dt,i,emit);
 if(s.region||s.ascent||s.mode!=='walk')return s;
 if(!s.homeRun&&i.x>.22&&s.x>1.31&&homeJunction(s)){
   const next=crossMeadow(s,true);
   if(next!==s&&s.seekDoor){next.seekDoor=s.seekDoor;s.seekDoor=null}
   return next
 }
 if(clearing(s)&&!s.seekDoor&&i.x<-.22&&s.x<-.96&&s.time-(s.lastSwitch??-10)>.09){
   const next=crossMeadow(s,false);
   if(next!==s&&s.headToTrail)next.walkToStart=s.reverse>.5?-1:1;
   return next
 }
 return s
}
// From the rug to the threshold, the three root steps and the ring.
// All three stretches share a reversible travel coordinate. Turning round
// changes the target, never the point where Sammy is standing.
export const PORCH=2.48,DOOR_PATH=3.78;
export const nearHomeDoor=s=>!!s.homeRun&&!s.region&&!s.ascent&&s.mode==='walk'&&
 !s.bound&&!s.charging&&!s.h&&!s.transit&&Math.abs(homeGap(s.z,HOME_GATE))<2.1;
export function beginWalk(p,run,destination,fromRing=false){
 const route=p.doorRoute;
 const ring=route?.ring??(fromRing?run:aroundHome(run.homeRun?backToRun(run):run));
 const t=route?.t??(fromRing?DOOR_PATH:p.outside?PORCH:0);
 p.doorRoute=route||{t,ring,turn:fromRing?1:0,roomX:p.roomX,roomZ:p.roomZ,roomYaw:p.roomYaw,
   look:p.outlook||0,fromRing,faceStop:p.outside&&!fromRing?1:0,back:run.homeRun&&fromRing?run.reverse:0};
 Object.assign(p.doorRoute,{destination,target:destination==='room'?0:destination==='porch'?PORCH:DOOR_PATH});
 if(fromRing){p.gait=run.gait;p.time=run.time;p.drive=run.drive;p.poise=run.poise}
 p.entering=destination==='room';p.turnIn=p.entering&&p.outside;
 p.doorTime=.277+.823*smooth((2.195-t)/.694);
 p.outside=true;p.roomTarget=null;p.groom=0;p.fade=0;p.wake=-1;p.unpack=0
}
export function doorStep(p,dt,i,emit=()=>{}){
 const r=p.doorRoute,old=r.t,dir=Math.sign(r.target-old);
 const d=Math.min(dt,Math.abs(r.target-old));
 r.t=d===Math.abs(r.target-old)?r.target:old+dir*d;
 if(!r.fromRing&&r.t<DOOR_PATH-.46){
   const wanted=r.destination==='forest'?0:i.z<-.16?1:i.z>.16?0:r.back;
   r.back=mix(r.back,wanted,1-Math.exp(-dt*12))
 }
 const stop=r.destination==='porch'||r.faceStop>0&&old<=PORCH&&dir<0;
 r.faceStop=clamp(r.faceStop+(stop?1:-1)*d*4.5,0,1);
 r.turn=clamp(r.turn+(dir<0?1:-1)*d*3.85,0,1);
 const t=r.t,door=smooth((2.195-t)/.694);
 p.time+=dt;p.doorTime=.277+.823*door;
 if((old-1.91)*(t-1.91)<=0&&old!==t&&old!==1.91)emit('latch');
 for(const mark of [1.32,1.88,2.4,2.99])
   if((old-mark)*dir<0&&(t-mark)*dir>=0)emit('step');
 const moving=smooth(t/.31)*(r.destination==='porch'?smooth((PORCH-t)/.32):1);
 p.drive+=(moving-p.drive)*(1-Math.exp(-dt*13));
 p.speed=2.05*p.drive;p.walk+=p.speed*d;p.gait=(p.gait+p.speed*d/.97)%1;
 p.poise=1-smooth(p.drive/.66);
 if(r.destination!=='room'){p.homeCare=-1;p.outlook=r.look*smooth((PORCH+.31-t)/.4)}
 if(t!==r.target)return null;
 p.doorRoute=null;p.entering=p.turnIn=false;p.outside=t!==0;
 if(t===0){
   p.roomX=r.roomX;p.roomZ=r.roomZ;p.roomYaw=r.roomYaw;p.homeCare=p.damp>.2||p.tailBits>.15?0:-1
 }
 if(t<DOOR_PATH){p.drive=p.speed=0;p.poise=1;p.still=0;return {destination:r.destination}}
 const s=r.ring;
 Object.assign(s,{gait:p.gait,time:p.time,drive:p.drive,poise:p.poise,speed:p.speed,
   wetPaws:p.wetPaws,tailBits:p.tailBits,damp:p.damp,walk:s.walk+p.walk,openingPose:0,
   vx:0,vz:0,handoff:.43,rest:0,still:0,wait:0,doorGrace:.51});
 s.headToTrail=r.destination==='forest';
 if(!r.fromRing){
   const back=r.back>.5;
   s.reverse=r.back;s.yaw=r.back*Math.PI;s.dz=back?-1:1;s.dx=0;
   s.pathDir=undefined;s.pullAction=null;
   s.vz=s.dz*p.speed
 }
 return {destination:r.destination,ring:s}
}
export function journey(run,id){
 if(!Number.isInteger(id)||!regions[id]?.open)return run;
 const trip=aroundHome(backToRun(run));
 trip.region=regions[id];trip.z=0;trip.x=0;trip.secret=false;
 if(id===1)Valley.enter(trip);
 return trip
}
export function courtyard(s){
 const circle=aroundHome(backToRun(s));
 circle.z=s.region?exits[s.region.id].z:HOME_GATE;
 return circle
}
function doorstep(run,spot){
 return Object.assign(courtyard(run),spot,{dx:Math.sin(spot.yaw),dz:Math.cos(spot.yaw)})
}
export const workshop=run=>doorstep(run,homeStops.bench);
export const atBasket=run=>doorstep(run,homeStops.basket);
export function oakClimb(run){
 const s=courtyard(run);s.ascent=true;s.alt=.24;s.rise=0;
 return s
}
export function backToRun(s){
 const run=s.homeRun;
 if(!run)return s;
 return Object.assign(run,{album:s.album,sky:s.sky,repertoire:s.repertoire,gentle:s.gentle,camera:s.camera,paceId:s.paceId,damp:s.damp,wetPaws:s.wetPaws,tailBits:s.tailBits})
}
// Integrate an eased grade at either end of a continuous slope. The
// height, slope and curvature match both the flat ends and the centre.
function hillside(u){
 if(u<=0||u>=1)return u<=0?0:1;
 const a=Math.min(u,1-u),ramp=.22,v=a/ramp;
 const rise=(a<ramp?ramp*v**3*(1-.5*v):a-.5*ramp)/(1-ramp);
 return u<.5?rise:1-rise
}
// Bring the trail up only as far as the bridge requires. Keep its
// abutments, the hollow floors and the clearing at the seam level.
export function elevation(z){
 z=(z%LENGTH+LENGTH)%LENGTH;
 if(z<=UNDER)return 0;
 if(z<crest)return brookHigh*hillside((z-UNDER)/(LINKS[0]-abutment-UNDER));
 if(z<=foot)return brookHigh-brookFall*hillside((z-crest)/(foot-crest));
 const bank=LINKS[1]+abutment;
 if(z<dens[1].z)return (brookHigh-brookFall)*(1-hillside((z-bank)/(dens[1].z-bank)));
 const start=dens[1].end,end=LENGTH-5;
 if(z<=start||z>=end)return 0;
 if(z<OVER)return 4*hillside((z-start)/(OVER-HALF_DECK-start));
 return 4*(1-hillside((z-OVER-HALF_DECK)/(end-OVER-HALF_DECK)))
}
export function passageAt(s){
 if(s.homeRun)return null;
 if(s.status!=='play'||s.transit||s.bound||s.charging||s.bridge||s.h)return null;
 if(readyBranch(s)>=0){
   const t=s.tree;
   // The open strip along the path lies clear of hollow trunks and logs.
   // A long limb can put the paws several metres past the trunk.
   // Keep the landing close to the take-off point along the trail.
   const mark=s.mode==='top'?crownPosition(s).z:t.z;
   // A connecting limb can overhang the roof of a hollow, the
   // underpass, or the end of one fork. Aim for open ground on the
   // same approach, never inside a tunnel or past the lap boundary.
   let z=clamp(t.z+1.57,mark-1.57,mark+1.57);
   if(t.spur){
     // A side route can span two distant places on the figure eight.
     // A descent always returns to the local path on this bank.
     z=clamp(t.z+Math.sign(trailDelta(t,partner(t)))*1.24,.6,LENGTH-.6);
     if(t.side)z=clamp(z,FORK+.75,JOIN-.8)
   }else if(t.link!=null){
     const next=partner(t);
     const travel=trailDelta(t,next)*smooth(s.perch)*limbFraction(t,s.band,s.inset);
     z=clamp(t.z+travel+Math.sign(travel)*1.12,.6,LENGTH-.6);
     if(t.side)z=clamp(z,FORK+.75,JOIN-.8);
     if(t.crossing)z=t.z<UNDER?Math.min(z,UNDER-3.8):Math.max(z,FORK+.75);
     for(const d of dens)if(z>d.z-.92&&z<d.end+.92)z=t.z<d.z?d.z-.92:d.end+.92
   }
   return {kind:'bough',z,x:0,side:s.side,height:branchHeight(t,readyBranch(s)),label:'Hinunter'}
 }
 if(s.mode!=='walk'||s.intent||s.groom||s.align)return null;
 if(Math.abs(s.z-OVER)<=1.53)
   return {kind:'cross',z:UNDER,x:0,side:0,height:elevation(s.z),label:'Zum Bach'};
 if(s.side)for(const edge of LINKS)if(Math.abs(s.z-edge)<=1.74)
   return {kind:'link',edge,z:edge,x:0,side:-s.side,height:0,label:'Zum Steg'};
 return null
}
function startTransit(s,emit,through=false){
 const p=passageAt(s);
 if(!p)return;
 s.pullUp=null;
 const link=p.kind==='link';
 const distance=link?Math.abs(s.x+s.side*(split(s.z)+split(p.z))):0;
 // Air time scales with the fall, with a little extra time to tuck the paws.
 const lift=p.kind==='bough'?.48:.45;
 const duration=link?distance/4.55:Math.sqrt(2*lift/12.6)+Math.sqrt(2*(lift+p.height)/12.6);
 const saved=snapshot(s);
 const direction=s.pathDir??(!s.tree&&(s.vz<-.1||s.vz<.1&&s.reverse>.5)?-1:1);
 s.transit={...p,saved,duration,lift,direction,through,perch:s.perch,impact:s.impact,
   prep:link?0:p.kind==='bough'?LOAD+.4*(1-s.perch)+Math.min(s.impact,.31)+.157*s.poise+wrapTime(s.wrap):.16,
   elapsed:0,t:0,land:0,distance,origin:s.side*split(s.z)+s.x};
 if(!link&&p.kind!=='bough')s.blend=.39;
 s.h=p.height;s.mode=link?'link':'drop';s.turn=0;s.ladder=-1;s.wait=0;s.holdStill=false;
 s.groom=s.crouch=s.still=s.vx=s.vz=s.speed=s.plant=s.buffer=0;
 if(!s.tree)s.poise=0;
 s.duck=false;s.dig=null;s.depth=0;s.intent=s.align=null;
 s.dx=link?-s.side:p.kind==='bough'?-Math.sign(s.tree.x):0;s.dz=link?0:direction;
 if(s.tree){
   s.band=saved.mode==='top'?saved.band:levels.findIndex((_,k)=>branchHeight(s.tree,k)===p.height);
   s.transit.band=s.band;
   if(saved.mode!=='top')s.inset=limbLength(s.tree,s.band);
   s.perched=true
 }
 emit(link?'stepping':'hop')
}
// The two paths cross in space, but not in trail coordinates. Keep the
// takeoff station until contact, so a leap cannot sweep through the fork,
// its treasures or any of the other landmarks between the two visits.
function launchLog(s,emit){
 // The wider gap calls for a full ballistic leap. Use the same gravity
 // for the ascent, descent and pose, including the 36 cm higher landing.
 const {lift,gravity}=LOG,height=elevation(LOG.tip)+logHeight(LOG.tip)-elevation(LOG.landing);
 const duration=Math.sqrt(2*lift/gravity)+Math.sqrt(2*(lift+height)/gravity);
 s.transit={kind:'shortcut',saved:snapshot(s),x:0,z:LOG.landing,side:0,direction:1,
   lift,height,gravity,duration,prep:LOAD,elapsed:0,t:0,land:0};
 s.h=height;s.mode='drop';s.wait=s.vy=s.speed=s.dx=s.spin=0;s.dz=1;
 s.reverse=0;s.pathDir=1;s.pullAction=null;emit('hop')
}
// Preserve ballistic lift and apex, then ease the falling time into
// the wrist plant. The old height clamp accelerated a 12 m drop just
// above the ground. This curve and its derivative reach zero together.
function boughFlight(p,t){
 const g=p.gravity??12.6,v=Math.sqrt(2*g*p.lift),seconds=t*p.duration;
 const rise=v/g;
 if(seconds<rise)return {height:p.height+seconds*(v-.5*g*seconds),vy:t?v-g*seconds:0};
 const span=p.duration-rise,u=clamp((seconds-rise)/span,0,1);
 const phase=u+u**7*(1-u),rate=1+u**6*(7-8*u);
 const high=p.height+p.lift;
 return {height:high*(1-phase*phase),vy:-2*high*phase*rate/span}
}
export const boughHeight=(p,t)=>boughFlight(p,t).height;
function transit(s,dt,emit,input){
 const p=s.transit;
 p.elapsed+=dt;
 const before=p.t;
 p.t=clamp((p.elapsed-p.prep)/p.duration,0,1);
 const t=p.t,source=p.saved;
 if(p.kind==='link'){
   const f=smooth(t);
   s.speed=(f-smooth(before))*p.distance/dt;s.walk+=s.speed*dt;
   s.z=mix(source.z,p.z,smooth(t*3));
   s.x=mix(p.origin,p.side*split(p.z),f)-s.side*split(s.z);
   if(Math.abs(input.z)>.17&&t<.77)p.direction=Math.sign(input.z);
   s.dx=-s.side*(1-smooth((t-.77)/.23));s.dz=p.direction*(1-Math.abs(s.dx));
   if(t<1)return
 }else{
   if(s.tree){
     if(s.wrap)rightSammy(s,source.wrap,p.elapsed,dt);
     else s.speed=0;
     s.backing=Math.max(0,s.backing-3.1*dt);
     const reach=clamp(p.elapsed/Math.max(.001,p.prep-LOAD),0,1);
     s.impact=p.impact*(1-smooth(p.elapsed/.31));
     s.perch=mix(p.perch,1,reach);s.alt=mix(source.alt,p.height,smooth(reach))
   }
   // Continuous parabolic flight, measured above the destination. The last
   // part is absorbed by the front paws and haunches, with no second jump.
   const shortcut=p.kind==='shortcut';
   if(p.kind==='bough'){
     const flight=boughFlight(p,t);
     s.h=flight.height;s.vy=flight.vy
   }else{
     const g=p.gravity??12.6,v=Math.sqrt(2*g*p.lift),seconds=t*p.duration;
     const height=p.height+seconds*(v-.5*g*seconds);
     const soft=clamp(height/1.26,0,1);
     s.h=shortcut?height:Math.max(0,height)*soft*(2-soft);
     s.vy=t?(v-g*seconds)*(shortcut?1:soft*(4-3*soft)):0
   }
   if(p.kind!=='cross'&&!shortcut){
     const f=s.tree?t*(1+.68*t*(1-t)):t;
     s.z=mix(source.z,p.z,f);s.x=mix(source.x,p.x,f)
   }
   if(s.tree){s.dx=-Math.sign(s.tree.x)*(1-smooth(t));s.dz=p.direction*(.58+.42*smooth(t))}
   if(t<1)return;
   s.h=s.vy=0;s.z=p.z;s.x=p.x;
   if(before<1){
     if(shortcut){s.yaw=s.spin=0;s.backLoop=false}
     s.plant=s.tree?.185+.065*p.height/HEIGHT:.25;emit('land')
   }
   p.land=clamp((p.elapsed-p.prep-p.duration)/(s.tree?.4:.28),0,1);
   if(p.land<1)return;
   s.blend=s.tree?0:.43
 }
 s.x=p.x;s.z=p.z;s.side=p.side;s.mode='walk';s.transit=null;s.tree=null;
 s.speed=s.spin=s.shift=s.vx=s.vz=s.dx=0;s.dz=p.direction;
 if(p.kind==='bough'){s.reverse=+(p.direction<0);s.yaw=Math.PI*s.reverse}
 if(p.kind==='link')s.linkFree=s.time+.5;
 s.perched=s.landed=false;s.perch=s.alt=s.branch=0;s.gait=.32;s.regrip=.56;
 s.rest=.14;s.wait=.053;s.pref=0;s.bridge=false;s.h=s.vy=0;
 if(p.kind==='link'&&p.through&&Math.abs(input.z)>.15){
   s.wait=0;s.speed=Math.min(2.42,speeds[s.paceId])*Math.min(1,Math.abs(input.z));
   s.vz=p.direction*s.speed;s.handoff=.28
 }
 if(p.side)s.visited|=p.side>0?2:1;
 collect(s,finds.find(o=>o.kind==='nut'&&onPath(s,o)&&dist(s,o)<.72),emit);
 emit(p.kind==='shortcut'?'onDeck':'ground')
}
// Each trunk keeps its save ID and each original crossing its gold acorn.
// The return limbs join the far side of one pair to the next near side.
const oldOffset=3.75;
const v47Stations=[13.2,179.7,55.26,71.9,100.88,130.75,19.65,168.93,65.8,82.6,108.12,146.75,115.85,123,26.86,35.04];
const oldStations=[13.2,168.93,61.69,64.04,100.88,130.75,19.65,176.79,68.43,76.45,108.12,146.75,115.85,123,154.17,161.26];
// First and last station, path side and the V26 landmark. IDs also key
// the gold acorns and saved grips. No trees on the lower trail at UNDER.
const pairs=[
 [-2.08,13.2,19.96,0,9], [-2.04,168.93,179.7,0,36.08],
 [-1.95,54.95,64.28,-1,53], [-1.95,72.05,83.17,1,56],
 [-1.98,100.88,108.12,0,82], [-2.04,OVER-HALF_DECK,OVER+HALF_DECK,0,114.75],
 [-1.94,115.85,123,0,93.1], [-1.99,26.86,35.04,0,122.46]
].map(([x,z,end,side,old],pair)=>{
 const first=pair===1?7:pair<6?pair:12+2*(pair-6),second=pair===1?1:pair<6?pair+6:first+1;
 const verge=pair===7?1.44:-x;
 const a=routePoint(z,side,x),b=routePoint(end,side,verge);
 const span=Math.hypot(end-z,verge-x),chord=Math.hypot(b.x-a.x,b.y-a.y);
 const oldZ=station(old),oldLane=pair===0?1.96:Math.abs(x);
 const trunk={x,z,side,id:first,pair,branch:0,kind:'oak',span,chord,oldZ};
 return [trunk,{...trunk,x:verge,z:end,id:second,branch:1,oldZ:oldZ+Math.sqrt(SPAN**2-4*oldLane*oldLane)}]
});
export const trees=pairs.flat().sort((a,b)=>a.id-b.id);
export const bridgeOak=t=>Math.abs(t.z-OVER)===HALF_DECK;
// World chords, not road distances, set the span over the creek,
// the bends and the join across station zero. Both directions use
// the same pair of endpoints, including when restoring a saved grip.
export const circuit=pairs.flat().sort((a,b)=>a.z-b.z);
const links=[];
for(let i=1;i<circuit.length;i+=2){
 const a=circuit[i],b=circuit[(i+1)%circuit.length];
 const p=routePoint(a.z,a.side,a.x),q=routePoint(b.z,b.side,b.x);
 const chord=Math.hypot(q.x-p.x,q.y-p.y);
 const crossing=a.z<UNDER&&b.z>UNDER;
 for(const [t,to] of [[a,b],[b,a]])links[t.id]={...t,link:to.id,span:chord,chord,crossing}
}
// The secondary routes use independent wood, but share the same trunks
// and save IDs. The middle fork connects to the 4 m circuit at both ends.
// Each pair gives the trunk IDs and [setback from midpoint, lateral
// offset] in the local frame of each end, from the lowest to highest.
const sideRoutes=[
 [0,14,[[2.54,-.22],[2.53,-1.08],[3.55,-3.11]],[[2.35,1.35],[2.36,2.33],[2.38,.60]]],
 [4,12,[[2.35,-1.46],[2.35,-2.71],[2.43,-4.73]],[[2.35,1.92],[3.16,4.2],[2.63,3.09]]],
 [10,13,[[2.59,1.47],[2.62,.73],[2.38,3.55]],[[2.36,-.69],[2.35,.04],[2.48,-4.05]]],
 [11,2,[[2.49,-.66],[2.51,-.04],[2.50,.58]],[[2.52,.58],[2.54,-.27],[2.51,1.30]]],
 [15,5,[[2.47,.04],[2.49,.73],[2.42,-.67]],[[2.57,-.20],[2.54,-.90],[2.56,.47]]]
];
export const spurs=[],spurAt=t=>byTrunk[t.id];
const byTrunk=[];
for(const [a,b,near,far] of sideRoutes){
 const t=trees[a],u=trees[b],p=routePoint(t.z,t.side,t.x),q=routePoint(u.z,u.side,u.x);
 const chord=Math.hypot(p.x-q.x,p.y-q.y);
 for(const [root,link,pads] of [[t,b,near],[u,a,far]]){
   const stations=pads.map(([setback,side])=>{
     const along=chord/2-setback;
     return {along,side,yaw:Math.atan2(side,along)}
   });
   const reach=stations.map(({along,side})=>Math.hypot(along,side));
   const arm={...root,link,chord,span:chord,stations,reach,spur:true,index:spurs.length};
   byTrunk[root.id]=arm;spurs.push(arm)
 }
}
export const oppositeLimb=t=>t.link==null?links[t.id]:trees[t.id];
export const partner=t=>t.spur?byTrunk[t.link]:t.link==null?pairs[t.pair][1-t.branch]:links[t.link];
export const boughs=trees.concat(links);
export const allBoughs=boughs.concat(spurs);
export const limbIndex=t=>t.spur?boughs.length+t.index:t.id+(t.link==null?0:trees.length);
// Grow the limbs in the local horizontal plane of each crossing. Leave
// at least 2.34 m on either side of the midpoint, even before accounting
// for lateral separation. Up to 31 cm of taper extends past each pad.
// At the overpass two flights cross in space. Set the pads back from
// the centre and interleave their heights so that even tips on the
// unrelated route stay four metres apart. Rows are [setback, offset].
const bridgePads={
 5:[[3.32,.94],[3.17,.19],[2.34,-.71]],
 11:[[3.26,1.56],[3.24,-.03],[3.29,.74]],
 18:[[2.37,.77],[3.15,-1.50],[3.06,-.40]],
 31:[[2.98,.64],[3.90,1.56],[3.63,-.43]]
};
for(const t of boughs){
 const other=partner(t),lead=t.z<other.z?1:-1;
 const seed=1+Math.min(t.id,other.id)*17+Math.max(t.id,other.id)*7;
 const flip=Math.sin(seed*1.72)>0?1:-1;
 const size=clamp((t.chord-7.9)/3.2,0,1);
 const stagger=.93+.37*size+.15*Math.sin(seed);
 const rotation=(seed+Math.floor(seed/4))%3;
 t.stations=levels.map((_,k)=>{
   const phase=2.41*seed+2.17*k+1.23*lead;
   const lane=(k+rotation)%3-1;
   const pad=bridgePads[limbIndex(t)]?.[k];
   const along=t.chord*.5-(pad?.[0]??(2.34+(.046+.19*size)*(.5+.5*Math.sin(phase))));
   const crown=stagger*lane+.13*Math.cos(phase)+.11*Math.sin(seed*.37);
   const side=pad?.[1]??lead*flip*(t.chord<7.95?(lane===0?.45:lane<0?-.79:1.26)+.04*Math.sin(phase):crown);
   return {along,side,yaw:Math.atan2(side,along)}
 });
 t.reach=t.stations.map(({along,side})=>Math.hypot(along,side)*t.span/t.chord)
}
// Each bough has one growth habit, in metres relative to the line
// between the roots. Keep the saved tier, launch and landing fixed:
// the collar grows above or below that line and the wood bows in between.
const growth=allBoughs.map(t=>t.reach.map((reach,k)=>{
 const length=reach*t.chord/t.span,seed=1+limbIndex(t)*3+k;
 const grade=(elevation(partner(t).z)-elevation(t.z))/t.chord;
 const light=Math.sin(2.51*seed+.67*Math.sin(t.id*3.13+k));
 const dir=Math.sign(light),steep=dir*grade<-.18;
 const level=t.crossing||t.link!=null&&grade>.1&&length>6;
 const collar=t.spur?.15*light:level?.54+.24*light:dir*Math.min(.86,length*(steep?.078+.027*Math.abs(light):.119+.101*Math.abs(light)));
 const bow=(steep?.36:1)*Math.min(length,4)*(.044*Math.cos(4.17*seed)+.012*Math.sin(1.82*seed));
 const girth=.342+.032*smooth((length-1.6)/5.7)-.008*k+.006*light;
 const tip={length:.224+.023*light,dip:-.09+.13*Math.cos(seed*1.71),sway:.017*Math.sin(seed*2.7)};
 // Separate the two canopy tracks over the bridge. The lower line
 // arches above the planks and passes between the upper boughs.
 const rise=t.crossing?1.64:0;
 // Grow towards the light, then turn back onto the line of the jump.
 // A few long shoots change direction twice. Ease the turn on shorter
 // wood so the hind paws and the nose can follow the same path.
 const walkM=Math.max(0,length-.58),reverse=walkM>2.2&&seed%4===0;
 const strength=(Math.sin(seed*1.78)>0?1:-1)*(.62+.38*smooth((walkM-1)/1.25));
 const bend=strength*(reverse?.014:.047+.005*light);
 const twist=strength*(reverse?.076:.019)*Math.sin(4.21*seed);
 return {collar,bow,end:'taper',girth,tip,length,grade,reach,inv:1/length,rise,
   bend,twist,walkM,walk:limbLength(t,k)}
}));
export const branchProfile=(t,k)=>growth[limbIndex(t)][k];
// Signed lateral distance and its derivative per outward metre along
// the chord. The cubic factors flatten position, slope and curvature at
// both the collar and the pad. The maximum extra stride length is 2%.
export function branchCurve(t,k,inset=0){
 const g=branchProfile(t,k);
 if(inset<=0||inset>=g.walk)return 0;
 const u=1-inset/g.walk,p=u*(1-u);
 return 64*g.walkM*p*p*p*(g.bend+g.twist*(2*u-1))
}
export function branchBend(t,k,inset=0){
 const g=branchProfile(t,k);
 if(inset<=0||inset>=g.walk)return 0;
 const u=1-inset/g.walk,p=u*(1-u),q=1-2*u;
 return 64*p*p*(3*q*(g.bend-g.twist*q)+2*p*g.twist)
}
// A clamped cubic plus a broad arch. Both terms have a horizontal
// tangent at either end so the hand-over and jump retain their contact.
export function branchLift(t,k,inset){
 const g=branchProfile(t,k),v=clamp(inset/g.reach,0,1),p=v*(1-v);
 return g.rise+(g.collar-g.rise)*v*v*(3-2*v)+g.bow*16*p*p
}
export function branchSlope(t,k,inset){
 const g=branchProfile(t,k),v=clamp(inset/g.reach,0,1);
 return -v*(1-v)*(6*(g.collar-g.rise)+32*g.bow*(1-2*v))*g.inv
}
export const TAU=2*Math.PI;
// Jump from the nearer side of the crown. Looking in from the back swaps
// screen-left and screen-right, but the pair and the landing stay the same.
export const farSide=s=>Math.cos(s.azimuth)<0;
export const crossingSide=s=>Math.sign(partner(s.tree).x-s.tree.x)*(farSide(s)?-1:1);
// The rung labels describe the landing, not the height of the fork.
// Reach with the forepaws while there is room for the head below the wood.
export function catchHeight(tree,k){
 return branchHeight(tree,k)+branchLift(tree,k,limbLength(tree,k))+.58*branchProfile(tree,k).grade-1.42
}
export function graspBand(s){
 if(s.mode!=='climb'||s.hook||s.perch>0||s.transit||s.transfer)return -1;
 for(let k=0;k<levels.length;k++){
   const gap=catchHeight(s.tree,k)-s.alt;
   if(gap<=.68&&gap>=-.56&&s.alt<branchHeight(s.tree,k))return k
 }
 return -1
}
export const canGrasp=s=>!s.transit&&!s.pullUp&&s.aimBand==null&&(
 s.mode==='top'?s.perched&&!!s.wrap&&s.homeward==null:graspBand(s)>=0);
const trailDelta=(a,b)=>((b.z-a.z+1.5*LENGTH)%LENGTH)-LENGTH/2;
// Keep the save point at the launch tree until the paws are planted. Only
// the moving map marker interpolates across the verge during a crossing.
export function crownPosition(s){
 const a=s.tree,b=partner(a),swing=s.mode==='swing';
 const t=swing?clamp((s.elapsed-s.launch)/s.duration,0,1):0;
 const r=limbFraction(a,s.band,s.inset);
 const dest=limbFraction(b,swing?s.toBand:s.band);
 const f=smooth(s.perch)*mix(r,1-dest,t);
 const z=a.z+trailDelta(a,b)*f;
 return {x:mix(a.x,b.x,f),z:z<0?z+LENGTH:z>=LENGTH?z-LENGTH:z,fraction:f}
}
const wrapAngle=a=>Number.isFinite(a)?(a%TAU+TAU)%TAU:0;
export const finds=[
 ...[[.22,2.38],[-.44,12.9],[.16,30],[.48,36.4],[-.28,47,-1],[.5,62,-1],
     [.23,45.6,1],[-.41,63,1],[.1,73.46],[-.24,88],[.17,117.75]].map(([x,z,side=0])=>({x,z,side,kind:'nut'})),
 ...[[-1.35,1.08],[-1.33,34.4],[1.16,58,-1],[-1.36,51,1],[1.24,108.35]].map(([x,z,side=0])=>({x,z,side,kind:'dig'})),
 ...pairs.slice(0,6).map(([t])=>({...t,tree:t.pair,kind:'gold'})),
 ...dens.map(d=>({kind:'secret',den:d.id,x:d.x,z:(d.z+d.end)/2})),
 // Keep the three old acorn slots (24–26) on the now unobstructed
 // paths so every existing save still refers to the same finds.
 ...[[-1.26,45.25,-1],[1.28,60.62,1],[1.25,90.6,0]].map(([x,z,side])=>({x,z,side,kind:'nut'})),
 ...[[-1.21,139.3],[.08,143.96],[1.08,148.96],[-.21,152.96]].map(([x,z])=>({x,z,side:0,kind:'nut'})),
 {x:1.55,z:136.9,side:0,kind:'dig'},
 ...pairs.slice(6).map(([t])=>({...t,tree:t.pair,kind:'gold'})),
 ...[[.54,97.68],[-1.34,102.8],[-.28,112.7],[1.3,120.4],[.42,128.95],[.14,133.96],[.96,138.96]]
    .map(([x,z])=>({x,z,side:0,kind:'nut'})),
 {x:-1.45,z:126.89,side:0,kind:'dig'}
].map((o,id)=>({...o,id,z:o.kind==='nut'||o.kind==='dig'?station(o.z):o.z}));
export const onPath=(s,o)=>!s.homeRun&&(!o.side||s.side===o.side)&&!(s.bridge&&o.kind!=='nut'&&o.z>BANK&&o.z<MERGE);
const valid=ids=>Array.isArray(ids)&&ids.every(id=>Number.isInteger(id)&&id>=0&&id<finds.length)&&new Set(ids).size===ids.length;
// The ten unique cabinet slots are shared across laps. Food, gold and
// tools are separate rewards and can never fill a missing slot.
export const completeSet=s=>s?.album?.items===(1<<GOAL)-1;
export const won=s=>s?.realm==='wild'&&s.status==='won'&&s.round===true&&s.z===LENGTH&&valid(s.found)&&completeSet(s);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const mix=(a,b,p)=>a+(b-a)*p;
export const river=(s)=>s.mode==='water';
export const high=(s)=>s.mode==='climb'||s.mode==='top'||s.mode==='swing';
export const canDig=(s)=>s.mode==='walk'&&!s.h&&!s.bound&&!s.charging;
const free=s=>s.status==='play'&&canDig(s)&&!s.intent&&!s.transit&&!s.assembly&&!s.seekDoor&&!s.headToTrail;
// The lookout of Sammy's own oak is a separate place from the sixteen
// climbing trees. The plan unlocks a second set of parts, never acorn IDs.
const oak=trees[0];
const kit=[
 {key:'log',name:'Holzscheit',place:'Bachweg',x:.78,z:16.05,advice:'Rechts am Weg hinter der hohlen Eiche mitnehmen.'},
 {key:'vine',name:'Ranken',place:'Bachweg · 4 m Höhe',x:oak.x,z:oak.z,tree:oak.id,band:0,advice:'Am ersten Baum links bis auf 4 m klettern.'},
 {key:'resin',name:'Harz',place:'Bachweg · 8 m Höhe',x:oak.x,z:oak.z,tree:oak.id,band:1,advice:'Am selben Baum bis auf 8 m klettern.'},
 {key:'holder',name:'Gurthalter',place:'Hinter dem Teich',x:1.13,z:45.7,buried:true,advice:'Im Erdhügel rechts hinter dem Teich graben.'}
].map((o,id)=>Object.freeze({...o,kind:'kit',id,side:0,bit:1<<id}));
const emptyKit=Object.freeze([]);
export const hasPlan=s=>s.album?.plan===true;
export const hasSling=s=>hasPlan(s)&&s.album.sling===true;
export const kitFinds=s=>hasPlan(s)?kit:emptyKit;
export const kitCount=s=>kitFinds(s).filter(o=>hasFind(s,o)).length;
export const canTakePlan=s=>s.status==='play'&&!!s.ascent&&s.alt===HEIGHT&&!hasPlan(s);
export function takePlan(s,emit){
 if(!canTakePlan(s))return false;
 s.album.plan=true;s.discovery={at:s.time};emit('plan');return true
}
function gather(s,o,emit){
 if(!kitFinds(s).includes(o)||hasFind(s,o))return false;
 if(mapTarget(s)===o)delete s.album.marker;
 s.album.kit=(s.album.kit||0)|o.bit;
 s.discovery={at:s.time};emit('material',o);return true
}
export function nearbyKit(s){
 if(!hasPlan(s)||s.homeRun||s.bridge||!free(s))return null;
 return kit.find(o=>o.band==null&&!hasFind(s,o)&&onPath(s,o)&&dist(s,o)<1.17)||null
}
export const readySling=s=>hasPlan(s)&&s.album.kit===15&&!!s.album.built&&!hasSling(s);
export const canCraft=s=>readySling(s)&&byBench(s)&&free(s);
export function craftSling(s,emit){
 if(!canCraft(s))return false;
 s.album.sling=true;s.discovery={at:s.time};s.groom=s.speed=0;
 emit('crafted');return true
}
export const canShoot=s=>hasSling(s)&&free(s)&&(!s.region||Valley.available(s).length>0)&&!s.ascent&&!s.vault;
export function nearbyPart(s){
 if(!free(s)||s.homeRun||s.bridge)return null;
 return parts.find(o=>onPath(s,o)&&inForest(s,o)&&dist(s,o)<1.33)||null
}
export const readyToBuild=s=>s.album.delivered===ALL_PARTS&&!cargo(s)&&!s.album.built&&!!s.hammer;
export function workAction(s){
 if(!free(s))return '';
 if(byBasket(s)&&pocket(s))return 'store';
 if(byBench(s))return cargo(s)?'deposit':readyToBuild(s)?'build':readySling(s)?'sling':'';
 const supply=nearbyKit(s);
 if(supply)return supply.buried?'unearth':'log';
 return !cargo(s)&&nearbyPart(s)?'take':''
}
function work(s,emit){
 const key=workAction(s);
 if(!key)return false;
 if(key==='sling')return craftSling(s,emit);
 if(key==='log'||key==='unearth'){
   const o=nearbyKit(s);
   if(o.buried)startDig(s,o,emit);
   else gather(s,o,emit);
   return true
 }
 const part=key==='take'?nearbyPart(s):cargo(s);
 s.duck=false;s.groom=0;s.align=null;
 if(key==='store'){
   const amount=pocket(s);
   s.homeRun.banked=s.found.length;
   s.album.pantry+=amount;
   s.pour={at:s.time,amount};emit('store',amount)
 }else if(key==='take'){
   if(mapTarget(s)===part)delete s.album.marker;
   s.album.cargo=part.id+1;s.discovery={at:s.time};emit('pickup',part)
 }else if(key==='deposit'){
   s.album.delivered=(s.album.delivered||0)|part.bit;
   delete s.album.cargo;s.unload={part,at:s.time};emit('deposit',part)
 }else{
   startBuild(s,false)
 }
 return true
}
function startBuild(s,replay){
 s.duck=false;s.groom=0;s.align=null;
 s.vx=s.vz=s.speed=s.buffer=0;
 s.assembly={time:0,replay}
}
const finished=s=>!!s.album.built&&!!s.hammer&&s.album.delivered===ALL_PARTS&&!cargo(s);
export function replayBuild(s){
 if(!byBench(s)||!free(s)||!finished(s))return false;
 startBuild(s,true);
 return true
}
function assemble(s,dt,emit){
 const build=s.assembly;
 if(!byBench(s)||!(build.replay?finished(s):readyToBuild(s))){s.assembly=null;return}
 const gap=homeGap(stance.z,s.z),dx=stance.x-s.x,d=Math.hypot(gap,dx);
 if(d>.001){
   const k=Math.min(1,dt*2.7/d);
   s.z+=gap*k;s.x+=dx*k;s.dx=dx/d;s.dz=gap/d;
   s.speed=(d*k)/dt;s.walk+=d*k;return
 }
 s.speed=0;s.dx=Math.sin(stanceAngle);s.dz=-Math.cos(stanceAngle);
 const before=build.time;build.time+=dt;
 for(const [t,event] of cues)if(before<t&&build.time>=t)emit(event);
 if(build.time>=BUILD_TIME){
   s.assembly=null;
   if(build.replay)emit('replayed');
   else{s.album.built=true;emit('built')}
 }
}
// One pass per search. When Sammy turns around, look back down the trail
// as well, so previously missed finds remain discoverable on the way home.
export function closestFind(s){
 const dir=heading(s);
 let best=null,dist2=Infinity;
 for(const o of finds){
   const dz=o.z-s.z;
   if(dz*dir<-.9||!onPath(s,o)||s.found.includes(o.id))continue;
   const d=(o.x-s.x)**2+dz**2;
   if(d<dist2){dist2=d;best=o}
 }
 return best
}
export function near(s){
 if(!canDig(s))return null;
 return finds.find(o=>o.kind==='dig'&&onPath(s,o)&&!s.found.includes(o.id)&&dist(o,s)<1.17)||
   trees.find(o=>onPath(s,o)&&dist(o,s)<1.46)||null
}
export function place(s){
 if(s.valley)return s.secret?'Geheimgang':Valley.stage(s).name;
 if(s.region)return s.secret&&s.z>16&&s.z<28?'Versteckte Höhle':s.region.name;
 if(s.ascent)return s.alt===12?'Aussichtspunkt':'Alte Eiche · '+Math.floor(s.alt)+' m';
 if(byBasket(s))return 'Eichelkorb';
 if(byBench(s))return s.album.built?'Werkbank':'Bauplatz';
 if(s.homeRun)return Math.abs(homeGap(s.z,HOME_GATE))<1.68?'Vor dem Kobel':'Eichenrunde';
 if(s.mode==='drop')return s.transit.t<1?'Im Sprung':'Gelandet';
 if(s.mode==='log')return 'Sprungbaum';
 if(s.mode==='link')return 'Waldsteg';
 if(s.mode==='roof')return 'Auf dem Stamm';
 if(inDen(s))return s.den.name;
 if(s.mode==='swing')return 'Ziel · '+branchHeight(partner(s.tree),s.toBand)+' m';
 if(s.mode==='top'&&Math.abs(s.wrap)>Math.PI*.78)return 'Kopfüber · '+metres(s.alt);
 if(s.mode==='top')return (s.tree?.spur?'Nebenweg':s.band===2?'Krone':'Ast')+' · '+metres(s.alt);
 if(s.mode==='climb')return s.alt.toFixed(1).replace('.',',')+' m';
 if(s.mode==='water')return s.z<WATER+LOG_END+.2?'Über den Ast':'Moossteine';
 if(s.bridge)return s.z>MERGE-2?'Unter der Holzbrücke':'Teichpfad';
 if(s.z>=WATER&&s.z<=BANK)return 'Uferweg';
 if(forestMouth(s.z))return 'Alte Eiche';
 if(Math.abs(s.z-UNDER)<2.35)return 'Unterführung';
 if(Math.abs(s.z-OVER)<HALF_DECK)return 'Wipfelsteg';
 if(s.z>=station(130))return 'Moosweg';
 if(s.z>=OVER+9.25)return 'Hochwald';
 if(s.z>=123.85)return 'Höhenweg';
 if(s.z>=116.85)return 'Farnsenke';
 if(s.z>=103.85)return 'Sonnenhang';
 if(s.z<BANK+1)return 'Bachweg';
 if(s.z<FORK)return 'Lichtung';
 if(s.z<JOIN)return s.side<0?'Farnweg':s.side>0?'Pilzpfad':'Weggabelung';
 return 'Heimweg'
}
// The tracker uses WALKABLE route coordinates. Nearest in space can
// point to the wrong deck of the figure eight or across the pond.
// Compare distances along the traversable trail. A treasure opposite
// Sammy can be farther away than the next one on this side of the stream.
export function nearestTreasure(s){
 let best=null,shortest=Infinity;
 for(const o of curios){
   if(owns(s,o))continue;
   const across=s.side&&o.side&&o.side!==s.side;
   const cost=across?Math.min(...LINKS.map(edge=>Math.hypot(s.z-edge,s.x)+
       2*split(edge)+Math.hypot(edge-o.z,o.x))):Math.hypot(s.z-o.z,s.x-o.x);
   if(cost<shortest){best=o;shortest=cost}
 }
 return best
}
// A single saved pin drives the chart, HUD, radar and trail lights.
// Treasure IDs still address the original cabinet slots independently.
const markers=new Map([...finds.map(o=>['nut'+o.id,o]),...parts.map(o=>['part'+o.id,o]),
 ...denTools.map(o=>[o.kind,o]),...kit.map(o=>['kit'+o.id,o])]);
export function hasFind(s,item){
 const run=s.homeRun||s;
 if(item.kind==='curio')return owns(s,item);
 if(item.kind==='kit')return hasPlan(s)&&!!(s.album.kit&item.bit);
 if(item.kind==='part')return !inForest(s,item);
 if(denTools.includes(item))return !!run[item.kind];
 return run.found.includes(item.id)
}
export function mapTarget(s){
 const item=markers.get(s.album?.marker);
 return item&&(item.kind!=='kit'||hasPlan(s))&&!hasFind(s,item)?item:tracking(s)
}
export function markFind(s,item){
 const stop=mapTarget(s)===item;
 if(item?.kind==='curio'&&curios[item.id]===item)return traceItem(s,item.id);
 const key=[...markers].find(([,o])=>item===o)?.[0];
 if(!key||hasFind(s,item)||item.kind==='kit'&&!hasPlan(s))return mapTarget(s);
 s.album.tracked=null;
 if(stop)delete s.album.marker;
 else s.album.marker=key;
 return mapTarget(s)
}
export function targetLane(item){
 // The tools use side for the wall inside the tunnel, not the fork.
 return item.den==null?item.side||0:0
}
export function targetPoint(s,item){
 if(item?.kind!=='gold')return item;
 const other=partner(item);
 return Math.abs(s.z-other.z)<Math.abs(s.z-item.z)?other:item
}
export function guide(s){
 if(s.homeRun)return null;
 const item=mapTarget(s);
 if(!item||s.status!=='play')return null;
 let {x,z}=targetPoint(s,item),side=targetLane(item);
 const fork=side<0?'Farnweg':'Pilzpfad';
 let label='',kind='find';
 if(s.bridge&&s.mode==='walk'&&onBank(s.z)&&z<MERGE&&heading(s)<0){
   z=Math.max(BANK,s.z-1);x=-spanX(s.z);side=0;
   kind='bank';label='Rechts zum Uferweg'
 }else if(s.mode==='water'||s.bridge){
   // The amber is on the shore. If already on the alternate path,
   // rejoin at the closer end, then take the dry route to the find.
   const bank=z<WATER||z<MERGE&&s.z<(WATER+MERGE)*.5;
   z=bank?WATER-.29:MERGE+.29;x=0;side=0;
   kind='bank';label=bank?'Zum ersten Ufer':'Zum Ende des Teichpfads'
 }else if(side&&s.side&&s.side!==side){
   const cost=edge=>Math.abs(s.z-edge)+Math.abs(edge-z);
   z=LINKS.reduce((a,b)=>cost(a)<cost(b)||(cost(a)===cost(b)&&Math.abs(s.z-a)<Math.abs(s.z-b))?a:b);
   x=0;side=s.side;kind='link';label='Steg zum '+fork
 }else if(side&&!s.side){
   z=s.z>=JOIN?JOIN:FORK;
   x=0;side=0;kind='fork';label='Zum '+fork
 }else if(item.z>=WATER&&item.z<MERGE&&choice(s)){
   label='Am Ufer bleiben'
 }
 const dz=z-s.z,dx=x-s.x,meters=Math.hypot(dz,dx),direction=dz<0?-1:1;
 if(kind==='link'&&Math.abs(dz)<=1.46)label='Jetzt über den Steg';
 else if(kind==='fork'&&s.mode==='fork')label=fork+' wählen';
 else if(kind==='find'&&meters<2.8){
   label=Math.abs(dx)<.43?'Ganz nah':dx*heading(s)<0?'Links am Weg':'Rechts am Weg'
 }
 const atJunction=Math.abs(dz)<.5||(kind==='link'&&Math.abs(dz)<=1.46);
 const dir=atJunction?'':direction*heading(s)<0?'↓ ':'↑ ';
 const name=item.kind==='curio'?'Waldschatz':item.kind==='part'||item.kind==='kit'?item.name:
   item.kind==='gold'?'Goldene Eichel':item.kind==='axe'?'Axt':item.kind==='hammer'?'Hammer':'Eichel';
 if(kind==='find'&&meters<3.6){
   if(item.kind==='gold')label='Auf 12 m zum Nachbarbaum springen';
   if(item.kind==='kit'){
     const left=heading(s)>0;
     if(item.band!=null)label=item.name+' · '+(left?'Links':'Rechts')+' auf '+4*(item.band+1)+' m klettern';
     else if(item.buried)label=(left?'Rechts':'Links')+' am Weg graben';
     else label='Holzscheit '+(left?'rechts':'links')+' am Weg'
   }
   if(item.den!=null)label=!s.den?'In den Stamm laufen':item.kind==='secret'?'Durch den Stamm laufen':'Im Stamm graben'
 }
 const text=dir+(label||name)+(!atJunction&&meters>1.45&&s.mode!=='fork'?' · '+Math.ceil(meters)+' m':'');
 return {item,kind,x,z,side,dz,dx,meters,direction,text}
}
// Both displays follow the same metre marks as the heading hint.
// The lights stop at a fork or a crossing until Sammy picks the path.
export function trailLights(s,draw){
 const path=guide(s);
 if(!path||s.bound||s.groom||s.drink||s.intent||s.charging||s.transit||s.vault||
    !['walk','den','water','roof','fork'].includes(s.mode))return;
 const {dz,dx,meters,kind}=path,length=Math.min(5.4,meters);
 const time=s.gentle?0:s.time;
 for(let j=0;j<7;j++){
   const a=(time*.36+j/7)%1;
   const z=s.z+a*length/Math.max(.001,meters)*dz;
   const water=s.bridge&&z>=WATER&&z<MERGE;
   const edge=kind==='find'?smooth(1-Math.abs(path.z-z)/3):0;
   const x=water?spanX(z):s.x*(1-a)+edge*a*(s.x+dx);
   const roof=s.mode==='roof'&&s.den&&z>=s.den.z&&z<s.den.end;
   const lift=roof?roofHeight(x):water&&z<=BANK?bridgeY(z-WATER):0;
   draw(z,x+.079*Math.sin(time*2.7+j*2.4),lift+.31+.061*Math.sin(2*time+18*a),
     .024*(.17+.83*Math.sin(Math.PI*a)))
 }
}
// The shore is always passable. The log starts to the right of the main trail.
// The other bank rejoins the trail behind the pond. Both openings work in reverse.
// The last stepping stones already curve towards the main path. End
// the turn under the deck with no lateral velocity at the seam.
const bankX=7.1,landing=3;
export function spanX(z){
 if(z>=BANK)return bankX*(1-smooth((z-BANK)/(MERGE-BANK)));
 const d=z-WATER,brake=Math.max(0,z-BANK+landing);
 return 1.27+(bankX-1.27)*(d-brake*brake/(2*landing))/(BANK-WATER-landing*.5)
}
export const spanSlope=z=>(spanX(z+.01)-spanX(z-.01))*50;
// Both dry paths share one opening above the stones. Each local lane
// reaches a little beyond the physical midpoint, even at the widest end.
export const onBank=z=>z>BANK&&z<=MERGE;
const bankReach=z=>Math.max(2.35,spanX(z)*.5+.18);
export const validLane=(z,x,bridge)=>Math.abs(x)<=2.35||
 (onBank(z)&&(bridge?x<0:x>0)&&Math.abs(x)<=bankReach(z));
export function paperLane(s,scale){
 const x=s.x+s.shift+offset(s);
 // On the map the pond is compressed. Compress the whole crossing
 // between the two paths so the needle cannot jump when the lane changes.
 if(onBank(s.z)&&s.mode==='walk')return x-(1-scale)*clamp(x,0,spanX(s.z));
 return s.bridge?offset(s)*scale+s.x+s.shift:s.x
}
export const bridgeY=d=>d<.8?0:d<LOG_END+.65?.29+.049*(d-LOG_START):d<11?.09:d<13?.19:d<15?.105:0;
export const choice=s=>s.homeRun||s.mode!=='walk'?0:!s.bridge&&s.z>=WATER-5.95&&s.z<=WATER+2.35&&(s.dz>=-.1||s.reverse<.55)?1:
 s.z>BANK&&s.z<=MERGE+4.42&&(s.dz<-.1||s.reverse>.34||s.pathDir===-1)?-1:0;
export const wantsLog=s=>s.pref===1||(s.pref===0&&(s.bridge||!onBank(s.z)&&s.x>.56));
export const offset=s=>!s.bridge?0:s.flight?.side?
 mix(s.flight.edge,spanX(s.flight.to),s.flight.t):spanX(s.z);
export function select(s,log,emit){
 if(!choice(s))return;
 s.pref=log?1:-1;emit('route')
}
// The sound and the imprint follow the second paw in each pair. The
// phase offset is shared with the animation, even between walk and run.
export const padPhase=(front,slow)=>.11+(front?0:mix(.564,.48,slow));
export const strideLength=(slow,rapid)=>mix(mix(1.43,.88,slow),1.94,rapid);
export const gripPhase=(front,side)=>(front?0:.482)+(side===1?(front?.132:.082):0);
export const gripSpan=front=>front?.553:.517;
export const GRIP_STRIDE=.76;
// Separate the pulses made by the two pairs of paws from the steady
// progress of the climb. Only the latter should drive the camera.
const gripOffset=(u,pull)=>{
 const phase=TAU*(u-.71);
 return (pull*Math.sin(phase)+.091*Math.sin(2*phase))/TAU
};
// Integrate time per metre, then invert it. A planted pair pulls in
// two pulses per cycle. The stronger hind push on ascent changes to
// braking on descent without letting the paws slide when FPS changes.
export function climbDistance(gait,metres){
 const direction=Math.sign(metres),pull=direction>0?.16:-.097;
 const phase=u=>TAU*(u-.71);
 const clock=u=>u-gripOffset(u,pull);
 const goal=clock(gait)+Math.abs(metres)/GRIP_STRIDE;
 let u=gait+Math.abs(metres)/GRIP_STRIDE;
 for(let j=0;j<4;j++){
   const rate=1-pull*Math.cos(phase(u))-.182*Math.cos(2*phase(u));
   u-=(clock(u)-goal)/rate
 }
 return (u-gait)*direction*GRIP_STRIDE
}
// Ease into a chosen foothold without creeping indefinitely towards it.
// Integrate v * sqrt(gap/radius) for the part of a step inside the brake zone.
function brakeAtHold(metres,gap){
 const distance=Math.abs(metres),radius=.28;
 if(!distance||gap>radius+distance)return metres;
 const left=gap>=radius?gap+radius:2*Math.sqrt(radius*gap);
 const u=Math.max(0,left-distance);
 return Math.sign(metres)*(u<.001?gap:gap-u*u/(4*radius))
}
export function footing(s){
 if(s.valley)return s.valley.raft||spanAt(s.z)||s.z>=54&&s.z<=63?'wood':s.z>=102?'stone':'mud';
 if(s.ascent||s.region?.id===2)return 'bark';
 if(s.region?.id===1)return spanAt(s.z)?'wood':'mud';
 if(s.region?.id===3)return 'mud';
 if(s.mode==='water')return s.z-WATER>=LOG_END-.0001?'stone':'wood';
 if(inDen(s))return s.den.id===1?'cave':'wood';
 if(high(s))return 'bark';
 if(s.mode==='roof'||s.mode==='link'||s.mode==='log'||Math.abs(s.z-OVER)<HALF_DECK)return 'wood';
 if(s.sky.rain>.18||!s.homeRun&&s.z>=WATER-2&&s.z<BANK+2)return 'mud';
 return Math.abs(s.x)>.87?'leaves':'earth'
}
function contacts(s,advance){
 if(s.valley&&(s.valley.swim||s.valley.raft||s.valley.swing!=null))return;
 if(advance<=0||s.speed<.18||s.charging||s.groom||s.bound||s.flight||s.vault||s.impact||
    s.touchTime<.078||s.mode==='swing'&&s.elapsed>=s.launch-LOAD||s.h>0&&!high(s)&&s.mode!=='link')return;
 const bark=s.mode==='climb'||s.ascent||s.valley?.climbing,slow=Math.max(s.creep,s.crouch);
 const lands=offset=>(s.gait+offset)%1<advance;
 // On the waterfall wall Sammy backs down facing the rock. A pad
 // makes contact at the other end of its stance on the reverse stroke.
 const plant=front=>{
   if(s.boughGait){
     const phase=boughPhase(front,-1);
     return s.boughGait.reverse?(1+boughSpan(front)-phase-s.gait)%1<advance:lands(phase)
   }
   if(!bark)return lands(padPhase(front,slow));
   const phase=gripPhase(front,-1);
   return s.valley?.climbing&&s.rise<0?
     (1+gripSpan(front)-phase-s.gait)%1<advance:lands(phase)
 };
 const front=plant(true);
 if(!front&&!plant(false))return;
 s.strike={at:s.time,front,surface:footing(s)}
}
function createBase(){
 return {...field(),x:0,z:0,h:0,vy:0,dx:0,dz:1,speed:0,walk:0,time:0,side:0,visited:0,
   status:'play',mode:'walk',round:false,found:[],hammer:false,axe:false,tree:null,alt:0,branch:0,toBand:0,
   azimuth:0,grip:0,gripTarget:0,traverse:0,rise:0,vista:0,perch:0,perched:false,launch:0,landed:false,impact:0,catchForce:0,
   realm:'wild',creep:0,plant:0,groom:0,gesture:null,repertoire:repertoire(),look:1,duck:false,crouch:0,align:null,
   paceId:1,rapid:0,den:null,denDir:1,crossed:0,band:2,arc:0,duration:0,
   transit:null,bound:null,vault:null,crawl:false,regrip:0,still:0,poise:0,sway:0,lead:0,plume:0,plumeSpeed:0,bank:0,bankRate:0,compression:0,openingPose:1,charging:false,charge:0,takeoff:0,
   tailBase:0,tailBaseRate:0,tailTip:0,tailTipRate:0,furFlow:0,furRate:0,ruffSway:0,ruffRate:0,
   intent:null,holdStill:false,buffer:0,ladder:-1,
   flight:null,turn:0,entry:0,wait:0,dig:null,depth:0,elapsed:0,
   waterDir:1,pace:0,blend:0,bridge:false,pref:0,passed:false,shift:0,drink:null,lifting:null,
   vx:0,vz:0,yaw:0,spin:0,reverse:0,drive:0,rest:1,gait:.5,steer:0,strideTurn:0,strideFactor:1,climbFloat:0}
}
// A sideways pose, a dig or a half-finished turn is not the route heading.
// Older saves contain only the pose and still use the original inference.
function restoreHeading(s,p){
 if(p.pathDir!==1&&p.pathDir!==-1)return s;
 s.pathDir=p.pathDir;
 s.reverse=+(s.pathDir<0);
 if(p.tree==null&&s.dz*s.pathDir<-.2){
   s.yaw=s.reverse*Math.PI;s.dz=s.pathDir;s.dx=0
 }
 if(s.pathDir<0)s.openingPose=0;
 return s
}
export function create(save=null){
 if(save?.outing){
   const {outing:p,...main}=save,run=create(main);
   if(p.oak===true&&Number.isFinite(p.alt)){
     const s=oakClimb(run);s.alt=clamp(p.alt,.24,12);return s
   }
   if(!Number.isInteger(p.id)||!regions[p.id]||!Number.isFinite(p.z)||!Number.isFinite(p.x))return run;
   // Before the gates were closed, a save could point inside a side trail.
   // Return to the front door and keep the original run and album intact.
   const s=journey(run,p.id);
   if(s===run)return courtyard(run);
   s.z=clamp(p.z,0,s.region.length);s.x=clamp(p.x,-2.27,2.27);
   if(p.id===2)for(const [a,b] of gaps)if(s.z>a&&s.z<b)s.z=a;
   s.secret=p.secret===true&&s.z>=8.9&&s.z<=35.1;
   if(p.id===1)Valley.enter(s,p);
   s.yaw=Number.isFinite(p.yaw)?p.yaw:0;s.dx=Math.sin(s.yaw);s.dz=Math.cos(s.yaw);s.reverse=+(s.dz<-.2);
   return s.valley?restoreHeading(s,p):s
 }
 if(save?.homeWalk){
   const {homeWalk:raw,...main}=save,run=create(main);
   // Preserve the angle of the exits and the exact metres relative to
   // the door, basket and workbench when loading the original circuit.
   let p=raw;
   if(raw.length==null&&Number.isFinite(raw.z)&&raw.z>=0&&raw.z<OLD_RING){
     const gap=OLD_RING-raw.z,ratio=HOME_LENGTH/OLD_RING;
     const z=HOME_LENGTH-gap*mix(1,ratio,smooth((gap-8.6)/.55));
     p={...raw,z:Math.max(0,z),distance:raw.distance*ratio}
   }
   if(!Number.isFinite(p.z)||p.z<0||p.z>=HOME_LENGTH||!Number.isFinite(p.x)||p.x>HOME_LIMIT||p.x< -outerLimit(p.z))return run;
   const yaw=Number.isFinite(p.yaw)?p.yaw:0;
   return restoreHeading(Object.assign(aroundHome(run),{x:p.x,z:p.z,yaw,dx:Math.sin(yaw),dz:Math.cos(yaw),
     reverse:+(Math.cos(yaw)<-.2),homeDistance:Number.isFinite(p.distance)?p.distance%HOME_LENGTH:0}),p)
 }
 const s=createBase();
 if(save?.length===LEGACY_LENGTH){
   if(!Number.isFinite(save.z)||save.z<0||save.z>LEGACY_LENGTH)return s;
   const z=station(save.z);
   save={...save,z,length:LENGTH,bridge:save.bridge&&z<=MERGE}
 }
 if(save?.v!==1||!valid(save.found)||!Number.isFinite(save.x)||!Number.isFinite(save.z)||
   !validLane(save.z,save.x,save.bridge)||save.z<0||save.z>LENGTH)return s;
 if(save.realm!=='wild')return s;
 s.album=archive(save.album);s.sky=sky(s.album);
 s.paceId=[0,1,2].includes(save.paceId)?save.paceId:1;
 s.duck=save.duck===true;s.crouch=+s.duck;s.crossed=(save.crossed|0)&3;
 // Resolve moved supports before interpreting a coordinate as a fork.
 const support=Number.isInteger(save.tree)?(save.spur===true?byTrunk:save.link===true?links:trees)[save.tree]:null;
 if(support&&Number.isFinite(save.alt)){
   const a=pairs[support.pair][0];
   const oldSpan=support.branch&&Math.abs(save.z-a.z-oldOffset)<.05;
   const shifted=support.pair===1&&[46,46+oldOffset,46+Math.sqrt(SPAN**2-4*support.x**2)]
     .some(z=>Math.abs(save.z-z)<.05);
   const previous=Math.abs(save.z-support.oldZ)<.05||
     support.branch&&Math.abs(save.z-a.oldZ-oldOffset)<.05;
   if(previous||oldSpan||shifted||[oldStations,v47Stations].some(row=>Math.abs(save.z-row[support.id])<.05))
     save={...save,x:support.x,z:support.z,side:support.side}
 }
 for(const k of ['damp','wetPaws','tailBits'])if(Number.isFinite(save[k]))s[k]=clamp(save[k],0,1);
 s.x=save.x;s.z=save.z;s.hammer=save.hammer===true;s.axe=save.axe===true;s.found=save.found.slice();s.round=save.round===true;s.backLoop=save.backLoop===true;s.reverseLap=save.reverseLap===true;
 if(Number.isInteger(save.banked)&&save.banked>0&&save.banked<=Math.min(s.found.length,s.album.pantry))s.banked=save.banked;
 if(s.z>.01||s.round||s.x||s.found.length||s.duck)s.openingPose=0;
 s.side=[1,-1].includes(save.side)&&s.z>=FORK&&s.z<=JOIN?save.side:0;
 s.visited=(save.visited|0)&3;
 s.yaw=Number.isFinite(save.yaw)?save.yaw:0;
 s.dx=Math.sin(s.yaw);s.dz=Math.cos(s.yaw);s.reverse=s.dz<-.2?1:0;
 restoreHeading(s,save);
 s.pref=[1,-1].includes(save.pref)?save.pref:0;s.passed=!!save.passed;
 s.bridge=!!save.bridge&&s.z>=WATER&&s.z<=MERGE;
 // The last 1.5 m of the V42 log are now open air. Rejoin the lip
 // with the same heading and inventory after an interrupted old leap.
 if(save.mode==='log'&&!s.bridge&&s.z>=LOG.start&&s.z<=41.15){
   s.z=Math.min(s.z,LOG.tip);
   s.mode='log';s.x=logX(s.z);s.duck=false;s.crouch=0;
   s.pathDir=save.pathDir===-1?-1:1;s.dz=s.pathDir;s.dx=0;s.yaw=s.pathDir<0?Math.PI:0;
   return s
 }
 if(s.z>FORK&&s.z<JOIN&&!s.side){s.z=FORK;s.mode='fork';s.entry=1}
 if(save.mode==='fork'&&(s.z===FORK||s.z===JOIN)){s.mode='fork';s.entry=s.z===FORK?1:-1}
 if(s.z>=WATER&&s.z<=BANK&&(save.mode==='water'||s.bridge)){
   s.bridge=true;
   s.x=0;s.mode='water';s.waterDir=save.waterDir===-1?-1:1;
   let d=s.z-WATER;
   for(const [a,b] of spans)if(d>a&&d<b)d= Math.abs(a-d)<Math.abs(b-d)?a:b;
   s.z=WATER+d
 }
 // Map the former side entrances onto the new centre without resetting
 // collected items, including old walk saves now enclosed by the shell.
 if(save.mode==='roof'&&save.den===0&&s.z>=OAK_RAMP.foot&&s.z<OAK_RAMP.lip&&
    Math.abs(s.x-rampX(s.z))<=OAK_RAMP.width+.001){
   s.mode='roof';s.den=dens[0];s.denDir=save.denDir===-1?-1:1;
   s.overlook=1;return s
 }
 const den=dens.find(d=>s.z>d.z&&s.z<d.end||
   (save.mode==='den'||save.mode==='roof')&&d.id===save.den&&s.z>=d.z&&s.z<=d.end);
 if(den){
   s.den=den;s.denDir=save.denDir===-1?-1:1;s.mode=save.mode==='roof'?'roof':'den';
   const width=s.mode==='roof'?DECK:INSIDE;
   s.x=clamp(save.portals?s.x:save.mode==='den'&&s.x>1.28?s.x-1.62:0,-width,width);
   s.crawl=s.duck;s.crouch=posture(s);return s
 }
 const t=support;
 if(t&&onPath(s,t)&&Math.abs(s.z-t.z)<.05&&Number.isFinite(save.alt)){
   s.alt=clamp(save.alt,.001,branchHeight(t,2));
   mount(s,t);s.band=[0,1,2].includes(save.band)?save.band:2;
   if(!t.spur&&(save.mode==='top'||save.mode==='swing')&&Math.abs(s.alt-previousLevels[s.band][t.branch])<.001)
     s.alt=branchHeight(t,s.band);
   s.mode=s.alt===branchHeight(t,2)||((save.mode==='top'||save.mode==='swing')&&
     Math.abs(s.alt-branchHeight(t,s.band))<.001)?'top':'climb';
   s.azimuth=wrapAngle(save.azimuth);
   s.grip=s.gripTarget=wrapAngle(save.grip);
   s.perched=s.mode==='top'&&save.perched!==false;
   s.perch=s.perched?1:0;
   if(s.mode==='top')s.inset=!s.perched?limbLength(t,s.band):
     Number.isFinite(save.inset)?clamp(save.inset,0,limbLength(t,s.band)):0;
   if(s.perched&&Number.isFinite(save.wrap)&&gripRoom(s)>0){
     s.wrap=clamp(save.wrap,-Math.PI,Math.PI);
     s.boughView=Math.sin(.5*s.wrap)
   }
   s.landed=save.landed===true;
   if(Number.isInteger(save.crownSteps)&&Math.abs(save.crownSteps)<=circuit.length)s.crownSteps=save.crownSteps;
 }
 return s
}
export function snapshot(s){
 // Never reload in mid-air between the trunk and the limb. Commit the
 // destination grip using the existing saved angle and bark coordinates.
 if(s.hook)return snapshot({...s,hook:null,mode:'top',perched:true,
   alt:branchHeight(s.tree,s.band),wrap:s.hook.sign*Math.PI});
 if(s.region||s.ascent)return {...snapshot(s.homeRun),album:{...s.album},paceId:s.paceId,
   outing:s.ascent?{oak:true,alt:s.alt}:{id:s.region.id,z:s.bound?.toZ??s.z,x:s.bound?.toX??s.x,secret:s.secret,yaw:s.yaw,
     ...(s.valley?Valley.checkpoint(s):{})}};
 if(s.homeRun)return {...snapshot(s.homeRun),album:{...s.album},paceId:s.paceId,
   damp:s.damp,wetPaws:s.wetPaws,tailBits:s.tailBits,homeWalk:{length:HOME_LENGTH,z:s.z,x:s.x,yaw:s.yaw,...(s.pathDir?{pathDir:s.pathDir}:{}),distance:s.homeDistance}};
 const album={...s.album};
 if(s.transit?.kind==='shortcut'&&s.transit.t===1)
   return snapshot({...s,transit:null,mode:'walk'});
 if(s.vault?.saved||s.transit){
   const saved=s.vault?.saved||s.transit.saved;
   return {...saved,...(s.banked?{banked:s.banked,album:{...saved.album,pantry:album.pantry}}:{}),found:s.found.slice()}
 }
 const sideHop=!!s.flight?.side;
 return {v:1,album,...(s.banked?{banked:s.banked}:{}),realm:'wild',portals:1,length:LENGTH,hammer:s.hammer,axe:s.axe,paceId:s.paceId,duck:s.duck,den:s.den?.id??null,denDir:s.denDir,crossed:s.crossed,band:s.band,
   ...(s.tree&&s.crownSteps?{crownSteps:s.crownSteps}:{}),
   ...(s.tree?.spur?{spur:true}:{}),
   x:sideHop?s.flight.edge:s.bound?.x??s.x,z:s.logMount?.to??s.flight?.from??s.bound?.origin??s.bound?.z??s.z,side:s.side,mode:sideHop?'walk':s.mode==='digging'?(s.den?'den':'walk'):s.mode,tree:s.tree?.id??null,
   alt:s.alt,inset:s.tree?s.inset:0,...(s.tree?.link!=null?{link:true}:{}),...(s.wrap?{wrap:s.wrap}:{}),branch:s.branch,azimuth:s.azimuth,grip:s.grip,perched:s.perched,landed:s.landed,round:s.round,backLoop:!!s.backLoop,reverseLap:!!s.reverseLap,found:s.found.slice(),waterDir:s.waterDir,visited:s.visited,
   damp:+s.damp.toFixed(3),wetPaws:+s.wetPaws.toFixed(3),tailBits:s.tailBits,
   yaw:s.yaw,...(s.pathDir?{pathDir:heading(s)}:{}),pref:s.pref,bridge:s.bridge&&!sideHop,passed:s.passed}
}
export function load(storage){
 try{
   const save=JSON.parse(storage?.getItem(SAVE));
   if(save?.realm!=='wild'||save.v!==1)return null;
   // First bring pre-length saves up to the V08 survey. Then apply the
   // same landmark mapping used by imported portable saves.
   if(save.length==null&&Number.isFinite(save.z)&&save.z>85&&save.z<=126){
     const z=save.z;
     save.z+=15.75*clamp((z-85)/10,0,1)+15.75*clamp((z-102.75)/2.65,0,1)
   }
   if(save.length==null)save.length=LEGACY_LENGTH;
   return snapshot(create(save))
 }catch{return null}
}
// Only an explicit dig uncovers a tool. Walking past or over the patch
// never adds it to the pack, including on the way back through a log.
export function reachableTool(s){
 if(s.status!=='play'||s.mode!=='den'||!s.den||s.vault||s.h)return null;
 const o=denTools[s.den.id];
 if(!o||s[o.kind])return null;
 const ahead=(o.z-s.z)*heading(s);
 return ahead>=-.53&&ahead<=3.64||Math.abs(o.z-s.z)<1.17?o:null
}
export const hammerReach=s=>reachableTool(s)===treasure;
export const takeHammer=s=>takeTool(s,treasure);
export function takeTool(s,o){
 if(!o||reachableTool(s)!==o||s.intent?.obj===o)return false;
 s.duck=s.crawl=false;
 s.intent={obj:o};
 s.groom=0;
 return true
}
function collect(s,o,emit){
 if(o&&!s.found.includes(o.id)){
   if(mapTarget(s)===o)delete s.album.marker;
   s.found.push(o.id);if(o.kind==='gold')s.album.gold|=1<<o.tree;
   emit(o.kind,o)
 }
}
export function choose(s,side,emit){
 if(s.mode!=='fork'||![-1,1].includes(side))return;
 s.side=side;s.visited|=side===1?2:1;s.mode='walk';
 s.z+=s.entry*.02;s.dx=0;s.dz=s.entry;s.wait=.04;emit('choice')
}
function stepOff(s,dir,emit){
 if(s.pathDir!=null)s.pathDir=dir;
 s.z=dir===1?BANK+.03:WATER-.03;s.mode='walk';s.bridge=dir>0;s.pref=0;s.x=dir>0?0:1.27;s.passed=dir>0||s.passed;
 s.dz=dir;s.dx=0;s.speed=Math.min(1.37,speeds[s.paceId]);s.pace=0;s.h=0;s.wait=0;s.vz=dir*s.speed;s.vx=0;s.blend=.4;emit('shore')
}
function startHop(s,dir,emit){
 const d=s.z-WATER;
 for(const [a,b] of spans){
   const from=dir>0?a:b,to=dir>0?b:a;
   if(Math.abs(d-from)<1e-8){
     // Match each take-off to the physical gap, including the lateral bend.
     const u=routePoint(WATER+from,0,spanX(WATER+from)),v=routePoint(WATER+to,0,spanX(WATER+to));
     const span=Math.hypot(u.x-v.x,u.y-v.y),rise=bridgeY(to)-bridgeY(from);
     const lift=.168+.235*span+.094*Math.abs(rise),duration=Math.sqrt(8*lift/15.1);
     const prep=Math.max(from===0||from===CHANNEL?.108:.056,(s.lifting?.until||0)-s.time);
     s.flight={from:WATER+from,to:WATER+to,t:0,duration,lift,prep,hold:prep,span,rise};
     s.waterDir=dir;s.speed=0;s.pace=0;emit('hop');return true
   }
 }
 return false
}
// One contact drives paw compression, droplets, the surface and sound.
// The lateral entrance has no precomputed rise or lift.
export function waterContact(f){
 const rise=f.rise??bridgeY(f.to-WATER)-(f.side?0:bridgeY(f.from-WATER));
 const down=Math.max(0,(4*(f.lift??.59)-rise)/f.duration);
 const x=spanX(f.to),a=routePoint(f.from,0,f.side?f.edge:spanX(f.from)),b=routePoint(f.to,0,x);
 const dx=b.x-a.x,dz=b.y-a.y,length=Math.max(.001,Math.hypot(dx,dz));
 const bank=f.to<=WATER+.01||f.to>=BANK-.01,log=!bank&&f.to<=WATER+LOG_END+.01;
 const strength=clamp(.17+.044*down*down,.28,1.42)*(bank?.46:log?.61:1);
 return {down,x,dx:dx/length,dz:dz/length,drift:Math.min(.54,.107*length/f.duration),
   radius:log?.34:.754,strength,bank,log}
}
// Turn towards the open pool on either crossing. The stone, the save
// position and the direction for the next hop stay exactly where they are.
const moss=stops.slice(3,-1),laps=[1.21,1.76,2.31],drinkLength=3.98;
export const canDrink=s=>s.status==='play'&&s.mode==='water'&&!s.flight&&!s.wait&&!s.speed&&!s.pace&&
 !s.transit&&!s.drink&&!s.lifting&&moss.some(d=>Math.abs(s.z-WATER-d)<1e-6);
function beginDrink(s,emit){
 const yaw=Math.atan(spanSlope(s.z))+(s.waterDir<0?Math.PI:0)-1.04*s.waterDir;
 const x=spanX(s.z)+.94*Math.sin(yaw),z=s.z+.94*Math.cos(yaw);
 s.drink={time:0,yaw,x,z,dir:s.waterDir,point:routePoint(z,0,x)};
 emit('drink')
}
export function drinkPose(s){
 if(s.mode!=='water')return null;
 if(s.lifting){
   const {pose,until}=s.lifting,k=smooth((until-s.time)/.18);
   return {...pose,move:pose.move*k,lower:pose.lower*k*k,lap:pose.lap*k,swallow:pose.swallow*k,
     shake:pose.shake*k,view:pose.view*k}
 }
 if(!s.drink)return null;
 const t=s.drink.time,out=drinkLength-t;
 const move=smooth(t/.89)*smooth(out/.88),lower=smooth((t-.24)/.78)*smooth((3.16-t)/.69);
 let lap=0,swallow=0;
 for(const beat of laps){
   lap+=smooth(1-Math.abs(t-beat)/.208);
   swallow+=smooth(1-Math.abs(t-beat-.255)/.223)
 }
 const shake=s.gentle?0:smooth((t-2.81)/.13)*smooth((3.43-t)/.25)*Math.sin(34*(t-2.81));
 return {move,lower,lap,swallow,shake,dir:s.drink.dir,yaw:s.drink.yaw,pitch:-.936-.076*lap+.13*swallow,
   view:smooth(t/1.04)*smooth(out/.86)}
}
function stopDrinking(s){
 if(!s.drink)return;
 // Let the muzzle rise first during the preload of the requested hop.
 // No later sip may make a sound or disturb the water on cancellation.
 const pose=drinkPose(s);
 if(pose.move>.015)s.lifting={pose,until:s.time+.18};
 s.drink=null
}
function drinking(s,dt,emit){
 const a=s.drink,prev=a.time;
 a.time+=dt;
 for(const beat of laps)if(prev<beat&&a.time>=beat){
   if(s.rings.length>=4)s.rings.shift();
   s.rings.push({point:a.point,x:a.x,z:a.z,at:s.time-(a.time-beat),dx:0,dz:0,drift:0,radius:0,
     strength:.39,brook:false,sip:true});
   emit('sip')
 }
 if(a.time>=drinkLength)s.drink=null
}
function stream(s,dt,i,emit){
 if(s.lifting&&s.time>=s.lifting.until)s.lifting=null;
 if(s.drink){
   if(!s.pace&&Math.max(Math.abs(i.x),Math.abs(i.z))<.11)return drinking(s,dt,emit);
   stopDrinking(s)
 }
 const f=s.flight;
 if(f){
   if(f.hold>0){
     const dtLoad=Math.min(dt,f.hold);
     f.hold-=dtLoad;dt-=dtLoad;
     if(!dt)return
   }
   f.t=Math.min(1,f.t+dt/f.duration);s.z=mix(f.from,f.to,f.t);s.h=4*f.t*(1-f.t)*(f.lift??.59);
   if(f.t>=1){s.z=f.to;s.h=0;s.flight=null;s.wait=.097;
     // Impact follows the downward velocity at contact.
     const contact=waterContact(f);
     s.plant=clamp(contact.down*.042,.125,.23);s.gait=.32;splash(s,contact);s.shakeDue=true;emit('stone')}
   return
 }
 const axis=Math.abs(i.z)>.26?i.z:i.x;
 if(Math.abs(axis)>.1)s.pace=0;
 const n=s.pace||axis;
 s.speed=0;
 if(Math.abs(n)<.11||s.wait>0)return;
 const dir=Math.sign(n);
 if(s.waterDir!==dir){s.waterDir=dir;s.wait=.135;return}
 if((dir>0&&s.z>=BANK-.001)||(dir<0&&s.z<=WATER+.001)){stepOff(s,dir,emit);return}
 if(startHop(s,dir,emit))return;
 const rate=s.pace?crossingSpeeds[i.sprint?2:s.paceId]:paceRate(s,i,crossingSpeeds);
 s.speed=Math.min(1,Math.abs(n))*rate;
 const prev=s.z;
 s.z=clamp(s.z+dir*s.speed*dt,WATER+LOG_START,WATER+LOG_END);
 const a=routePoint(prev,0,spanX(prev)),b=routePoint(s.z,0,spanX(s.z));
 s.walk+=Math.hypot(a.x-b.x,a.y-b.y,bridgeY(prev-WATER)-bridgeY(s.z-WATER));
 if(s.pace&&(s.z===WATER+LOG_START||s.z===WATER+LOG_END))s.pace=0
}
function startGroom(s,emit){
 const sitting=s.mode==='top'&&s.perch===1&&!s.impact&&!s.wrap;
 if(!sitting&&s.mode!=='walk'||s.h||s.bound||s.charging||s.duck||s.wait)return;
 s.align=null;s.speed=s.vx=s.vz=0;
 if(!s.groom)s.look=sitting?crossingSide(s):Math.sin(s.yaw)<0?-1:1;
 // Transfer the starting turn into the real heading before the first
 // reaction. Otherwise the two rotations add up during the transition.
 if(s.openingPose){
   s.yaw+=s.openingPose*2.22;s.poise=Math.max(s.poise,s.openingPose);s.openingPose=0
 }
 react(s);s.rest=Math.max(s.rest,.12);emit('groom')
}
export function cancelCharge(s){s.charging=false;s.charge=0;s.takeoff=0;s.dragAim=null}
// Sample pointer events immediately, including a final position delivered
// on release between physics ticks. The simulation owns the launch itself.
export function aimJump(s,aim){
 if(!s.charging||s.mode!=='walk'||!aim)return;
 s.dragAim=aim;
 s.charge=aim.power*CHARGE;
 if(!aim.cancel){s.dx=aim.x;s.dz=aim.z}
}
export function prepare(s){
 if(s.ascent||s.assembly||s.valley&&!Valley.canJump(s))return false;
 if(s.mode!=='walk'||s.h||s.bound||s.wait||s.charging||s.status!=='play')return false;
 s.intent=null;s.takeoff=s.speed;s.groom=0;s.duck=false;s.align=null;s.groundJump=null;
 s.charging=true;s.dragAim=null;s.charge=0;s.vz=s.vx=s.speed=0;
 return true
}
// One trajectory calculation for both takeoff and the landing preview. A
// moving launch brings momentum, the thumb or arrow keys choose the bearing.
// Convert the incoming world bearing to the grip frame of the actual
// trunk. On a bend neither the lane nor the bough is a world axis.
function barkAzimuth(s,t){
 const root=routePoint(t.z,t.side,t.x),start=routePoint(s.z,t.side,s.x);
 const bearing=Math.atan2(start.y-root.y,start.x-root.x);
 return wrapAngle(limbBearing(t)+Math.sign(partner(t).x-t.x)*Math.PI/2-bearing)
}
// A directed launch can pass through an opening or end on bark. The aim
// indicator and the simulation use the same gap, cone and contact point.
function directed(s,ux,uz,range,run,pressure){
 if(s.bridge)return;
 // Boarding by jumping uses the same supporting surface as walking on the
 // log. Preserve the normalized flight clock when the camera moves across.
 if(uz>.64&&s.z>=WATER-3.55&&s.z<WATER&&wantsLog(s)&&s.z+uz*range>=WATER-.062){
   const z=clamp(s.z+uz*range,WATER+LOG_START,WATER+LOG_END-.2),x=spanX(z);
   const length=Math.hypot(z-s.z,x-s.x),lift=.51+.172*run+.33*pressure;
   return {x:s.x,z:s.z,toX:x,toZ:z,range:length,lift,rise:bridgeY(z-WATER),board:true,
     duration:.39+.086*length,t:0}
 }
 if(Math.abs(uz)>.54){
   const dir=Math.sign(uz);
   for(const d of dens){
     const door=dir===1?d.z:d.end,gap=(door-s.z)*dir,along=gap/Math.abs(uz);
     if(gap<0||along>range+.71)continue;
     if(pressure>=.54&&gap<=4.09)return roofPlan(s,{d,dir,z:door});
     const reach=clamp(.81+.46*run+.5*pressure,.75,1.77),toZ=door+dir*reach;
     const toX=clamp(s.x+ux*(along+reach),-.74,.74),len=Math.hypot(toX-s.x,toZ-s.z);
     return {x:s.x,z:s.z,toX,toZ,range:len,opening:{d,dir,z:door},
       lift:.29+.093*run+.085*pressure,duration:clamp(.32+len*.091,.42,.8),t:0}
   }
 }
 let best=null,depth=range+1;
 for(const t of trees){
   if(!onPath(s,t)||s.regrip>0)continue;
   const x=t.x-s.x,z=t.z-s.z,along=x*ux+z*uz,across=Math.abs(x*uz-z*ux);
   if(along<.18||along>depth||across>.73||along<across*.83)continue;
   if(s.side===0&&(t.z>FORK&&s.z<FORK||t.z<JOIN&&s.z>JOIN))continue;
   if(dens.some(d=>s.z<=d.z&&t.z>d.z||s.z>=d.end&&t.z<d.end))continue;
   best=t;depth=along
 }
 if(!best)return;
 // Leave the chest and wrists room to fold against the widening foot
 // of the oak. The preview uses the same stand-off as the jump.
 const rise=.87+.36*run+.62*pressure,length=dist(s,best);
 const reach=Math.max(0,length-stemWidth(rise)-.125),f=reach/length;
 return {x:s.x,z:s.z,toX:mix(s.x,best.x,f),toZ:mix(s.z,best.z,f),oak:best,
   range:reach,rise,azimuth:barkAzimuth(s,best),launchYaw:s.yaw+s.openingPose*2.22,lift:.325+.11*run,
   duration:clamp(.272+.092*length,.33,.72),t:0}
}
export function plan(s){
 const pressure=smooth((s.charge-.09)/(CHARGE-.09)),run=clamp(s.takeoff/5.25,0,1);
 const length=Math.hypot(s.dx,s.dz)||1,ux=s.dx/length,uz=s.dz/length;
 let range=.85+1.58*run+(2.49-.55*run)*pressure;
 let lift=.32+.32*run+.68*pressure;
 if(s.region)return tripPlan(s,ux,uz,range,lift,pressure);
 if(s.homeRun){
   if(ux)range=Math.min(range,Math.max(0,((ux>0?HOME_LIMIT:-outerLimit(s.z))-s.x)/ux));
   let toX=s.x+ux*range;
   const toZ=s.z+range*uz*HOME_RADIUS/(HOME_RADIUS-(s.x+toX)/2);
   toX=clamp(toX,-outerLimit(toZ),HOME_LIMIT);
   return {x:s.x,z:s.z,toX,toZ,range,lift,duration:Math.sqrt(8*lift/14.2),t:0}
 }
 const direct=directed(s,ux,uz,range,run,pressure);
 if(direct)return direct;
 // Trace the intended path in small increments. Trim impossible landings at
 // solid tree trunks, low ceilings and forks. Always leave room to turn.
 let safe=0;
 const steps=Math.ceil(range/.045);
 for(let j=1;j<=steps;j++){
   const m=range*j/steps,x=s.x+m*ux,z=s.z+m*uz;
   if(z<0||z>LENGTH||!validLane(z,x,s.bridge)||(!s.bridge&&z>=WATER&&z<BANK&&x>1.4))break;
   if((!s.side&&((s.z<FORK&&z>=FORK)||(s.z>JOIN&&z<=JOIN)))||
      (s.side&&(z<FORK||z>JOIN))||s.bridge&&(z<BANK||z>MERGE)||
      (!s.bridge&&wantsLog(s)&&s.z<WATER&&z>=WATER))break;
   if(z>OAK_RAMP.foot&&z<OAK_RAMP.lip&&x<rampLimit(z))break;
   if(trees.some(t=>onPath(s,t)&&Math.hypot(t.x-x,t.z-z)<.55))break;
   if(dens.some(d=>z>d.z&&z<d.end))break;
   safe=m
 }
 return {x:s.x,z:s.z,toX:s.x+safe*ux,toZ:s.z+safe*uz,range:safe,
   lift,duration:Math.sqrt(8*lift/14.2),t:0}
}
export function release(s,emit){
 if(!s.charging||s.mode!=='walk'||s.status!=='play')return;
 if(s.dragAim?.cancel){cancelCharge(s);return}
 const jump=plan(s);
 jump.aimed=s.charge>.12||!!s.dragAim;
 // Charging has stopped the feet. Keep the actual incoming pace, even
 // with a half-deflected stick or a short jump aimed across the path.
 if(isGroundJump(jump)&&!s.region&&!s.bridge&&!s.homeRun){
   const {range,lift,duration}=jump;
   s.groundJump={speed:s.takeoff,range,lift,duration,landed:null,
     startYaw:s.yaw+s.openingPose*2.22,lead:s.gait<.5?1:-1,gait:s.gait,
     seated:smooth(Math.max(s.poise,s.openingPose))*(1-s.crouch)}
 }
 cancelCharge(s);
 if(jump.roof){startRoof(s,jump,emit);return}
 // Preserve the launching foot and its last pressure through take-off.
 s.bound=jump;s.wait=0;s.plant=0;
 s.rest=0;s.vy=4*s.bound.lift/s.bound.duration;emit('jump')
}
// The last safe stance is also the checkpoint during a roof jump. The
// horizontal and vertical clocks are separate so a close take-off clears
// the rim before the paws pass the entrance plane.
function roofPlan(s,m){
 const toX=clamp(s.x*.54,-.84,.84),toZ=m.z+m.dir*.89;
 return {roof:true,dir:m.dir,d:m.d,x:s.x,z:s.z,toX,toZ,t:0,
   range:Math.hypot(s.x-toX,s.z-toZ),duration:.91,rise:roofHeight(toX),lift:1.55}
}
// The roof lip delays the horizontal part of the leap. Both renderers
// sample the same path as the physics, even when starting at the rim.
export function jumpPoint(b,t){
 let f=t;
 if(b.roof){
   const edge=b.dir>0?b.d.z:b.d.end;
   const rim=Math.min(.44,Math.abs((edge-b.z)/(b.toZ-b.z)));
   f=t<.44?rim*t/.44:mix(rim,1,(t-.44)/.56)
 }else if(b.exit)f=1-(1-t)**1.68;
 const z=mix(b.z,b.toZ,f);
 let x=mix(b.x,b.toX,f);
 if(b.opening&&(z-b.opening.z)*b.opening.dir>=0)x=clamp(x,-INSIDE,INSIDE);
 const rise=b.exit?-(b.base??roofHeight(b.x)):b.rise||0;
 return {x,z,h:rise*t+4*b.lift*t*(1-t),vy:(rise+4*b.lift*(1-2*t))/b.duration}
}
function startRoof(s,b,emit){
 b.saved=snapshot(s);s.vault=b;s.mode='roof';s.den=b.d;s.denDir=b.dir;
 s.duck=s.crawl=false;s.intent=s.align=null;s.groom=s.buffer=s.plant=s.speed=0;
 s.dz=b.dir;s.dx=0;s.gait=.93;emit('jump')
}
function roofLeap(s,emit,off){
 const dir=Math.sign(s.dz||s.denDir),edge=dir>0?s.den.end:s.den.z;
 const distance=Math.abs(edge-s.z);
 const length=off?1.65:1.37+.22*s.speed;
 if(onRamp(s)){
   const leave=dir<0&&s.z-length<OAK_RAMP.foot+.28;
   const toZ=leave?.36:s.z+dir*length,toX=leave?-1.57:rampX(toZ);
   const base=deck(s);
   s.vault={saved:snapshot(s),exit:leave,x:s.x,z:s.z,toX,toZ,base,
     rise:rampHeight(toZ,toX)-base,dir,t:0,duration:.64,lift:.82};
   s.dx=0;s.dz=dir;s.plant=0;emit('jump');return
 }
 const leave=distance<length+.28;
 const toZ=leave?edge+dir*1.13:s.z+dir*length;
 s.vault={saved:snapshot(s),exit:leave,x:s.x,z:s.z,toX:leave?s.x*.42:s.x,toZ,
    dir,t:0,duration:leave?.86:.55,lift:leave?1.36:.52};
 s.dx=0;s.dz=dir;s.plant=0;emit('jump')
}
export function deck(s){
 if(s.mode==='log'){
   const t=s.logMount?.t??1;
   return logHeight(s.z)*smooth(t)+.21*4*t*(1-t)
 }
 if(s.mode!=='roof'||s.vault?.roof)return 0;
 if(s.vault?.base!=null)return s.vault.base;
 if(onRamp(s))return rampHeight(s.z,s.x);
 return s.vault?.exit?roofHeight(s.vault.x):roofHeight(s.x)
}
function onRoof(s,dt,i,emit){
 const b=s.vault,ox=s.x,oz=s.z;
 if(b){
   const t=b.t=Math.min(1,b.t+dt/b.duration);
   Object.assign(s,jumpPoint(b,t));
   if(t>=1){
     s.vault=null;s.plant=.23;s.h=s.vy=0;s.speed=0;
     if(b.exit){
       s.den=null;s.mode='walk';s.vz=b.dir*.92;s.regrip=.22;emit('exit')
     }
     emit('land')
   }
   return
 }
 const len=Math.max(1,Math.hypot(i.x,i.z)),v=paceRate(s,i)*dt;
 const x=i.x/len,z=i.z/len;
 // Both ways preserve the lateral offset on the gently curving limb.
 // The centre and far shoulder still have the original automatic leap.
 const ramp=onRamp(s)||s.den===dens[0]&&z<0&&oz+z*v<=s.den.z&&ox<=rampX(s.den.z)+OAK_RAMP.width;
 s.z=clamp(oz+z*v,ramp?OAK_RAMP.foot:s.den.z,s.den.end);
 s.x=ramp?rampX(s.z)+clamp(ox-rampX(oz)+x*v,-OAK_RAMP.width,OAK_RAMP.width):
   clamp(ox+x*v,-DECK,DECK);
 if(x||z){s.dx=x;s.dz=z}
 const step=Math.hypot(s.x-ox,s.z-oz,ramp?rampHeight(s.z,s.x)-rampHeight(oz,ox):0);
 s.walk+=step;s.speed=step/dt;
 if(ramp){
   if(s.z===OAK_RAMP.foot&&z<0){
     s.mode='walk';s.den=null;s.vz=z*v/dt;s.plant=.11;emit('exit')
   }
   return
 }
 if(s.z===s.den.z&&z<0||s.z===s.den.end&&z>0)roofLeap(s,emit,true)
}
function enter(s,m,emit,vault=null){
 s.den=m.d;s.denDir=m.dir;s.mode='den';s.align=null;s.crawl=s.duck&&!vault;
 s.duck=s.crawl;s.vault=vault;s.bound=null;s.buffer=0;
 s.z=vault?s.z:m.z+m.dir*.008;s.x=clamp(s.x,-INSIDE,INSIDE);
 s.vz=s.vx=0;s.dz=m.dir;s.dx=0;s.blend=.26;s.groom=0;
 if(!vault)s.vz=m.dir*s.speed;
 emit('enter')
}
function vaultDen(s,emit){
 if(s.vault)return;
 const dir=Math.sign(s.dz||s.denDir),r=clamp(s.speed/4,0,1);
 const length=1.48+1.11*r;
 s.vault={x:s.x,z:s.z,toX:s.den.x,toZ:s.z+dir*length,range:length,
   lift:.295+.069*r,duration:.441+.081*r,t:0};
 s.gait=.93;s.plant=0;s.rest=0;s.dz=dir;s.dx=0;emit('jump')
}
function passage(s,dt,i,emit){
 const d=s.den,ox=s.x,oz=s.z,b=s.vault;
 const forward=Math.abs(i.z)>.11?clamp(i.z,-1,1):0;
 let x=Math.abs(i.x)>.16?clamp(i.x,-1,1):0;
 // Clockwise the second junction starts inside the last few metres of
 // the grotto. Remember a short turn there, before the mouth narrows.
 if(!b&&forward<-.1&&forkAhead(s)===-1&&Math.abs(x)>.185){
   s.wish=Math.sign(x);s.wishUntil=s.time+7.25;
   if(Math.abs(x)<.57)x=clamp(s.wish*.29-s.x,-.42,.42)
 }
 if(b){
   b.t=Math.min(1,b.t+dt/b.duration);
   s.x=clamp(mix(b.x,b.toX,b.t),-INSIDE,INSIDE);s.z=mix(b.z,b.toZ,b.t);
   s.h=4*b.lift*b.t*(1-b.t);s.vy=4*b.lift*(1-2*b.t)/b.duration;
   if(b.t===1){s.h=s.vy=0;s.plant=.16;s.gait=.32;s.crouch=Math.max(s.crouch,.78);s.vault=null;emit('land')}
 }else{
   const pace=s.crawl?1.22:paceRate(s,i)*.92;
   s.x=clamp(s.x+x*dt*1.72,-INSIDE,INSIDE);
   s.z+=forward*dt*pace;
   if(x||forward){s.dx=x*.58;s.dz=forward||s.denDir*.23}
 }
 const distance=Math.hypot(s.x-ox,s.z-oz);
 s.walk+=distance;s.speed=distance/dt;
 if(Math.abs(s.z-(d.z+d.end)/2)<.43)collect(s,finds.find(o=>o.den===d.id),emit);
 if(s.z<d.z||s.z>d.end){
   const dir=s.z<d.z?-1:1;
   if(dir===s.denDir)s.crossed|=1<<d.id;
   const edge=dir>0?d.end:d.z;
   s.z=edge+dir*.008;
   s.dx=0;s.dz=dir;s.mode='walk';s.den=null;s.intent=null;s.crawl=s.duck=false;
   s.blend=.31;s.wait=0;s.vz=forward*s.speed;
   if(s.vault){
     // Continue the very same arc in daylight. Rebase the horizontal
     // origin to account for the thickness of the cave's rim.
     const length=b.range;
     const remain=length*(1-b.t);
     s.bound={...b,x:b.x,toX:b.toX,z:s.z-dir*length*b.t,toZ:s.z+dir*remain,
       opening:null,origin:s.z,range:length};s.vault=null
   }
   emit('exit')
 }
}
const doorWidth=gap=>mix(INSIDE,2.35,smooth(gap/1.46));
function coverGates(s,ox,oz,emit){
 if(!s.region&&!s.bound&&s.z>=OAK_RAMP.foot&&s.z<OAK_RAMP.lip){
   const x=rampX(s.z),t=s.z-OAK_RAMP.foot;
   if(t<.34&&s.x<x+OAK_RAMP.width&&!s.intent&&!s.align&&s.z>oz&&s.dz>.14){
     s.mode='roof';s.den=dens[0];s.denDir=1;s.duck=false;s.crouch=0;
     s.x=Math.max(s.x,x-OAK_RAMP.width);s.buffer=0;return true
   }
   // Follow the inner edge of the wood when coming out of the doorway.
   s.x=Math.max(s.x,rampLimit(s.z))
 }
 for(const d of dens){
   const dir=oz<=d.z?1:oz>=d.end?-1:0;
   const door=dir===1?d.z:d.end;
   // Narrow the outer verge gradually so neither a sprint nor diagonal
   // motion can slip through the wall. Retreating opens the verge again.
   const gap=(door-s.z)*dir;
   if(dir&&gap<1.46&&!s.bound){
     const width=doorWidth(gap);
     // A side step at the first trunk follows its curved lip back into
     // the clearing. A forward stride still goes through the hollow.
     if(d===dens[0]&&dir===1&&s.z<APPROACH&&s.x>width&&s.dx>.22&&
        Math.abs(s.dz)<.43&&homeJunction(s)&&!s.align){
       s.z-=Math.max(0,Math.min(s.x-width,s.x-ox,s.z-2.6))*.86
     }
     s.x=clamp(s.x,-width,width);
     if(gap<=0&&(s.z-oz)*dir>0){
       enter(s,{d,dir,z:door},emit);return true
     }
   }
 }
 return false
}
// A tap on an object plans a short approach in trail coordinates. Manual
// steering always takes priority. Targets cannot teleport across split paths.
export function pointTo(s,obj,emit){
 if(s.homeRun)return false;
 if(!obj||s.mode!=='walk'||s.bound||s.charging||s.status!=='play'||s.bridge||!onPath(s,obj))return false;
 if(Math.abs(obj.z-s.z)>10.25||(obj.z-s.z)*heading(s)<-1.6||
    (!s.side&&((s.z<FORK&&obj.z>=FORK)||(s.z>JOIN&&obj.z<=JOIN))))return false;
 if(obj.kind==='door'||obj.kind==='roof'){
   const d=dens[obj.den];
   if(!d||obj.z!==d.z&&obj.z!==d.end)return false;
   const dir=obj.z===d.z?1:-1;
   if((obj.z-s.z)*dir<-.04)return false;
   s.intent={obj,dir,stalled:0};s.groom=0;s.align={d,dir,z:obj.z};
   if(obj.kind==='roof'){
     s.duck=false;
     if(Math.abs(obj.z-s.z)<=3.35)startRoof(s,roofPlan(s,s.align),emit);
     return true
   }
   s.duck=!obj.leap;if(s.duck)emit('duck');return true
 }
 if(!['oak','dig','nut','curio','part','kit'].includes(obj.kind))return false;
 if(obj.kind==='kit'&&(!kitFinds(s).includes(obj)||hasFind(s,obj)||obj.band!=null))return false;
 if(obj.kind==='part'&&(!parts.includes(obj)||cargo(s)||!inForest(s,obj)))return false;
 if(obj.kind==='curio'&&(!curios.includes(obj)||owns(s,obj)))return false;
 if(dens.some(d=>s.z<=d.z&&obj.z>d.z||s.z>=d.end&&obj.z<d.end))return false;
 if((obj.kind==='dig'||obj.kind==='nut')&&s.found.includes(obj.id))return false;
 s.intent={obj,stalled:0};s.align=null;s.groom=0;s.duck=false;return true
}
function approach(s,i,dt,emit){
 const task=s.intent;
 if(!task)return i;
 if(Math.hypot(i.x,i.z)>.15||s.mode!=='walk'&&!inDen(s)){
   s.intent=null;return i
 }
 const o=task.obj;
 if(inDen(s)){
   if(o!==denTools[s.den.id])return {...i,z:s.denDir};
   const dx=o.x-Math.sign(o.x)*.47-s.x,dz=o.z-s.z;
   if(Math.hypot(dx,dz)<.57){
     startDig(s,o,emit);
     return {x:0,z:0}
   }
   return {x:clamp(dx*2,-1,1),z:clamp(dz*1.52,-1,1)}
 }
 const door=o.kind==='door'||o.kind==='roof';
 if(o.kind==='kit'&&dist(s,o)<.91){
   s.intent=null;if(nearbyKit(s)===o)work(s,emit);
   return i
 }
 if(o.kind==='part'&&dist(s,o)<.91){
   s.intent=null;if(nearbyPart(s)===o)work(s,emit);
   return i
 }
 if(o.kind==='door'&&o.leap&&Math.abs(s.z-o.z)<2.06){
   if(!s.bound&&Math.abs(s.x)<.9){
     s.bound=directed(s,0,task.dir,2.09,0,0);
     s.gait=.93;s.plant=s.rest=0;s.align=null;
     s.dx=0;s.dz=task.dir;emit('jump')
   }
   if(s.bound)return {x:0,z:0}
 }
 if(o.kind==='roof'&&Math.abs(o.z-s.z)<=2.24){
   startRoof(s,roofPlan(s,{d:dens[o.den],dir:task.dir,z:o.z}),emit);return {x:0,z:0}
 }
 if(!door&&(o.kind==='nut'?s.found.includes(o.id):o.kind==='curio'?owns(s,o):near(s)===o)){
   s.intent=null;
   if(o.kind!=='nut'&&o.kind!=='curio')action(s,'act',emit,true);
   return i
 }
 const dz=o.z-s.z,dx=o.x-s.x;
 if(s.speed<.055)task.stalled+=dt;else task.stalled=0;
 if(task.stalled>.62){s.intent=null;s.align=null;emit('blocked');return i}
 const along=door?task.dir*clamp(1.48-Math.abs(dx),0,1):dz;
 const z=door?along:clamp(along,-1,1);
 return {...i,x:clamp(dx*1.94,-1,1),z}
}
export function readyBranch(s){
 return s.relay||s.detour?-1:s.mode==='top'?s.band:rung(s)
}
// The gold mark is a choice of landing, never an intermediate stop.
export function jumpTo(s,target,emit){
 const k=readyBranch(s);
 if(s.status!=='play'||s.transit||!Number.isInteger(target)||target<0||target>highestLanding(s.tree,k))return false;
 jumpBranch(s,k,emit,target);return true
}
// Compare paw heights in world space. On the hillside, identical
// labels on two trunks can mean a difference of more than a metre.
export function landingRise(tree,k,target){
 const other=partner(tree);
 const height=(t,i)=>elevation(t.z)+branchHeight(t,i)+branchProfile(t,i).grade*branchProfile(t,i).length+branchLift(t,i,0);
 return height(other,target)-height(tree,k)
}
export function highestLanding(tree,k){
 if(!tree?.spur||k<0||k>=2)return k;
 const rise=landingRise(tree,k,k+1),gap=landingDistance(tree,k,k+1);
 // Leave room to descend onto the pad after clearing the higher lip.
 return rise<=1.9&&gap<=6.1?k+1:k
}
// The landing preview and flight have one source of truth for time and lift.
export function flightPlan(tree,k,target){
 const lower=target<k;
 // Each tip follows the slope between the two roots. Use the actual
 // vertical difference between those tips, even on the return jump.
 const drop=-landingRise(tree,k,target);
 // Preserve the rhythm of chained, level return jumps on tight bends.
 const gap=landingDistance(tree,k,target);
 const launchSpeed=2.44+.13*gap;
 const gravity=lower?12.6:10.16;
 const level=.49+.076*gap;
 const duration=lower?Math.max(level,(launchSpeed+Math.sqrt(launchSpeed**2+2*gravity*drop))/gravity):
   level+(tree.spur?.072*Math.max(0,-drop-.35):0);
 const arc=gravity*duration*duration/8;
 // Downward speed at contact is the derivative of the preview parabola.
 const down=(drop+4*arc)/duration;
 return {duration,arc,landingForce:clamp((down-3)/12,0,1)}
}
export function branchFlex(t,k){
 const length=limbLength(t,k)*t.chord/t.span;
 return (.97+.15*smooth((length-1.6)/5.5))*(.167/tipRadius(t,k))**1.58
}
// Settle into the haunches, then drive through the back pads in a
// shorter stroke. At the launch frame all compression has released.
export function launchCompression(elapsed){
 if(elapsed<=-LOAD||elapsed>=0)return 0;
 const t=1+elapsed/LOAD;
 const phase=t-.072*Math.sin(Math.PI*t);
 return Math.sin(Math.PI*smooth(phase))
}
// A shared, short lens cue for special finds. Fade back to the player's
// framing when aiming or inspecting the surroundings. Never alter the
// saved zoom or orbit, even if a jump interrupts the discovery.
export function discoveryZoom(s){
 if(!s.discovery||s.gentle||s.photo||s.lensZoom||s.orbit?.hold||s.bound||s.charging||s.transit)return 0;
 const t=s.time-s.discovery.at;
 const manual=smooth(Math.hypot(s.orbit?.pan||0,s.orbit?.tilt||0)/.17);
 const aiming=s.mode==='swing'?smooth(s.elapsed/.22):smooth(s.sight||0);
 const pace=s.coast??s.speed;
 return smooth(t/.31)*(1-smooth((t-.47)/.61))*(1-manual)*(1-aiming)*(1-.55*smooth(pace/4))
}
// Keep the incoming tip visible over the back before a long launch.
// Begin the pullback once the paws are planted, not during the turn.
export function crossingRoom(s){
 if(s.mode!=='swing')return 0;
 const reach=landingDistance(s.tree,s.band,s.toBand),t=s.elapsed-s.launch;
 return smooth((reach-2.37)/1.77)*smooth((t+LOAD)/.32)*(1-smooth(t/(.57*s.duration)))
}
// Keep a lower receiving bough in sight over the shoulder through
// the crest of a jump. Settle the lens before the first paw lands.
export function landingView(s){
 if(s.mode!=='swing'||s.gentle||s.photo||s.toBand>=s.band)return 0;
 const t=s.elapsed-s.launch;
 const free=1-smooth(Math.hypot(s.orbit?.pan||0,s.orbit?.tilt||0)/.32);
 return free*smooth((s.band-s.toBand)/2)*smooth((t+LOAD)/(LOAD+.11))*smooth((.96-t/s.duration)/.46)
}
// The tip springs back freely once the rear pads leave the bark.
export function branchRelease(flex,elapsed){
 return elapsed>0?.034*flex*Math.sin(22*elapsed/Math.sqrt(flex))*Math.exp(-6*elapsed):0
}
// The front pads catch first, then the hind feet add their weight. Both
// renderers use the same damped response, including a queued return.
export function branchSpring(s){
 if(!s.impact)return 0;
 const t=SETTLE-s.impact-.022,force=s.catchForce||0;
 if(t<=0)return 0;
 const flex=branchFlex(s.tree,s.band),rate=1/Math.sqrt(flex);
 // The wrists take the first, short impulse. The hind pair shares
 // more of a deep landing and damps the next oscillation of the wood.
 const damp=(.76+.41*force)*smooth((t-.18)/.36);
 const pulse=(x,press)=>x<=0?0:Math.sin(20*rate*x)*Math.exp(-5.4*rate*x-damp)*smooth(x/press);
 const front=.83*pulse(t,.05+.014*force);
 const rear=(.36+.12*force)*pulse(t-.077-.036*force,.085);
 return -flex*(.091+.077*force)*(front+rear)*smooth(s.impact/.18)
}
export const runningUp=s=>s.mode==='swing'&&s.perch===1&&s.inset>0&&s.elapsed<s.launch-LOAD;
const APPROACH_SPEED=3.48;
// A stationary finger previews a landing. The gold height buttons stay
// fixed in screen space while the camera looks down through the branches.
export const bandSpacing=h=>clamp(.104*h,49,88);
export const bandRow=(h,j)=>.665*h-j*bandSpacing(h);
export function aimAt(s,k){
 if(s.relay||s.detour||s.mode!=='top'||s.impact>.18||s.perch<.75||!Number.isInteger(k)||k<0||k>highestLanding(s.tree,s.band))return false;
 s.aimBand=k;s.groom=0;return true
}
function jumpBranch(s,k,emit,target=k){
 s.pullUp=null;
 const initial=clamp(s.speed/APPROACH_SPEED,0,1)*(1-s.backing);
 s.groom=0;s.band=k;s.toBand=target;s.mode='swing';s.elapsed=s.speed=s.turn=0;
 // Give a chained return enough time to plant the paws and face back.
 const reframe=Math.max(.5*s.impact,s.impact-.32);
 s.launchPerch=s.perch;s.launchAim=s.depression;
 const recenter=Math.max(0,Math.abs(s.orbit.pan)/5.8-.16);
 // On a direct tap, give Sammy time to look down before pushing off.
 // A held preview already supplied that time and can launch immediately.
 const spot=target!==k&&s.perch>=.75?.19*(1-s.sight):0;
 if(!s.perch)s.inset=limbLength(s.tree,k);
 s.homeward=null;
 // Allow enough time to finish the approach before loading the hind feet.
 const gather=woodLeft(s)/APPROACH_SPEED;
 // Integrate a smooth velocity ramp at each end. Short approaches
 // shorten both ramps together so their distances can never overlap.
 s.launchWrap=s.wrap;
 s.runStart=(1-s.perch)*.48+wrapTime(s.wrap);
 s.accelTime=Math.min(.19,gather*.85);
 s.startPace=s.wrap?0:initial;
 s.brakeTime=Math.min(.19,gather*.85);
 s.runEnd=s.runStart+gather+.5*(s.brakeTime+(1-s.startPace)*s.accelTime);
 // Spot the landing while moving. Only a standing leap needs the full
 // extra pause to rise from the haunches and take in a lower target.
 s.launch=LOAD+s.runEnd+reframe+Math.max(0,.157*s.poise+recenter+spot-gather);s.perched=true;
 Object.assign(s,flightPlan(s.tree,k,target));
 s.aimBand=null;s.ladder=-1;s.holdStill=true;
 if(!s.impact)s.plant=0;
 emit('hop')
}
// Preserve continuous angles while stepping around a limb. atan2 alone
// changes sign at the back of a trunk, causing a sudden half-turn.
function unwind(s,turn,travel){
 if(s.perch<=0||s.perch>=1){s.coil=null;return}
 if(!s.coil){
   const axis=Math.sign(partner(s.tree).x-s.tree.x)*Math.PI/2-s.tree.stations[s.band].yaw;
   const a=s.azimuth;
   s.coil={around:delta(axis,a),orbit:delta(axis+a,0),
     grip:s.gripTarget-delta(s.gripTarget,s.grip),
     heading:s.gripTarget+delta(axis+a,s.gripTarget)}
 }
 const c=s.coil;
 c.grip+=turn;c.heading+=travel;c.orbit+=travel;c.around-=travel
}
function changeSupport(s,tree,duration){
 return {from:{...s,transfer:null},start:s.time,tree,duration}
}
function mount(s,t){
 // Count net crossings of neighbouring oaks. A return jump undoes
 // the last step. A new climb starts a fresh lap at any tree.
 const last=s.tree,steps=s.crownSteps||0;
 s.crownSteps=last&&!t.spur?(Math.abs(steps)===circuit.length?0:steps)+Math.sign(trailDelta(last,t)):0;
 if(Math.abs(s.crownSteps)===circuit.length)s.round=true;
 s.coil=null;s.transfer=null;s.hook=s.pullUp=s.relay=s.detour=null;
 s.boughGait=null;s.boughView=0;
 s.groom=0;s.crouch=0;s.duck=false;s.align=null;s.rapid=0;s.ladder=-1;s.intent=null;
 s.inset=s.backing=s.wrap=s.wrapStride=s.sideStep=0;s.homeward=null;s.crossInput=0;s.topStop=0;
 s.tree=t;s.branch=t.branch;s.x=t.x;s.z=t.z;s.side=t.side;s.speed=0;s.vx=s.vz=0;s.turn=0;
 s.rise=s.traverse=s.creep=s.plant=0;s.perch=0;s.perched=false;s.landed=false;s.grip=s.gripTarget=s.azimuth=0
}
function grabBark(s,t,y,emit){
 const jump=s.bound,transfer=changeSupport(s,t,jump?.34:.32);
 const azimuth=jump?.azimuth??barkAzimuth(s,t);
 // Let the hands arrest the jump before the feet push into the first
 // upward stroke. Carry the last partial tick through initial contact.
 transfer.start-=jump?.overrun||0;
 transfer.height=Math.max(.34,y);
 s.h=s.vy=s.buffer=0;s.bound=null;
 mount(s,t);s.transfer=transfer;s.alt=transfer.height;s.azimuth=azimuth;
 s.dz=1;s.dx=0;s.blend=transfer.duration;s.wait=(jump?.18:.21)-(jump?.overrun||0);
 ascend(s);emit('bark')
}
function down(s,emit){
 // Return beside the trunk we actually climbed down, offset along the trail
 // according to which side of the tree our paws last touched.
 const t=s.tree,dir=-Math.sign(t.x);
 s.transfer=changeSupport(s,t,.345);
 s.mode='walk';s.alt=0;s.speed=s.turn=0;s.regrip=.52;
 s.x=t.x+dir*(.70+.12*Math.cos(s.azimuth));
 s.z=t.z+dir*.59*Math.sin(s.azimuth);
 s.dx=dir;s.dz=0;s.yaw=dir*Math.PI/2;s.spin=0;
 s.tree=null;s.branch=0;s.wait=s.transfer.duration;s.holdStill=false;s.impact=0;s.blend=.36;s.perched=false;s.perch=0;emit('ground')
}
// Ground speed along the actual wood, independent of how much a bend
// stretches or compresses that path in the two-dimensional trail chart.
function strideOnLimb(s,dt,speed){
 const t=s.tree,previous=s.inset;
 s.inset=clamp(previous-speed*dt*t.span/t.chord,0,limbLength(t,s.band));
 const travel=(previous-s.inset)*t.chord/t.span;
 s.walk+=Math.abs(travel);s.speed=Math.abs(travel)/dt;
 // Turn into the final metre before transferring to the bark. The
 // subsequent orbit can then begin without reversing the body in place.
 const toRoot=(limbLength(t,s.band)-s.inset)*t.chord/t.span;
 // Under a bough Sammy backs up claw by claw. Turning the whole body
 // here would sweep the brush through the stem a second time on release.
 s.backing=clamp(s.backing+(speed<0&&!s.wrap?1:-1)*dt*3.1,0,Math.min(1,toRoot/1.12));
 s.rise*=Math.exp(-dt*12);s.traverse*=Math.exp(-dt*12)
}
function toTrunk(s,k){
 s.pullUp=null;
 s.homeward=k;s.turn=0;s.ladder=-1;s.holdStill=false;s.groom=0;s.wait=0
}
const wrapTime=angle=>angle?.19+Math.abs(angle)/4.3:0;
// Along the grain use metres, around it use radians. Storing both offsets
// keeps a loaded pad fixed even when the player reverses or moves diagonally.
// The opposite ankle leaves just after the wrist. The two support windows
// overlap, so at least one hand and one hind foot always carry the weight.
const boughPhase=(front,j)=>(front?0:.421)+(j<0?.5:0);
const boughSpan=front=>front?.605:.58;
function stepOnBough(s,along,turn,dt){
 // Start a stationary hang in double support, never halfway through a
 // reaching stroke. Preserve a running phase when rounding the crown.
 if(!s.boughGait&&Math.abs(s.wrap)>3)s.gait=.093;
 const gait=s.boughGait??={pads:Array.from({length:4},()=>({z:0,angle:0,lift:0}))};
 const advance=Math.hypot(along/.54,turn/1.24);
 // Retrace the swing on reversal, including the instant before touchdown.
 // Switching only the target there would snap the paw to the opposite end.
 gait.reverse=turn?turn*s.wrap>0:along<0;
 for(let i=0;i<4;i++){
   const front=i%2===1,pad=gait.pads[i],stance=boughSpan(front);
   if(advance<1e-8){
     pad.lift*=Math.exp(-dt*23);
     continue
   }
   const phase=(s.gait+boughPhase(front,i<2?-1:1))%1;
   const u=gait.reverse?(1+stance-phase)%1:phase;
   const start=smooth((u-stance)/(1-stance));
   const swing=clamp((u+advance-stance)/(1-stance),0,1);
   // Consume just this step's share of the swing. A change of direction
   // retargets the free paw without moving the one on the bark.
   const reach=(smooth(swing)-start)/Math.max(.32,1-start);
   const lead=(1+stance*.5-u-advance)/advance;
   pad.z=mix(pad.z-along,lead*along,reach);
   pad.angle=mix(pad.angle-turn,lead*turn,reach);
   pad.lift=Math.min(pad.lift+dt*11,Math.sin(Math.PI*swing)**2)
 }
 return advance
}
function rollOnWood(s,next,dt){
 const distance=(next-s.wrap)*woodRadius(s.tree,s.band,s.inset);
 s.wrap=next;
 s.walk+=Math.abs(distance);s.speed=Math.abs(distance)/dt;
 s.wrapStride=clamp(distance/dt,-1,1)
}
function rightSammy(s,start,elapsed,dt){
 rollOnWood(s,start*(1-smooth(elapsed/wrapTime(start))),dt)
}
// Ease the body around the junction. The climbing camera, paw contacts
// and map use the same phase. The hands arrive before the hind feet.
function hookBranch(s,band,emit){
 const {tree,alt,azimuth,grip}=s;
 const turn=Math.abs(delta(Math.sign(partner(tree).x-tree.x)*Math.PI/2-tree.stations[band].yaw,azimuth));
 const distance=Math.hypot(.84,branchHeight(tree,band)-alt-.58,.38*turn);
 // Even with the wrists already lined up, allow the hind feet to
 // release the stem and close under the branch before walking on.
 const duration=Math.max(1.16,.81+.29*turn);
 s.hook={band,alt,azimuth,grip,sign:crossingSide(s),t:0,duration,distance};
 // Centre the first handhold and one stride on the usable wood.
 const seat=Math.min(1.15,.58+.5*(branchProfile(tree,band).length-.58-.33));
 s.band=band;s.inset=reachFor(tree,band)-seat*tree.span/tree.chord;
 s.turn=s.wait=s.groom=s.impact=s.backing=s.topStop=s.crossInput=0;
 s.coil=s.homeward=null;s.ladder=-1;s.perched=s.landed=s.holdStill=false;
 emit('branch')
}
function catchBranch(s,dt,emit){
 const h=s.hook,prev=smooth(h.t);
 h.t=Math.min(1,h.t+dt/h.duration);
 const u=smooth(h.t),rise=branchHeight(s.tree,h.band)-h.alt;
 s.alt=h.alt+rise*u;s.perch=h.t;s.wrap=h.sign*Math.PI*u;
 s.speed=(u-prev)*h.distance/dt;
 s.walk+=s.speed*dt;s.rise*=Math.exp(-dt*5);s.traverse*=Math.exp(-dt*8);
 if(h.t<1)return;
 s.hook=null;s.mode='top';s.perched=true;s.alt=branchHeight(s.tree,h.band);
 s.speed=s.traverse=s.rise=0;s.wait=.13;
 emit('perch')
}
// Left and right move across the bark, up and down along it. Holding
// the stick stops underneath. Reversing reaches the top without needing
// to release at exactly the right frame.
function walkAround(s,x,z,dt,i){
 const room=gripRoom(s),margin=gripMargin(s),held=Math.sign(x);
 // At either end a reverse step is still safe. Only roll upright when
 // continuing *towards* the trunk or the narrow tip.
 const nearRoot=(limbLength(s.tree,s.band)-s.inset)*s.tree.chord/s.tree.span<=margin+.07;
 const recover=s.wrap&&room<=margin&&(nearRoot?z<0:z>0);
 // Roll back to the crown on the same curve as a thumb-controlled
 // turn. This also brakes the last steps before the paws move axially.
 if(recover)x=-Math.sign(s.wrap);
 if(x){
   // Ramp into a steady traverse, then brake before hanging upside
   // down. Invert the ramp to resume from a saved angle at any FPS.
   const ramp=.152,total=1+ramp,progress=Math.abs(s.wrap)/Math.PI;
   const edge=Math.min(progress,1-progress);
   const phase=edge<ramp*.5?Math.sqrt(2*ramp*edge):edge+ramp*.5;
   const start=Math.sign(s.wrap)*(progress>.5?total-phase:phase);
   const u=clamp(start+x*dt*total/.935,-total,total);
   const t=Math.min(Math.abs(u),total-Math.abs(u));
   const distance=t<ramp?.5*t*t/ramp:t-ramp*.5;
   const next=Math.sign(u)*Math.PI*(Math.abs(u)>total*.5?1-distance:distance);
   if(s.wrap&&s.wrap*next<=0)s.topStop=held;
   rollOnWood(s,s.wrap*next<0?0:next,dt);
   if(z&&!recover){
     // Diagonal grips advance along the grain as well as around it.
     // Count only the length of the resulting step in the gait clock.
     const sideways=s.speed,walk=s.walk-sideways*dt;
     strideOnLimb(s,dt,z*paceRate(s,i,gripSpeeds)*(.35+.65*smooth((room-margin)/.34)));
     s.speed=Math.hypot(sideways,s.speed);s.walk=walk+dt*s.speed
   }
 }else{
   // Shorter, careful strides when the weight hangs from the claws.
   const hold=Math.abs(s.wrap)/Math.PI;
   const pace=s.homeward!=null?limbSpeeds[1]:paceRate(s,i,limbSpeeds);
   strideOnLimb(s,dt,z*pace/(1+1.66*hold))
 }
}
// Integral of smoothstep. Use the same analytic distances at 30 and 120 Hz.
const ramp=u=>u*u*u*(1-.5*u);
// A tap advances one tree. From a fresh climb take the forward limb.
// After any landing take the other limb, so the circuit works both ways.
export const canContinue=s=>s.status==='play'&&s.mode==='top'&&s.tree&&s.perch===1&&
 s.perched&&!s.transit&&!s.hook&&!s.wrap&&!s.relay&&!s.detour&&s.homeward==null&&s.aimBand==null;
function changeArm(s,emit,next,band,stop){
 s.groom=s.turn=s.wait=0;s.holdStill=true;
 s.relay={crossed:false,side:crossingSide(s),far:farSide(s),stop,next,band};emit('branch')
}
// Every detour has its own pair of forks and meets the ordinary path at
// four metres. Walk back and climb to the junction before changing arms.
function takeDetour(s,emit,stop){
 const t=s.tree,main=trees[t.id],k=t.spur?1:0;
 const forward=trailDelta(main,partner(main))>0?main:links[t.id];
 const next=t.spur?forward:spurAt(t);
 if(!next)return;
 if(s.band!==k){
   seekLimb(s,k);
   s.detour={next,band:t.spur?0:1,stop,k}
 }else changeArm(s,emit,next,t.spur?0:1,stop)
}
function continueCircuit(s,emit,stop=false){
 const t=s.tree;
 if(!stop&&!s.landed&&(t.spur||trailDelta(t,partner(t))>0)){jumpBranch(s,s.band,emit);return}
 if(t.spur)return takeDetour(s,emit,stop);
 changeArm(s,emit,oppositeLimb(t),s.band,stop)
}
// Both bough frames meet on the same side of the trunk. Convert the
// world bearing back to the local grip angle when changing partners.
function limbBearing(t){
 const b=partner(t),p=routePoint(t.z,t.side,t.x),q=routePoint(b.z,b.side,b.x);
 return Math.atan2(q.y-p.y,q.x-p.x)
}
function passTrunk(s,dt,emit){
 const turn=s.relay,k=s.band,t=s.tree;
 if(s.impact)return;
 if(!turn.crossed){
   const left=(limbLength(t,k)-s.inset)*t.chord/t.span;
   if(left>1e-6){
     strideOnLimb(s,dt,-Math.min(3.48,Math.sqrt(19*left),s.speed+dt*16));
     return
   }
   if(turn.bearing==null){
     const a=limbBearing(t)+t.stations[k].yaw,b=limbBearing(turn.next)+turn.next.stations[turn.band].yaw;
     turn.bearing=a+Math.PI+delta(b,a)/2;
     s.azimuth=wrapAngle(limbBearing(t)+Math.sign(partner(t).x-t.x)*Math.PI/2-turn.bearing);
     s.grip=s.gripTarget=s.backing=0;s.coil=null
   }
 }
 const prev=s.perch;
 s.perch=clamp(prev+(turn.crossed?1:-1)*dt/.69,0,1);
 const step=Math.abs(smooth(prev)-smooth(s.perch))*.93;
 s.speed=step/dt;s.walk+=step;
 if(!s.perch&&!turn.crossed){
   const next=turn.next;
   s.tree=next;s.band=turn.band;s.inset=limbLength(next,s.band);
   s.azimuth=wrapAngle(limbBearing(next)+Math.sign(partner(next).x-next.x)*Math.PI/2-turn.bearing);
   s.landed=false;turn.crossed=true
 }else if(s.perch===1&&turn.crossed){
   s.relay=null;s.speed=0;
   if(!turn.stop)jumpBranch(s,k,emit);
   else emit('halt')
 }
}
function canopy(s,dt,i,emit){
 if(s.relay){passTrunk(s,dt,emit);return}
 if(s.detour){
   const {next,band,k,stop}=s.detour;
   if(Math.hypot(i.x,i.z)>.22)s.detour=null;
   else if(s.mode==='top'&&s.band===k&&s.perch===1){
     s.detour=null;changeArm(s,emit,next,band,stop);return
   }
 }
 if(s.hook){catchBranch(s,dt,emit);return}
 if(s.pullUp){
   const p=s.pullUp;
   // Give a deliberate pull an extra beat for the hind paws to settle.
   p.elapsed+=dt;rightSammy(s,p.start,p.elapsed/1.17,dt);
   if(!s.wrap){
     s.pullUp=null;s.topStop=Math.sign(i.x);s.speed=0;emit('perch')
   }
   return
 }
 if(s.mode==='swing'){
   s.elapsed+=dt;s.perch=clamp(s.perch+dt*2.12,0,1);
   if(s.wrap){rightSammy(s,s.launchWrap,s.elapsed,dt);if(s.elapsed<=s.runStart)return}
   // Integrate the last partial step too. Changes in frame rate cannot
   // move the take-off point or shorten the run recorded on the map.
   const left=Math.max(0,s.runEnd-s.elapsed);
   const warm=Math.max(0,s.runStart+s.accelTime-s.elapsed);
   const ease=warm&&s.accelTime?(1-s.startPace)*s.accelTime*ramp(Math.min(1,warm/s.accelTime)):0;
   const remaining=APPROACH_SPEED*(left<s.brakeTime?s.brakeTime*ramp(left/s.brakeTime):left-.5*s.brakeTime-ease);
   const advance=s.perch===1?Math.max(0,woodLeft(s)-remaining):0;
   strideOnLimb(s,dt,advance/dt);
   if(!left)s.inset=0;
   if(s.elapsed>=s.launch+s.duration){
     const landing=farSide(s)?Math.PI:0;
     // Keep the lens on the continuous arc when contact falls between
     // two physics ticks. The paws still get their full settling time.
     s.lensOverrun=s.elapsed-s.launch-s.duration;
     s.arrivalDrop=s.band-s.toBand;
     mount(s,partner(s.tree));s.band=s.toBand;s.azimuth=landing;s.alt=branchHeight(s.tree,s.band);
     s.mode='top';s.elapsed=s.launch=0;s.perch=1;s.perched=true;s.landed=true;
     s.catchForce=s.landingForce;
     s.plant=.17+.085*s.catchForce;s.impact=SETTLE;s.holdStill=Math.hypot(i.x,i.z)>.18;
     s.wait=0;emit('twig');
     if(s.band===2&&s.tree.link==null)collect(s,finds.find(o=>o.kind==='gold'&&o.tree===s.tree.pair),emit)
   }
   return
 }
 // Drag at any height. Filter the small vertical component of a horizontal
 // thumb gesture so a full turn always comes back to exactly the same height.
 // Let go before continuing in the same direction after a transfer.
 // A deliberate change of direction or a new button press works immediately.
 if(s.holdStill){
   if(i.z>.26&&Math.abs(i.x)<.43)i={...i,z:0,x:0};
   else s.holdStill=false
 }
 const len=Math.max(1,Math.hypot(i.x,i.z));
 let x=i.x/len,z=i.z/len;
 if(Math.abs(x)<Math.max(.115,Math.abs(z)*.17))x=0;
 if(Math.abs(z)<Math.max(.115,Math.abs(x)*.25))z=0;
 if(s.wait>0)return;
 if(s.groom){
   if(x||z)lowerPaws(s);else s.groom=Math.max(0,s.groom-dt)
 }
 if(x||z){s.turn=0;s.ladder=-1;s.homeward=null}
 if(s.mode==='top'){
   // An off-centre thumb still runs forward along the limb.
   if(s.perched&&Math.abs(z)>.65*Math.abs(x))x=0;
   // Preserve the intent of a held sideways input from the tip back
   // to the trunk. Only a fresh sideways gesture starts a new grip.
   if(s.topStop&&Math.sign(x)===s.topStop)x=0;
   else s.topStop=0;
   if(Math.sign(x)!==s.crossInput)s.crossInput=0;
   if(s.wrap||x&&!s.crossInput&&canWrap(s)){
     walkAround(s,x,s.homeward!=null?-1:z,dt,i);
     return
   }
   if(x)s.crossInput=Math.sign(x);
   const returning=s.homeward!=null||!!x||z<0;
   const nearTrunk=s.inset>=limbLength(s.tree,s.band)-1e-6;
   if(s.perched&&(!returning||!nearTrunk)){
     s.perch=Math.min(1,s.perch+dt*1.85);
     const speed=x||s.homeward!=null?-limbSpeeds[1]:z*paceRate(s,i,limbSpeeds);
     strideOnLimb(s,dt,s.perch===1&&!s.impact?speed:0);
     return
   }
   if(s.homeward!=null){
     const k=s.homeward;s.homeward=null;
     s.mode='climb';s.perched=s.landed=false;s.turn=k<0||k<s.band?-1:1;s.ladder=k
   }
 }
 s.backing=Math.max(0,s.backing-dt*1.04);
 z=z||s.turn;
 const ceiling=branchHeight(s.tree,2);
 if(s.mode==='top'&&(z<0||z>0&&s.alt<ceiling)){s.mode='climb';s.perched=false}
 if(s.mode==='top')z=0;
 s.rise=mix(s.rise,z,1-Math.exp(-dt*6.6));
 if(x||z<0)s.perched=false;
 else if(s.mode==='top'&&!z&&Math.abs(s.traverse)<.1)s.perched=true;
 s.perch=clamp(s.perch+dt*(s.perched?1.85:-2.38),0,1);
 const prev=s.alt;
 if(x||z)s.gripTarget=Math.atan2(x,z);
 const angle=delta(s.gripTarget,s.grip);
 // Pivot smoothly on planted feet, including 180-degree reversals.
 const rotation=clamp(angle*(1-Math.exp(-dt*20)),-dt*12.2,dt*12.2);
 const travel=x*dt*(TAU/3.6);
 unwind(s,rotation,travel);
 s.grip=wrapAngle(s.grip+rotation);
 if(x)s.azimuth=wrapAngle(s.azimuth+travel);
 s.traverse=mix(s.traverse,x,1-Math.exp(-dt*11));
 if(z){
   const stop=s.ladder>=0&&s.turn?branchHeight(s.tree,s.ladder):z>0?ceiling:0;
   const rise=z*2.65*dt*(1-.6*smooth((Math.abs(angle)-1.12)/1.66));
   const pull=mix(climbDistance(s.gait,rise),rise,smooth(Math.abs(x)));
   s.alt=clamp(s.alt+brakeAtHold(pull,Math.abs(stop-s.alt)),0,ceiling)
 }
 if(s.ladder>=0&&s.turn&&(s.alt-branchHeight(s.tree,s.ladder))*s.turn>=-.00001){
   s.alt=branchHeight(s.tree,s.ladder);
   s.band=s.ladder;s.inset=limbLength(s.tree,s.band);s.ladder=-1;s.turn=0;s.mode='top';s.perched=true;
   s.speed=0;s.landed=false;s.impact=0;emit(s.band===2?'crown':'perch')
 }
 // Follow the bark at the pads. Higher on the tapering trunk the same
 // angle corresponds to a shorter distance travelled by a planted paw.
 const distance=Math.hypot(travel*(stemWidth((prev+s.alt)/2)+.028),s.alt-prev);
 s.walk+=distance;s.speed=distance/dt;
 // A deliberate upward stick meets the limb on its side of the trunk.
 // Keep the clear side, downward travel and explicit height routes free.
 if(z>0&&!s.turn&&Math.abs(x)<.43&&s.mode==='climb'&&!s.perch&&
   Math.sin(s.azimuth)*Math.sign(partner(s.tree).x-s.tree.x)>=-.075){
   const k=graspBand(s);
   if(k>=0&&s.alt>=catchHeight(s.tree,k)){hookBranch(s,k,emit);return}
 }
 if(s.mode==='climb'&&s.alt>=ceiling){
   s.mode='top';s.band=2;s.inset=limbLength(s.tree,2);s.turn=0;s.perched=!x&&Math.abs(Math.cos(s.azimuth))>.95;
   if(!x)s.speed=0;
   emit('crown')
 }else if(!s.alt)down(s,emit)
}
// A tap on a height follows the bark to that limb. Either stick axis
// interrupts the climb. Only a separate jump input changes trees.
export function seekLimb(s,k){
 if(!Number.isInteger(k)||k<0||k>=levels.length||s.transit||s.hook||s.relay)return;
 if(s.mode==='top'&&s.band!==k){
   if(s.perched&&s.inset<limbLength(s.tree,s.band)-.001)return toTrunk(s,k);
   s.groom=0;s.mode='climb'
 }
 if(s.mode!=='climb')return;
 s.ladder=k;s.turn=s.alt>branchHeight(s.tree,k)?-1:1;
 s.holdStill=s.perched=s.landed=false;s.wait=0
}
function ascend(s){
 s.groom=0;
 const k=levels.findIndex((a,k)=>branchHeight(s.tree,k)>s.alt+.035);
 s.holdStill=false;s.ladder=k<0?2:k;s.perched=false;s.turn=1;s.mode='climb';s.landed=false
}
export function action(s,key,emit,automatic=false){
 if(s.status!=='play'||s.transit||s.mode==='digging'||s.assembly||s.hook)return;
 if(s.detour){
   if(key==='act'&&!automatic){
     if(s.mode==='climb'&&s.perch>0&&Math.abs(s.alt-branchHeight(s.tree,s.band))<.08){
       s.mode='top';s.perched=true;s.alt=branchHeight(s.tree,s.band)
     }
     s.detour=s.homeward=null;s.turn=s.speed=0;s.ladder=-1;emit('halt')
   }
   return
 }
 if(s.relay){
   if(key==='act'&&!automatic){
     if(s.perch<1)s.relay.stop=true;
     else{s.relay=null;s.speed=0;emit('halt')}
   }
   return
 }
 if(key==='detour'){
   if(!automatic&&canContinue(s))takeDetour(s,emit,true);
   return
 }
 if(key==='continue'||key==='switch'){
   if(!automatic&&canContinue(s))continueCircuit(s,emit,key==='switch');
   return
 }
 if(key==='grasp'){
   if(automatic||!canGrasp(s))return;
   if(s.mode==='climb')hookBranch(s,graspBand(s),emit);
   else{s.pullUp={start:s.wrap,elapsed:0};s.holdStill=false;s.groom=0;emit('branch')}
   return
 }
 if(s.mode==='log'&&key!=='pace'){
   if(!automatic)logAction(s,key,emit,canCutLog(s));
   return
 }
 if(key==='act'&&!automatic&&nearLog(s)){boardLog(s,emit);return}
 if(s.valley){
   if(key==='act'){if(!automatic)Valley.act(s,emit);return}
   if(key==='drop'){if(!automatic)Valley.usePath(s,emit);return}
   if(key!=='pace'&&key!=='jump')return
 }
 if(key==='act'&&!automatic&&runningUp(s)){
   s.mode='top';s.elapsed=s.launch=s.speed=0;s.toBand=s.band;
   s.alt=branchHeight(s.tree,s.band);s.holdStill=true;
   emit('halt');return
 }
 if(key==='act'&&!automatic&&(work(s,emit)||byBasket(s)))return;
 if(s.mode==='roof'){
   if(key==='pace'){s.paceId=(s.paceId+1)%3;emit('tempo');return}
   if(!s.vault&&(key==='jump'||key==='act'||key==='drop'))roofLeap(s,emit,key!=='jump');
   return
 }
 if(key==='roof'){
   const gate=mouth(s);if(gate&&!s.charging)startRoof(s,roofPlan(s,gate),emit);
   return
 }
 if(key==='drop'){startTransit(s,emit);return}
 if(key==='act'&&takeTool(s,reachableTool(s)))return;
 if(!automatic&&key!=='pace'){s.intent=null;s.holdStill=false}
 if(key==='next'){
   if(s.mode==='top'&&s.band<2)seekLimb(s,s.band+1);
   else if(s.mode==='climb'&&s.alt<branchHeight(s.tree,2))ascend(s);
   return
 }
 if(key==='pace'){s.paceId=(s.paceId+1)%3;emit('tempo');return}
 if(key==='groom'||key==='drink'){
   if(canDrink(s))beginDrink(s,emit);
   else if(key==='groom')startGroom(s,emit);
   return
 }
 if(key==='duck'){
   if(inDen(s)){if(!s.vault){s.duck=s.crawl=!s.crawl;emit('duck')}return}
   if(s.mode!=='walk'||s.h||s.bound||s.charging)return;
   s.duck=!s.duck;s.groom=0;s.align=s.duck?mouth(s,1.86):null;
   emit('duck');return
 }
 if(key==='branch'){
   const k=rung(s);
   if(k>=0)jumpBranch(s,k,emit);
   else if(s.mode==='top'&&s.band<2)seekLimb(s,s.band+1)
   return
 }
 if(inDen(s)){if(key==='jump')vaultDen(s,emit);else if(key==='act'&&!s.vault){s.duck=s.crawl=!s.crawl;emit('duck')}return}
 if(s.mode==='swing')return;
 if(s.charging){if(key==='jump')release(s,emit);return}
 s.groom=0;
 if(s.mode==='water'){
   if(s.flight)return;
   stopDrinking(s);
   s.waterDir=key==='back'?-1:1;
   if(s.z>=BANK-.001&&s.waterDir>0||s.z<=WATER+.001&&s.waterDir<0){stepOff(s,s.waterDir,emit);return}
   if(!startHop(s,s.waterDir,emit))s.pace=s.pace===s.waterDir?0:s.waterDir;
   return
 }
 if(s.mode==='fork'){choose(s,key==='jump'?1:-1,emit);return}
 if(s.mode==='top'){
   if(key==='jump')jumpBranch(s,s.band,emit);
   else if(s.perched)toTrunk(s,-1);
   else{s.mode='climb';s.perched=false;s.turn=-1;s.ladder=-1;s.wait=0}
   return
 }
 if(s.mode==='climb'){
   if(key==='jump'&&rung(s)>=0){jumpBranch(s,rung(s),emit);return}
   if(key==='jump'&&s.turn!==1){ascend(s);return}
   s.ladder=-1;s.turn=key==='jump'||s.turn===-1?0:-1;return
 }
 if(key==='act'&&mouth(s,1.86)&&!near(s)){s.duck=true;s.align=mouth(s,1.86);emit('duck');return}
 if(key==='act'&&choice(s)&&!near(s)){select(s,!wantsLog(s),emit);return}
 if(!canDig(s)||s.vy)return;
 if(key==='jump'){if(prepare(s))release(s,emit);return}
 const target=near(s);
 if(!target){emit('search');return}
 s.speed=0;
 if(target.kind==='dig'){
   startDig(s,target,emit)
 }else{
   grabBark(s,target,.34,emit)
 }
}
function startDig(s,target,emit){
 s.intent=s.align=null;s.speed=s.vx=s.vz=s.groom=s.buffer=0;
 s.crawl=s.duck=false;s.dig=target;s.mode='digging';s.depth=0;
 s.dx=Math.sign(target.x);s.dz=0;s.elapsed=0;
 s.sx=s.x;s.sz=s.z;s.digReleased=false;emit('sniff')
}
// The paws alternate, and the hole gets deeper at each pull. This is
// independent of frame rate. Saved games only keep completed finds.
export function digging(s){
 if(s.mode!=='digging')return null;
 const t=s.elapsed,cycle=clamp((t-RAKE)/SCOOP,0,STROKES);
 const scoop=smooth((t-.30)/.26)*smooth((REVEAL+.07-t)/.21);
 const lift=smooth((t-REVEAL+.15)/.48),stow=smooth((t-REVEAL-.45)/.33);
 const view=smooth(t/.63)*smooth((DIG_TIME-t)/.42);
 return {cycle,scoop,lift,stow,view,depth:(Math.floor(cycle)+smooth((cycle%1-.18)/.57))/STROKES,
   sniff:smooth(t/.36)*smooth((.68-t)/.29),present:lift*(1-stow)}
}
function dig(s,dt,i,emit){
 const o=s.dig;
 s.elapsed+=dt;
 if(Math.hypot(i.x,i.z)<.16)s.digReleased=true;
 const cancel=s.digReleased&&Math.hypot(i.x,i.z)>.33&&s.elapsed<REVEAL;
 if(!cancel){
   const t=smooth(s.elapsed/.43);
   s.x=mix(s.sx,o.x-s.dx*.47,t);s.z=mix(s.sz,o.z,t);
   const count=clamp(Math.floor((s.elapsed-RAKE)/SCOOP+.55),0,STROKES);
   while(s.depth<count){s.depth++;emit('scratch')}
   if(s.elapsed<DIG_TIME)return
 }
 s.dig=null;s.depth=0;s.mode=s.den?'den':'walk';
 if(s.den){s.dx=0;s.dz=heading(s)}
 if(cancel){emit('stopDig');return}
 if(o.kind==='kit'){gather(s,o,emit);return}
 if(denTools.includes(o)){
   if(!s[o.kind]){
     if(mapTarget(s)===o)delete s.album.marker;
     s[o.kind]=true;s[o.kind+'Time']=s.time;emit(o.kind)
   }
 }else collect(s,o,emit)
}
function fork(s,dir,emit){
 const target=mapTarget(s);
 const preferred=s.wishUntil>s.time?s.wish:0;
 s.side=preferred||(Math.abs(s.x)>.35?Math.sign(s.x):target&&targetLane(target)||dir);
 s.wish=0;s.wishUntil=0;s.visited|=s.side===1?2:1;
 s.entry=dir;s.laneStart=s.z;s.align=null;s.mode='walk';
 emit('choice')
}
// The automatic low pose never toggles the player's sneak speed or save flag.
function posture(s){
 if(s.charging)return s.dragAim?.cancel?0:.46+.54*smooth(s.charge/CHARGE);
 if(s.duck)return 1;
 if(s.homeRun)return .78*smooth(s.plant/.16);
 if(s.bound||s.vault)return 0;
 if(inDen(s)){
   const d=s.den,inside=Math.min(s.z-d.z,d.end-s.z);
   return .1+.9*smooth((.94-inside)/.65)
 }
 if(s.mode!=='walk')return 0;
 let low=.78*smooth(s.plant/.16);
 for(const d of dens){
   const lateral=Math.abs(s.x-d.x);
   if(lateral>=1.12)continue;
   const gap=Math.max(d.z-s.z,s.z-d.end,0);
   if(gap<1.38&&((s.z<d.z&&s.dz>=0)||(s.z>d.end&&s.dz<=0)))low=Math.max(low,smooth((1.38-gap)/.93)*smooth((1.12-lateral)/.28))
 }
 return low
}
function lerpPace(speed,forward){
 return 16-3.8*smooth((speed-2.85)/2.4)+3.6*smooth(-forward)
}
function move(s,dt,i,emit){
 if(s.status!=='play')return;
 s.regrip=Math.max(0,s.regrip-dt);s.time+=dt;
 if(s.releasePose&&s.time-s.releasePose.at>=RELEASE)s.releasePose=null;
 if(s.transfer&&s.time-s.transfer.start>=s.transfer.duration)s.transfer=null;
 s.overlook=s.mode==='roof'?1:Math.max(0,(s.overlook||0)-dt*.62);
 s.impact=Math.max(0,s.impact-dt);s.plant=Math.max(0,s.plant-dt);s.wait=Math.max(0,s.wait-dt);s.blend=Math.max(0,s.blend-dt);
 if(s.transit){transit(s,dt,emit,i);return}
 if(s.mode==='log'){
   stepLog(s,dt,i,emit,collectTimber,launchLog,paceRate(s,i));return
 }
 if(s.assembly){assemble(s,dt,emit);return}
 if(s.valley&&Valley.tick(s,dt,emit))return;
 if(s.ascent){
   const start=s.alt;
   const dz=clamp(i.z,-1,1);
   if(dz)s.gripTarget=dz<0?Math.PI:0;
   s.grip+=clamp(delta(s.gripTarget,s.grip)*(1-Math.exp(-dt*17)),-dt*11,dt*11);
   const transport=1-.73*smooth(Math.abs(delta(s.gripTarget,s.grip))/2.4);
   const pull=climbDistance(s.gait,dz*dt*(i.sprint?3.62:2.38)*transport);
   s.alt=clamp(start+brakeAtHold(pull,Math.abs((dz>0?12:.24)-start)),.24,12);
   s.rise=mix(s.rise,clamp((s.alt-start)/dt,-1,1),1-Math.exp(-dt*11));
   s.speed=Math.abs(s.alt-start)/dt;s.walk+=s.speed*dt;s.groom=0;
   // Stop the opening sweep at the user's chosen angle during a pan.
   if(!s.gentle&&!s.photo&&!s.orbit.hold&&!s.orbit.pan&&!s.orbit.tilt)
     s.summitView=clamp((s.summitView||0)+(s.alt===12?dt/2.3:-dt*1.63),0,1);
   if(s.alt===12&&start<12)emit('lookout');
   return
 }
 i=approach(s,i,dt,emit);
 const stalk=i.analog&&s.mode==='walk'&&!s.intent&&!s.charging&&!s.h&&!s.bound&&Math.hypot(i.x,i.z)>.105?
   .64*smooth((.51-Math.hypot(i.x,i.z))/.21):0;
 s.crouch+=clamp(Math.max(stalk,posture(s))-s.crouch,-dt*6.2,dt*6.2);
 if(s.mode==='digging'){dig(s,dt,i,emit);return}
 if(s.mode==='roof'){onRoof(s,dt,i,emit);return}
 if(inDen(s)){passage(s,dt,i,emit);return}
 if(river(s)){stream(s,dt,i,emit);return}
 if(high(s)){canopy(s,dt,i,emit);return}
 if(s.mode==='fork'){
   if(!s.wait&&i.z*s.entry>.1)fork(s,s.entry,emit);
   else if(!s.wait&&Math.abs(i.x)>.34)choose(s,Math.sign(i.x),emit);
   else if(!s.wait&&i.z*s.entry<-.5){s.mode='walk';s.z-=s.entry*.05}
   return
 }
 const len=Math.hypot(i.x,i.z),prev=s.z,here=choice(s);
 let oldX=s.x;
 if(s.groom){
   if(len>.13)lowerPaws(s);else s.groom=Math.max(0,s.groom-dt);
   if(s.groom){s.speed=0;return}
 }
 if(s.charging){
   if(s.dragAim)return;
   s.charge=Math.min(CHARGE,s.charge+dt);
   if(len>.16){s.dx=i.x/len;s.dz=i.z/len}
   return
 }
 let ax=0,az=0;
 if(len>.105&&!s.wait){
   ax=i.x/len;az=i.z/len;
   // Ignore thumb wobble on straight stretches, but keep the full range of diagonals.
   if(Math.abs(ax)<.115){ax=0;az=Math.sign(az)}
   if(Math.abs(az)<.105){az=0;ax=Math.sign(ax)}
   const approaching=forkAhead(s),steering=approaching&&az*approaching>.1;
   if(!approaching||az*approaching<-.15)s.wishUntil=0;
   if(steering){
     if(Math.abs(ax)>.185){
       s.wish=Math.sign(ax);s.wishUntil=s.time+7.25
     }
     // Capture the intended path before the last climbable tree. A
     // sideways reach with no forward input can still climb either trunk.
     const edge=s.wishUntil>s.time?s.wish:0;
     if(edge||Math.abs(s.x)>.31){
       ax=clamp((edge*(.17+.28*smooth((2.35-Math.min(Math.abs(s.z-FORK),Math.abs(s.z-JOIN)))/2.35))-s.x)*1.76,-.55,.55);az=approaching
     }
   }else if(s.side&&s.laneStart!=null){
     const u=(s.z-s.laneStart)*s.entry;
     if(u<0||u>5.04||az*s.entry<0)s.laneStart=null;
     else if(az*s.entry>.1){
       if(ax*s.side<-.41&&(s.x*s.side<.25||Math.abs(ax)>.675)&&u>.28&&u<2.55&&Math.abs(s.x+2*s.side*split(s.z))<1.88){
         s.x+=2*s.side*split(s.z);oldX=s.x;s.side=-s.side;
         s.visited|=s.side>0?2:1;emit('choice')
       }
       ax=mix(clamp(-s.x*1.83,-.76,.76),ax,smooth((u-2.52)/2.52));az=s.entry
     }
   }
   // A reach sideways for the bank oak takes precedence over steering
   // onto the water crossing. Walking straight past its edge stays on foot.
   const bark=here&&s.pref!==1&&ax>.62&&Math.abs(az)<.41&&trees.some(t=>t.x>s.x&&Math.abs(t.z-s.z)<.81);
   if(!s.homeRun&&onBank(s.z)&&!s.bound){
     // Never constrain a lateral step to one path on the common bank.
     // A button or a diagonal towards the other path commits the turn.
     const gap=spanX(s.z),side=s.bridge?1:-1;
     if(Math.abs(ax)>.34)s.pref=Math.sign(ax);
     if(s.pref===-side&&Math.abs(az)>.1){
       const dx=-side*gap-s.x;
       ax=clamp(dx*2.35,-1,1);
       az*=smooth((s.z-BANK-.06)/Math.max(.7,Math.abs(dx)+.7));
       if(s.bridge)ax-=az*spanSlope(s.z)
     }else if(Math.abs(ax)<.32&&(s.bridge||s.pref)){
       ax=clamp(-s.x*1.8,-1,1)
     }
     // Funnel into the landing before entering the water. Straight
     // motion on either path retains its direction through the junction.
     if(az<0&&s.z<BANK+3&&s.pref!==-side){
       const target=s.bridge?0:Math.min(s.x,.94);
       const room=s.z-BANK;
       // Release guidance before the velocity dead zone at walking pace.
       if(Math.abs(target-s.x)>Math.max(.065,room*.61)){
         ax=clamp((target-s.x)*3,-1,1);
         az*=smooth(room/Math.max(.1,Math.abs(target-s.x)))
       }
     }
   }else if(here&&!bark){
     if(Math.abs(ax)>.34)s.pref=Math.sign(ax);
     if(ax>.62&&Math.abs(az)<.4&&s.x>1.02){ax=.12;az=here}
     if(s.pref&&az*here>.23){
       const x=s.pref===1?(here>0?.51+.76*smooth((s.z-WATER+3.46)/2.14):.46*smooth((MERGE+4.4-s.z)/2.45)):0;
       ax=clamp((x-s.x)*1.55,-.84,.84)
     }
   }
   if(!s.homeRun&&s.z>WATER+2.35&&s.z<BANK&&!s.bridge&&Math.abs(ax)<.11&&s.x>.8)ax=-.26;
   if(s.align){
     const m=s.align;
     if(!s.intent&&(m.dir*az<-.1||Math.abs(ax)>.35))s.align=null;
     else if(m.dir*az>.1){
       ax=clamp((m.d.x-s.x)*2.45,-1,1);
       az=m.dir*clamp(1.11-Math.abs(m.d.x-s.x),0,1)
     }
   }
   if(!s.bound){s.dx=ax;s.dz=az}
 }
 const bend=s.bridge&&s.z>BANK?spanSlope(s.z):s.side?s.side*(split(s.z+.05)-split(s.z-.05))*10:0;
 // Plant the hind paws for a U-turn before accelerating in the new direction.
 const forward=Math.sin(s.yaw)*ax+Math.cos(s.yaw)*az;
 const swivel=.14+.86*smooth((forward+.71)/1.04);
 const pace=(s.duck?1.19:paceRate(s,i))*(s.valley?Valley.pace(s):1);
 const v=Math.min(1,len)*swivel*pace/Math.max(1,Math.hypot(ax+az*bend,az));
 // Ease into full speed. Keep a short stopping distance for a precise
 // approach to a cache or the lip of a log.
 const acceleration=slippery(s)?(ax||az?3.67:2.4):ax||az?lerpPace(v,forward):34;
 const ease=1-Math.exp(-dt*acceleration);
 s.vx=mix(s.vx,ax*v,ease);s.vz=mix(s.vz,az*v,ease);
 if(Math.abs(s.vx)<.02)s.vx=0;if(Math.abs(s.vz)<.02)s.vz=0;
 if(s.bound){
   const b=s.bound,advance=b.t+dt/b.duration;
   b.t=Math.min(1,advance);
   if(b.oak&&advance>=1)b.overrun=(advance-1)*b.duration;
   Object.assign(s,jumpPoint(b,b.t));
   if(b.board&&s.z>=WATER){
     s.flight={side:true,edge:b.x,from:b.z,to:b.toZ,t:b.t,duration:b.duration,lift:b.lift};
     s.mode='water';s.waterDir=1;s.duck=false;s.align=null;s.bridge=true;s.pref=0;s.x=0;
     s.h-=b.rise*b.t;s.vx=s.vz=s.speed=s.vy=0;s.blend=.33;s.bound=null;s.buffer=0;
     emit('river');return
   }
   if(b.opening&&(s.z-b.opening.z)*b.opening.dir>=0){
     enter(s,b.opening,emit,b);return
   }
   if(b.oak&&b.t===1){grabBark(s,b.oak,b.rise,emit);return}
 }else if(s.region){
   s.x+=s.vx*dt;s.z=clamp(s.z+s.vz*dt,0,s.region.length)
 }else if(s.homeRun){
   s.x=clamp(s.x+s.vx*dt,-outerLimit(s.z),HOME_LIMIT);
   s.z+=s.vz*dt*HOME_RADIUS/(HOME_RADIUS-(oldX+s.x)/2)
 }else{
   s.z=Math.min(s.z+s.vz*dt,LENGTH);
   // A turn requested on the last running step must win over the
   // residual velocity that would otherwise carry Sammy into the pond.
   if(onBank(prev)&&s.z<=BANK&&s.pref===(s.bridge?-1:1)){
     s.z=prev;s.vz=0
   }
   if(homeJunction(s)&&s.z>LENGTH-RETURN&&s.z<LENGTH-3.86&&ax>.3&&Math.abs(az)<.43)
     s.z+=Math.max(0,s.x+s.vx*dt-2.35);
   const reach=onBank(s.z)?bankReach(s.z):2.35;
   s.x=clamp(s.x+s.vx*dt,s.bridge?-reach:-2.35,
     s.bridge?2.35:s.z>=WATER&&s.z<BANK?1.4:reach);
 }
 // Zero is a point on a loop, not an end stop. Remember which half
 // was visited so a tiny reversal across zero never awards a full lap.
 if(!s.homeRun&&s.z<0&&!s.bound){
   s.walk+=Math.hypot(s.x-oldX,s.z-prev);s.speed=Math.hypot(s.vx,s.vz);
   const arrived=prev>=0&&s.reverseLap;
   s.z+=LENGTH;s.backLoop=true;s.reverseLap=false;
   if(arrived){
     s.round=true;
     if(completeSet(s)){s.status='won';emit('won')}else emit('more')
   }
   return
 }
 if(!s.homeRun&&!s.bound?.opening&&!s.bound?.oak&&coverGates(s,oldX,prev,emit))return;
 if(s.bound?.t===1){
   // Even a short hop needs a visible landing. A longer jump loads
   // the paws and hips more deeply without delaying the next input.
   s.plant=clamp(-s.vy*.039,.11,.235);
   if(s.groundJump){
     const a=s.groundJump;
     a.landed=0;a.x=s.x;a.z=s.z;a.yaw=s.yaw;
     a.vx=s.vx;a.vz=s.vz
   }
   s.h=s.vy=0;s.gait=.32;s.crouch=Math.max(s.crouch,.45+1.68*s.plant);s.bound=null;emit('land')
 }
 if(s.region){stepRegion(s,prev,oldX,dt,emit);return}
 if(s.homeRun){
   const dz=homeGap(s.z,prev);
   s.z=wrapHome(s.z);
   if(!s.bound)s.x=Math.max(s.x,-outerLimit(s.z));
   const d=Math.hypot(s.x-oldX,dz*(1-(oldX+s.x)/(2*HOME_RADIUS)));
   s.walk+=d;s.speed=d/dt;s.homeDistance+=dz;
   if(Math.abs(s.homeDistance)>=HOME_LENGTH){
     s.homeDistance%=HOME_LENGTH;emit('homeLap')
   }
   return
 }
 if(!s.bridge&&onLog(s.z)&&!s.bound&&!s.intent){
   if(s.z<=LOG.heel){
     if(!s.regrip&&s.x< -1.57&&(az>.18||ax<-.25||prev<LOG.start)){
       boardLog(s,emit);return
     }
   }else if(logHeight(s.z)<1.86&&s.x<logX(s.z)+.68){
     // Keep the solid part of the rising bole out of ground-level travel.
     s.x=logX(s.z)+.68;s.vx=Math.max(0,s.vx)
   }
 }
 for(const t of trees){
   if(!onPath(s,t)||s.bound?.oak===t)continue;
   if(s.pref===1&&az>.4&&t.z<WATER&&t.z>WATER-1)continue;
   const gap=dist(t,s);
   if(!s.duck&&!s.bound&&!s.regrip&&!s.intent&&gap<.74&&
     (Math.abs(ax)>.34||Math.abs(s.x-t.x)<.24)&&(t.x-s.x)*ax+(t.z-s.z)*az>gap*.65){
     grabBark(s,t,.15,emit);return
   }
   if(gap<.54)s.x=t.x-.54*Math.sign(t.x)
 }
 if(s.z>LENGTH*.36&&s.z<LENGTH*.55){s.backLoop=false;s.reverseLap=true}
 const d=Math.hypot(s.x-oldX+bend*(s.z-prev),s.z-prev);s.speed=d/dt;s.walk+=d;
 if(s.z<WATER-6.05||s.z>MERGE+4.52)s.pref=0;
 if(s.bridge&&s.z>MERGE){s.bridge=false;s.pref=0;emit('merge')}
 if(onBank(s.z)&&!s.bound){
   const gap=spanX(s.z),side=s.bridge?1:-1;
   const crossing=s.pref===-side&&-side*s.x>=gap*.5+Math.min(.12,gap*.17);
   const entering=!s.bridge&&prev>=MERGE&&(s.pref===1||!s.pref&&s.x>.56);
   if(crossing||entering){
     // Change coordinates only. The paws and the camera stay exactly
     // on the same patch of earth on either side of the midpoint.
     s.x+=side*gap;s.vx+=side*spanSlope(s.z)*s.vz;
     s.bridge=!s.bridge;s.pref=-side;emit(s.bridge?'bank':'merge')
   }
 }
 if((prev<WATER&&s.z>=WATER&&wantsLog(s))||(prev>BANK&&s.z<=BANK&&s.bridge)){
   s.waterDir=prev<WATER?1:-1;
   s.mode='water';s.duck=false;s.align=null;s.bound=null;s.z=s.waterDir>0?WATER:BANK;
   s.shift=s.x-(s.waterDir>0?spanX(WATER):0);s.bridge=true;s.pref=0;
   s.speed=s.h=s.vy=s.vx=s.vz=0;s.x=0;s.wait=.074;s.blend=.39;emit('river');return
 }
 // Allow late boarding from the adjacent bank without snapping back to the start.
 if(!s.bridge&&here===1&&s.z>WATER&&s.pref===1&&!s.h){
   const to=clamp(s.z+.4,WATER+LOG_START,WATER+2.75);
   s.flight={side:true,edge:s.x,from:s.z,to,t:0,duration:.64};
   s.mode='water';s.duck=false;s.align=null;s.bound=null;s.waterDir=1;s.bridge=true;s.pref=0;s.x=0;
   s.vx=s.vz=s.speed=0;s.blend=.39;emit('river');emit('hop');return
 }
 if(!s.bridge&&s.z>WATER+2.35&&s.z<BANK)s.pref=0;
 if(!s.side&&prev<=FORK&&s.z>=FORK&&s.z>prev){fork(s,1,emit);return}
 if(!s.side&&prev>=JOIN&&s.z<=JOIN&&s.z<prev){fork(s,-1,emit);return}
 if(s.side&&(s.z<FORK||s.z>JOIN)){s.side=0;s.laneStart=null;s.wishUntil=0;emit('join')}
 // At either end, the two dirt tracks still share a shoulder. The
 // crossing also works after a turn or reload with no entry animation.
 if(s.side&&!s.bound&&!s.intent&&ax*s.side<-.32){
   const gap=split(s.z);
   if(gap<2.22&&-s.side*s.x>gap+.11){
     s.x+=2*s.side*gap;s.vx+=2*bend*s.vz;s.side=-s.side;
     s.laneStart=null;s.visited|=s.side>0?2:1;emit('choice')
   }
 }
 collect(s,finds.find(o=>o.kind==='nut'&&onPath(s,o)&&dist(s,o)<.72),emit);
 if(s.z===LENGTH&&prev<LENGTH){
   if(s.backLoop){s.z=0;s.backLoop=false;return}
   s.bound=null;s.h=s.vy=0;s.round=true;s.reverseLap=false;
   if(completeSet(s)){s.status='won';emit('won')}
   else{s.z=0;emit('more')}
 }else if(s.round&&completeSet(s)&&s.z<=.01){
   s.z=LENGTH;s.status='won';emit('won')
 }
}

// Rotate through the shortest arc. An exact reversal keeps the previous turn
// direction instead of oscillating when the stick crosses the negative Z axis.
export const delta=(to,from)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));
export function step(s,dt,i,emit){
 if(s.status!=='play')return;
 const old=s.walk,paceBefore=s.speed,automatic=s.transit,previousPlant=s.plant;
 const {items,gold}=s.album,hadHammer=s.hammer,hadAxe=s.axe;
 if(s.mode!=='top'||s.perch<.75||s.turn||Math.hypot(i.x,i.z)>.17)s.aimBand=null;
 const preparing=s.mode==='swing'&&s.elapsed<s.launch;
 // A bark launch first has to circle the trunk onto the limb. Leave
 // that turn to the climb camera until the paws are facing the gap.
 const lookingDown=preparing&&!s.wrap&&s.toBand!==s.band&&s.launchPerch>=.75;
 const aiming=s.aimBand!=null||lookingDown;
 const blend=preparing&&!lookingDown?0:1-Math.exp(-dt*(s.wrap?3.5:lookingDown?6.8:9.4));
 s.sight+=((aiming?1:0)-s.sight)*blend;
 if(aiming)s.depression+=(s.band-(lookingDown?s.toBand:s.aimBand)-s.depression)*blend;
 else s.depression*=1-blend;
 // After settling at 12 m lift the gaze into the crown. Do not lose the
 // previous angle on the frame a jump, aim or dismount is requested.
 const skyline=s.mode==='top'&&!s.tree?.spur&&s.band===2&&s.speed<.05&&s.perch>.78&&!s.impact&&!aiming&&!s.turn&&!s.wrap&&Math.abs(s.traverse)<.04;
 const view=skyline?1:0;
 s.vista+=(view-s.vista)*(1-Math.exp(-dt*(view?2.45:5.7)));
 s.handoff=Math.max(0,(s.handoff||0)-dt);
 s.buffer=Math.max(0,s.buffer-dt);
 const inset=s.inset,wrap=s.wrap,wasHooked=s.hook;
 const jump=s.groundJump;
 if(jump&&jump.landed!==null)jump.landed+=dt;
 move(s,dt,i,emit);
 if(jump&&(s.mode!=='walk'||s.transit||s.bridge||s.groom||s.duck||
    (jump.landed===null?!s.bound:jump.landed>=.32)))s.groundJump=null;
 if(s.tree){
   s.sideStep=mix(s.sideStep||0,s.wrapStride||0,1-Math.exp(-dt*17));
   s.wrapStride=0;
   // Follow the turn more slowly on the way up. Keep the open side in
   // view while the tail unwinds, even after the last pad has landed.
   const side=Math.sin(.5*(s.wrap||0));
   const rate=Math.abs(side)<Math.abs(s.boughView)?3.6:12;
   s.boughView=mix(s.boughView??side,side,1-Math.exp(-dt*rate))
 }
 if(s.buffer>0&&!s.bound&&s.mode==='walk'&&prepare(s)){s.buffer=0;release(s,emit)}
 if(s.mode!=='walk')s.vx=s.vz=0;
 s.shift*=Math.exp(-dt*9);
 let target=Math.atan2(s.dx,s.dz);
 if(onRamp(s)&&!s.vault)target+=Math.atan((rampX(s.z+.06)-rampX(s.z-.06))/.12)*Math.abs(s.dz);
 if(s.groom)target=Math.PI*smooth(s.reverse)+s.look*2.16;
 if(s.mode==='walk'&&s.side){
   target+=Math.atan(s.side*(split(s.z+.13)-split(s.z-.13))/.26)*Math.abs(s.dz)
 }
 if(s.mode==='walk'&&s.bridge)target+=Math.atan(spanSlope(s.z))*Math.abs(s.dz);
 if(s.mode==='water')target=(s.flight?.side?1.31:Math.atan(spanSlope(s.z)))+(s.waterDir<0?Math.PI:0);
 if(s.mode==='swing'||s.mode==='top')target=crossingSide(s)*Math.PI/2;
 if(s.mode==='climb')target=0;
 if(s.mode==='digging')target=s.dx*Math.PI/2;
 const error=delta(target,s.yaw),abs=Math.abs(error);
 const sign=abs>3.105?Math.sign(s.spin||s.steer||1):Math.sign(error);
 const speed=Math.min(11.6,abs*17);
 s.spin=mix(s.spin,sign*speed,1-Math.exp(-dt*36));
 // The tip of the tail trails a quick reversal and settles after the
 // feet stop. Integrate once per physics step on both fast and slow phones.
 const balance=s.mode==='water'&&(!s.flight||!s.flight.side) ? .093*Math.sin(s.gait*TAU+.6)*s.drive:0;
 // Countersteer the brush while the body rolls around the branch.
 // Even when stopped on the side, keep weight opposite the lower paws.
 const brace=s.tree&&!s.gentle?-.135*Math.sin(s.wrap||0)-.186*(s.sideStep||0):0;
 const path=stepPath(s,dt,paceBefore,error),turnRate=s.spin+(path?.turn||0);
 const counter=clamp(-turnRate*.049-s.traverse*.21-.082*s.bank+balance+brace,-.51,.51);
 s.plumeSpeed+=((counter-s.plume)*106-s.plumeSpeed*13.4)*dt;
 s.plume=clamp(s.plume+s.plumeSpeed*dt,-.59,.59);
 // Lean the upper body into the turn while the pads stay planted. A
 // critically damped response suppresses the kick of a rapid reversal.
 const aimLean=path?clamp(turnRate*s.speed*.079,-1,1):0;
 s.bankRate+=((aimLean-s.bank)*277-32*s.bankRate)*dt;
 s.bank=clamp(s.bank+s.bankRate*dt,-1,1);
 // The shoulder strap is fixed, the loaded bag has its own damped swing.
 const kick=s.impact?(.45+.55*s.catchForce)*Math.sin(Math.PI*smooth((SETTLE-s.impact)/.25)):
   (s.touchForce||0)*Math.sin(Math.PI*smooth((s.touchTime||0)/.22));
 const load=s.album?.cargo?1:0;
 const hang=clamp(.21*(s.heave||0)-.21*kick+.075*s.drive*Math.sin(TAU*s.gait)-.074*(s.braking||0),-.29,.29);
 s.bagVelocity=((s.bagVelocity||0)+(hang-(s.bagSwing||0))*(167-32*load)*dt)*Math.exp(-dt*(11.2+load));
 s.bagSwing=clamp((s.bagSwing||0)+dt*s.bagVelocity,-.28,.28);
 const coil=s.charging&&!s.dragAim?.cancel ? .51+.42*smooth(s.charge/CHARGE) : 0;
 s.compression+=(coil-s.compression)*(1-Math.exp(-dt*(s.charging?18:26)));
 const turn=clamp(s.spin*dt,-abs,abs);
 s.yaw+=turn;
 if(abs<.002){s.yaw+=error;s.spin=0}
 if(Math.abs(s.spin)>.6)s.steer=Math.sign(s.spin);
 // Settle into a sit only after the feet have come to rest.
 const dist=s.walk-old,moving=dist>.0001||s.mode==='water'&&s.flight;
 // Follow the intended line of travel with a damped look-ahead. The
 // second idle stage only engages after Sammy has planted all four feet.
 if(s.openingPose<1||moving||s.bound||s.groom||s.duck||s.charging||abs>.15||s.mode!=='walk')
   s.openingPose=Math.max(0,s.openingPose-dt*3.48);
 // Start the weight transfer before the haunches tuck underneath.
 const braking=s.mode==='walk'&&!s.bound&&!s.charging?clamp((paceBefore-s.speed)/Math.max(dt*21,.001),0,1):0;
 s.braking=mix(s.braking||0,braking,1-Math.exp(-dt*(braking>.09?24:7.8)));
 const facingSign=s.reverse>.5?-1:1;
 const glance=forkAhead(s)&&s.wishUntil>s.time?s.wish*facingSign:
   s.side&&s.mode==='walk'?clamp(s.side*(split(s.z+facingSign*1.72)-split(s.z)),-1,1):0;
 s.anticipate=mix(s.anticipate||0,moving?glance:0,1-Math.exp(-dt*7.5));
 s.sway=mix(s.sway,clamp(s.vx*.12+s.spin*.018,-.43,.43),1-Math.exp(-dt*5.7));
 s.lead=mix(s.lead,clamp((Math.abs(s.vz)-1.6)/3.65,0,1),1-Math.exp(-dt*4.8));
 if(moving||s.wrap||s.groom||s.duck||s.bound||s.charging||abs>.15||s.mode!=='walk'&&s.mode!=='water'&&!(s.mode==='top'&&s.perch===1&&!s.impact))s.still=0;
 else{
   if(s.mode==='walk'&&s.walk>0&&s.still===0&&!s.assembly)s.stopAt=s.time;
   s.still+=dt
 }
 s.poise=clamp(s.poise+(s.still>.84?dt*2.7:-dt*7.7),0,1);
 const active=!s.groom&&(moving||abs>.15||s.h>.01||s.mode==='swing'||s.mode==='digging'||s.charging);
 s.drive=mix(s.drive,moving?1:0,1-Math.exp(-dt*19));
 // Secondary motion lives on the physics clock. A short change of pace
 // moves the shoulders first, with the pelvis and brush following later.
 const pace=(s.mode==='walk'||s.mode==='top'||s.mode==='swing'||s.mode==='log')&&!s.bound?s.speed:s.mode==='climb'?s.speed*.7:0;
 s.coast+=(pace-s.coast)*(1-Math.exp(-dt*6.2));
 const pull=clamp((pace-s.coast)*.36,-1,1);
 s.heaveRate+=((pull-s.heave)*225-20*s.heaveRate)*dt;
 s.heave=clamp(s.heave+dt*s.heaveRate,-1,1);
 if(s.plant>previousPlant&&!s.impact){
   s.touchTime=0;s.touchForce=clamp(s.plant*4,.42,1)
 }else s.touchTime=Math.min(1,s.touchTime+dt);
 if(s.bound||s.flight||s.mode==='swing'||s.vault)s.touchTime=1;
 followCoat(s,dt,kick);
 s.rest=clamp(s.rest+(active?-dt*7.9:dt*3.35),0,1);
 // Keep the footfall clock running while the short alternating steps open
 // into a run. Blend by actual speed and limit how fast the pose can change.
 const striding=s.mode==='top'||s.mode==='swing'||s.mode==='walk'||s.mode==='den'||s.mode==='roof'||s.mode==='water'||s.mode==='log';
 const slow=striding&&!s.duck&&!s.h&&s.speed>.04&&Math.abs(s.spin)<2?1-smooth((s.speed-1.28)/.64):0;
 s.creep+=clamp(slow-s.creep,-dt*9.5,dt*9.5);
 const sprint=striding&&!s.bound&&!s.duck?smooth((s.speed-3)/.72):0;
 s.rapid+=clamp(sprint-s.rapid,-dt*8,dt*8);
 // Match the length of the planted stroke to the distance measured on
 // the terrain. Short steps at a tip and on a descent keep the paws close.
 const ground=(s.mode==='walk'||s.mode==='log')&&!s.bound&&!s.ascent&&!s.transit;
 const limb=s.perch===1&&(s.mode==='top'||runningUp(s));
 const slope=s.mode==='log'?logSlope(s.z)*Math.cos(s.yaw):ground&&!s.homeRun&&!s.bridge&&dist?(elevation(s.z+.4)-elevation(s.z-.4))/.8*Math.cos(s.yaw):0;
 // On gentle bends only the inner and outer strides differ. Shorten both
 // together when the lean grows into a hard turn.
 const terrain=ground?1-.081*s.braking-.045*smooth((Math.abs(s.bank||0)-.12)/.88)-.091*smooth(Math.abs(slope)/.8)-.052*smooth(-slope/.78):
   limb?1-.155*(1-smooth(woodLeft(s)/.72))-.138*Math.abs(s.wrap||0)/Math.PI:1;
 s.strideFactor=mix(s.strideFactor,terrain,1-Math.exp(-dt*17));
 const curve=ground?clamp(.12*turnRate/Math.max(1.05,s.speed),-.18,.18):0;
 s.strideTurn=mix(s.strideTurn,curve,1-Math.exp(-dt*16));
 const climbing=s.mode==='climb'||s.ascent||s.valley?.climbing;
 const stride=climbing?GRIP_STRIDE:strideLength(Math.max(s.crouch,s.creep),s.rapid)*s.strideFactor;
 // Smaller steps across the grain keep two diagonal pads planted.
 const transverse=high(s)?smooth(Math.abs(s.sideStep||0)*2):0;
 // Only the animation uses arc length. Distance, velocity and the input
 // response keep the V50 values, including on the inner and outer lanes.
 const travelled=path&&dist>0&&path.distance?clamp(path.distance,.68*dist,1.35*dist):dist;
 let advance=travelled*Math.hypot(1,slope)/mix(stride,.397,transverse);
 if(s.tree&&s.wrap&&!s.hook&&!wasHooked&&s.perch===1){
   advance=stepOnBough(s,(inset-s.inset)*s.tree.chord/s.tree.span,s.wrap-wrap,dt)
 }else if(s.boughGait)s.boughGait=null;
 // On the valley wall the head stays uphill even on a descent.
 // Reverse only the phase increment to avoid jumping on direction changes.
 stepCrown(s,dt,inset,wrap,wasHooked,advance);
 const reverseStep=s.boughGait?.reverse||s.valley?.climbing&&s.rise<0;
 s.gait=reverseStep?(s.gait+1-advance%1)%1:(s.gait+advance)%1;
 if(path)stepPads(s,path,advance,slope,dt);
 s.climbFloat=climbing?-GRIP_STRIDE*gripOffset(s.gait,s.rise>0?.16:-.097)*s.rise*(1-smooth(Math.abs(s.traverse||0))):
   s.climbFloat*Math.exp(-dt*17);
 contacts(s,advance);
 // Collect only at the actual trunk or on one of its two lower limbs.
 // A flight over the same horizontal position must not collect either.
 if(hasPlan(s)&&s.tree?.id===oak.id&&!s.transit&&(s.mode==='climb'||s.mode==='top')){
   for(const o of kit)if(o.tree===oak.id&&Math.abs(s.alt-branchHeight(oak,o.band))<.32)
     gather(s,o,emit)
 }
 const back=high(s)?false:s.mode==='water'?s.waterDir<0:s.pathDir!=null?s.pathDir<0:
   s.mode==='digging'?s.reverse>.5:s.dz<-.23?true:s.dz>.23?false:s.reverse>.5;
 s.reverse=mix(s.reverse,back?1:0,1-Math.exp(-dt*4.85));
 // Finish a guided move before emitting nearby animal and scent events.
 if(s.status==='play'&&(!automatic||s.transit))trailLife(s,dt,emit,finds,denTools[s.den?.id],onPath,kitFinds(s));
 if(items!==s.album.items||gold!==s.album.gold||!hadHammer&&s.hammer||!hadAxe&&s.axe)
   s.discovery={at:s.time};
 else if(s.discovery&&s.time-s.discovery.at>1.08)delete s.discovery
}

// Two linked, damped joints. The thick middle rises first on braking.
// The lighter tip continues after contact. A wet brush carries more mass.
// Integrate on the same clock as the paws, even on a skipped render.
function followCoat(s,dt,landing){
 const wet=s.damp||0,free=s.gentle?0:1;
 const wind=s.mode==='den'||s.mode==='nest'?0:s.sky.wind;
 const windward=Math.sin(2.17*s.time+s.z*.13)*wind;
 // The brush rises with the crouch and trails the hind legs at release.
 // The existing spring chain carries the impulse out to the lighter tip.
 const launch=s.elapsed-s.launch;
 const sweep=s.mode==='swing'?.226*launchCompression(launch)-.187*Math.sin(Math.PI*clamp(launch/.314,0,1))**2:0;
 // Lift the brush before the front pads touch, then let its lighter tip
 // follow through while the hind legs absorb the remaining momentum.
 const contact=s.impact?SETTLE-s.impact:s.mode==='swing'?launch-s.duration:-1;
 const flare=(.4+.4*(s.impact?s.catchForce:s.landingForce||0))*smooth((contact+.26)/.204)*(1-smooth((contact-.03)/.221));
 const path=s.groundGait;
 // Gather the brush over the loaded hind legs and raise the thick
 // part as the forepaws brace. The tip receives the impulse later.
 const transfer=path ? .23*path.load+.25*path.catch+.16*path.settle : 0;
 const base=free*clamp(.74*s.braking-.31*s.heave-.38*landing+.097*windward+sweep+flare+transfer,-.48,.93);
 const draw=free*clamp(s.drive*(.47+.39*s.rapid)+.24*s.heave-.36*s.braking+.26*windward,-.46,1);
 // Lateral inertia is independent of running speed. The short hairs
 // follow a turn before the brush catches up. Moisture damps the return.
 const slide=s.tree?.29*(s.sideStep||0):0;
 const across=free*clamp(.113*s.spin+.39*s.bank+slide+.28*wind*Math.sin(1.64*s.time+.23*s.z),-1,1);
 // On a full reversal the hips swivel under the tail. The brush keeps
 // its previous bearing for a beat, then follows as the paws replant.
 const pivot=free*(path?.pivot||0),lag=pivot*clamp(.039*s.spin,-.41,.41);
 if(path)path.unwind=Math.max(pivot,path.unwind>.001?path.unwind*Math.exp(-dt*5.7):0);
 // Short substeps keep the springs stable at both 30 and 120 Hz.
 const count=Math.ceil(dt*120),h=dt/count;
 for(let i=0;i<count;i++){
   s.tailBaseRate+=h*((base-s.tailBase)*258-22*s.tailBaseRate);
   s.tailBase+=h*s.tailBaseRate;
   s.tailTipRate+=h*((s.tailBase-s.tailTip)*(155-45*wet)-(12+3*wet)*s.tailTipRate);
   s.tailTip+=h*s.tailTipRate;
   s.furRate+=h*((draw-s.furFlow)*345-24*s.furRate);
   s.furFlow+=h*s.furRate;
   s.ruffRate+=h*((across-s.ruffSway)*(231-66*wet)-(16+4*wet)*s.ruffRate);
   s.ruffSway+=h*s.ruffRate
   if(path){
     const q=path.sweep||0,v=path.sweepRate||0;
     path.sweepRate=v+h*((lag-q)*(438-82*wet)-(31+2*wet)*v);
     path.sweep=q+h*path.sweepRate
   }
 }
}
