// The numbers are local to a page. Progress and saved pins always
// refer to the original objects, even when completed rows are hidden.
import * as T from './trail.js';
const groupNames=['Schätze','Eicheln','Gold','Bauen','Wege'];
const symbols=['<path d="M3 9 8 3h8l5 6-9 12zM3 9h18M8 3l4 18 4-18"/>',
 '<use href="#acorn"/>','<path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"/>',
 '<path d="m4 20 9-11 3 3-9 10zM5 8l5-5 5 1 7 7-4 4-7-7z"/>',
 '<path d="m2 5 7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17M15 5v17"/>'];
const places={
 hazel:'Vor der hohlen Eiche',walnut:'Am Teichanfang',amber:'Hinter dem Teich',
 morel:'Farnweg am ersten Steg',wood:'Pilzpfad zwischen den Stegen',feather:'Ende des Farnwegs',
 crystal:'Sonnenhang',cap:'Farnsenke',cone:'Hochwald',drift:'Vor der ersten Moosstufe'
};
const acorns={nut:'Eichel am Weg',dig:'Vergrabene Eichel',high:'Eichel über dem Stamm',
 secret:'Eichel im Stamm',gold:'Goldene Eichel'};
const how={nut:'Laufe über die Eichel.',dig:'Grabe am Erdhügel.',high:'Springe über den Stamm.',
 secret:'Laufe durch den hohlen Stamm.',gold:'Springe auf 12 m Höhe zum Nachbarbaum.',
 part:'Nimm das Teil mit zum Bauplatz an der alten Eiche.',
 axe:'Grabe in der hohlen Eiche.',hammer:'Grabe in der Moosgrotte.'};
const byZ=(a,b)=>a.z-b.z;
const lists=[T.curios,T.finds.filter(o=>o.kind!=='gold').sort(byZ),
 T.finds.filter(o=>o.kind==='gold').sort(byZ),[...T.parts,...T.denTools]];
const locations=lists.flat();
export function progress(s){
 return locations.filter(o=>T.hasFind(s,o)).length+' von '+locations.length+' gefunden'
}
const metres=z=>z.toLocaleString('de-DE',{maximumFractionDigits:1})+' m';
const path=o=>o.den!=null?T.dens[o.den].name:o.side<0?'Farnweg':o.side>0?'Pilzpfad':
 Math.abs(o.z-T.OVER)<=T.HALF_DECK?'Holzbrücke':T.place({mode:'walk',z:o.z,side:0});
export function entries(s,group){
 const current=T.mapTarget(s);
 return (lists[group]||[]).map((item,i)=>{
   const {kind,key,x,z}=item,done=T.hasFind(s,item);
   const status=item===T.cargo(s)?'Auf dem Rücken':done?
     kind==='part'?'Am Stamm':kind==='curio'?'Im Kobel':'Gefunden':'Offen';
   const place=places[key]||item.place||path(item);
   const name=item.name||acorns[kind]||(kind==='hammer'?'Hammer':'Axt');
   const position=kind==='gold'?[z,T.partner(item).z].sort((a,b)=>a-b).map(metres).join(' / '):metres(z);
   const side=Math.abs(x)<.31?'in der Wegmitte':x<0?'links am Weg':'rechts am Weg';
   const action=kind==='part'&&T.cargo(s)&&!done?'Lege zuerst dein Teil am Stamm ab.':how[kind];
   const advice=kind==='curio'&&done?T.observations[key]:kind==='curio'?'Vom Start aus '+side+'.':action;
   return {item,number:i+1,name,place,position,advice,status,active:item===current,done}
 })
}
export function openChart(s,group,number,missing=false){
 const current=T.mapTarget(s);
 if(group==null)group=Math.max(0,lists.findIndex(items=>items.includes(current)));
 const all=entries(s,group);
 const rows=missing?all.filter(row=>!row.done):all;
 const selected=rows.find(row=>row.number===number)||rows.find(row=>row.active)||
   rows.find(row=>!row.done)||rows[0];
 return {group,all,rows,selected,missing}
}
const icon=n=>'<svg aria-hidden="true" viewBox="0 0 24 24">'+symbols[n]+'</svg>';
export function tabs(s,page){
 return groupNames.map((name,i)=>{
   const items=lists[i],count=items?items.filter(o=>T.hasFind(s,o)).length:0;
   const amount=items?count+' / '+items.length:'Kobel';
   return '<button type="button" data-page="'+i+'" aria-pressed="'+(page.group===i)+'">'+
    icon(i)+'<b>'+name+'</b><small>'+amount+'</small></button>'
 }).join('')
}
const numberTag=row=>'<i class="mapNumber">'+row.number+'</i>';
export function indexCard(page){
 if(page.group===4)return '';
 const {selected:r,rows,missing,all}=page;
 const visible=missing?'Alle zeigen':'Nur offene';
 const current=all.filter(o=>!o.done).length;
 let detail='<div class="allKept">Alle Fundorte dieser Seite entdeckt!</div>';
 if(r){
   const action=r.done?'<span class="mapKept">✓ '+r.status+'</span>':
     '<button type="button" class="mapFollow" data-follow="'+r.number+'">'+
       (r.active?'Spur beenden':'Spur folgen')+'</button>';
   detail='<div class="mapFocus" aria-live="polite"><div>'+numberTag(r)+'<b>'+r.name+
     '</b></div><div class="mapMeta">'+r.place+' · '+r.position+'</div><div class="mapNote"><span>'+r.advice+'</span>'+action+'</div></div>'
 }
 return detail+'<div class="mapTools"><b>'+current+' von '+all.length+' offen</b>'+
   '<button type="button" data-missing="toggle" aria-pressed="'+missing+'">'+visible+'</button></div>'+
   '<div class="mapList">'+rows.map(row=>
     '<button type="button" data-pin="'+row.number+'" aria-pressed="'+(row===r)+'" class="'+(row.done?'kept':'')+'">'+
     numberTag(row)+'<span>'+row.name+'<small>'+row.place+' · '+row.position+'</small></span>'+
     '<em>'+(row.active?'Spur':row.done?'✓':'›')+'</em></button>').join('')+'</div>'
}
