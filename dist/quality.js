// Sample real presentation intervals, never the fixed physics tick. Give
// sustained slow frames priority, with a much longer recovery window.
export function renderingBudget(compact=false,portrait=false,profile=0){
 // Automatic, energy saving and high quality use separate histories.
 const eco=profile===1,high=profile===2;
 const ceiling=high?(compact?890000:1550000):eco?(compact?360000:540000):compact?460000:890000;
 const floor=high?(compact?540000:890000):246000;
 const full=portrait||high||(!compact&&!eco);
 let cap=0;
 let limit=ceiling,estimate=1/60,missed=0,slow=0,spare=0,cooldown=0;
 const settings={ceiling,budget:ceiling,fine:full,sample,fit};
 // On a low-DPI phone the native buffer can be much smaller than the
 // hardware cap. Start the very first reduction from pixels we render.
 function fit(pixels){
   const next=Math.max(1,Math.min(ceiling,Math.round(pixels)));
   if(next===limit)return;
   settings.budget=settings.budget===limit?next:Math.min(next,settings.budget);
   limit=next
 }
 function sample(dt){
   if(!(dt>0&&dt<=.11))return;
   // A stable 30 Hz display / system cap is not evidence of overload.
   // Preserve the actual pixel count instead of shrinking on every refresh.
   cap=Math.abs(dt-1/30)<.00155?Math.min(24,cap+1):Math.max(0,cap-4);
   if(cap>=10||eco&&dt<.037){
     estimate=1/60;slow=spare=missed=0;cooldown=0;
     return
   }
   estimate+=(Math.min(dt,.067)-estimate)*(1-Math.exp(-dt*3.65));
   missed=dt>.038?Math.min(missed+1,12):Math.max(0,missed-2);
   if(cooldown>0){cooldown-=dt;return}
   // One expensive asset decode or a missed vsync is not a new speed.
   slow=estimate>.0217?slow+dt:Math.max(0,slow-dt*2);
   spare=estimate<.0178?spare+dt:0;
   if(missed>=9||slow>(estimate>.032?.54:1.04)){
     // Portraits have no forest behind them. Keep the high-detail face
     // and whiskers until reducing the fill rate alone has failed.
     if(!high&&!portrait&&settings.fine&&estimate>.028)settings.fine=false;
     else if(settings.budget>floor)settings.budget=Math.max(floor,Math.round(settings.budget*.78));
     else if(!high)settings.fine=false;
     missed=slow=spare=0;cooldown=.47
   }else if(spare>2.32){
     if(portrait&&!settings.fine)settings.fine=true;
     else if(settings.budget===limit)settings.fine=full;
     else settings.budget=Math.min(limit,Math.ceil(settings.budget*1.24));
     slow=spare=0;cooldown=.66
   }
 }
 return settings
}
