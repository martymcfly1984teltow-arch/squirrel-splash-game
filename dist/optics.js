// The first two channels are the horizontal components of the unnormalised
// surface normal (-dh/dx, -dh/dz). Its last channel displaces the mesh.
// Long wavelengths remain coherent across every 10 m valley boundary.
export const wavesGL=`
vec3 swell(vec2 p,float t,float roughness){
 vec3 phase=vec3(dot(p,vec2(1.7,4.2)),dot(p,vec2(-3.4,2.2)),dot(p,vec2(6.7,2.8)));
 phase-=t*vec3(4.32,3.98,5.75);
 vec3 amplitude=vec3(.0098,.0067,.0034)*roughness;
 vec3 tangent=-amplitude*cos(phase);
 return vec3(dot(tangent,vec3(1.7,-3.4,6.7)),dot(tangent,vec3(4.2,2.2,2.8)),dot(amplitude,sin(phase)));
}
float valleyChop(float z,float churn){
 float cave=smoothstep(100.,106.,-z)*(1.-smoothstep(120.,126.,-z));
 return mix(.92,.31,cave)+.91*churn;
}
`;
export const waterGL=`
// Two offset impact grids. Never let a ring extend into the next cell.
vec2 rainCircle(vec2 grid,float t){
 vec2 cell=floor(grid);
 float seed=hash(cell);
 vec2 d=fract(grid)-.5+.18*(vec2(seed,fract(41.75*seed))-.5);
 float age=fract(t*(1.07+.38*seed)+seed*13.);
 float r=length(d),x=(r-.347*age)*32.;
 float pulse=x*exp(-x*x)*smoothstep(.0,.13,age)*(1.-age);
 return d*(pulse/max(r,.003));
}
vec2 rainRipples(vec2 p,float t,float amount,float dist){
 if(amount<.01||dist>10.||skyState.w<=0.)return vec2(0.);
 vec2 ripples=rainCircle(p*2.7,t);
 ripples+=.72*rainCircle(mat2(2.4,-1.7,1.7,2.4)*p+5.23,t*.92);
 return .39*amount*(1.-smoothstep(4.,10.,dist))*ripples;
}
// Shallow water transmits the bed. At grazing angles the view is
// dominated by the sky and trees, regardless of the shoreline heading.
float reflectance(vec3 v,vec3 normal){
 float x=1.-clamp(dot(v,normal),0.,1.);
 return .0204+.9796*x*x*x*x*x;
}
vec3 sunTrack(vec3 ray,vec3 sun,float shimmer,float exposure){
 float lobe=clamp(dot(ray,sun),0.,1.);
 float streak=.19*pow(lobe,43.)+.87*pow(lobe,318.);
 return mix(vec3(1.,.945,.768),vec3(1.,.61,.327),skyState.z)*
   streak*(.31+.93*shimmer)*exposure*(1.-.94*skyState.x);
}
vec3 canopyMirror(vec3 ray,vec3 point,float scatter){
 float azimuth=dot(ray.xz,ray.xz)<.000001?0.:atan(ray.z,ray.x);
 vec2 q=vec2(azimuth*.95492966,.534-.81*ray.y);
 q.x+=.0127*dot(point.xz,vec2(-ray.z,ray.x));
 vec3 wood=textureLod(forest,vec2(q.x,clamp(q.y,.036,.95)),1.28+scatter).rgb;
 vec3 sky=mix(vec3(.71,.85,.928),vec3(.33,.64,.829),smoothstep(.0,.77,ray.y));
 vec3 clouds=textureLod(horizon,vec2(.5)+ray.xz*.38+.007*point.xz,1.9+scatter).rgb;
 float gaps=smoothstep(.22,.58,ray.y+.33*(clouds.g-.48));
 return mix(wood*vec3(.83,.959,.933),mix(clouds,sky,.57),gaps);
}
// Water can reflect only the parts of the swimmer above its surface.
// Sample the very same joint centres used by the contact shadow.
vec4 bodyMirror(vec3 ray){
 float head=mirrorPart(ray,joints[1],joints[2],.163);
 float torso=mirrorPart(ray,joints[0],joints[1],.203);
 float tail=max(mirrorPart(ray,joints[0],joints[3],.131),mirrorPart(ray,joints[3],joints[4],.185));
 float cover=max(tail,max(head,torso))*smoothstep(-.043,.18,ray.y);
 vec3 russet=mix(vec3(.34,.108,.038),vec3(.79,.358,.105),.6*head+.37*torso);
 return vec4(russet,cover);
}
`;
