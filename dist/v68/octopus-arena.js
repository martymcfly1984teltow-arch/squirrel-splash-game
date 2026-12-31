import * as T from '../three.module.js';
import {addMesh} from './geometry.js';
import {arenaLayout,makeNut,makeMarker,dottedPath,drawCounters} from './boss-arena.js';
import {octopusModel} from './octopus-model.js';
import {octopusAim,RETRACT,SLAP_RADIUS} from './octopus-fight.js';
import {HIT_RADIUS} from './boss-fight.js';

const lit=(color,opacity=1)=>new T.MeshBasicMaterial({color,toneMapped:false,side:T.DoubleSide,
 transparent:opacity<1,opacity,depthWrite:false,fog:false});
const smooth=(a,b,t)=>T.MathUtils.smoothstep(t,a,b);
const mint=lit(0x5bffe2),foam=lit(0xfff9df),red=lit(0xff2542);
function band(group,mat,r,w,y){
 const m=addMesh(group,new T.RingGeometry(r-w,r,48),mat,0,y,0);
 m.rotation.x=-Math.PI*.5;m.renderOrder=4;return m;
}
function whirlpool(){
 const group=new T.Group(),swirl=new T.Group();
 group.name='Warnstrudel';group.add(swirl);
 const base=addMesh(group,new T.CircleGeometry(SLAP_RADIUS,48),lit(0x241139,.66),0,0,0);
 base.rotation.x=-Math.PI/2;base.renderOrder=2;
 const curve=[];
 for(let i=0;i<32;i++){
  const t=i/31,a=t*Math.PI*2.85,r=.09+t*.97;
  curve.push(new T.Vector3(r*Math.cos(a),.024,r*Math.sin(a)));
 }
 const geo=new T.TubeGeometry(new T.CatmullRomCurve3(curve),39,.068,7,false);
 for(const side of [0,1]){
  const m=addMesh(swirl,geo,side?lit(0xfaa1dc):foam);m.rotation.y=side*Math.PI;m.renderOrder=3;
 }
 const inner=band(group,red,SLAP_RADIUS,.147,.053);
 const outer=band(group,foam,1,.057,.089);
 const cross=new T.Group();group.add(cross);
 for(const a of [-.79,.79]){
  const m=addMesh(cross,new T.BoxGeometry(.152,.07,1.58),red,0,.137,0);m.rotation.y=a;m.renderOrder=5;
 }
 function update(p,s,reduced){
  group.visible=!!p;if(!p)return;
  const u=Math.min(1,s.age/p.at),wash=smooth(p.at,p.at+RETRACT,s.age);
  group.position.set(p.x,.082,5.74);
  const flash=reduced?0:Math.sin(u*19);
  inner.visible=cross.visible=!p.struck;
  outer.scale.setScalar((p.struck?1.26+wash:1.9-.48*u)+.056*flash);
  outer.material=p.struck?mint:foam;
  swirl.rotation.y=reduced?0:u*u*9+wash*4;
  swirl.scale.setScalar(.81+.19*u+.61*wash);
  base.visible=!p.struck;
  if(wash===1)group.visible=false;
 }
 return {group,update};
}

export function createOctopusArena(){
 const group=new T.Group(),boss=octopusModel(),targets=[whirlpool(),whirlpool()];
 group.name='Miami Beach · Riesenkrake';group.add(boss.group,...targets.map(t=>t.group));
 const pool={ammo:[],yellow:[]},templates={ammo:makeNut(),yellow:makeMarker(true)},used={};
 function get(kind){
  const i=used[kind]++;
  if(!pool[kind][i]){pool[kind][i]=templates[kind].clone(true);group.add(pool[kind][i])}
  const m=pool[kind][i];m.visible=true;return m;
 }
 const aim=dottedPath(mint),lock=band(group,mint,1,.1,.036);
 lock.scale.set(HIT_RADIUS,.89,1);group.add(aim);
 const wake=band(group,lit(0xcbffff,.51),1,.028,.04);
 let layout;
 function update(s,player,aspect,after,reduced){
  const t=s.time+after,l=layout=arenaLayout(aspect);
  boss.pose(s,t,l,after,reduced);
  wake.visible=s.time>.63&&after<1.6;
  wake.position.set(s.x,.068,l.sharkZ);
  const r=l.size*(1.12+(reduced?0:.065*Math.sin(t*5)));
  wake.scale.set(1.34*r,r*.83,1);
  targets.forEach((v,i)=>v.update(s.plans[i],s,reduced));
  for(const kind of ['ammo','yellow']){
   used[kind]=0;for(const m of pool[kind])m.visible=false;
  }
  drawCounters(s,player,t,reduced,l.sharkZ+.49*l.size,l.size,aim,lock,get,octopusAim(s,player));
 }
 return {group,body:boss.body,mask:[],aim,update,get layout(){return layout}};
}
