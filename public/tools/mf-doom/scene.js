import {letters,capHeight} from './letters.js'

export const defaults = {first:'COCO',second:'MANGO',height:102,width:99,stretch:109,tracking:0,stroke:3,
  travel:1,depth:100,cloudSpeed:1,smoke:7,zigzag:70,duration:13,
  blink:80,hue:-46,saturation:114,contrast:100,dots:16,pitch:10,dotSize:30}
const tau = Math.PI*2
const phrase = 'COCO MANGO '
const advance = [...phrase].reduce((sum,ch)=>sum+letters[ch].width,0)

function lettering(ctx, phase, s) {
  const unit = 2110/advance*s.width/100
  const text=[s.first,s.second].map(part=>part.trim()).filter(Boolean).join(' ').normalize('NFC').toUpperCase()
  if(!text)return
  const glyphs=Array.from(text+' ',ch=>letters[ch]||letters['?'])
  const step=glyph=>Math.max(3,glyph.width*unit+s.tracking)
  const period=glyphs.reduce((sum,glyph)=>sum+step(glyph),0)
  const gradient = ctx.createLinearGradient(260,0,530,1080)
  gradient.addColorStop(0,'#00d09e')
  gradient.addColorStop(.38,'#00efad')
  gradient.addColorStop(1,'#11577f')
  ctx.fillStyle=gradient
  ctx.strokeStyle='#100d15'
  ctx.lineWidth=s.stroke
  ctx.lineJoin='round'
  const roofSlope=431/1080,baseSlope=-174/1080
  const vanishing=(1132+103)/(roofSlope-baseSlope)
  const farEdge=1080/(1-1080/vanishing)
  const offset=(phase*s.travel%1)*period
  for(let start=20+offset-period;start<farEdge+period;start+=period){
    let origin=start
    for(const glyph of glyphs){
      if(origin+glyph.width*unit*1.2>0 && origin<farEdge+glyph.width*unit*.2){
        ctx.beginPath()
        for(const contour of glyph.paths){
          contour.forEach(([gx,gy],index)=>{
            const u=origin+gx*unit + glyph.width*unit*(s.stretch/100-1)*(gx/glyph.width-.5)
            const x=u/(1+u/vanishing)
            const roof=-103+roofSlope*x
            const floor=1132+baseSlope*x
            const margin=(floor-roof)*.048
            const bottom=floor-margin
            const top=Math.max(24,roof+margin)
            const y=bottom-(bottom-top)*s.height/100*gy/capHeight
            if(index===0)ctx.moveTo(x,y)
            else ctx.lineTo(x,y)
          })
          ctx.closePath()
        }
        ctx.fill()
        if(s.stroke)ctx.stroke()
      }
      origin+=step(glyph)
    }
  }
}

export function createScene(canvas,base,wall,figures,...sprites){
  const output=canvas.getContext('2d',{alpha:false})
  const frame=document.createElement('canvas')
  frame.width=canvas.width
  frame.height=canvas.height
  const ctx=frame.getContext('2d',{alpha:false})
  let pattern,key
  const clouds=sprites.slice(0,3),puffs=sprites.slice(3,7)
  function loop(phase,s){
    phase=((phase%1)+1)%1
    const t=tau*phase
    const dx=Math.sin(t)*.55*s.depth/5
    const dy=Math.sin(2*t)*.35*s.depth/9
    ctx.drawImage(base,-12,-12,1104,1464)
    clouds.forEach((cloud,i)=>{
      const width=[365,255,390][i], height=width*cloud.height/cloud.width
      const repeat=[710,560,650][i]
      const x=([190,675,724][i]-phase*s.cloudSpeed*repeat)%repeat
      const y=[-height+46,145,-height+130][i]+dy*.2
      for(let left=x-repeat;left<1080;left+=repeat)ctx.drawImage(cloud,left,y,width,height)
    })
    ctx.save()
    ctx.translate(540+dx*.35,720+dy*.35)
    ctx.scale(1.016,1.016)
    ctx.translate(-540,-720)
    ctx.drawImage(wall,0,0,1080,1440)
    ctx.save()
    ctx.beginPath()
    ctx.moveTo(0,-103);ctx.lineTo(1080,328);ctx.lineTo(1080,958);ctx.lineTo(0,1132);ctx.closePath();ctx.clip()
    lettering(ctx,phase,s)
    ctx.restore()
    ctx.restore()
    ctx.save()
    ctx.translate(540+dx,720+dy)
    ctx.scale(1.035,1.035)
    ctx.translate(-540,-720)
    ctx.drawImage(figures,0,0,1080,1440)
    const pulse=Math.max(0,...[.12,.33,.51,.57,.82].map(at=>1-Math.abs(phase-at)/.013))
    if(pulse>0 && s.blink){
      // Compress the original eye artwork inside each mask opening.
      for(const [x,y,w,h,tilt] of [[253,510,35,13,.12],[310,498,15,12,-.56]]){
        ctx.save()
        ctx.translate(x+w/2,y+h/2);ctx.rotate(tilt)
        ctx.beginPath();ctx.ellipse(0,0,w/2,h/2,0,0,tau);ctx.clip()
        ctx.rotate(-tilt);ctx.translate(-x-w/2,-y-h/2)
        ctx.fillStyle='#100d14';ctx.fillRect(x-6,y-6,w+12,h+12)
        const squeeze=1-.96*pulse*s.blink/100
        ctx.drawImage(figures,x-6,y-6,w+12,h+12,x-6,y+h/2-(h+12)*squeeze/2,w+12,(h+12)*squeeze)
        ctx.restore()
      }
    }
    for(let i=0;i<s.smoke;i++){
      const age=(phase+i/s.smoke)%1
      const sprite=puffs[i%puffs.length]
      const width=1+191*age**1.17
      const height=width*sprite.height/sprite.width
      const x=454+age*207+Math.sin(age*tau*2.7)*age*s.zigzag
      const y=998-age*1190
      ctx.drawImage(sprite,x-width/2,y-height/2,width,height)
    }
    ctx.restore()
    if(s.dots){
      const current=s.pitch+'-'+s.dotSize
      if(key!==current){
        const tile=document.createElement('canvas')
        tile.width=tile.height=2*s.pitch
        const pen=tile.getContext('2d')
        pen.fillStyle='#190a26'
        for(const k of [.5,1.5]){
          pen.beginPath();pen.arc(k*s.pitch,k*s.pitch,s.pitch*s.dotSize/100,0,tau);pen.fill()
        }
        pattern=ctx.createPattern(tile,'repeat');key=current
      }
      ctx.save();ctx.globalAlpha=s.dots/100;ctx.fillStyle=pattern
      ctx.fillRect(0,0,1080,1440);ctx.restore()
    }
    output.filter=s.hue||s.saturation!==100||s.contrast!==100?
      'hue-rotate('+s.hue+'deg) saturate('+s.saturation+'%) contrast('+s.contrast+'%)':'none'
    output.drawImage(frame,0,0)
  }
  return {loop}
}
