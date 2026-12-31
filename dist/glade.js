// A pool of small glades. All timings are in game seconds, so insects and
// foliage stop when the player opens the map. No per-frame timers or DOM.
import {clamp,smooth,TAU,station} from './trail.js';
const {sin,cos,abs,min,max}=Math;
export const meadows=[
 [-1.22,1.94],[1.94,3.04],[-1.88,7.59],[.98,12.82],[-1.67,16.3],
 [.99,20.36],[-1.4,26.86],[1.55,32.8],[-1.16,38.17],[-1.71,43.6,-1],
 [1.71,44.5,1],[1.51,50.6,-1],[-1.38,51.9,1],[-1.5,60.9,-1],
 [-1.47,66.55,1],[1.53,73.6],[-1.72,77.1],[1.51,83.8],[-1.78,90],
 [1.63,96.4],[-1.6,100.96],[1.18,105.14],[-1.56,113.5],[1.32,119.7],
 [-1.56,127.71],[1.61,132.39],[-1.58,137.9],[1.8,142.58],[-1.59,147.2],[1.62,154.6]
].map(([x,z,side=0],id)=>({id,x,z:station(z),side,kind:'meadow'}));
const palette=[
 ['#3b1e0a','#ff9c26','#ffde75','#ffedad'],
 ['#10273e','#50c3ee','#a0e9fb','#ebffff'],
 ['#37201e','#ffd875','#fff9cd','#fffef2']
];
// Forewing and hindwing fold around the thorax in opposite planes. A tiny
// change in banking exposes the warm, darker underside during a quick turn.
export function butterfly(c,x,y,size,phase,bank,color,opacity,reduce){
 const [edge,fill,light,marks]=palette[color%3];
 const beat=reduce?.36:sin(phase),spread=.56+.44*beat;
 c.save();c.globalAlpha=opacity;c.translate(x,y);c.rotate(bank);
 c.scale(size,size);
 for(const side of [-1,1]){
   c.save();c.scale(side*max(.135,spread+side*.096*cos(phase)),1);
   c.transform(1,side*.17*cos(phase),0,1,0,0);
   c.fillStyle=edge;
   c.beginPath();c.moveTo(.01,0);
   c.bezierCurveTo(.12,-.36,.71,-.92,.98,-.84);
   c.bezierCurveTo(1.12,-.21,.85,-.16,.68,.02);
   c.bezierCurveTo(.98,.48,.56,.77,.31,.52);
   c.quadraticCurveTo(.08,.51,.01,0);c.fill();
   c.fillStyle=beat<-.48?light:fill;
   c.beginPath();c.moveTo(.056,0);c.quadraticCurveTo(.57,-.72,.81,-.65);
   c.quadraticCurveTo(.91,-.22,.56,-.037);c.closePath();c.fill();
   c.fillStyle=light;
   c.beginPath();c.moveTo(.082,.04);c.quadraticCurveTo(.61,-.064,.644,.178);
   c.bezierCurveTo(.679,.52,.205,.44,.082,.04);c.fill();
   c.strokeStyle=edge;c.lineWidth=.032;
   c.beginPath();c.moveTo(.07,0);c.lineTo(.765,-.375);c.moveTo(.081,.064);c.lineTo(.47,.35);c.stroke();
   c.fillStyle=marks;
   for(const [a,b,r] of [[.897,-.61,.05],[.91,-.453,.036],[.726,.269,.053]]){
     c.beginPath();c.arc(a,b,r,0,TAU);c.fill()
   }
   c.restore()
 }
 c.lineWidth=.038;c.strokeStyle=edge;
 c.beginPath();c.moveTo(-.18,-.5);c.lineTo(0,-.243);c.lineTo(.18,-.5);c.stroke();
 c.fillStyle=edge;c.beginPath();c.ellipse(0,0,.076,.36,0,0,TAU);c.fill();c.restore()
}
export function createGlade(){
 const memory=new Map();
 function reset(){memory.clear()}
 function wake(id,time,dir=1,strength=1){
   memory.set(id,{time,dir:Math.sign(dir)||1,strength:clamp(strength,.25,1.37),inside:true})
 }
 function visit(o,s){
   const id=o.id,delta=o.x-s.x;
   const near=!s.bridge&&(!o.side||s.side===o.side)&&Math.hypot(delta,(s.z-o.z)*.78)<1.76;
   let m=memory.get(id);
   if(near&&!m?.inside&&(!m||s.time-m.time>2.65)){
     wake(id,s.time,delta,.54+s.speed*.158);m=memory.get(id)
   }else if(!near&&m)m.inside=false;
   const dt=m?s.time-m.time:10;
   const bend=dt<1.6?m.dir*m.strength*.64*sin(9*dt)*Math.exp(-2.87*dt):0;
   return {dt,bend,power:m?.strength??0,dir:m?.dir??1}
 }
 return {reset,wake,visit}
}
export function flutter(idx,j,time,wave,reduce){
 const phi=idx*47+j*4.29,t=reduce?0:time,age=wave.dt;
 const wake=reduce?0:smooth((age-.045*j)/.53)*(1-smooth((age-1.09)/1.92))*wave.power;
 const hover=reduce?.3:.06+.87*smooth((sin(.97*t+phi)+.69)*.8);
 const dx=.28*cos(phi+1.64*t)+.18*sin(phi+3.06*t);
 const toward=wave.dir*(j%2?1:-1);
 return {
   x:dx*(.57+hover)+wake*(toward*(.39+j*.23)+.28*sin(t*4.1+phi)),
   y:.37+.082*j+hover*(.31+.17*sin(2.42*t+phi))+
     wake*(.79+.15*j+.082*cos(t*7.7+phi)),
   bank:.43*cos(phi+t*1.61)+.31*toward*wake,
   phase:phi+t*(33+j*3)+wake*4.78
 }
}
