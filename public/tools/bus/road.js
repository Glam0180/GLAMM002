const wrap = (n, length) => ((n % length) + length) % length

function polygon(c, color, ...points) {
  c.beginPath()
  c.moveTo(points[0],points[1])
  for (let i=2; i<points.length; i+=2) c.lineTo(points[i],points[i+1])
  c.closePath()
  c.fillStyle=color
  c.fill()
  outline(c)
}

// One final poster pixel, independent of each object's perspective scale.
function outline(c, path) {
  const t=c.getTransform()
  c.lineWidth=1/Math.hypot(t.a,t.b)
  c.strokeStyle='#173344'
  c.lineJoin='round'
  if (path) c.stroke(path)
  else c.stroke()
}

function paintedRect(c,color,x,y,w,h) {
  c.fillStyle=color
  c.fillRect(x,y,w,h)
  const t=c.getTransform()
  c.lineWidth=1/Math.hypot(t.a,t.b)
  c.strokeStyle='#173344'
  c.strokeRect(x,y,w,h)
}

// Fixed silhouettes keep the contours stable as each cloud approaches.
const clouds = [
  'M-134 18 Q-121 1 -92 5 C-93 -19 -62 -32 -47 -22 C-47 -83 29 -96 42 -49 Q74 -59 77 -18 C107 -23 109 6 132 9 Q144 22 110 23 C60 20 45 43 9 29 Q-23 18 -41 35 C-72 46 -78 18 -115 28 Q-133 28 -134 18Z',
  'M-138 19 Q-124 10 -105 11 Q-103 -5 -76 -3 C-72 -46 -32 -48 -14 -21 Q4 -35 21 -25 C40 -72 92 -58 91 -12 Q115 -16 118 9 Q157 18 121 24 C83 20 55 37 19 27 Q-20 23 -54 31 Q-77 36 -90 24Z',
  'M-120 24 Q-126 0 -91 -5 C-106 -48 -67 -64 -46 -48 C-24 -104 44 -85 40 -27 Q60 -33 67 -5 C84 -11 103 3 99 14 Q124 11 136 28 Q77 22 48 39 C13 55 -1 20 -40 36 Q-74 47 -85 30Z',
  'M-139 16 Q-105 15 -96 -2 Q-88 -14 -70 -12 C-68 -39 -42 -47 -22 -35 Q-7 -60 7 -45 C33 -94 87 -68 77 -16 Q112 -16 110 8 Q142 5 137 20 C91 37 70 14 32 29 C-9 47 -25 20 -63 25 Q-117 34 -139 16Z'
].map(path=>new Path2D(path))

function cloud(c,x,y,size,index) {
  c.save()
  c.translate(x,y)
  c.scale(index%2 ? -size : size,size*(.84+.12*(index%3)))
  const halo=c.createRadialGradient(0,0,12,0,0,152)
  halo.addColorStop(0,'#fffde7c9')
  halo.addColorStop(1,'#fffde700')
  c.fillStyle=halo
  c.fillRect(-152,-152,304,304)
  const fill=c.createLinearGradient(0,-56,0,42)
  fill.addColorStop(0,'#fffbc3')
  fill.addColorStop(.68,'#fffef2')
  fill.addColorStop(1,'#a6f5ee')
  c.fillStyle=fill
  c.fill(clouds[index%clouds.length])
  outline(c,clouds[index%clouds.length])
  c.restore()
}

function sky(c,phase,mint) {
  const blue=c.createLinearGradient(0,0,0,360)
  blue.addColorStop(0,'hsl('+(197-35*mint)+' 100% 68%)')
  blue.addColorStop(.52,'hsl('+(184-35*mint)+' 100% 79%)')
  blue.addColorStop(1,'#d3ff54')
  c.fillStyle=blue
  c.fillRect(0,0,720,460)
  // Distant clouds rise and spread out more slowly than the roadside.
  for(let i=0;i<9;i++) {
    const age=wrap(phase+i/9,1)
    const depth=1/(1-.68*age)
    const x=360+[-104,35,126,-72,94,-19,131,-115,8][i]*depth
    c.globalAlpha=Math.min(1,age*10)
    cloud(c,x,355-155*depth,.48*depth,i)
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
    c.fillStyle=i%3 ? '#00db64' : '#d6f500'
    c.beginPath()
    c.moveTo(0,-11)
    c.quadraticCurveTo(5,0,0,11)
    c.quadraticCurveTo(-4,1,0,-11)
    c.fill()
    outline(c)
    c.restore()
  }
  polygon(c,'#e7fa21',0,222,80,264,174,204,305,273,400,224,540,292,720,191,720,460,0,460)
  polygon(c,'#82ed18',0,284,174,204,100,296,301,349,515,316,720,191,720,460,0,460)
  polygon(c,'#08c27b',0,314,120,360,330,399,592,308,720,339,720,460,0,460)
}

// Broad, asymmetric cutouts with one flat underlayer per tree.
const crowns = [
  'M-207 -485 C-248 -526 -192 -558 -208 -583 C-225 -610 -176 -630 -148 -620 C-171 -672 -123 -703 -84 -679 C-73 -748 -7 -741 12 -719 C70 -774 118 -731 105 -687 C173 -699 184 -650 157 -627 C223 -624 211 -570 185 -555 C239 -502 172 -477 144 -486 C116 -440 70 -454 48 -470 C7 -421 -37 -445 -61 -457 C-115 -424 -142 -452 -152 -480 C-181 -467 -196 -476 -207 -485Z',
  'M-170 -447 C-213 -470 -227 -521 -195 -547 C-220 -585 -174 -620 -145 -611 C-158 -659 -115 -703 -73 -676 C-47 -753 19 -756 45 -704 C100 -739 151 -699 139 -650 C195 -648 214 -594 174 -568 C228 -542 219 -483 172 -481 C151 -438 108 -439 84 -456 C32 -421 -9 -435 -29 -449 C-76 -417 -117 -443 -131 -461Z',
  'M-216 -515 C-235 -557 -205 -590 -162 -588 C-164 -640 -125 -663 -91 -647 C-79 -710 -29 -722 8 -695 C62 -748 112 -713 119 -671 C180 -684 207 -629 176 -596 C226 -570 233 -519 189 -500 C211 -455 146 -434 111 -459 C76 -431 37 -439 18 -457 C-35 -425 -65 -449 -87 -463 C-153 -424 -176 -464 -173 -486Z'
].map(path=>new Path2D(path))
const greens=['#d5f300','#51eb22','#b4f809','#13df70']
function tree(c,x,y,s,variant) {
  c.save()
  c.translate(x,y)
  c.scale(variant%2 ? -s : s,s)
  polygon(c,'#24443b',-.14,0,-.09,-3.4,-1.15,-5.15,0,-4.1,.98,-5.56,.12,-3.5,.16,0)
  c.scale(.01,.01)
  const silhouette=crowns[variant%crowns.length]
  c.fillStyle='#00b866'
  c.fill(silhouette)
  c.save()
  c.clip(silhouette)
  c.translate(-34,-51)
  c.fillStyle=greens[variant%greens.length]
  c.fill(silhouette)
  c.restore()
  outline(c,silhouette)
  c.fillStyle=variant%2?'#f6e900':'#ff80a1'
  for(const [px,py,r] of [[-112,-565,15],[59,-636,11],[112,-540,9]]) {
    c.beginPath()
    c.ellipse(px,py,r,r*.55,variant*.6,0,Math.PI*2)
    c.fill()
    outline(c)
  }
  c.restore()
}

const paint=['#ff5b48','#ffe152','#ff3d7a','#04d9c7','#ff9c13','#ef7bff']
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
    paintedRect(c,'#16445a',u,-height+.62,1.45,1.55)
    polygon(c,'#5eb4c2',u,-height+.62,u+1.45,-height+.62,u,-height+2)
    paintedRect(c,'#fff3c8',u-.1,-height+2.17,1.65,.13)
    paintedRect(c,'#15384b',u,-2.5,1.35,2.5)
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

export function drawRoad(c,phase,settings) {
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
      objects.push({z:depth,draw:()=>tree(c,360+side*4.55*scale,450+3.9*scale,scale*(1.09+i%3*.16),i+(side>0?3:0))})
    }
  }
  objects.sort((a,b)=>b.z-a.z)
  for(const object of objects) object.draw()
  for(const side of [-1,1]) {
    for(const offset of [0,7,19]) {
      c.strokeStyle='#203847'
      c.lineWidth=1/1.5
      c.beginPath()
      c.moveTo(360+side*98,381)
      c.quadraticCurveTo(360+side*209+offset,142,360+side*280+offset,-10)
      c.stroke()
    }
  }
  const scale=settings.zoom/100
  c.save()
  c.translate(360,510+settings.height+391*scale)
  c.scale(scale,.18*scale)
  const shadow=c.createRadialGradient(0,0,10,0,0,350)
  shadow.addColorStop(0,'#111127ef')
  shadow.addColorStop(.8,'#151329b8')
  shadow.addColorStop(1,'#14132600')
  c.fillStyle=shadow
  c.fillRect(-350,-350,700,700)
  c.restore()
}
