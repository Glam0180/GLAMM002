import {drawBug} from './oruga.js'
export const defaults={size:125,segments:8,width:100,shape:42,color:135,speed:510,bite:55,duration:10,hue:0,saturation:100,contrast:100,split:0,dots:0,wave:0}
const W=1080,H=1440,TAU=Math.PI*2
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
  leaves.drawImage(plant,0,0)
  const alpha=leaves.getImageData(0,0,W,H).data
  const edible=p=>p.x>=0&&p.y>=0&&p.x<W&&p.y<H&&alpha[4*(Math.floor(p.y)*W+Math.floor(p.x))+3]>150
  function bite(p,r){
    leaves.globalCompositeOperation='destination-out'
    leaves.beginPath();leaves.arc(p.x,p.y,r,0,TAU);leaves.fill()
    leaves.globalCompositeOperation='source-over'
  }
  let head,trail,target,last,clock,chew,automatic=false,displayTime=0
  function restore(){
    leaves.clearRect(0,0,W,H);leaves.drawImage(plant,0,0);last=null;chew=0
  }
  function reset(){
    restore();clock=0;automatic=false;target=null
    head={x:694,y:763,angle:-.39}
    trail=Array.from({length:310},(_,i)=>({x:694-i*4,y:763+58*Math.sin(i*.028)}))
  }
  reset()
  function aim(x,y,wave=0){
    if(automatic){automatic=false;last=null}
    target={x:x*(W-wave*2)/W+wave*(1+Math.sin(y*.019+displayTime)),y}
  }
  function move(dt,s){
    clock+=dt;chew=Math.max(0,chew-dt*5)
    if(!target)return
    const d=distance(target,head)
    if(d<1)return
    const angle=Math.atan2(target.y-head.y,target.x-head.x)
    const travel=Math.min(d,s.speed*dt)
    if(!travel)return
    const steps=Math.ceil(travel/Math.min(10,s.bite*.6))
    for(let i=0;i<steps;i++){
      head={x:head.x+travel/steps*Math.cos(angle),y:head.y+travel/steps*Math.sin(angle),angle}
      if(distance(head,trail[0])>=2)trail.unshift({...head})
      const p=mouth(head,s)
      if(!last||distance(last,p)>=s.bite*1.18){
        last=p
        if(edible(p)){bite(p,s.bite);chew=1}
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
    trail=Array.from({length:800},(_,i)=>route(phase-(i+1)/900))
    const count=Math.round(1980/s.bite)
    // Each bite grows back before the next pass. All ages wrap at the loop boundary.
    for(let i=0;i<count;i++){
      const u=i/count,age=(phase-u+1)%1
      if(age>.72)continue
      const a=route(u),b=route(u-.0001)
      a.angle=Math.atan2(a.y-b.y,a.x-b.x)
      const p=mouth(a,s)
      if(edible(p)){
        bite(p,s.bite*Math.min(1,(.72-age)/.16))
        chew=Math.max(chew,1-age*count*1.8)
      }
    }
    return phase*TAU*9
  }
  function paint(s,time){
    displayTime=time
    frame.drawImage(sky,0,0);frame.drawImage(leaves.canvas,0,0)
    drawBug(frame,segments(s,time),time,s,chew)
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
