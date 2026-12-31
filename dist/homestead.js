import {Mesh,MAT as M,add,sub,times,mix,rgb,U,cross,unit,random,TAU} from './mesh.js';
import {smooth} from './trail.js';
const {sin,cos,abs,max,min}=Math;

// The branch tips, sill, paw contacts and lens all share the tree's local frame.
// Positive Z faces the footpath. The trunk itself bends inward at the entrance.
export function makeOakFrame(root,front){
 const right=cross(U,front);
 const at=(x,y,z)=>add(add(add(root,right,x),U,y),front,z);
 return {right,front,root,at,door:at(0,1.495,1.46)}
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
 return m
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
     egg([cos(t)*d,y,sin(t)*d],[.211,.056,.206],0xffd69a,M.wood,8);
     egg([cos(t)*d,y+.044,sin(t)*d],[.22,.065,.222],i%2?0xb4551d:0xc16e26,M.wood,8)
   }
 }
 const ring=(cx,cy,z,w,h,thick,c,mat,seed=0)=>{
   const q=[],v=[];
   for(let j=0;j<=48;j++){
     const a=TAU*j/48,b=1+.016*sin(3*a+seed)+.015*cos(5*a-seed);
     q.push([cx+w*b*cos(a),cy+h*b*sin(a),z+.025*sin(4*a+seed)]);
     v.push(thick*(1+.085*sin(7*a+seed)))
   }
   twig(q,v,c,mat,8)
 };
 // Furrowed cambium wraps continuously around the arch.
 m.grid(88,52,(u,v)=>{
   const y=-.82+v*5.42,a=(u-.5)*TAU;
   const wave=.085*cos(7*a+.47*y)+.034*sin(17*a-.95*y);
   const rad=1.493-.083*y+.147*max(0,1-y)+wave;
   const xx=rad*sin(a),zz=rad*cos(a);
   const hollow=zz>0?1-smooth((Math.hypot(xx/.73,(y-1.49)/1.01)-.74)/.38):0;
   const c=add(times(x,sin(a)),f,cos(a));
   const n=unit(add(add(c,U,.14),add(times(x,cos(a)),f,-sin(a)),.3*sin(7*a+.47*y)));
   m.vertex(at(xx,y,zz-.99*hollow),n,times([1.13,1.01,.79],.76+.18*wave+.19*smooth(y)),u*4,v*2.7,M.oak)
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
 egg([-1.26,1.758,1.68],[.14,.216,.145],0xffcf6e,M.amber,14);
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
       const start=at(a,b,c),mid=at(a+.067*left,b-.081,c+.024);
       const end=at(a+.118*left,b-.173,c+.036);
       const h=m.vertex(start,f,0x466628);
       m.vertex(add(mid,x,-.062),f,0x7b963e);m.vertex(add(mid,f,.024),f,0xb1c455);
       m.vertex(add(mid,x,.062),f,0x4f7428);m.vertex(end,f,0x7a9d3e);
       m.tri(h,h+1,h+2);m.tri(h,h+2,h+3);m.tri(h+1,h+2,h+4);m.tri(h+2,h+3,h+4)
     }
   }
   twig(line,w,0x788938,M.solid,5)
 }
 for(let j=0;j<8;j++){
   const t=j*.77,xx=1.132+.207*sin(t),y=.546+j*.132,z=1.22+.121*cos(t);
   egg([xx,y,z],[.242,.046,.21],0xffe6b5,M.solid,10);
   egg([xx,y+.04,z],[.253,.055,.22],j%3?0xbc5e24:0xa24822,M.wood,12)
 }
}
