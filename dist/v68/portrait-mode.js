// One portrait coordinate system for the menus, WebGL course and forest.
(()=>{
  const root=document.documentElement;
  const touch=matchMedia('(any-pointer: coarse)');
  const screenView=window.portraitView={width:0,height:0,left:0,blocked:false};
  const phone=()=>touch.matches || (navigator.maxTouchPoints>0 && !matchMedia('(hover: hover)').matches);
  function measure(){
    const w=innerWidth,h=innerHeight;
    if(w<1||h<1)return;
    const blocked=w>=h && (phone() || h<500);
    // In a wide desktop window use a centred, phone-shaped playing field.
    const width=Math.min(w,Math.round(h*(w>=h ? .60 : .80)));
    screenView.width=width;
    screenView.left=(w-width)/2;
    screenView.height=h;
    root.style.setProperty('--play-width',width+'px');
    root.style.setProperty('--play-left',screenView.left+'px');
    root.style.setProperty('--play-height',h+'px');
    root.style.setProperty('--vw',width*.01+'px');
    root.toggleAttribute('data-framed',w>width);
    if(blocked!==screenView.blocked){
      screenView.blocked=blocked;
      root.toggleAttribute('data-turn',blocked);
      if(blocked)document.activeElement?.blur?.();
      window.dispatchEvent(new Event('portraitchange'));
    }
  }
  measure();
  addEventListener('resize',measure);
  addEventListener('pageshow',measure);
  touch.addEventListener?.('change',measure);
  for(const name of ['keydown','keyup','click','pointerdown','pointermove','pointerup']){
    addEventListener(name,e=>{
      if(!screenView.blocked || e.ctrlKey || e.metaKey)return;
      e.stopImmediatePropagation();
      if(e.cancelable)e.preventDefault();
    },true);
  }
  document.addEventListener('DOMContentLoaded',()=>{
    const hint=document.createElement('aside');
    hint.id='portrait-note';
    hint.setAttribute('role','status');
    hint.innerHTML='<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="18" y="5" width="28" height="54" rx="6"/><path d="M29 52h6M10 19C0 30 5 43 12 47m-8 0h8v-8M54 45c10-11 5-24-2-28m8 0h-8v8"/></svg><strong>Bitte dreh dein Gerät</strong><span>Du spielst im Hochformat.</span>';
    document.body.append(hint);
  },{once:true});
  document.addEventListener('fullscreenchange',()=>{
    if(!document.fullscreenElement||!phone())return;
    try{window.screen?.orientation?.lock?.('portrait').catch(()=>{})}catch{}
  });
})();
