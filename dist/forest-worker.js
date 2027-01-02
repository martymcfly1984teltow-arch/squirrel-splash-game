// Each packed buffer has exactly one owner. Both workers share the layout.
import {forest,bounds} from './forest.js?v=45';
import {packStatic} from './static-mesh.js?v=45';

function send(m,section){
 const vertices=packStatic(m);
 const indices=m.n<=65535?new Uint16Array(m.triangles()):m.triangles().slice();
 self.postMessage({...section,vertices,indices},[vertices.buffer,indices.buffer])
}

if(self.name==='waterfall'){
 // Only pay for the river generator when actually visiting the valley.
 const source=Promise.all([import('./valley-forest.js?v=45'),import('./mesh.js?v=45')]);
 let scratch;
 self.onmessage=async({data:start})=>{
   try{
     const [{growValley},{Mesh}]=await source;
     scratch??=new Mesh(9600);
     growValley(m=>send(m,{start,...bounds(m)}),start,start,scratch)
   }catch{self.postMessage(null)}
 }
}else{
 forest(({m,...section})=>send(m,section));
 self.postMessage(null)
}
