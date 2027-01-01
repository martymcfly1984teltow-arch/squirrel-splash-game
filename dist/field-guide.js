// The numbers are local to a page. Progress and saved pins always
// refer to the original objects, even when completed rows are hidden.
import * as T from './trail.js';
import {treasureIcon} from './field-map.js';
export {controls} from './atlas-controls.js';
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
const itemsFor=(s,i)=>i===3?[...lists[i],...T.kitFinds(s)]:lists[i];
export function progress(s){
 const visible=[...locations,...T.kitFinds(s)];
 return visible.filter(o=>T.hasFind(s,o)).length+' von '+visible.length+' gefunden'
}
const metres=z=>z.toLocaleString('de-DE',{maximumFractionDigits:1})+' m';
const path=o=>o.den!=null?T.dens[o.den].name:o.side<0?'Farnweg':o.side>0?'Pilzpfad':
 Math.abs(o.z-T.OVER)<=T.HALF_DECK?'Holzbrücke':T.place({mode:'walk',z:o.z,side:0});
// Distances are along the route, never a shortcut across the figure
// eight. The clearing returns Sammy to the saved forest station.
export function distanceTo(s,item){
 const run=s.homeRun||s;
 const p=T.high(run)?T.crownPosition(run):run;
 const o=T.targetPoint(run,item),side=T.targetLane(item);
 const leg=(a,z)=>Math.hypot(a.z-z,a.x);
 const across=run.side&&side&&side!==run.side;
 const walk=across?Math.min(...T.LINKS.map(z=>leg(p,z)+2*T.split(z)+leg(o,z))):
   Math.hypot(p.z-o.z,p.x-o.x);
 const climb=item.kind==='kit'&&item.band!=null?4*(1+item.band):0;
 const onOak=climb&&run.tree?.id===item.tree;
 return walk+(onOak?Math.abs(run.alt-climb):climb)
}
export function entries(s,group){
 const current=T.mapTarget(s);
 return (itemsFor(s,group)||[]).map((item,i)=>{
   const {kind,key,x,z}=item,done=T.hasFind(s,item);
   const status=item===T.cargo(s)?'Auf dem Rücken':done?
     kind==='part'?'Am Stamm':kind==='curio'?'Im Kobel':'Gefunden':'Offen';
   const place=places[key]||item.place||path(item);
   const name=item.name||acorns[kind]||(kind==='hammer'?'Hammer':'Axt');
   const position=kind==='gold'?[z,T.partner(item).z].sort((a,b)=>a-b).map(metres).join(' / '):metres(z);
   const side=Math.abs(x)<.31?'in der Wegmitte':x<0?'links am Weg':'rechts am Weg';
   const action=kind==='part'&&T.cargo(s)&&!done?'Lege zuerst dein Teil am Stamm ab.':item.advice||how[kind];
   const advice=kind==='curio'&&done?T.observations[key]:kind==='curio'?'Vom Start aus '+side+'.':action;
   const metresAway=Math.round(distanceTo(s,item));
   const distance=(s.homeRun?'Ab Waldweg · ':'')+(metresAway?'noch '+metresAway+' m':'Vor Ort');
   return {item,number:i+1,name,place,position,advice,status,active:item===current,done,distance}
 })
}
export function openChart(s,group,number,missing=false){
 const current=T.mapTarget(s);
 if(group==null)group=Math.max(0,lists.findIndex((_,i)=>itemsFor(s,i).includes(current)));
 const all=entries(s,group);
 const rows=missing?all.filter(row=>!row.done):all;
 const selected=rows.find(row=>row.number===number)||rows.find(row=>row.active)||
   rows.find(row=>!row.done&&row.item.kind==='kit')||rows.find(row=>!row.done)||rows[0];
 return {group,all,rows,selected,missing,ascent:!!s.ascent,sling:T.hasSling(s),built:!!s.album.built}
}
const icon=n=>'<svg aria-hidden="true" viewBox="0 0 24 24">'+symbols[n]+'</svg>';
export function tabs(s,page){
 return groupNames.map((name,i)=>{
   const items=itemsFor(s,i),count=items?items.filter(o=>T.hasFind(s,o)).length:0;
   const amount=items?count+' / '+items.length:'Kobel';
   return '<button type="button" data-page="'+i+'" aria-pressed="'+(page.group===i)+'">'+
    icon(i)+'<b>'+name+'</b><small>'+amount+'</small></button>'
 }).join('')
}
const numberTag=row=>'<i class="mapNumber">'+row.number+'</i>';
const illustrated=row=>['curio','kit'].includes(row.item.kind);
function badge(row){
 if(!illustrated(row))return numberTag(row);
 return '<span class="sketch">'+
    '<canvas aria-hidden="true" width="100" height="100" data-sketch="'+row.item.key+'"></canvas>'+
    numberTag(row)+'</span>'
}
export function illustrate(root){
 for(const c of root.querySelectorAll?.('canvas[data-sketch]')||[]){
   treasureIcon(c.getContext('2d'),c.dataset.sketch,50,50,90)
 }
}
function planNote(page){
 if(page.group!==3)return '';
 const supplies=page.all.filter(row=>row.item.kind==='kit');
 if(!supplies.length){
   const climb=page.ascent?'':'<button type="button" class="viewChoice" data-trip="tree">Eiche erklimmen</button>';
   return '<div class="planHint"><canvas width="100" height="100" data-sketch="plan" aria-hidden="true"></canvas>'+
     '<span>Hol dir den Bauplan auf der Plattform von Sammys Eiche in 12 m Höhe.</span>'+climb+'</div>'
 }
 const found=supplies.filter(row=>row.done).length;
 const choices=page.rows.filter(r=>r.item.kind==='kit').map(r=>
   '<button type="button" data-pin="'+r.number+'" aria-pressed="'+(page.selected===r)+'">'+
   (r.done?'✓ ':r.number+' · ')+r.name+'</button>').join('');
 const bench=found===4&&!page.sling?'<button type="button" data-trip="bench">'+(page.built?'Zur Werkbank':'Zum Bauplatz')+'</button>':'';
 return '<div class="kitPins"><b>Zwille · '+(page.sling?'am Gurt':found+' von 4 Teilen')+'</b>'+
   (choices?'<div>'+choices+'</div>':'')+'<div><button type="button" data-pattern="open">Bauplan ansehen</button>'+bench+'</div></div>'
}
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
   const tag='<span class="mapDistance" title="Ungefähre Entfernung zum Ziel">'+
     '<svg aria-hidden="true"><use href="#tracks"/></svg>'+r.distance+'</span>';
   detail='<div class="mapFocus" aria-live="polite"><div>'+badge(r)+'<div class="mapCaption"><b>'+r.name+
     '</b><div class="mapMeta">'+r.place+' · '+r.position+'</div></div>'+tag+'</div>'+
     '<div class="mapNote"><span>'+r.advice+'</span>'+action+'</div></div>'
 }
 return detail+planNote(page)+'<div class="mapTools"><b>'+current+' von '+all.length+' offen</b>'+
   '<button type="button" data-missing="toggle" aria-pressed="'+missing+'">'+visible+'</button></div>'+
   '<div class="mapList">'+rows.map(row=>
     '<button type="button" data-pin="'+row.number+'" aria-pressed="'+(row===r)+'" class="'+(row.done?'kept':'')+'">'+
     badge(row)+'<span>'+row.name+'<small>'+row.place+' · '+row.position+'</small></span>'+
     '<em>'+(row.active?'Spur':row.done?'✓':'›')+'</em></button>').join('')+'</div>'
}
