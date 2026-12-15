import {drawBug,drawEyes} from './oruga.js'
export const defaults={size:85,segments:8,width:92,shape:31,color:272,screen:40,
  speed:380,bite:55,roughness:75,delay:2.5,duration:11,wind:69,grain:9,light:82,flicker:26,rate:13,
  hue:89,saturation:200,contrast:107,split:0,dots:13,wave:0,sketch:65,breeze:38,
  tickerOn:true,weight:0,birds:80,birdSize:46,birdCount:8,birdSpeed:100,
  font:'Anton',ink:'#101010',wide:100,tall:205,tracking:2,gap:54,level:548,cycles:2,opacity:100}
const W=1080,H=1440,TAU=Math.PI*2
// Contours sampled in half-resolution artwork coordinates. Only the ink moves.
const clouds=[
  [[78,-3],[78,6],[82,10],[96,6],[92,16],[100,15],[97,21],[18,80],[84,42],[146,-3]],
  [[115,0],[110,3],[111,8],[115,9]],[[121,2],[122,5]],
  [[220,-3],[213,7],[208,20],[209,29],[217,35],[229,31],[225,39],[227,42],[235,40],[235,48],[230,54],[142,130],[202,93],[257,51],[267,45],[240,78],[354,-4]],
  [[259,1],[252,6],[251,12],[256,16]],[[272,21],[270,25],[272,29]],
  [[-4,274],[9,265],[20,264],[12,275],[11,282],[17,287],[24,286],[35,278],[44,275],[42,285],[98,264],[162,234],[119,254],[60,288],[-4,326]],
  [[11,293],[8,296],[10,302]],[[18,296],[19,299]]
]
// Stable individual flight paths. Live time runs freely across poster cycles.
function flock(ctx,time,s,loopPhase){
  if(!s.birds||!s.birdCount)return
  const period=s.duration*s.birdSpeed/100
  const u=loopPhase??0
  const blend=u*u*(3-2*u)
  ctx.save()
  ctx.fillStyle='#100d1d'
  for(let i=0;i<s.birdCount;i++){
    const seed=(i+1)*2.39996
    const depth=.78+.22*Math.sin(seed*3.7)
    const speed=.51+.16*Math.cos(seed*3)
    // Blend two time offsets only for export and the automatic loop.
    // Both position and velocity meet at the seam, including fractional speeds.
    function wave(rate,offset){
      const a=time*rate+offset
      return Math.sin(a)*(1-blend)+Math.sin(a-period*rate)*blend
    }
    const turn=wave(speed,seed)
    const rise=wave(.72+depth*.32,seed*2)
    // Favor the open areas above and below the diagonal lettering.
    const x=310+214*turn+75*wave(.83+speed,seed*5)
    const lane=i%3===1 ? 624-.49*x : 146-.16*x
    const y=lane+55*rise+22*wave(1.79,seed)+19*Math.sin(seed*4)
    const bank=wave(.86+speed,seed*7)
    const glide=.55+.45*wave(1.85,seed*.7)
    const flap=wave(12+depth*6,seed*9)*glide
    const wing=s.birdSize*depth*.5
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate(bank*.38-.1)
    ctx.scale(wing,wing)
    ctx.globalAlpha=s.birds/100*(.74+.26*depth)
    for(const side of [-1,1]){
      ctx.save()
      ctx.scale(side,1)
      const tip=-.22-flap*.59+side*bank*.12
      ctx.beginPath()
      ctx.moveTo(-.04,0)
      ctx.quadraticCurveTo(.36,tip*.72-.42,1,tip)
      ctx.quadraticCurveTo(.46,tip*.69-.25,.06,.12)
      ctx.lineTo(-.04,.12)
      ctx.fill()
      ctx.restore()
    }
    ctx.restore()
  }
  ctx.restore()
}
function ticker(ctx,sky,phase,s){
  if(!s.tickerOn||!s.opacity)return
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(0,0);ctx.lineTo(W,0);ctx.lineTo(W,846-.48*W);ctx.lineTo(0,846)
  ctx.closePath()
  // Exclude the three cloud silhouettes and the sun from the sky lettering.
  for(const i of [0,3,6]){
    const [[x,y],...rest]=clouds[i]
    ctx.moveTo(2*x,2*y)
    for(const [a,b] of rest)ctx.lineTo(2*a,2*b)
    ctx.closePath()
  }
  ctx.clip('evenodd')
  ctx.save()
  ctx.translate(0,s.level)
  ctx.rotate(-Math.atan(.48))
  ctx.fillStyle=s.ink
  ctx.globalAlpha=s.opacity/100
  ctx.font='160px "' + s.font + '", sans-serif'
  const metrics=ctx.measureText('ÑAAM')
  const sy=s.tall/(metrics.actualBoundingBoxAscent+metrics.actualBoundingBoxDescent || 160)
  const sx=sy*s.wide/100
  ctx.strokeStyle=s.ink
  ctx.lineJoin='round'
  ctx.lineWidth=s.weight/sy
  const letters=Array.from('ÑAAM',ch=>({ch,width:ctx.measureText(ch).width*sx}))
  const advance=letters.reduce((total,l)=>total+Math.max(3,l.width+s.tracking),0)
  const period=advance+s.gap
  const offset=((phase*s.cycles)%1+1)%1*period
  for(let left=offset-period;left<1800;left+=period){
    let x=left
    for(const {ch,width} of letters){
      ctx.save();ctx.translate(x,0);ctx.scale(sx,sy)
      if(s.weight)ctx.strokeText(ch,0,0)
      ctx.fillText(ch,0,0);ctx.restore()
      x+=Math.max(3,width+s.tracking)
    }
  }
  ctx.restore()
  ctx.beginPath()
  ctx.arc(300,796,220,0,TAU)
  ctx.clip()
  ctx.drawImage(sky,0,0)
  ctx.restore()
}
function sketchClouds(ctx,clock,strength){
  if(!strength)return
  const tick=Math.floor(clock*8)%5
  ctx.save()
  ctx.scale(2,2)
  ctx.lineCap=ctx.lineJoin='round'
  ctx.strokeStyle='#100d1c'
  for(let pass=0;pass<2;pass++){
    ctx.globalAlpha=Math.min(1,strength*(pass ? .006 : .013))
    ctx.lineWidth=pass ? .8 : 1.55
    let seed=19*tick+pass*97
    const wobble=()=>Math.sin(++seed*49.33)*(pass?4:2.6)*strength/100
    for(const path of clouds){
      ctx.beginPath()
      ctx.moveTo(path[0][0]+wobble(),path[0][1]+wobble())
      for(let i=1;i<path.length;i++){
        const [x,y]=path[i-1],dx=path[i][0]-x,dy=path[i][1]-y
        const n=Math.ceil(Math.hypot(dx,dy)/6)
        for(let j=1;j<=n;j++)ctx.lineTo(x+dx*j/n+wobble(),y+dy*j/n+wobble())
      }
      ctx.stroke()
    }
  }
  ctx.restore()
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const route=u=>({x:540+338*Math.cos(TAU*u),y:805+360*Math.sin(TAU*u)+94*Math.sin(TAU*3*u)})
function mouth(p,s){
  return {x:p.x+40*s.size/100*Math.cos(p.angle),y:p.y+40*s.size/100*Math.sin(p.angle)}
}
export function createScene(canvas,sky,plant,makeCanvas){
  const output=canvas.getContext('2d',{alpha:false})
  const layer=()=>makeCanvas(W,H).getContext('2d')
  const leaves=layer(),frame=layer(),fx=layer(),channel=layer()
  const tile=makeCanvas(8,8),pen=tile.getContext('2d')
  pen.beginPath();pen.arc(3,3,2,0,TAU);pen.fill()
  const pattern=frame.createPattern(tile,'repeat')
  const screen=makeCanvas(10,10).getContext('2d')
  screen.fillStyle='#000'
  for(const v of [2.5,7.5]){
    screen.beginPath();screen.arc(v,v,2.15,0,TAU);screen.fill()
  }
  const screenPattern=channel.createPattern(screen.canvas,'repeat')

  // A fixed grain tile keeps playback, pause and MP4 export deterministic.
  const noise=makeCanvas(256,256).getContext('2d')
  const pixels=noise.createImageData(256,256)
  let seed=128
  for(let i=0;i<pixels.data.length;i+=4){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    const v=seed>>>24
    pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=v
    pixels.data[i+3]=255
  }
  noise.putImageData(pixels,0,0)
  const grainPattern=frame.createPattern(noise.canvas,'repeat')
  // Change individual ink dots on a fixed diagonal grid, never the whole exposure.
  const ink=makeCanvas(360,360).getContext('2d')
  let inkTick=-1,inkPattern
  function flicker(s){
    if(!s.flicker)return
    const tick=Math.floor((clock%s.duration)*s.rate)
    if(tick!==inkTick){
      inkTick=tick
      ink.clearRect(0,0,360,360)
      let state=Math.imul(tick+1,0x9e3779b1)
      for(let row=0;row<60;row++){
        for(let col=0;col<30;col++){
          state=(Math.imul(state,1664525)+1013904223)>>>0
          const amount=state>>>24
          if(amount<56)continue
          ink.fillStyle=(state&65536)?'#160e26':'#fff1ba'
          ink.beginPath()
          ink.arc(3+12*col+6*(row%2),3+6*row,amount/86,0,TAU)
          ink.fill()
        }
      }
      inkPattern=frame.createPattern(ink.canvas,'repeat')
    }
    frame.save()
    frame.globalAlpha=s.flicker/100
    frame.fillStyle=inkPattern
    frame.fillRect(0,0,W,H)
    frame.restore()
  }
  function ground(s,phase){
    if(!s.wind&&!s.grain&&!s.light)return
    const u=phase%1
    frame.save()
    // Work parallel to the hillside in sky.webp, behind the leaf mask.
    frame.transform(1,-.48,0,1,0,856)
    frame.beginPath();frame.rect(0,0,W,1120);frame.clip()
    if(s.light){
      frame.globalAlpha=s.light/100
      const x=u*480
      for(let i=-2;i<4;i++){
        const a=x+i*480
        const band=frame.createLinearGradient(a,0,a+480,0)
        band.addColorStop(0,'#ffbd0000')
        band.addColorStop(.42,'#ffbd0090')
        band.addColorStop(.7,'#72003455')
        band.addColorStop(1,'#72003400')
        frame.fillStyle=band;frame.fillRect(a,0,481,1120)
      }
    }
    if(s.grain){
      const tick=Math.floor(u*s.duration*12)
      frame.save()
      frame.globalAlpha=s.grain*.005
      frame.translate(-tick*71%256,-tick*43%256)
      frame.fillStyle=grainPattern;frame.fillRect(0,0,W+256,1400)
      frame.restore()
    }
    if(s.wind){
      frame.globalAlpha=s.wind/100
      for(let i=0;i<36;i++){
        const f=(u*(2+i%3)+i*.618034)%1
        const x=f*1440-300,y=28+i*173%1030+14*Math.sin(TAU*f)
        frame.save()
        frame.translate(x,y)
        frame.scale(.7+i%5*.15,1)
        frame.fillStyle=i%3?'#ffcf73':'#63102a'
        for(const [dx,dy,w] of [[0,0,146],[48,11,67],[-18,6,41]]){
          frame.beginPath()
          frame.moveTo(dx,dy)
          frame.quadraticCurveTo(dx+w*.65,dy-12,dx+w,dy)
          frame.quadraticCurveTo(dx+w*.5,dy-2,dx,dy)
          frame.fill()
        }
        frame.restore()
      }
    }
    frame.restore()
  }
  leaves.drawImage(plant,0,0)
  const alpha=leaves.getImageData(0,0,W,H).data
  const edible=p=>p.x>=0&&p.y>=0&&p.x<W&&p.y<H&&alpha[4*(Math.floor(p.y)*W+Math.floor(p.x))+3]>150
  // Bend the foliage progressively away from the rooted bottom edge.
  function sway(y,phase,strength){
    const h=1-y/H,t=TAU*(phase%1)
    return strength*.01*h*(19*Math.sin(2*t+3*h)+7*Math.sin(5*t-5*h)+3*Math.sin(7*t+9*h))
  }
  function leafPoint(p,phase,s){
    const pad=s.breeze*.30
    return {x:(p.x+pad-sway(p.y,phase,s.breeze))*W/(W+2*pad),y:p.y}
  }
  function paintLeaves(s){
    if(!s.breeze){frame.drawImage(leaves.canvas,0,0);return}
    const pad=s.breeze*.30
    for(let y=0;y<H;y+=4){
      const x=sway(y+2,clock/s.duration,s.breeze)-pad
      frame.drawImage(leaves.canvas,0,y,W,4,x,y,W+2*pad,4)
    }
  }
  let bites=[]
  function cut(b,r,rough){
    // Anchor the irregular edge to each bite so it stays still during regrowth.
    const seed=b.x*1.73+b.y*3.81
    const radius=r*(1+rough*.23*Math.cos(seed))
    const x=b.x+rough*r*.23*Math.sin(seed*3)
    const y=b.y+rough*r*.23*Math.cos(seed*2)
    leaves.beginPath()
    leaves.arc(x,y,radius,0,TAU)
    if(rough){
      for(let i=0;i<6;i++){
        const a=seed+i*TAU/6+.24*Math.sin(seed+i*4)
        const lobe=radius*rough*(.24+.11*Math.cos(a*7))
        const dx=x+(radius-lobe*.42)*Math.cos(a)
        const dy=y+(radius-lobe*.42)*Math.sin(a)
        leaves.moveTo(dx+lobe,dy)
        leaves.arc(dx,dy,lobe,0,TAU)
      }
    }
    leaves.fill()
  }
  function rebuild(s){
    // Replay the remaining holes so an older bite never fills a newer one.
    leaves.clearRect(0,0,W,H)
    leaves.drawImage(plant,0,0)
    bites=bites.filter(b=>clock-b.at<s.delay+.16)
    leaves.globalCompositeOperation='destination-out'
    for(const b of bites){
      const k=Math.max(0,(clock-b.at-s.delay)/.16)
      cut(b,Math.max(0,s.bite*(1-k*k*(3-2*k))),s.roughness/100)
    }
    leaves.globalCompositeOperation='source-over'
  }
  let head,trail,target,last,clock,chew,automatic=false,displayTime=0,flightTime=0
  function restore(){
    bites=[];last=null;chew=0
  }
  function reset(){
    restore();clock=0;flightTime=0;automatic=false;target=null
    head={x:694,y:763,angle:-.39,feelers:-.39}
    trail=Array.from({length:310},(_,i)=>({x:694-i*4,y:763+58*Math.sin(i*.028)}))
  }
  reset()
  function aim(x,y,wave=0){
    if(automatic){automatic=false;last=null}
    target={x:x*(W-wave*2)/W+wave*(1+Math.sin(y*.019+displayTime)),y}
  }
  function move(dt,s){
    flightTime+=dt*s.birdSpeed/100
    clock+=dt;chew=Math.max(0,chew-dt*5)
    if(!target)return
    const d=distance(target,head)
    const angle=d<1?head.angle:Math.atan2(target.y-head.y,target.x-head.x)
    // Follow the shortest turn with a speed limit, even on a sudden reversal.
    const delta=angle-head.feelers
    const turn=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-9*dt))
    head.feelers+=Math.max(-7*dt,Math.min(7*dt,turn))
    // Keep the real pointer ahead of the feelers, even at larger body sizes.
    const gap=1.06*s.size+22
    if(d<gap){
      const shift=Math.min((gap-d)*(1-Math.exp(-12*dt)),s.speed*dt)
      const dx=shift*Math.cos(angle),dy=shift*Math.sin(angle)
      for(const p of [head,...trail]){p.x-=dx;p.y-=dy}
      return
    }
    const travel=Math.min(d-gap,s.speed*dt)
    if(!travel)return
    const steps=Math.ceil(travel/Math.min(10,s.bite*.6))
    for(let i=0;i<steps;i++){
      head={x:head.x+travel/steps*Math.cos(angle),y:head.y+travel/steps*Math.sin(angle),angle,feelers:head.feelers}
      if(distance(head,trail[0])>=2)trail.unshift({...head})
      const p=mouth(head,s)
      if(!last||distance(last,p)>=s.bite*1.18){
        last=p
        const at=clock-dt*(steps-i-1)/steps
        const local=leafPoint(p,at/s.duration,s)
        if(edible(local)){bites.push({...local,at});chew=1}
      }
    }
    if(trail.length>1100)trail.pop()
  }
  function segments(s,time){
    let j=0,used=0
    const line=[head,...trail]
    const points=[head]
    for(let i=1;i<s.segments;i++){
      const spacing=(17+s.shape*.28)*s.width/100
      const length=(i*spacing+3*Math.sin(time-i))*s.size/100
      while(j<line.length-2&&used+distance(line[j],line[j+1])<length){
        used+=distance(line[j],line[j+1]);j++
      }
      const a=line[j],b=line[j+1],k=(length-used)/Math.max(.001,distance(a,b))
      const angle=Math.atan2(a.y-b.y,a.x-b.x),arch=7*Math.sin(time-i*.8)
      points.push({x:a.x+(b.x-a.x)*k-arch*Math.sin(angle),y:a.y+(b.y-a.y)*k+arch*Math.cos(angle),angle})
    }
    return points
  }
  function auto(phase,s){
    automatic=true;restore();clock=phase*s.duration
    head=route(phase);const prev=route(phase-.0001)
    head.angle=Math.atan2(head.y-prev.y,head.x-prev.x)
    const behind=route(phase-.035),ahead=route(phase+.015)
    head.feelers=Math.atan2(ahead.y-behind.y,ahead.x-behind.x)
    trail=Array.from({length:800},(_,i)=>route(phase-(i+1)/900))
    const count=Math.round(1980/s.bite)
    // Each bite grows back before the next pass. All ages wrap at the loop boundary.
    for(let i=0;i<count;i++){
      const u=i/count,age=(phase-u+1)%1
      if(age*s.duration>s.delay+.16)continue
      const a=route(u),b=route(u-.0001)
      a.angle=Math.atan2(a.y-b.y,a.x-b.x)
      const p=leafPoint(mouth(a,s),u,s)
      if(edible(p)){
        bites.push({...p,at:clock-age*s.duration})
        chew=Math.max(chew,1-age*count*1.8)
      }
    }
    return phase*TAU*9
  }
  function paint(s,time){
    displayTime=time
    rebuild(s)
    frame.drawImage(sky,0,0)
    ticker(frame,sky,clock/s.duration,s)
    if(automatic)flightTime=clock*s.birdSpeed/100
    flock(frame,flightTime,s,automatic?clock/s.duration:null)
    sketchClouds(frame,clock%s.duration,s.sketch)
    ground(s,clock/s.duration)
    flicker(s)
    paintLeaves(s)
    channel.clearRect(0,0,W,H)
    drawBug(channel,segments(s,time),time,s,chew)
    if(s.screen){
      channel.save()
      channel.globalCompositeOperation='source-atop'
      channel.globalAlpha=s.screen/100
      channel.fillStyle=screenPattern
      channel.fillRect(0,0,W,H)
      channel.restore()
    }
    drawEyes(channel,head,s,chew)
    frame.drawImage(channel.canvas,0,0)
    if(s.dots){frame.globalAlpha=s.dots/100;frame.fillStyle=pattern;frame.fillRect(0,0,W,H);frame.globalAlpha=1}
    let source=frame.canvas
    if(s.split){
      fx.fillStyle='black';fx.fillRect(0,0,W,H)
      fx.globalCompositeOperation='lighter'
      for(const [color,offset] of [['red',-s.split],['#00ff00',0],['blue',s.split]]){
        channel.drawImage(source,0,0);channel.globalCompositeOperation='multiply'
        channel.fillStyle=color;channel.fillRect(0,0,W,H);channel.globalCompositeOperation='source-over'
        fx.drawImage(channel.canvas,offset,0)
      }
      fx.globalCompositeOperation='source-over';source=fx.canvas
    }
    output.filter=s.hue||s.saturation!==100||s.contrast!==100?
      'hue-rotate('+s.hue+'deg) saturate('+s.saturation+'%) contrast('+s.contrast+'%)':'none'
    if(s.wave){
      for(let y=0;y<H;y+=4){
        const x=s.wave*(1+Math.sin(y*.019+time))
        output.drawImage(source,x,y,W-s.wave*2,4,0,y,W,4)
      }
    }else output.drawImage(source,0,0)
  }
  return {reset,aim,restore,live(dt,s){move(dt,s);paint(s,clock*7)},loop(t,s){paint(s,auto(t,s))}}
}
