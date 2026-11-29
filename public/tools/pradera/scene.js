export const defaults={duration:10,laps:1,horizon:39,camera:1.6,density:.85,size:1.1,wind:.5,noise:.36,clouds:.45,hue:184,lens:.72,mist:.65, yaw:0,pitch:0,roll:0,fov:2*Math.atan(540/830)*180/Math.PI,camX:0,sway:0,spins:0,squeeze:1,perspective:1}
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
const pigments={
  blue:[197.14,58.57,50.78],
  apricot:[32.38,88.73,72.16],
  gold:[37.19,95.05,60.39],
  peach:[11.79,75.68,85.49],
  ink:[285.00,10.53,14.90],
  plum:[315.65,22.77,39.61],
  rose:[344.76,52.94,76.67],
  paper:[30.97,47.69,87.25],
  sand:[39.33,86.54,79.61],
  orange:[32.54,94.37,58.24],
  mint:[158.33,36.00,80.39],
  red:[11.47,91.89,56.47]
}
export function palette(hue){
  return Object.fromEntries(Object.entries(pigments).map(([name,[h,s,l]])=>[name,hsl(h+hue-defaults.hue,s,l)]))
}
function ellipse(c,x,y,rx,ry,rotation,fill){
  c.beginPath();c.ellipse(x,y,rx,ry,rotation,0,TAU);c.fillStyle=fill;c.fill()
}
// Las motas se imprimen en el sprite: viajan con su sombra y no parpadean.
function daisy(index,hue,noise){
  const c=surface(184,236), g=c.getContext('2d'), r=rng(700+index)
  const col=palette(hue), x=78+(r()-.5)*39, y=53+r()*18
  const tilt=(r()-.5)*1.25, squash=.42+.49*r()
  g.lineCap='round';g.lineJoin='round'
  g.beginPath();g.moveTo(89,223);g.bezierCurveTo(100,164,x-12,118,x,y)
  g.strokeStyle=col.ink;g.lineWidth=4;g.stroke()
  g.strokeStyle=col.mint;g.lineWidth=1.6;g.stroke()
  for(let j=0;j<3;j++){
    g.save();g.translate(89+(x-89)*j/4,203-j*34);g.scale(j%2?-1:1,1)
    g.beginPath();g.moveTo(0,0);g.bezierCurveTo(7,-23,25,-29,35,-47)
    g.quadraticCurveTo(32,-15,0,0);g.fillStyle=col.mint;g.fill()
    g.lineWidth=1.1;g.strokeStyle=col.ink;g.stroke()
    g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(14,-20,31,-40)
    g.quadraticCurveTo(21,-13,0,0);g.fillStyle=col.plum;g.fill();g.restore()
  }
  g.translate(x,y);g.rotate(tilt);g.scale(1,squash)
  const count=11+index%4
  for(let i=0;i<count;i++){
    g.save();g.rotate(TAU*i/count+(r()-.5)*.12)
    const len=43+12*r(),w=8+3*r()
    g.beginPath();g.moveTo(4,-2);g.bezierCurveTo(14,-w,len*.8,-w*1.5,len,-w*.45)
    g.quadraticCurveTo(len+4,0,len-2,w*.4);g.quadraticCurveTo(len-5,w, len*.74,w*.94)
    g.quadraticCurveTo(len*.44,w*1.15,4,2);g.closePath()
    const wash=g.createLinearGradient(8,0,len,5)
    wash.addColorStop(0,col.rose);wash.addColorStop(.47,col.peach);wash.addColorStop(1,col.paper)
    g.fillStyle=wash;g.fill();g.lineWidth=1.3;g.strokeStyle=col.ink;g.stroke()
    g.beginPath();g.moveTo(5,1);g.quadraticCurveTo(22,w*.46,len*.8,w*.38)
    g.quadraticCurveTo(len*.44,w*.98,5,2);g.fillStyle=i%4===0?col.plum:col.rose;g.fill()
    g.strokeStyle=col.plum;g.lineWidth=.6
    for(let j=0;j<3;j++){g.beginPath();g.moveTo(12+j*3,1+j*.6);g.lineTo(17+j*3,1+j*1.2);g.stroke()}
    g.restore()
  }
  ellipse(g,0,0,12,12,0,col.ink);ellipse(g,-.5,-1,10.8,10.3,0,col.orange)
  ellipse(g,-2,-3,7.8,6.8,0,col.gold)
  for(let i=0;i<20;i++){const a=i*2.4,rad=Math.sqrt(i)*1.85
    ellipse(g,Math.cos(a)*rad,Math.sin(a)*rad,.95,.65,0,i%3?col.red:col.paper)}
  return c
}
function groundShadow(hue,noise){
  const c=surface(160,48),g=c.getContext('2d'),r=rng(33)
  g.translate(80,24);g.scale(1,.23)
  const wash=g.createRadialGradient(0,0,0,0,0,76)
  wash.addColorStop(0,'hsla('+(hue+130)+' 32% 38% / .64)')
  wash.addColorStop(.56,'hsla('+(hue+141)+' 41% 58% / .32)')
  wash.addColorStop(1,'hsla('+(hue+141)+' 41% 58% / 0)')
  g.fillStyle=wash;g.fillRect(-78,-78,156,156)
  g.globalAlpha=noise*.30;g.fillStyle=hsl(hue+138,41,37)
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
    cached.colors=palette(p.hue)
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
  const art=artwork(p), col=art.colors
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
  const sky=ctx.createLinearGradient(0,horizon-H*p.horizon/100,0,horizon+15)
  sky.addColorStop(0,hsl(p.hue+41,48,26));sky.addColorStop(.43,col.blue)
  sky.addColorStop(.72,col.blue);sky.addColorStop(.89,col.apricot);sky.addColorStop(1,col.gold)
  ctx.fillStyle=sky;ctx.fillRect(left,top,right-left,bottom-top)
  ctx.globalAlpha=p.clouds
  const panorama=-focal*yaw
  for(let x=left+(phase*960+panorama-left)%960-960;x<right;x+=960)
    ctx.drawImage(skyPrint,x,horizon-H*p.horizon/100+15,960,H*p.horizon/100*.9)
  ctx.globalAlpha=1
  const bend=x=>p.lens*87*((x-W/2)/(W/2))**2
  const ridge=[[0,36],[.11,73],[.18,43],[.25,65],[.37,18],[.47,43],[.55,22],[.67,67],[.79,111],[.85,89],[.93,54],[1,63]]
  const groundBottom=Math.max(bottom,horizon+bend(right)+100)
  const ledge=[]
  for(let tile=Math.floor((left-panorama)/W);tile<=Math.ceil((right-panorama)/W);tile++){
    for(const [u,h] of ridge.slice(0,-1)){
      const x=(tile+u)*W+panorama
      ledge.push([x,horizon+bend(x)-h,h])
    }
  }
  ctx.beginPath();ctx.moveTo(ledge[0][0],groundBottom)
  for(const [x,y] of ledge)ctx.lineTo(x,y)
  ctx.lineTo(ledge.at(-1)[0],groundBottom);ctx.fillStyle=col.rose;ctx.fill();ctx.strokeStyle=col.plum;ctx.lineWidth=2;ctx.stroke()
  for(let i=1;i<ledge.length-1;i++){
    const [x,y]=ledge[i],[px,py]=ledge[i-1]
    if(ledge[i][2]<ledge[i-1][2])continue
    ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(x,y)
    ctx.lineTo(x-13,y+16);ctx.lineTo(x-11,y+12);ctx.lineTo(x-24,y+39)
    ctx.lineTo(x-19,y+33);ctx.lineTo(x-44,horizon+bend(x)+4);ctx.lineTo(px-40,horizon+bend(px)+4)
    ctx.fillStyle=col.plum;ctx.fill()
    ctx.strokeStyle=col.plum;ctx.lineWidth=1
    for(let k=0;k<5;k++){ctx.beginPath();ctx.moveTo(x+4+k*3,y+12+k*4);ctx.lineTo(x+11+k*3,y+23+k*4);ctx.stroke()}
  }
  const earth=ctx.createLinearGradient(0,horizon,0,horizon+H*(1-p.horizon/100))
  earth.addColorStop(0,col.orange);earth.addColorStop(.19,col.sand)
  earth.addColorStop(.50,col.peach);earth.addColorStop(.85,col.rose);earth.addColorStop(1,col.mint)
  ctx.beginPath();ctx.moveTo(left,groundBottom)
  for(let x=left;x<=right;x+=2)ctx.lineTo(x,horizon+bend(x))
  ctx.lineTo(right,groundBottom);ctx.fillStyle=earth;ctx.fill()
  ctx.beginPath()
  for(let x=left;x<=right;x+=2)ctx.lineTo(x,horizon+bend(x))
  ctx.strokeStyle=col.plum;ctx.lineWidth=1.4;ctx.stroke()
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
    const lean=p.wind*.047*Math.sin(phase*TAU+f.phase)
    ctx.save();ctx.translate(x,foot);ctx.transform(1,0,lean,1,0,0)
    ctx.rotate(-p.lens*.33*angle);ctx.drawImage((depth>10 && p.mist>.01 ? art.distant : art.flowers)[f.variation],-89*zoom,-223*zoom,184*zoom,height)
    ctx.restore()
  }
  ctx.restore()
}
