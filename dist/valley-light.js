import {loci,stoneLoci,fallLoci} from './valley-flow.js';
// Waterfall valley uses the remaining unskinned tags in the forest material
// stream. All layers share one depth buffer, even while walking under a fall.
export const valleyVertex=`
 if(kind==63){
   // Lift the whole suspension bridge around the far abutment. Heights
   // along the cables rotate with the deck, including the vertical stays.
   float a=1.04*(1.-smoothstep(.0,1.,valley.x));
   mat2 rise=mat2(cos(a),-sin(a),sin(a),cos(a));
   P.yz=rise*(P.yz-vec2(valley.y,-52.))+vec2(valley.y,-52.);
   N.yz=rise*N.yz;
   kind=10;
 }
 if(kind==59){
   float t=skyState.w>0.?time:0.;
   P.y+=swell(P.xz,t,valleyChop(P.z,C.x)).z;
 }
 if(kind==41){
   // The top edge stays attached to the lip. The stream accelerates
   // along the arc, spreading as it approaches the plunge pool.
   float phase=5.1*uv.x+9.*sqrt(.034+uv.y)-time*6.4;
   if(skyState.w>0.)P+=N*(.026*sin(phase)+.013*sin(phase*1.72))*smoothstep(.0,.32,uv.y);
 }`;

export const valleyLight=`
uniform vec4 riverMotion;
${loci('stepsInWater',stoneLoci)}
${loci('waterLips',fallLoci)}
float grottoDepth(){
 return smoothstep(100.2,104.,-P.z)*(1.-smoothstep(122.,129.,-P.z))*(1.-smoothstep(4.7,6.8,P.y));
}
// Two banks of crystals follow the same bend as the lake. Light fades
// with distance and the facing normal. No dynamic shadow maps or extra
// texture samples are needed for nearby stone, water or moving fur.
float caveAxis(){
 return -1.6*sin(.105*P.z)-.61*sin(.29*P.z);
}
vec3 mineralLight(vec3 normal){
 float x=P.x-caveAxis(),h=P.y-.77;
 vec2 dx=vec2(-2.87,2.87)-x;
 vec2 incidence=max(vec2(0.),(dx*normal.x-h*normal.y)*inversesqrt(.54+dx*dx+h*h));
 vec2 lamps=(.38+.78*incidence)/(.59+.19*(dx*dx+h*h));
 float clock=skyState.w>0.?time:0.;
 float wave=sin(P.z*1.41+clock*.78);
 lamps*=vec2(.86+.14*wave,.89-.11*wave);
 return vec3(.018,.403,.418)*lamps.x+vec3(.183,.113,.491)*lamps.y;
}
// A shallow volume of sunlit droplets in front of the bottom tier.
// Integrate the length of the eye ray in the ellipsoid, stopping at
// the actual surface. The rainbow fades towards the shadowed bank.
vec3 fallMist(vec3 col,vec3 v,float dist){
 if(abs(hero.z+97.)>22.||dist<.32)return col;
 vec3 scale=vec3(.152,.346,.229);
 vec3 delta=(eye-vec3(valley.z,.29,-98.6))*scale;
 vec3 direction=-v*scale;
 float a=dot(direction,direction);
 float nearest=-dot(delta,direction)/a;
 vec3 centre=delta+nearest*direction;
 float halfD=sqrt(max(0.,(1.-dot(centre,centre))/a));
 float entry=max(0.,nearest-halfD),leave=min(dist,nearest+halfD);
 if(leave<=entry)return col;
 float t=skyState.w>0.?time:0.;
 vec3 at=eye-v*((entry+leave)*.5);
 float clouds=noise(at.xz*1.33+vec2(.21*t,at.y-.37*t));
 float cloudlets=noise(at.xy*3.07+vec2(.61*t,-.73*t));
 float fog=(leave-entry)*(.027+.044*clouds+.032*cloudlets)*smoothstep(4.,8.,dist);
 float spray=1.-smoothstep(.0,1.1,abs(hero.z+99.79));
 fog+=spray*(.54+.33*cloudlets)*smoothstep(4.1,5.6,dist);
 col=mix(col,vec3(.82,.925,.966),1.-exp(-fog));
 vec2 arc=(eye-v*nearest).xy-vec2(valley.z-1.6,-1.23);
 float band=(length(arc)-3.54)*3.3;
 vec3 spectrum=max(vec3(.0),1.-abs(band-vec3(.52,0.,-.52)));
 float light=smoothstep(.22,.91,arc.x)*(1.-skyState.x)*(1.-skyState.z);
 return col+vec3(.25,.187,.219)*light*spectrum*smoothstep(.04,.32,fog)*smoothstep(3.,7.,abs(hero.z+100.));
}
// The sheets use transit time rather than linear height. The coarse
// ribbons are anchored at the lip. Fine breaks race down between them.
vec3 waterfall(float t,vec3 v,float dist){
 float y=clamp(uv.y,0.,1.),u=uv.x;
 float age=(sqrt(.038+y)-.195)*sqrt(C.y*.196);
 float run=age-t;
 float crest=1.-smoothstep(.0,.081,y);
 float impact=smoothstep(.68,1.,y);
 float x=(u-.5)*C.x+C.z;
 float flow=noise(vec2(5.1*x,2.52*run));
 float turbulence=noise(vec2(x*13.7-1.12*flow,run*6.2));
 float f=x+(.047+.096*y)*(flow-.48)+.024*turbulence;
 // Broad ribbons separate into narrow ropes after leaving the lip.
 float strand=noise(vec2(2.31*x+.47*flow,run*2.8+.036*C.z));
 float channel=noise(vec2(f*1.04,C.z));
 float thickness=.23*channel+noise(vec2(f*3.04,C.z))*.32+.45*noise(vec2(f*7.65,y*.55));
 float gap=smoothstep(.312,.53,abs(u-.5)+.046*turbulence);
 float column=thickness-.66*gap+.24*(1.-y)*crest+.127*(strand-.48);
 float veil=1.-smoothstep(.57,2.5,dist);
 if(column<.163+.054*flow+.18*veil)discard;
 float lace=noise(vec2(f*40.,run*17.));
 float fine=noise(vec2(f*92.-.72*lace,run*48.));
 float flux=.21*flow+.24*turbulence+.166*lace+.11*fine;
 float shade=.07+.61*column+.62*flux+.21*impact+.27*(channel-.15);
 float droplets=smoothstep(.29,.79,impact+.46*turbulence);
 float foam=smoothstep(.364,.878,shade+.30*(strand-.5));
 float thread=smoothstep(.36,.86,.54*lace+.46*fine);
 float border=1.-smoothstep(.20,.35,column);
 foam=max(foam,.53*border*thread);
 vec3 water=mix(vec3(.039,.145,.16),vec3(.234,.476,.554),.64*flow+.36*lace);
 vec3 white=mix(vec3(.709,.826,.906),vec3(.978,.992,1.),.29*lace+.56*turbulence+.47*impact);
 vec3 col=mix(water,white,foam);
 float marbling=noise(vec2(f*11.4+1.57*flow,run*13.8-1.6*turbulence));
 float laceLight=smoothstep(.51,.91,.41*marbling+.27*fine+.32*lace);
 float aerated=impact*(.32+.51*marbling+.17*thread);
 col=mix(col,vec3(.827,.934,.957),aerated);
 col+=.087*crest+.21*laceLight;
 col*=1.-.26*smoothstep(.62,.95,channel)*(1.-.64*droplets);
 col+=vec3(.085,.117,.094)*droplets*thread;
 float shadeBank=smoothstep(.26,.64,abs(u-.5));
 col*=.797+.26*noise(P.xy*.56)+.063*max(0.,dot(v,N))-.13*shadeBank;
 col+=vec3(.115,.118,.098)*smoothstep(.64,.93,flow)*thread;
 col=mix(col,vec3(.55,.704,.686),smoothstep(9.,24.,dist)*.273);
 return col;
}
// Look back from the rippled plane towards the six lateral sheets.
// Heights and widths follow the actual cliff geometry in metres.
vec3 fallImage(vec3 base,vec3 ray,float t,float rough){
 if(P.z< -103.||ray.y<.0)return base;
 if(P.z< -84.&&P.z> -100.&&ray.z<-.01){
   float range=(-99.82-P.z)/ray.z;
   vec2 point=P.xy+ray.xy*range;
   float gap=abs(point.x-valley.z);
   float mask=(1.-smoothstep(3.21,4.27,gap))*(1.-smoothstep(5.42,6.42,point.y));
   float vein=noise(point*vec2(4.23,1.84)+vec2(0.,2.83*t));
   base=mix(base,vec3(.52,.69,.76)+.24*vein,mask*.84);
 }
 for(int i=0;i<6;i++){
   vec4 fall=waterLips[i];
   float side=sign(fall.z);
   if(abs(P.z-fall.y)>7.||ray.x*side<.048)continue;
   float r=(fall.x-P.x)/ray.x;
   float offset=abs(P.z+r*ray.z-fall.y)/abs(fall.z);
   float h=r*ray.y/fall.w;
   float mask=(1.-smoothstep(.38,.57,offset))*(1.-smoothstep(.85,1.09,h));
   float strand=.68+.16*sin(47.*offset+3.*rough)+.11*sin(13.*h+t*7.);
   base=mix(base,vec3(.84,.966,1.)*strand,mask*smoothstep(-.1,.24,r));
 }
 return base;
}
vec3 valleyPool(float t,vec3 v,float dist){
 float cave=grottoDepth();
 float velocity=mix(.81,.106,cave);
 vec2 p=P.xz;
 float bankEdge=C.z-abs(uv.x-.5)*12.;
 float shade=smoothstep(.04,1.41,bankEdge);
 float localX=(uv.x-.5)*12.;
 // Narrow ripples follow the bend while longer swells run through it.
 vec2 flow=vec2(localX,p.y-velocity*t);
 float meander=noise(flow*vec2(1.43,2.1));
 float seep=noise(p*vec2(4.,8.)-t*vec2(-.5,1.3)*velocity);
 float rush=noise((flow+vec2(.24,.13)*meander)*vec2(6.7,3.8));
 float micro=noise(flow*vec2(21.,27.)+.67*rush);
 float distanceFade=1.-smoothstep(4.,13.,dist);
 float shelf=min(min(abs(p.y+14.),abs(p.y+34.)),min(abs(p.y+107.),abs(p.y+120.)));
 float border=1.-smoothstep(.0,.56,shelf+.144*(meander-.48));
 vec2 slope=swell(p,t,valleyChop(p.y,C.x)).xy;
 slope+=(vec2(meander,rush)-.5)*(.057+.126*C.x)*(.41+.59*shade)*(1.-.54*cave);
 slope+=vec2(micro-.5,seep-.5)*(.028+.086*C.x)*distanceFade;
 slope+=rainRipples(p,t,skyState.x*(1.-cave),dist);
 float bankShadow=1.,contact=border*.5,wake=0.;
 if(p.y< -13.&&p.y> -34.9){
   // The nearest real stone, including its sunward edge and lee eddy.
   int i=int(clamp(floor((-p.y-15.3)/2.16+.5),0.,8.));
   vec4 rock=stepsInWater[i];
   vec2 d=p-rock.xy;
   float r=length(d),edge=r-rock.z*1.07;
   vec2 normal=d/max(r,.01);
   float lee=dot(d,normalize(vec2(-uv.y,1.)));
   float phase=26.*(edge-.44*lee)-t*4.2;
   float turn=sin(phase)*exp(-4.3*abs(edge));
   slope+=.065*turn*normal;
   contact=max(contact,(1.-smoothstep(.02,.125,abs(edge)))*(.3+.7*seep));
   float footprint=length(d+vec2(-.11,.12))-rock.z;
   bankShadow*=.56+.44*smoothstep(-.079,.32,footprint);
   wake+=.26*smoothstep(.51,.91,turn);
 }
 float plunge=abs(p.y+99.52);
 if(plunge<3.6){
   float recoil=sin(14.23*plunge-6.57*t+1.53*meander);
   slope.y+=.105*recoil*sign(p.y+99.52)*(1.-smoothstep(.47,3.6,plunge));
 }
 vec2 touch=p-hero.xz;
 float radius=length(touch),nearby=1.-smoothstep(.24,1.2,radius);
 float ring=nearby*cos(radius*27.-t*9.3)*valley.w*(1.-riverMotion.w);
 slope+=touch*(.093*ring/max(.09,radius));
 float raftShadow=0.;
 if(valley.w>.5&&radius<3.4){
   float raft=1.-step(.9,valley.w);
   float halfWidth=mix(.18,.635,raft);
   vec2 direction=riverMotion.xy/max(length(riverMotion.xy),.01);
   float behind=-dot(touch,direction);
   float across=dot(touch,vec2(direction.y,-direction.x));
   // Water displaced by the shoulders or bow curls outward. Break up
   // the crests downstream, with only a few aerated flecks in the cave.
   float fan=.42*behind/(1.+.155*max(behind,0.));
   float off=abs(across)-halfWidth-fan+.086*(meander-.5)+.058*(rush-.5);
   float envelope=smoothstep(-.3,.25,behind)*(1.-smoothstep(.36,2.67,behind));
   envelope*=riverMotion.z*(1.-riverMotion.w)*(1.-smoothstep(.0,.36,abs(off)));
   float crest=sin(27.*off-6.2*t+1.4*seep);
   slope+=.152*envelope*crest*vec2(direction.y,-direction.x)*sign(across);
   float bubbles=smoothstep(.31,.77,.39*micro+.34*rush+.27*seep);
   wake+=envelope*smoothstep(.12,.95,crest)*(.18+.64*bubbles)*(1.-.33*cave);
   float inset=length(max(abs(touch)-vec2(.62,.918),0.));
   raftShadow=raft*(1.-smoothstep(.0,.32,inset));
   contact+=raft*(1.-smoothstep(.019,.087,inset))*(.36+.44*seep);
 }
 vec3 n=normalize(vec3(slope.x,1.,slope.y));
 vec3 ray=reflect(-v,n);
 float fresnel=reflectance(v,n);
 vec3 sun=normalize(vec3(-.44,.78-.44*skyState.z,.47));
 vec3 reflected;
 if(cave<1.){
   reflected=canopyMirror(ray,P,1.24*C.x);
   float along=ray.x+uv.y*ray.z;
   float edgeDistance=(C.z-sign(along)*localX)/max(.06,abs(along));
   float wall=(1.-smoothstep(.63,2.95,edgeDistance*ray.y))*(1.-smoothstep(2.4,6.,edgeDistance));
   vec3 moss=mix(vec3(.067,.119,.076),vec3(.31,.387,.128),meander);
   reflected=mix(reflected,moss,.69*wall);
   reflected=fallImage(reflected,ray,t,seep);
 }else reflected=vec3(0.);
 if(cave>0.){
   // Each wall projects its own line of prismatic reflections. The
   // breaks across the streaks come from the normal, not random pixels.
   float side=sign(ray.x+uv.y*ray.z);
   float reach=(2.84-side*localX)/max(.14,abs(ray.x+uv.y*ray.z));
   vec2 hit=vec2(p.y+reach*ray.z,ray.y*reach);
   vec3 tint=mix(vec3(.132,.94,.901),vec3(.632,.522,1.),.5+.5*side);
   float band=abs(fract(hit.x/1.13+.14*seep)-.5);
   float column=(1.-smoothstep(.06,.45,band))*(1.-smoothstep(.41,2.,hit.y));
   float glow=(.31+.69*seep)*smoothstep(.13,1.51,abs(localX+ray.x*1.28));
   float scatter=smoothstep(.34,.93,.58*seep+.42*rush);
   vec3 quartz=vec3(.018,.105,.173)+tint*(.38+column+scatter*.29)*glow+.51*mineralLight(n);
   reflected=mix(reflected,quartz,cave);
 }
 float animal=0.;
 if(radius<2.1&&bodyScale>.01&&hero.y>P.y-.18){
   vec4 fur=bodyMirror(normalize(ray+vec3(.11*(seep-.5),.084*(micro-.5),.053*(rush-.5))));
   animal=fur.w*(1.-riverMotion.w)*(.53+.45*rush)*(1.-smoothstep(1.02,2.1,radius));
   fur.rgb=mix(fur.rgb,fur.rgb*vec3(.47,.67,1.)+vec3(.0,.087,.11),cave);
   if(valley.w>.51&&valley.w<.9){
     // The hull occludes the lower body on the reflected eye ray.
     vec2 hit=touch+ray.xz*(.162/max(.053,ray.y));
     float sticks=abs(fract(hit.x/.212)-.5);
     float planks=1.-smoothstep(.0,.092,length(max(abs(hit)-vec2(.636,.951),0.)));
     animal=mix(animal,.62,planks);
     fur.rgb=mix(fur.rgb,mix(vec3(.194,.112,.057),vec3(.067,.097,.083),cave)*(.72+sticks),planks);
   }
   reflected=mix(reflected,fur.rgb,animal);
 }
 float dep=mix(.79,.19,max(C.y,border));
 vec3 teal=mix(vec3(.035,.353,.331),vec3(.02,.166,.231),cave);
 vec3 base=teal;
 if(distanceFade>.0){
   vec3 bed=riverbed(v,slope,dep,t)*vec3(.83,1.045,1.03);
   vec3 transmittance=exp(-dep*vec3(1.95,.94,.86));
   base=mix(teal,bed,transmittance*distanceFade*(1.-.72*cave));
 }
 float dapples=noise((p-P.y*sun.xz/sun.y)*.52+vec2(.082,.036)*sin(.77*t));
 bankShadow*=.61+.39*shade;
 if(p.y< -38.&&p.y> -52.)bankShadow*=1.-.43*valley.x*(1.-smoothstep(.89,1.45,abs(localX-.95)));
 base*=(.73+.36*dapples+.12*meander)*bankShadow;
 float mirror=clamp(.19+.65*fresnel+.13*seep+.29*animal+.12*cave,0.,.94);
 vec3 col=mix(base,reflected,mirror);
 float curl=smoothstep(.47,.86,C.x)*smoothstep(.48,.84,micro+.24*meander);
 float air=.37*rush+.28*seep+.35*micro;
 float foam=smoothstep(.69,.93,air+.16*C.x+.13*contact);
 foam*=.17+.77*C.x+.38*contact;
 foam=clamp(foam+.53*curl+.74*wake+.22*contact,0.,.96);
 col=mix(col,mix(vec3(.65,.855,.86),vec3(.969,.994,1.),seep),foam);
 col+=sunTrack(ray,sun,micro,(1.-cave)*shade*bankShadow);
 col+=vec3(.103,.14,.138)*smoothstep(.823,.97,.72*micro+.28*seep);
 col*=1.-.46*raftShadow;
 col+=vec3(.055,.105,.132)*cave*smoothstep(.71,.91,seep)*(.41+.59*rush);
 if(radius<2.5)col*=mix(1.,shadeFromSammy(sun,.71),.61);
 return mix(col,vec3(.38,.59,.56),.48*smoothstep(8.,22.,dist));
}
vec3 crag(vec3 n,vec3 v,vec3 sun,float dist){
 vec2 p=vec2(P.x+.47*P.y+.29*P.z,P.z-.73*P.y-.19*P.x);
 float seam=noise(p*vec2(.87,2.31));
 float grain=noise(p*11.3);
 vec3 slab=textureLod(bark,p*vec2(.17,.254)+.081*seam,clamp(.4*dist-1.,0.,4.)).rgb;
 float grit=dot(slab,vec3(.36,.57,.07))+.094*noise(p*44.);
 float fissure=smoothstep(.02,.068,abs(noise(p*vec2(2.3,1.8)+.39*seam)-.49));
 float shade=(.48+grit+.18*grain)*(.41+.73*seam)*(.81+.19*fissure);
 vec3 stone=C*shade;
 float moss=smoothstep(.66,.93,.32*n.y+.37*seam+.27*grain+.39*grit);
 float cave=grottoDepth();
 vec3 green=mix(vec3(.087,.132,.029),vec3(.39,.482,.108),.53*seam+.5*grain);
 stone=mix(stone,green*(.55+grit*1.26),moss*(1.-cave));
 float light=noise((P.xz-P.y*sun.xz/sun.y)*.52);
 stone*=.63+.92*max(0.,dot(n,sun))*light;
 vec3 detail=normalize(n+vec3(.14*grain,.16*seam,.14*grit));
 float dampness=(.12+.32*grain)*(1.-moss);
 stone+=vec3(.57,.84,.93)*dampness*(.38*pow(1.-abs(dot(v,detail)),2.)+.81*pow(max(0.,dot(reflect(-v,detail),sun)),23.));
 float foot=1.-smoothstep(.07,.53,distance(P,shadow.xyz));
 return stone*(1.-.36*foot*shadow.w)*shadeFromSammy(sun,.87);
}
vec3 crystal(vec3 v){
 // The two prismatic chambers are faceted so that each tip flashes
 // briefly as the camera passes, with a luminous core visible below.
 vec3 side=normalize(cross(dFdx(P),dFdy(P)));
 float bevel=abs(dot(v,side));
 float line=abs(fract(uv.x*6.)-.5);
 float light=.49+.52*abs(dot(side,normalize(vec3(.4,.8,.6))));
 float pulse=.932+.068*sin((skyState.w>0.?time:0.)*.78+1.41*P.z);
 vec3 glass=C*(.52+.65*uv.y+.31*(1.-bevel))*light;
 float gleam=smoothstep(.429,.51,line)*.52+smoothstep(.68,.9,uv.y)*.37;
 float core=(1.-smoothstep(.08,.47,line))*smoothstep(.06,.68,uv.y);
 return glass*pulse+(gleam+.21*core*pulse)*mix(C,vec3(1.),.61);
}`;
