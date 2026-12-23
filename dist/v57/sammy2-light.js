// Studio lighting in camera space. Opaque body and clear goggle lenses share
// one set of joints. The mesh contains occlusion and four independent paint IDs.
export const vertex=`precision highp float;
precision highp int;
in vec3 position;
in vec3 normal;
in vec4 tint,info;
uniform mat4 projectionMatrix,modelViewMatrix,joint[14];
uniform mat3 normalMatrix;
uniform float cheer,customSkin,releaseGrip;
uniform vec3 paint[4];
out vec3 N,P,C;
out float ao;
flat out int kind;
void main(){
 int a=int(info.y),b=int(info.z),surface=int(info.x);
 float weight=info.w/255.;
 mat4 bone=joint[a]*(1.-weight)+joint[b]*weight;
 vec4 v=bone*vec4(position,1.);
 if(a==7||a==8){
   float f=(1.-releaseGrip)*smoothstep(-.31,.13,position.z)*(a==7?1.-smoothstep(0.,.39,cheer):1.);
   v=mix(v,joint[0]*vec4(position,1.),f);
 }
 vec4 p=modelViewMatrix*v;
 gl_Position=projectionMatrix*p;
 N=normalMatrix*mat3(bone)*normal;
 P=p.xyz;C=tint.rgb;ao=tint.a;
 kind=surface;
 if(surface>=7){
   kind=3;
   C=mix(C,paint[clamp(surface-7,0,3)],customSkin);
 }
}`;

export const fragment=`
precision highp float;
precision highp int;
in vec3 N,P,C;
in float ao;
flat in int kind;
out vec4 outColor;
float sat(float x){return clamp(x,0.,1.);}
float glint(vec3 r,vec3 p,float power){return pow(max(0.,dot(r,normalize(p))),power);}
void main(){
 vec3 n=normalize(N),v=normalize(-P);
 vec3 key=normalize(vec3(-.57,.79,.64)),fill=normalize(vec3(.74,.37,.31));
 float l=dot(n,key), f=dot(n,fill),hemi=n.y*.5+.5,view=sat(dot(v,n)),edge=pow(1.-view,3.);
 vec3 ref=reflect(-v,n);
 float a=ao,shine=0.;
 vec3 lit=vec3(.50,.54,.615)+vec3(.13,.135,.14)*hemi;
 lit+=vec3(.54,.485,.415)*pow(sat(.12+.88*l),1.25)+vec3(.216,.21,.205)*sat(f);
 vec3 base=pow(C,vec3(1.11));
 float rim=glint(n,vec3(.48,.62,-.69),3.7);
 vec3 light=lit*base+vec3(.87,.86,.78)*rim*.44;
 if(kind==0){
   light+=base*vec3(.68,.47,.29)*(.25+.75*hemi)*edge;
   light+=vec3(.19,.132,.075)*glint(ref,vec3(-.7,1.,.26),4.)+vec3(.179,.128,.088)*rim;
   a=mix(a,1.,.245);
 }else if(kind==5){
    outColor=vec4(1.);return;
 }else if(kind==6){
    if(dot(n,v)<0.)discard;
    float gleam=glint(ref,vec3(-.43,.44,.98),48.);
    outColor=vec4(mix(vec3(.26,.65,.95),vec3(1.),gleam),.114+.5*gleam+.29*edge);return;
 }else{
    float gloss=kind==1?.058:kind==2?.155:.34;
    float power=kind==1?10.:kind==2?29.:83.;
    shine=gloss*(glint(ref,key,power)+.7*glint(ref,fill,power*1.6)+.5*glint(ref,vec3(.8,.54,-.54),power*.36));
    float strip=smoothstep(.72,.79,ref.y)*(.38+.62*smoothstep(-.9,.35,ref.z));
    if(kind==3||kind==4)shine+=.151*strip+.105*pow(sat(.5*ref.y+.5),9.);
    if(kind==4)shine*=.52;
    light+=vec3(.88,.946,1.)*(shine+edge*gloss*.43);
    light+=vec3(.69,.85,.96)*gloss*rim;
 }
 light*=a;
 vec3 col=pow(max(light,vec3(.0003)),vec3(.901));
 col=col-.45*max(vec3(0.),col-.934);
 outColor=vec4(col,1.);
}`;
