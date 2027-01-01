// Coordinates in the 941 × 1672 interior painting. Both renderers use
// these same anchors for the shelves, touch targets, rug and lamp.
export const interior='./assets/kobel.webp';
const seats=[
 [619,787],[708,786],[618,491],[786,489],[869,643],
 [615,643],[759,642],[802,786],[871,482],[891,787]
];
export function hearthView(aspect){
 const width=Math.min(1.13,Math.max(1,.54/aspect));
 const height=Math.min(1.15,Math.max(1,aspect/.59));
 const span=Math.max(3.22,1.674/aspect);
 const left=(1-width)*.91,top=(1-height)*.56;
 const rug=top+.671*height;
 const px=.451,eye=[(.5-px)*span*aspect,.112+(rug-.5)*span,3.8];
 return {left,top,width,height,span,eye,rug,px}
}
export function shelf(o,aspect){
 const {left,top,width,height}=hearthView(aspect),[x,y]=seats[o.id];
 const scale=[.309,.323,.34,.327,.276,.346,.34,.283,.334,.266][o.id];
 return {x:left+width*x/941,y:top+height*y/1672,size:scale*width}
}
// Register the resting surface to the cushion in the original painting.
// The same crop is used by the static room, moving rig and foreground wool.
export function bedside(aspect,mark,gentle=false){
 const v=hearthView(aspect),a=mark.nap;
 const mix=(x,y,k=a)=>x+(y-x)*k;
 const zoom=a*(gentle?.76:1);
 const width=mix(v.width,2.52,zoom);
 const height=mix(v.height,Math.max(1.46,2.52*aspect*1672/941),zoom);
 const left=mix(v.left,0,zoom),top=mix(v.top,.548-804/1672*Math.max(1.46,2.52*aspect*1672/941),zoom);
 const sx=width/v.width,sy=height/v.height;
 const tx=left-v.left*sx,ty=top-v.top*sy;
 const floorX=tx+(v.px+mark.x)*sx,floorY=ty+(v.rug-mark.z)*sy;
 const x=mix(floorX,left+width*148/941),y=mix(floorY,top+height*805/1672)-mark.hop*.062;
 const scale=mix(1-mark.z*.87,.248*width*aspect*v.span);
 return {...v,left,top,width,height,x,y,scale,crop:[sx,sy,2*tx+sx-1,1-sy-2*ty]}
}
