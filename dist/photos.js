// The local gallery is separate from the small, portable gameplay records.
// Keep blobs out of localStorage. The browser commits one edit at a time.
let opening;
function openAlbum(){
 if(!opening)opening=new Promise((resolve,reject)=>{
   const request=indexedDB.open('sammy-waldlauf.photos',1);
   request.onupgradeneeded=()=>request.result.createObjectStore('pictures',{keyPath:'id',autoIncrement:true});
   request.onsuccess=()=>{
     const db=request.result;
     db.onversionchange=()=>{db.close();opening=null};
     resolve(db)
   };
   request.onerror=()=>reject(request.error);
   request.onblocked=()=>reject(Error('blocked'))
 }).catch(error=>{opening=null;throw error});
 return opening
}
async function withStore(mode,fn){
 const db=await openAlbum();
 return new Promise((resolve,reject)=>{
   const tx=db.transaction('pictures',mode);
   const request=fn(tx.objectStore('pictures'));
   tx.oncomplete=()=>resolve(request.result);
   tx.onabort=()=>reject(tx.error||Error('album'))
 })
}
export const save=entry=>withStore('readwrite',store=>store.add(entry));
export const remove=id=>withStore('readwrite',store=>store.delete(id));
export const list=()=>withStore('readonly',store=>store.getAll()).then(items=>items.reverse());
export function download(entry){
 const url=URL.createObjectURL(entry.blob);
 const a=document.createElement('a');
 a.href=url;a.download='Sammy-Tag-'+entry.day+'-'+entry.date+'.png';
 document.body.append(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),20000)
}
export function gallery(root){
 const urls=[],cache=new Map();
 let closed=false;
 function reset(){
   for(const url of urls)URL.revokeObjectURL(url);
   urls.length=0;cache.clear();root.replaceChildren()
 }
 function tag(parent,type,text,css){
   const el=document.createElement(type);
   if(css)el.className=css;
   if(text)el.textContent=text;
   parent.append(el);return el
 }
 function button(parent,text,handler){
   const b=tag(parent,'button',text,'viewChoice');b.type='button';b.onclick=handler;
   return b
 }
 function image(parent,item,alt=item.place){
   let url=cache.get(item.id);
   if(!url){url=URL.createObjectURL(item.blob);urls.push(url);cache.set(item.id,url)}
   const pic=tag(parent,'img');pic.alt=alt;pic.loading='lazy';pic.src=url
 }
 function detail(item){
   root.replaceChildren();
   const title=tag(root,'p',item.place+' · Tag '+item.day,'pictureTitle');
   title.tabIndex=-1;
   const box=tag(root,'div','','fullPicture');image(box,item);
   const actions=tag(root,'div','','pictureActions');
   button(actions,'Alle Fotos',()=>show(item.id));
   button(actions,'Herunterladen',()=>download(item));
   button(actions,'Löschen',()=>{
     actions.replaceChildren();
     tag(actions,'p','Dieses Foto aus dem Album löschen?');
     button(actions,'Behalten',()=>detail(item)).focus();
     button(actions,'Foto löschen',async e=>{
       e.currentTarget.disabled=true;
       try{await remove(item.id);if(!closed)show()}
       catch{if(!closed)tag(actions,'p','Löschen fehlgeschlagen.')}
     })
   });
   title.focus()
 }
 async function show(focus){
   reset();tag(root,'p','Album wird geöffnet …');
   let items;
   try{items=await list()}catch{
     if(!closed)root.textContent='Dieses Gerät erlaubt derzeit kein lokales Fotoalbum. Im Fotomodus kannst du Bilder direkt herunterladen.';
     return
   }
   if(closed)return;
   root.replaceChildren();
   tag(root,'p',items.length?'Nur in diesem Browser · Zum Vergrößern antippen.':'Noch keine Bilder. Wähle in der Pause „Fotomodus“ und dann „Ins Fotoalbum“.');
   const grid=tag(root,'div','','pictureGrid');
   for(const item of items){
     const tile=button(grid,'',()=>detail(item));
     image(tile,item,'');
     tag(tile,'span',item.place);tag(tile,'small','Tag '+item.day);
     if(item.id===focus)tile.focus()
   }
 }
 show();
 return ()=>{closed=true;reset()}
}
