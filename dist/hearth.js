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
