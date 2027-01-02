import {smooth} from './trail.js';

// Grip, threshold, bridge, roof and valley transfers have their own timing.
export const isGroundJump=b=>!!b&&!(b.oak||b.board||b.opening||b.roof||b.exit||b.auto||b.startHeight!=null);

// Small hops stay close. As a long leap is charged, make room for the
// landing before take-off. The two renderers see the same continuous
// curve, including when a hold turns into flight between two frames.
export function jumpLens(s,b){
 if(!isGroundJump(b)||s.mode!=='walk'||s.region||s.homeRun||s.bridge||s.tree||s.transit)return null;
 // A replay of an isolated pose can carry only the flight clock.
 if(!Number.isFinite(b.toX+b.toZ+b.range+b.lift))return null;
 // Keep the shoulder but give manual framing full control over the lens.
 if(s.dragAim?.cancel||s.photo||s.gentle||Math.hypot(s.orbit.pan,s.orbit.tilt)>.04)return {widen:0};
 const reach=smooth((b.range-.74)/3.7),high=smooth((b.lift-.3)/1.02);
 const preview=.46*smooth((b.lift-.64)/.48);
 const open=preview+(1-preview)*smooth(b.t/.49);
 const widen=(.14+.67*reach+.19*high)*open*smooth((1-b.t)/.51);
 return {widen}
}
