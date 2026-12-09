// Artwork coordinates match the rear elevation. Rasterize once at double size.
export function makeBus(zoom=91) {
  const canvas = document.createElement('canvas')
  canvas.width = 1440
  canvas.height = 1640
  const c = canvas.getContext('2d')
  c.scale(2,2)
  const ink = '#172237'
  const cream = '#fff2cf'
  function posterLine() {
    const t=c.getTransform()
    return 1/(1.5*zoom/100*Math.hypot(t.a,t.b))
  }
  function shape(path, fill, stroke, width=1) {
    const p = typeof path === 'string' ? new Path2D(path) : path
    if (fill) { c.fillStyle=fill; c.fill(p,'evenodd') }
    if (stroke || fill) {
      c.strokeStyle=stroke || ink
      c.lineWidth=posterLine()
      c.lineJoin='round'
      c.stroke(p)
    }
  }
  function box(x,y,w,h,r,fill,stroke,line) {
    const p=new Path2D()
    p.roundRect(x,y,w,h,r)
    shape(p,fill,stroke,line)
  }
  function circle(x,y,r,fill,stroke,line) {
    const p=new Path2D()
    p.arc(x,y,r,0,Math.PI*2)
    shape(p,fill,stroke,line)
  }
  function text(value,x,y,w,h,font,color,outline,line=1) {
    c.save()
    c.font='100px '+font
    c.textAlign='center'
    const m=c.measureText(value)
    c.translate(x,y)
    c.scale(w/m.width,h/(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent))
    if(outline) { c.lineWidth=posterLine(); c.strokeStyle=outline; c.strokeText(value,0,0) }
    c.fillStyle=color
    c.fillText(value,0,0)
    c.restore()
  }
  // Chamfered letters and stepped shadows reproduce the hand-painted route sign.
  const letters={
    E:'M0 0H57L63 12H19V24H52V36H19V49H63L56 62H0L4 54V8Z',
    N:'M0 0H22L46 40V0H66L62 8V62H43L19 23V62H0L4 54V8Z',
    V:'M0 0H23L21 7L33 45L46 7L44 0H66L42 62H23Z',
    I:'M0 0H33L26 8V54L33 62H0L7 54V8Z',
    G:'M12 0H54L63 12H22L18 16V46L21 50H44V37H33V25H63V62H9L1 54V11Z',
    A:'M0 62L21 8L17 0H46L69 62H48L45 50H21L17 62ZM25 37H41L33 14Z',
    D:'M0 0H52L63 11V51L52 62H0L4 55V7ZM22 12V50H41L45 46V16L41 12Z',
    O:'M12 0H52L63 11V51L52 62H12L1 51V11ZM23 12L19 16V46L23 50H41L45 46V16L41 12Z',
    R:'M0 0H54L63 9V30L51 38L66 62H45L32 39H21V62H0L4 54V8ZM21 12V27H43V12Z',
    L:'M0 0H26L21 8V49H60L54 62H0L4 55V8Z',
    P:'M0 0H53L63 10V31L53 41H21V62H0L4 54V8ZM21 12V28H44V12Z',
    Z:'M0 0H62V12L22 50H62L57 62H0V50L40 12H0Z'
  }
  function route(word,x,y,w,h) {
    const path=new Path2D()
    let offset=0
    for (const letter of word) {
      if(letter===' ') { offset+=29; continue }
      path.addPath(new Path2D(letters[letter]),new DOMMatrix().translate(offset,0))
      offset+=letter==='I'?37:69
    }
    c.save()
    c.translate(x,y)
    c.scale(w/offset,h/62)
    c.transform(1,0,-0.1,1,6,0)
    c.lineJoin='round'
    c.translate(5,5)
    shape(path,'#ee4f62')
    c.translate(-5,-5)
    shape(path,'#ffdb39','#1b3454')
    c.restore()
  }
  box(70,712,580,80,12,'#16192b')
  for(const x of [66,552]) {
    box(x,707,102,108,15,'#171827')
    box(x+9,726,13,80,5,'#292936')
    box(x+78,726,8,80,4,'#0c1121')
  }
  const body=new Path2D('M13 766L9 572L13 359L29 94Q32 35 82 26Q358 -8 638 26Q688 35 691 94L707 359L711 572L707 766L575 766L360 755L145 766Z')
  shape(body,'#ffbe0a','#322030',4)
  c.save()
  c.clip(body)
  shape('M0 340L75 385L139 423Q359 379 581 423L647 385L720 340V460H0Z','#ffd02a')
  shape('M0 451H720V481H0Z','#ef3436')
  shape('M0 481H720V489H0Z',cream)
  shape('M0 489H720V508H0Z','#1074ba')
  shape('M0 509Q76 627 196 646Q360 680 524 646Q644 627 720 509V790H0Z','#ee3437')
  shape('M35 605Q116 683 239 693L481 693Q606 683 685 605L685 741Q360 787 35 741Z','#e62d3c')
  shape('M13 351L75 386L139 422L108 445L46 398Z','#f49c13')
  shape('M707 351L645 386L581 422L612 445L674 398Z','#f49c13')
  c.restore()
  shape(body,null,'#142032')
  function lamp(x,y,r,colors) {
    circle(x,y,r+3,ink)
    circle(x,y,r,colors[2])
    shape(`M${x-r*.6} ${y-r*.3}Q${x} ${y-r*.9} ${x+r*.4} ${y-r*.65}`,null,'#fff5d5')
  }
  const silver=['#686674','#c7d5da','#fdf0d5','#ffffff']
  for(const x of [1,-1]) {
    lamp(360+x*293,62,9,silver)
    lamp(360+x*265,489,19,['#923717','#ff8407','#ffb309','#ffcf26'])
    lamp(360+x*224,532,19,['#6b182c','#be1629','#f72a32','#ff4724'])
    lamp(360+x*166,567,19,silver)
  }
  box(85,87,550,166,26,'#111c2a','#9c6218',3)
  box(92,93,536,152,21,'#20475c','#adbdba')
  route('ENVIGADO',123,111,476,68)
  route('DORADO',132,203,183,24)
  route('LA PAZ',389,203,190,24)
  box(284,269,152,20,2,'#31323d')
  text('SUPERIOR',360,283,113,11,'Archivo',cream)
  for(const side of [-1,1]) {
    c.save()
    c.translate(360+side*238,302)
    c.rotate(-side*.37)
    c.font='48px Archivo'
    c.textAlign='center'
    c.strokeStyle=ink;c.lineWidth=posterLine();c.strokeText('016',0,17)
    c.strokeStyle=cream;c.lineWidth=posterLine();c.strokeText('016',0,15)
    c.translate(0,-20)
    c.fillStyle='#2e7bc4'
    c.fillText('016',0,35)
    c.restore()
  }
  box(320,400,80,18,7,ink)
  box(326,403,68,11,4,'#ef4235')
  text('VEL. MAX. 60 Km/h',360,531,191,17,'Archivo','#153653')
  text('CÓMO CONDUZCO?  444 09 47',360,551,204,14,'Anton',ink)
  shape('M246 581Q360 562 476 581',null,'#0c6cbb')
  text('Envigado · Dorado · La Paz',360,596,255,22,'Script','#ed443e')
  box(349,678,22,26,6,ink)
  circle(360,686,4,'#697076')
  box(304,702,112,60,6,cream,ink)
  text('TRD 858',360,741,91,30,'Anton',ink)
  text('B E L L O',360,753,33,7,'Arial',ink)
  for(const x of [313,407]) for(const y of [711,753]) circle(x,y,2.3,ink)
  return canvas
}
