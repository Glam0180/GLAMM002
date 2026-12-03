import { render, defaults, palette, worldFonts } from './scene.js'
const fonts=[new FontFace('Rilley','url(/fonts/rilley.otf)'),new FontFace('Yellowtail','url(/fonts/yellowtail.woff2)'),new FontFace('Anton','url(/fonts/anton.woff2)')]
await Promise.all(fonts.map(font=>font.load()))
fonts.forEach(font=>document.fonts.add(font))
// Autography es opcional: si el archivo no está, su botón queda desactivado y se usa SCRIPT.
const autography=new FontFace('Autography','url(/fonts/autography.otf)')
const hasAutography=await autography.load().then(()=>{document.fonts.add(autography);return true},()=>false)
const fontForWorld=worldFonts.map(font=>font===1 && hasAutography ? 3 : font)
const $ = id => document.getElementById(id);
function goHome(){ try{ if(window.top&&window.top!==window) window.top.location.href='/'; else window.location.href='/'; }catch(e){ window.location.href='/'; } }
$('mhouse').addEventListener('click',goHome); $('mclose').addEventListener('click',goHome); $('wclose').addEventListener('click',goHome);

/* ─────────── encaje del lienzo 3:4 en el viewport ─────────── */
const frameEl=$('frame'),viewportEl=$('viewport'),sidebarEl=$('sidebar'),winBarEl=document.querySelector('#viewport .win__bar');
const RW=1080,RH=1440;
function fitStage(){
  frameEl.style.width='';frameEl.style.height='';viewportEl.style.width='';
  if(window.matchMedia('(max-width: 768px)').matches) return;
  const sb=$('stage').getBoundingClientRect(),pad=20,bw=2,gap=5,sw=sidebarEl.offsetWidth,cw=bw*2,ch=winBarEl.offsetHeight+bw*2;
  const maxW=sb.width-8-pad*2-gap-sw-cw,maxH=sb.height-8-pad*2-ch;let h=maxH,w=h*RW/RH;if(w>maxW){w=maxW;h=w*RH/RW;}
  w=Math.max(120,Math.floor(w));h=Math.max(160,Math.floor(h));
  viewportEl.style.width=(w+cw)+'px';frameEl.style.width=(w+cw+gap+sw+pad*2)+'px';frameEl.style.height=(h+ch+pad*2)+'px';}
addEventListener('resize',fitStage); fitStage(); addEventListener('load',fitStage);
const settings = { ...defaults }
if(hasAutography && settings.tickerFont===1) settings.tickerFont=3
const canvas = $('poster')
const context = canvas.getContext('2d', { alpha: false })
context.imageSmoothingEnabled=true; context.imageSmoothingQuality='high'
// Exportación con supersampling: cada cuadro se pinta al doble y se reduce a 1080×1440.
const SS=2
let hiCanvas=null, hiContext=null
function renderExportFrame(t,params){
  if(!hiCanvas){
    hiCanvas=document.createElement('canvas');hiCanvas.width=RW*SS;hiCanvas.height=RH*SS
    hiContext=hiCanvas.getContext('2d',{alpha:false})
  }
  render(hiContext,t,params)
  context.save();context.setTransform(1,0,0,1,0,0)
  context.imageSmoothingEnabled=true;context.imageSmoothingQuality='high'
  context.drawImage(hiCanvas,0,0,RW,RH);context.restore()
}
const groups = [
  ['Lente y proyección', [
    ['focalMM','Distancia focal · equiv. 35 mm',8,140,.1],
    ['fov','Campo de visión horizontal (°)',14.7,132.1,.1],
    ['perspective','Profundidad · plana ↔ exagerada',.10,1.85,.01],
    ['squeeze','Compresión anamórfica (×)',.6,2.4,.05],
    ['lens','Curvatura · ojo de pez',0,1,.01],['mist','Difuminado de fondo',0,1,.01]]],
  ['Recorrido', [['duration','Duración (s)',3,24,.5],['laps','Avances por loop',1,4,1],
    ['horizon','Altura del horizonte (%)',24,65,1],['camera','Altura de cámara',.35,3.5,.05]]],
  ['Punto de fuga y cámara', [
    ['yaw','Fuga X · giro (°)',-70,70,.5],['pitch','Fuga Y · inclinación (°)',-45,45,.5],
    ['roll','Rotación del horizonte (°)',-180,180,.5],
    ['camX','Posición lateral',-5,5,.05],['sway','Balanceo por loop',0,4,.05],
    ['spins','Vueltas por loop',-2,2,1]]],
  ['Ticker · POR AMARTE', [
    ['tickerSize','Tamaño de letra',64,300,1],['tickerArch','Arco · solo BLOQUE',0,1,.01],['tickerY','Altura en el cielo (%)',12,100,1],
    ['tickerWidth','Ancho de letra (×)',.5,2.5,.05],['tickerHeight','Alto de letra (×)',.5,3,.05],['tickerWeight','Grosor del trazo (%)',0,12,.25],
    ['tickerOffset','Desplazamiento (%)',-100,100,1],['tickerSpeed','Recorridos por loop',0,4,1],
    ['echoes','Cantidad de ecos',0,12,1],['echoGap','Separación de ecos',0,22,.5],
    ['echoFade','Opacidad de ecos',0,1,.01],
    ['sparkles','Destellos alrededor',0,32,1],['sparkleSize','Tamaño de destellos',.3,2.5,.05]]],
  ['Campo', [['beats','Ciclos de color por loop',0,6,1],['disco','Pulso disco por flor',0,1,.01],['density','Densidad de flores',.35,1.5,.05],['size','Tamaño de margaritas',.65,1.45,.05],
    ['wind','Brisa',0,1,.05],['noise','Ruido en sombras',0,1,.05]]],
  ['Montañas', [['ridgeHeight','Altura (×)',0,2.5,.05],['ridgeCount','Cantidad de picos',2,16,1],
    ['ridgeWidth','Ancho de cada pico',.2,1,.01],['ridgeHue','Tono (°)',-180,180,1],['ridgeLight','Luz',-40,20,1]]],
  ['Imagen', [['saturation','Saturación',0,2,.01],['curve','Curvas · contraste en S',-1,1,.01],['brightness','Brillo',.5,1.5,.01],['grain','Grano de impresión',0,1,.01]]],
  ['Cielo y color', [['clouds','Nubes ASCII',0,1,.05],['horizonGlow','Azul claro del horizonte',0,1,.01],
    ['sunX','Posición X del sol (%)',-60,60,.5],['sunRise','Posición Y del sol',-1,2,.01],
    ['meteors','Estrellas fugaces',0,16,1],['meteorLength','Largo de las estelas (×)',.3,2.5,.05],['sunSize','Tamaño del sol (×)',.4,2.2,.05],['hue','Tríada · cielo / suelo / flores (°)',0,359,1]]]
]
const focalFromFov=fov=>18/Math.tan(fov*Math.PI/360)
const fovFromFocal=mm=>2*Math.atan(18/mm)*180/Math.PI
settings.focalMM=focalFromFov(settings.fov)
const paints={}
for (const [section,controls] of groups) {
  const heading = document.createElement('div')
  heading.className='y-sec'
  heading.textContent=section
  $('sliders').append(heading)
  for(const [key,label,min,max,step] of controls) {
    const row=document.createElement('label')
    row.className='y-row'
    row.innerHTML='<span class="y-lab"><span></span><output></output></span><input type="range">'
    const input=row.querySelector('input'), output=row.querySelector('output')
    row.querySelector('.y-lab span').textContent=label
    Object.assign(input,{id:'pradera-'+key,min,max,step,value:settings[key]})
    let dial
    if(section.startsWith('Ticker')){
      dial=document.createElement('span')
      dial.className='ticker-dial';dial.setAttribute('aria-hidden','true')
      row.querySelector('.y-lab').prepend(dial)
      let drag=null
      dial.onpointerdown=e=>{
        if(input.disabled || e.button!==0)return
        e.preventDefault();input.focus()
        drag={y:e.clientY,x:e.clientX,value:Number(input.value)}
        dial.setPointerCapture(e.pointerId)
      }
      dial.onpointermove=e=>{
        if(!drag || input.disabled)return
        const delta=drag.y-e.clientY+e.clientX-drag.x
        input.value=min+Math.round((drag.value-min+delta*(max-min)/160)/step)*step
        input.dispatchEvent(new Event('input'))
      }
      dial.onlostpointercapture=()=>{drag=null}
    }
    function paint() {
      input.value=settings[key]
      if(dial) dial.style.transform='rotate('+(-135+270*(settings[key]-min)/(max-min))+'deg)'
      output.value=input.value+(key==='focalMM' ? ' mm' : '')
      input.style.setProperty('--val',(settings[key]-min)/(max-min)*100+'%')
      if(key==='hue') {
        const {sky,ground,flowers}=palette(settings.hue)
        const tones=[sky,ground,flowers].map(h=>'hsl('+h+' 78% 56%)')
        const stops=tones.flatMap((color,i)=>[
          color+' '+(i*100/3)+'%', color+' '+((i+1)*100/3)+'%'
        ])
        output.style.borderImage='linear-gradient(90deg,'+stops.join(',')+') 1'
        output.style.borderBottom='4px solid'
      }
    }
    paints[key]=paint
    input.addEventListener('input',()=>{
      settings[key]=Number(input.value)
      if(key==='focalMM'){settings.fov=fovFromFocal(settings.focalMM);paints.fov()}
      if(key==='fov'){settings.focalMM=focalFromFov(settings.fov);paints.focalMM()}
      paint()
    })
    paint()
    $('sliders').append(row)
  }
}
const styleHead=document.createElement('div')
styleHead.className='y-sec';styleHead.textContent='Estética'
const styleRow=document.createElement('div')
styleRow.className='y-btns'
const styleButtons=[['CLÁSICO',0],['AFICHE',1]].map(([label,value])=>{
  const button=document.createElement('button')
  button.className='cam-btn';button.textContent=label
  button.onclick=()=>{settings.style=value;paintStyle()}
  styleRow.append(button)
  return [button,value]
})
function paintStyle(){for(const [button,value] of styleButtons)button.setAttribute('aria-pressed',String(settings.style===value))}
paintStyle()
$('sliders').before(styleHead,styleRow)
// Tipografía del ticker: la de Rilley en mayúsculas o el rotulado script con halo y destellos.
const fontRow=document.createElement('div')
fontRow.className='y-btns cuatro'
const fontButtons=[['RILLEY',0],['SCRIPT',1],['BLOQUE',2],['AUTOGRAPHY',3]].map(([label,value])=>{
  const button=document.createElement('button')
  button.className='cam-btn';button.textContent=label
  button.onclick=()=>{settings.tickerFont=value;paintFont()}
  if(value===3 && !hasAutography){button.disabled=true;button.title='Falta /fonts/autography.otf'}
  fontRow.append(button)
  return [button,value]
})
function paintFont(){for(const [button,value] of fontButtons)button.setAttribute('aria-pressed',String(settings.tickerFont===value))}
paintFont()
document.getElementById('pradera-tickerSize').closest('label').before(fontRow)
// Mundos de color: solo cambian la paleta, las formas quedan iguales.
const worldRow=document.createElement('div')
worldRow.className='y-btns tres mundo'
const worldButtons=[['BASE',0],['1',1],['2',2]].map(([label,value])=>{
  const button=document.createElement('button')
  button.className='cam-btn';button.textContent=label
  button.onclick=()=>{settings.world=value;settings.tickerFont=fontForWorld[value];paintWorld();paintFont()}
  worldRow.append(button)
  return [button,value]
})
function paintWorld(){for(const [button,value] of worldButtons)button.setAttribute('aria-pressed',String(settings.world===value))}
paintWorld()
const worldLabel=document.createElement('div')
worldLabel.className='y-tlab';worldLabel.textContent='Mundo de color'
document.getElementById('pradera-hue').closest('label').after(worldLabel,worldRow)
const resetCamera=document.createElement('button')
resetCamera.className='cam-btn'
resetCamera.textContent='RESTABLECER CÁMARA'
resetCamera.onclick=()=>{
  for(const key of ['squeeze','perspective','mist','yaw','pitch','roll','fov','camX','sway','spins','lens','camera','horizon']){
    const input=document.getElementById('pradera-'+key)
    input.value=defaults[key];input.dispatchEvent(new Event('input'))
  }
}
document.getElementById('pradera-spins').closest('label').after(resetCamera)
let playing=true, exporting=false, phase=0, previous=null
function frame(now) {
  if(previous!==null && playing && !exporting) phase=(phase+Math.max(0,now-previous)/(settings.duration*1000))%1
  previous=now
  if(!exporting) render(context,phase,settings)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
$('play').onclick=()=>{
  playing=!playing
  $('play').textContent=playing?'PAUSAR LOOP':'REANUDAR LOOP'
}
GlamRec.montar({contenedor:$('recSlot'),clase:'cam-btn',nombre:'pradera',manual:false,
  ancho:RW,alto:RH,aspecto:RW/RH,dibujar(ctx,w,h){ctx.drawImage(canvas,0,0,w,h)},
  alIniciar(){ $('bLoop').disabled=true },alTerminar(){ $('bLoop').disabled=false }})
$('bLoop').onclick=async()=>{
  if(exporting) return
  const btn=$('bLoop'), info=$('loopInfo')
  const params={...settings}, fps=60, total=params.duration*fps
  const status=msg=>{info.textContent=msg}
  const controls=[...document.querySelectorAll('#sidebar button, #sidebar input, #sidebar textarea')]
  const disabled=controls.map(el=>el.disabled)
  let encoder, failure
  exporting=true
  controls.forEach(el=>{el.disabled=true})
  try {
    if(!window.VideoEncoder) throw Error('Para exportar MP4 abre la herramienta en Chrome o Edge.')
    let config
    // Máxima calidad que acepte el equipo: perfil High y el bitrate más alto disponible.
    search: for(const bitrate of [80e6,60e6,40e6]) for(const codec of ['avc1.640033','avc1.4D0033','avc1.420033']) {
      const candidate={codec,width:RW,height:RH,framerate:fps,bitrate,bitrateMode:'variable',latencyMode:'quality',avc:{format:'avc'}}
      if((await VideoEncoder.isConfigSupported(candidate)).supported){ config=candidate;break search }
    }
    if(!config) throw Error('H.264 no está disponible. Puedes usar GRABAR.')
    const muxer=new Mp4Muxer.Muxer({target:new Mp4Muxer.ArrayBufferTarget(),
      video:{codec:'avc',width:RW,height:RH,frameRate:fps},fastStart:'in-memory'})
    encoder=new VideoEncoder({output:(chunk,meta)=>muxer.addVideoChunk(chunk,meta),error:e=>{failure=e}})
    encoder.configure(config)
    for(let i=0;i<total;i++) {
      if(failure) throw failure
      const t=i/total
      renderExportFrame(t,params)
      const video=new VideoFrame(canvas,{timestamp:Math.round(i*1e6/fps),duration:Math.round((i+1)*1e6/fps)-Math.round(i*1e6/fps)})
      try { encoder.encode(video,{keyFrame:i%fps===0}) } finally { video.close() }
      if(encoder.encodeQueueSize>6) await encoder.flush()
      if(i%6===0) {
        status('Exportando '+Math.floor(i/total*100)+' %')
        await new Promise(done=>setTimeout(done,0))
      }
    }
    await encoder.flush()
    muxer.finalize()
    const a=document.createElement('a'), url=URL.createObjectURL(new Blob([muxer.target.buffer],{type:'video/mp4'}))
    a.href=url;a.download='pradera-'+params.duration+'s.mp4';a.click()
    setTimeout(()=>URL.revokeObjectURL(url),60000)
    status('MP4 listo · '+total+' cuadros · 1080×1440 (render 2×) · '+Math.round(config.bitrate/1e6)+' Mbps')
  } catch(e) { status(e.message) }
  finally {
    if(encoder && encoder.state!=='closed') encoder.close()
    exporting=false
    controls.forEach((el,i)=>{el.disabled=disabled[i]})
  }
}


