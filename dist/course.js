// All distances used by physics, cameras and the map are real trail metres.
// The old survey is used only when placing landmarks or importing saves.
export const LEGACY_LENGTH=157.5,LENGTH=187.5;
export const UNDER=45,OVER=UNDER+LENGTH/2,HALF_DECK=8;
export const WATER=20.18,CHANNEL=16,BANK=WATER+CHANNEL,MERGE=UNDER-.5;
export const LOG_START=1.35,LOG_END=8.3;
export const stops=[0,LOG_START,LOG_END,10.18,12.12,14,CHANNEL];
export const spans=stops.slice(1).flatMap((b,i)=>i===1?[]:[[stops[i],b]]);
export const dens=[
 {id:0,x:0,z:3.85,end:12.21,name:'Hohle Eiche',art:'hollow'},
 {id:1,x:0,z:87.95,end:99.65,name:'Moosgrotte',art:'grotto'}
];
const marks=[
 [0,0],[3.85,dens[0].z],[8.03,dens[0].end],[16,WATER],
 [17.35,WATER+LOG_START],[21.3,WATER+LOG_END],[23.18,WATER+stops[3]],
 [24.98,WATER+stops[4]],[27,BANK],[32,UNDER],
 [74.95,dens[1].z],[80.8,dens[1].end],[103,121.85],
 [109.5,OVER-1.25],[110.75,OVER],[114.75,OVER+6],[117.35,147.35],
 [LEGACY_LENGTH,LENGTH]
];
export function station(z){
 for(let i=1;i<marks.length;i++){
   const [b,to]=marks[i];
   if(z>b)continue;
   const [a,from]=marks[i-1];
   return Math.round((from+(z-a)*(to-from)/(b-a))*1e6)/1e6
 }
 return z+LENGTH-LEGACY_LENGTH
}
