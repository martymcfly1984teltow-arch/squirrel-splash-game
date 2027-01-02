// Rebuild the install icons with node design/kachel.cjs. Only for artwork updates.
const {createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas')
const sharp=require('sharp')
const fs=require('node:fs')
const version=process.argv[2]||require('../package.json').version.split('.')[0]
if(!/^[0-9]{2}$/.test(version)) throw Error('Bitte zweistellige Version verwenden')
GlobalFonts.registerFromPath('dist/assets/ui.woff2','DM')
async function build(){
 const art=await loadImage('design/sammy.webp')
 for(const size of [32,180,192,512,'maskable']){
  const safe=size==='maskable', n=safe?512:size
  const master=createCanvas(1024,1024),c=master.getContext('2d')
  c.drawImage(art,0,0,1024,1024)
  const shade=c.createLinearGradient(0,640,0,1024)
  shade.addColorStop(0,'rgba(24,18,8,0)');shade.addColorStop(1,'rgba(20,12,4,.65)')
  c.fillStyle=shade;c.fillRect(0,640,1024,384)
  // Keep the entire version label inside the circle reserved on Android.
  c.translate(512,safe?775:808)
  if(safe)c.scale(.91,.91)
  c.beginPath();c.roundRect(-270,-108,540,216,103)
  c.shadowColor='#210a02b8';c.shadowBlur=33;c.shadowOffsetY=16
  c.fillStyle='#ffedbd';c.fill()
  c.shadowColor='transparent';c.strokeStyle='#7d3c13';c.lineWidth=7;c.stroke()
  c.beginPath();c.roundRect(-254,-92,508,184,89);c.lineWidth=4;c.strokeStyle='#d09338';c.stroke()
  c.font='bold 188px DM'; c.lineJoin='round'
  const text='V'+version, m=c.measureText(text)
  const x=-m.width/2,y=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2
  c.fillStyle=c.strokeStyle='#ca1020';c.lineWidth=6;c.strokeText(text,x,y);c.fillText(text,x,y)
  const out=createCanvas(n,n),context=out.getContext('2d')
  context.imageSmoothingQuality='high';context.drawImage(master,0,0,n,n)
  fs.writeFileSync('dist/icons/sammy-v'+version+'-'+size+'.png',await sharp(out.toBuffer('image/png')).png({palette:true,dither:.55,effort:8}).toBuffer())
 }
 // Only retire the previous release's generated icons once all five new
 // images exist. Explicit artwork previews leave the installed set intact.
 if(!process.argv[2]){
   for(const size of [32,180,192,512,'maskable']){
     fs.rmSync('dist/icons/sammy-v'+(Number(version)-1)+'-'+size+'.png',{force:true})
   }
 }
}
build().catch(e=>{console.error(e);process.exitCode=1})
