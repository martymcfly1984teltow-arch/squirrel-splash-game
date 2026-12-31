// Map a standard pad to the same verbs as touch and keyboard. Only edges
// trigger actions. Losing a controller cancels a held jump without a launch.
export function readPad(pad){
 const result={x:0,z:0,buttons:[],hold:false,sprint:false};
 if(!pad||pad.connected===false||pad.mapping!=='standard')return result;
 const pressed=n=>!!pad.buttons[n]?.pressed;
 const x=pad.axes[0]||0,z=-(pad.axes[1]||0),length=Math.hypot(x,z);
 const amount=Math.max(0,Math.min(1,(length-.15)/.82))/Math.max(.0001,length);
 result.x=(+pressed(15)-pressed(14))||x*amount;
 result.z=(+pressed(12)-pressed(13))||z*amount;
 result.hold=pressed(2);result.sprint=pressed(5)||pressed(7);
 for(const [n,k] of [[0,'jump'],[1,'duck'],[2,'act'],[3,'groom'],[4,'branch'],[6,'drop'],[8,'map'],[9,'pause'],[11,'home']])
   if(pressed(n))result.buttons.push(k);
 return result
}
export function thumb(dx,dy,r,free,fast){
 const len=Math.hypot(dx,dy);
 const dead=free?8:r*.086;
 const amount=Math.max(0,(len-dead)/Math.max(1,r-dead));
 const k=Math.min(1,amount)/Math.max(len,.001);
 return {x:dx*k,z:-dy*k,fast:amount>(fast?1.38:1.61),dragged:len>8}
}
