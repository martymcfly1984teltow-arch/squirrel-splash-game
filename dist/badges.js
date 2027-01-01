// Both renderers use a screen-space paw with a larger, forgiving hit area.
export function digIcon(ctx,x,y,scale=1){
 ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
 ctx.strokeStyle='#ffdb8a';ctx.lineWidth=1.5;ctx.fillStyle='#372411e3';
 ctx.beginPath();ctx.arc(0,0,17,0,Math.PI*2);ctx.fill();ctx.stroke();
 ctx.fillStyle='#ffdb8a';
 for(const side of [-1,1])for(const j of [0,1]){
   ctx.beginPath();ctx.ellipse(side*(3.25+j*5.2),-7+j*3.9,2.1,3.15,side*(.14+j*.32),0,Math.PI*2);ctx.fill()
 }
 ctx.beginPath();ctx.moveTo(-6,4);ctx.quadraticCurveTo(0,-6,6,4);
 ctx.quadraticCurveTo(10,11,0,8);ctx.quadraticCurveTo(-10,11,-6,4);ctx.fill();
 ctx.restore()
}
