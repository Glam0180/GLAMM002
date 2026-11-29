export const defaults={duration:10,laps:1,horizon:39,camera:1.6,density:1,size:1,wind:.5,noise:.45,clouds:.55,hue:268}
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
  const green=hue+180, ink=hsl(hue,43,20), stalk=hsl(green,59,25)
  const x=80+(r()-.5)*28, y=49+r()*20
  const tilt=(r()-.5)*.68, squash=.47+.44*r()
  g.lineCap='round';g.lineWidth=4;g.strokeStyle=stalk
  g.beginPath();g.moveTo(89,223);g.quadraticCurveTo(94,152,x,y);g.stroke()
  for(let i=0;i<4;i++){
    const side=i%2?-1:1, ly=201-i*22, lx=88+(x-88)*i/7
    g.save();g.translate(lx,ly);g.scale(side,1)
    g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(8,-23,39,-30);g.quadraticCurveTo(27,-6,0,0)
    g.fillStyle=i%2?stalk:hsl(green,64,36);g.fill()
    g.clip();g.fillStyle=ink;g.globalAlpha=noise*.55
    for(let k=0;k<75;k++)g.fillRect(r()*40,-r()*26,1.6,1.3)
    g.restore()
  }
  g.translate(x,y);g.rotate(tilt);g.scale(1,squash)
  const count=12+index%4
  for(let i=0;i<count;i++){
    g.save();g.rotate(TAU*i/count);const len=41+r()*11
    g.beginPath();g.moveTo(6,0);g.bezierCurveTo(19,-7,len-6,-12,len,-5)
    g.bezierCurveTo(len+5,3,len-9,8,7,3);g.closePath()
    g.fillStyle=i%4===0?hsl(hue,37,89):'#fffdee';g.fill()
    g.clip();g.beginPath();g.moveTo(7,2);g.lineTo(len-3,0);g.lineTo(14,8)
    g.fillStyle=hsl(hue,36,76);g.fill();g.globalAlpha=noise*.65;g.fillStyle=ink
    for(let k=0;k<17;k++)g.fillRect(8+r()*29,1+r()*3,1.4,1.3)
    g.restore()
  }
  ellipse(g,0,1,13,13,0,ink);ellipse(g,0,-2,13,12,0,'#ffbd16')
  g.fillStyle='#ab580e'
  for(let i=0;i<20;i++){const a=r()*TAU,rad=r()*10;g.fillRect(Math.cos(a)*rad,Math.sin(a)*rad-2,1.7,1.7)}
  return c
}
function groundShadow(hue,noise){
  const c=surface(160,48),g=c.getContext('2d'),r=rng(33)
  ellipse(g,80,24,76,17,-.06,hsl(hue,38,27));g.clip()
  g.globalAlpha=noise*.75;g.fillStyle='#faf7ca'
  for(let i=0;i<1200;i++)g.fillRect(r()*160,r()*48,1.4,1)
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
  if(p.hue!==cached.hue || p.noise!==cached.noise){
    cached={hue:p.hue,noise:p.noise,flowers:Array.from({length:12},(_,i)=>daisy(i,p.hue,p.noise)),shadow:groundShadow(p.hue,p.noise)}
  }
  return cached
}
export function render(ctx,phase,p){
  phase%=1
  const art=artwork(p), green=p.hue+180
  const horizon=H*p.horizon/100, travel=phase*p.laps*DEPTH%DEPTH
  ctx.save();ctx.scale(ctx.canvas.width/W,ctx.canvas.height/H)
  ctx.fillStyle=hsl(p.hue,66,52);ctx.fillRect(0,0,W,H)
  ctx.globalAlpha=p.clouds
  for(let x=(phase-1)*960;x<W;x+=960)ctx.drawImage(skyPrint,x,15,960,horizon*.9)
  ctx.globalAlpha=1
  // Dos siluetas planas mantienen estable la línea lejana.
  for(let layer=0;layer<2;layer++){
    ctx.fillStyle=layer?hsl(green,44,45):hsl(p.hue,37,43)
    ctx.beginPath();ctx.moveTo(-4,horizon+45)
    for(let x=-4;x<=W+8;x+=5){
      const ridge=layer?8:19
      ctx.lineTo(x,horizon-ridge+ridge*.45*Math.sin(x*.010+layer)+ridge*.28*Math.sin(x*.022+1.6))
    }
    ctx.lineTo(W+8,horizon+45);ctx.fill()
  }
  ctx.fillStyle=hsl(green,65,52);ctx.fillRect(0,horizon,W,H-horizon)
  // Parcelas largas y estrechas convergen hacia el mismo punto que las flores.
  for(let i=-16;i<=16;i++){
    const lane=i*1.53, bottom=(H-horizon)/p.camera
    ctx.beginPath();ctx.moveTo(540+lane*13,horizon+13*p.camera)
    ctx.lineTo(540+(lane+.17)*bottom,H);ctx.lineTo(540+(lane-.07)*bottom,H)
    ctx.fillStyle=hsl(green,62,49);ctx.fill()
  }
  let split=field.findIndex(f=>f.z>=travel)
  if(split<0)split=field.length
  for(let k=0;k<field.length;k++){
    const f=field[(split+field.length-1-k)%field.length]
    if(f.keep>p.density/1.5)continue
    const depth=(f.z-travel+DEPTH)%DEPTH
    if(depth<.12)continue
    const scale=830/depth, foot=horizon+p.camera*scale
    const zoom=scale*.0037*f.scale*p.size, height=236*zoom
    const x=540+f.x*scale
    if(x+115*zoom<0 || x-115*zoom>W || foot-height>H+8)continue
    ctx.globalAlpha=Math.min(1,(DEPTH-depth)/2.4)
    ctx.drawImage(art.shadow,x-125*zoom,foot-13*zoom,158*zoom,23*zoom)
    const lean=p.wind*.047*Math.sin(phase*TAU+f.phase)
    ctx.save();ctx.translate(x,foot);ctx.transform(1,0,lean,1,0,0)
    ctx.drawImage(art.flowers[f.variation],-89*zoom,-223*zoom,184*zoom,height)
    ctx.restore()
  }
  ctx.restore()
}
