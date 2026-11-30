export const defaults={duration:15,laps:1,horizon:45,camera:2.1,density:.8,size:1.1,wind:.45,noise:.75,
  clouds:.6,hue:218,lens:0,mist:.99,yaw:-15,pitch:4.5,roll:22,fov:65,camX:-1.75,sway:.2,
  spins:0,squeeze:1,perspective:1,beats:2,disco:.78,tickerSize:185,tickerWidth:1,tickerHeight:1,tickerWeight:0,tickerY:58,tickerOffset:0,tickerSpeed:1,
  echoes:2,echoGap:4,echoFade:.34}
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
export function palette(hue){
  return {sky:hue,ground:(hue+240)%360,flowers:(hue+120)%360}
}
function ellipse(c,x,y,rx,ry,rotation,fill){
  c.beginPath();c.ellipse(x,y,rx,ry,rotation,0,TAU);c.fillStyle=fill;c.fill()
}
// Cada familia conserva su silueta cuando el pulso cambia el pigmento.
function flower(index,group,hue){
  const c=surface(184,236),g=c.getContext('2d'),r=rng(700+index)
  const petalHue=hue+(group-1)*18
  const tone=hsl(petalHue,93,55),accent=hsl(petalHue+22,91,65)
  const center=hsl(petalHue-24,84,42)
  const leaf=hsl(hue+120,62,30),x=77+(r()-.5)*34,y=59+r()*14
  g.beginPath();g.moveTo(89,223);g.quadraticCurveTo(91,153,x,y)
  g.lineWidth=2.5;g.strokeStyle=leaf;g.stroke()
  for(let k=0;k<3;k++){
    g.save();g.translate(89+(x-89)*k/4,201-k*32);g.scale(k%2?-1:1,1)
    ellipse(g,20,-14,29,6.5,-.56,leaf);g.restore()
  }
  g.translate(x,y);g.rotate((r()-.5)*.8);g.scale(1,.78+r()*.22)
  // Un pétalo nace estrecho, se ensancha en el tercio exterior y vuelve a la base.
  function petal(angle,length,width,curve,fill){
    g.save();g.rotate(angle)
    g.beginPath();g.moveTo(0,1)
    g.bezierCurveTo(length*.32,curve-width*.25,length*.64,curve-width*1.25,length*.88,curve-width*.83)
    g.bezierCurveTo(length*1.09,curve-width*.5,length*1.05,curve+width*.56,length*.88,curve+width*.8)
    g.bezierCurveTo(length*.62,curve+width*1.12,length*.27,width*.20,0,1)
    g.closePath();g.fillStyle=fill;g.fill();g.restore()
  }
  if(index%3===0){
    const count=14+index%2
    for(let k=0;k<count;k++)petal(k*TAU/count,52+r()*5,5.7+r()*.8,(r()-.5)*5,tone)
    ellipse(g,0,0,16,16,0,accent);ellipse(g,0,0,8,8,0,center)
  }else if(index%3===1){
    // Corola en copa: los lóbulos del fondo asoman entre los del abanico frontal.
    g.translate(0,17)
    for(let k=0;k<6;k++)petal(-2.87+k*.52,41+10*Math.sin(k*Math.PI/5),10.3,-2,accent)
    for(let k=0;k<7;k++)petal(-3.02+k*.48,36+10*Math.sin(k*Math.PI/6),10.5,3,tone)
    g.beginPath();g.moveTo(-29,-4);g.quadraticCurveTo(-19,13,0,15)
    g.quadraticCurveTo(22,12,30,-5);g.quadraticCurveTo(0,-14,-29,-4);g.fillStyle=tone;g.fill()
  }else{
    // Roseta dentada: puntas cortas y muescas visibles hasta en el plano medio.
    g.beginPath()
    for(let k=0;k<19;k++){
      const a=k*TAU/19,b=(k+1)*TAU/19,m=(a+b)/2,rad=36+r()*3
      if(k===0)g.moveTo(26*Math.cos(a),26*Math.sin(a))
      g.quadraticCurveTo(rad*Math.cos(m-.05),rad*Math.sin(m-.05),rad*Math.cos(m),rad*Math.sin(m))
      g.quadraticCurveTo(rad*Math.cos(m+.04),rad*Math.sin(m+.04),26*Math.cos(b),26*Math.sin(b))
    }
    g.closePath();g.fillStyle=tone;g.fill()
  }
  return c
}
function groundShadow(hue,noise){
  const c=surface(160,48),g=c.getContext('2d'),r=rng(33)
  g.translate(80,24);g.scale(1,.23)
  const wash=g.createRadialGradient(0,0,0,0,0,76)
  wash.addColorStop(0,'hsla('+(hue+16)+' 32% 38% / .64)')
  wash.addColorStop(.56,'hsla('+(hue+22)+' 41% 58% / .32)')
  wash.addColorStop(1,'hsla('+(hue+22)+' 41% 58% / 0)')
  g.fillStyle=wash;g.fillRect(-78,-78,156,156)
  g.globalAlpha=noise*.30;g.fillStyle=hsl(hue+18,41,37)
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
    const colors=palette(p.hue)
    cached={colors,hue:p.hue,noise:p.noise,
      flowers:Array.from({length:36},(_,i)=>flower(i%12,Math.floor(i/12),colors.flowers)),
      shadow:groundShadow(colors.ground,p.noise)}
    cached.mist=p.mist
    cached.distant=cached.flowers.map(sprite=>{
      const c=surface(sprite.width,sprite.height),g=c.getContext('2d')
      g.drawImage(sprite,0,0)
      g.globalCompositeOperation='source-atop'
      g.filter='blur('+(p.mist*4)+'px)';g.drawImage(sprite,0,0);return c
    })
  }
  return cached
}
function drawTicker(ctx,phase,p,left,right,horizon){
  ctx.save()
  ctx.font=p.tickerSize+'px Rilley'
  ctx.textBaseline='alphabetic'
  const text='POR AMARTE',metrics=ctx.measureText(text)
  ctx.scale(p.tickerWidth,1)
  left/=p.tickerWidth;right/=p.tickerWidth
  const outline=Math.max(1,p.tickerSize*.009), weight=p.tickerSize*p.tickerWeight/100
  const spacing=metrics.width+weight+p.tickerSize*.72
  const origin=70/p.tickerWidth+spacing*(p.tickerOffset/100+phase*p.tickerSpeed)
  const first=origin+Math.floor((left-origin)/spacing)*spacing
  const y=horizon-H*p.horizon/100*p.tickerY/100
  ctx.translate(0,y)
  ctx.scale(1,p.tickerHeight)
  const top=-metrics.actualBoundingBoxAscent
  const warm=hsl(p.hue+128,65,44), shadow=hsl(p.hue+110,63,22)
  const ink=ctx.createLinearGradient(0,top,0,0)
  ink.addColorStop(0,warm);ink.addColorStop(.7,hsl(p.hue+122,62,33));ink.addColorStop(1,shadow)
  ctx.lineJoin='round'
  for(let x=first-spacing;x<right+spacing;x+=spacing){
    ctx.lineWidth=outline+weight;ctx.strokeStyle=shadow
    for(let k=p.echoes;k>0;k--){
      ctx.globalAlpha=p.echoFade*(1-k/(p.echoes+1))
      ctx.strokeText(text,x-k*p.echoGap,k*p.echoGap/p.tickerHeight)
    }
    ctx.globalAlpha=1;ctx.lineWidth=2*outline+weight;ctx.strokeText(text,x,0)
    if(weight>0){ctx.strokeStyle=ink;ctx.lineWidth=weight;ctx.strokeText(text,x,0)}
    ctx.fillStyle=ink;ctx.fillText(text,x,0)
  }
  ctx.restore()
}
function paintSky(ctx,phase,p,col,left,right,top,bottom,horizon,panorama){
  const sky=ctx.createLinearGradient(0,horizon-H*p.horizon/100,0,horizon+15)
  sky.addColorStop(0,hsl(col.sky+19,63,36));sky.addColorStop(.43,hsl(col.sky,65,55))
  sky.addColorStop(.72,hsl(col.sky-5,56,68));sky.addColorStop(.89,hsl(col.sky-16,52,80));sky.addColorStop(1,hsl(col.sky-23,61,90))
  ctx.fillStyle=sky;ctx.fillRect(left,top,right-left,bottom-top)
  ctx.globalAlpha=p.clouds
  for(let x=left+(phase*960+panorama-left)%960-960;x<right;x+=960)
    ctx.drawImage(skyPrint,x,horizon-H*p.horizon/100+15,960,H*p.horizon/100*.9)
  ctx.globalAlpha=1
  drawTicker(ctx,phase,p,left,right,horizon)
}
const skyLayer=surface(1,1)
function paintCurvedSky(ctx,phase,p,col,left,right,top,bottom,horizon,panorama,bend){
  if(!p.lens){
    paintSky(ctx,phase,p,col,left,right,top,bottom,horizon,panorama)
    return
  }
  // El color que rodea la franja con nubes y letras es uniforme. Solo esa franja necesita rasterizarse.
  const bandTop=Math.floor(Math.min(horizon-H*p.horizon/100-12,
    horizon-H*p.horizon/100*p.tickerY/100-p.tickerSize*p.tickerHeight*1.6-32))
  const bandBottom=Math.ceil(Math.max(horizon+32,horizon-H*p.horizon/100*p.tickerY/100+p.tickerSize*p.tickerHeight*.6+p.echoes*p.echoGap+32))
  const width=Math.ceil(right-left),height=bandBottom-bandTop
  if(skyLayer.width!==width)skyLayer.width=width
  if(skyLayer.height!==height)skyLayer.height=height
  const layer=skyLayer.getContext('2d',{alpha:false})
  layer.setTransform(1,0,0,1,-left,-bandTop)
  paintSky(layer,phase,p,col,left,left+width,bandTop,bandBottom,horizon,panorama)
  ctx.fillStyle=hsl(col.sky+19,63,36);ctx.fillRect(left,top,width,bottom-top)
  // Cada franja sigue la tangente local: los trazos oblicuos siguen siendo continuos.
  for(let i=0;i<width;i+=16){
    const n=Math.min(16,width-i),x=left+i,dy=bend(x)
    ctx.save();ctx.translate(x,bandTop+dy);ctx.transform(1,(bend(x+n)-dy)/n,0,1,0,0)
    ctx.drawImage(skyLayer,i,0,n,height,0,0,n+.35,height)
    ctx.restore()
  }
}
// Perfiles periódicos de lomas asimétricas, dibujados del valle más lejano al más próximo.
const sierras=[
  {base:64,peaks:[[.04,42,.12],[.32,57,.18],[.56,24,.06],[.78,79,.16]],haze:.76},
  {base:40,peaks:[[.12,75,.17],[.41,29,.09],[.69,66,.20],[.93,35,.09]],haze:.51},
  {base:22,peaks:[[.04,24,.08],[.28,43,.18],[.54,37,.12],[.86,57,.19]],haze:.28},
  {base:7,peaks:[[.18,24,.15],[.47,12,.08],[.72,33,.17],[.96,14,.09]],haze:.08}
]
const period=1600
const contours=sierras.map(({base,peaks},layer)=>Array.from({length:256},(_,i)=>{
  const u=i/256
  let h=base
  for(const [center,rise,width] of peaks){
    const d=((u-center+1.5)%1)-.5
    const slope=d/(width*(d<0?.77:1.18))
    h+=rise*Math.exp(-2*slope*slope)
  }
  return h+2.5*Math.sin(TAU*(5*u+layer)) + 1.3*Math.sin(TAU*(13*u+.31*layer))
}))
function drawSierras(ctx,left,right,bottom,horizon,panorama,bend,col){
  const dx=period/256
  for(const [layer,{haze}] of sierras.entries()){
    const offset=panorama*(.84+.05*layer)
    const start=Math.floor((left-offset)/dx),end=Math.ceil((right-offset)/dx)
    const tone=col.ground+120*haze
    const wash=ctx.createLinearGradient(0,horizon-138,0,horizon+48)
    wash.addColorStop(0,hsl(tone,38-13*haze,35+49*haze))
    wash.addColorStop(1,hsl(tone-6,42-16*haze,50+37*haze))
    ctx.beginPath();ctx.moveTo(start*dx+offset,bottom)
    for(let i=start;i<=end;i++){
      const x=i*dx+offset
      ctx.lineTo(x,horizon+bend(x)-contours[layer][(i%256+256)%256])
    }
    ctx.lineTo(end*dx+offset,bottom);ctx.closePath()
    ctx.fillStyle=wash;ctx.fill()
  }
}
export function render(ctx,phase,p){
  phase-=Math.floor(phase)
  const art=artwork(p), col=art.colors
  const beat=phase*p.beats*3
  const rad=Math.PI/180, travel=phase*p.laps*DEPTH%DEPTH
  const focal=(W/2)/Math.tan(p.fov*rad/2)
  const yaw=p.yaw*rad, pitch=p.pitch*rad
  const lateral=p.camX+p.sway*Math.sin(phase*TAU)
  const horizon=H*p.horizon/100+focal*Math.tan(pitch)
  const roll=(p.roll+phase*p.spins*360)*rad
  // Un cuadrado circunscrito cubre el formato vertical aun con el horizonte invertido.
  const radius=Math.ceil(Math.hypot(W,H)/2)+8
  const left=W/2-radius*p.squeeze,right=W/2+radius*p.squeeze,top=H/2-radius,bottom=H/2+radius
  ctx.save();ctx.scale(ctx.canvas.width/W,ctx.canvas.height/H)
  ctx.translate(W/2,H/2);ctx.rotate(roll);ctx.scale(1/p.squeeze,1);ctx.translate(-W/2,-H/2)
  const panorama=-focal*yaw
  const bend=x=>p.lens*87*((x-W/2)/(W/2))**2
  paintCurvedSky(ctx,phase,p,col,left,right,top,bottom,horizon,panorama,bend)
  const groundBottom=Math.max(bottom,horizon+bend(right)+100)
  drawSierras(ctx,left,right,groundBottom,horizon,panorama,bend,col)
  const earth=ctx.createLinearGradient(0,horizon,0,horizon+H*(1-p.horizon/100))
  earth.addColorStop(0,hsl(col.ground-10,68,62));earth.addColorStop(.19,hsl(col.ground-6,62,72))
  earth.addColorStop(.50,hsl(col.ground,54,65));earth.addColorStop(.85,hsl(col.ground+7,48,56));earth.addColorStop(1,hsl(col.ground+14,48,48))
  ctx.beginPath();ctx.moveTo(left,groundBottom)
  for(let x=left;x<=right;x+=2)ctx.lineTo(x,horizon+bend(x))
  ctx.lineTo(right,groundBottom);ctx.fillStyle=earth;ctx.fill()
  ctx.beginPath()
  for(let x=left;x<=right;x+=2)ctx.lineTo(x,horizon+bend(x))
  ctx.strokeStyle=hsl(col.ground+17,49,34);ctx.lineWidth=1.4;ctx.stroke()
  let split=field.findIndex(f=>f.z>=travel)
  if(split<0)split=field.length
  for(let k=0;k<field.length;k++){
    const f=field[(split+field.length-1-k)%field.length]
    if(f.keep>p.density/1.5)continue
    const depth=(f.z-travel+DEPTH)%DEPTH
    if(depth<.12)continue
    const side=f.x-lateral
    const forward=depth*Math.cos(yaw)+side*Math.sin(yaw)
    const z=forward*Math.cos(pitch)-p.camera*Math.sin(pitch)
    if(z<.18)continue
    // La distancia de referencia mantiene estable el plano medio al cambiar la fuga.
    const opticalDepth=p.perspective===1 ? z : 9*Math.pow(z/9,p.perspective)
    const flat=(side*Math.cos(yaw)-depth*Math.sin(yaw))/opticalDepth
    const angle=Math.atan(flat)
    const x=W/2+focal*((1-p.lens)*flat+p.lens*angle)
    const scale=focal/opticalDepth*((1-p.lens)+p.lens*Math.cos(angle))
    const foot=horizon+bend(x)+p.camera*scale/Math.cos(pitch)
    const zoom=scale*.0037*f.scale*p.size, height=236*zoom
    if(x+120*zoom<left || x-120*zoom>right || foot-height>bottom+8 || foot+height<top)continue
    const nearFade=1-Math.max(0,1-depth)*Math.max(0,1-p.perspective)
    ctx.globalAlpha=nearFade*Math.min(1,(DEPTH-depth)/2.4)*(1-p.mist*.76*(depth/DEPTH)**.8)
    ctx.drawImage(art.shadow,x-125*zoom,foot-13*zoom,158*zoom,23*zoom)
    // Cada planta conserva su desfase y subdivisión al repetir el recorrido.
    const rhythm=beat*(1+(f.variation%3===0?1:0))+f.phase/TAU*3
    const pulse=p.beats ? p.disco*((1+Math.cos(rhythm*TAU))*.5)**5 : 0
    const colorBeat=beat+(p.beats ? p.disco*(f.phase/TAU*2+f.keep) : 0)
    const step=Math.floor(colorBeat)
    const lean=pulse*.18*Math.sin(f.phase)+p.wind*.047*Math.sin(phase*TAU+f.phase)
    ctx.save();ctx.translate(x,foot);ctx.transform(1,0,lean,1,0,0)
    ctx.rotate(-p.lens*.33*angle)
    ctx.scale(1+pulse*.07,1+pulse*.12)
    const sprites=depth>10 && p.mist>.01 ? art.distant : art.flowers
    const group=(f.variation%3+step)%3, slot=f.variation
    ctx.globalAlpha=1
    ctx.drawImage(sprites[group*12+slot],-89*zoom,-223*zoom,184*zoom,height)
    ctx.restore()
  }
  ctx.restore()
}
