// Sample real presentation intervals, never the fixed physics tick. Give
// sustained slow frames priority, with a much longer recovery window.
export function renderingBudget(compact=false){
 const ceiling=compact?460000:890000,floor=246000;
 let estimate=1/60,missed=0,slow=0,spare=0,cooldown=0;
 const settings={ceiling,budget:ceiling,fine:!compact,sample};
 function sample(dt){
   if(!(dt>0&&dt<=.11))return;
   estimate+=(Math.min(dt,.067)-estimate)*(1-Math.exp(-dt*3.65));
   missed=dt>.038?Math.min(missed+1,12):Math.max(0,missed-2);
   if(cooldown>0){cooldown-=dt;return}
   // One expensive asset decode or a missed vsync is not a new speed.
   slow=estimate>.0217?slow+dt:Math.max(0,slow-dt*2);
   spare=estimate<.0178?spare+dt:0;
   if(missed>=9||slow>(estimate>.032?.54:1.04)){
     if(settings.fine&&estimate>.028)settings.fine=false;
     else if(settings.budget>floor)settings.budget=Math.max(floor,Math.round(settings.budget*.78));
     else settings.fine=false;
     missed=slow=spare=0;cooldown=.47
   }else if(spare>2.32){
     if(settings.budget===ceiling)settings.fine=!compact;
     else settings.budget=Math.min(ceiling,Math.ceil(settings.budget*1.24));
     slow=spare=0;cooldown=.66
   }
 }
 return settings
}
