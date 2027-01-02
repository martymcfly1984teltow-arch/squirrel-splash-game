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
   float k=dot(P.xz,vec2(2.4,6.35))-t*4.11;
   float f=dot(P.xz,vec2(-3.17,4.7))-t*3.6;
   P.y+=.016*sin(k)+.012*sin(f)+.015*C.x*cos(2.4*f);
 }
 if(kind==41){
   // The top edge stays attached to the lip. The stream accelerates
   // along the arc, spreading as it approaches the plunge pool.
   float phase=5.1*uv.x+9.*sqrt(.034+uv.y)-time*6.4;
   if(skyState.w>0.)P+=N*(.026*sin(phase)+.013*sin(phase*1.72))*smoothstep(.0,.32,uv.y);
 }`;

export const valleyLight=`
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
 float f=x+(.03+.06*y)*(flow-.48)+.011*turbulence;
 float channel=noise(vec2(f*1.04,C.z));
 float thickness=.23*channel+noise(vec2(f*3.04,C.z))*.32+.45*noise(vec2(f*7.65,y*.55));
 float gap=smoothstep(.312,.53,abs(u-.5)+.046*turbulence);
 float column=thickness-.63*gap+.22*(1.-y)*crest;
 float veil=1.-smoothstep(.57,2.5,dist);
 if(column<.163+.054*flow+.18*veil)discard;
 float lace=noise(vec2(f*40.,run*17.));
 float fine=noise(vec2(f*92.-.72*lace,run*48.));
 float flux=.21*flow+.24*turbulence+.166*lace+.11*fine;
 float shade=.07+.61*column+.62*flux+.21*impact+.27*(channel-.15);
 float foam=smoothstep(.414,.926,shade);
 vec3 water=mix(vec3(.047,.128,.145),vec3(.34,.487,.583),.61*flow+.39*lace);
 vec3 white=mix(vec3(.709,.826,.906),vec3(.978,.992,1.),.29*lace+.56*turbulence+.47*impact);
 vec3 col=mix(water,white,foam);
 col+=.091*crest+.19*smoothstep(.63,.91,.52*fine+.48*lace);
 col*=.851+.15*noise(P.xy*.56)+.067*max(0.,dot(v,N));
 col=mix(col,vec3(.55,.704,.686),smoothstep(9.,24.,dist)*.273);
 return col;
}
vec3 valleyPool(float t,vec3 v,float dist){
 float cave=grottoDepth();
 float velocity=mix(1.,.24,cave);
 vec2 p=P.xz;
 vec2 flow=p-vec2(.11,.97)*t*velocity;
 float meander=noise(flow*vec2(1.43,2.1));
 float seep=noise(p*vec2(4.,8.)-t*vec2(-.5,1.3));
 float rush=noise((flow+vec2(.24,.13)*meander)*vec2(6.7,3.8));
 float micro=noise(flow*vec2(21.,27.)+.67*rush);
 vec2 slope=vec2(.077*sin(p.x*7.2+p.y*2.53-2.7*t)+.243*(meander-.55),
   .116*cos(p.y*8.6+p.x*2.61-4.9*t)+.207*(rush-.47));
 slope+=(seep-.5)*.24+(micro-.47)*(.055+.11*C.x);
 vec2 touch=p-hero.xz;
 float radius=length(touch),nearby=1.-smoothstep(.24,1.2,radius);
 float ring=nearby*cos(radius*27.-t*9.3)*valley.w;
 slope+=touch*(.18*ring/max(.09,radius));
 vec3 n=normalize(vec3(slope.x,1.,slope.y));
 vec3 ray=reflect(-v,n);
 float fresnel=pow(1.-clamp(dot(n,v),0.,1.),3.);
 float projectedX=.51+atan(ray.x,-ray.z)*.37;
 vec2 pano=vec2(clamp(projectedX,.025,.975),clamp(.593-ray.y*.54,.043,.707));
 vec3 reflected=textureLod(panorama,vec2(.5,.0)+pano*.5,1.35).rgb;
 if(cave>0.){
   // Mirror each bank in broken vertical streaks on the disturbed water.
   float crossLake=p.x-caveAxis()+ray.x*2.7+.66*slope.x;
   vec3 tint=mix(vec3(.066,.88,.79),vec3(.47,.35,.97),smoothstep(-.8,.8,crossLake));
   float glint=.5+.5*cos(p.y*5.56+ray.z*9.+slope.x*14.);
   float light=(.23+.61*glint*glint)*smoothstep(.21,2.5,abs(crossLake));
   reflected=mix(reflected,vec3(.021,.116,.209)+tint*light+.28*mineralLight(n),cave);
 }
 float dep=mix(.77,.28,C.y);
 vec3 bed=riverbed(v,slope,dep,t)*vec3(.77,1.15,1.14);
 vec3 teal=mix(vec3(.031,.431,.41),vec3(.016,.233,.314),cave);
 vec3 base=mix(bed,teal,.57-.27*C.y);
 float sun=noise((p+vec2(.32*t,.0))*.73);
 base*=.79+.41*sun+.13*meander;
 vec3 col=mix(base,reflected,.19+.61*fresnel+.13*seep);
 float caustic=cos(p.x*14.+2.67*seep+1.68*t)+sin(p.y*11.+3.7*rush+1.91*t);
 col+=vec3(.28,.65,.51)*(.04+.29*C.y)*(1.-smoothstep(.0,.246,abs(caustic)));
 float churn=max(C.x,.24*ring)+.3*C.y;
 float foam=smoothstep(.79,1.19,.48*rush+.23*seep+.29*micro+.42*churn);
 float tuft=smoothstep(.19,.89,C.x)*smoothstep(.37,.86,micro+.29*meander);
 col=mix(col,vec3(.77,.946,.96),min(.96,foam+tuft*.48));
 float sunbeam=pow(max(0.,dot(ray,normalize(vec3(.19,.55,-.84)))),57.);
 col+=vec3(.77,.74,.58)*(1.-cave)*sunbeam*(.18+.31*micro);
 col+=.126*smoothstep(.801,.966,.79*micro+.21*seep);
 col*=1.-.33*nearby*shadow.w;
 return mix(col,vec3(.44,.67,.68),.34*smoothstep(8.,22.,dist));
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
