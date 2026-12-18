// Difficulty is based only on active ride time, never the start countdown or pause.
export const STAGES=Object.freeze([
 Object.freeze({id:1,label:'EINFACH',name:'Florida Keys',variant:0,start:0,end:60}),
 Object.freeze({id:2,label:'MITTEL',name:'Miami Beach',variant:1,start:60,end:120}),
 Object.freeze({id:3,label:'SCHWER',name:'Everglades',variant:2,start:120,end:180}),
 Object.freeze({id:4,label:'ENDLOS',name:'Gulf Coast Sunset',variant:2,start:180,end:Infinity})
]);
export const stageForSeconds=seconds=>STAGES[Math.min(3,Math.floor(Math.max(0,Number(seconds)||0)/60))];
export const SECTION_SPAWN_Z=-58;
