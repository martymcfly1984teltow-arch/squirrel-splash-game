// Bake exactly the ten collectible models for the Canvas shelves.
import {createRequire} from 'node:module';
import {writeFileSync} from 'node:fs';
import {miniature} from '../dist/cabinet.js';
import {curios} from '../dist/trail.js';
import {Mesh,X,Z} from '../dist/mesh.js';
import {raster} from './raster.mjs';
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');
const page=createCanvas(5*256,2*256),ctx=page.getContext('2d');
const mesh=new Mesh(),projection=raster({width:256,height:256,cx:128,cy:238,size:590,portrait:true},3);
for(const o of curios){
 miniature(mesh.clear(),o,[0,0,0],1,X,Z,true);
 ctx.drawImage(projection.draw(mesh),o.id%5*256,Math.floor(o.id/5)*256)
}
writeFileSync('dist/assets/regal.webp',page.toBuffer('image/webp',93));
