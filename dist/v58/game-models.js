// Shared immutable models. Everglades uses snakes instead of a third shark.
import {loadSammy,createSammy} from './sammy2.js';
import * as THREE from '../three.module.js';
import {fetchModel} from '../v39/model-loader.js';
import {texturePair} from './surface-materials.js';
import {SKINS} from './progress.js';
const templates=new Map(),pending=new Map(),players=new WeakMap();
const sharkIds=['shark-a','shark-b',null,'shark-d'],gatorIds=['gator-a','gator-b','gator-c','gator-c'];
const expected={shark:['jaw','tail','finL','finR'],gator:['jaw','tail','finL','finR']};
function mobileMaterialDetail(model,id){
 // Reuse the game's small procedural material maps. No extra textures/network
 // fetches; texture instances are shared by all clones of a loaded template.
 if(!id.startsWith('gator-'))return;
 const bump=texturePair('gator').bumpMap.clone();bump.repeat.set(2,2);bump.needsUpdate=true;
 const seen=new Set();model.traverse(o=>{
  if(!o.isMesh||seen.has(o.material))return;const m=o.material;
  if(/hide|scute|ridge|reptile skin/i.test(m.name)&&o.geometry.getAttribute('uv')){
   seen.add(m);m.bumpMap=bump;m.bumpScale=.026;m.roughness=.60;m.needsUpdate=true;
  }
 });
}
async function load(id){
 if(templates.has(id))return templates.get(id);
 if(pending.has(id))return pending.get(id);
 pending.set(id,(async()=>{
  try{
   if(id==='sammy'){
    const geometry=await loadSammy();templates.set(id,geometry);return geometry;
   }
   const model=await fetchModel(new URL('../v54/models/'+id+'.glb.gz',import.meta.url));
   const required=expected[id.startsWith('shark')?'shark':'gator'];
   if(required.some(name=>!model.getObjectByName(name)))throw new Error('Named game pivots missing');
   mobileMaterialDetail(model,id);templates.set(id,model);return model;
  }catch(error){console.warn('Squirrel Splash: using preserved V37 model for '+id,error);return null;}
 })());return pending.get(id);
}
// Start during the countdown or crossing, before the first hazard arrives.
// Direct boss trials need only the first shark. Retries reuse cached templates.
export function prepareAnimals(stage,bossOnly=false){
 const index=stage-1;
 const ids=bossOnly?(stage===1?[sharkIds[0]]:[]):[sharkIds[index],gatorIds[index]];
 return Promise.all(ids.filter(Boolean).map(load));
}
function state(player){
 let s=players.get(player);
 if(!s){s={skinId:'sunny',model:null,promise:null};players.set(player,s)}
 return s;
}
export function setMobileSkin(player,skinId){
 const s=state(player),skin=SKINS.find(v=>v.id===skinId)||SKINS[0];
 s.skinId=skin.id;s.model?.setSkin(skin);return skin.id;
}
export function installMobilePlayer(player,{skinId='sunny'}={}){
 const s=state(player);setMobileSkin(player,skinId);
 if(!s.promise)s.promise=(async()=>{
  const geometry=await load('sammy');if(!geometry)return false;
  try{
   s.model=createSammy(geometry,player);setMobileSkin(player,s.skinId);
   player.craft.add(s.model.mesh);
   // Keep the animation handles but omit their fallback meshes from scene traversal.
   for(const v of [player.ski,player.rider,player.head,player.tail]){v.visible=false;v.removeFromParent()}
   return true;
  }catch(error){s.model=null;console.warn('Sammy 2.0: Ersatzmodell aktiv',error);return false}
 })();
 return s.promise;
}
export function syncMobilePlayer(player,pose){players.get(player)?.model?.update(pose)}
export function mobileObstacleModel(type,mapIndex,fallback){
 const idx=Math.max(0,Math.min(3,Number(mapIndex)|0));
 const id=type==='shark'?sharkIds[idx]:type==='alligator'?gatorIds[idx]:null;
 if(!id)return fallback();
 const template=templates.get(id);if(!template){void load(id);return fallback();}
 // Root is unscaled/untranslated for animateShark/animateCreature and collision
 // logic. Fit the new visual to the existing hazard footprint by uniform scale.
 const root=new THREE.Group(),visual=template.clone(true);visual.name='V39 mobile '+id;
 const shark=type==='shark';visual.scale.setScalar(shark?.754:.84);visual.position.set(0,shark?-.12:-.02,shark?.07:.05);
 const aliases=shark?{tail:'sharkTail',jaw:'sharkJaw',finL:'sharkFinL',finR:'sharkFinR'}:{tail:'alligatorTail',jaw:'alligatorJaw'};
 for(const [name,alias] of Object.entries(aliases))visual.getObjectByName(name).name=alias;
 root.add(visual);root.userData.mobileModelId=id;return root;
}
