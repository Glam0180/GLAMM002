const wrap = (n, length) => ((n % length) + length) % length

function polygon(c, color, ...points) {
  c.beginPath()
  c.moveTo(points[0],points[1])
  for (let i=2; i<points.length; i+=2) c.lineTo(points[i],points[i+1])
  c.closePath()
  c.fillStyle=color
  c.fill()
}

function cloud(c,x,y,size) {
  c.save()
  c.translate(x,y)
  c.scale(size,size)
  const halo=c.createRadialGradient(0,0,12,0,0,152)
  halo.addColorStop(0,'#fffde7c9')
  halo.addColorStop(1,'#fffde700')
  c.fillStyle=halo
  c.fillRect(-152,-152,304,304)
  c.beginPath()
  c.moveTo(-126,17)
  c.bezierCurveTo(-123,-1,-110,-12,-86,-10)
  c.bezierCurveTo(-77,-42,-48,-47,-29,-36)
  c.bezierCurveTo(-10,-96,66,-77,70,-25)
  c.bezierCurveTo(102,-33,115,-9,119,4)
  c.bezierCurveTo(144,5,143,24,114,28)
  c.bezierCurveTo(47,39,5,19,-28,37)
  c.bezierCurveTo(-60,52,-68,22,-101,31)
  c.quadraticCurveTo(-130,32,-126,17)
  const fill=c.createLinearGradient(0,-56,0,42)
  fill.addColorStop(0,'#fffef1')
  fill.addColorStop(.68,'#ffffed')
  fill.addColorStop(1,'#e0ffdf')
  c.fillStyle=fill
  c.fill()
  c.restore()
}

function sky(c,phase,mint) {
  const blue=c.createLinearGradient(0,0,0,360)
  blue.addColorStop(0,'hsl('+(197-32*mint)+' 85% 72%)')
  blue.addColorStop(.52,'hsl('+(192-39*mint)+' 95% 83%)')
  blue.addColorStop(1,'#f2ffd0')
  c.fillStyle=blue
  c.fillRect(0,0,720,460)
  // Distant clouds rise and spread out more slowly than the roadside.
  for(let i=0;i<9;i++) {
    const age=wrap(phase+i/9,1)
    const depth=1/(1-.68*age)
    const x=360+[-104,35,126,-72,94,-19,131,-115,8][i]*depth
    c.globalAlpha=Math.min(1,age*10)
    cloud(c,x,355-155*depth,.48*depth)
  }
  c.globalAlpha=1
  for(let i=0;i<23;i++) {
    const age=wrap(phase+i/23,1)
    const side=i%2 ? 1 : -1
    const x=360+side*(60+(i*71%135)+age*186)
    const y=220-age*270+13*Math.sin(phase*2*Math.PI+i)
    c.save()
    c.translate(x,y)
    c.rotate(side*(.7+.42*Math.sin(phase*4*Math.PI+i)))
    c.scale(.35+age,.35+age)
    c.globalAlpha=Math.min(1,age*9)
    c.fillStyle=i%3 ? '#00cd67' : '#a0ec04'
    c.beginPath()
    c.moveTo(0,-11)
    c.quadraticCurveTo(5,0,0,11)
    c.quadraticCurveTo(-4,1,0,-11)
    c.fill()
    c.restore()
  }
  polygon(c,'#b7f337',0,222,80,264,174,204,305,273,400,224,540,292,720,191,720,460,0,460)
  polygon(c,'#74df28',0,284,174,204,100,296,301,349,515,316,720,191,720,460,0,460)
  polygon(c,'#11b557',0,314,120,360,330,399,592,308,720,339,720,460,0,460)
}

function crown(c,x,y,r,shade) {
  const tones=shade ? ['#005b49','#008950','#06bc51','#63e31d','#b7fa09'] :
    ['#00754a','#00a94b','#43dc22','#a2ef06','#dcfa11']
  const edge=[[-1,0],[-.77,-.63],[-.21,-1],[.56,-.76],[1,-.2],[.84,.53],[.21,.95],[-.56,.76]]
  const colors=[2,4,3,2,1,0,0,1]
  for(let i=0;i<edge.length;i++) {
    const a=edge[i], b=edge[(i+1)%edge.length]
    polygon(c,tones[colors[i]],x-r*.12,y-r*.05,x+a[0]*r,y+a[1]*r,x+b[0]*r,y+b[1]*r)
  }
}

function tree(c,x,y,s,variant) {
  c.save()
  c.translate(x,y)
  c.scale(s,s)
  polygon(c,'#203b38',-.14,0,-.11,-3.6,-1.1,-5.1,0,-4.1,.94,-5.7,.14,-3.4,.18,0)
  polygon(c,'#87513b',-.14,0,-.11,-3.6,.02,-4.1,-.04,0)
  crown(c,0,-5.5,1.45,true)
  crown(c,-1,-5.1,1.09,variant)
  crown(c,.95,-5.6,1.13,!variant)
  crown(c,-.2,-6.58,1.25,false)
  crown(c,.32,-5.42,.87,variant)
  c.restore()
}

const paint=['#ff8651','#ffe3a5','#ff4745','#22d1c7','#ffc860','#ff94a2']
function house(c,side,z,index) {
  const height=5.3+(index%3)*.92
  const wall=paint[index%paint.length]
  // Project the street-facing wall and its windows onto the same receding plane.
  function panel(color,near,far,low,high,setback=0) {
    const x=side*(5.4+setback)
    const a=590/(z+near), b=590/(z+far)
    polygon(c,color,360+x*a,450+(3.9-high)*a,360+x*b,450+(3.9-high)*b,
      360+x*b,450+(3.9-low)*b,360+x*a,450+(3.9-low)*a)
  }
  const s=590/z
  const x=360+side*5.4*s
  c.save()
  c.translate(x,450+3.9*s)
  c.scale(side*s,s)
  polygon(c,wall,0,0,7,0,7,-height,3.5,-height-1.65,0,-height)
  polygon(c,'#cc5034',-.3,-height,3.5,-height-1.82,7.3,-height,7,-height+.14,3.5,-height-1.53,0,-height+.14)
  for(const u of [1,3.7]) {
    c.fillStyle='#16445a';c.fillRect(u,-height+.62,1.45,1.55)
    polygon(c,'#5eb4c2',u,-height+.62,u+1.45,-height+.62,u,-height+2)
    c.fillStyle='#fff3c8';c.fillRect(u-.1,-height+2.17,1.65,.13)
    c.fillStyle='#15384b';c.fillRect(u,-2.5,1.35,2.5)
  }
  c.restore()
  panel(wall,0,6,0,height)
  panel(side>0?'#68273b35':'#2e254458',0,6,0,height)
  panel('#194559',0,6,0,.54)
  for(const d of [.45,2.46,4.46]) {
    panel('#16374b',d,d+1.1,height-2.2,height-.59)
    panel('#58aeb7',d+.1,d+.5,height-2.09,height-.72)
    panel('#fff1c9',d-.1,d+1.19,height-2.33,height-2.2)
    panel('#21374b',d,d+1.21,0,2.62)
    panel('#177481',d+.1,d+1.08,0,2.44)
    panel('#ffe4a0',d-.14,d+1.34,2.62,2.78)
  }
  panel('#91322b',0,6,height-.13,height+.23,-.23)
  panel('#ff6940',0,6,height+.23,height+.41,-.23)
}

export function drawRoad(c,phase,settings,busX) {
  c.setTransform(1.5,0,0,1.5,0,0)
  sky(c,phase,settings.mint/100)
  const travel=phase*48*settings.laps
  c.fillStyle='#52546a'
  c.fillRect(0,450,720,510)
  for(const side of [-1,1]) {
    c.save()
    c.translate(360,450)
    c.scale(side,1)
    polygon(c,'#434558',0,0,360,352,360,510,164,510)
    polygon(c,'#d3b396',0,0,360,0,360,376)
    polygon(c,'#fcdfb3',0,0,360,376,360,389)
    polygon(c,'#f7e6ba',0,0,360,423,360,435)
    for(let i=0;i<16;i++) {
      const z=1+wrap(i*3-travel,48)
      const a=590/z,b=590/(z+1.36)
      polygon(c,'#ffce37',.07*a,3.9*a,.14*a,3.9*a,.14*b,3.9*b,.07*b,3.9*b)
      polygon(c,'#aa907d',3.74*a,3.9*a,5.6*a,3.9*a,5.6*b,3.9*a+.024*a)
    }
    for(let i=0;i<96;i++) {
      const s=590/(1+wrap(i*.5-travel,48))
      const x=(.25+((i*37)%89)/28)*s
      polygon(c,i%2?'#68677a':'#383c50',x,3.9*s,x+.055*s,3.9*s,x+.04*s,4.05*s)
    }
    c.restore()
  }
  const objects=[]
  for(const side of [-1,1]) {
    for(let i=0;i<6;i++) {
      const z=1+wrap(i*8+(side>0?5:1)-travel,48)
      objects.push({z,draw:()=>house(c,side,z,i+(side>0?2:0))})
      const depth=1+wrap(i*8+(side>0?2:6)-travel,48)
      const scale=590/depth
      objects.push({z:depth,draw:()=>tree(c,360+side*4.55*scale,450+3.9*scale,scale*(1.09+i%3*.16),i%2)})
    }
  }
  objects.sort((a,b)=>b.z-a.z)
  for(const object of objects) object.draw()
  for(const side of [-1,1]) {
    for(const offset of [0,7,19]) {
      c.strokeStyle='#203847'
      c.lineWidth=1.6
      c.beginPath()
      c.moveTo(360+side*98,381)
      c.quadraticCurveTo(360+side*209+offset,142,360+side*280+offset,-10)
      c.stroke()
    }
  }
  const scale=settings.zoom/100
  c.save()
  c.translate(busX,510+settings.height+391*scale)
  c.scale(scale,.18*scale)
  const shadow=c.createRadialGradient(0,0,10,0,0,350)
  shadow.addColorStop(0,'#111127ef')
  shadow.addColorStop(.8,'#151329b8')
  shadow.addColorStop(1,'#14132600')
  c.fillStyle=shadow
  c.fillRect(-350,-350,700,700)
  c.restore()
}
