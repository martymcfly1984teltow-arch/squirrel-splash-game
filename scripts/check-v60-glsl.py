"""Offline compilation test of the actual V60 shader sources with GLES3.
This is a compiler check, not a browser or gameplay test."""
import ctypes as C, pathlib, sys, subprocess, tempfile, os
os.environ.setdefault("MESA_SHADER_CACHE_DISABLE","true")
root=pathlib.Path(__file__).resolve().parents[1]
# Generate the same shader strings Three receives from the game module.
work=tempfile.TemporaryDirectory(prefix="squirrel-shaders-",dir=str(root))
folder=pathlib.Path(work.name)
node="""import * as THREE from './dist/three.module.js';
import {createCourseEnvironment} from './dist/v60/environment.js';
import {createVortex} from './dist/v60/special-visuals.js';
import {vertex,fragment} from './dist/v60/sammy2-light.js';
import {createFlight} from './dist/v60/rocket-flight.js';
import {createAcornRipple} from './dist/v60/acorn.js';
const ripple=createAcornRipple().material;
const batch={vertexShader:'#define USE_INSTANCING 1\\n'+ripple.vertexShader,fragmentShader:ripple.fragmentShader};
const {view,chase,jets}=createFlight();
const funnel=createVortex();
const disc=funnel.getObjectByName('vortexDisc'),underside=funnel.getObjectByName('surfaceFromBelow');
import {writeFileSync} from 'node:fs';
const scene=new THREE.Scene();scene.fog=new THREE.Fog(0xffffff,48,178);
const env=createCourseEnvironment(scene,new THREE.DirectionalLight(),new THREE.DirectionalLight(),new THREE.HemisphereLight());
const sky=scene.children.find(o=>o.material?.fragmentShader?.includes('varying vec3 direction'));
for(const [id,m] of [['ripple',ripple],['batch',batch],['panorama',view.sky.material],['banks',view.banks.material],['ring',chase.ring.children[0].material],['halo',chase.ring.children[1].material],['beacon',view.track.markers.material],['rails',view.track.rails.material],['storm',chase.storm.children[0].material],['arcs',chase.storm.children[1].material],['plumes',jets.getObjectByName('Twin exhaust').material],['sammy',{vertexShader:vertex,fragmentShader:fragment}],['water',env.waterMat],['sky',sky.material],['vortex',disc.material],['underside',underside.material]]){writeFileSync(process.argv[1]+'/'+id+'.vert',m.vertexShader);writeFileSync(process.argv[1]+'/'+id+'.frag',m.fragmentShader.replaceAll('#include <tonemapping_fragment>',THREE.ShaderChunk.tonemapping_fragment).replaceAll('#include <colorspace_fragment>',THREE.ShaderChunk.colorspace_fragment));}
"""
subprocess.run(["node","--input-type=module","-e",node,str(folder)],cwd=root,check=True)
egl=C.CDLL('libEGL.so.1');gl=C.CDLL('libGLESv2.so.2')
I=C.c_int;P=C.c_void_p;U=C.c_uint
def bind(lib,name,result,*args):
 f=getattr(lib,name);f.restype=result;f.argtypes=list(args);return f
get=bind(egl,'eglGetPlatformDisplay',P,U,P,P);d=get(0x31DD,None,None)
init=bind(egl,'eglInitialize',U,P,C.POINTER(I),C.POINTER(I));a=I();b=I()
if not d or not init(d,C.byref(a),C.byref(b)):raise SystemExit('EGL compiler context unavailable')
bind(egl,'eglBindAPI',U,U)(0x30A0)
choose=bind(egl,'eglChooseConfig',U,P,C.POINTER(I),C.POINTER(P),I,C.POINTER(I))
attrs=(I*13)(0x3033,1,0x3040,0x40,0x3024,8,0x3023,8,0x3022,8,0x3025,16,0x3038)
conf=P();count=I();assert choose(d,attrs,C.byref(conf),1,C.byref(count)) and count.value
ctx=bind(egl,'eglCreateContext',P,P,P,P,C.POINTER(I))(d,conf,None,(I*3)(0x3098,3,0x3038))
surf=bind(egl,'eglCreatePbufferSurface',P,P,P,C.POINTER(I))(d,conf,(I*5)(0x3057,2,0x3056,2,0x3038))
assert ctx and surf and bind(egl,'eglMakeCurrent',U,P,P,P,P)(d,surf,surf,ctx)
create=bind(gl,'glCreateShader',U,U);source=bind(gl,'glShaderSource',None,U,I,C.POINTER(C.c_char_p),C.POINTER(I));compile_=bind(gl,'glCompileShader',None,U);getiv=bind(gl,'glGetShaderiv',None,U,U,C.POINTER(I));getlog=bind(gl,'glGetShaderInfoLog',None,U,I,C.POINTER(I),P)
def shader(kind,code):
 s=create(kind);buf=C.c_char_p(code.encode());source(s,1,C.byref(buf),None);compile_(s);ok=I();getiv(s,0x8B81,C.byref(ok));length=I();getiv(s,0x8B84,C.byref(length));log=C.create_string_buffer(max(1,length.value));getlog(s,len(log),None,log)
 if not ok.value:raise RuntimeError(log.value.decode())
 return s
head='#version 300 es\nprecision highp float;\nprecision highp int;\n'
vpre=head+'#define varying out\n#define texture2D texture\nin vec3 position,color;in vec2 uv;in vec3 normal;uniform mat3 normalMatrix;in mat4 instanceMatrix;in vec3 instanceColor;uniform mat4 projectionMatrix,modelViewMatrix,modelMatrix,viewMatrix;uniform vec3 cameraPosition;\n'
fpre=head+'vec4 linearToOutputTexel(vec4 c){return c;}\n'+'#define varying in\n#define texture2D texture\nout vec4 pc_fragColor;\n#define gl_FragColor pc_fragColor\nuniform vec3 cameraPosition;\n'
for name in ['ripple','batch','panorama','banks','ring','halo','water','sky','vortex','underside','beacon','rails','storm','arcs','plumes','sammy']:
 if name=='sammy':vpre=fpre='#version 300 es\n'
 v=shader(0x8B31,vpre+(folder/(name+'.vert')).read_text());f=shader(0x8B30,fpre+(folder/(name+'.frag')).read_text())
 p=bind(gl,'glCreateProgram',U)();attach=bind(gl,'glAttachShader',None,U,U);attach(p,v);attach(p,f);bind(gl,'glLinkProgram',None,U)(p);ok=I();bind(gl,'glGetProgramiv',None,U,U,C.POINTER(I))(p,0x8B82,C.byref(ok))
 if not ok.value:
  log=C.create_string_buffer(4096);bind(gl,'glGetProgramInfoLog',None,U,I,C.POINTER(I),P)(p,4096,None,log);raise RuntimeError(log.value.decode())
 print(name,'GLES 3 vertex + fragment compiled and linked')
