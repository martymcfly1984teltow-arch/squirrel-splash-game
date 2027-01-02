// The render mesh and its optical image share the same world coordinates.
// Each fall is [distance along the route, side, width, drop] in metres.
import {centre,stones} from './valley.js';
export const cascades=[
 [20,-1,1.9,3.8],[32,1,1.8,4.7],[44,-1,3.57,7.2],
 [58,1,2.4,6.8],[72,-1,4,9.3],[90,1,2.34,6.52]
];
const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
const rise=(z,a,b,w)=>ease((z-a+w)/w)*ease((b+w-z)/w);
export const bank=z=>2.54+2.6*rise(z,38,75,4)+2.57*rise(z,83,100,6);
export const tiers=[[99.82,-.19,7.9,6.26,1.53],[102.16,5.92,5.84,4.76,.94],[104.02,10.48,4.9,3.68,.74]];
export const fallX=(z,side)=>centre(z)+side*(bank(z)-.4);
export const tierX=z=>centre(100)+.33*Math.sin(z);
const vec=v=>'vec4('+v.map(n=>n.toFixed(5)).join(',')+')';
export const stoneLoci=stones.map(p=>[centre(p.z)+p.x,-p.z,p.r,p.h]);
export const fallLoci=cascades.map(([z,s,w,h])=>[fallX(z,s),-z,w*s,h]);
export const loci=(name,rows)=>'const vec4 '+name+'['+rows.length+']=vec4['+rows.length+']('+rows.map(vec).join(',')+');';
