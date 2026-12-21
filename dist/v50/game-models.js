// Real V39 Blender geometry, simplified for V40 mobile play. Models are purely
// visual descendants: original simulation roots, colliders and old animations
// do not change. On loading failure or unsupported gzip, V37 visuals stay active.
import * as THREE from '../three.module.js';
import {fetchModel} from '../v39/model-loader.js';
import {texturePair} from './surface-materials.js';
import {SKINS} from './progress.js';
export const MOBILE_MODEL_IDS=Object.freeze(['sammy','shark-a','shark-b','shark-c','shark-d','gator-a','gator-b','gator-c']);
const templates=new Map(),pending=new Map(),players=new WeakMap();
const sharkIds=['shark-a','shark-b','shark-c','shark-d'],gatorIds=['gator-a','gator-b','gator-c','gator-c'];
const expected={sammy:['head','tail','body','ski','armL','armR'],shark:['jaw','tail','finL','finR'],gator:['jaw','tail','finL','finR']};
function mobileMaterialDetail(model,id){
 // Reuse the game's small procedural material maps. No extra textures/network
 // fetches; texture instances are shared by all clones of a loaded template.
 const sammy=id==='sammy',gator=id.startsWith('gator-');if(!sammy&&!gator)return;
 const pair=texturePair(sammy?'fur':'gator');const albedo=pair.map.clone(),bump=pair.bumpMap.clone();
 for(const t of [albedo,bump]){t.repeat.set(sammy?3.3:2,sammy?1.8:2);t.needsUpdate=true;}
 const seen=new Set();model.traverse(o=>{
  if(!o.isMesh||seen.has(o.material))return;const m=o.material;
  if(sammy&&/fur/i.test(m.name)){
   seen.add(m);m.roughness=.91;m.clearcoat=0;m.sheen=.40;m.sheenRoughness=.8;m.sheenColor.set(0xa66c38);
   if(o.geometry.getAttribute('uv')&&!/strand/i.test(m.name)){m.map=albedo;m.bumpMap=bump;m.bumpScale=.021;}m.needsUpdate=true;
  }else if(gator&&/hide|scute|ridge|reptile skin/i.test(m.name)&&o.geometry.getAttribute('uv')){
   seen.add(m);m.bumpMap=bump;m.bumpScale=.026;m.roughness=.60;m.needsUpdate=true;
  }
 });
}
async function load(id){
 if(templates.has(id))return templates.get(id);
 if(pending.has(id))return pending.get(id);
 pending.set(id,(async()=>{
  try{
   const model=await fetchModel(new URL('./models/'+id+'.glb.gz',import.meta.url));
   const required=expected[id==='sammy'?'sammy':id.startsWith('shark')?'shark':'gator'];
   if(required.some(name=>!model.getObjectByName(name)))throw new Error('Named game pivots missing');
   mobileMaterialDetail(model,id);templates.set(id,model);return model;
  }catch(error){console.warn('Squirrel Splash: using preserved V37 model for '+id,error);return null;}
 })());return pending.get(id);
}
let loading;
export function preloadMobileModels(){
 if(!loading)loading=(async()=>{
  // Player first, then current stages. Keep CPU/gzip parsing bursts bounded.
  await load('sammy');for(let i=0;i<4;i++){await Promise.all([load(sharkIds[i]),load(gatorIds[i])]);}
  return MOBILE_MODEL_IDS.filter(id=>templates.has(id));
 })();return loading;
}
function state(player){let s=players.get(player);if(!s){s={skinId:'sunny',model:null,promise:null,paint:[]};players.set(player,s)}return s;}
export function setMobileSkin(player,skinId){
 const s=state(player);s.skinId=skinId;
 const skin=SKINS.find(v=>v.id===skinId)||SKINS[0];
 for(const {material,original,key} of s.paint){if(skin.id==='sunny')material.color.copy(original);else material.color.setHex(skin[key]);}
 return skin.id;
}
export function installMobilePlayer(player,{reflect=()=>{},skinId='sunny'}={}){
 const s=state(player);s.skinId=skinId;if(s.promise)return s.promise;
 s.fallbackNeutral={headY:player.head.position.y,headZ:player.head.position.z,tailY:player.tail.position.y};
 s.promise=(async()=>{
  const source=await load('sammy');if(!source)return false;
  const visual=source.clone(true);
  try{
   // V39 workshop faces +Z; gameplay goes -Z. Apply a single uniform display
   // scale (~92% in parent-local coordinates), keeping original V39 ratios.
   visual.name='V39 mobile player';visual.rotation.y=Math.PI;visual.scale.setScalar(.92);visual.position.set(0,-.09,0);
   s.parts=Object.fromEntries(expected.sammy.map(name=>[name,visual.getObjectByName(name)]));
   s.neutral={headY:s.parts.head.position.y,headZ:s.parts.head.position.z,tailY:s.parts.tail.position.y};
   s.oldArm=player.rider.getObjectByName('sammyCelebrationArm');
   // Preserve V39 default paint; other unlocked skins follow existing palette.
   const colors=new Map();s.parts.ski.traverse(o=>{
    if(!o.isMesh)return;
    const key=/Lacquered red hull/i.test(o.material.name)?'a':/Golden yellow hull/i.test(o.material.name)?'d':null;
    if(!key)return;if(!colors.has(o.material)){const original=o.material.color.clone(),material=o.material.clone();colors.set(o.material,material);s.paint.push({material,original,key});}o.material=colors.get(o.material);
   });
   s.model=visual;setMobileSkin(player,s.skinId);reflect(visual);player.craft.add(visual);syncMobilePlayer(player);
   for(const v of [player.ski,player.rider,player.head,player.tail])v.visible=false;
   return true;
  }catch(error){visual.removeFromParent();s.model=null;for(const v of [player.ski,player.rider,player.head,player.tail])v.visible=true;console.warn('Squirrel Splash: V39 player fallback',error);return false;}
 })();return s.promise;
}
export function syncMobilePlayer(player){
 const s=players.get(player);if(!s?.model)return;
 const p=s.parts,h=player.head,t=player.tail,b=player.rider;
 // Mirror signed local rotation/translation through the 180-degree model
 // orientation. The original V37 pose controller remains authoritative.
 p.head.position.y=s.neutral.headY+(h.position.y-s.fallbackNeutral.headY);
 p.head.position.z=s.neutral.headZ-(h.position.z-s.fallbackNeutral.headZ);
 p.head.rotation.set(-h.rotation.x,h.rotation.y-Math.PI,-h.rotation.z);
 p.tail.position.y=s.neutral.tailY+(t.position.y-s.fallbackNeutral.tailY);
 p.tail.rotation.set(-t.rotation.x,t.rotation.y,-t.rotation.z);
 p.body.rotation.set(-b.rotation.x,b.rotation.y,-b.rotation.z);
 if(s.oldArm){p.armL.rotation.set(-s.oldArm.rotation.x,s.oldArm.rotation.y,s.oldArm.rotation.z);}
 // Right arm holds the handlebar as in the approved design.
 p.armR.rotation.set(0,0,0);
}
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
