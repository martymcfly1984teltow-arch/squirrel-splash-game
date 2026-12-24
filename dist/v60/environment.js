import * as THREE from '../three.module.js';
import {weatherAt} from './course-upgrades.js';
import {detail} from './surface-materials.js';
import {createOceanGeometry,swellGLSL} from './ocean-motion.js';
import {cinematicLight} from './premium-lighting.js';
import {addMesh,ellipsoid,block,tube,tapered,bevelBox,material} from '../v23/geometry.js';
import {bakeMeshes} from './geometry.js';

// Palette values are display-space RGB matching the existing game's custom shaders.
// Each world keeps the same open driveable corridor. Only scenery and ambience change.
const themes=[
 {sky:[.13,.53,.86],horizon:[.77,.91,.98],deep:[.025,.35,.47],shallow:[.19,.76,.66],far:[.19,.60,.69],glint:[.71,.91,.84],sun:[-.32,.38,-1],sunTint:[1,.92,.63],glow:.24,foam:.75,waves:.68,turbidity:.12,fog:0x9be8ed,light:0xfff0cc,amb:0xc9f9ff,ground:0x38766d},
 {sky:[.115,.43,.79],horizon:[.77,.90,.98],deep:[.035,.25,.49],shallow:[.14,.62,.75],far:[.18,.48,.66],glint:[.79,.93,.97],sun:[-.38,.41,-1],sunTint:[1,.94,.76],glow:.18,foam:1.15,waves:1.18,turbidity:.23,fog:0xaadff0,light:0xfff3d9,amb:0xc7eaff,ground:0x456d93},
 {sky:[.20,.56,.77],horizon:[.79,.91,.89],deep:[.08,.29,.28],shallow:[.22,.58,.42],far:[.18,.48,.44],glint:[.65,.88,.72],sun:[-.20,.34,-1],sunTint:[1,.95,.69],glow:.14,foam:.45,waves:.46,turbidity:.57,fog:0xb8e6d3,light:0xffefb4,amb:0xe2f8d7,ground:0x316455},
 {sky:[.28,.34,.57],horizon:[1,.69,.45],deep:[.09,.24,.36],shallow:[.18,.49,.53],far:[.26,.43,.52],glint:[1,.68,.39],sun:[.05,.085,-1],sunTint:[1,.72,.24],glow:.78,foam:.60,waves:.84,turbidity:.28,fog:0xe4aa9a,light:0xffbd80,amb:0xb9c9f3,ground:0x475476}
];
const uVec=(x)=>({value:new THREE.Vector3(...x)});
function uniforms(t){
 return {skyTop:uVec(t.sky),horizon:uVec(t.horizon),deepWater:uVec(t.deep),shallowWater:uVec(t.shallow),farWater:uVec(t.far),glintColor:uVec(t.glint),sunDirection:uVec(t.sun),sunTint:uVec(t.sunTint),sunGlow:{value:t.glow},foamStrength:{value:t.foam},waveStrength:{value:t.waves},turbidity:{value:t.turbidity}};
}
const noiseGLSL=`
float hash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
`;
const waterVertex=`
 uniform float uTime,travel,wind,waveStrength;
 varying vec3 world;varying vec4 vClip;
 ${swellGLSL}
 void main(){
  world=position;
  world.y+=oceanHeight(world.xz-vec2(0.,travel),uTime,wind,waveStrength);
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);vClip=gl_Position;
 }`;
const waterFragment=`
 uniform float uTime,travel,rider,lift,sunGlow,foamStrength,waveStrength,wind,cloudCover,rain,surge,turbidity,sharkMaskActive;
 uniform sampler2D sharkMask,mirrorMap;
 uniform vec3 menuNut;
 uniform mat4 mirrorMatrix;
 uniform float prism,mirrorStrength,landStamp,landX,landTravel;
 uniform vec3 deepWater,shallowWater,farWater,horizon,skyTop,glintColor,sunDirection,sunTint;
 varying vec3 world;varying vec4 vClip;
 ${noiseGLSL}
 void main(){
  vec2 p=world.xz-vec2(0.,travel);
  float t=uTime*(.32+.25*wind);
  float n=noise(p*.46+t);
  float ripple=noise(p*vec2(1.7,3.8)+n*2.7-t);
  float footprint=max(length(dFdx(p)),length(dFdy(p)));
  float micro=1.-smoothstep(.055,.25,footprint*(1.+.18*surge+.48*prism));
  float fine=mix(.5,noise(p*vec2(5.5,9.)+ripple+t),micro);
  float wave=.51*n+.34*ripple+.15*fine;
  float a=p.x*.94+p.y*1.67+t*2.7+n*1.9;
  float b=p.x*2.63-p.y*1.09-t*3.1+ripple*.50;
  float w1=sin(a),w2=sin(b);
  float broad=smoothstep(.12,.86,wave+.07*w1+.03*w2);
  // Shallow sand and reef color only toward the banks, avoiding the central lane.
  float bank=smoothstep(7.,15.,abs(world.x)+n*1.6);
  float shelfNoise=.75*n+.25*ripple;
  vec3 col=mix(deepWater,shallowWater,.18+broad*.34+bank*.41);
  col=mix(col,vec3(.69,.78,.61),bank*smoothstep(.43,.75,shelfNoise)*.25);
  float reef=smoothstep(.58,.78,n*.74+ripple*.26)*bank*(1.-smoothstep(20.,36.,abs(world.x)));
  col=mix(col,vec3(.13,.41,.38),reef*.22);
  // Two directional ripple normals produce moving specular reflections and
  // a shallow-to-deep Fresnel gradient without a render-to-texture pass.
  float c=p.x*5.4+p.y*3.8+t*4.3;
  float amp=.065+.05*wind+.037*waveStrength;
  float swell1=cos(p.x*.31+p.y*.63-uTime*1.72),swell2=cos(p.x*-.72+p.y*.34+uTime*1.13);
  vec2 slope=vec2(.31*swell1-.3312*swell2,.63*swell1+.1564*swell2)*(.030+.065*bank);
  vec3 N=normalize(vec3(amp*(.94*cos(a)+.56*cos(b)+.32*cos(c)*micro)-slope.x,1.,amp*(1.67*cos(a)-.36*cos(b)+.28*cos(c)*micro)-slope.y));
  vec3 V=normalize(cameraPosition-world);
  // Offset the actual underwater shark render by the moving surface normal.
  // Clip-space UV is independent of main renderer pixel ratio.
  if(sharkMaskActive>.5){
   vec2 screen=vClip.xy/vClip.w*.5+.5;
   vec2 refractUV=clamp(screen+N.xz*(.011+.006*waveStrength),vec2(.002),vec2(.998));
   vec4 shark=texture2D(sharkMask,refractUV);
   vec3 underwaterColor=mix(col*.23,shark.rgb,.48)*(1.-.12*turbidity);
   float waterDepthTransmission=shark.a*(.87-.42*turbidity)*(1.-.25*rain)*(.72+.28*max(0.,dot(N,V)));
   col=mix(col,underwaterColor,clamp(waterDepthTransmission,0.,.86));
  }
  vec3 L=normalize(vec3(sunDirection.x,max(.075,sunDirection.y),sunDirection.z));
  vec3 H=normalize(V+L);
  float fresnel=.020+.980*pow(1.-clamp(dot(N,V),0.,1.),5.);
  vec3 R=reflect(-V,N);
  vec3 reflected=mix(horizon,skyTop,smoothstep(.0,.65,R.y));
  // Soft cloud reflection moves with the normal, not painted to world UV.
  float skyCloud=noise(R.xz/(max(.05,R.y)+.27)*3.1+vec2(t*.06,3.8));
  reflected=mix(reflected,mix(vec3(.92,.97,1.),sunTint,sunGlow*.35),smoothstep(.59-.16*cloudCover,.81,skyCloud)*smoothstep(.03,.18,R.y)*.45);
  if(mirrorStrength>.001){
   vec4 m=mirrorMatrix*vec4(world.x,-.055,world.z,1.);
   vec2 mu=m.xy/max(.001,m.w)*.5+.5+N.xz*(.018+.016*waveStrength);
   float edge=smoothstep(.0,.08,min(min(mu.x,1.-mu.x),min(mu.y,1.-mu.y)));
   vec3 realReflection=texture2D(mirrorMap,clamp(mu,vec2(.002),vec2(.998))).rgb;
   reflected=mix(reflected,realReflection,edge*mirrorStrength*.76);
  }
  col=mix(col,reflected,fresnel*(.70+.14*cloudCover)+(.028+.045*mirrorStrength));
  float nh=max(0.,dot(N,H));float spec=(pow(nh,22.)*.28+pow(nh,55.)*.40+pow(nh,138.)*.32*micro)*(.32+.62*ripple)*(1.-.7*cloudCover);
  col+=sunTint*spec*.82;
  // Fine, perspective-filtered elongated glossy ripple lines.
  float streak=.5+.5*sin(p.y*6.7+p.x*1.35+t*3.2+3.8*n);
  float sheen=smoothstep(.86,.99,streak)*micro*(.15+.45*fresnel)*(.3+.7*ripple);
  col=mix(col,glintColor,sheen*.20*(1.-.5*rain));
  col*=1.-.16*cloudCover-.07*rain;
  float caustic=abs(sin(p.x*3.+4.*n)+cos(p.y*4.+3.*ripple));
  float causticAlpha=(1.-smoothstep(.0,.16,caustic))*.21*micro*(1.-smoothstep(15.,70.,-world.z));
  col+=glintColor*causticAlpha*(.78+.48*bank-.25*waveStrength);
  float crest=smoothstep(.75,.94,ripple*.58+fine*.2+.22*(w1*.5+.5));
  float bands=1.-smoothstep(.04,.17,abs(sin(p.y*1.6+p.x*.27+3.*n)));
  col=mix(col,vec3(.91,.99,1.),clamp(crest*.18+bands*crest*foamStrength*(.62+.18*wind)*micro,0.,.58));
  // An elongated soft reflection underneath the sun; never a blinding flat white stripe.
  float refCenter=world.x+world.z*sunDirection.x;
  float ref=exp(-abs(refCenter)*.16)*smoothstep(.38,.82,ripple)*(.14+sunGlow*.41)*(1.-cloudCover*.45);
  // Let the existing near-field ripples break up the reflection.
  float sparkle=sheen*(1.-rain)*micro;
  col=mix(col,sunTint,clamp(ref*(1.+.65*sparkle),0.,.65));
  if(menuNut.z>0.){
   // Quiet circular ripples and broken gold reflections at the actual waterline.
   vec2 local=(world.xz-menuNut.xy)/menuNut.z;
   float r=length(local)+.021*(ripple-.5)+.011*N.x;
   float shade=1.-smoothstep(.26,.64,r);
   col*=1.-.39*shade;
   float shineX=local.x-.086*local.y+.14*N.x+.21*(ripple-.5);
   float trail=exp(-shineX*shineX*6.4)*smoothstep(.04,.44,local.y)*(1.-smoothstep(.49,2.1,local.y));
   col=mix(col,vec3(1.,.61,.083),trail*(.17+.54*smoothstep(.15,.83,ripple+.6*N.z)));
   float rings=pow(.5+.5*cos(r*22.2-uTime*3.4),12.)*smoothstep(.32,.44,r)*(1.-smoothstep(.45,1.52,r));
   float rim=exp(-pow(abs(r-.36)*38.,2.));
   col=mix(col,vec3(.94,1.,.96),(.27+.5*ripple)*(.66*rings+.82*rim));
  }else{
  vec2 v=world.xz-vec2(rider,6.);
  // The wake has a curved bow pressure ridge, two Kelvin-like diverging
  // waves, turbulent central prop wash and lacy foam. The visual hull is .91x.
  float wake=abs(abs(v.x)-(.60+(.46+.09*surge)*v.y+.12*sin(v.y*2.7+t*3.4)));
  float froth=smoothstep(-.8,.7,v.y)*(1.-smoothstep(4.5+surge*2.,9.2+surge*3.4,v.y));
  float foam=exp(-wake*(4.4-.7*surge))+.73*exp(-abs(v.x)*(3.-.65*surge))*step(1.45,v.y)+.32*exp(-abs(v.x)*.9)*crest;
  float outer=abs(abs(v.x)-(.94+.67*v.y+.14*sin(v.y*3.8-t*2.7)));
  foam+=.38*exp(-outer*6.2)*smoothstep(.7,1.9,v.y);
  float bowCurve=abs(v.y+1.85-.40*abs(v.x)*abs(v.x));
  float bowFoam=exp(-bowCurve*7.)*(1.-smoothstep(.25,1.50,abs(v.x)))*smoothstep(.44,.67,ripple+.15*fine);
  float bowShade=exp(-bowCurve*2.7)*(1.-smoothstep(.25,1.55,abs(v.x)));
  float contact=exp(-lift);
  col*=1.-bowShade*.16*contact;
  col=mix(col,vec3(.84,.97,1.),bowFoam*.60*contact);
  col*=1.-.40*exp(-dot(v*vec2(.82,.43),v*vec2(.82,.43))-.75*lift);
  float lace=smoothstep(.32,.68,ripple*.72+fine*.28);
  // Cooler aerated water between the bright, broken crests of the wake.
  float wash=froth*contact*smoothstep(.14,.96,foam+wave-.28);
  vec3 foamTint=mix(vec3(.57,.90,.96),vec3(.98,1.,1.),lace);
  col=mix(col,foamTint,wash*(.60+.40*lace));
  // Reuse the contact, wind and wave terms for backlit spray and wet edges.
  col+=glintColor*(.11*lace+.06*surge)*wash*micro;
  col+=sunTint*.14*crest*bands*micro*(1.-cloudCover);
  if(prism>0. && froth>0.){
   float stripe=abs(v.x)-.27*v.y;
   vec3 tint=.58+.42*cos(6.28318*(stripe*.58+vec3(.0,.67,.33)));
   float trail=1.-smoothstep(.38,1.02,abs(stripe-.68));
   col=mix(col,tint+.1*lace,prism*trail*froth*contact*(.67+.21*lace));
  }
  float age=uTime-landStamp;
  if(age>=0.&&age<1.05){
   vec2 landing=world.xz-vec2(landX,6.+travel-landTravel);
   float dist=length(landing*vec2(1.,.79));
   float r=age*3.35+.47;
   float rd=(dist-r)*5.5,rd2=(dist-r+.28)*7.0;float ring=exp(-rd*rd)+.38*exp(-rd2*rd2);
   col=mix(col,vec3(.90,.99,1.),ring*(1.-age/1.05)*(.45+.40*ripple));
  }
  }
  col=mix(col,farWater,smoothstep(12.,65.,-world.z)*.58);
  // Foam at the shallow shoreline, and rain rings in wet weather.
  float shoreD=(abs(world.x)-12.8-.9*sin(p.y*.35)-n*.9)*1.25;float shore=exp(-shoreD*shoreD);
  col=mix(col,vec3(.88,.96,.94),shore*crest*.32);
  if(rain>.02){
   vec2 rp=p*1.6,cell=floor(rp),local=fract(rp)-.5;
   float ring=abs(length(local)-fract(uTime*.72+hash(cell))*.44);
   col+=vec3(.15,.19,.19)*(1.-smoothstep(.012,.036,ring))*rain*.13;
  }
  col=mix(col,horizon,smoothstep(76.,195.,-world.z)*(1.-.15*rain));
  gl_FragColor=vec4(clamp(col,0.,1.),1.);
 }`;
const skyFragment=`
 uniform vec3 skyTop,horizon,sunDirection,sunTint;uniform float sunGlow,uTime,wind,cloudCover,rain;
 varying vec3 direction;
 ${noiseGLSL}
 void main(){
  vec3 d=normalize(direction);
  vec3 col=mix(horizon,skyTop,smoothstep(-.025,.40,d.y));
  float dh=distance(d,normalize(sunDirection));
  col+=sunTint*exp(-5.*dh)*sunGlow*(1.-cloudCover*.65);
  float disc=1.-smoothstep(.022,.031,dh);
  col=mix(col,vec3(1.,.98,.83),disc*.98*(1.-cloudCover*.8));
  // Large, soft cloud banks with lit edges; the horizon remains clearly visible.
  vec2 uv=d.xz/(max(d.y,.04)+.24)+vec2(uTime*(.008+.017*wind),uTime*.003);
  float a=noise(uv*2.5+vec2(9.,3.));
  float b=noise(uv*5.7+vec2(2.,11.));
  float c=noise(uv*11.4);
  float clouds=smoothstep(.56-.23*cloudCover,.75-.09*cloudCover,a*.68+b*.24+c*.08)*smoothstep(.04,.13,d.y)*(1.-smoothstep(.63,.98,d.y));
  vec3 cloud=mix(mix(vec3(.91,.96,1),vec3(.39,.52,.62),rain*.65+cloudCover*.22),sunTint,sunGlow*.47);
  cloud*=.88+.12*smoothstep(.46,.79,a);
  col=mix(col,cloud,clouds*.91);
  gl_FragColor=vec4(clamp(col,0.,1.),1.);
 }`;

function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return (seed>>>0)/4294967296}}
const rockGeo=new THREE.IcosahedronGeometry(1,1);
const hillGeo=new THREE.SphereGeometry(1,24,16);
function rocky(g,m,x,y,z,sx,sy,sz){const o=addMesh(g,rockGeo,m,x,y,z);o.scale.set(sx,sy,sz);o.rotation.y=x*3;return o}
function land(g,m,x,y,z,sx,sy,sz){const o=addMesh(g,hillGeo,m,x,y,z);o.scale.set(sx,sy,sz);return o}
// Palm geometry uses curved, tapered double-sided leaves, not texture billboards.
function palmTree(g,m,x,z,h,bend,seed){
 const r=rng(seed),pts=[[x,.15,z],[x+bend*.12,h*.31,z+.1],[x+bend*.43,h*.68,z+.24],[x+bend,h,z+.15]];
 for(let i=0;i<3;i++)tapered(g,m.trunk,pts[i],pts[i+1],.25-i*.04,.21-i*.042,10);
 const [cx,cy,cz]=pts[3];
 for(let i=0;i<10;i++){
  const ang=i*Math.PI*2/10+r()*.24,len=h*(.42+r()*.20),spread=.45+r()*.24;
  const pos=[],uv=[],idx=[];
  const point=t=>[len*t,len*(.74*t-1.11*t*t),0];
  function leaf(a,b,c,d){const j=pos.length/3;pos.push(...a,...b,...c,...d);uv.push(0,0,1,0,1,1,0,1);idx.push(j,j+1,j+2,j,j+2,j+3)}
  for(let k=0;k<11;k++){
   const t=.08+k*.079,q=point(t),next=point(t+.073);
   leaf([q[0],q[1],-.032],[next[0],next[1],-.019],[next[0],next[1],.019],[q[0],q[1],.032]);
   const w=spread*Math.pow(Math.sin(Math.PI*t),.78);
   for(const side of [-1,1]){
    const tip=[q[0]+len*.14,q[1]-.23*w,side*w*1.55],base=[q[0],q[1],0],edge=[q[0]+len*.054,q[1]+.028,side*w*.55],edge2=[q[0]+len*.082,q[1]-.08*w,side*w*.47];
    leaf(base,edge,tip,edge2);
   }
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();
  const l=addMesh(g,geo,i%3===0?m.lime:m.leaf,cx,cy,cz);l.rotation.y=ang;
 }
 for(let i=0;i<4;i++)ellipsoid(g,m.trunk,cx+.19*Math.cos(i*1.57),cy-.19,cz+.19*Math.sin(i*1.57),.17,.20,.17);
}
function mangrove(g,m,x,z,h,seed){
 const r=rng(seed);
 for(let i=0;i<5;i++){
  const a=i/5*Math.PI*2,spread=.8+r()*.85;
  const root=[[x+Math.cos(a)*spread,.01,z+Math.sin(a)*spread],[x+Math.cos(a)*.64,.55,z+Math.sin(a)*.64],[x,h*.43,z]];
  tube(g,m.trunk,root,.105,7,5);
 }
 tapered(g,m.trunk,[x,.04,z],[x,h*.86,z],.21,.10,7);
 for(let i=0;i<5;i++){
  const a=i*2.39,rr=.55+r()*.65;
  land(g,i%2?m.lime:m.leaf,x+Math.cos(a)*rr,h*.70+r()*.65,z+Math.sin(a)*rr,1.22+r()*.48,.6+r()*.48,1.08+r()*.55);
 }
}
function makePalette(index){
 return {
  sand:detail(material(index===2?0xa5a583:index===3?0xdcc29b:0xe6d4b0,.96),'sand',.036),
  rock:detail(material(index===2?0x677362:0xb3ada0,.95),'rock',.055),
  trunk:detail(material(index===2?0x695a44:0x8c785f,.89),'bark',.055),
  leaf:material(index===2?0x386443:0x2d7048,.84,0,{side:THREE.DoubleSide}),
  lime:material(index===2?0x728a47:0x6da052,.81,0,{side:THREE.DoubleSide}),
  bush:material(index===2?0x405e3e:0x46724a,.93),
  white:material(0xffeddb,.82),
  pink:material(0xfaa3b0,.85),blue:material(0x9ee0e7,.77),peach:material(0xffdca9,.82),
  windows:material(0x3f7390,.30,.15),
  yellow:material(0xe8c770,.75),wood:detail(material(0xb49874,.88),'wood',.055),reed:material(0x78824b,.92,0,{side:THREE.DoubleSide})
 };
}
function decoBuilding(g,m,x,z,w,h,d,seed){
 const r=rng(seed),facade=[m.white,m.pink,m.blue,m.peach][seed%4];
 block(g,facade,x,h/2,z,w,h,d);
 block(g,m.white,x,h+.19,z,w+.22,.38,d+.23);
 block(g,facade,x,h+.65,z,w*.63,.68,d*.77);
 if(seed%3===0){block(g,m.white,x,h+1.4,z,w*.24,.95,d*.27)}
 for(let k=0;k<Math.floor(h/1.1);k++){
  const y=.75+k*1.05;
  for(let i=0;i<3;i++){
   block(g,m.windows,x+(i-1)*w*.26,y,z+d/2+.025,w*.16,.47,.045);
   block(g,m.windows,x-w/2-.025,y,z+(i-1)*d*.27,.045,.47,d*.16);
  }
  block(g,m.white,x,y-.37,z+d/2+.14,w+.12,.105,.32);
  if(k%2===0)block(g,m.windows,x,y-.14,z+d/2+.31,w*.94,.30,.035);
 }
 if(r()>.65)block(g,m.yellow,x,h*.55,z+d/2+.1,.18,h*.8,.15);
 block(g,m.windows,x,h+.68,z,w*.54,.47,d*.65);block(g,m.white,x,h+.98,z,w*.62,.18,d*.73);
 for(const side of [-1,1])block(g,m.white,x+side*w*.47,h*.50,z+d*.52,.14,h,.11);
}
// Florida details stay on the banks, not in the rideable corridor.
function dock(g,m,side,z){
 const x=-side*5.2;
 block(g,m.wood,x,.27,z,3.8,.18,2.2);
 for(let i=0;i<7;i++)block(g,m.wood,x,.39,z-.93+i*.31,3.8,.10,.26);
 for(const end of [-1,1])for(const sz of [-1,1])tapered(g,m.trunk,[x+end*1.7,-.65,z+sz*.86],[x+end*1.7,.84,z+sz*.86],.12,.10,7);
}
function umbrella(g,m,x,z,color){
 tapered(g,m.wood,[x,.14,z],[x,2.07,z],.05,.04,7);
 const canopy=addMesh(g,new THREE.ConeGeometry(1.02,.48,10),color,x,2.14,z);canopy.rotation.y=.18;
 for(const side of [-1,1])block(g,m.white,x+side*.52,.22,z,.56,.12,1.08).rotation.y=.24;
}
function reeds(g,m,x,z,seed){
 const r=rng(seed),pos=[],idx=[];
 for(let i=0;i<22;i++){
  const dx=(r()-.5)*1.18,dz=(r()-.5)*1.1,h=.46+r()*.90,w=.035+r()*.025,a=r()*6.28,wx=Math.cos(a)*w,wz=Math.sin(a)*w,j=pos.length/3;
  pos.push(x+dx-wx,0,z+dz-wz,x+dx+wx,0,z+dz+wz,x+dx+.20*Math.sin(a),h,z+dz+.23*Math.cos(a));idx.push(j,j+1,j+2)
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();addMesh(g,geo,m.reed);
}
function lighthouse(g,m,x,z){
 tapered(g,m.white,[x,.23,z],[x,5.6,z],.58,.42,12);
 for(const y of [1.6,3.8])tapered(g,m.pink,[x,y,z],[x,y+.44,z],.48,.46,12);
 block(g,m.windows,x,5.68,z,.82,.59,.82);
 addMesh(g,new THREE.ConeGeometry(.68,.58,12),m.rock,x,6.20,z);
}
function coastHut(g,m,x,z,paint){
 const floor=1.02,w=2.7,d=2.2;
 for(const sx of [-1,1])for(const sz of [-1,1])tapered(g,m.wood,[x+sx*1.08,-.3,z+sz*.83],[x+sx*1.08,floor,z+sz*.83],.092,.078,7);
 block(g,m.wood,x,floor,z,w+.32,.14,d+.28);
 block(g,paint,x,1.83,z,w,1.52,d);
 block(g,m.windows,x,2.01,z+d/2+.03,w*.63,.65,.065);
 block(g,m.white,x,1.24,z+d/2+.10,w*.84,.09,.22);
 // A shallow pitched roof, represented by two panels rather than a solid box.
 for(const side of [-1,1]){const roof=block(g,m.white,x+side*.69,2.81,z,1.65,.14,d+.54);roof.rotation.z=-side*.38}
 for(let i=0;i<4;i++)block(g,m.wood,x+.66,.25+i*.18,z+d/2+.26+(3-i)*.20,.95,.12,.27);
}
function boardwalk(g,m,side,z){
 const x=-side*3.2;
 block(g,m.wood,x,.42,z,1.30,.14,6.3);
 for(let i=0;i<5;i++){
  const zz=z-3+i*1.5;
  for(const s of [-1,1]){block(g,m.wood,x+s*.61,.48,zz,.11,.99,.11);block(g,m.wood,x+s*.61,.94,zz,.08,.08,1.5)}
 }
}
function tidalRocks(g,m,side,z,seed){
 const r=rng(seed);
 for(let i=0;i<7;i++){
  const x=-side*(3.0+r()*1.7);
  rocky(g,m.rock,x,.08,z+(i-3)*.51,.44+r()*.48,.30+r()*.43,.36+r()*.35);
 }
}
function coastalVilla(g,m,side,z,variant){
 const x=side*3.1,w=4.2,d=4.4,base=.40;
 const wall=variant%2?m.white:m.peach;
 // Raised limestone terrace, modern glass front and a stepped upper floor.
 block(g,m.rock,x,.20,z,w+1.5,.38,d+1.15);
 block(g,wall,x,base+1.08,z,w,2.16,d);
 block(g,m.white,x,base+2.25,z,w+.45,.20,d+.52);
 block(g,m.windows,x-side*(w*.5+.03),base+1.17,z,.07,1.65,d*.79);
 block(g,m.windows,x,base+1.12,z+d*.50+.03,w*.77,1.52,.07);
 for(let i=0;i<4;i++)block(g,m.white,x,base+1.12,z-d*.34+i*d*.225,w*.98,.045,.055);
 block(g,wall,x+side*.49,base+3.03,z- .37,w*.66,1.52,d*.72);
 block(g,m.white,x+side*.49,base+3.86,z-.37,w*.76,.20,d*.82);
 block(g,m.windows,x-side*.87,base+3.03,z-.37,.065,1.02,d*.59);
 // Waterside balcony, slim railing and tall pergola beams.
 block(g,m.white,x-side*1.35,base+2.27,z,d*.59,.12,d*.88);
 for(let k=0;k<5;k++)block(g,m.white,x-side*2.45,base+2.62,z-d*.42+k*d*.21,.07,.63,.07);
 block(g,m.wood,x-side*2.45,base+2.94,z,.10,.08,d*.89);
 block(g,m.wood,x+side*2.0,base+4.06,z,.09,.13,d*.75);
 for(let k=0;k<5;k++)block(g,m.wood,x+side*.93,base+4.06,z-d*.32+k*d*.16,2.1,.10,.11);
 // Turquoise courtyard pool and bright cabana at the house, not a lane hazard.
 block(g,m.white,x-side*2.25,.25,z+3.30,1.92,.17,2.25);
 block(g,m.blue,x-side*2.25,.349,z+3.30,1.70,.045,2.02);
 for(const dz of [-.54,.54])block(g,m.white,x-side*3.52,.42,z+3.30+dz,1.12,.12,.43);
}
function tropicalPlants(g,m,x,z,seed){
 const r=rng(seed);
 for(let i=0;i<3;i++){
  const xx=x+(r()-.5)*1.1,zz=z+(r()-.5)*1.1;
  for(let k=0;k<6;k++){
   const a=k*Math.PI/3,rr=.36+r()*.16;
   const o=ellipsoid(g,k%2?m.lime:m.leaf,xx+Math.cos(a)*rr,.30+r()*.20,zz+Math.sin(a)*rr,.17,.48,.12);
   o.rotation.z=-Math.cos(a)*.70;o.rotation.x=Math.sin(a)*.70;
  }
  for(let k=0;k<3;k++)ellipsoid(g,m.pink,xx+.16*Math.cos(k*2),.53,zz+.16*Math.sin(k*2),.12,.09,.12);
 }
}
function buildBank(index,side,variant,m){
 const g=new THREE.Group(),r=rng(781+index*71+variant*23+side*7);
 if(index===1&&side===1){
  land(g,m.sand,1,-.38,0,9,1.15,10.5);
  land(g,m.sand,8,-.4,0,8,1.2,10.7);
  for(let j=0;j<2;j++)decoBuilding(g,m,5+j*5.2,-4+j*7.4,4.6+r()*1.4,5.6+r()*6,5.1,variant*7+j);
  for(let j=0;j<2;j++)palmTree(g,m,-2.6+j*2.15,-3.3+j*6.4,4.5+r()*1.3,-.4,variant*21+j+9);
  umbrella(g,m,-4.9,0,variant%2?m.blue:m.pink);umbrella(g,m,-4.0,4.3,m.yellow);
  if(variant===3)coastHut(g,m,-3.3,-4.9,m.peach);if(variant===1)tropicalPlants(g,m,-3.1,4.7,variant+side*2);
 }else if(index===2){
  land(g,m.bush,side*1.5,-.35,0,6.8,.89,10.8);
  land(g,m.sand,side*-.3,-.52,0,5.1,.66,9.3);
  for(let j=0;j<5;j++)mangrove(g,m,side*(-2.6+r()*5),-7+j*3.2,2.4+r()*2,variant*31+j+4);
  if(variant%2===0)palmTree(g,m,side*2,2,6.4,side*.8,variant+92);
  for(let j=0;j<5;j++)reeds(g,m,-side*(4+r()*1.2),-6+j*3,variant*40+j);
  if(variant===3)boardwalk(g,m,side,-.5);
 }else{
  land(g,m.sand,side*1.25,-.53,0,7.7,1.15,10.8);
  land(g,m.sand,side*.5,-.50,2.1,6.1,.90,7.3);
  for(let j=0;j<5;j++){
   const x=side*(.4+r()*3);
   land(g,j%2?m.bush:m.lime,x,.43,-6.5+j*3.2,1.3+r()*1.35,.47+r()*.65,1.2+r()*1.15);
  }
  for(let j=0;j<2;j++)palmTree(g,m,side*(.9+r()*2),-4+j*7,5.4+r()*1.8,side*(.5+r()*.5),variant*19+j+index*50+11);
  for(let j=0;j<5;j++)rocky(g,m.rock,side*(-3.4+r()*1.8),.05,-6+j*2.7,.34+r()*.45,.28+r()*.45,.38+r()*.7);
  if(index===0&&variant===1)dock(g,m,side,2.1);
  if(index===0&&variant===2)coastalVilla(g,m,side,1.5,variant);
  if(index===0&&variant===3)tidalRocks(g,m,side,-2.5,91+side);
  if(index===1&&side===-1&&(variant===1||variant===3))coastalVilla(g,m,side,-1.5,variant);
  if(index===3&&variant===3)tidalRocks(g,m,side,1.8,88+side);
  if(index===1&&side===-1)umbrella(g,m,side*-3.2,0,m.blue);
  if(index===3&&variant===2)lighthouse(g,m,side*2.1,-.8);
  if(index===3&&variant===1)coastalVilla(g,m,side,.5,variant);
  if(variant%2===0)tropicalPlants(g,m,side*(-2.3),-5.0,variant*9+index*11+side);
 }
 return bakeMeshes(g);
}
function horizonGroup(index,side,m){
 const g=new THREE.Group();
 for(let i=0;i<3;i++){
  const x=side*(32+i*15),z=-102-i*24;
  if(index===1&&side===1){
   for(let j=0;j<3;j++)decoBuilding(g,m,x+j*5,z,4.6,9+(j+i)%3*3,5.0,12+i+j);
  }else{
   land(g,index===2?m.bush:m.sand,x,-.45,z,12,1.8,8.5);
   for(let k=0;k<3;k++){
    const xx=x+(k-1)*6;
    if(index===2)mangrove(g,m,xx,z,4,i*6+k+100);
    else palmTree(g,m,xx,z,6+i*.5,side*.8,i*17+k+31);
   }
  }
 }
 return bakeMeshes(g);
}

function distantLayer(index,side,m){
 const g=new THREE.Group(),r=rng(238+index*17+side);
 const silhouette=material(index===3?0x526075:index===2?0x597c68:0x7599a3,.96);
 const haze=material(index===3?0x9a8b8b:index===2?0x8db0a3:0x9bb7be,.98);
 for(let i=0;i<5;i++){
  const x=side*(20+i*10),z=-142-i*7;
  if(index===1){
   // A stepped coastal skyline; separate tall and low towers with sunlit roofs.
   const h=7+r()*19,w=3.0+r()*4.1,d=4+r()*3;
   block(g,silhouette,x,h/2,z,w,h,d);
   block(g,haze,x,h+.34,z,w*.59,.7,d*.75);
   for(let floor=1;floor<h;floor+=2)block(g,haze,x,floor,z+d/2+.025,w*.83,.18,.04);
  }else{
   const width=7+r()*6;
   land(g,haze,x,-.28,z,width,1.5+r()*.6,5.7);
   for(let j=0;j<4;j++)land(g,silhouette,x+(j-1.5)*width*.36,1.1+r()*.45,z+.3,2.3+r()*1.4,1.1+r()*.7,2.5);
  }
 }
 if(index===0){
  // Portion of an overseas causeway set well outside the play lane.
  const x0=side*20,x1=side*60,z=-139,deck=material(0xc5c6b6,.85);
  block(g,deck,(x0+x1)/2,3.8,z,40,.34,2.1);
  for(let i=0;i<7;i++)block(g,silhouette,x0+side*i*6,1.8,z,.47,3.7,1.5);
 }
 const mesh=bakeMeshes(g);mesh.name='distant coastal depth layer';return mesh;
}

export function createCourseEnvironment(scene,sun,fill,hemisphere){
 const values={...uniforms(themes[0]),uTime:{value:0},wind:{value:.18},cloudCover:{value:.12},rain:{value:0}};
 const waterMat=new THREE.ShaderMaterial({uniforms:{...values,prism:{value:0},menuNut:{value:new THREE.Vector3()},travel:{value:0},rider:{value:0},lift:{value:0},surge:{value:0},sharkMask:{value:null},sharkMaskActive:{value:0},mirrorMap:{value:null},mirrorMatrix:{value:new THREE.Matrix4()},mirrorStrength:{value:0},landStamp:{value:-100},landX:{value:0},landTravel:{value:0}},vertexShader:waterVertex,fragmentShader:waterFragment});
 const ocean=new THREE.Mesh(createOceanGeometry(),waterMat);ocean.name='displacedOcean';scene.add(ocean);
 const sky=new THREE.Mesh(new THREE.SphereGeometry(200,36,24),new THREE.ShaderMaterial({
  uniforms:values,side:THREE.BackSide,depthWrite:false,
  vertexShader:'varying vec3 direction;void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:skyFragment
 }));
 sky.renderOrder=-10;scene.add(sky);
 const worlds=[];
 for(let index=0;index<4;index++){
  const root=new THREE.Group(),m=makePalette(index),chunks=[],horizons=[];
  for(const side of [-1,1]){
   const templates=[0,1,2,3].map(v=>buildBank(index,side,v,m));
   for(let i=0;i<8;i++){
    const mesh=templates[(i+(side===1?1:0))%4].clone(true),x=side*(index===2?13.5:index===1&&side===1?20:17.2)+(i%2)*side*1.7;
    mesh.position.set(x,0,-12-i*17-(side===1?7:0));
    root.add(mesh);chunks.push({mesh,side,x,z:-12-i*17-(side===1?7:0)});
   }
   const horizon=horizonGroup(index,side,m);root.add(horizon);horizons.push({mesh:horizon,side});
   const far=distantLayer(index,side,m);root.add(far);horizons.push({mesh:far,side});
  }
  root.visible=false;worlds.push({root,chunks,horizons});
 }
 let current=0,from=0,duration=10,progress=1;
 let weather=weatherAt(1,0);
 const mix=(a,b,f)=>a+(b-a)*f;
 const aKeys=['sky','horizon','deep','shallow','far','glint','sun','sunTint'];
 const uKeys=['skyTop','horizon','deepWater','shallowWater','farWater','glintColor','sunDirection','sunTint'];
 const cA=new THREE.Color(),cB=new THREE.Color();
 function palette(f,elapsed=0){
  const a=themes[from],b=themes[current];
  for(let i=0;i<aKeys.length;i++){const x=a[aKeys[i]],y=b[aKeys[i]];values[uKeys[i]].value.set(mix(x[0],y[0],f),mix(x[1],y[1],f),mix(x[2],y[2],f))}
  for(const [k,p] of [['sunGlow','glow'],['foamStrength','foam'],['waveStrength','waves'],['turbidity','turbidity']])values[k].value=mix(a[p],b[p],f);
  for(const [target,key] of [[scene.fog.color,'fog'],[sun.color,'light'],[hemisphere.color,'amb'],[hemisphere.groundColor,'ground']])target.copy(cA.setHex(a[key])).lerp(cB.setHex(b[key]),f);
  const lightB=cinematicLight(current+1,elapsed,weather);
  const lightA=from===current||f===1?lightB:cinematicLight(from+1,elapsed,weather);
  sun.position.set(...lightA.sun.map((v,i)=>mix(v,lightB.sun[i],f)));
  sun.intensity=mix(lightA.power,lightB.power,f);
  fill.intensity=mix(lightA.fillPower,lightB.fillPower,f);fill.color.copy(cA.setHex(lightA.fill)).lerp(cB.setHex(lightB.fill),f);
  hemisphere.intensity=mix(lightA.ambient,lightB.ambient,f);
  scene.fog.near=mix(lightA.near,lightB.near,f);scene.fog.far=mix(lightA.far,lightB.far,f);
 }
 function place(travel,f){
  for(let i=0;i<worlds.length;i++){
   const w=worlds[i],weight=i===current?(from===current?1:f):i===from?1-f:0;
   // An invisible subtree still costs a full matrix walk in Three.js.
   // Keep both coasts attached for the live crossfade, only one otherwise.
   const show=weight>0.001;
   if(show!==w.root.visible){
    w.root.visible=show;
    if(show)scene.add(w.root);else scene.remove(w.root);
   }
   if(!show)continue;
   const shift=(1-weight)*29;
   for(const c of w.chunks){
    c.mesh.position.x=c.x+c.side*shift;
    // Wrap with positive modulo even after long endless runs.
    c.mesh.position.z=22-(((22-c.z-travel)%136+136)%136);
   }
   for(const h of w.horizons)h.mesh.position.x=h.side*shift*1.8;
  }
 }
 function select(index,immediate=false){
  if(index===current&&!immediate)return;
  from=immediate?index:current;current=index;progress=immediate?1:0;
  if(immediate){weather=weatherAt(index+1,index*60);syncWeather();palette(1,index*60);place(0,1)}
 }
 function syncWeather(){values.wind.value=weather.wind;values.cloudCover.value=weather.cloud;values.rain.value=weather.rain;}
 function update(dt,travel,elapsed=0){
  const target=weatherAt(current+1,elapsed), ease=1-Math.exp(-dt*.5);
  for(const key of ['wind','cloud','rain'])weather[key]+= (target[key]-weather[key])*ease;
  syncWeather();
  progress=Math.min(1,progress+dt/duration);const f=progress*progress*(3-2*progress);
  palette(f,elapsed);place(travel,f);
 }
 select(0,true);
 return {waterMat,ocean,worlds,select,update,get weather(){return weather}};
}
