import {wavesGL,waterGL} from './optics.js';
import {interior} from './hearth.js';
import {homeTree} from './forest.js';
import {valleyVertex,valleyLight} from './valley-light.js';
import {MAX_JOINTS,COAT_VECTORS,COPPER,rgb} from './mesh.js';
import {regions} from './districts.js';
import {MAX_WAVES,FISH} from './water.js';
import {WATER} from './course.js';
import {WAVE_LIFE} from './seasons.js';
// WebGL 2, all textures are local. UV origin is at the top of the file.
export const textures=['./assets/trail.webp','bark.webp','props.webp','./assets/trees.webp',
 'treasures.webp','canopy.webp','./assets/forest.webp','brook.webp','./assets/sammy.jpeg',interior,'./assets/fell-v41.webp','./assets/reviere.webp'];
// Only the valley panorama is used by the open trails. Restore design/waldrand.webp before opening the others.
export const levelTextures=regions[1].open?textures:textures.slice(0,-1);
// Same travelling pulse for the mesh height and per-pixel reflection.
// The front spreads out as it loses energy. Its two smaller trailing
// waves stay behind it even when the current carries the origin away.
const waves=`
uniform vec4 impulses[${2*MAX_WAVES}];
vec3 surfacePulse(vec2 pos,float stream){
 vec3 result=vec3(0.);
 for(int i=0;i<${MAX_WAVES};i++){
   vec4 impact=impulses[2*i];
   if(impact.w<=0.)break;
   vec4 motion=impulses[2*i+1];
   if(motion.w!=stream)continue;
   float t=impact.z;
   vec2 offset=pos-impact.xy-motion.xy*t;
   float radius=length(offset),edge=radius-motion.z;
   float q=(edge-1.54*t)/(.073+.034*t);
   if(q>1.8||q< -8.)continue;
   float decay=impact.w*(1.-smoothstep(.28,${WAVE_LIFE},t))/(1.+1.32*t);
   float envelope=exp(-abs(q)*.24)*(1.-smoothstep(.39,1.8,q))*(1.-smoothstep(6.,8.,-q));
   float angle=q*1.94;
   float power=decay*envelope*smoothstep(.0,.052,t);
   result.xy+=offset/max(.048,radius)*sin(angle)*power*.235;
   result.z+=cos(angle)*power*.043;
 }
 return result;
}`;
// The crowns and the dappled floor share the same moving wind field.
const crownWind=`
float crownGust(vec2 p){
 return sin(.89*time+dot(p,vec2(.31,.22)))+.24*sin(2.38*time+.73*p.y-.28*p.x);
}`;
export const vertex=`#version 300 es
precision highp float;
layout(location=0) in vec3 position;
layout(location=1) in vec4 normal;
layout(location=2) in vec3 color;
layout(location=3) in vec3 uvType;
layout(location=4) in vec4 centreKind;
layout(location=5) in vec4 axisX;
layout(location=6) in vec4 axisY;
layout(location=7) in vec4 axisZ;
layout(location=8) in vec3 pigment;
uniform mat4 vp;
uniform vec4 bones[${4*MAX_JOINTS}],skin[${COAT_VECTORS}];
uniform vec4 roomCrop;
uniform float time;
uniform vec3 eye, hero, portrait;
uniform vec3 joints[9];
uniform vec4 twig,skyState,pressureBoard,furWind;
uniform vec4 valley;
out vec3 P,N,C;
out vec2 uv;
flat out int kind;
${waves}
${wavesGL}
${crownWind}
// The nearest paw presses low blades while the torso parts taller fern
// fronds. Offset the counter-bend along the direction of travel so the
// tips spring back behind the tail without another simulation buffer.
void brushPast(inout vec3 point,inout vec3 axis,float freeTip){
 vec3 d=point-hero+vec3(0.,.21,0.);
 if(freeTip<=0.||dot(d,d)>2.25||skyState.w<=0.)return;
 float nearest=1.;
 vec2 paw=vec2(0.);
 for(int i=5;i<9;i++){
   vec3 off=point-joints[i];
   float r=dot(off,off);
   if(r<nearest){nearest=r;paw=off.xz;}
 }
 float press=1.-smoothstep(.004,.124,nearest);
 float flank=1.-smoothstep(.023,.53,dot(d,d));
 vec2 heading=furWind.xz;
 vec3 behind=d+vec3(heading.x,0.,heading.y)*.71;
 float rebound=(1.-smoothstep(.0,.32,dot(behind,behind)))*(1.-flank);
 vec2 push=(.57*d.xz+.102*heading)*flank+.46*paw*press-.072*heading*rebound;
 float flex=freeTip*(.28+.72*freeTip);
 point.xz+=flex*push;
 point.y-=flex*(.085*flank+.054*press-.026*rebound);
 axis.xz-=.72*flex*push;
}
void main(){
 P=position;N=normal.xyz;C=color;uv=uvType.xy;kind=int(uvType.z+.5);
 if(uvType.z< -1.5){
   // Match mantle()'s CPU baker. Interpolate the two adjacent skin rings
   // before leaning the free end back, preserving the root as Sammy turns.
   mat3 frame=mat3(skin[1].xyz,skin[2].xyz,skin[3].xyz);
   int ring=int(centreKind.x)+4;
   vec3 lo=skin[ring].xyz,hi=skin[ring+1].xyz,q=mix(lo,hi,centreKind.y);
   vec2 radial=centreKind.zw,taper=(lo.yz-hi.yz)*radial;
   float scale=skin[0].w;
   P=skin[0].xyz+scale*(frame*vec3(q.yz*radial+vec2(0.,skin[1].w*axisX.w),q.x));
   N=normalize(frame*vec3(radial,dot(taper,radial)/(hi.x-lo.x)));
   vec3 dir=normalize(frame*vec3(taper-vec2(0.,.016),lo.x-hi.x));
   vec3 across=normalize(cross(dir,N));
   bool middle=uv.y>0.&&uv.y<1.,wide=axisY.y>1.;
   if(uv.y>0.){
     float fan=skin[2].w*(.76+.24*radial.y),wet=skin[3].w;
     float len=axisX.x*scale*(1.+.18*fan-.19*wet);
     float lift=(axisX.z+.07)*(1.-.65*fan-.26*wet)*len;
     if(wide)lift+=.0018*(1.-wet)*(1.-fan)*scale;
     vec3 tip=dir*len+N*lift+across*(len*axisX.y);
     P+=middle?.45*tip+N*(.149-.064*fan-.071*wet)*len:tip;
   }
   P+=across*(axisY.x*scale*position.x*(middle?(wide?.714:.433):1.));
   C=pigment*color.x;kind=18;
   uv.x=axisY.y+.5+position.x*(middle&&wide?.357:.5);
 }else if(uvType.z<-.5){
   mat3 shape=mat3(axisX.xyz,axisY.xyz,axisZ.xyz);
   vec3 radius=vec3(axisX.w,axisY.w,axisZ.w);
   P=centreKind.xyz+shape*(position*radius);
   N=normalize(shape*(normal.xyz/radius));
   C=pigment;kind=int(centreKind.w+.5);
 }else if(kind>=64){
   int b=4*((kind>>6)-1);
   mat3 basis=mat3(bones[b].xyz,bones[b+1].xyz,bones[b+2].xyz);
   P=bones[b+3].xyz+basis*(position*bones[b+3].w);
   N=basis*normal.xyz;
   kind=kind&63;
 }
 if(kind==50){
   gl_Position=vec4(position.xy,portrait.z>=.984?.9999:2.,1.);return;
 }
 if(kind==49)P.y-=.53*(1.-smoothstep(.42,.91,portrait.z));
 if(kind==37||kind==38){
   vec2 xy=kind==37?position.xy*roomCrop.xy+roomCrop.zw:position.xy;
   gl_Position=vec4(xy,.9999,1.);return;
 }
 if(kind==9)P+=eye;
 ${valleyVertex}
 if(kind==57&&skyState.w>0.){
   float phase=3.4*time-dot(uv,vec2(4.,-2.7));
   vec3 touch=surfacePulse(uv,0.);
   P.y+=swell(uv,time,.52+.48*skyState.x).z+clamp(touch.z,-.016,.031);
   P.xz+=vec2(.021*sin(.37*phase),.016*cos(.37*phase));
   N.xz+=swell(uv,time,.52+.48*skyState.x).xy+touch.xy;
 }
 if((kind==8||kind==48)&&skyState.w>0.){
   float fade=smoothstep(.0,.074,min(uv.x,1.-uv.x));
   if(kind==8)fade*=smoothstep(.0,.036,min(uv.y,1.-uv.y));
   vec3 touch=surfacePulse(P.xz,kind==48?1.:0.);
   float heave=kind==48?(.009+.016*color.y)*sin(9.4*(16.*color.x-time)+uv.x*4.):
     swell(P.xz,time,.52+.48*skyState.x).z;
   P.y+=fade*(clamp(touch.z,-.047,.047)+heave);
 }
 float current=sin(1.73*time+dot(P.xz,vec2(.55,.38))-.086*P.y);
 if(normal.w<0.&&skyState.w>0.){
   // A broad gust carries wood and leaves together. Shorter oscillations
   // below affect the leaf blades, not the branch they are attached to.
   float push=crownGust(P.xz);
   float bend=-normal.w*skyState.w*(.77*push+.34*current);
   P+=bend*vec3(.243,-.049*push,.162);
 }
 if(kind==51){
   vec2 offset=eye.xz-P.xz;
   float range=length(offset);
   if(range>36.||range<3.1){gl_Position=vec4(2.,2.,2.,1.);return;}
   vec2 face=offset/max(range,.001);
   float sway=normal.y*normal.y*max(0.,skyState.w);
   P.xz+=normal.x*5.*vec2(-face.y,face.x)+sway*current*vec2(.105,.058);
   N=vec3(face.x,.06,face.y);
 }
 if(kind==46){
   float tether=sin(clamp(uv.y,0.,1.)*3.141593);
   float swing=.017*skyState.w*current+.014*sin(7.*time)*pressureBoard.z;
   P.y+=tether*(-.129+swing);
   P.xz+=tether*vec2(.74,-.98)*swing;
   kind=10;
 }
 if(kind==44){
   // Share the load across one plank. Boards at the previous landing
   // spring back as pressure leaves their centre.
   float edge=1.-smoothstep(.2,2.19,abs(uv.x));
   float nearPad=1.-smoothstep(.14,1.04,distance(P,hero));
   float along=dot(P.xz-pressureBoard.xy,vec2(-.79542,-.60606));
   float spring=pressureBoard.z*(1.-smoothstep(.17,.61,abs(along)));
   P.y-=edge*(.031*nearPad+spring);
 }
 // The leaves outside the round window pivot at their stems. Parallax
 // comes from the actual branches between the sill and the panorama.
 if(kind==32){
   float air=sin(1.76*time+P.z*1.71+P.y*2.);
   P+=uv.y*vec3(.049*air,.023*sin(3.7*time+P.x*6.),.028*air);
 }
 if((kind>=23&&kind<=25)||kind==33){
   float flex=1.-smoothstep(.34,1.08,distance(P,twig.xyz));
   P.y+=flex*twig.w;
   vec3 touch=P-hero;
   P.xz+=(1.-smoothstep(.13,.69,length(touch)))*touch.xz*(kind==25?.41:.049);
   if(kind==25){
     float gust=current+.19*sin(3.77*time+P.z);
     float tremor=sin(4.6*time+P.y*2.7+P.x*3.2);
     P+=uv.y*max(0.,skyState.w)*vec3(.024*gust,.019*gust+.009*tremor,.01*tremor);
   }
 }
 // The last millimetres of every hair move independently of the
 // planted root. Closeups retain the silhouette at both quality levels.
 if(kind==18&&furWind.w>0.){
   float guard=uv.y*uv.y;
   float flutter=.53*current+.65*sin(5.1*time+6.*P.x+2.7*P.z)+.25*sin(11.*time+4.*P.y);
   float ripple=sin(8.9*time+7.*dot(P-hero,furWind.xyz)+3.*P.y);
   vec3 drift=vec3(.0057,.0022,.0038)*max(0.,skyState.w)*flutter;
   vec3 drag=furWind.xyz-.51*N*dot(furWind.xyz,N);
   float buoyancy=uv.x>1.5?.42:.54;
   P+=guard*buoyancy*furWind.w*(drift-(.012+.004*ripple)*drag+.0018*ripple*N);
 }
 if(kind==30){
   brushPast(P,N,clamp(uv.y,0.,1.));
   float air=current+.17*sin(2.12*time+P.z*1.14+P.x*.66);
   P.xz+=max(0.,skyState.w)*uv.y*vec2(.048,.026)*air;
 }
 if(kind==4||kind==21||kind==5){
   float breeze=current;
   float touch=1.-smoothstep(.0,.86,distance(hero,P));
   float weight=kind==4?.37+.92*clamp((.926-uv.y)*2.59,.0,1.):clamp(.05+.92*(1.-uv.y),.1,1.);
   if(kind==4){
     float exposure=smoothstep(4.,16.,P.y);
     breeze+=.31*sin(P.y*.91+P.x*.81-time*2.53);
     breeze+=exposure*.68*crownGust(P.xz);
     P.y+=.029*weight*exposure*skyState.w*breeze;
   }else if(kind==21){
     // Invert the fern atlas coordinates, allowing half-float rounding.
     weight=smoothstep(.002,.995,(1229.-uv.y*1254.)/362.);
     brushPast(P,N,weight);
     touch=0.;
   }
   P.xz+=weight*(vec2(.089,.054)*breeze*skyState.w+touch*(P.xz-hero.xz)*.27);
 }
 gl_Position=vp*vec4(P,1.);
 // Send the cabinet behind the paws as it dissolves. Otherwise old
 // strands of grass would punch holes into the close-up silhouette.
 if(portrait.z>.56&&kind!=49)
   gl_Position.z=mix(gl_Position.z,.99996*gl_Position.w,smoothstep(.56,.933,portrait.z));
 if(skyState.w<0.)gl_Position.xy=gl_Position.xy*roomCrop.xy+gl_Position.w*roomCrop.zw;
}`;
export const fragment=`#version 300 es
precision highp float;
precision highp int;
in vec3 P,N,C;
in vec2 uv;
flat in int kind;
uniform sampler2D dirt,bark,leaves,plants,litter,horizon,forest,brook,sammyMap,hearth,napMap,panorama,edges;
uniform vec4 landscape,workLight,riverView;
uniform vec4 valley;
uniform vec3 eye,hero;
uniform vec4 shadow,gate,twig,skyState,roomCrop,opening,glass;
uniform vec4 stones[5],piers[6],pondLog[5];
uniform vec3 bankOaks[4];
uniform vec4 pondFish[${FISH}];
uniform vec4 reflectedHead;
${waves}
${wavesGL}
uniform vec3 joints[9],skylights[6];
uniform vec3 portrait;
uniform float damp,bodyScale,grotto;
uniform float time;
// World-space anchors are constants for the lifetime of the forest.
// The lantern and the climbing bark therefore need no extra uniforms.
const vec3 houseLamp=vec3(${homeTree.lamp.map(x=>x.toFixed(5)).join(',')});
const vec3 oakFoot=vec3(${homeTree.root.map(x=>x.toFixed(5)).join(',')});
${crownWind}
out vec4 outColor;
float hash(vec2 p){
 vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){
 vec2 a=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);
}
float sq(float a){return a*a;}
// Refract towards a stationary bed. Four staggered candidates cover the
// nearest cobbles, including the shadow cast on the silt between them.
vec3 riverbed(vec3 view,vec2 slope,float depth,float t){
 vec2 point=P.xz-view.xz*depth/(.85+.65*abs(view.y))+slope*depth*.81;
 vec2 cell=mat2(.82,-.57,.57,.82)*point*vec2(4.3,5.6);
 vec2 corner=floor(cell-.5),normal=vec2(0.);
 float best=4.,seed=0.;
 for(int i=0;i<4;i++){
   vec2 id=corner+vec2(i%2,i/2);
   float k=hash(id);
   vec2 d=cell-id-.5-.32*(vec2(k,fract(k*83.37))-.5);
   d.x+=d.y*(k-.5);
   d*=vec2(1.,.86+.44*fract(k*5.31))/(.29+.253*fract(k*7.37));
   float e=dot(d,d);
   if(e<best){best=e;seed=k;normal=d;}
 }
 float detail=noise(point*38.);
 vec3 rock=mix(vec3(.214,.206,.162),vec3(.57,.487,.365),seed);
 rock=mix(rock,vec3(.36,.407,.387),.77*step(.69,fract(seed*3.71)));
 float dome=sqrt(max(0.,1.-best));
 float sunward=clamp(.65*dome+dot(normal,vec2(-.29,.34)),0.,1.);
 rock*=.47+.84*sunward+.24*detail;
 vec3 sand=vec3(.19,.168,.117)*(.57+.57*detail+.32*smoothstep(.72,2.1,best));
 vec3 bed=mix(rock,sand,smoothstep(.78,1.08,best+.16*(detail-.5)));
 vec2 caustic=point*15.+slope*4.;
 float caustics=sin(caustic.x+.85*t+sin(caustic.y*.64-t))+sin(caustic.y+1.23*t+.63*sin(caustic.x*.69));
 float glimmer=(1.-smoothstep(.0,.28,abs(caustics)))*(.23+.53*detail);
 return mix(bed,vec3(.056,.25,.225),.13+.48*depth)*(1.+glimmer);
}
vec3 oakImage(vec3 bank,vec3 ray,float start){
 float d=max(.001,dot(ray.xz,ray.xz));
 for(int i=0;i<2;i++){
   vec3 oak=bankOaks[int(start)+i];
   vec2 delta=oak.xz-P.xz;
   float reach=clamp(dot(delta,ray.xz)/d,0.,18.);
   float h=P.y+reach*ray.y-oak.y;
   float r=mix(.59,.25,smoothstep(.4,12.,h));
   float wear=length(delta-reach*ray.xz);
   float trunk=(1.-smoothstep(r-.09,r+.086,wear))*smoothstep(-.23,.28,h)*(1.-smoothstep(8.,13.,h));
   bank=mix(bank,vec3(.174,.132,.093),.92*trunk);
 }
 return bank;
}
// Preserve the brightness variation of the photo while matching the
// copper fibres of the mapped head and tail to the procedural body.
const vec3 copper=vec3(${rgb(COPPER).map(v=>v.toFixed(7)).join(',')});
vec3 coatColour(vec3 sampleRGB){
 float mask=smoothstep(.15,.32,sampleRGB.r-sampleRGB.g);
 vec3 tone=copper*(sampleRGB.r/copper.r);
 return mix(sampleRGB,tone,.46*mask);
}
// One fine tapered filament per cell in the direction of growth. Offset
// the ends of adjacent fibres, with a bright edge beside a dark root.
// The footprint is measured before fract so close-ups keep the tiny
// gaps and distant coats merge smoothly into their base colour.
float filaments(vec2 p){
 float footprint=fwidth(p.x);
 float visible=1.-smoothstep(.31,1.05,footprint);
 p.y+=hash(vec2(floor(p.x),19.));
 float seed=hash(floor(p));
 vec2 q=fract(p);
 float t=q.y*(1.-q.y)*4.;
 float x=q.x-.5-(seed-.5)*(.29+.29*t);
 float w=.044+.11*(1.-q.y);
 float edge=min(.35,.028+.49*footprint);
 float gold=1.-smoothstep(w-edge,w+edge,abs(x));
 float shade=1.-smoothstep(.12,.39,abs(x+.175));
 return t*visible*((.59+.73*seed)*gold-.51*shade);
}
// Project a tapered, soft segment down the light ray onto the actual
// receiving surface. This works on a vertical trunk as well as a trail.
float penumbra(vec3 a,vec3 b,vec3 light,float width){
 vec3 v=b-a,base=a-P;
 vec3 d=v-light*dot(light,v);
 float t=clamp(-dot(base,d)/max(dot(d,d),.00001),0.,1.);
 vec3 delta=base+t*v;
 float height=dot(light,delta);
 vec3 off=delta-light*height;
 float blur=.037+.114*max(0.,height);
 float radius=bodyScale*width;
 return (1.-smoothstep(sq(max(0.,radius-blur)),sq(radius+blur),dot(off,off)))*
        smoothstep(-.075,.096,height)*(1.-smoothstep(.59,2.52,height));
}
float shadeFromSammy(vec3 light,float key){
 vec3 offset=hero-P;
 if(bodyScale<.01||dot(offset,offset)>12.25)return 1.;
 float contactShadow=max(penumbra(joints[0],joints[1],light,.213),
                penumbra(joints[1],joints[2],light,.156));
 contactShadow=max(contactShadow,max(penumbra(joints[0],joints[3],light,.127),
                   penumbra(joints[3],joints[4],light,.174)));
 float paw2=1.;
 for(int i=5;i<9;++i){
   vec3 d=P-joints[i];paw2=min(paw2,dot(d,d));
 }
 float scale2=bodyScale*bodyScale;
 float foot=1.-smoothstep(.001*scale2,.024*scale2,paw2);
 vec3 hip=P-joints[0],neck=P-joints[1];
 float nearBody=min(dot(hip,hip),dot(neck,neck))/scale2;
 float ambient=1.-smoothstep(.027,.35,nearBody);
 return (1.-.49*key*contactShadow)*(1.-.48*ambient)*(1.-.59*foot);
}
// Measure the footprint of a moving limb along the reflected viewing ray.
float mirrorPart(vec3 ray,vec3 a,vec3 b,float width){
 vec3 d=b-a,h=a-P;
 vec3 axis=d-ray*dot(d,ray);
 vec3 delta=h+d*clamp(-dot(h,axis)/max(.00001,dot(axis,axis)),0.,1.);
 float depth=dot(ray,delta),r=bodyScale*width;
 return (1.-smoothstep(.57*r,r+.031,length(delta-ray*depth)))*smoothstep(0.,.09,depth);
}
float tunnel(vec3 pos){
 return (1.-smoothstep(gate.w-.45,gate.w+.52,length(pos.xz-gate.xz)))*(1.-smoothstep(1.6,2.4,pos.y-gate.y));
}
vec2 treeLine(vec3 d,float horizontal){
 float shift=dot(eye.xz,vec2(-d.z,d.x));
 return vec2(horizontal+.0127*shift,clamp(.476-d.y*1.03-.006*eye.y,.013,.93));
}
vec3 sky(vec3 d){
 // Much slower parallax than the rooted trunks. The small displacement
 // repeats at the seam in the cylindrical horizon, including on return.
 float shift=dot(eye.xz,vec2(-d.z,d.x));
 vec2 q=vec2(uv.x+.0037*shift,clamp(.24-d.y*.86,.005,.97));
 vec3 a=texture(horizon,q).rgb;
 vec3 b=texture(forest,treeLine(d,uv.x)).rgb;
 a=mix(b,a,smoothstep(3.,11.,eye.y));
 // A second layer of shaded forest moves against the far crown line.
 float veil=smoothstep(-.215,.13,d.y)*(1.-smoothstep(.17,.43,d.y));
 vec2 under=vec2(uv.x+.021*shift+.107,clamp(.52-d.y*1.12-.007*eye.y,.06,.91));
 vec3 grove=textureLod(forest,under,1.53).rgb;
 float gaps=smoothstep(.28,.65,grove.g)*veil;
 a=mix(a,grove*vec3(.62,.84,.83),.31*(1.-gaps)*(1.-smoothstep(4.,12.,eye.y)));
 vec3 fog=mix(vec3(.52,.67,.59),vec3(.87,.916,.885),smoothstep(.05,.81,d.y));
 // Fade the last texel row out before it stretches into the sky
 // above the treeline, including on the shaded lower trail.
 vec3 hills=mix(a*vec3(.91,.97,.87),fog,.30+.70*smoothstep(.16,.47,d.y));
 // Horizontal cloud coordinates avoid a visible seam where the camera
 // circles a tree. Keep the low woodland horizon in the shaded valley.
 float opening=smoothstep(8.,12.16,hero.y)*smoothstep(-.076,.086,d.y);
 if(opening<.001&&landscape.w<.001)return hills;
 vec2 layer=d.xz/(.34+max(d.y,0.))+.0015*(skyState.w>0.?time:0.)*vec2(.8,.32);
 float cloud=noise(layer*2.7)*.68+noise(layer*6.8)*.22+noise(layer*17.)*.10;
 vec3 zenith=mix(vec3(.807,.909,.94),vec3(.243,.568,.844),smoothstep(-.04,.63,d.y));
 vec3 skyColour=mix(hills,mix(zenith,vec3(1.,.992,.947),.85*smoothstep(.46,.79,cloud)),opening);
 if(landscape.w<.001)return skyColour;
 // Three continuous ridgelines in viewing direction. Circular noise
 // coordinates keep the view seamless across the full turn at the oak.
 vec2 az=d.xz/max(length(d.xz),.001);
 float rim=.053*noise(az*5.7)+.033*noise(az*17.6)+.012*noise(az*58.);
 float high=.008+rim,mid=.026*noise(az*13.)+.023*noise(az*29.)-.013;
 float low=.031*noise(az*22.)+.017*noise(az*97.)-.068;
 float solar=max(0.,dot(d,normalize(vec3(.308,.152,-.94))));
 float sunlit=pow(solar,48.)*(1.-.86*skyState.x);
 vec3 distanceBlue=mix(vec3(.48,.647,.66),vec3(.785,.825,.784),smoothstep(.0,.075,high-d.y));
 vec3 sunMist=vec3(.98,.751,.402)*sunlit;
 vec3 halo=mix(skyColour,vec3(1.,.884,.623),.73*sunlit)+sunMist*(.158+.29*pow(solar,361.));
 vec3 view=mix(halo,distanceBlue+sunMist*.36,1.-smoothstep(high-.004,high+.004,d.y));
 view=mix(view,mix(vec3(.283,.495,.474),vec3(.632,.755,.658),smoothstep(.0,.059,mid-d.y))+sunMist*.21,
          1.-smoothstep(mid-.003,mid+.003,d.y));
 view=mix(view,mix(vec3(.19,.349,.26),a,smoothstep(.0,.121,low-d.y))+sunMist*.15,
          1.-smoothstep(low-.003,low+.003,d.y));
 return mix(skyColour,view,landscape.w);
}
// Only the cabin pass is defocused. The coat, whiskers and eyes stay
// on the focal plane throughout the change in magnification.
vec3 portraitRoom(vec3 base){
 if(portrait.z<.02)return base;
 vec2 screen=gl_FragCoord.xy*portrait.xy;
 vec2 at=vec2(.324,.702)+screen*vec2(.241,-.58);
 vec3 grove=textureLod(forest,at,4.).rgb;
 vec3 trees=textureLod(forest,at,2.4).rgb;
 float light=smoothstep(.35,1.3,screen.x*.56+screen.y);
 vec3 bg=mix(grove,trees,.44)*vec3(.306,.365,.249)*(.46+.62*light);
 // Low evening light behind the far ear. Keep dark foliage around
 // the silhouette so the fine copper fringe is visible on small screens.
 float opening=1.-smoothstep(.0,.44,length((screen-vec2(1.05,.733))*vec2(.72,1.)));
 bg+=light*light*vec3(.084,.062,.015)+vec3(.414,.289,.121)*opening;
 return mix(base,bg,smoothstep(.12,.98,portrait.z));
}
// Paint onto the cabin wall itself so the depth test puts Sammy in
// front of the glass, including on the way out through the arched door.
vec3 glassWeather(vec3 room,vec2 coord){
 vec2 p=coord*vec2(941.,1672.)-vec2(255.,406.);
 float r=length(p);
 if(r>130.)return room;
 float rain=glass.x,night=glass.y,t=glass.z;
 float bar=min(abs(p.x+4.-.049*p.y),abs(p.y+1.-.042*p.x));
 float pane=smoothstep(5.,8.,bar)*(1.-smoothstep(124.,130.,r));
 vec3 sky=mix(room,vec3(.063,.122,.302),min(.96,.82*night+.19*rain));
 if(rain>.01){
   vec2 streak=(p+vec2(.16*p.y,-t*430.))/vec2(26.,59.);
   vec2 d=fract(streak+vec2(0.,hash(vec2(floor(streak.x),2.))))-.5;
   sky+=vec3(.23,.31,.36)*rain*(1.-smoothstep(.48,1.,length(d*vec2(18.,5.))));
   vec2 cell=(p-vec2(0.,t*5.))/64.;
   vec2 bead=64.*(fract(cell)-.25-.5*vec2(hash(floor(cell)),hash(floor(cell)+7.)));
   sky+=rain*vec3(.5,.62,.7)*(1.-smoothstep(.3,1.8,length(bead+1.)));
   sky*=1.-.28*rain*(1.-smoothstep(1.,3.,length(bead-1.)));
 }
 if(night>.2){
   vec2 stars=p/44.;
   vec2 q=fract(stars)-.16-.68*vec2(hash(floor(stars)),hash(floor(stars)+3.));
   sky+=night*vec3(.94,.88,.62)*(1.-smoothstep(.012,.053,length(q)));
 }
 if(night<.92){
   float crown=noise((p+vec2(6.*sin(t),0.))/17.);
   float rim=smoothstep(96.,121.,r)*(1.-smoothstep(-15.,12.,p.y));
   sky=mix(sky,vec3(.62,.66,.17),rim*smoothstep(.35,.76,crown)*(1.-night));
   float a=mod(t,11.7)/5.2;
   vec2 leaf=p-vec2(-83.+143.*a+33.*sin(10.21*a),-157.+315.*a);
   float b=2.4*sin(a*8.74);
   leaf=mat2(cos(b),-sin(b),sin(b),cos(b))*leaf;
   sky=mix(sky,vec3(.84,.54,.15),glass.w*(1.-night)*(1.-smoothstep(.8,1.,length(leaf/vec2(10.,4.)))));
 }
 return mix(room,sky,pane);
}
${waterGL}
${valleyLight}
// Use the same distant colour at the horizon and on the last row of
// visible geometry. This hides section boundaries as the valley streams.
vec3 valleyDistance(vec2 screen){
 float t=skyState.w>0.?time:0.;
 vec2 point=vec2(.5+landscape.z,.447)+vec2(landscape.y,.84)*(screen-.5);
 point+=riverView.zw;
 vec2 farUV=vec2(.5,.0)+.5*clamp(point,.007,.993);
 vec3 distant=textureLod(panorama,farUV,.74).rgb;
 vec2 nearUV=point*vec2(1.37,1.)+vec2(.16*landscape.z+.018*eye.x,.028*sin(.19*eye.z));
 vec3 woods=textureLod(forest,nearUV,1.27).rgb;
 float clearing=1.-smoothstep(.0,.42,length((point-vec2(.69,.17))*vec2(.78,1.)));
 float cloud=noise(vec2(nearUV.x*8.6-.031*t,nearUV.y*5.7));
 vec3 haze=mix(vec3(.267,.472,.454),vec3(.983,.846,.562),clearing*(.79+.21*cloud));
 float valleyMist=smoothstep(.062,.66,point.y+.068*cloud);
 vec3 scene=mix(woods,haze,.24+.35*valleyMist+.14*skyState.y);
 scene=mix(scene,distant,.23*(1.-smoothstep(.05,.4,abs(point.y-.37))));
 // A second stand of narrower conifers shifts against the distant canopy.
 float flank=smoothstep(.079,.386,abs(point.x-.55));
 vec3 crown=textureLod(horizon,vec2(.062*eye.x+.66*point.x,.13+.78*point.y),1.25).rgb;
 scene=mix(scene,crown*vec3(.74,.866,.78),flank*(.42+.18*cloud));
 float summit=smoothstep(144.,154.,-hero.z);
 vec2 vista=vec2(.5,.396)+vec2(landscape.y,.616)*(screen-.5)+vec2(landscape.z,0.)+riverView.zw;
 vec3 view=textureLod(panorama,vec2(.0,.5)+.5*clamp(vista,.003,.997),.0).rgb;
 scene=mix(scene,view,summit);
 float cave=smoothstep(101.,107.,-hero.z)*(1.-smoothstep(118.,125.,-hero.z));
 vec3 shaft=mix(vec3(.047,.16,.218),vec3(.56,.764,.719),smoothstep(.0,.68,screen.y));
 scene=mix(scene,mix(woods,shaft,.66),cave);
 scene=mix(scene,scene*vec3(.94,.679,.573)+vec3(.148,.072,.118),skyState.z*(1.-cave));
 return scene*mix(vec3(1.),vec3(.69,.78,.85),skyState.x*.7);
}
vec3 valleyFade(vec3 col,float depth){
 float fade=smoothstep(14.4,22.,depth);
 if(fade==0.)return col;
 return mix(col,valleyDistance(vec2(.0,1.)+gl_FragCoord.xy*riverView.xy),fade);
}
void main(){
 if(kind==38){
   vec2 tile=vec2(mod(landscape.x,2.),floor(landscape.x*.5));
   vec2 point=vec2(.5+landscape.z,.447)+vec2(landscape.y,.84)*(uv-.5);
   vec2 sampleAt=.5*(tile+clamp(point,.007,.993));
   vec3 distant=texture(panorama,sampleAt).rgb;
   if(landscape.x==1.){outColor=vec4(valleyDistance(uv),1.);return;}
   outColor=vec4(distant*mix(vec3(1.),vec3(.69,.78,.85),skyState.x*.7),1.);return;
 }
 // Only remove the recessed wood behind the real hinged door. The rim,
 // moving leaf and actual steps stay in the depth buffer throughout.
 if(opening.z!=0.||opening.w!=0.){
   vec2 local=P.xz-opening.xy;
   float z=dot(local,opening.zw),x=dot(local,vec2(opening.w,-opening.z));
   float bore=1.+max(0.,1.15-z)*.64;
   if(z<1.135&&z> -3.2&&length(vec2(x/.587,(P.y-1.474)/.781))<bore)discard;
 }
 if(kind==45){
   vec3 c=glassWeather(texture(hearth,uv).rgb,uv);
   vec2 lamp=(uv-vec2(.676,.213))*vec2(1.,1.78);
   c+=vec3(1.,.51,.12)*(.045+.03*sin(time*2.7))*exp(-45.*dot(lamp,lamp));
   outColor=vec4(c,1.);return;
 }
 if(kind==37){
   vec2 cushion=(uv-vec2(.148,.438))*vec2(12.,28.);
   float hollow=exp(-dot(cushion,cushion))*skyState.y;
   vec3 room=glassWeather(texture(hearth,uv-vec2(0.,.0047*hollow)).rgb,uv)*(1.-.084*hollow);
   vec2 glow=(uv-vec2(.676,.213))*vec2(1.,1.78);
   float night=clamp(-1.-skyState.w,0.,1.);
   room*=mix(vec3(1.),vec3(.56,.51,.55),night);
   room+=vec3(1.,.51,.12)*(.045+.03*sin(time*2.7)+.21*night)*exp(-45.*dot(glow,glow));
   vec2 screen=(P.xy*roomCrop.xy+roomCrop.zw)*vec2(.5,-.5)+.5;
   vec2 shade=(screen-gate.xy)/max(vec2(.001),gate.zw)*vec2(2.74,16.);
   room*=1.-.56*exp(-dot(shade,shade));
   outColor=vec4(room,1.);return;
 }
 vec3 n=normalize(N),v=eye-P;
 float dist=length(v);
 v/=max(dist,.0001);
 // A lower key light at sunset grazes the branches and edges of the fur.
 // Keep the interior's window direction independent of outdoor weather.
 float evening=skyState.w<0.?0.:skyState.z;
 vec3 sun=normalize(vec3(-.44,.78-.44*evening,.47));
 float beam=pow(max(0.,dot(-v,sun)),6.);
 float rain=skyState.x,fog=skyState.y,dusk=skyState.z;
 bool home=skyState.w<0.;
 if(kind==50){outColor=vec4(portraitRoom(vec3(0.)),1.);return;}
 if(kind==49){
   vec3 tint=C;
   float light=.51+.47*max(.0,dot(n,normalize(vec3(.57,.84,.21))));
   if(uv.x>=0.){
     vec2 st=uv+vec2(.017*sin(uv.y*13.),.0);
     vec3 timber=texture(bark,st).rgb;
     float grain=noise(st*vec2(57.,14.));
     float moss=texture(dirt,st*1.7).g;
     float growth=smoothstep(.69,.94,n.y+.29*(grain-.31)+.17*noise(st*22.));
     vec3 wood=timber*vec3(.932,.803,.629)*(.51+.87*grain);
     vec3 velvet=vec3(.34,.389,.072)*(.186+1.23*moss+.37*noise(st*163.));
     tint=mix(wood,velvet,growth);
   }else if(uv.x< -1.5){
     float shine=pow(max(0.,dot(n,normalize(v+vec3(.47,.67,.39)))),18.);
     float grooves=noise(uv*vec2(52.,3.));
     tint=uv.x< -3.5?C*(.5+.95*noise(uv*vec2(21.,8.))):
        C*(.91+.14*grooves)+shine*vec3(.49,.35,.21);
   }
   vec2 front=P.xy-vec2(.209,.218);
   float contact=uv.x< -1.5?0.:1.-smoothstep(.04,.107,length(front));
   float shadow=shadeFromSammy(vec3(.41,.84,.34),.75);
   outColor=vec4(tint*light*shadow*(1.-.49*contact),1.);return;
 }
 if(landscape.x>=0.&&dist>(landscape.x==1.?33.:21.5))discard;
 if(landscape.x>=0.&&(kind<12||kind>18)&&kind!=34&&kind!=35&&kind!=36){
   vec3 ray=normalize(hero-eye);
   if(dot(P-hero,ray)<-.08&&P.y>shadow.y+.13&&length(cross(P-eye,ray))<.99){
     if(landscape.x!=1.)discard;
     // Keep a narrow, feathered sight line through overhangs and the
     // veil. Do not punch holes in the river while Sammy is diving.
     if(kind!=59&&kind!=41&&kind!=1&&kind!=16&&hash(floor(gl_FragCoord.xy))>smoothstep(.56,.99,length(cross(P-eye,ray))))discard;
   }
 }
 if(landscape.x==1.&&(kind==41||kind>=59)){
   float t=skyState.w>0.?time:0.;
   vec3 tint;
   float opacity=1.;
   if(kind==41){
     // The lens passes through the lower veil after the paws. Clear
     // whole falling ribbons through the spray, never a horizontal cut.
     if(abs(P.z+100.)<2.12){
       float threshold=99.79+.31*(noise(vec2(uv.x*56.,.43))-.5);
       if((hero.z+threshold)*(eye.z+threshold)<0.||dist<.84)discard;
     }
     tint=waterfall(t,v,dist);
   }
   else if(kind==59){
     // A projected swimmer mask replaces the old camera-centred disc.
     // Only fragments in front of actual underwater joints transmit colour.
     if(valley.w>.9&&bodyScale>.01&&distance(hero,P)<2.7){
       float trunk=max(mirrorPart(-v,joints[0],joints[1],.203),mirrorPart(-v,joints[1],joints[2],.151));
       float brush=max(mirrorPart(-v,joints[0],joints[3],.125),mirrorPart(-v,joints[3],joints[4],.155));
       opacity=1.-max(trunk,brush)*(.56-.14*riverMotion.w);
     }
     tint=valleyPool(t,v,dist);
   }else if(kind==60){
     tint=crag(n,v,sun,dist);
     float cave=grottoDepth();
     if(cave>0.)tint=mix(tint,tint*vec3(.22,.37,.57)+mineralLight(n)*(.29+.61*tint),cave);
   }else if(kind==61)tint=crystal(v);
   else{
     tint=C;
     if(uv.x>1.5){
       vec2 q=(uv-vec2(2.5,.345))*vec2(3.47,3.05);
       if(dot(q,q)>1.)discard;
       tint*=.81+.19*smoothstep(-.37,.68,q.y);
     }
   }
   tint=mix(tint,vec3(.46,.632,.58),.72*smoothstep(10.,26.,dist)*(1.-grottoDepth()));
   tint=fallMist(tint,v,dist);
   float depth=kind==41||kind==60?length(P.xz-hero.xz):dist;
   outColor=vec4(valleyFade(tint*(1.-.18*rain-.16*dusk),depth),opacity);return;
 }
 if(kind==39||kind==40){
   float powder=noise(P.xz*1.35)+.25*noise(P.xz*46.);
   vec3 snow=C*(.71+.21*powder+.12*abs(n.y));
   float shadeFoot=1.-smoothstep(.13,.72,distance(P.xz,shadow.xz));
   if(kind==40){
     float scratch=noise(P.xz*vec2(3.21,17.14));
     snow=mix(vec3(.32,.54,.73),texture(panorama,vec2(.75,.68)+v.xz*.16).rgb,.29)+.163*scratch;
   }
   outColor=vec4(snow*(1.-.56*shadow.w*shadeFoot),1.);return;
 }
 if(kind==43){
   vec4 specimen=texture(edges,uv);
   if(specimen.a<.45||dist<1.46)discard;
   outColor=vec4(specimen.rgb*C,1.);return;
 }
 if(kind==42){
   float fleck=noise(37.*P.xz);
   outColor=vec4(C*(.72+.21*fleck+.38*max(0.,dot(n,sun)))+pow(max(0.,dot(reflect(-v,n),sun)),22.)*.28,1.);return;
 }
 if(kind==29){
   float flame=skyState.w>0.?time:0.;
   float glow=(.921+.046*sin(2.77*flame)+.018*sin(7.13*flame))*(home?.921+.079*max(0.,dot(n,v)):1.);
   if(home)glow*=1.-.53*clamp(-skyState.w-1.,0.,1.);
   float pane=smoothstep(.03,.91,dot(n,v));
   float stain=.94+.085*noise(uv*vec2(23.,12.));
   outColor=vec4(portraitRoom(C*glow*stain*(.77+.23*pane)+vec3(.14,.084,.026)*pane),1.);return;
 }
 if(kind==9){
   vec3 tint=mix(sky(-v),vec3(.857,.883,.776),.32*fog*(1.-.72*smoothstep(8.,13.,hero.y)))+beam*vec3(.26,.205,.078);
   tint=mix(tint,vec3(.54,.635,.67),.65*rain);
   outColor=vec4(mix(tint,vec3(.72,.493,.422),dusk*.68),1.);return;
 }
 if(kind==27){
   vec3 windowColor=texture(forest,vec2(uv.x,1.-uv.y)).rgb;
   vec3 windowLight=mix(windowColor*1.35+vec3(.18,.16,.09),vec3(.07,.101,.183),max(0.,-skyState.w-1.));
   outColor=vec4(portraitRoom(windowLight*(1.-.77*dusk)),1.);return;
 }
 bool hide=kind==34||kind==35||kind==36;
 bool animal=(kind>=12&&kind<=18&&kind!=16)||hide;
 // The valley bridges and high branches carry the player. Reserve the
 // forest obstruction test for the original course and the home oak.
 // Joinery travels on the pack. It must remain visible when branches
 // between the camera and Sammy are culled.
 // At either hollow, keep the traversable crown under the paws. Once
 // Sammy drops below the lip, clear the view through any bark in front
 // of the lens just as for the walls. Pond logs remain unaffected.
 bool overhead=kind==52&&P.y>shadow.y+.21&&distance(P.xz,gate.xz)<gate.w+3.5;
 bool trunk=kind==2||kind==54||kind==55||overhead;
 if(landscape.x<0.&&!home&&!animal && kind!=14 && kind!=20&&kind!=28&&kind!=47){
   // Above the oak the valley panorama continues beyond the outer edge
   // of the flat woodland floor. Keep the floor for steep downward views.
   if(kind==3&&landscape.w>.95&&P.y< -3.95&&v.y<.71)discard;
   if(gate.w<0.&&gate.w> -1.5&&dist<2.77&&kind!=1&&kind!=16){
     if(workLight.w<=.0||P.y>.48||length(P.xz-workLight.xy)>1.6)discard;
   }
   vec3 line=hero-eye;
   float along=dot(P-hero,normalize(line));
   // A trailing camera can pass inside the right bank oak while joining
   // the water route. Clip the wood behind the subject even at floor level.
   if(gate.w>=0.&&twig.y< -40.&&(kind==26||trunk||kind==10||kind==33||kind==23||kind==24)){
     float center=length(cross(P-eye,normalize(line)));
     // On a side view keep a nearby bole out of the whole vertical
     // column. A spherical cut alone leaves a stump above the lens.
     if((kind==26||trunk||kind==24)&&length(line.xz)>2.24){
       vec2 bearing=normalize(line.xz),rel=P.xz-hero.xz;
       float side=abs(dot(rel,vec2(-bearing.y,bearing.x)));
       if(dot(rel,bearing)<-.29&&side<1.46)discard;
     }
     // Keep overhead limbs from crossing the lens on the approach
     // to a climbing tree. Leave the grounded root and far trunk intact.
     float nearLens=smoothstep(.86,2.77,-along);
     if(along<-.24&&(dist<1.38||center<mix(1.02,.66,smoothstep(-3.,-.3,along))||
         (P.y>shadow.y+.44&&center<1.5*nearLens)))discard;
   }
   // Leave the perch under the hind feet visible, masking only geometry
   // on the camera side of the rider while crossing the canopy.
   if(twig.y>-40.&&(trunk||kind==26||kind==10||kind==11||kind==33||(kind>=23&&kind<=25))){
     float facing=dot(P.xz-hero.xz,line.xz)/max(.001,length(line.xz));
     float offAxis=length(cross(P-eye,normalize(line)));
     // Feather the near bole as the sightline grazes it. Retain the
     // bark under the pads, including when Sammy is upside down.
     vec3 attachment=hero-shadow.xyz;
     float above=dot(P-shadow.xyz,attachment)/max(.01,length(attachment));
     float front=smoothstep(.0,.18,-along)*smoothstep(.012,.085,above);
     if(kind>=23&&kind<=25)front=max(front,smoothstep(.66,1.,-along));
     if(kind==26||trunk||kind==24)
       front=max(front,smoothstep(.16,.42,-facing)*(1.-smoothstep(.0,.35,along)));
     float edge=1.-smoothstep(1.2,1.72,offAxis);
     if(front*edge>fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837)))))discard;
   }
   // Feather foreground leaves into a stipple instead of popping entire
   // cards in and out. A clear central corridor protects the landing.
   // Preserve continuous wood under the paws, even with a steep lens.
   vec3 padAxis=twig.y>-40.?hero-shadow.xyz:vec3(0.,1.,0.);
   bool footing=(kind==23||kind==24)&&dot(P-shadow.xyz,padAxis)<=.09*length(padAxis)&&distance(P,shadow.xyz)<1.02;
   if(!footing&&(kind==4||kind==5||kind==21||kind==23||kind==24||kind==25||kind==30)){
     float radius=length(cross(P-eye,normalize(line)));
     float veil=(1.-smoothstep(.04,.88,along))*(1.-smoothstep(.66,1.28,radius));
     if((kind==21||kind==30||kind==25)&&P.y>shadow.y+.062)
       veil=max(veil,(1.-smoothstep(.0,.32,along))*(1.-smoothstep(.61,1.43,radius)));
     if(kind==4){
       // Expand the opening towards the moving brush instead of
       // removing a whole cluster when the tail sweeps to one side.
       if(twig.y>-40.&&bodyScale>0.&&along<0.){
         vec3 ray=joints[4]-eye;
         float at=clamp(dot(P-eye,ray)/max(.01,dot(ray,ray)),.0,1.);
         radius=min(radius,distance(P,eye+at*ray)+.75);
       }
       veil=max(veil,(1.-smoothstep(.62,1.58,along))*(1.-smoothstep(1.31,2.63,radius)));
     }
     // Keep the bent tips beside the feet readable. Tall foliage in
     // front of the face still fades on the original camera corridor.
     if(kind==21||kind==30){
       float low=1.-smoothstep(.13,.41,P.y-shadow.y);
       veil*=1.-low*(1.-smoothstep(.44,1.03,distance(hero,P)));
     }
     if(veil>.39&&fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))<smoothstep(.39,.61,veil))discard;
   }
   if(twig.y>-40.&&along<-.61&&kind==22)discard;
   if(kind==21&&along<-.83&&dist<length(line)*.45)discard;
   if((trunk||kind==3||kind==7||kind==6||kind==11||kind==10||kind==33)&&dist<length(line)*.71){
     float cut=smoothstep(4.12,4.59,length(line))*(1.-smoothstep(.57,.71,dist/length(line)));
     if(cut>fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837)))))discard;
   }
   float t=dot(P-eye,line)/max(dot(line,line),.001);
   // The water and the stone under Sammy's feet are below the sight
   // line. Dithering them would punch holes in the reflected silhouette.
   bool slopeBehind=kind==1||kind==16||kind==8||(kind==7&&P.y<=shadow.y+.03);
   if(gate.w>=0.&&!slopeBehind&&t>0.&&t<.96&&(kind<22||trunk||kind==33||kind==26&&twig.y< -40.)&&length(line)>2.87&&!(twig.y>-40.&&trunk)){
     float radius=mix(.91,.42,t)+1.08*smoothstep(3.,7.,length(line));
     float k=distance(P,eye+t*line)/radius;
     if(k<1.&&hash(floor(gl_FragCoord.xy))>smoothstep(.55,1.,k))discard;
   }
 }
 float inside=home||landscape.x>=0.?0.:tunnel(P);
 float lambert=max(0.,dot(n,sun));
 vec3 albedo=C;
 float rough=.0;
 if(kind==1||kind==3||kind==16){
   vec2 q=uv;
   if(kind==3)q=vec2(.075+.071*sin(P.x*2.7+noise(P.xz*1.5)*5.),P.z*.4+P.y*.32+.21*noise(P.xz*1.7));
   albedo*=texture(dirt,q).rgb;
   if(kind==1){
     if(landscape.x==1.){
       float edge=min(min(abs(P.z+14.),abs(P.z+34.)),min(abs(P.z+107.),abs(P.z+120.)));
       float wash=1.-smoothstep(.0,.53,edge-.16*noise(6.7*P.xz));
       albedo*=1.-.49*wash;
       albedo+=vec3(.16,.23,.26)*wash*sq(1.-abs(v.y));
     }
     // Unbroken patches of pressed earth, then gritty humus, then moss.
     // World coordinates keep the detail continuous over the fork seam.
     vec2 ground=P.xz+P.y*vec2(.21,-.37);
     float fleck=noise(ground*4.3),loam=noise(ground*1.52);
     // The worn centre winds gently within the collision-free corridor.
     float meander=.046*sin(uv.y*3.1)+.022*sin(uv.y*6.7+.4);
     float wear=abs(uv.x-.5-meander)+.12*(loam-.5)+.079*(fleck-.5);
     float verge=smoothstep(.266,.448,wear);
     float worn=1.-smoothstep(.056,.297,wear);
     float closeUp=1.-smoothstep(3.,11.,dist);
     vec3 dust=texture(dirt,vec2(.32,.0)+mat2(.31,-.27,.23,.39)*ground).rgb;
     float grit=dot(dust,vec3(.39,.48,.13));
     albedo*=mix(vec3(.79,.81,.76),vec3(1.04,1.005,.97),worn);
     albedo*=.67+.209*fleck+.243*loam+closeUp*.39*(grit-.28);
     if(closeUp>0.){
       float grit2=noise(ground*42.);
       float shadowGrain=1.-smoothstep(.09,.39,grit2);
       float fine=1.-smoothstep(.009,.049,length(fwidth(ground)));
       float edge=smoothstep(.57,.84,grit2);
       albedo*=1.+closeUp*fine*(.19*edge-.25*shadowGrain);
       lambert=clamp(lambert+closeUp*fine*(.083*edge-.129*shadowGrain),0.,1.);
     }
     if(verge>.001){
       vec2 soil=mat2(.142,.23,-.074,.34)*ground;
       soil.x=.02+.162*abs(fract(soil.x*4.)-.5)*2.;
       vec3 earth=texture(dirt,soil).rgb;
       albedo=mix(albedo,earth*vec3(.78,.93,.69)*(.71+.48*fleck),verge);
     }
   }
   if(kind==3)albedo*=landscape.x==2.?1.08:1.83;
   rough=.18;
 }else if(kind==56){
   vec2 leaf=uv*2.-1.;
   float u=uv.x,y=leaf.y+.12*sin(7.*u);
   float edge=max(0.,1.-leaf.x*leaf.x)*(.68+.21*cos(24.*u+.6*y)+.21*u);
   float rib=abs(y);
   if(rib>edge&&!(rib<.037&&u<.36))discard;
   float vein=abs(fract(4.*u-.55*rib)-.5);
   float fine=1.-smoothstep(.08,.31,fwidth(u));
   albedo*=.57+.32*noise(P.xz*58.)+.19*y+.16*u;
   albedo+=fine*vec3(.29,.194,.083)*(1.-smoothstep(.015,.048,rib)+.39*(1.-smoothstep(.0,.051,vein)));
   rough=.066;
 }else if(kind==44){
   float id=floor(uv.y+.5),v=uv.y-id;
   vec2 wood=vec2(uv.x,uv.y*3.);
   float grain=noise(wood*vec2(1.3,4.3)+id);
   float thread=v+.012*grain+.008*sin(3.2*uv.x+id);
   float ridge=sin(328.*thread+3.5*grain);
   float knot=abs(length(vec2(uv.x*.44-.78*sin(5.1*id),v+.07*cos(id)))-.047);
   float checks=1.-smoothstep(.001,.007,abs(thread-.12*sin(id*3.1)));
   float crack=checks*smoothstep(1.32,2.12,abs(uv.x)+.33*grain);
   float seam=smoothstep(.136,.194,abs(v));
   vec3 timber=texture(bark,vec2(uv.y*1.6,uv.x*.163)).rgb;
   albedo*=vec3(.69,.466,.268)*(.61+grain*.36+timber.g*.58+.078*ridge);
   albedo*=1.-.52*crack-.35*seam-.36*exp(-knot*135.);
   float moss=smoothstep(1.51,2.36,abs(uv.x)+grain*.29);
   albedo=mix(albedo,vec3(.257,.34,.087)*(.56+.87*grain),moss*.87);
   float nail=length(vec2(abs(uv.x)-1.29,v-.061));
   albedo=mix(albedo,vec3(.15,.095,.051)+.37*smoothstep(.011,.026,nail),1.-smoothstep(.021,.028,nail));
   lambert*=.92+.08*grain;
 }else if(trunk||kind==10||kind==11||kind==23||kind==26||kind==33||kind==47||kind==52||kind==53){
   vec3 b=texture(bark,uv).rgb;
   if(kind==26||kind==23||trunk||kind==52){
     // Long broken furrows, shallow grey ridges. Filter narrow fissures
     // away as distance grows to keep the grain stable on a phone.
     float nearWood=1.-smoothstep(3.,10.,dist);
     vec2 cell=uv*vec2(26.,5.7);
     float vein=noise(cell*.51);
     float groove=noise(cell+vec2(.65*vein,1.24*vein));
     float crack=(1.-smoothstep(.124,.355,groove))*(.36+.64*vein);
     float lit=smoothstep(.57,.84,groove);
     // A lip on just one edge of the furrow faces the sun. Fade at
     // minification to keep the fine fissures quiet as the lens pans.
     float detail=nearWood*(1.-smoothstep(.19,.62,fwidth(cell.x)));
     float lip=smoothstep(.27,.44,groove)*(1.-smoothstep(.44,.55,groove));
     b*=1.+nearWood*(.24*lit-.58*crack+.27*(vein-.5))+.14*detail*lip;
     lambert=clamp(lambert+detail*(.12*lip-.15*crack),0.,1.);
     b=mix(b,vec3(.85,.96,.93)*dot(b,vec3(.34,.55,.11)),.214*nearWood);
   }
   if(kind==54){
     vec2 papery=uv*vec2(8.,39.);
     float chip=noise(papery+vec2(.0,.48*noise(papery*.43)));
     float scar=1.-smoothstep(.15,.32,chip);
     float dark=smoothstep(.62,.85,noise(uv*vec2(8.,5.)))*(.6+.4*chip);
     b=mix(vec3(.89,.875,.803)*(.76+.41*chip),b*.53,max(scar,dark));
     albedo=vec3(1.03,1.04,1.07);
   }
   if(kind==55){
     vec2 face=P.xz+P.y*.32;
     float nap=noise(face*27.);
     float cushion=smoothstep(.48,.75,.32*n.y+.6*noise(face*3.2)+.18*nap);
     b=mix(b*(.72+.35*n.y),vec3(.336,.504,.133)*(.43+.83*nap),cushion);
   }
   if(kind==10){
     float grain=noise(uv*vec2(7.,4.));
     float rings=sin(uv.y*112.+grain*6.+1.8*noise(uv*vec2(16.,13.)));
     float fibre=sin(uv.y*251.+grain*15.+rings*1.24);
     b.g*=.83+.25*grain+.073*fibre*(1.-smoothstep(.002,.021,fwidth(uv.y)));
     b=vec3(.79,.57,.34)*(.69+b.g*.96+rings*.116)*(.84+.16*smoothstep(.02,.23,uv.y));
   }
   if(kind==47){
     // Planed maple. A narrow bright lip separates the three planks.
     float grain=noise(uv*vec2(4.,8.));
     float lines=sin(uv.y*57.+grain*3.75);
     float edge=min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y));
     b=vec3(1.02,1.065,1.15)*(.86+.21*grain+lines*.044);
     b+=.167*(1.-smoothstep(.0,.021,edge));
   }
   if(kind==33||kind==53){
     // End grain. Growth bands meander round old scars, while the
     // splits run radially from the bark towards the heartwood.
     float swell=noise(uv*vec2(4.,2.3)),chip=noise(uv*vec2(83.,19.));
     float ring=uv.y*13.+1.47*swell+.39*noise(uv*vec2(13.,6.))+.16*chip;
     float fine=1.-smoothstep(.2,.82,fwidth(ring));
     float groove=1.-smoothstep(.03,.24,abs(fract(ring)-.5));
     float split=uv.x*9.+.18*noise(uv*vec2(34.,7.))+.05*chip;
     float w=abs(fract(split)-.5);
     float crack=(1.-smoothstep(.002,.046,w))*smoothstep(.08,.57,uv.y-.44*hash(vec2(floor(split),1.)));
     float rind=smoothstep(.71,.91,uv.y+.23*(swell-.47)+.14*(chip-.5));
     float rot=1.-smoothstep(.01,.24,uv.y+.16*(chip-.5));
     vec3 core=mix(vec3(.478,.252,.131),vec3(.923,.703,.422),.36*swell+.37*chip+.29*b.r);
     vec3 edge=mix(b*.82,vec3(.27,.385,.088)*(.54+chip),smoothstep(.39,.69,.66*swell+.34*chip));
     b=mix(core*(1.-.235*fine*groove),edge,rind);
     b*=(1.-.53*rot)*(1.-.76*crack)*(.83+.34*chip);
   }
   if(kind==52||kind==53){
     float wet=1.-smoothstep(-.136,.045,P.y+.03*noise(uv*16.));
     b*=1.-.36*wet;
     b+=vec3(.11,.18,.19)*wet*pow(max(0.,dot(n,normalize(sun+v))),19.);
   }
   if(kind==11){
     float curl=sin(uv.x*21.+uv.y*3.+4.*noise(uv*vec2(1.8,4.7)));
     b=mix(b,vec3(.74,.431,.213)*(.53+b.r+.049*curl),.61);
     float fissure=noise(vec2(uv.x*39.+.84*curl,uv.y*2.3));
     float fibre=noise(uv*vec2(161.,12.)+fissure*.67);
     b*=.48+.38*fibre+.45*smoothstep(.22,.44,fissure);
     float stain=(.42+.58*skyState.x)*smoothstep(.51,.78,noise(uv*vec2(12.,2.8))+.19*fissure);
     float sheen=pow(max(0.,dot(n,normalize(normalize(eye-P)+vec3(.39,.73,-.54)))),19.);
     b=b*(1.-.26*stain)+vec3(.38,.57,.67)*stain*sheen*(.41+fibre);
   }
   if(kind==23||kind==26){
     float slope=smoothstep(.08,.72,n.y);
     float shadeSide=smoothstep(.12,.79,-n.z*.65-n.x*.45)*(1.-smoothstep(6.,15.,P.y));
     float dampSide=noise(P.xz*2.6+P.y*.73);
     float moss=smoothstep(.38,.66,noise(P.xz*4.2+P.y)*.47+noise(P.xz*11.)*.29+.24*dampSide)
       *max(slope,(kind==23?.81:.614)*shadeSide);
     b=mix(b,vec3(.385,.45,.153)*(.46+b.g*1.1),moss*.87);
     if(kind==26&&landscape.x<0.&&dist<9.){
       vec3 oak=P-oakFoot;
       float nearOak=1.-smoothstep(1.7,2.4,length(oak.xz));
       if(nearOak>0.){
         // Twisted plates of old bark. Anchor the grain to the surface
         // rather than to the screen, and fade its finest lips at range.
         float split=uv.x*9.+.27*sin(P.y*2.7+uv.x*6.2831853)+.19*noise(uv*vec2(13.,6.));
         float cut=abs(fract(split)-.5);
         float fissure=1.-smoothstep(.015,.116,cut);
         float lip=smoothstep(.03,.13,cut)*(1.-smoothstep(.13,.21,cut));
         float strength=nearOak*(1.-smoothstep(4.,9.,dist));
         b*=1.+strength*(.21*lip-.49*fissure);
         b+=vec3(.041,.067,.012)*strength*fissure*moss;
         lambert=clamp(lambert+strength*(.094*lip-.16*fissure),0.,1.);
       }
     }
     b*=.79+.62*texture(bark,uv*vec2(3.2,2.)).r;
     float lichens=smoothstep(.57,.74,noise(P.xz*5.+P.y*.87)+.24*(noise(uv*39.)-.56));
     b=mix(b,b*vec3(.84,1.02,.58)+vec3(.07,.1,.036),lichens*.72);
   }
   albedo*=b; rough=kind==47?.081:.22;
 }else if(kind==57){
   vec2 o=P.xz-uv;
   float rib=abs(fract(12.*length(o)+.35*sin(14.*o.y))-.5);
   if(C.g>C.r)albedo*=.73+.19*noise(o*51.)+.19*(1.-smoothstep(.0,.09,rib));
   rough=.26;
 }else if(kind==30){
   albedo*=(.36+.82*sqrt(max(.0,uv.y)))*(.86+.22*(1.-abs(uv.x*2.-1.)));
   lambert=.32+.5*abs(dot(n,sun));
 }else if(kind==31){
   float cells=noise(P.xz*53.+P.y*26.);
   float fibre=noise(P.xy*116.);
   albedo*=.73+.36*cells+.155*fibre;
   albedo+=vec3(.154,.161,.048)*smoothstep(.49,.81,cells)*max(n.y,0.)*fibre;
   lambert=.36+.43*abs(dot(n,sun));
 }else if(kind==24){
   vec2 tuft=P.xz+vec2(.31,-.68)*P.y;
   float spots=noise(tuft*52.);
   float velvet=noise(tuft*119.);
   albedo*=.57+.49*spots+.243*velvet;
   albedo=mix(albedo,vec3(.703,.765,.361),.39*smoothstep(.55,.78,.62*spots+.38*velvet));
   rough=.23;
 }else if(kind==25){
   float vein=1.-smoothstep(.0,.105,uv.x);
   float fold=abs(fract(uv.y*7.31-uv.x*.58)-.5);
   float detail=1.-smoothstep(1.28,4.87,dist);
   albedo*=.93+detail*(.21*vein+.094*(1.-smoothstep(.01,.13,fold)));
   albedo+=vec3(.068,.056,.016)*smoothstep(.58,.98,uv.y);
   lambert=.32+.58*abs(dot(n,sun));
 }else if(kind==51){
   vec4 oak=texture(plants,uv);
   float fade=smoothstep(4.5,9.,dist)*(1.-smoothstep(27.,35.,dist));
   // Thin the outer edge of the crown in the mist. Keep the outlines
   // rooted in world space while passing the last stand.
   if(oak.a*fade<.43)discard;
   if(uv.y<.117){
     float crest=noise(5.3*P.xz)+.46*noise(13.1*P.xz);
     if(uv.y<.046+.036*crest)discard;
   }
   albedo*=oak.rgb*vec3(1.18,1.14,1.27);
   lambert=.32+.27*smoothstep(1.,11.,P.y);
 }else if(kind>=4&&kind<=6||kind==21){
   vec4 sprite;
   if(kind==4)sprite=texture(leaves,uv);
   else if(kind==6)sprite=texture(litter,uv);
   else sprite=texture(plants,uv);
   if(kind==4){
     // Fade oblique clusters before the foliage flattens into a line.
     // A neighbouring fan carries the silhouette from this angle.
     float face=abs(dot(n,v));
     float alpha=smoothstep(.196,.412,face-.158*landscape.w);
     // Narrow the fans continuously around the summit. Their outline
     // follows the leaf texture instead of a screen-space noise mask.
     if(landscape.w>0.){
       float clear=smoothstep(9.42,12.11,P.y)*(1.-smoothstep(8.,16.,dist));
       alpha*=1.-landscape.w*clear;
     }
     if(alpha<.007)discard;
     n=normalize(vec3(.29*n.x,1.,.29*n.z));
     vec2 local=(uv-vec2(.748,.732))*vec2(3.99,5.25);
     if(dot(local,local)>alpha*(.87+.21*noise(uv*86.)))discard;
   }
   if(sprite.a<.43)discard;
   albedo*=sprite.rgb;lambert=.68;
   if(kind==4){
     float top=smoothstep(.09,.89,(.929-uv.y)*2.59);
     float leafLight=noise(P.xz*1.35+P.y*.82);
     // Warm light comes through the thin upper leaves. Keep the
     // understory cool so distant overlapping crowns stay distinct.
     float high=smoothstep(3.2,15.,P.y);
     albedo*=mix(vec3(.84,.966,.926),vec3(1.072,1.04,.932),.68*high+.32*top);
     albedo=mix(albedo,vec3(dot(albedo,vec3(.22,.62,.16))),.136);
     albedo*=mix(vec3(.65,.72,.68),vec3(1.05,1.09,.98),.46*top+.54*leafLight);
     lambert=.36+.39*top+.24*leafLight;
   }
 }else if(kind==7){
   vec3 b=texture(bark,uv).rgb;
   float grain=noise(P.xz*26.+P.y*16.);
   float patina=smoothstep(.5,.71,noise(P.xz*5.+P.y)*.78+.22*grain)*smoothstep(.04,.77,n.y);
   albedo=mix(albedo*(.54+.81*b.g+.16*grain),vec3(.37,.445,.195)*(.64+.62*grain),patina*.84);
   if(grotto*inside>.02){
     vec2 rock=P.xz+P.y*vec2(.73,.38);
     vec3 slate=texture(bark,rock*.54).rgb;
     float fleck=noise(rock*6.)*.56+noise(rock*13.)*.29+grain*.15;
     albedo*=.34+slate*.78+fleck*.7;
     albedo=mix(albedo,vec3(.22,.32,.073)*(.28+fleck),smoothstep(.59,.82,fleck)*.73);
   }
   rough=.22;
 }else if(kind==48){
   // C holds transit time, air entrained below a ledge and local speed.
   // Advect the streaks in time coordinates and leave the bed in place.
   vec2 st=vec2(uv.x*2.6,uv.y);
   float rapid=smoothstep(.79,2.1,2.*C.z);
   float rim=smoothstep(.17,.43,abs(uv.x-.5));
   float clock=skyState.w>0.?time:0.;
   vec2 current=vec2(st.x,16.*C.x-clock-.22*rim);
   // Small rotating pockets below the uneven lips. Foam turns with the
   // water on the bank while the centre of the channel keeps its speed.
   vec2 bend=vec2(abs(st.x-1.3)-.74,fract(st.y*.91)-.5);
   float pocket=(1.-smoothstep(.11,.51,length(bend)))*smoothstep(.04,.56,C.y);
   float swirl=1.86*clock+13.*length(bend)+floor(st.y*.91);
   current+=vec2(cos(swirl)*sign(st.x-1.3),sin(swirl))*.105*pocket;
   float rip=noise(current*vec2(5.,5.2));
   float crest=noise(current*vec2(15.,10.4)+vec2(.15*sin(.7*clock+st.y),rip));
   vec3 pulse=surfacePulse(P.xz,1.);
   float gravel=noise(st*vec2(5.,4.)+.18*vec2(rip,crest)+pulse.xy);
   vec2 slope=(vec2(rip,crest)-.5)*(.13+.21*rapid)+pulse.xy;
   slope+=rainRipples(P.xz,clock,rain,dist);
   vec3 facet=normalize(n+vec3(slope.x,.0,slope.y));
   vec3 reflected=reflect(-v,facet);
   vec3 leaves=canopyMirror(reflected,P,.73*rapid);
   vec3 bed=mix(vec3(.044,.169,.158),vec3(.43,.369,.221),smoothstep(.43,.89,gravel+.23*rim));
   if(dist<12.){
     vec3 pebbles=riverbed(v,slope,.24-.12*rim,skyState.w>0.?time:0.);
     bed=mix(bed,pebbles,(1.-smoothstep(7.,12.,dist))*(.96-.61*rapid));
     leaves=oakImage(leaves,reflected,2.);
   }
   float glaze=.203+.63*reflectance(v,facet);
   vec3 water=mix(bed,mix(leaves,vec3(.52,.77,.84),.37),glaze);
   float eddy=noise(current*vec2(24.,5.)+rip*.59);
   float foam=smoothstep(.72,1.1,.37*rip+.48*crest+.15*rim+.52*C.y+(.12+.26*eddy)*rapid);
   float line=smoothstep(.76,.97,.55*crest+.45*rip);
   if(rapid+C.y>.015){
     // Rivulets split on the lip, then break into small flecks at
     // the base. Transit time keeps their downstream velocity local.
     vec2 run=current+vec2(.031*(crest-.5)+.043*(rip-.5),.022*eddy);
     float streak=noise(run*vec2(42.,6.4));
     float mist=noise(run*vec2(57.,39.)+.64*streak);
     float white=smoothstep(.28,.91,.34*eddy+.53*streak+.39*mist+.24*C.y-.23*rim);
     float breakUp=smoothstep(.0,.77,rapid*.63+C.y);
     float froth=smoothstep(.57,.87,.61*streak+.39*mist+.24*pocket);
     foam=clamp(mix(foam,white,breakUp*.83)*(.62+.37*mist)+.32*froth*breakUp,0.,1.);
     water=mix(water,vec3(.096,.174,.159)+vec3(.12,.21,.23)*crest,.53*breakUp);
     line=.44*line+.33*breakUp*smoothstep(.65,.91,mist*.63+streak*.37);
   }
   albedo=mix(water,vec3(.87,.968,.95),.89*foam)+vec3(.56,.68,.65)*(line+max(0.,pulse.z)*(3.+6.*crest));
   float shadowEdge=smoothstep(.04,.18,min(uv.x,1.-uv.x));
   albedo*=.64+.36*shadowEdge;
   albedo+=sunTrack(reflected,sun,crest,(1.-foam)*shadowEdge);
   lambert=.85;
 }else if(kind==8){
   // Undulating highlights on a slow current. The reflected forest
   // remains anchored to the water when the camera turns on the log.
   float clock=skyState.w>0.?time:0.;
   vec2 flow=P.xz*vec2(1.3,3.8);
   float roll=noise(flow*vec2(1.7,1.43)+vec2(.32,.44)*clock);
   float chop=noise(flow*2.7+vec2(.63,-.69)*clock);
   vec3 pulse=surfacePulse(P.xz,0.);
   vec2 wave=swell(P.xz,clock,.52+.48*rain).xy;
   wave+=(vec2(roll,chop)-.5)*(.033+.041*rain)+pulse.xy;
   wave+=rainRipples(P.xz,clock,rain,dist);
   float bankShade=.74+.26*smoothstep(.001,.117,min(uv.x,1.-uv.x));
   float rimFoam=0.;
   bool brookNear=P.y<-.09&&landscape.x<0.&&dist<13.;
   if(brookNear){
     for(int i=0;i<5;i++){
       vec2 delta=P.xz-stones[i].xy;
       float radius=length(delta);
       float edge=radius-stones[i].z;
       float downstream=dot(delta,vec2(.79542,-.60606));
       float swell=sin((edge-.27*downstream)*18.-clock*2.8+stones[i].w)*exp(-3.1*abs(edge));
       bankShade*=.61+.39*smoothstep(-.036,.32,length(delta+.18*sun.xz)-stones[i].z);
       rimFoam=max(rimFoam,(1.-smoothstep(.0,.109,abs(edge)))*(.19+.67*chop));
       wave+=delta/max(.03,radius)*.03*swell*(1.-smoothstep(8.,13.,dist));
     }
   }
   vec3 facet=normalize(vec3(wave.x,1.,wave.y));
   vec3 refl=reflect(-v,facet);
   vec3 bank=canopyMirror(refl,P,.56*rain);
   if(brookNear){
     bank=oakImage(bank,refl,0.);
     // Four short, tapered segments follow the actual log across the
     // bend. The shadow falls on the channel bed while a separate ray
     // finds the wood reflected on the surface.
     if(distance(P.xz,pondLog[2].xz)<7.1){
       float image=0.,shade=0.;
       for(int i=0;i<4;i++){
         vec3 a=pondLog[i].xyz-P,d=pondLog[i+1].xyz-pondLog[i].xyz;
         vec3 projected=d-refl*dot(d,refl);
         float u=clamp(-dot(a,projected)/max(.001,dot(projected,projected)),0.,1.);
         vec3 wood=a+d*u;
         float radius=mix(pondLog[i].w,pondLog[i+1].w,u);
         float gap=length(wood-refl*max(0.,dot(wood,refl)));
         image=max(image,(1.-smoothstep(radius-.075,radius+.048,gap))*smoothstep(-.22,.11,wood.y));
         vec2 base=a.xz-a.y*sun.xz/sun.y,span=d.xz-d.y*sun.xz/sun.y;
         float k=clamp(-dot(base,span)/max(.001,dot(span,span)),0.,1.);
         shade=max(shade,1.-smoothstep(.19,.62,length(base+k*span)));
       }
       bankShade*=1.-.49*shade;
       bank=mix(bank,vec3(.318,.157,.058)*(.78+.36*chop),image);
     }
   }
   // The same axes, plank pitch and elevation as the overhead crossing.
   float mirror=0.;
   if(brookNear&&length(P.xz)<14.){
     vec2 hit=P.xz+refl.xz*(3.84-P.y)/max(.01,refl.y);
     vec2 wood=mat2(-.79542,.60606,-.60606,-.79542)*hit;
     float deck=(1.-smoothstep(7.84,8.05,abs(wood.x)))*(1.-smoothstep(2.23,2.4,abs(wood.y)));
     float seams=smoothstep(.01,.12,abs(fract(wood.x*2.5+.5)-.5));
     bank=mix(bank,vec3(.29,.156,.072)*(.54+.56*seams+.17*chop),deck*.87);
     for(int i=0;i<6;i++){
       vec2 flowDir=vec2(.79542,-.60606),d=P.xz-piers[i].xy;
       float r=length(d),wake=dot(d,flowDir);
       float eddy=sin((r-.4*wake)*28.-clock*5.+piers[i].w)*exp(-3.41*abs(r-.205));
       float t=clamp(-dot(d,refl.xz)/max(.001,dot(refl.xz,refl.xz)),0.,11.);
       float post=(1.-smoothstep(.13,.24,length(d+refl.xz*t)))*(1.-smoothstep(3.74,4.2,t*refl.y+P.y));
       bank=mix(bank,vec3(.235,.147,.079),.86*post);
       bank+=vec3(.51,.68,.67)*max(0.,eddy);
     }
   }
   if(brookNear&&bodyScale>.01&&distance(hero,P)<3.3){
     float torso=mirrorPart(refl,joints[0],joints[1],.21);
     float head=mirrorPart(refl,joints[1],joints[2],.172);
     float brush=max(mirrorPart(refl,joints[0],joints[3],.146),mirrorPart(refl,joints[3],joints[4],.185));
     float feet=0.;
     for(int i=5;i<9;i++)feet=max(feet,mirrorPart(refl,joints[(i-5)%2],joints[i],.058));
     mirror=max(max(torso,head),max(brush,feet));
     vec3 copper=mix(vec3(.52,.175,.064),vec3(.95,.595,.294),.73*torso+.16*head);
     if(reflectedHead.w>0.){
       // The orientation follows the head, also when the animal turns
       // to lap water. Ripples bend the same ray for eyes, ears and jaw.
       vec3 face=reflectedHead.xyz,side=normalize(cross(face,vec3(0.,1.,0.)));
       vec3 up=cross(side,face),skull=joints[2];
       vec3 nose=skull+.259*face-.052*up;
       float chin=mirrorPart(refl,skull-.079*up,nose-.068*face,.091);
       float ears=0.,eyes=0.;
       for(int i=-1;i<=1;i+=2){
         vec3 eyePos=skull+.143*float(i)*side+.114*face+.043*up;
         eyes=max(eyes,mirrorPart(refl,eyePos,eyePos+.037*face,.034));
         vec3 base=skull+.121*float(i)*side+.087*up;
         vec3 axis=.254*up-.109*face+.043*float(i)*side;
         vec3 span=axis-refl*dot(axis,refl);
         float q=clamp(dot(P-base,span)/max(.0001,dot(span,span)),0.,1.);
         vec3 gap=base+q*axis-P;
         float r=.061*(1.-q*q)+.006;
         float shape=1.-smoothstep(.42*r,r+.031,length(gap-refl*dot(gap,refl)));
         ears=max(ears,shape*smoothstep(.04,.17,dot(gap,refl)));
       }
       float tip=mirrorPart(refl,nose,nose-.026*up,.034);
       float coat=max(ears,max(brush,torso));
       vec3 fur=mix(vec3(.38,.112,.033),vec3(.76,.274,.087),.66*coat+.29*roll);
       fur=mix(mix(fur,vec3(.99,.728,.477),chin),vec3(.131,.052,.025),tip);
       fur=mix(fur,vec3(.107,.047,.021),eyes*.74);
       copper=mix(copper,fur,reflectedHead.w);
       mirror=max(mirror,reflectedHead.w*max(ears,max(chin,tip)));
     }
     bank=mix(bank,copper*(.63+.32*chop),mirror);
   }
   vec2 q=uv+wave*.07;
   vec3 pool=texture(brook,vec2(q.x,.68+.23*sin(q.y*3.1))).rgb;
   pool*=.85+.23*noise(flow*vec2(1.7,3.9)+vec2(.31,-.34)*clock);
   float fresnel=reflectance(v,facet);
   vec3 deep=mix(pool,vec3(.079,.266,.253),.66);
   if(brookNear){
     float depth=.29+.35*smoothstep(.0,.31,min(uv.x,1.-uv.x));
     vec3 clearBed=riverbed(v,wave,depth,skyState.w>0.?time:0.);
     float visible=(1.-smoothstep(6.6,12.6,dist))*(1.-.49*rain)*(.76-.32*fresnel);
     deep=mix(deep,clearBed,visible);
   }
   // Leave the outflow beyond the last stone free of duplicate fish.
   if(brookNear&&dist<11.6&&dot(P.xz-stones[4].xy,vec2(.79542,-.60606))<-.42){
     vec2 water=vec2(1.49,${WATER})+uv*vec2(7.94,16.)+wave*.48;
     for(int i=0;i<${FISH};i++){
       vec2 d=water-pondFish[i].xy;
       if(dot(d,d)>.104)continue;
       float speed=length(pondFish[i].zw);
       vec2 axis=speed>.001?pondFish[i].zw/speed:vec2(0.,1.);
       vec2 f=vec2(dot(d,axis),dot(d,vec2(-axis.y,axis.x)));
       float wag=sin((skyState.w>0.?time*10.:0.)+float(i)+15.*f.x);
       f.y+=(.037+.034*smoothstep(.4,1.7,speed))*wag*smoothstep(.0,.21,-f.x);
       float body=length((f-vec2(.024,0.))*vec2(5.47,15.2));
       float tail=max(abs(f.x+.204)*19.,abs(f.y)*16.+(f.x+.25)*9.);
       float fin=length(vec2((f.x+.033)*17.,(abs(f.y)-.044)*23.));
       float silhouette=1.-smoothstep(.75,1.08,min(body,min(tail,fin)));
       float gleam=(1.-smoothstep(.003,.058,abs(f.y+.012)))*(.77+.21*wag);
       vec3 scales=mix(vec3(.066,.107,.079),i%2==0?vec3(.99,.638,.179):vec3(.67,.84,.708),gleam);
       scales*=.48+.52*smoothstep(.011,.026,length(vec2(f.x-.131,abs(f.y)-.019)));
       float shine=(1.-smoothstep(8.3,11.6,dist))*silhouette;
       deep=mix(deep,scales,shine);
     }
   }
   albedo*=mix(deep*bankShade,bank*vec3(.856,.94,.991),min(.94,.24+.63*fresnel+.39*mirror));
   albedo+=sunTrack(refl,sun,chop,bankShade)+vec3(.317,.425,.43)*rimFoam;
   // Short broken glints along a moving crest. Refraction continues
   // through the darker stretches, including the trailing trough.
   albedo+=vec3(.65,.8,.82)*max(0.,pulse.z)*(1.85+9.1*smoothstep(.32,.83,chop));
   if(reflectedHead.w>0.)albedo+=vec3(.95,.9,.72)*max(0.,pulse.z)*smoothstep(.76,1.,reflectedHead.w)*12.;
   albedo+=vec3(.82,.86,.75)*smoothstep(.75,.95,.6*chop+.4*roll)*(.29+.57*fresnel);
   lambert=.81;
 }else if(hide||kind==17){
   // The reference is sampled in bind-space. Cover the eye socket with
   // nearby brow fur when the moving cornea is hidden by a blink.
   vec2 st=uv;
   if(kind==34){
     vec2 o=(st-vec2(593.,510.))/vec2(77.,60.);
     float d=length(o);
     if(d<1.)st=vec2(593.,510.)+vec2(77.,60.)*o/max(.005,d);
   }
   if(kind==36){
     // The side and back of the brush share a strip of guard hairs.
     float arc=st.x*6.2831853;
     float lay=arc+.36*sin(4.9*st.y)+.11*sin(3.*arc+.8*st.y);
     st=vec2(119.+89.*sin(lay),605.+148.*cos(lay+.62)+54.*sin(4.5*uv.y-1.6));
   }
   vec3 tint=texture(sammyMap,st/1254.).rgb;
   if(kind==34){
     // The pads and lower jaw need clean fur under the moving mouth
     // and whiskers. Use the uninterrupted lower cheek of the texture.
     float pad=smoothstep(508.,602.,st.x)*smoothstep(558.,603.,st.y);
     float padWave=5.1*sin(st.x*.131+st.y*.045)+3.6*sin(st.x*.38+st.y*.16);
     float milk=smoothstep(590.,653.,st.y+.083*(st.x-620.)+padWave);
     vec2 fine=vec2(465.,689.)+vec2(.53,.37)*(st-vec2(523.,566.));
     vec3 cream=texture(sammyMap,fine/1254.).rgb*vec3(.892,1.103,1.29)+vec3(.217,.203,.184);
     float lighter=smoothstep(651.,821.,st.x)*smoothstep(567.,626.,st.y);
     tint=mix(coatColour(tint)*vec3(.944,.941,.982),mix(copper*vec3(.923,.875,.84),
           cream,clamp(milk+.65*lighter,0.,1.)),pad);
     // Direction changes from the crown to the cheekbone. Follow the
     // pad around the eye and sweep outwards below the whiskers.
     float cheek=smoothstep(530.,610.,st.y);
     vec2 crown=vec2(st.x-.48*st.y+.00072*sq(st.x-670.)+1.6*sin(st.x*.067+st.y*.046),st.y);
     vec2 fan=vec2(st.y+.16*st.x+.00094*sq(st.x-560.)+2.6*sin(st.y*.103-.033*st.x),st.x);
     float nap=mix(filaments(crown/vec2(4.1,20.)),filaments(fan/vec2(3.8,26.)),cheek);
     float down=filaments(mix(crown,fan,cheek)/vec2(2.56,16.)+vec2(.43,1.71));
     // Shorter, swept fur above the eyes. Two directions meet softly
     // at the cheekbone without sliding when the jaw opens.
     float faceGrain=mix(texture(napMap,crown/vec2(604.,918.)).r,
                         texture(napMap,fan/vec2(578.,750.)).r,cheek)-.502;
     tint*=1.+faceGrain*(.91-.33*milk*pad);
     tint+=vec3(.112,.097,.079)*nap+vec3(.067,.056,.038)*down;
     // A short, darker underlayer curls under the whisker pads. Bring
     // the fine strands into the cream area right up to the lip.
     float napLight=noise(vec2(.26*fan.x,.051*fan.y))-.5;
     float lipShadow=smoothstep(671.,712.,st.y)*(1.-smoothstep(712.,742.,st.y))*smoothstep(702.,792.,st.x);
     tint*=1.+napLight*.252*pad-.143*lipShadow-.093*smoothstep(718.,781.,st.y);
   }else if(kind==36){
     tint=coatColour(tint);
     // A broad S-shaped parting carries fine strands out to the curl.
     // The seam repeats after a full turn around the tail.
     float swirl=uv.x+.038*sin(6.6*uv.y)+.014*sin(43.9823*uv.x-6.*uv.y+.7*sin(12.*uv.y));
     // Overlap two different scales of lock. Integer turns keep the
     // parting continuous at the UV seam. Mipmaps resolve fine tips
     // into the undercoat under motion and at low render scales.
     float part=texture(napMap,vec2(swirl,-.69*uv.y)).r-.502;
     float strand=texture(napMap,vec2(2.*swirl+.008*sin(12.*uv.y),-1.42*uv.y+.34)).r-.502;
     float ridge=.5+.5*cos(31.41593*swirl+4.*uv.y);
     float fleck=.84*part+.79*strand;
     tint*=.924+.104*ridge+fleck;
     tint+=vec3(.118,.107,.079)*max(0.,fleck)*smoothstep(.09,.91,uv.y);
     // Keep the brush in the same range as the back instead of
     // baking a second patch of direct sunlight into its top edge.
     tint*=1.-.19*smoothstep(.57,.98,tint.r);
   }
   albedo*=tint;
 }else if(kind==12||kind==18){
   // Comb in skin space. Filter the finest streaks as the animal recedes
   // so that pixels on the face do not flicker during a climb.
   if(kind==12){
     // One baked lock field replaces the procedural noise stack.
     // The back is combed towards the tail, the ear towards its crest.
     // Marked mantle UVs use the whole circumference of the hide.
     bool back=uv.x>=1.75&&uv.x<=3.25;
     float h=uv.y,a=6.2831853*uv.x;
     float across=uv.x+.017*sin(2.*a+4.8*h)+.0047*sin(7.*a-6.*h);
     float along=back?h:-h;
     float grain=texture(napMap,vec2(across,along*(back?.96:.63))).r-.502;
     float lock=texture(napMap,vec2(across*2.+.012*sin(a+4.*h),along*1.68+.171)).r-.502;
     float pale=smoothstep(.48,.82,albedo.b);
     float fine=(.86*grain+.59*lock)*(1.-.49*pale);
     albedo*=vec3(.937,.914,.906)+fine;
     albedo+=vec3(.11,.103,.08)*max(0.,fine);
     if(uv.x>3.5){
       // The darker concha and the soft inner edge come from the ear
       // itself. Wrap the reference around the hollow at both scales.
       float a=6.2831853*(uv.x-4.),u=cos(a),h=uv.y;
       float bowl=smoothstep(.19,.71,sin(a))*smoothstep(.069,.26,h)*(1.-smoothstep(.731,.929,h));
       vec2 ear=vec2(444.+63.*u*(.42+.58*sin(h*3.141593)),477.-372.*h);
       vec3 curl=texture(sammyMap,ear/1254.).rgb;
       float inner=filaments(vec2((u+.28*sin(h*4.))*21.,h*7.));
       albedo=mix(albedo,curl*vec3(.926,.933,.969)+vec3(.142,.088,.054)*inner,bowl*.897);
       float rimHair=bowl*smoothstep(.43,.754,abs(u));
       albedo+=vec3(.194,.11,.06)*rimHair;
     }
   }else{
     if(uv.x>1.5){
       // Each tapered ribbon carries several fine, bowed hairs. Below
       // pixel size, merge them into a single, narrower guard hair.
       float x=uv.x-2.5,y=uv.y;
       float footprint=fwidth(x);
       float fine=1.-smoothstep(.055,.185,footprint);
       float q=7.*x+.48*sin(4.1*y+4.*x)+.41*y;
       float lane=floor(q+.5);
       float curve=.15*sin(lane*18.15+4.*y);
       float edge=(.205-.128*y+.035*sin(lane*13.7))*
         (1.-smoothstep(.41,.94,y+.42*abs(x)+.16*sin(8.*lane)));
       float hair=abs(q-lane+curve)-edge;
       float guard=abs(x)-.096*(1.-.71*y);
       if(mix(guard,hair*.143,fine)>=0.)discard;
       albedo*=.965+.119*cos(19.2*lane);
     }
     float fibre=noise(uv*vec2(5.,1.4));
     float glint=smoothstep(.49,.94,uv.y);
     albedo*=.847+.063*uv.y+.126*fibre;
     albedo+=vec3(.012,.008,.003)*glint;
   }
 }else if(kind==15){
   vec2 grainUV=vec2(151.,1040.)+vec2(57.,59.)*abs(fract(uv*vec2(1.7,12.))*2.-1.);
   float leather=texture(sammyMap,grainUV/1254.).r;
   albedo*=(.71+.97*leather)*(.87+.22*noise(uv*vec2(56.,95.)));
   if(uv.y<0.){
     // The satchel flap is the only piece with negative V. Run the
     // stitching around both corners, a little inside the rolled welt.
     float across=min(uv.x,1.-uv.x);
     float edge=min(-uv.y,across);
     float at=across < -uv.y ? uv.y*12. : uv.x*21.;
     float line=(1.-smoothstep(.007,.023,abs(edge-.069)))*
       (1.-smoothstep(.19,.35,abs(fract(at)-.5)));
     albedo=mix(albedo,vec3(.817,.48,.227),line*.67);
   }else if(uv.y>=2.){
     float edge=min(uv.x,1.-uv.x);
     float row=1.-smoothstep(.014,.069,abs(edge-.137));
     float stitch=1.-smoothstep(.254,.43,abs(fract(uv.y*82.)-.5));
     float visible=1.-smoothstep(.037,.24,fwidth(uv.x));
     albedo=mix(albedo,vec3(.836,.525,.253),.81*row*stitch*visible);
   }
 }
 vec2 projected=P.xz-P.y*sun.xz/sun.y;
 float breeze=max(.0,skyState.w);
 float swaying=breeze*.168*crownGust(projected);
 float canopy=noise(projected*.52+vec2(swaying,.27*swaying));
 // Shared sun projection keeps patches aligned across bark, moss and
 // passing fur. Fade fine shadows in the distance to avoid shimmer.
 float fineShadow=1.-smoothstep(4.,15.,dist);
 float lace=noise(projected*8.23-2.*swaying);
 float sunspot=smoothstep(.316,.749,canopy*.58+.26*noise(projected*2.7+swaying)+.16*mix(canopy,lace,fineShadow));
 float opening=noise(projected*.108+vec2(.93,4.62));
 float grove=(1.-rain)*(1.-inside)*(1.-smoothstep(4.,12.,P.y));
 if(!home&&landscape.x<0.)sunspot=mix(sunspot,smoothstep(.12,.83,sunspot+.44*(opening-.52)),.73*grove);
 sunspot=mix(sunspot,.53+.47*sunspot,smoothstep(10.,17.,P.y));
 // Slivers of sunlight pass through the board gaps onto the lower path.
 if(!home&&landscape.x<0.&&P.y<3.96&&length(P.xz)<10.){
   vec2 local=mat2(-.79542,.60606,-.60606,-.79542)*(P.xz+(4.-P.y)*vec2(.10,.12));
   float roof=(1.-smoothstep(2.12,2.49,abs(local.y)))*(1.-smoothstep(7.86,8.07,abs(local.x)));
   float slit=1.-smoothstep(.012,.061,abs(fract(local.x*2.5+.5)-.5)*.4);
   sunspot*=1.-roof*(.89-.81*slit);
 }
 float skyLight=.785+.215*n.y;
 float key=(.22+.78*sunspot)*(1.-inside*.85)*(1.-rain*.75);
 vec3 lighting=skyLight*vec3(.592,.694,.744)+lambert*key*vec3(1.068,.94,.694);
 // Warm patches on the misty path, cooler diffuse reflected light in
 // the shade. Use the same canopy projection as the moving leaves.
 if(!home){
   float dawn=fog*(1.-rain)*(1.-inside);
   lighting+=dawn*(vec3(.114,.064,.007)*sunspot+vec3(.008,.025,.054)*(1.-sunspot));
   // Warm clearings against cool, shaded hollows. Retain the contrast
   // of the trail in rain and under the arch of a hollow log.
   float sunPatch=(1.-rain)*(1.-inside)*(1.-smoothstep(8.,17.,P.y));
   lighting*=mix(vec3(1.),mix(vec3(.733,.82,.872),vec3(1.117,1.08,1.013),sunspot),sunPatch);
   if(landscape.x<0.)lighting*=1.+.32*grove*(opening-.52);
   lighting+=vec3(.149,.061,.012)*evening*key*lambert;
 }
 if(kind==4)lighting+=vec3(.234,.227,.162)*key*(.26+beam)*smoothstep(.72,.93,1.6-uv.y);
 if(kind==1||kind==3||kind==7||trunk||kind==26||kind==52)
   lighting*=.87+.185*sunspot+.068*smoothstep(2.,11.,P.y);
 if(kind==5||kind==21||kind==25||kind==30)
   lighting+=vec3(.32,.36,.15)*key*(.26+.74*pow(max(0.,dot(-v,sun)),2.));
 if(landscape.x>=0.&&(kind==1||kind==3||kind==10||kind==26)){
   float shadeFoot=1.-smoothstep(.07,.67,distance(P.xz,shadow.xz));
   lighting*=1.-.56*shadow.w*shadeFoot;
 }
 lighting*=1.-inside*.35;
 lighting+=mix(vec3(.23,.097,.022),vec3(.048,.08,.105),grotto)*inside*(.55+.45*sin(P.y*.9+P.z));
 float rim=pow(max(0.,1.-abs(dot(n,v))),2.8);
 bool pelage=hide||kind==12||kind==18;
 vec3 result=albedo*lighting;
 if(animal){
   result=albedo*(vec3(.51,.48,.46)+(.34+.17*key)*(.5+.5*n.y)+lambert*vec3(.46,.395,.26));
   result*=1.-inside*.22;
   if(hide){
     // The reference has warm, diffuse light. Keep the fine variation,
     // then modulate it by the light falling on the animated surface.
     float fill=.789+.14*n.y+.226*lambert+.074*key;
     float backlight=pow(max(0.,dot(n,normalize(vec3(-.84,.56,-.48)))),2.);
     result=albedo*(fill-.21*inside)*(1.-.221*damp);
     result+=vec3(.536,.279,.082)*rim*(.32+backlight)*(.42+.68*key);
     result+=vec3(.16,.088,.037)*backlight*(.42+.66*key);
   }
   float lightEdge=(.38+key)*(.71+.29*n.y);
   if(kind==12||kind==18){
     // Low-contrast highlights across the coat and golden light along
     // the grazing edge of individual guard hairs.
     float sheen=pow(max(0.,dot(n,normalize(sun+v))),9.);
     float wrap=.5+.5*dot(n,sun);
     float fill=.82+.135*n.y+.195*lambert+.061*key;
     result=mix(result,albedo*(fill-.21*inside),.51);
     result*=mix(vec3(1.),vec3(.93,.862,.84),smoothstep(.15,.43,albedo.r-albedo.b));
     // Water darkens the roots and concentrates highlights at the tips.
     float moisture=damp*(.67+.33*max(0.,n.y));
     float bead=pow(max(0.,dot(n,normalize(sun+v))),38.);
     result=result*(1.-.22*moisture)+vec3(.19,.21,.23)*bead*moisture;
     // Warm backscatter in the soft tips, darker at the hair roots.
     if(kind==18){
       result*=.83+.189*uv.y;
       result+=vec3(.183,.092,.02)*rim*key*uv.y*wrap*(1.-.78*moisture);
     }
     else result+=vec3(.039,.028,.018)*rim*smoothstep(.1,.76,wrap);
     // Copper guard hairs reflect a narrower strip than the pale chest.
     float undercoat=smoothstep(.03,.31,albedo.r-albedo.b);
     float velvet=pow(max(0.,1.-abs(dot(n,v))),4.8);
     result+=vec3(.098,.086,.061)*sheen*(.39+key);
     result+=vec3(.079,.067,.053)*velvet*undercoat*(.34+.66*wrap);
     result=mix(result,vec3(dot(result,vec3(.26,.64,.10))),undercoat*.058);
     float translucence=pow(max(0.,dot(-v,sun)),2.);
     result+=vec3(.222,.129,.048)*rim*lightEdge*(.49+translucence);
     if(!home){
       float soft=rim*wrap*key*(1.-inside);
       result+=vec3(.24,.113,.029)*soft*(.62+evening);
       result+=vec3(.098,.115,.134)*sheen*rain*(1.-inside);
     }
     if(kind==18){
       // A broad glint at the ends of the guard hairs shifts as the head
       // turns. Fade at distance to keep the fine tips stable in motion.
       float line=dot(n,normalize(sun+v));
       float reflection=1.-smoothstep(.02,.31,abs(line-.47));
       float silk=smoothstep(.22,.96,uv.y)*(1.-smoothstep(3.,7.4,dist));
       result*=.936+.039*uv.y;
       result+=vec3(.082,.061,.041)*reflection*silk*lightEdge;
       float warm=(.47+translucence)*(.62+key)*(1.-.7*moisture)*(1.-.6*inside);
       result+=vec3(.111,.083,.045)*silk*rim*warm;
       result+=vec3(.056,.031,.011)*silk*wrap*(1.-inside);
       float glancing=smoothstep(.33,.96,1.-abs(dot(n,v)));
       float glimmer=.5+.5*dot(n,normalize(vec3(.71,.55,-.41)));
       result+=vec3(.105,.081,.043)*silk*glancing*glimmer*(.41+.6*key)*(1.-moisture);
     }
   }
   if(kind==13||kind==17||kind==15){
     float spec=pow(max(0.,dot(n,normalize(sun+v))),kind==15?16.:45.);
     result+=spec*(kind==15?.16:.49);
     if(kind==17){
       vec3 reflected=reflect(-v,n);
       vec3 grove=texture(forest,clamp(vec2(.5,.46)+reflected.xy*vec2(.42,-.45),.02,.98)).rgb;
       float shine=smoothstep(-.02,.37,reflected.y);
       float varnish=smoothstep(.03,.52,1.-dot(n,v));
       // A dark pupil under the sky reflection and a narrow amber iris.
       float lens=length((uv-vec2(609.,507.))/vec2(42.,43.));
       float pupil=1.-smoothstep(.54,.82,lens);
       result=albedo*(.85-.15*inside-.44*pupil)+grove*(shine*.106+.021*varnish)*(1.-inside*.74)+spec*.055+rim*vec3(.034,.024,.016);
       float catchLight=pow(max(0.,dot(reflected,normalize(vec3(-.32,.56,.73)))),124.);
       float fleck=pow(max(0.,dot(reflected,normalize(vec3(.21,.41,.89)))),212.);
       result+=vec3(.91,.97,1.)*(.34*catchLight+.145*fleck)*(1.-inside*.74);
       float ring=length((uv-vec2(614.,507.))/vec2(41.,42.));
       float iris=smoothstep(.36,.64,ring)*(1.-smoothstep(.81,1.06,ring));
       float amber=iris*smoothstep(491.,535.,uv.y)*smoothstep(.064,.31,albedo.r);
       float spokes=sin(43.*atan(uv.y-508.,uv.x-602.)+length(uv-vec2(602.,508.))*.17);
       result+=vec3(.158,.079,.023)*amber*(1.-shine)*(.87+.31*spokes);
       // A broad sky reflection in the upper iris, plus a tiny
       // point of window light. Both disappear behind a closing lid.
       vec2 glimmer=(uv-vec2(607.,489.))/vec2(3.4,2.9);
       result+=vec3(.94,.99,1.)*exp(-dot(glimmer,glimmer))*(1.-inside*.85);
       float glint=exp(-dot(uv-vec2(591.,496.),uv-vec2(591.,496.))*.117);
       result+=vec3(.34,.415,.494)*glint*(1.-inside*.76);
     }
   }
 }else{
   result*=shadeFromSammy(sun,key);
   if(kind==22){
     float spec=pow(max(0.,dot(n,normalize(sun+v))),18.);
     result=albedo*(.72+.35*n.y+.3*lambert)+rim*.23+spec*.74;
   }
 }
 if(pelage&&bodyScale>.01){
   // Contact and reflected light at the collar and under the jaw
   // use the actual shoulder and skull in the current pose.
   vec3 toHead=(P-joints[2])/bodyScale;
   vec3 toChest=(P-joints[1])/bodyScale;
   float collar=(1.-smoothstep(.165,.348,length(toHead)))*
                (1.-smoothstep(.13,.317,length(toChest)));
   float facing=clamp(.24-dot(toHead,n)*4.,0.,1.);
   result*=1.-.29*collar*(.67+.33*facing);
   // Muted chestnut in the undercoat, honey on the exposed tips.
   // Protect the ivory bib and leather from the warm colour correction.
   float russet=smoothstep(.15,.43,albedo.r-albedo.b);
   float dark=1.-smoothstep(-.64,.73,n.y);
   result*=mix(vec3(1.),vec3(.943,.982,1.04)*(1.-.122*dark),russet);
   if(kind==18){
     // Compress only the hottest glints so a single crossing fibre
     // does not become a white pixel as it moves over dark bark.
     float peak=max(0.,result.r-.76);
     result*=1.-.331*peak/(.39+peak);
   }
   if(damp>.001){
     // The film between damp fibres closes the gaps in the undercoat.
     // Use skin coordinates for the rivulets. Only the reflection moves
     // relative to the fur when Sammy turns his head or takes a stroke.
     vec2 lay=kind==34||kind==35?uv/vec2(16.,44.):uv*vec2(32.,5.);
     if(kind==36)lay=vec2(37.*uv.x+1.31*sin(6.6*uv.y),6.*uv.y);
     float clump=noise(lay);
     float sheen=pow(max(0.,dot(n,normalize(sun+v))),23.);
     float pool=smoothstep(.35,.76,clump);
     float strand=kind==18?uv.y:clamp(.27+.91*pool,0.,1.);
     float catchSky=pow(clamp(.43+.57*reflect(-v,n).y,0.,1.),5.);
     float coverage=damp*(.67+.33*pool);
     result*=1.-coverage*(kind==18?.42:.296);
     result+=vec3(.67,.84,.9)*coverage*strand*
       (.18*sheen+.132*catchSky+.121*rim)*(1.-.61*inside);
   }
 }
 if(kind==14)result=albedo;
 if(kind==19)result=albedo*(.84+.29*lambert);
 if(kind==32)result=albedo*(1.16+.38*lambert);
 result*=1.+rough*(noise(uv*230.)-.5);
 if(home){
   float warmth=1.-smoothstep(.03,1.49,distance(P,vec3(.57,.31,.72)));
   vec3 glow=vec3(1.,.51,.173)*warmth*(.166+.026*sin(time*2.7));
   float wake=-skyState.w-1.;
   // Bounce light off the sill. The right-hand lamp and the woodland
   // through the window have different colour temperatures.
   vec3 toward=vec3(.672,1.755,-.397)-P;
   float lamp=1./(1.+6.75*dot(toward,toward));
   float window=1.-smoothstep(.12,1.,length((P.xy-vec2(-.21,1.57))+.2*vec2(1.,3.4)*(P.z+1.23)));
   float side=max(0.,dot(n,normalize(vec3(-.69,.67,-.51))));
   vec3 windowRim=vec3(.308,.276,.179)*rim*side;
   if(animal){
     result*=vec3(.95,.938,.876)+.082*warmth;
     result+=windowRim+glow*.35;
     if(hide||kind==17){
       result+=vec3(.51,.28,.114)*rim*side;
       result*=kind==17?vec3(.98,1.,1.1):vec3(1.,1.024,1.08);
     }
   }else{
     float edge=1.-smoothstep(.61,1.99,abs(P.x));
     float floorLight=1.-smoothstep(.65,1.98,P.z);
     result*=vec3(.723,.734,.71)*(.52+.48*edge)*(.55+.45*floorLight);
     result+=glow*.68;
     result+=vec3(.104,.126,.087)*window*max(.18,side);
   }
   result+=lamp*vec3(.88,.464,.121)*(.88+.051*sin(time*2.77));
   result+=vec3(.141,.138,.083)*window*(.19+.44*side)*(1.-wake);
   // A dim moving patch cast by the round window falls across the bed.
   if(!animal&&P.y<.58){
     vec2 pool=P.xz-vec2(.118,-.09);
     float sunlit=(1.-smoothstep(.13,.74,length(pool)))*max(0.,n.y);
     float leaves=noise(5.2*pool+vec2(.09*sin(time*1.75),.03*cos(time*2.7)));
     result+=vec3(.264,.209,.093)*sunlit*(.24+.76*leaves)*(1.-wake);
   }
   if(kind==11)result*=.72+.28*smoothstep(.35,2.15,P.y);
   if(kind==12||kind==18)result*=vec3(.983,.985,1.01);
   if(kind==14)result=albedo;
   result=mix(result,result*vec3(.65,.55,.55)+glow*.86+vec3(.079,.039,.012)*rim,wake);
   // Window light follows the shelf edge. For a close-up, shade the
   // wall behind the plinth independently from the displayed object.
   float spot=1.-smoothstep(.19,.62,length(P.xy-vec2(-.21,1.57)+vec2(-.16,.54)*(P.z+1.23)));
   result+=vec3(.192,.137,.063)*spot*(1.-wake)*(.72+.28*n.y);
   if(dusk>.12&&dusk<.49){
     // The portrait is lit from the little window, with a much softer
     // bounce on the face. Keep the dark pupil and the whiskers legible.
     float pool=1.-smoothstep(.42,1.76,length((P-hero)*vec3(.69,.86,1.)));
     if(animal){
       float edge=pow(1.-clamp(abs(dot(n,v)),0.,1.),2.)*max(0.,dot(n,normalize(vec3(-.69,.67,-.51))));
       result=(result-glow*.27)*vec3(.979,.953,.929)+albedo*vec3(.046,.068,.084);
       result+=edge*vec3(.27,.196,.083);
       if(pelage){
         float gold=pow(max(0.,dot(n,normalize(vec3(.64,.62,-.54)))),2.);
         result=(result-.048)*vec3(1.015,.973,.927);
         result+=vec3(.348,.239,.133)*gold*(.26+.89*rim);
         // A warm band of grazing light on the outside of the ears
         // and on the long hairs of the tail, away from the muzzle.
         float fuzz=kind==18?.58+.42*uv.y:kind==12?.58:.31;
         float above=smoothstep(.03,.78,n.y+.31*n.x);
         float fringe=smoothstep(.42,.93,1.-abs(dot(n,v)));
         result+=vec3(.334,.224,.117)*above*fringe*fuzz;
         float guard=kind==18?smoothstep(.09,.89,uv.y):.0;
         float shine=smoothstep(-.2,.88,n.x+.54*n.y);
         result+=vec3(.157,.114,.066)*guard*shine*(.22+.78*fringe);
         // Light through the two outer layers of the coat, also on the
         // far side of the brush where a single hard rim would clip.
         float down=1.-smoothstep(-.23,.74,-n.y);
         float mantle=smoothstep(.13,.96,1.-abs(dot(n,v)));
         result+=vec3(.36,.262,.137)*down*mantle*(.21+.41*guard);
         result+=vec3(.081,.061,.038)*guard*smoothstep(.17,.95,n.y);
         result*=mix(vec3(1.),vec3(.976,.901,.87),smoothstep(.15,.43,albedo.r-albedo.b)*(1.-fringe));
         result*=1.-.119*(1.-smoothstep(-.49,.62,n.x+.38*n.y))*(1.-rim);
       }
       if(kind==17)result=mix(result,albedo,.19);
       if(kind==15)result*=vec3(.773,.713,.656);
     }else{
       result*=mix(vec3(.4,.45,.48),vec3(.81,.8,.69),pool);
     }
     vec3 peak=max(result-.77,vec3(0.));result-=peak*peak/(.215+peak);
   }
   if(dusk>.5){
     float lit=smoothstep(.57,.74,P.z);
     result*=mix(vec3(.39,.397,.355),vec3(.895,.969,1.029),lit);
     result+=lit*rim*vec3(.13,.11,.08);
     vec3 peak=max(result-.805,vec3(0.));result-=peak*peak/(.21+peak);
   }
   vec3 hot=max(result-.805,vec3(0.));result-=hot*hot/(.193+hot);
   outColor=vec4(portraitRoom(result),1.);return;
 }
 if(gate.w<0.){
   vec3 lamp=gate.xyz+vec3(1.23,.264,-.36);
   float falloff=1./(1.+8.*dot(P-lamp,P-lamp));
   float spill=1.-smoothstep(.17,1.36,distance(P,gate.xyz));
   result+=vec3(.84,.376,.064)*falloff*(.86+.044*sin(time*2.7));
   result+=vec3(.72,.283,.048)*spill*(animal?.26:.367);
 }
 if(inside>.01&&gate.w>0.){
   // Intersect a slanting cone with the view segment ending at the
   // nearest visible surface. An animal crossing a ray occludes it.
   vec3 tint=mix(vec3(.99,.74,.34),vec3(.39,.75,.91),grotto);
   vec2 slope=vec2(.31,-.23);
   vec2 ray=v.xz+v.y*slope;
   float denom=max(.003,dot(ray,ray));
   for(int i=0;i<3;i++){
     vec3 toHole=skylights[i+(grotto>.5?3:0)]-P;
     vec2 offset=toHole.xz+toHole.y*slope;
     float at=clamp(dot(offset,ray)/denom,0.,dist);
     vec2 gap=offset-at*ray;
     float fall=toHole.y-at*v.y;
     float radius=.047+.084*max(0.,fall);
     float shaft=1.-smoothstep(.004,radius,length(gap));
     float spot=1.-smoothstep(.007,radius,length(offset));
     float intensity=(.79+.15*sin(time*1.9+float(i)*3.))*(1.-rain*.61);
     result+=inside*intensity*tint*(.19*shaft*step(-.046,fall)+.43*spot);
   }
 }
 if(kind==28){outColor=vec4(C,1.);return;}
 float haze=1.-exp(-(.00179+.0031*rain+.0021*fog)*sq(max(0.,dist-4.1)));
 if(kind==1||kind==7||kind==23||kind==3){
   float wet=max(rain,grotto*inside)*smoothstep(.35,.76,noise(P.xz*1.6));
   result=result*(1.-.25*wet)+vec3(.28,.39,.5)*wet*pow(1.-abs(dot(v,n)),2.);
   if(rain>.09&&kind==1&&inside<.01&&dist<11.&&n.y>.95){
     // The outline stays fixed to the floor even as the lens turns.
     float hollow=noise(P.xz*1.36)+.18*noise(P.xz*5.);
     float pool=smoothstep(.818,.882,hollow)*smoothstep(.09,.72,rain)
       *(1.-smoothstep(.15,.37,abs(uv.x-.5)))*(1.-smoothstep(8.,11.,dist));
     if(pool>0.){
       float clock=skyState.w>0.?time:0.;
       vec2 drops=rainRipples(P.xz,clock,rain,dist);
       vec3 surface=normalize(vec3(drops.x,1.,drops.y));
       vec3 ray=reflect(-v,surface);
       vec3 skyLight=canopyMirror(ray,P,1.);
       if(distance(hero,P)<1.9&&bodyScale>.01){
         vec4 wetFur=bodyMirror(ray);
         skyLight=mix(skyLight,wetFur.rgb,wetFur.a);
       }
       vec3 puddle=result*.49+skyLight*(.27+.54*reflectance(v,surface));
       result=mix(result,puddle+.84*length(drops)+sunTrack(ray,sun,wet,.39),pool);
     }
   }
   if(inside>0.&&grotto>0.&&kind==1){
     // Puddles follow the stone bed, only the glints travel downstream.
     float pool=smoothstep(.42,.71,noise(2.4*P.xz)+.21*noise(P.xz*9.));
     float ripple=noise(P.xz*vec2(13.,26.)+(skyState.w>0.?time:0.)*vec2(.67,.42));
     float sheen=pow(max(0.,1.-abs(v.y)),2.)*smoothstep(.38,.89,ripple);
     vec3 stone=vec3(.124,.171,.159)*(.52+.33*noise(P.xz*18.));
     result=mix(result,stone+vec3(.53,.69,.74)*(.031+sheen*.64),inside*pool*.75);
   }
 }
 vec3 mist=mix(vec3(.336,.491,.451),vec3(.91,.827,.594),beam*.88);
 mist=mix(mist,vec3(.74,.837,.858),.72*smoothstep(9.,16.,hero.y)*smoothstep(.0,.56,-v.y));
 mist=mix(mist,vec3(.847,.91,.816),.37*fog);
 mist=mix(mist,vec3(.56,.673,.7),.68*rain);
 result+=vec3(.08,.067,.018)*beam*min(1.,dist*.15);
 // Density rises in cool hollows, leaving silhouettes in the canopy.
 float lowMist=1.-smoothstep(1.25,8.,P.y);
 haze*=.69+.238*lowMist;
 float hollow=lowMist*smoothstep(7.,19.,dist)*(1.-inside);
 mist=mix(mist,vec3(.57,.663,.596),hollow*.37*(1.-rain));
 haze+=(1.-haze)*hollow*(.168+.13*fog);
 if(kind==51)haze=max(haze,.187+.24*smoothstep(8.,24.,dist));
 // Cool sheltered hollows, then warmer crowns and pale distant air.
 // Keep contrast in middle-distance trunks even on a misty morning.
 float farStand=smoothstep(14.,33.,dist);
 haze=mix(haze,1.,farStand*.48);
 mist+=farStand*vec3(.055,.078,.073);
 // Let the last row of trees merge with the same horizon as the gaps
 // between the trunks. A separate mip keeps those leaves soft in motion.
 if(farStand>0.&&landscape.x<0.&&!home&&hero.y<11.&&abs(v.y)<.64){
   vec2 atlas=treeLine(-v,atan(-v.z,-v.x)*.95492966);
   vec3 distanceWood=textureLod(forest,atlas,2.1+1.12*farStand).rgb;
   float valley=(1.-smoothstep(4.,11.,hero.y))*(1.-smoothstep(.21,.64,abs(v.y)));
   mist=mix(mist,distanceWood*vec3(.91,.97,.87),valley*farStand*(.56-.21*fog-.16*rain));
 }
 // Retain distinct leaf silhouettes on the skyline.
 haze*=1.-.29*smoothstep(10.,15.,hero.y)*smoothstep(.0,.49,-v.y);
 result=mix(result,mist,min(.957,haze));
 // Fine shafts of warm skylight, strongest through the far canopy.
 float shafts=smoothstep(.42,.85,noise(projected*.29+.48*swaying));
 float through=(1.-inside)*smoothstep(1.5,12.,dist)*(1.-.94*rain);
 float rays=smoothstep(.42,.88,noise(projected*vec2(.97,.37)+swaying));
 result+=vec3(.129,.123,.085)*(shafts+rays*(.49+.46*fog))*through*(1.-.5*haze)*(.79+.61*beam);
 if(through>.0&&dist>3.&&(landscape.x<0.||landscape.x==1.)&&!home&&!animal){
   // Two layers of backlit mist. Each projected patch stops at the
   // nearest surface. The narrow beams move with their canopy gaps.
   vec2 source=eye.xz-eye.y*sun.xz/sun.y;
   vec2 ray=(projected-source)/dist;
   vec2 nearLight=source+ray*5.7,farLight=source+ray*10.6;
   // Moving leaves cast two depths of shafts. Sample the wind at each
   // canopy gap so an intervening trunk cuts off the ray at its surface.
   vec2 gaps=vec2(swaying,.27*swaying);
   if(landscape.x<0.){
     nearLight-=vec2(.24,.16)*breeze*crownGust(nearLight);
     farLight-=vec2(.24,.16)*breeze*crownGust(farLight);
     gaps=vec2(0.);
   }
   float bands=smoothstep(.35,.77,noise(nearLight*.52+gaps));
   float glade=smoothstep(.32,.78,noise(farLight*.52+gaps));
   float a=dot(nearLight+gaps,vec2(-3.17,2.38));
   float b=dot(farLight+gaps,vec2(-1.48,2.07));
   float streak=smoothstep(.19,.97,cos(a))*(.64+.36*sin(3.21*a));
   float veil=smoothstep(.04,1.,sin(b))*(.78+.22*cos(3.76*b));
   float nearRay=bands*(.18+.82*streak)*smoothstep(4.5,7.8,dist);
   float farRay=glade*(.26+.74*veil)*smoothstep(8.7,13.4,dist);
   float glow=(nearRay+.81*farRay)*(.91+.76*fog+.6*beam);
   if(landscape.x<0.){
     // Split the broad band into a warm edge and two narrower streaks.
     // Crossing the leafy crown dims the shafts in the open sky above.
     float slit=smoothstep(.57,.98,cos(1.84*a+.91*b));
     float fan=slit*bands*(.41+.59*glade)*smoothstep(3.,8.7,dist);
     glow=(glow+.41*fan*(.68+beam+.55*fog))*(1.-smoothstep(8.,16.,P.y));
   }
   glow*=(1.-inside)*(1.-.94*rain)*(1.-.62*dusk)*(1.-smoothstep(11.,18.,hero.y));
   float lowMist=(1.-smoothstep(.35,2.7,P.y-shadow.y))*smoothstep(5.,17.,dist);
   result=mix(result,vec3(.812,.812,.598),lowMist*(.057+.143*fog)*(.31+.69*glade)*(1.-rain));
   // Soft roll-off keeps texture visible behind overlapping shafts.
   float luminous=max(result.r,max(result.g,result.b));
   float rolloff=1./(1.+.83*max(.0,luminous-.34)+.48*glow);
   result+=vec3(.29,.241,.124)*glow*rolloff;
 }
 result*=mix(vec3(1.),vec3(.74,.866,.91),rain*(1.-.82*inside));
 result=mix(result,result*vec3(.81,.573,.546)+vec3(.11,.076,.136)*(.46+haze)+
          vec3(.24,.135,.04)*shafts*through,dusk*(animal?.58:1.));
 // Keep the feet and the shelf grounded in the oak clearing. Light
 // falls off behind the two paws during the close-up.
 if(kind==1&&workLight.z>0.){
   vec2 v=abs(P.xz-workLight.xy);
   float shade=1.-smoothstep(.02,.34,length(max(v-vec2(.21,.35),vec2(0.))));
   result*=1.-.54*workLight.z*shade;
 }
 if(workLight.w>0.){
   float fill=workLight.w;
   if(animal){
     result+=fill*(vec3(.028,.026,.017)+vec3(.13,.092,.03)*rim)*albedo;
   }else if(kind==47){
     result=mix(result,albedo*(.78+.22*n.y+.136*lambert)*vec3(1.,1.036,1.006),.58*fill);
   }else{
     float range=length(P.xz-workLight.xy);
     float shade=smoothstep(.9,4.6,range);
     float glade=smoothstep(.43,.88,noise(projected*vec2(.8,.21)+swaying));
     result*=mix(vec3(1.),vec3(.54,.629,.476)+.182*glade,shade*fill);
     result+=vec3(.21,.165,.084)*glade*shade*fill*(1.-rain);
   }
 }
 if(landscape.x==1.){
   float cave=grottoDepth();
   float wet=clamp(valley.w,0.,1.);
   if(cave>0.){
     vec3 cool=result*(animal?vec3(.87,.968,1.012):vec3(.34,.638,.74));
     vec3 reflected=mineralLight(n);
     // Grazing light picks up wet strands. Keep a warm copper centre
     // and leave dark eyes and the nose out of the rim treatment.
     float strength=pelage?.14+(.46+.49*damp)*rim+.16*max(0.,-n.y):(animal?.098:.38);
     result=mix(result,cool+reflected*strength,cave);
   }
   if(animal&&wet>0.)result=mix(result,result*vec3(.56,.94,1.04)+vec3(.044,.145,.164),wet*(1.-smoothstep(-.19,-.021,P.y)));
   result=fallMist(result,v,dist);
   if(kind==1||kind==10)result=mix(result,mist,.51*smoothstep(12.,21.,dist));
 }
 if(landscape.x<0.&&!home&&abs(hero.x-oakFoot.x)<15.){
   vec3 lightDir=houseLamp-P;
   float d2=dot(lightDir,lightDir);
   if(d2<5.4){
     float diffuse=max(0.,dot(n,lightDir)*inversesqrt(.031+d2));
     float flicker=skyState.w>0.?.95+.05*sin(2.77*time):.95;
     float warmth=(.54+.7*dusk+.36*rain)*flicker*(1.-smoothstep(.23,5.4,d2));
     result+=vec3(.96,.46,.095)*(.14+.86*diffuse)*warmth*(.28+albedo)/(.67+1.6*d2);
   }
 }
 // A gentle toe in the shadows and a roll-off on hot highlights.
 result=1.054*result-.026;
 vec3 hot=max(vec3(0.),result-.79);
 result-=hot*hot/(.24+hot);
 if(kind==58)result=mix(vec3(.29,.284,.164),C*(1.12-.46*rain),smoothstep(.07,.82,sunspot));
 if(kind==14)result=albedo*(1.+grotto*inside*(.095*sin(1.86*time+dot(P.xz,vec2(.53,.69)))-.033));
 if(landscape.x==1.&&!animal)result=valleyFade(result,length(P.xz-hero.xz));
 outColor=vec4(result,1.);
}`;
export const samplers=['dirt','bark','leaves','plants','litter','horizon','forest','brook','sammyMap','hearth','napMap','panorama','edges'];
