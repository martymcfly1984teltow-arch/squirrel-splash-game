// Build and pack the static terrain while the browser fetches textures.
// Each buffer has exactly one owner. No structured clone of a Mesh is needed.
import {forest} from './forest.js?v=38';
import {packStatic} from './static-mesh.js?v=38';

forest(({m,...section})=>{
 const vertices=packStatic(m);
 const indices=m.n<=65535?new Uint16Array(m.triangles()):m.triangles().slice();
 self.postMessage({...section,vertices,indices},[vertices.buffer,indices.buffer])
});
self.postMessage(null);
