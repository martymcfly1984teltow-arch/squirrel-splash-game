// A portable copy of the gameplay records. Browser and audio
// preferences remain local. Nothing is sent to a server.
import * as T from './trail.js';
import {COMPLETED} from './progress.js';

export function encode(checkpoint,album,hammer,completed){
 // A completed game may have started a new, empty collection.
 const past=completed&&!T.completeSet({album});
 return JSON.stringify({game:'sammy-waldlauf',format:1,checkpoint,album,hammer,completed:completed&&!past,...past?{previousWin:true}:{}})
}
export function decode(text){
 const raw=JSON.parse(text);
 if(raw?.game!=='sammy-waldlauf'||raw.format!==1||typeof raw.hammer!=='boolean'||typeof raw.completed!=='boolean')throw Error('format');
 const album=T.archive(raw.album);
 if(['timber','timberCount'].some(k=>raw.album?.[k]!==album[k]))throw Error('timber');
 if(Object.entries(album).some(([k,v])=>k==='pin'?
   Object.keys(v).some(name=>raw.album.pin?.[name]!==v[name]):raw.album?.[k]!==v))throw Error('album');
 if(['plan','kit','sling','valley'].some(k=>raw.album?.[k]!==album[k])||raw.album?.pin&&!album.pin)throw Error('kit');
 if(['delivered','cargo','built'].some(k=>raw.album[k]!==album[k])||album.built&&!raw.hammer)throw Error('workshop');
 if(raw.completed&&!T.completeSet({album}))throw Error('incomplete');
 const p=raw.checkpoint;
 // V15 and earlier checkpoints did not have an axe field.
 if(p?.axe!==undefined&&typeof p.axe!=='boolean')throw Error('tool');
 if(p?.v!==1||![T.LENGTH,T.LEGACY_LENGTH].includes(p.length)||p.realm!=='wild'||!Number.isFinite(p.x)||!T.validLane(p.z,p.x,p.bridge)||
   !Number.isFinite(p.z)||p.z<0||p.z>p.length||!Array.isArray(p.found))throw Error('position');
 const state=T.create({...p,album});
 if(p.banked!==undefined&&p.banked!==((state.homeRun||state).banked||0))throw Error('basket');
 if(state.found.length!==p.found.length||!Number.isFinite(state.z)||!Number.isFinite(state.x))throw Error('finds');
 // Rebuild the stationary pose from validated fields. Never replay a jump,
 // a half-complete dig, or arbitrary data supplied in the file.
 const checkpoint=T.snapshot(state);
 checkpoint.hammer=raw.hammer;checkpoint.album=album;
 return {checkpoint,album,hammer:raw.hammer,completed:raw.completed||raw.previousWin===true}
}
export function commit(storage,record){
 if(!storage)throw Error('storage');
 const values=[[T.SAVE,JSON.stringify(record.checkpoint)],[T.NEST,JSON.stringify(record.album)],
   [T.HAMMER,record.hammer?'found':null],[T.AXE,record.checkpoint.axe?'found':null],[COMPLETED,record.completed?'won':null]];
 const original=values.map(([k])=>[k,storage.getItem(k)]);
 const write=([k,v])=>v===null?storage.removeItem(k):storage.setItem(k,v);
 let count=0;
 try{for(const entry of values){write(entry);count++}}
 catch(e){
   while(count>0){try{write(original[--count])}catch{}}
   throw e
 }
}
export function restart(store,book,completed,paceId){
 const fresh=T.create();
 fresh.album=T.archive({...book,fernStar:false,tracked:null,marker:null,pin:null,plan:false,kit:0,sling:false,items:0,gold:0,cargo:0,delivered:0,built:false,valley:0,gems:(book.gems||0)&~(31<<5)});
 if([0,1,2].includes(paceId))fresh.paceId=paceId;
 const record={album:fresh.album,checkpoint:T.snapshot(fresh),hammer:false,completed};
 // Replace the trail, shelf and both tool flags together.
 if(store)commit(store,record);
 return record
}
export function download(data){
 const link=document.createElement('a');
 const url=URL.createObjectURL(new Blob([data],{type:'application/json'}));
 link.href=url;link.download='Sammy-Waldlauf-V52-Spielstand.json';
 document.body.append(link);link.click();link.remove();
 setTimeout(()=>URL.revokeObjectURL(url),30000)
}
