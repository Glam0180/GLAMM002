// Valores de inicio tomados del preset del usuario (AFICHE · BASE · AUTOGRAPHY).
export const defaults={style:1,world:0,
  focalMM:37.2,fov:51.6,perspective:.93,squeeze:.95,lens:1,mist:1,
  duration:16,laps:2,horizon:44,camera:2.1,
  yaw:-8.5,pitch:3,roll:12.5,camX:-1.75,sway:.2,spins:0,
  tickerFont:3,tickerSize:200,tickerArch:.89,tickerY:50,tickerWidth:.85,tickerHeight:1,tickerWeight:2,
  tickerOffset:0,tickerSpeed:1,echoes:2,echoGap:4,echoFade:.34,sparkles:8,sparkleSize:1,
  beats:6,disco:.78,density:.78,size:1.3,wind:.45,noise:.75,
  ridgeHeight:1,ridgeCount:5,ridgeWidth:.96,ridgeHue:-85,ridgeLight:-32,
  saturation:1,curve:0,brightness:1,grain:0,horizonGlow:.6,
  clouds:.95,sunRise:.14,sunSize:1.16,sunX:0,meteors:5,meteorLength:1,hue:188}
const TAU=Math.PI*2, W=1080, H=1440, DEPTH=36
// Resolución del lienzo destino respecto a 1080×1440 (2 al exportar con supersampling).
let RES=1
// Las capas rasterizadas (letras, nubes, cielo curvo) se pintan como mínimo al doble
// para que al rotar/curvar/remuestrear no se pixelen.
const spriteRes=()=>Math.max(2,Math.ceil(RES))
const crisp=g=>{g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';return g}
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
// Estética AFICHE: tintas planas de serigrafía. Cada mundo es una paleta completa;
// el control de tono la gira a partir de 218°, así el valor por defecto da los colores del cartel.
const worlds=[
  // BASE · cobalto, sol rojo, pasto lima y tréboles pervinca.
  {skyTop:[234,92,36],sky:[229,90,50],skyLow:[222,96,58],sun:[4,100,52],
    peri:[228,100,84],periDark:[232,52,56],yellow:[54,100,62],yellowDark:[42,92,44],pale:[230,100,95],paleDark:[232,52,56],
    stem:[228,100,84],center:[54,100,62],center2:[4,100,52],title:[54,100,62],
    green:[102,76,40],lime:[78,92,52],grassLight:[54,100,62],leaf:[112,70,27],deep:[108,82,8],
    ink:[0,0,2],facet:[0,0,2],facetAlpha:.86,eye:false,font:1,mountLight:[162,58,76],mountDark:[146,48,32],
    script:{red:[4,80,50],wine:[358,85,30],rim:[50,100,60],glow:[52,100,62],core:[56,100,90],
      spark:[4,80,50],sparkEdge:[358,85,30],sparkGlow:[52,100,62]},
    block:{top:[54,100,64],mid:[40,100,56],bottom:[28,100,52],side:[0,0,6],line:[0,0,2]}},
  // 1 · girasoles: cielo rojo a naranja, suelo dorado, sol crema, flores amarillas, rosa y azul.
  {skyTop:[350,82,50],sky:[2,86,56],skyLow:[24,96,60],sun:[22,80,92],
    peri:[47,97,56],periDark:[32,92,38],yellow:[312,78,68],yellowDark:[305,58,42],pale:[214,86,70],paleDark:[226,62,44],
    stem:[142,62,32],center:[22,62,26],center2:[172,70,36],title:[48,98,58],
    green:[36,96,52],lime:[46,98,58],grassLight:[312,78,68],leaf:[18,68,34],deep:[30,92,40],
    ink:[0,0,2],facet:[0,0,2],facetAlpha:.86,eye:false,font:1,mountLight:[40,96,70],mountDark:[18,78,40],
    script:{red:[312,76,62],wine:[300,62,26],rim:[50,100,62],glow:[48,100,60],core:[52,100,90],
      spark:[312,76,62],sparkEdge:[300,62,26],sparkGlow:[48,100,60]},
    block:{top:[48,98,60],mid:[36,98,56],bottom:[52,100,85],side:[305,60,32],line:[0,0,2]}},
  // 2 · festival: turquesa que se vuelve crema en el horizonte, anillos durazno detrás del sol,
  // pasto salvia, flores rosa salmón con centro de ojo, contornos azul petróleo y titular en bloque 3D.
  {skyTop:[194,60,46],sky:[190,50,60],skyLow:[34,70,86],sun:[24,92,62],
    sunRings:[[30,78,88],[18,88,72],[36,92,80],[10,80,62],[42,96,82],[20,92,64],[48,96,88]],
    peri:[352,82,76],periDark:[352,64,46],yellow:[8,86,74],yellowDark:[356,62,42],pale:[38,60,93],paleDark:[205,50,42],
    stem:[180,45,26],center:[205,72,52],center2:[205,72,52],title:[356,78,54],
    green:[80,30,60],lime:[68,40,71],grassLight:[52,50,84],leaf:[150,28,42],deep:[92,24,50],
    ink:[200,48,16],facet:[186,40,30],facetAlpha:.72,eye:true,font:2,mountLight:[168,42,76],mountDark:[184,40,32],
    script:{red:[356,80,52],wine:[350,72,28],rim:[40,100,66],glow:[34,100,64],core:[46,100,90],
      spark:[228,40,90],sparkEdge:[222,30,48],sparkGlow:[40,70,86]},
    block:{top:[356,80,52],mid:[16,92,58],bottom:[40,85,84],side:[350,70,30],line:[200,48,16]}}
]
export const worldFonts=worlds.map(w=>w.font)
function posterColors(hue,world=0){
  const rot=hue-218, w=worlds[world]||worlds[0], P=([h,s,l])=>hsl(h+rot,s,l)
  const out={}
  for(const [key,value] of Object.entries(w)){
    if(key==='script' || key==='block')continue
    out[key]=Array.isArray(value) ? (Array.isArray(value[0]) ? value.map(P) : P(value)) : value
  }
  return out
}
const ink='#050505'
function speckles(w,h,count,colors,base,seed,shape){
  const c=surface(w,h),g=c.getContext('2d'),r=rng(seed)
  if(base){g.fillStyle=base;g.fillRect(0,0,w,h)}
  for(let i=0;i<count;i++){
    let x=r()*w,y=r()*h
    if(shape){const a=r()*TAU,d=Math.sqrt(r());x=w/2+Math.cos(a)*d*w*.48;y=h/2+Math.sin(a)*d*h*.44}
    const v=r(),s=1.4+r()*2.6
    g.fillStyle=colors.find(([limit])=>v<limit)[1]
    g.fillRect(x,y,s,s*(.7+r()*.6))
  }
  return c
}
function posterTextures(col){
  const mix=[[.36,col.green],[.64,col.lime],[.78,col.grassLight],[.9,col.leaf],[1,col.ink]]
  const grass=speckles(192,192,5200,mix,col.deep,61)
  const tufts=Array.from({length:6},(_,i)=>speckles(72,22,80,
    [[.42,col.lime],[.72,col.yellow],[.93,col.green],[1,col.peri]],null,140+i,true))
  const grain=surface(128,128),g=grain.getContext('2d'),data=g.createImageData(128,128),r=rng(5)
  for(let i=0;i<data.data.length;i+=4){const v=r()*255;data.data.set([v,v,v,46],i)}
  g.putImageData(data,0,0)
  return {grassTex:grass,tufts,grainTex:grain}
}
// Contorno negro de grosor constante alrededor de cualquier silueta.
function outlined(c,w,color=ink){
  const o=surface(c.width,c.height),g=o.getContext('2d'),black=surface(c.width,c.height),b=black.getContext('2d')
  b.drawImage(c,0,0);b.globalCompositeOperation='source-in';b.fillStyle=color;b.fillRect(0,0,c.width,c.height)
  for(let k=0;k<16;k++)g.drawImage(black,Math.cos(k*TAU/16)*w,Math.sin(k*TAU/16)*w)
  g.drawImage(c,0,0);return o
}
function heart(g,s,fill,vein){
  g.beginPath();g.moveTo(0,0)
  g.bezierCurveTo(-s*.16,-s*.26,-s*.64,-s*.42,-s*.56,-s*.78)
  g.bezierCurveTo(-s*.48,-s*1.06,-s*.12,-s*1.08,0,-s*.82)
  g.bezierCurveTo(s*.12,-s*1.08,s*.48,-s*1.06,s*.56,-s*.78)
  g.bezierCurveTo(s*.64,-s*.42,s*.16,-s*.26,0,0)
  g.closePath();g.fillStyle=fill;g.fill()
  g.beginPath();g.moveTo(0,-s*.08);g.lineTo(0,-s*.74);g.lineWidth=2.2;g.strokeStyle=vein;g.stroke()
}
// Tréboles y margaritas planas como los del afiche: tinta pervinca, amarilla o blanca.
function posterFlower(index,group,col){
  const c=surface(184,236),g=c.getContext('2d'),r=rng(900+index)
  const tone=[col.peri,col.yellow,col.pale][group], vein=[col.periDark,col.yellowDark,col.paleDark][group]
  const x=77+(r()-.5)*34,y=62+r()*14
  g.beginPath();g.moveTo(89,222);g.quadraticCurveTo(95+(r()-.5)*20,150,x,y)
  g.lineWidth=5;g.strokeStyle=col.ink;g.stroke();g.lineWidth=2.6;g.strokeStyle=col.stem;g.stroke()
  g.translate(x,y);g.rotate((r()-.5)*.9);g.scale(1,.8+r()*.2)
  if(index%3===0){
    for(let k=0;k<4;k++){g.save();g.rotate(Math.PI/4+k*Math.PI/2);heart(g,37,tone,vein);g.restore()}
    if(col.eye)eye(g,9,col)
  }else if(index%3===1){
    for(let k=0;k<3;k++){g.save();g.rotate(k*TAU/3);heart(g,40,tone,vein);g.restore()}
    if(col.eye)eye(g,9,col)
  }else{
    for(let k=0;k<12;k++){
      g.save();g.rotate(k*TAU/12);g.beginPath();g.ellipse(25,0,21,7.5,0,0,TAU)
      g.fillStyle=tone;g.fill();g.lineWidth=1.6;g.strokeStyle=vein;g.stroke();g.restore()
    }
    if(col.eye)eye(g,14,col)
    else ellipse(g,0,0,13,13,0,group===1?col.center2:col.center)
  }
  return outlined(c,3.2,col.ink)
}
// Centro de ojo: esclerótica crema, iris azul, pupila y un brillo.
function eye(g,r,col){
  ellipse(g,0,0,r,r,0,col.pale)
  g.lineWidth=1.4;g.strokeStyle=col.ink;g.stroke()
  ellipse(g,r*.12,r*.05,r*.62,r*.62,0,col.center)
  ellipse(g,r*.15,r*.08,r*.3,r*.3,0,col.ink)
  ellipse(g,-r*.12,-r*.22,r*.16,r*.16,0,'#fff')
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
function posterShadow(col){
  const c=surface(160,48),g=c.getContext('2d')
  g.globalAlpha=.85;ellipse(g,82,25,72,17,0,col.ink);return c
}
// Los CanvasPattern se crean por contexto para que la exportación y la vista compartan textura.
function pattern(ctx,art,key){
  let byCtx=art.patterns.get(ctx)
  if(!byCtx)art.patterns.set(ctx,byCtx={})
  return byCtx[key]||(byCtx[key]=ctx.createPattern(art[key],'repeat'))
}
// Nubes ASCII en tres tamaños de carácter. Cada capa es una tira que se repite cada 960 px
// y avanza un número entero de tiras por loop, así el video empata sin salto.
function cloudLayer(seed,font,cellW,cellH,height,count,size){
  const c=surface(960*2,height*2),g=c.getContext('2d'),r=rng(seed)
  g.scale(2,2)
  g.font='bold '+font+'px monospace'
  const puffs=Array.from({length:count},()=>[r(),.25+r()*.5,size*(.6+r()*.8),size*(.35+r()*.4)*960/height])
  for(let y=cellH;y<height;y+=cellH)for(let x=0;x<960;x+=cellW){
    let d=0
    for(const [cx,cy,rx,ry] of puffs){
      const dx=Math.abs(x/960-cx),dy=y/height-cy
      d+=Math.exp(-2*(Math.min(dx,1-dx)**2/rx**2+dy**2/ry**2))
    }
    const v=Math.min(.99,d*(.75+r()*.35))
    if(v<.08)continue
    g.fillStyle='rgba(255,255,239,'+(.21+.70*v)+')'
    g.fillText('.:+=ox08#'[Math.floor(v*9)],x,y)
  }
  return c
}
// [tira, altura en el cielo (0 arriba, 1 horizonte), alto relativo, vueltas por loop, parallax]
const cloudBands=[
  [cloudLayer(91,8,6,8,150,9,.05),.08,.16,1,.55],
  [cloudLayer(92,13,10,13,240,6,.09),.3,.28,1,.7],
  [cloudLayer(93,20,15,20,300,4,.13),.56,.36,2,.85],
  [cloudLayer(94,10,8,10,180,7,.06),.78,.18,3,.95]
]
function paintClouds(ctx,phase,p,left,right,horizon,panorama,alpha){
  const skyTop=horizon-H*p.horizon/100, skyH=H*p.horizon/100
  for(const [tex,at,tall,laps,parallax] of cloudBands){
    const h=skyH*tall, y=skyTop+skyH*at-h/2
    ctx.globalAlpha=alpha
    for(let x=left+((phase*laps*960+panorama*parallax-left)%960+960)%960-960;x<right;x+=960)
      ctx.drawImage(tex,x,y,960,h)
  }
  ctx.globalAlpha=1
}
// Estrellas fugaces: trazo vectorial negro y fino, paralelo al ticker, con un destello en la punta.
// Alturas escalonadas en todo el cielo (de arriba al horizonte): la i-ésima cae en su propia franja.
const meteorSeeds=(()=>{const r=rng(321);return Array.from({length:16},(_,i)=>({
  x:.1+r()*.9,y:.04+.92*(((i*7)%16)+.2+r()*.6)/16,dir:r()<.5?-1:1,slope:.28+r()*.3,arc:.12+r()*.18,
  cycles:2+Math.floor(r()*3),offset:r(),life:.09+r()*.06,len:.22+r()*.16}))})()
function paintMeteors(ctx,phase,p,left,right,horizon,inkColor){
  const skyTop=horizon-H*p.horizon/100, skyH=H*p.horizon/100
  // Viajan paralelas al ticker y en su mismo sentido; la rotación y la curva del lente las doblan igual.
  const dir=Math.sign(p.tickerSpeed)||1
  ctx.save();ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=inkColor;ctx.globalAlpha=1
  for(let i=0;i<p.meteors;i++){
    const m=meteorSeeds[i], t=(phase*m.cycles+m.offset)%1
    if(t>m.life)continue
    // Entran por un borde y salen por el otro: la cola completa queda fuera al empezar y al terminar.
    const tail=W*m.len*p.meteorLength, u=t/m.life, y=skyTop+skyH*m.y
    const from=dir>0 ? left : right, to=dir>0 ? right+tail : left-tail
    const head=from+(to-from)*u
    // La estela se afina hacia atrás, pero siempre opaca.
    const steps=14
    for(let k=0;k<steps;k++){
      ctx.lineWidth=.4+2.2*(k+1)/steps
      ctx.beginPath();ctx.moveTo(head-dir*tail*(1-k/steps),y);ctx.lineTo(head-dir*tail*(1-(k+1)/steps),y);ctx.stroke()
    }
    const r=12
    ctx.lineWidth=1.6;ctx.beginPath()
    ctx.moveTo(head-r,y);ctx.lineTo(head+r,y);ctx.moveTo(head,y-r);ctx.lineTo(head,y+r)
    ctx.moveTo(head-r*.4,y-r*.4);ctx.lineTo(head+r*.4,y+r*.4);ctx.moveTo(head+r*.4,y-r*.4);ctx.lineTo(head-r*.4,y+r*.4)
    ctx.stroke()
  }
  ctx.restore()
}
let cached={}
function artwork(p){
  const poster=p.style===1
  if(p.hue!==cached.hue || p.noise!==cached.noise || p.mist!==cached.mist || poster!==cached.poster || p.world!==cached.world){
    const colors=palette(p.hue), pc=posterColors(p.hue,p.world)
    cached={colors,pc,poster,world:p.world,hue:p.hue,noise:p.noise,patterns:new WeakMap(),
      flowers:Array.from({length:36},(_,i)=>poster ? posterFlower(i%12,Math.floor(i/12),pc)
        : flower(i%12,Math.floor(i/12),colors.flowers)),
      shadow:poster ? posterShadow(pc) : groundShadow(colors.ground,p.noise)}
    if(poster)Object.assign(cached,posterTextures(pc))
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
// ═══ Ticker SCRIPT: rotulado rojo con borde vino y halo amarillo, ondulado y con destellos ═══
const scriptText='Por Amarte'
function scriptColors(hue,world=0){
  const rot=hue-218, w=(worlds[world]||worlds[0]).script, P=([h,s,l],a=1)=>'hsla('+(h+rot)+' '+s+'% '+l+'% / '+a+')'
  return {red:P(w.red),wine:P(w.wine),rim:P(w.rim),glow:P(w.glow,.95),core:P(w.core),
    spark:P(w.spark),sparkEdge:P(w.sparkEdge),sparkGlow:P(w.sparkGlow,.9)}
}
function blockColors(hue,world=0){
  const rot=hue-218, w=(worlds[world]||worlds[0]).block, out={}
  for(const [key,[h,s,l]] of Object.entries(w))out[key]=hsl(h+rot,s,l)
  return out
}
// ═══ Ticker BLOQUE: mayúsculas condensadas en arco, con extrusión 3D y degradado ═══
const blockText='POR AMARTE'
let blockCache={}
function blockSprite(p){
  const R=spriteRes(), key=[p.tickerSize,p.tickerWeight,p.hue,p.world,p.tickerArch,R].join()
  if(blockCache.key===key)return blockCache
  const size=p.tickerSize, c=blockColors(p.hue,p.world), weight=size*p.tickerWeight/100
  const probe=surface(1,1).getContext('2d');probe.font=size+'px Anton'
  const total=probe.measureText(blockText).width, ascent=size*.86
  const depth=Math.max(4,Math.round(size*.09)), line=Math.max(2,size*.022)+weight
  // Cada letra se coloca por su avance acumulado (respeta el kerning) sobre un arco de radio fijo.
  const radius=p.tickerArch>.01 ? total/(p.tickerArch*2.2) : Infinity
  const halfAngle=total/2/radius, drop=isFinite(radius) ? radius*(1-Math.cos(halfAngle)) : 0
  const pad=Math.ceil(size*.3+depth+line)
  const lw=Math.ceil(total+pad*2+depth), lh=Math.ceil(ascent+drop+pad*2+depth)
  const sprite=surface(lw*R,lh*R)
  const g=crisp(sprite.getContext('2d')), cx=lw/2-depth/2, baseY=pad+ascent
  g.scale(R,R)
  g.font=size+'px Anton';g.textAlign='center';g.lineJoin='round'
  const face=g.createLinearGradient(0,-ascent,0,0)
  face.addColorStop(0,c.top);face.addColorStop(.55,c.mid);face.addColorStop(1,c.bottom)
  const glyphs=[...blockText].map((ch,i)=>{
    const before=probe.measureText(blockText.slice(0,i)).width, w=probe.measureText(ch).width
    const s=before+w/2-total/2
    if(!isFinite(radius))return {ch,x:cx+s,y:baseY,a:0}
    const a=s/radius
    return {ch,x:cx+radius*Math.sin(a),y:baseY+radius*(1-Math.cos(a)),a}
  })
  const each=fn=>{for(const q of glyphs){g.save();g.translate(q.x,q.y);g.rotate(q.a);fn(q.ch);g.restore()}}
  // Extrusión: capas desplazadas hacia abajo a la derecha, luego el contorno y la cara frontal.
  for(let d=depth;d>0;d--)each(ch=>{
    g.lineWidth=line;g.strokeStyle=c.line;g.strokeText(ch,d*.55,d)
    g.fillStyle=c.side;g.fillText(ch,d*.55,d)
  })
  each(ch=>{g.lineWidth=line*2;g.strokeStyle=c.line;g.strokeText(ch,0,0)})
  each(ch=>{g.fillStyle=face;g.fillText(ch,0,0)})
  blockCache={key,sprite,warped:sprite,amp:0,res:R,lw,lh,originX:cx-total/2,baseline:baseY,width:total,ascent:ascent+drop*.6}
  return blockCache
}
let scriptCache={}
function scriptSprite(p){
  const family=p.tickerFont===3 ? 'Autography' : 'Yellowtail'
  const R=spriteRes(), key=[p.tickerSize,p.tickerWeight,p.hue,p.world,family,R].join()
  if(scriptCache.key===key)return scriptCache
  const size=p.tickerSize, c=scriptColors(p.hue,p.world), weight=size*p.tickerWeight/100
  const probe=surface(1,1).getContext('2d');probe.font=size+'px '+family
  const m=probe.measureText(scriptText), pad=Math.ceil(size*.42+weight)
  const ascent=Math.ceil(m.actualBoundingBoxAscent), descent=Math.ceil(m.actualBoundingBoxDescent)
  const lw=Math.ceil(m.actualBoundingBoxRight+m.actualBoundingBoxLeft)+pad*2, lh=ascent+descent+pad*2
  const sprite=surface(lw*R,lh*R)
  const g=crisp(sprite.getContext('2d')), x=pad+m.actualBoundingBoxLeft, y=pad+ascent
  g.scale(R,R)
  g.font=size+'px '+family;g.lineJoin='round'
  // Halo amarillo difuso en dos pasadas, luego el filo amarillo, el borde vino y la tinta roja.
  g.shadowColor=c.glow;g.fillStyle=c.rim
  g.shadowBlur=size*.3*R;g.fillText(scriptText,x,y);g.fillText(scriptText,x,y)
  g.shadowBlur=size*.1*R;g.lineWidth=size*.05+weight;g.strokeStyle=c.rim;g.strokeText(scriptText,x,y)
  g.shadowBlur=0
  g.lineWidth=size*.07+weight;g.strokeStyle=c.rim;g.strokeText(scriptText,x,y)
  g.lineWidth=size*.03+weight;g.strokeStyle=c.wine;g.strokeText(scriptText,x,y)
  if(weight>0){g.lineWidth=weight;g.strokeStyle=c.red;g.strokeText(scriptText,x,y)}
  g.fillStyle=c.red;g.fillText(scriptText,x,y)
  const amp=Math.ceil(size*.07)
  scriptCache={key,sprite,warped:surface(lw*R,(lh+amp*2)*R),amp,res:R,lw,lh,
    originX:x,baseline:y+amp,width:m.width,ascent,colors:c}
  return scriptCache
}
// Estrella de cuatro puntas largas y cuatro cortas, roja sobre un resplandor amarillo.
let sparkCache={}
function sparkSprite(hue,world){
  if(sparkCache.hue===hue && sparkCache.world===world)return sparkCache.sprite
  const c=scriptColors(hue,world),s=surface(128,128),g=s.getContext('2d')
  const glow=g.createRadialGradient(64,64,0,64,64,62)
  glow.addColorStop(0,c.core);glow.addColorStop(.28,c.sparkGlow);glow.addColorStop(1,'hsla(52 100% 62% / 0)')
  g.fillStyle=glow;g.fillRect(0,0,128,128)
  g.translate(64,64);g.beginPath()
  const tip=k=>{const a=k*Math.PI/4-Math.PI/2,l=k%2 ? 21 : 54;return [Math.cos(a)*l,Math.sin(a)*l]}
  g.moveTo(...tip(0))
  for(let k=1;k<=8;k++){
    const mid=(k-.5)*Math.PI/4-Math.PI/2
    g.quadraticCurveTo(Math.cos(mid)*4,Math.sin(mid)*4,...tip(k%8))
  }
  g.closePath();g.fillStyle=c.spark;g.fill();g.lineWidth=1.5;g.strokeStyle=c.sparkEdge;g.stroke()
  sparkCache={hue,world,sprite:s};return s
}
const sparkSeeds=(()=>{const r=rng(777);return Array.from({length:32},()=>({
  a:r()*TAU,ring:.95+r()*.3,scale:.55+r()*.7,cycles:2+Math.floor(r()*5),offset:r(),spin:(r()-.5)*.6}))})()
function drawScriptTicker(ctx,phase,p,left,right,horizon){
  const art=p.tickerFont===2 ? blockSprite(p) : scriptSprite(p), size=p.tickerSize
  // La línea base ondula en el sitio: el loop vuelve exacto porque la onda da ciclos enteros.
  // Todo en unidades lógicas; R es la densidad de píxeles real del sprite.
  const R=art.res, wg=crisp(art.warped.getContext('2d')), sw=art.lw, step=4
  if(art.amp){wg.setTransform(1,0,0,1,0,0);wg.clearRect(0,0,art.warped.width,art.warped.height)}
  const wave=x=>art.amp*Math.sin(TAU*(x/(size*2.6)-phase*2))
  for(let i=0;art.amp && i<sw;i+=step){
    const n=Math.min(step,sw-i), dy=art.amp+wave(i)
    wg.setTransform(R,R*(art.amp+wave(i+n)-dy)/n,0,R,i*R,dy*R)
    wg.drawImage(art.sprite,i*R,0,n*R,art.sprite.height,0,0,n+.25,art.lh)
  }
  wg.setTransform(1,0,0,1,0,0)
  const ww=art.warped.width/R, wh=art.warped.height/R
  ctx.save()
  ctx.scale(p.tickerWidth,1)
  left/=p.tickerWidth;right/=p.tickerWidth
  const spacing=art.width+size*.72+size*p.tickerWeight/100
  const origin=70/p.tickerWidth+spacing*(p.tickerOffset/100+phase*p.tickerSpeed)
  const first=origin+Math.floor((left-origin)/spacing)*spacing
  ctx.translate(0,horizon-H*p.horizon/100*p.tickerY/100)
  ctx.scale(1,p.tickerHeight)
  const spark=sparkSprite(p.hue,p.world)
  for(let x=first-spacing;x<right+spacing;x+=spacing){
    for(let k=p.echoes;k>0;k--){
      ctx.globalAlpha=p.echoFade*(1-k/(p.echoes+1))
      ctx.drawImage(art.warped,x-art.originX-k*p.echoGap,-art.baseline+k*p.echoGap/p.tickerHeight,ww,wh)
    }
    ctx.globalAlpha=1
    ctx.drawImage(art.warped,x-art.originX,-art.baseline,ww,wh)
    // Destellos en un anillo alrededor de la frase; cada uno se prende y se apaga a su ritmo.
    const cx=x+art.width/2, cy=-art.ascent*.42, rx=art.width/2+size*.22, ry=art.ascent*.95
    for(let i=0;i<p.sparkles;i++){
      const s=sparkSeeds[i], on=Math.max(0,Math.sin(TAU*(phase*s.cycles+s.offset)))**1.6
      if(on<.02)continue
      const r=size*.42*s.scale*p.sparkleSize*on
      ctx.save()
      ctx.translate(cx+Math.cos(s.a)*rx*s.ring,cy+Math.sin(s.a)*ry*s.ring)
      ctx.scale(1/p.tickerWidth,1/p.tickerHeight);ctx.rotate(s.spin)
      ctx.globalAlpha=Math.min(1,on*1.4)
      ctx.drawImage(spark,-r,-r,r*2,r*2)
      ctx.restore()
    }
  }
  ctx.restore()
}
function drawTicker(ctx,phase,p,left,right,horizon){
  if(p.tickerFont>=1)return drawScriptTicker(ctx,phase,p,left,right,horizon)
  ctx.save()
  ctx.font=p.tickerSize+'px Rilley'
  ctx.textBaseline='alphabetic'
  const text='POR AMARTE',metrics=ctx.measureText(text)
  ctx.scale(p.tickerWidth,1)
  left/=p.tickerWidth;right/=p.tickerWidth
  let outline=Math.max(1,p.tickerSize*.009); const weight=p.tickerSize*p.tickerWeight/100
  const spacing=metrics.width+weight+p.tickerSize*.72
  const origin=70/p.tickerWidth+spacing*(p.tickerOffset/100+phase*p.tickerSpeed)
  const first=origin+Math.floor((left-origin)/spacing)*spacing
  const y=horizon-H*p.horizon/100*p.tickerY/100
  ctx.translate(0,y)
  ctx.scale(1,p.tickerHeight)
  const top=-metrics.actualBoundingBoxAscent
  const poster=p.style===1, pc=poster && posterColors(p.hue,p.world)
  const warm=hsl(p.hue+128,65,44), shadow=poster ? pc.ink : hsl(p.hue+110,63,22)
  let ink=pc ? pc.title : ctx.createLinearGradient(0,top,0,0)
  if(!pc){ink.addColorStop(0,warm);ink.addColorStop(.7,hsl(p.hue+122,62,33));ink.addColorStop(1,shadow)}
  // En el afiche el titular va en amarillo con contorno negro grueso, como la caja del cartel.
  if(poster)outline*=2.6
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
  if(p.style===1){
    // Cobalto casi plano y un sol rojo de contorno negro que asoma detrás de las lomas.
    const pc=posterColors(p.hue,p.world)
    // Termina en la línea donde se apoyan montañas y flores, con un azul muy claro al fondo.
    const skyLine=ctx.createLinearGradient(0,horizon-H*p.horizon/100,0,horizon+seamNow)
    const [kh]=(worlds[p.world]||worlds[0]).sky, glow=p.horizonGlow
    skyLine.addColorStop(0,pc.skyTop);skyLine.addColorStop(.35*(1-glow*.3),pc.sky)
    if(glow>0){skyLine.addColorStop(1-glow*.45,pc.skyLow);skyLine.addColorStop(1,hsl(kh+p.hue-218,88,91))}
    else skyLine.addColorStop(1,pc.skyLow)
    ctx.fillStyle=skyLine;ctx.fillRect(left,top,right-left,bottom-top)
    // El sol se apoya en la base de la cordillera; su altura se mide en radios sobre esa línea.
    const sunR=H*.1*p.sunSize,sunX=W*.52+panorama*.8+W*p.sunX/100,sunY=horizon+seamNow-sunR*p.sunRise
    if(pc.sunRings){
      // Halo de anillos concéntricos alternando durazno, naranja y crema, como un arcoíris.
      const rings=pc.sunRings
      rings.forEach((tone,i)=>{
        ctx.beginPath();ctx.arc(sunX,sunY+sunR*.4,sunR*(3.1-i*.36),0,TAU)
        ctx.fillStyle=tone;ctx.globalAlpha=.55+.45*i/rings.length;ctx.fill()
      })
      ctx.globalAlpha=1
    }
    // Degradado del sol: más claro y cálido arriba, el pigmento pleno abajo.
    const [sh,ss,sl]=(worlds[p.world]||worlds[0]).sun, rot=p.hue-218
    const sunFill=ctx.createLinearGradient(0,sunY-sunR,0,sunY+sunR)
    sunFill.addColorStop(0,hsl(sh+rot+42,ss,Math.min(92,sl+26)))
    sunFill.addColorStop(.5,hsl(sh+rot+14,ss,Math.min(90,sl+10)))
    sunFill.addColorStop(1,hsl(sh+rot,ss,sl))
    ctx.beginPath();ctx.arc(sunX,sunY,sunR,0,TAU);ctx.fillStyle=sunFill;ctx.fill()
    ctx.lineWidth=6;ctx.strokeStyle=pc.ink;ctx.stroke()
  }else{
    sky.addColorStop(0,hsl(col.sky+19,63,36));sky.addColorStop(.43,hsl(col.sky,65,55))
    sky.addColorStop(.72,hsl(col.sky-5,56,68));sky.addColorStop(.89,hsl(col.sky-16,52,80));sky.addColorStop(1,hsl(col.sky-23,61,90))
    ctx.fillStyle=sky;ctx.fillRect(left,top,right-left,bottom-top)
  }
  paintClouds(ctx,phase,p,left,right,horizon,panorama,p.style===1 ? p.clouds*.8 : p.clouds)
  paintMeteors(ctx,phase,p,left,right,horizon,p.style===1 ? posterColors(p.hue,p.world).ink : '#0a0a0a')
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
  const bandBottom=Math.ceil(Math.max(horizon+seamNow+32,horizon-H*p.horizon/100*p.tickerY/100+p.tickerSize*p.tickerHeight*.6+p.echoes*p.echoGap+32))
  const width=Math.ceil(right-left),height=bandBottom-bandTop
  // La franja se rasteriza a la densidad del lienzo destino (2× al exportar) para que
  // la curvatura y la rotación del horizonte no la remuestreen a baja resolución.
  const S=Math.max(1,Math.ceil(RES))
  if(skyLayer.width!==width*S)skyLayer.width=width*S
  if(skyLayer.height!==height*S)skyLayer.height=height*S
  const layer=crisp(skyLayer.getContext('2d',{alpha:false}))
  layer.setTransform(S,0,0,S,-left*S,-bandTop*S)
  paintSky(layer,phase,p,col,left,left+width,bandTop,bandBottom,horizon,panorama)
  ctx.fillStyle=p.style===1 ? posterColors(p.hue,p.world).skyTop : hsl(col.sky+19,63,36);ctx.fillRect(left,top,width,bottom-top)
  // Cada franja sigue la tangente local: los trazos oblicuos siguen siendo continuos.
  for(let i=0;i<width;i+=8){
    const n=Math.min(8,width-i),x=left+i,dy=bend(x)
    ctx.save();ctx.translate(x,bandTop+dy);ctx.transform(1,(bend(x+n)-dy)/n,0,1,0,0)
    ctx.drawImage(skyLayer,i*S,0,n*S,height*S,0,0,n+.35,height)
    ctx.restore()
  }
}
// Cordillera plana de dos tonos: picos iguales a distancia fija unidos por una loma baja.
// Cara iluminada clara y cara en sombra oscura, sin textura ni contorno, como un recorte de papel.
const period=1600
// Línea donde termina el campo de flores; la cordillera y el sol se apoyan en ella.
let seamNow=0
function drawSierras(ctx,left,right,bottom,horizon,panorama,bend,col,art,scale=1,p){
  const offset=panorama*.86, slot=period/p.ridgeCount, rise=96*scale
  // Tramo: loma baja, pie izquierdo, pico y pie derecho; el ancho separa los pies del pico.
  const half=p.ridgeWidth/2, ridgeSlot=[[0,10],[.5-half,16],[.5,1],[.5+half,16]]
  const first=Math.floor((left-offset)/slot)-1,last=Math.ceil((right-offset)/slot)+1
  const at=(u,h)=>{const x=u*slot+offset;return [x,horizon+seamNow+bend(x)-h]}
  const ridge=new Path2D(),shade=new Path2D()
  ridge.moveTo(...at(first,-2))
  for(let k=first;k<=last;k++){
    for(const [u,h] of ridgeSlot)ridge.lineTo(...at(k+u,h===1 ? rise : h*scale))
    const top=at(k+.5,rise),foot=at(k+.5+half,16*scale)
    shade.moveTo(...top);shade.lineTo(...foot);shade.lineTo(top[0],foot[1]);shade.closePath()
  }
  ridge.lineTo(...at(last+1,10*scale))
  // Se cierra siguiendo la línea donde terminan las flores, para no tapar el pasto.
  for(let u=last+1;u>=first;u-=.125)ridge.lineTo(...at(u,-2))
  ridge.closePath()
  // Tono y luz propios: giran y aclaran los dos colores del mundo activo.
  const rot=p.hue-218, w=worlds[p.world]||worlds[0]
  const base=art.poster ? [w.mountLight,w.mountDark].map(([h,sat,l])=>[h+rot,sat,l])
    : [[col.ground+64,48,80],[col.ground+48,40,36]]
  const [light,dark]=base.map(([h,sat,l])=>hsl(h+p.ridgeHue,sat,Math.max(4,Math.min(96,l+p.ridgeLight))))
  ctx.fillStyle=light;ctx.fill(ridge)
  ctx.save();ctx.clip(ridge);ctx.fillStyle=dark;ctx.fill(shade);ctx.restore()
}
const turf=(()=>{const r=rng(4040);return Array.from({length:5200},(_,i)=>({x:(r()-.5)*47,z:r()*DEPTH,v:i%6,s:.7+.7*r()}))
  .sort((a,b)=>a.z-b.z)})()
// ═══ Ajustes de imagen: saturación, curva en S y brillo sobre el cuadro terminado ═══
let curveNode=null, curveValue=null
// La curva vive en un filtro SVG (tabla por canal) que el canvas aplica con url(#...).
function curveFilter(k){
  if(!curveNode){
    const ns='http://www.w3.org/2000/svg', svg=document.createElementNS(ns,'svg')
    svg.setAttribute('width','0');svg.setAttribute('height','0');svg.style.position='absolute'
    svg.innerHTML='<filter id="pradera-curve" color-interpolation-filters="sRGB"><feComponentTransfer>'+
      '<feFuncR type="table"/><feFuncG type="table"/><feFuncB type="table"/></feComponentTransfer></filter>'
    document.body.append(svg);curveNode=svg
  }
  if(curveValue!==k){
    // k > 0 oscurece sombras y abre luces; k < 0 aplana el contraste.
    const table=Array.from({length:33},(_,i)=>{const x=i/32;return Math.min(1,Math.max(0,x-k*Math.sin(TAU*x)/TAU*1.6)).toFixed(4)}).join(' ')
    curveNode.querySelectorAll('feFuncR,feFuncG,feFuncB').forEach(f=>f.setAttribute('tableValues',table))
    curveValue=k
  }
  return 'url(#pradera-curve)'
}
const gradeLayer=surface(1,1)
function grade(ctx,p){
  const filters=[]
  if(p.saturation!==1)filters.push('saturate('+p.saturation+')')
  if(p.curve)filters.push(curveFilter(p.curve))
  if(p.brightness!==1)filters.push('brightness('+p.brightness+')')
  if(!filters.length)return
  const c=ctx.canvas
  if(gradeLayer.width!==c.width)gradeLayer.width=c.width
  if(gradeLayer.height!==c.height)gradeLayer.height=c.height
  const g=gradeLayer.getContext('2d');g.clearRect(0,0,c.width,c.height);g.drawImage(c,0,0)
  ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='copy'
  ctx.filter=filters.join(' ');ctx.drawImage(gradeLayer,0,0);ctx.restore()
}
export function render(ctx,phase,p){
  renderScene(ctx,phase,p)
  grade(ctx,p)
}
function renderScene(ctx,phase,p){
  phase-=Math.floor(phase)
  RES=ctx.canvas.width/W;crisp(ctx)
  const art=artwork(p), col=art.colors, poster=art.poster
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
  // Proyección compartida por flores y matas de pasto.
  function project(worldX,depth){
    const side=worldX-lateral
    const forward=depth*Math.cos(yaw)+side*Math.sin(yaw)
    const z=forward*Math.cos(pitch)-p.camera*Math.sin(pitch)
    if(z<.18)return null
    // La distancia de referencia mantiene estable el plano medio al cambiar la fuga.
    const opticalDepth=p.perspective===1 ? z : 9*Math.pow(z/9,p.perspective)
    const flat=(side*Math.cos(yaw)-depth*Math.sin(yaw))/opticalDepth
    const angle=Math.atan(flat)
    const x=W/2+focal*((1-p.lens)*flat+p.lens*angle)
    const scale=focal/opticalDepth*((1-p.lens)+p.lens*Math.cos(angle))
    return {x,angle,scale,foot:horizon+bend(x)+p.camera*scale/Math.cos(pitch)}
  }
  // Las flores más lejanas no llegan al horizonte matemático: se calcula dónde se apoyan.
  const far=project(lateral,DEPTH-1.2)
  seamNow=far ? Math.max(0,far.foot-horizon-bend(far.x)) : 0
  paintCurvedSky(ctx,phase,p,col,left,right,top,bottom,horizon,panorama,bend)
  const groundBottom=Math.max(bottom,horizon+bend(right)+100)
  let earth
  if(poster)earth=pattern(ctx,art,'grassTex')
  else{
    earth=ctx.createLinearGradient(0,horizon,0,horizon+H*(1-p.horizon/100))
    earth.addColorStop(0,hsl(col.ground-10,68,62));earth.addColorStop(.19,hsl(col.ground-6,62,72))
    earth.addColorStop(.50,hsl(col.ground,54,65));earth.addColorStop(.85,hsl(col.ground+7,48,56));earth.addColorStop(1,hsl(col.ground+14,48,48))
  }
  ctx.beginPath();ctx.moveTo(left,groundBottom)
  for(let x=left;x<=right;x+=2)ctx.lineTo(x,horizon+seamNow+bend(x))
  ctx.lineTo(right,groundBottom);ctx.fillStyle=earth;ctx.fill()
  ctx.beginPath()
  for(let x=left;x<=right;x+=2)ctx.lineTo(x,horizon+seamNow+bend(x))
  ctx.strokeStyle=poster ? art.pc.ink : hsl(col.ground+17,49,34);ctx.lineWidth=poster ? 2.5 : 1.4;ctx.stroke()
  // La cordillera va encima del suelo, apoyada donde terminan las flores.
  drawSierras(ctx,left,right,groundBottom+seamNow,horizon,panorama,bend,col,art,p.ridgeHeight,p)
  if(poster){
    // Matas de pasto granulado que avanzan con la cámara: dan profundidad a la textura plana.
    let start=turf.findIndex(t=>t.z>=travel)
    if(start<0)start=turf.length
    for(let k=0;k<turf.length;k++){
      const t=turf[(start+turf.length-1-k)%turf.length]
      if(t.v>=6*Math.min(1,p.density))continue
      const depth=(t.z-travel+DEPTH)%DEPTH
      if(depth<.15)continue
      const pr=project(t.x,depth)
      if(!pr)continue
      const zoom=pr.scale*.0037*t.s
      if(pr.x+110*zoom<left || pr.x-110*zoom>right || pr.foot-30*zoom>bottom || pr.foot+30*zoom<top)continue
      ctx.globalAlpha=Math.min(1,(DEPTH-depth)/2.4)
      ctx.drawImage(art.tufts[t.v],pr.x-108*zoom,pr.foot-16*zoom,216*zoom,33*zoom)
    }
    ctx.globalAlpha=1
  }
  let split=field.findIndex(f=>f.z>=travel)
  if(split<0)split=field.length
  for(let k=0;k<field.length;k++){
    const f=field[(split+field.length-1-k)%field.length]
    if(f.keep>p.density/1.5)continue
    const depth=(f.z-travel+DEPTH)%DEPTH
    if(depth<.12)continue
    const pr=project(f.x,depth)
    if(!pr)continue
    const {x,angle,scale,foot}=pr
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
  if(poster && p.grain>0){
    // Grano de impresión opcional y fijo (no cambia por cuadro): el ruido animado arruina la compresión del MP4.
    ctx.save();ctx.scale(ctx.canvas.width/W,ctx.canvas.height/H)
    ctx.globalCompositeOperation='overlay';ctx.globalAlpha=p.grain
    ctx.fillStyle=pattern(ctx,art,'grainTex');ctx.fillRect(0,0,W,H)
    ctx.restore()
  }
}
