// Artwork coordinates match the rear elevation. Rasterize once at double size.
export function makeBus() {
  const canvas = document.createElement('canvas')
  canvas.width = 1440
  canvas.height = 1640
  const c = canvas.getContext('2d')
  c.scale(2,2)
  const ink = '#172237'
  const cream = '#fff2cf'
  function posterLine() {
    const t=c.getTransform()
    return 1/(1.365*Math.hypot(t.a,t.b))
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
  function bands(height,colors,stops) {
    const paint=c.createLinearGradient(0,0,0,height)
    colors.forEach((color,i)=>{
      paint.addColorStop(stops[i],color)
      paint.addColorStop(stops[i+1],color)
    })
    return paint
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
    c.translate(1,5)
    shape(path,'#99213c','#101928',8)
    shape(path,'#ae2933','#ffb855',4)
    c.translate(-1,-5)
    shape(path,bands(62,['#ffce22','#184ca1','#db3244'],[0,.23,.59,1]),'#ffbf20',3)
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
  shape('M10 380L29 62L116 21L52 126L34 327Z','#ffdc44')
  shape('M45 92L86 35L352 8L581 20L662 43L523 36L298 32Z','#ffcf23')
  shape('M358 26L538 21L624 33L650 46L547 32Z','#fff098')
  shape('M658 45L694 84L719 476L680 402L663 137Z','#dc870b')
  shape('M645 52L673 113L685 365L648 310Z','#f4a407')
  shape('M12 327L144 395L358 372L530 388L642 320L704 314L719 682H0Z','#ffcb17')
  shape('M15 325L84 359L134 403L28 473Z','#ef9b08')
  shape('M704 320L630 359L584 403L690 470Z','#e89308')
  shape('M21 331L85 359L137 400Q360 340 583 400L635 359L704 323',null,'#b56a13',3)
  shape('M20 335L84 362L136 404Q360 344 584 404L636 362L701 327',null,'#ffe769',3)
  shape('M0 449H720V482H0Z','#d52e28')
  shape('M0 482H720V487H0Z',cream)
  shape('M0 487H720V504H0Z','#165497')
  shape('M0 496L50 514L174 612L360 646L83 627L0 589Z','#efa30c')
  shape('M720 496L670 514L546 612L360 646L637 627L720 589Z','#eca009')
  shape('M0 534Q39 625 167 639Q360 673 553 639Q681 625 720 534V790H0Z','#da2b21','#822226',3)
  shape('M0 552L51 609L181 652L40 627L20 720Z','#f84427')
  shape('M720 552L666 618L564 652L680 627L700 720Z','#b51b23')
  shape('M0 699L91 725L203 735L270 681L448 681L517 735L640 725L720 699V790H0Z','#9f1522')
  shape('M45 746L210 742L283 690H439L510 742L680 746L706 735V772H14V733Z','#c51d21')
  shape('M43 682Q53 663 133 691L64 681L47 695ZM677 682Q667 663 587 691L656 681L673 695Z','#8b1921')
  shape('M38 694L51 706L123 718L62 712ZM682 694L669 706L597 718L658 712Z','#fa5842')
  for(const flip of [false,true]) {
    c.save()
    if(flip){c.translate(720,0);c.scale(-1,1)}
    shape('M40 481L68 431L121 399L77 442Z','#ab461c')
    shape('M51 504Q80 559 203 601L148 571L89 535Z','#ffe479')
    shape('M11 347L34 415L42 600L13 570Z','#85321530')
    shape('M38 619L19 603L29 755L41 752Z','#ff705030')
    c.restore()
  }
  // Ink and paper texture follows the curved metal panels.
  const enamel=c.createLinearGradient(0,0,720,0)
  enamel.addColorStop(0,'#1b243a34')
  enamel.addColorStop(.12,'#ffffff29')
  enamel.addColorStop(.48,'#ffffff00')
  enamel.addColorStop(.82,'#ffffff19')
  enamel.addColorStop(1,'#17203350')
  c.fillStyle=enamel
  c.fillRect(0,0,720,780)
  const lowerGlow=c.createLinearGradient(0,390,0,690)
  lowerGlow.addColorStop(0,'#fff6d000')
  lowerGlow.addColorStop(.58,'#fff6d030')
  lowerGlow.addColorStop(1,'#fff6d000')
  c.fillStyle=lowerGlow
  c.fillRect(0,390,720,300)
  let seed=816
  for(let i=0;i<27000;i++) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    const x=seed%720
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    const y=seed%770
    const rim=Math.min(x,720-x)
    const density=y>565 ? .37 : y>420 ? .13 : .07
    if(((seed>>>12)&255)/255 > density+(.17*Math.exp(-rim/45))) continue
    c.fillStyle=(seed&1)?'#14203b30':'#fff9dc42'
    c.fillRect(x,y,.65+(seed%3)*.3,.65+(seed%3)*.3)
  }
  c.restore()
  shape(body,null,'#142032',5)
  shape('M24 100Q34 37 95 31Q356 -3 625 31Q680 37 687 100',null,'#fff5bf94',3)
  shape('M27 596Q43 641 191 664Q358 695 529 664Q677 640 693 596',null,'#5b172a99',3)
  function lamp(x,y,r,colors) {
    circle(x,y+2,r+3,'#bc700c')
    circle(x,y,r+2,ink)
    circle(x,y,r,colors[0])
    c.save()
    c.translate(x,y)
    c.scale(r,r)
    shape('M-.9 .1L-.44 -.72L.48 -.71L.9 .1L.25 .83L-.57 .62Z',colors[1])
    shape('M-.9 .1L-.3 -.18L.25 .83L-.57 .62Z',colors[2])
    shape('M-.3 -.18L.9 .1L.25 .83Z',colors[3])
    shape('M-.71 -.28L-.4 -.65L.1 -.67L-.27 -.42Z','#ffffffa8')
    c.save()
    c.beginPath()
    c.arc(0,0,.73,0,Math.PI*2)
    c.clip()
    c.fillStyle='#20162655'
    for(let row=-.65;row<.7;row+=.25) {
      for(let col=-.65;col<.7;col+=.25) {
        c.beginPath()
        c.arc(col+(Math.round(row*4)%2)*.12,row,.045,0,Math.PI*2)
        c.fill()
      }
    }
    c.restore()
    c.restore()
  }
  const silver=['#686674','#c7d5da','#fdf0d5','#ffffff']
  for(const x of [1,-1]) {
    lamp(360+x*293,62,9,silver)
    lamp(360+x*265,489,19,['#923717','#ff8407','#ffb309','#ffcf26'])
    lamp(360+x*224,532,19,['#6b182c','#be1629','#f72a32','#ff4724'])
    lamp(360+x*166,567,19,silver)
  }
  box(85,87,550,166,26,'#111c2a','#9c6218',3)
  box(92,93,536,152,21,'#273c4b','#53616a',3)
  shape('M106 118L225 99L156 238L103 227Z','#3f5965')
  shape('M492 99L606 104L621 207L567 161Z','#405862')
  shape('M159 238L339 99L389 99L254 238Z','#304654')
  c.save()
  const glass=new Path2D()
  glass.roundRect(94,95,532,148,20)
  c.clip(glass)
  let glassSeed=98
  for(let i=0;i<3200;i++) {
    glassSeed=(Math.imul(glassSeed,1664525)+1013904223)>>>0
    const gx=glassSeed%720
    glassSeed=(Math.imul(glassSeed,1664525)+1013904223)>>>0
    const gy=86+glassSeed%168
    c.fillStyle=glassSeed&1?'#c8e7e826':'#111b2d30'
    c.fillRect(gx,gy,1,1)
  }
  c.restore()
  box(92,93,536,152,21,null,'#adbdba',2)
  route('ENVIGADO',123,111,476,68)
  route('DORADO',132,203,183,24)
  route('LA PAZ',389,203,190,24)
  box(284,269,152,20,2,'#504b47','#915722')
  text('SUPERIOR',360,283,113,11,'Archivo',cream)
  for(const x of [293,427]) circle(x,279,3,'#c4bba5')
  for(const side of [-1,1]) {
    c.save()
    c.translate(360+side*238,302)
    c.rotate(-side*.37)
    c.font='48px Archivo'
    c.textAlign='center'
    c.strokeStyle=ink;c.lineWidth=posterLine();c.strokeText('016',0,17)
    c.strokeStyle=cream;c.lineWidth=posterLine();c.strokeText('016',0,15)
    c.translate(0,-20)
    c.fillStyle=bands(36,['#d53030','#ffe6b4','#1863a3'],[0,.38,.61,1])
    c.fillText('016',0,35)
    c.restore()
  }
  box(460,262,57,93,1,cream)
  for(const y of [283,319]) {
    circle(488,y,14,null,'#9394a1',3)
    shape('M480 '+y+'l6 6 12 -15',null,'#cf5553',3)
    text('SGS',503,y+13,12,5,'Arial',ink)
  }
  text('CERTIFICADO',488,347,42,5,'Arial',ink)
  box(318,380,84,11,2,ink)
  text('T E M P L E',360,388,62,6,'Arial',cream)
  box(320,400,80,18,7,ink)
  box(326,403,68,11,4,'#b51b23')
  box(330,404,58,4,2,'#ff6351')
  text('VEL. MAX. 60 Km/h',360,525,191,15,'Archivo','#103975')
  text('COMO CONDUZCO?  444 09 47',360,542,190,14,'Anton',ink)
  text('Velocidad Max 60 Km',350,579,184,23,'Script','#e93927','#123773',10)
  text('Cómo Conduzco 305 09 10',351,598,188,14,'Script','#ff5536','#123773',9)
  for(let i=0;i<11;i++) {
    const a=Math.PI+i*Math.PI/10
    circle(451+20*Math.cos(a),588+20*Math.sin(a),3,'#1d4382')
  }
  text('60',451,591,22,12,'Archivo','#d93429','#173c79',8)
  box(310,605,100,48,1,cream,'#95653a')
  text('¿CÓMO CONDUZCO?',360,616,89,8,'Arial',ink)
  text('MARQUE GRATIS',360,627,89,8,'Archivo',ink)
  text('#767',336,645,40,14,'Anton',ink)
  text('Opción 3',382,639,38,7,'Archivo',ink)
  text('VIGILADO',382,648,32,5,'Arial',ink)
  box(349,678,22,26,6,ink)
  circle(360,686,4,'#697076')
  box(304,702,112,60,6,cream,ink,3)
  box(308,706,104,52,3,null,ink,1)
  text('TRD 858',360,741,91,30,'Anton',ink)
  text('B E L L O',360,753,33,7,'Arial',ink)
  for(const x of [313,407]) for(const y of [711,753]) circle(x,y,2.3,ink)
  return canvas
}
