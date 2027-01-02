import {Mesh,MAT as M,add,times,U,cross,unit,random,TAU,mix,sub} from './mesh.js';
import {smooth} from './trail.js';
const {sin,cos,max}=Math;

// The branch tips, sill, paw contacts and lens all share the tree's local frame.
// Positive Z faces the footpath. The trunk itself bends inward at the entrance.
export function makeOakFrame(root,front){
 const right=cross(U,front);
 const at=(x,y,z)=>add(add(add(root,right,x),U,y),front,z);
 return {right,front,root,at,door:at(0,1.495,1.46),lamp:at(-1.26,1.758,1.68),claw:at(2.91,12.68,-1.017),perch:at(3.20,11.965,-1.462)}
}
// One hinged panel in object space. Its brass latch and window travel with
// the boards, while light from the inner chamber stays fixed in the tree.
let panel;
function buildDoor(){
 const m=new Mesh(1536);
 m.ell([.56,0,0],[.586,.767,.045],0x834326,M.wood,20);
 for(let i=0;i<11;i++){
   const x=(i-5)*.1,h=Math.sqrt(1-(x/.568)**2)*.73;
   m.ell([x+.56,0,.041],[.056,h,.028],i%3===0?0xc8803d:0xe49954,M.wood,10)
 }
 const hoop=(x,y,z,rad,width,c,mat)=>{
   const a=[],w=[];
   for(let j=0;j<=28;j++){
     a.push([x+rad*cos(j*TAU/28),y+rad*sin(j*TAU/28),z]);w.push(width)
   }
   m.tube(a,w,c,mat,6)
 };
 m.ell([.56,.161,.076],[.263,.263,.035],0xffcd6c,M.amber,16);
 hoop(.56,.161,.101,.267,.036,0x773b1c,M.wood);
 hoop(.56,.161,.114,.238,.009,0xe3aa64,M.gold);
 // Recessed heads in the plank ends move with the hinged panel.
 for(const side of [-1,1])for(let i=0;i<9;i++){
   const x=(i-4)*.1,h=Math.sqrt(1-(x/.568)**2)*.659;
   m.ell([x+.56,side*h,.054],[.012,.013,.008],0x835025,M.gloss,6)
 }
 for(let i=0;i<2;i++){
   const a=i?.245:0,b=i?0:.245;
   m.tube([[.56-a,.161-b,.115],[.56+a,.161+b,.115]],[.018,.02],0x874125,M.wood,5)
 }
 m.ell([.943,-.105,.084],[.048,.049,.05],0xd79235,M.gold,8);
 hoop(.943,-.171,.13,.065,.014,0xfab645,M.gold);
 // A burnished acorn escutcheon and a pair of tapered strap hinges.
 m.ell([.56,-.366,.089],[.097,.126,.026],0xd78b32,M.gold,9);
 m.ell([.56,-.296,.116],[.119,.061,.025],0x773b1c,M.wood,9);
 m.tube([[.563,-.255,.115],[.54,-.205,.122],[.502,-.196,.128]],[.015,.011,.006],0xdda64b,M.gold,5);
 m.ell([.56,-.374,.118],[.024,.024,.006],0x291e18,M.solid,7);
 m.tube([[.56,-.376,.119],[.56,-.425,.119]],[.009,.017],0x291e18,M.solid,5);
 for(const side of [-1,1]){
   const y=.244*side;
   m.tube([[.037,y,.084],[.126,y,.089],[.249,y+.049*side,.091]],[.032,.021,.006],0x513428,M.solid,6);
   for(const a of [.07,.155])m.ell([a,y,.111],[.012,.013,.008],0xdca744,M.gold,6)
 }
 return m
}
// Bracket fungi have a pale, rolled margin, a darker heart and a lightly
// scalloped cap. One shell replaces the two overlapping ellipsoids.
function shelf(m,oak,p,r,seed,k){
 const {right:x,front:f}=oak;
 const orange=seed%3===0?0xbd5323:0xdc8038;
 const colors=[0xdcb573,0xffdeb0,0xffc267,orange,0x793519];
 m.grid(k,4,(u,v,i,j)=>{
   const a=TAU*u,t=sin(3*a+seed)+.5*sin(5*a-seed);
   const q=add(times(x,cos(a)),f,sin(a));
   const rad=[.012,.91,1,.76,.012][j]*r*(1+.095*t);
   const height=[-.21,-.088,.039,.216,.32][j]*r+rad*(.091*t+.09*sin(a));
   const n=unit(add(q,U,[-4,-1.62,0,1.45,4][j]));
   m.vertex(add(add(p,q,rad),U,height),n,colors[j],u,v,M.solid)
 })
}
// Simple folded lobes catch light independently, even on a narrow phone.
function ivy(m,p,end,n,width,seed){
 const side=unit(cross(sub(end,p),n)),mid=add(mix(p,end,.47),n,.028);
 const a=m.vertex(mid,n,0xc0c95a);
 const points=[[0,0],[-.81,.04],[-.7,.35],[-1,.48],[-.43,.67],[0,1],[.5,.67],[1,.41],[.67,.33],[.77,.04]];
 for(const [x,y] of points){
   const pos=add(mix(p,end,y),side,x*width);
   m.vertex(pos,unit(add(n,side,x*.58)),y===1?0x9aaa39:sin(seed+x)>0?0x709237:0x41672a)
 }
 for(let i=0;i<points.length;i++)m.tri(a,a+1+i,a+1+(i+1)%points.length)
}
export function doorPanel(m,oak,time){
 panel??=buildDoor();
 const angle=1.48*smooth((time-.277)/.823);
 const {right:x,front:f,at}=oak;
 const normal=add(times(f,cos(angle)),x,sin(angle));
 m.place(panel,at(-.56,1.465,1.187),cross(U,normal),U,normal,1)
}
export function house(m,oak){
 const {at,right:x,front:f}=oak,r=random(82227);
 const egg=(a,d,c,mat=M.solid,k=10)=>m.ell(at(...a),d,c,mat,k,x,U,f);
 const twig=(a,w,c,mat=M.bark,k=7)=>m.tube(a.map(v=>at(...v)),w,c,mat,k);
 // A little feeder on the far side is a landmark on the way round.
 twig([[-.7,3.54,-.74],[-1.28,3.31,-1.13],[-1.74,3.47,-1.66]],[.17,.102,.049],0xc2976b,M.oak);
 twig([[-1.63,3.42,-1.55],[-1.63,2.77,-1.55]],[.017,.017],0xd4a263,M.wood);
 egg([-1.63,2.15,-1.55],[.441,.062,.395],0xcc8b4b,M.wood,14);
 for(const sign of [-1,1]){
   for(const a of [-1,1]){
     const px=-1.63+sign*.214,pz=-1.55+a*.18;
     twig([[px,2.15,pz],[px,2.62,pz]],[.037,.03],0xe8a958,M.wood)
   }
   for(let j=0;j<7;j++){
     const pz=-1.55+.103*(j-3);
     twig([[-1.63,2.82,pz],[-1.63+sign*.412,2.54,pz]],[.064,.071],j%2?0xa35e2e:0xc07b41,M.wood)
   }
 }
 for(let i=0;i<6;i++)egg([-1.63+.151*cos(i),2.21,-1.55+.134*sin(i)],[.046,.044,.064],0xf5c576,M.wood,6);
 for(let j=0;j<7;j++){
   const a=3.38+.416*j;
   for(let i=0;i<3;i++){
     const t=a+i*.1,d=1.61-.064*i+.089*sin(j);
     const y=.44+.82*(.5+.5*cos(j*2.7))+.179*i;
     shelf(m,oak,at(cos(t)*d,y,sin(t)*d),.238+.061*cos(j+i*2.7),3*j+i,8)
   }
 }
 const ring=(cx,cy,z,w,h,thick,c,mat,seed=0)=>{
   const q=[],v=[];
   const count=w<.55?32:44;
   for(let j=0;j<=count;j++){
     const a=TAU*j/count,b=1+.016*sin(3*a+seed)+.015*cos(5*a-seed);
     q.push([cx+w*b*cos(a),cy+h*b*sin(a),z+.025*sin(4*a+seed)]);
     v.push(thick*(1+.085*sin(7*a+seed)))
   }
   twig(q,v,c,mat,7)
 };
 // Furrowed cambium wraps continuously around the arch.
 m.grid(88,52,(u,v)=>{
   const y=-.82+v*5.42,a=(u-.5)*TAU;
   const twist=7*a+.47*y,grain=17*a-.95*y+.57*sin(twist);
   const lip=1-smooth((y-.14)/1.82);
   const wave=(.085+.071*lip)*cos(twist)+.034*sin(grain)+.017*cos(29*a+.93*y);
   const rad=1.493-.083*y+.147*max(0,1-y)+wave;
   const xx=rad*sin(a),zz=rad*cos(a);
   const hollow=zz>0?1-smooth((Math.hypot(xx/.73,(y-1.49)/1.01)-.74)/.38):0;
   const c=add(times(x,sin(a)),f,cos(a));
   const slope=(.33+.21*lip)*sin(twist)-.24*cos(grain)+.19*sin(29*a+.93*y);
   const n=unit(add(add(c,U,.14+.088*lip),add(times(x,cos(a)),f,-sin(a)),slope));
   const groove=.76+.62*wave+.19*smooth(y)-.15*max(0,-sin(grain))**3;
   m.vertex(at(xx,y,zz-.99*hollow),n,times([1.17,1.02,.79],groove),u*4,v*2.7,M.oak)
 });
 twig([[0,4.35,0],[.17,5.86,0],[-.28,8.31,-.34],[.11,10.48,-.64]],[1.19,.87,.54,.22],0xe8c69b,M.oak,26);
 // Warm recessed chamber, plank threshold and fluted bark mouldings.
 egg([0,1.464,.604],[.779,.99,.058],0x562b16,M.solid,26);
 // A glimpse of the inner sill and its ivy through the opening.
 egg([0,1.477,.71],[.632,.828,.104],0xad5720,M.amber,22);
 const lightX=.087,lightY=1.69;
 m.grid(28,1,(u,v)=>{
   const a=u*TAU,dx=v*cos(a),dy=v*sin(a);
   m.vertex(at(lightX+.265*dx,lightY+.262*dy,.856),f,0xffffff,.48+.22*dx,.48+.24*dy,27)
 });
 ring(lightX,lightY,.861,.274,.271,.029,0x854425,M.wood);
 for(let j=0;j<2;j++){
   const a=j?.249:0,b=j?0:.249;
   twig([[lightX-a,lightY-b,.87],[lightX+a,lightY+b,.87]],[.015,.016],0x643a18,M.wood,5);
   egg([j?.355:-.319,1.26,.842],[.22,.034,.077],0x703512,M.wood,8);
   for(let i=0;i<5;i++){
     egg([.23*j-.21+.051*i,1.97+.052*sin(2*i+1.9*j),.87],[.047,.062,.025],i%2?0x728137:0x525b28,M.solid,6)
   }
 }
 m.grid(46,8,(u,v)=>{
   const a=TAU*u,t=.74+.26*v;
   const n=unit(add(add(times(x,-cos(a)),U,-sin(a)),f,.28));
   m.vertex(at(.718*t*cos(a),1.49+.918*t*sin(a),.84+.663*v),n,[1.15,.84,.59],u*3,v,M.inner)
 });
 for(let i=0;i<11;i++){
   const xx=(i-5)*.123;
   egg([xx,.637+.023*cos(i*2.1),1.46],[.079,.054,.629],i%2?0xeca564:0xdb9451,M.wood,8)
 }
 for(let i=0;i<4;i++)ring(0,1.493,1.511-i*.029,.694+.076*i,.886+.087*i,[.047,.096,.033,.112][i],
  [0xfabf74,0x8c4d29,0xf5c587,0xffd69c][i],i===3?M.oak:M.wood,.27*i);
 // A short set of walkable root steps. Leave the centre clear.
 for(let i=0;i<3;i++){
   const z=1.786+.47*i,y=.567-.133*i;
   egg([0,y,z],[1.133-.064*i,.124,.407],0xf3cb91,M.bark,18);
   egg([0,y+.069,z+.038],[1.021-.061*i,.063,.331],0xde9d56,M.wood,18);
   for(const side of [-1,1])for(let j=0;j<6;j++){
     egg([side*(.83+r()*.21-.048*i),y+.066,z-.22+r()*.42],[.126,.074,.084],j%2?0x8c993e:0x627828,M.velour,7)
   }
 }
 // Round dormer and living eaves. Overlapping scallops catch the sun.
 const cx=.27,cy=3.31;
 egg([cx,cy,1.32],[.41,.4,.12],0xffbe55,M.amber,26);
 for(let j=0;j<3;j++)ring(cx,cy,1.416-j*.062,.389+.06*j,.392+.06*j,j===1?.066:.032,
   [0xfad594,0xffd587,0x7d4925][j],j===1?M.bark:M.wood,j);
 for(const side of [-1,1]){
   const a=side===1?.37:0,b=side<0?.37:0;
   twig([[cx-a,cy-b,1.444],[cx-.013,cy-.019,1.472],[cx+a,cy+b,1.452]],[.027,.023,.032],0x864d27,M.wood);
   twig([[side*1.41,.026,.612],[side*1.22,1.19,1.017],[side*1.13,2.16,1.02],[side*.61,2.566,1.09]],
    [.33,.16,.098,.039],0xedc490,M.oak,10)
 }
 for(let i=-6;i<=6;i++){
   const t=i/6,a=2.651-.314*t*t;
   egg([t*1.17,a,1.5-.24*t*t],[.272,.119,.45],i%2?0xbe7435:0xb7682b,M.wood,10);
   for(let j=0;j<4;j++)egg([t*1.17+r()*.13-.058,a+.08+r()*.08,1.44+.243*r()-.19*t*t],
     [.14+r()*.116,.113,.306],j%3?0x7d9435:0x617c32,M.velour,8)
 }
 // An acorn lantern with a shell cap, slender ribs and a seed finial.
 twig([[-.62,2.53,1.28],[-1.28,2.27,1.68],[-1.26,1.873,1.68]],[.066,.041,.018],0xae7849,M.wood);
 m.ell(oak.lamp,[.14,.216,.145],0xffcf6e,M.amber,14,x,U,f);
 egg([-1.26,1.912,1.68],[.178,.12,.17],0x935028,M.wood,12);
 for(let i=0;i<6;i++){
   const a=TAU*i/6;
   twig([[-1.26+.091*sin(a),1.927,1.68+.091*cos(a)],[-1.26+.162*sin(a),1.747,1.68+.162*cos(a)],[-1.26,1.531,1.68]],
    [.016,.011,.021],0x82421a,M.wood,5)
 }
 egg([-1.26,1.524,1.68],[.036,.051,.035],0xd39646,M.gold,8);
 // Trailing ivy curls around the jamb. Small bracket fungi grow in tiers.
 for(let i=0;i<8;i++){
   const line=[],w=[];
   for(let j=0;j<=16;j++){
     const t=j/16,side=i%2?1:-1;
     const a=side*(.76+.087*(i%4)+.097*sin(5*t+i)),b=2.48-t*(.51+i*.13),c=1.77-.22*t+.04*cos(i+t*7);
     line.push([a,b,c]);w.push(.018-.011*t);
     if(j%2){
       const left=j%4===1?-1:1;
       const end=at(a+.105*left,b-.167-.04*sin(i+j),c+.057);
       ivy(m,at(a,b,c),end,f,.089-.026*t,i+j)
     }
   }
   twig(line,w,0x788938,M.solid,5)
 }
 for(let j=0;j<8;j++){
   const t=j*.77,xx=1.132+.207*sin(t),y=.546+j*.132,z=1.22+.121*cos(t);
   shelf(m,oak,at(xx,y,z),.254+.068*sin(j*2.83),j,11)
 }
 upperBoughs(m,oak)
}

// The climbing strip follows the right-hand face. Knots and offshoots
// grow on the front and back faces and never enter the paw corridor.
function upperBoughs(m,oak){
 const {at,right:x,front:f}=oak;
 const fork=(points,w)=>m.tube(points.map(a=>at(...a)),w,0xe5bb86,M.oak,7);
 for(const [j,[cx,cy,cz,side]] of [[.34,4.14,1.12,1],[-.04,5.63,-.89,-1],
   [.11,6.69,.67,1],[-.017,8.52,.184,1],[.045,9.81,-.918,-1]].entries()){
   const p=at(cx,cy,cz),n=times(f,side),size=.28-.023*j;
   const ring=Array.from({length:15},(_,i)=>{
     const a=TAU*i/14;
     return add(add(p,x,size*.68*cos(a)),U,size*1.22*sin(a))
   });
   m.tube([add(p,n,-.29),p],[size*1.1,size*.64],0xbb8556,M.oak,8);
   m.tube(ring,ring.map((_,k)=>size*(.32+.072*sin(k*2.7))),0xefcb99,M.bough,6);
   m.ell(p,[size*.64,size*1.22,.045],0x835634,M.endGrain,8,x,U,f);
   m.ell(add(p,n,.041),[size*.24,size*.65,.024],0x412817,M.solid,7,x,U,f);
   const from=add(add(p,U,-size),n,.028);
   const limb=[from,add(add(from,n,.21),x,.29),add(add(from,n,.38),x,.39)];
   m.tube(limb,[.085,.047,.012],0xd49460,M.bark,6);
   for(let i=0;i<4;i++){
     const a=mix(limb[1],limb[2],i/4);
     ivy(m,a,add(add(a,x,i%2?.13:-.13),U,-.17-.065*cos(j+i)),n,.078,i+j)
   }
 }
 // Carry the last three deck boards on a fork. Keep the table beyond
 // the landing and the blue tit on its own twig, below the tabletop.
 fork([[2.03,11.67,-.73],[2.65,11.73,-.84],[3.26,11.82,-.81],[3.67,12.01,-.79],[4.02,12.08,-.72]],
   [.19,.14,.114,.046,.017]);
 fork([[2.54,11.72,-.83],[2.89,11.81,-.4],[3.41,11.87,-.33]],[.118,.096,.053]);
 fork([[3.09,11.79,-.81],[3.20,11.916,-1.462],[3.22,11.94,-1.595]],[.071,.048,.012]);
 for(let j=0;j<3;j++){
   const a=2.75+.29*j;
   m.ell(at(a,11.956,-.77),[.173,.044,.756-.018*j],j%2?0xe9aa64:0xd0904d,M.wood,14,x,U,f);
   for(const side of [-1,1])m.ell(at(a,11.982,-.77+.49*side),[.024,.012,.024],0x714621,M.wood,6)
 }
 clawTable(m,oak);
 for(let i=0;i<3;i++){
   const q=at(4.01+.15*i,12.06+i*.064,-.71+.13*i);
   m.card(q,1.34,.86,.64+i*.76,[630,674,621,484],M.leaves,i===1?0xffdc6b:0xd9e78f,.24)
 }
}
// A turned oak table, angled across the slats so that the hook reads
// in profile from both ends of the summit camera move.
function clawTable(m,oak){
 const x=unit(add(times(oak.right,-1),oak.front,.48)),z=cross(x,U);
 const base=add(oak.claw,U,-.68);
 const at=(a,b,c=0)=>add(add(add(base,x,a),U,b),z,c);
 const spot=(p,r,c,mat)=>m.ell(p,r,c,mat,8,x,U,z);
 for(const side of [-1,1]){
   for(const end of [-1,1]){
     const leg=h=>at(end*(.293-.069*h),h,side*(.157-.05*h));
     m.tube([-.03,.044,.063,.17,.274,.305,.36].map(leg),[.038,.046,.036,.03,.044,.05,.05],0xb26938,M.joinery,8);
     spot(leg(.271),[.049,.021,.049],0xf5b95e,M.gold);
     spot(leg(.006),[.064,.022,.056],0x68401c,M.solid)
   }
   spot(at(side*.311,.391,.249),[.021,.021,.01],0xf1ba60,M.gold);
   m.tube([at(-.285,.33,side*.14),at(.285,.33,side*.14)],[.044,.044],0x8c4c26,M.joinery,8)
 }
 // Chamfered oak slats, with a bright edge above the shadow of the apron.
 const profile=[[-.071,.358],[-.081,.37],[-.081,.415],[-.067,.43],[.067,.43],[.081,.415],[.081,.37],[.071,.358]];
 for(const j of [-1,0,1]){
   const row=j*.166;
   m.grid(1,8,(u,v,i,k)=>{
     const [a,b]=profile[k%8],n=unit(add(times(z,a),U,(b-.394)*2.5));
     m.vertex(at((.5-u)*.8,b,a+row),n,j===0?0xd29054:0xefad62,u,v,M.joinery)
   });
   for(const end of [-1,1]){
     const center=m.vertex(at(end*.4,.394,row),times(x,end),0x93532f);
     for(const [a,b] of profile)m.vertex(at(end*.4,b,a+row),times(x,end),0xbd7541);
     for(let i=0;i<8;i++)m.tri(center,center+1+i,center+1+(i+8+end)%8)
   }
 }
 // The broad joint rests on a felt pad. A small brass cradle keeps
 // the sickle upright, with its fine tip just clear of the pad.
 m.ell(at(0,.43),[.356,.028,.183],0xe9b660,M.gold,18,x,U,z);
 m.ell(at(0,.433),[.321,.031,.146],0x205249,M.velour,18,x,U,z);
 m.tube([at(-.156,.456),at(-.156,.543)],[.023,.014],0xeeba5f,M.gold,7);
 // A flattened cross-section along the curved spine gives the fossil
 // a raised keel, a dark groove and a thin amber cutting edge.
 const spine=[[-.177,.452,0],[-.187,.469,.068],[-.192,.532,.101],[-.187,.568,.11],
   [-.18,.591,.102],[-.163,.626,.118],[-.126,.674,.115],[-.071,.709,.104],
   [-.009,.731,.088],[.055,.735,.073],[.114,.721,.061],[.171,.685,.047],
   [.213,.633,.032],[.241,.574,.018],[.254,.514,.008],[.254,.469,0]];
 const horn=[0xe7b170,0x714229,0x3b2420,0x86513b,0x211c1c,0x49332b,0xfee1a4];
 m.grid(12,spine.length-1,(u,v,i,j)=>{
   const [a,b,r]=spine[j],prev=spine[max(0,j-1)],next=spine[j+1]||spine[j];
   const out=unit(add(times(x,prev[1]-next[1]),U,next[0]-prev[0]));
   const h=cos(TAU*u),d=sin(TAU*u),k=Math.min(i,12-i);
   const p=add(at(a,b,d*r*.62),out,h*r);
   const colour=j<4?[0x885631,0xffd69a,0xd78d4f,0x613721][j]:j>13?0x452619:horn[k];
   m.vertex(p,unit(add(times(out,h),z,d/.62)),colour,u,v,M.gloss)
 });
 for(const side of [-1,1]){
   const ridge=spine.slice(4,-2).map(([a,b,r])=>at(a,b,r*.615*side));
   m.tube(ridge,ridge.map((_,j)=>.006-.00054*j),0xb5865b,M.gloss,5)
 }
}
// A blue tit visits the feeder and the summit. Use the existing
// sphere instances, with no simulation state and no extra tap target.
export function oakVisitor(m,oak,s){
 const upper=!!s.ascent;
 const {right:x,front:f}=oak;
 const t=s.gentle?0:s.time;
 const base=upper?oak.perch:oak.at(-1.69,2.214,-1.69);
 const lean=max(0,sin(2.34*t))**7,turn=.6*sin(1.38*t);
 const forward=unit(add(times(x,upper?-1:1),f,turn-.36));
 const side=cross(U,forward);
 const at=(a,b,c)=>add(add(add(base,side,a),U,b),forward,c);
 const spot=(p,r,col,k=6)=>m.ell(p,r,col,M.solid,k,side,U,forward);
 const y=.244-.116*lean,z=.103+.048*lean;
 spot(at(0,.141,0),[.095,.109,.162],0xc1aa4b,8);
 spot(at(0,.172,-.081),[.098,.091,.139],0x386772,8);
 spot(at(0,.207+.03*sin(t*4),-.241),[.052,.019,.161],0x345975);
 spot(at(0,y,z),[.096,.092,.098],0x264456,9);
 spot(at(0,y+.056,z),[.083,.054,.084],0x528ab0,8);
 for(const d of [-1,1]){
   spot(at(d*.045,.051,.035),[.009,.047,.01],0x72412d,5);
   spot(at(d*.083,.16,-.047),[.033,.061,.124],0x527f9a);
   spot(at(d*.066,y-.018,z+.022),[.039,.044,.069],0xffedcd);
   spot(at(d*.091,y+.004,z+.041),[.017,.017,.016],0x191510);
   spot(at(d*.104,y+.009,z+.047),[.005,.005,.005],0xffffff,5)
 }
 const jaw=at(0,y-.012,z+.078);
 m.tube([jaw,at(0,y-.032-.082*lean,z+.167)],[.034,.002],0x51331e,M.solid,6)
}
