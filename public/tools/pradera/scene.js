export const defaults={duration:10,laps:1,horizon:39,camera:1.6,density:.85,size:1.1,wind:.5,noise:.36,clouds:.45,hue:184,lens:.72,mist:.65}
const TAU=Math.PI*2, W=1080, H=1440, DEPTH=36
function rng(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}
function surface(w,h){
  const c=document.createElement('canvas');c.width=w;c.height=h;return c
}
const random=rng(2002)
const field=Array.from({length:4800},(_,i)=>({
  x:(random()-.5)*47,z:random()*DEPTH,variation:i%12,
  scale:.56+.6*random(),phase:random()*TAU,keep:random()
})).sort((a,b)=>a.z-b.z)
const hsl=(h,s,l)=>'hsl('+h+' '+s+'% '+l+'%)'
function ellipse(c,x,y,rx,ry,rotation,fill){
  c.beginPath();c.ellipse(x,y,rx,ry,rotation,0,TAU);c.fillStyle=fill;c.fill()
}
// Las motas se imprimen en el sprite: viajan con su sombra y no parpadean.
function daisy(index,hue,noise){
  const c=surface(184,236), g=c.getContext('2d'), r=rng(700+index)
  const blush=hue+120, pollen=hue+240
  const x=80+(r()-.5)*43, y=54+r()*20
  const tilt=(r()-.5)*1.3, squash=.46+.48*r()
  const stem=g.createLinearGradient(0,y,0,226)
  stem.addColorStop(0,hsl(hue-25,72,63))
  stem.addColorStop(.52,hsl(hue+18,67,44))
  stem.addColorStop(1,hsl(hue+60,61,42))
  g.lineWidth=2.8;g.strokeStyle=stem
  g.beginPath();g.moveTo(89,223);g.bezierCurveTo(98,163,x-12,120,x,y);g.stroke()
  for(let j=0;j<3;j++){
    g.save();g.translate(89+(x-89)*j/4,204-j*35);g.scale(j%2?-1:1,1)
    g.beginPath();g.moveTo(0,0);g.bezierCurveTo(8,-24,24,-24,34,-49)
    g.quadraticCurveTo(35,-15,0,0);g.fillStyle=stem;g.fill();g.restore()
  }
  g.translate(x,y);g.rotate(tilt);g.scale(1,squash)
  const count=8+index%3
  for(let tier=0;tier<2;tier++)for(let i=0;i<count;i++){
    g.save();g.rotate(TAU*(i+tier*.48)/count+(r()-.5)*.15)
    const length=(tier?43:50)*(1+.17*r()), width=(tier?10:14)*(1+.2*r())
    g.beginPath();g.moveTo(3,-2)
    g.bezierCurveTo(15,-width*.38,length*.76,-width*1.38,length-3,-width)
    g.quadraticCurveTo(length+4,-width*.8,length-1,-width*.28)
    g.quadraticCurveTo(length+8,width*.11,length-2,width*.55)
    g.quadraticCurveTo(length-2,width*1.12,length*.75,width*.91)
    g.quadraticCurveTo(length*.45,width*.93,3,2);g.closePath()
    const silk=g.createLinearGradient(4,-4,length,5)
    silk.addColorStop(0,hsl(blush-35,70,57))
    silk.addColorStop(.37,hsl(blush,tier?79:60,tier?85:72))
    silk.addColorStop(.83,hsl(tier?pollen:blush,68,tier?96:91))
    silk.addColorStop(1,hsl(blush,74,84))
    g.fillStyle=silk;g.fill()
    g.strokeStyle=hsl(blush,40,67);g.lineWidth=.55
    for(let n=-1;n<=1;n++){g.beginPath();g.moveTo(7,n);g.quadraticCurveTo(length*.52,n*width*.7,length*.83,n*width*.48);g.stroke()}
    g.restore()
  }
  const disk=g.createRadialGradient(-3,-4,1,0,1,12)
  disk.addColorStop(0,hsl(pollen+4,96,85));disk.addColorStop(.62,hsl(pollen-8,94,61));disk.addColorStop(1,hsl(pollen-33,86,48))
  ellipse(g,0,0,11,12,0,disk)
  for(let i=0;i<42;i++){const a=i*2.4,rad=Math.sqrt(i)*1.35
    ellipse(g,Math.cos(a)*rad,Math.sin(a)*rad,1,.75,0,hsl(i%3?pollen:pollen-38,78,i%3?80:46))}
  return c
}
function groundShadow(hue,noise){
  const c=surface(160,48),g=c.getContext('2d'),r=rng(33)
  g.translate(80,24);g.scale(1,.23)
  const wash=g.createRadialGradient(0,0,0,0,0,76)
  wash.addColorStop(0,'hsla('+(hue+75)+' 76% 43% / .64)')
  wash.addColorStop(.56,'hsla('+(hue+63)+' 72% 55% / .32)')
  wash.addColorStop(1,'hsla('+(hue+63)+' 72% 55% / 0)')
  g.fillStyle=wash;g.fillRect(-78,-78,156,156)
  g.globalAlpha=noise*.30;g.fillStyle=hsl(hue+80,67,45)
  for(let i=0;i<650;i++){const a=r()*TAU,rad=r()*64;g.fillRect(Math.cos(a)*rad,Math.sin(a)*rad,1.8,2)}
  return c
}
function clouds(){
  const c=surface(960,340),g=c.getContext('2d'),r=rng(99)
  g.font='bold 13px monospace'
  const puffs=[[.16,.53,.17,.10],[.27,.44,.085,.13],[.68,.19,.15,.09],[.82,.22,.13,.07],[.91,.8,.19,.09]]
  for(let y=8;y<c.height;y+=13)for(let x=0;x<c.width;x+=10){
    let d=0
    for(const [cx,cy,rx,ry] of puffs){
      const dx=Math.abs(x/c.width-cx),dy=y/c.height-cy
      d+=Math.exp(-2*(Math.min(dx,1-dx)**2/rx**2+dy**2/ry**2))
    }
    const v=Math.min(.99,d*(.75+r()*.35))
    if(v<.08)continue
    g.fillStyle='rgba(255,255,239,'+(.21+.70*v)+')'
    g.fillText('.:+=ox08#'[Math.floor(v*9)],x,y)
  }
  return c
}
const skyPrint=clouds()
let cached={}
function artwork(p){
  if(p.hue!==cached.hue || p.noise!==cached.noise || p.mist!==cached.mist){
    cached={hue:p.hue,noise:p.noise,flowers:Array.from({length:12},(_,i)=>daisy(i,p.hue,p.noise)),shadow:groundShadow(p.hue,p.noise)}
    cached.mist=p.mist
    cached.distant=cached.flowers.map(sprite=>{
      const c=surface(sprite.width,sprite.height),g=c.getContext('2d')
      g.filter='blur('+(p.mist*4)+'px)';g.drawImage(sprite,0,0);return c
    })
  }
  return cached
}
export function render(ctx,phase,p){
  phase%=1
  const art=artwork(p), blush=p.hue+120, lime=p.hue+240
  const horizon=H*p.horizon/100, travel=phase*p.laps*DEPTH%DEPTH
  ctx.save();ctx.scale(ctx.canvas.width/W,ctx.canvas.height/H)
  const sky=ctx.createLinearGradient(0,0,0,horizon+110)
  sky.addColorStop(0,hsl(p.hue+25,75,55));sky.addColorStop(.50,hsl(p.hue,66,72))
  sky.addColorStop(.80,hsl(p.hue-29,62,84));sky.addColorStop(1,hsl(lime,80,89))
  ctx.fillStyle=sky;ctx.fillRect(0,0,W,H)
  ctx.globalAlpha=p.clouds
  for(let x=(phase-1)*960;x<W;x+=960)ctx.drawImage(skyPrint,x,15,960,horizon*.9)
  ctx.globalAlpha=1
  const bend=x=>p.lens*87*((x-W/2)/(W/2))**2
  for(let j=0;j<3;j++){
    const paint=ctx.createLinearGradient(0,horizon-45,0,H)
    if(j===2){
      paint.addColorStop(0,hsl(lime,68,81));paint.addColorStop(.16,hsl(p.hue-40,55,70))
      paint.addColorStop(.39,hsl(p.hue,60,56));paint.addColorStop(.70,hsl(p.hue+30,68,54))
      paint.addColorStop(1,hsl(p.hue+62,63,53))
    }else{
      paint.addColorStop(0,hsl(j?p.hue:blush,32,j?70:78));paint.addColorStop(1,hsl(p.hue,40,52))
    }
    ctx.beginPath();ctx.moveTo(-8,H+8)
    for(let x=-8;x<W+9;x+=4){
      const ridge=j===2?0:(2-j)*(12+8*Math.sin(x*.008+j)+4*Math.sin(x*.023))
      ctx.lineTo(x,horizon+bend(x)-ridge)
    }
    ctx.lineTo(W+8,H+8);ctx.fillStyle=paint;ctx.fill()
  }
  const glow=ctx.createRadialGradient(760,horizon-50,0,760,horizon-50,520)
  glow.addColorStop(0,'hsla('+lime+' 92% 90% / .54)');glow.addColorStop(1,'hsla('+lime+' 92% 90% / 0)')
  ctx.fillStyle=glow;ctx.fillRect(0,0,W,H)
  let split=field.findIndex(f=>f.z>=travel)
  if(split<0)split=field.length
  for(let k=0;k<field.length;k++){
    const f=field[(split+field.length-1-k)%field.length]
    if(f.keep>p.density/1.5)continue
    const depth=(f.z-travel+DEPTH)%DEPTH
    if(depth<.12)continue
    const flat=f.x/depth
    const angle=Math.atan(flat)
    const x=540+830*((1-p.lens)*flat+p.lens*angle)
    const scale=830/depth*((1-p.lens)+p.lens*Math.cos(angle))
    const foot=horizon+bend(x)+p.camera*scale
    const zoom=scale*.0037*f.scale*p.size, height=236*zoom
    if(x+115*zoom<0 || x-115*zoom>W || foot-height>H+8)continue
    ctx.globalAlpha=Math.min(1,(DEPTH-depth)/2.4)*(1-p.mist*.76*(depth/DEPTH)**.8)
    ctx.drawImage(art.shadow,x-125*zoom,foot-13*zoom,158*zoom,23*zoom)
    const lean=p.wind*.047*Math.sin(phase*TAU+f.phase)
    ctx.save();ctx.translate(x,foot);ctx.transform(1,0,lean,1,0,0)
    ctx.rotate(-p.lens*.33*angle);ctx.drawImage((depth>10 && p.mist>.01 ? art.distant : art.flowers)[f.variation],-89*zoom,-223*zoom,184*zoom,height)
    ctx.restore()
  }
  ctx.restore()
}
