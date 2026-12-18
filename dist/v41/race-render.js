import * as THREE from '../three.module.js';
import {TRACK,HALF_WIDTH,OBJECTS,MAX_SPEED} from './race-core.js';
import {createSunnyPlayer,setJetSkin} from './sunny-player.js';
import {createSammyAnimation} from './ride-animation.js';
import {obstacleModel} from './obstacles.js';
import {makeRampVisual,addContactShadow} from './visual-upgrades.js';
import {animateCreature} from './creatures.js';
import {createCrateBreak} from './crate-break.js';
const TAU=Math.PI*2;
const material=(color,roughness=.65,metalness=0,extra={})=>new THREE.MeshStandardMaterial({color,roughness,metalness,...extra});
const mesh=(g,geo,mat,x=0,y=0,z=0)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);g.add(m);return m};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const sunDir=new THREE.Vector3(-.6,.76,-.38).normalize();
const fogColor=new THREE.Color(0xb9e8ef);
function random(seed=845){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
const waveUniforms={time:{value:0},sun:{value:sunDir}};
function waterMaterial(course=false){
 return new THREE.ShaderMaterial({uniforms:{...waveUniforms,course:{value:course?1:0}},side:THREE.DoubleSide,
 vertexShader:`varying vec3 world;varying float side;attribute float lane;void main(){world=(modelMatrix*vec4(position,1.)).xyz;side=lane;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,
 fragmentShader:`uniform float time,course;uniform vec3 sun;varying vec3 world;varying float side;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
 void main(){vec2 p=world.xz;float t=time;
 float a=sin(dot(p,vec2(.73,.41))+t*1.1),b=sin(dot(p,vec2(1.38,-.94))-t*1.45),c=sin(dot(p,vec2(2.6,.71))+t*1.9);
 vec3 N=normalize(vec3(.13*cos(dot(p,vec2(.73,.41))+t*1.1)+.065*b+.025*c,1.,.11*a-.075*cos(dot(p,vec2(1.38,-.94))-t*1.45)));
 vec3 V=normalize(cameraPosition-world),R=reflect(-V,N);
 float fresnel=pow(1.-clamp(dot(N,V),0.,1.),3.2);
 float pattern=noise(p*.27+vec2(t*.06,-t*.04))*.65+noise(p*.93)*.35;
 vec3 open=mix(vec3(.019,.37,.49),vec3(.11,.67,.67),pattern);
 float edge=smoothstep(.57,1.,abs(side));
 vec3 route=mix(vec3(.018,.40,.56),vec3(.18,.78,.70),edge*.86);
 route=mix(route,vec3(.11,.65,.68),pattern*.34);
 vec3 base=mix(open,route,course);
 float rip=pow(.5+.5*sin(p.x*3.2+p.y*.89+1.6*sin(p.y*1.5)+t*.65),11.)*pow(.5+.5*sin(p.y*1.8+p.x*.54-t*.25),6.);
 base+=vec3(.17,.24,.18)*rip*(.75+edge*.45);
 vec3 sky=mix(vec3(.75,.91,.97),vec3(.12,.48,.84),clamp(R.y,0.,1.));
 vec3 col=mix(base,sky,fresnel*.67+.07);
 float glint=pow(max(0.,dot(reflect(-sun,N),V)),80.)*.82+pow(max(0.,dot(reflect(-sun,N),V)),9.)*.14;
 col+=vec3(1.,.91,.73)*glint;
 float line=smoothstep(.92,.975,abs(side))*(1.-smoothstep(.988,1.,abs(side)));
 col=mix(col,vec3(.70,.98,.92),line*course*(.26+.2*pattern));
 float distant=smoothstep(85.,320.,length(cameraPosition-world));col=mix(col,vec3(.64,.85,.91),distant*.84);
 gl_FragColor=vec4(col,1.);}`});
}
function buildWater(scene,track){
 const sea=new THREE.PlaneGeometry(2300,2300,1,1);sea.rotateX(-Math.PI/2);sea.setAttribute('lane',new THREE.BufferAttribute(new Float32Array(sea.attributes.position.count),1));
 mesh(scene,sea,waterMaterial(false),30,0,-10);
 const n=Math.ceil(track.length/1.35),pos=[],side=[],idx=[];
 for(let i=0;i<=n;i++){const p=track.pose(i*track.length/n);for(let j=0;j<=4;j++){const v=j/2-1;pos.push(p.x+p.rx*HALF_WIDTH*v,.035,p.z+p.rz*HALF_WIDTH*v);side.push(v)}}
 for(let i=0;i<n;i++)for(let j=0;j<4;j++){const a=i*5+j,b=a+5;idx.push(a,b,a+1,a+1,b,b+1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('lane',new THREE.Float32BufferAttribute(side,1));g.setIndex(idx);g.computeVertexNormals();mesh(scene,g,waterMaterial(true));
}
function makeSky(scene){
 const sky=mesh(scene,new THREE.SphereGeometry(1100,24,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{sun:{value:sunDir}},vertexShader:`varying vec3 q;void main(){q=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec3 q;uniform vec3 sun;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}void main(){vec3 d=normalize(q);float y=clamp(d.y,0.,1.);vec3 c=mix(vec3(.79,.92,.97),vec3(.10,.43,.81),pow(y,.56));vec2 p=d.xz/max(.13,d.y+.13)*4.;float cloud=n(p)*.55+n(p*2.15)*.27+n(p*4.5)*.11;float w=smoothstep(.54,.77,cloud)*smoothstep(.025,.17,y)*(1.-smoothstep(.48,.91,y));c=mix(c,vec3(.99,.98,.94),w*.9);float glow=pow(max(0.,dot(d,sun)),27.);c+=vec3(.20,.17,.09)*glow;gl_FragColor=vec4(c,1.);}`}),0,0,0);
 sky.frustumCulled=false;return sky;
}
function instanced(scene,geometry,mat,items){
 const m=new THREE.InstancedMesh(geometry,mat,items.length),o=new THREE.Object3D();
 items.forEach((v,i)=>{o.position.set(v.x,v.y,v.z);o.rotation.set(v.ax||0,v.ay||0,v.az||0);o.scale.set(v.sx??1,v.sy??1,v.sz??1);o.updateMatrix();m.setMatrixAt(i,o.matrix);if(v.color)m.setColorAt(i,new THREE.Color(v.color))});
 m.instanceMatrix.needsUpdate=true;scene.add(m);return m;
}
function buildBuoys(scene,track){
 const red=[],green=[],bands=[],caps=[],markers=[];
 const count=Math.floor(track.length/9.8);
 for(let i=0;i<count;i++){const s=i*track.length/count;
  for(const sign of [-1,1]){const p=track.pose(s,sign*(HALF_WIDTH+.8));(sign<0?red:green).push({x:p.x,y:.23,z:p.z});bands.push({x:p.x,y:.65,z:p.z});caps.push({x:p.x,y:1.04,z:p.z})}
  if(i%3===0){const p=track.pose(s);markers.push({x:p.x,y:.057,z:p.z,ay:Math.atan2(-p.tx,-p.tz),sx:.83,sz:1.05})}
 }
 const body=new THREE.CylinderGeometry(.28,.62,.48,10),band=new THREE.CylinderGeometry(.23,.31,.38,10),cap=new THREE.SphereGeometry(.19,9,7);
 instanced(scene,body,material(0xd94e32,.43,.14),red);instanced(scene,body,material(0x24b77e,.43,.14),green);
 instanced(scene,band,material(0xfff2d4,.47),bands);instanced(scene,cap,material(0xffdb83,.4,.1,{emissive:0x9d6130,emissiveIntensity:.3}),caps);
 // Subtle twin chevrons in the water indicate travel direction, not a lane lock.
 const arrow=new THREE.BufferGeometry();
 arrow.setAttribute('position',new THREE.Float32BufferAttribute([-.95,0,.7,0,0,-.7,.95,0,.7,.52,0,.7,0,0,-.13,-.52,0,.7],3));arrow.setIndex([0,1,5,1,4,5,1,2,4,2,3,4]);arrow.computeVertexNormals();
 instanced(scene,arrow,new THREE.MeshBasicMaterial({color:0xb8f7ed,transparent:true,opacity:.32,side:THREE.DoubleSide,depthWrite:false}),markers);
}
function islandMesh(scene,x,z,r,seed){
 const rand=random(seed),n=38,shapes=Array.from({length:n},()=>.92+rand()*.16),rings=[{r:1.1,y:-.09,c:0x6ababe},{r:1,y:.04,c:0xe9d99d},{r:.86,y:.42,c:0xffe6af},{r:.67,y:.84,c:0x88af61},{r:.31,y:1.33,c:0x659449},{r:0,y:1.43,c:0x79a85c}];
 const pos=[],colors=[],idx=[];
 for(const a of rings)for(let i=0;i<n;i++){const ang=TAU*i/n,k=shapes[i],col=new THREE.Color(a.c).multiplyScalar(.92+rand()*.14);pos.push(x+Math.cos(ang)*r*k*a.r,a.y*(r/22)**.36,z+Math.sin(ang)*r*.83*k*a.r);colors.push(col.r,col.g,col.b)}
 for(let j=0;j<rings.length-1;j++)for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n;idx.push(a,a+n,b,b,a+n,b+n)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setIndex(idx);g.computeVertexNormals();mesh(scene,g,new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.92}));
}
function leafGeometry(){
 const p=[],indices=[],n=12;for(let i=0;i<=n;i++){const t=i/n,w=Math.sin(t*Math.PI)**.8*.48*(1-t*.23),y=Math.sin(t*Math.PI)*.52-t*t*.64,z=-t*3.5;p.push(-w,y,z,0,y+.105*Math.sin(Math.PI*t),z,w,y,z)}
 for(let i=0;i<n;i++)for(let j=0;j<2;j++){const a=i*3+j,b=a+3;indices.push(a,b,a+1,a+1,b,b+1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(indices);g.computeVertexNormals();return g;
}
function buildIslands(scene,track){
 const rand=random(361),sites=[];
 const candidates=[[30,-27],[36,-90],[69,41],[4,21],[59,88],[-93,-103],[-90,-32],[-42,53],[-9,-180],[61,-184],[155,-112],[171,-37],[176,45],[116,156],[28,161],[-33,131],[-112,55],[-127,-145],[193,130],[190,-165],[-155,135],[-170,-50],[241,-67]];
 for(const [x,z] of candidates){const max=track.clearance(x,z)-HALF_WIDTH-6;const r=Math.min(34,Math.max(0,max/1.22),15+rand()*19);if(r<8||sites.some(s=>Math.hypot(x-s.x,z-s.z)<(r+s.r)*.88))continue;sites.push({x,z,r})}
 const trunks=[],leaves=[],shrubs=[],rocks=[];
 for(let j=0;j<sites.length;j++){
  const {x,z,r}=sites[j];islandMesh(scene,x,z,r,147+j*27);
  const number=Math.floor(r*.49);
  for(let i=0;i<number;i++){
   const angle=rand()*TAU,radius=Math.sqrt(rand())*r*.65,px=x+Math.cos(angle)*radius,pz=z+Math.sin(angle)*radius*.75;
   const h=3.1+rand()*3.5,y=.7+(.45*(1-radius/r)),lean=(rand()-.5)*.25,ay=rand()*TAU;
   trunks.push({x:px,y:y+h*.5,z:pz,sy:h,az:lean,ay,sx:.9+rand()*.25,sz:1});
   const topX=px-Math.sin(lean)*h*.48,topY=y+Math.cos(lean)*h,zTop=pz;
   for(let f=0;f<7;f++){const scale=.71+rand()*.44;leaves.push({x:topX,y:topY,z:zTop,ay:ay+f*TAU/7,ax:(rand()-.5)*.22,sx:scale,sy:scale,sz:scale,color:[0x489c3c,0x68ad43,0x308b46,0x8db952][Math.floor(rand()*4)]})}
  }
  for(let i=0;i<number*2;i++){const a=rand()*TAU,d=Math.sqrt(rand())*r*.73,s=.48+rand()*1.20;shrubs.push({x:x+Math.cos(a)*d,y:.85+s*.4,z:z+Math.sin(a)*d*.75,sx:s*1.45,sy:s*.72,sz:s,color:rand()>.5?0x4b934b:0x83a953})}
  for(let i=0;i<5;i++){const a=rand()*TAU,d=r*.91,s=.35+rand()*.65;rocks.push({x:x+Math.cos(a)*d,y:.15,z:z+Math.sin(a)*d*.83,sx:s*1.4,sy:s*.68,sz:s*1.13,ay:rand()*TAU})}
 }
 instanced(scene,new THREE.CylinderGeometry(.11,.22,1,8),material(0xa28659,.92),trunks);
 instanced(scene,leafGeometry(),new THREE.MeshStandardMaterial({color:0xffffff,roughness:.72,side:THREE.DoubleSide}),leaves);
 instanced(scene,new THREE.IcosahedronGeometry(1,1),material(0xffffff,.88),shrubs);
 instanced(scene,new THREE.DodecahedronGeometry(1,0),material(0x9c9b82,.94),rocks);
 return sites;
}
function startGate(scene,track){
 const p=track.pose(0),g=new THREE.Group();g.position.set(p.x,0,p.z);g.rotation.y=Math.atan2(-p.tx,-p.tz);scene.add(g);
 const coral=material(0xf98538,.36,.15),white=material(0xf5f2e7,.5),navy=material(0x133b57,.42,.15);
 for(const side of [-1,1]){const x=side*(HALF_WIDTH+1.1);mesh(g,new THREE.BoxGeometry(1.65,.55,2.4),navy,x,.26,0);mesh(g,new THREE.CylinderGeometry(.27,.44,6.8,12),coral,x,3.55,0);for(let y=1.3;y<6.2;y+=1.28)mesh(g,new THREE.CylinderGeometry(.31,.35,.49,12),white,x,y,0)}
 mesh(g,new THREE.BoxGeometry(HALF_WIDTH*2+2.7,.38,.75),coral,0,7.15,0);
 mesh(g,new THREE.BoxGeometry(HALF_WIDTH*2+2.7,.32,.6),navy,0,5.25,0);
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=128;const ctx=canvas.getContext('2d');
 if(ctx){ctx.fillStyle='#07374d';ctx.fillRect(0,0,1024,128);ctx.fillStyle='#ffcb59';ctx.fillRect(0,0,1024,6);ctx.fillRect(0,122,1024,6);
  for(let i=0;i<5;i++)for(let j=0;j<4;j++){ctx.fillStyle=(i+j)%2?'#07374d':'#fff4dd';ctx.fillRect(10+i*20,24+j*20,20,20);ctx.fillRect(914+i*20,24+j*20,20,20)}
  ctx.fillStyle='#fff7e2';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='900 57px system-ui';ctx.fillText('FLORIDA KEYS',512,51);ctx.font='800 24px system-ui';ctx.fillStyle='#77e4df';ctx.fillText('START  /  FINISH',512,95);
  const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;const mat=new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide});mesh(g,new THREE.PlaneGeometry(20.8,1.85),mat,0,6.24,.39);const rev=mesh(g,new THREE.PlaneGeometry(20.8,1.85),mat,0,6.24,-.39);rev.rotation.y=Math.PI;
 }
 for(let i=0;i<14;i++)for(let j=0;j<2;j++)mesh(g,new THREE.BoxGeometry(HALF_WIDTH*2/14-.06,.04,.68),(i+j)%2?white:navy,-HALF_WIDTH+(i+.5)*HALF_WIDTH*2/14,.068,(j-.5)*.7);
}
function buildObjects(scene,track){
 return OBJECTS.map(o=>{
  const p=track.pose(o.s,o.lane),group=new THREE.Group();group.position.set(p.x,.07,p.z);group.rotation.y=Math.atan2(-p.tx,-p.tz);
  const visual=o.type==='ramp'?makeRampVisual('flight'):obstacleModel(o.type,0);
  visual.scale.setScalar(o.type==='ramp'?1.48:o.type==='tnt'?1.15:1.34);group.add(visual);addContactShadow(group,4.2,4.4,.07);scene.add(group);return {...o,p,group,visual};
 });
}
function makeWake(scene){
 const n=144,positions=new Float32Array(n*3),life=new Float32Array(n),vel=new Float32Array(n*3),size=new Float32Array(n),geo=new THREE.BufferGeometry();positions.fill(-9999);
 geo.setAttribute('position',new THREE.BufferAttribute(positions,3));geo.setAttribute('age',new THREE.BufferAttribute(life,1));geo.setAttribute('radius',new THREE.BufferAttribute(size,1));
 const points=new THREE.Points(geo,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{},vertexShader:`attribute float age,radius;varying float fade;void main(){vec4 p=modelViewMatrix*vec4(position,1.);fade=age;gl_Position=projectionMatrix*p;gl_PointSize=clamp(radius*310./max(1.,-p.z),1.,25.);}`,fragmentShader:`varying float fade;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(.91,1.,.99,fade*(1.-smoothstep(.12,.5,r))*.68);}`}));
 points.frustumCulled=false;scene.add(points);let cursor=0,clock=0;const rand=random(313);
 function reset(){positions.fill(-9999);life.fill(0);cursor=0;clock=0}
 function update(dt,p,s,active){
  for(let i=0;i<n;i++)if(life[i]>0){life[i]=Math.max(0,life[i]-dt*.94);positions[i*3]+=vel[i*3]*dt;positions[i*3+1]=Math.max(.09,positions[i*3+1]+vel[i*3+1]*dt);positions[i*3+2]+=vel[i*3+2]*dt;vel[i*3+1]-=dt*2.4;size[i]+=.45*dt}
  if(active&&s.speed>1&&p.y<.3){clock+=dt;while(clock>.018){clock-=.018;for(let j=0;j<(s.boost?3:2);j++){const i=cursor++%n,d=(j%2?1:-1),spread=(.55+rand()*.55)*(s.drift?1.8:1),back=1.58+rand()*.65;positions.set([p.x-p.dx*back-p.dz*d*spread,.12+rand()*.14,p.z-p.dz*back+p.dx*d*spread],i*3);vel.set([-p.dx*(1+rand()*2)-p.dz*d*1.8,rand()*(s.boost?2.2:1.1),-p.dz*(1+rand()*2)+p.dx*d*1.8],i*3);life[i]=.75+rand()*.25;size[i]=.24+rand()*.3}}}
  geo.attributes.position.needsUpdate=geo.attributes.age.needsUpdate=geo.attributes.radius.needsUpdate=true;
 }
 return {update,reset};
}
export function createRaceRenderer(host,{skin='sunny'}={}){
 const scene=new THREE.Scene();scene.background=fogColor;scene.fog=new THREE.Fog(fogColor,90,310);
 const camera=new THREE.PerspectiveCamera(63,1,.1,1350),renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(1.65,devicePixelRatio||1));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.19;host.appendChild(renderer.domElement);
 const sky=makeSky(scene);scene.add(new THREE.HemisphereLight(0xc9f0ff,0x6c956d,2.45));const sun=new THREE.DirectionalLight(0xffedc9,3.05);sun.position.copy(sunDir).multiplyScalar(90);scene.add(sun);const fill=new THREE.DirectionalLight(0x91e4ff,.65);fill.position.set(1,3,5);scene.add(fill);
 buildWater(scene,TRACK);buildBuoys(scene,TRACK);buildIslands(scene,TRACK);startGate(scene,TRACK);
 const player=createSunnyPlayer();setJetSkin(player.ski,skin);scene.add(player.craft);const sammy=createSammyAnimation(player),shadows=new THREE.Group();addContactShadow(shadows,2.9,5.2);scene.add(shadows);
 const objects=buildObjects(scene,TRACK),wake=makeWake(scene),crateBreak=createCrateBreak(scene);
 let clock=0,impact=0,last=new THREE.Vector3(),look=new THREE.Vector3(),first=true;
 const temp=new THREE.Vector3(),target=new THREE.Vector3();
 function resize(){const w=host.clientWidth||innerWidth,h=host.clientHeight||innerHeight;camera.aspect=w/Math.max(1,h);camera.fov=camera.aspect<1?71:63;camera.updateProjectionMatrix();renderer.setSize(w,h,false)}
 function reset(){clock=0;impact=0;first=true;wake.reset();sammy.reset();crateBreak.reset();for(const o of objects){o.group.visible=true;o.visual.visible=true;delete o.hitAt}}
 function event(e){if(e.type==='hit'){impact=.55;const o=objects.find(o=>o.id===e.id);if(e.hazard==='tnt'&&o){crateBreak.trigger(o.group.position,0,false);o.visual.visible=false;o.hitAt=clock}}}
 function draw(race,dt,active){
  if(active)clock+=dt;waveUniforms.time.value=clock;impact=Math.max(0,impact-dt);
  const s=race.state,p=race.position(),craft=player.craft,angle=Math.atan2(-p.dx,-p.dz);
  const bounce=.035*Math.sin(clock*8)*Math.min(1,s.speed/12);craft.position.set(p.x,.06+p.y+bounce,p.z);
  craft.rotation.set(s.jump>0?-.24*Math.sin(p.flight*TAU):s.hop>0?-.10*Math.sin(p.hopProgress*TAU):-.023*s.speed/MAX_SPEED,angle,-s.steer*(s.drift?.29:.16)+impact*.06*Math.sin(clock*35),'YXZ');
  shadows.position.set(p.x,0,p.z);shadows.rotation.y=angle;
  sammy.update({dt,time:clock,steering:s.steer,jumping:s.jump>0,jumpProgress:p.flight,flight:p.y/2.65,boost:s.boost?1:0,impact:impact/.55,active:active||s.phase==='countdown'});
  const portrait=camera.aspect<1,ahead=TRACK.pose(s.travel+(portrait?15:14)),backDist=(portrait?20:11)+(s.boost?1.4:0),cameraHeading=race.track.pose(s.travel+4);
  target.set(p.x-cameraHeading.tx*backDist,(portrait?11.6:5.35)+p.y*.52,p.z-cameraHeading.tz*backDist);
  temp.set(ahead.x*.83+(p.x+p.dx*13)*.17,1.05+p.y*.19,ahead.z*.83+(p.z+p.dz*13)*.17);
  if(first){last.copy(target);look.copy(temp);first=false}else{const k=1-Math.exp(-Math.max(.005,dt)*8);last.lerp(target,k);look.lerp(temp,k)}
  camera.position.copy(last);camera.lookAt(look);sky.position.copy(camera.position);
  const fov=(portrait?71:63)+(s.boost?4:0);if(Math.abs(camera.fov-fov)>.1){camera.fov+=(fov-camera.fov)*Math.min(1,dt*7);camera.updateProjectionMatrix()}
  for(const o of objects){
   const distance=Math.hypot(p.x-o.p.x,p.z-o.p.z);o.group.visible=distance<180;
   if(o.hitAt!==undefined&&clock-o.hitAt>1.0){o.visual.visible=true;delete o.hitAt}
   if(o.group.visible){o.visual.position.y=.045*Math.sin(clock*2.8+o.id);if(o.type==='shark'||o.type==='alligator')animateCreature(o.visual,o.type,clock,o.id*.81)}
  }
  wake.update(active?dt:0,p,s,active);crateBreak.update(active?dt:0,0);renderer.render(scene,camera);
 }
 resize();return {resize,reset,draw,event,renderer,scene};
}
