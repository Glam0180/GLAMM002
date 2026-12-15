import {createScene, defaults} from './scene.js'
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
const settings={...defaults},canvas=$('poster')
const fonts={'Anton':'ticker/anton.woff','Archivo Black':'ticker/archivo-black.woff',
  'Bebas Neue':'ticker/bebas-neue.woff','Yellowtail':'yellowtail.woff2'}
const ready=Promise.allSettled(Object.entries(fonts).map(async ([name,file])=>{
  const face=new FontFace(name,'url(/fonts/'+file+')')
  document.fonts.add(await face.load())
}))
function makeCanvas(w,h){return Object.assign(document.createElement('canvas'),{width:w,height:h})}
async function image(name){
  const img=new Image()
  img.src=new URL('./'+name+'.webp',import.meta.url).href
  await img.decode()
  return img
}
let scene,assets
try {
  assets=await Promise.all(['sky','leaves'].map(image))
  scene=createScene(canvas,...assets,makeCanvas)
}catch(error){
  $('loopInfo').textContent='No se pudieron cargar las ilustraciones. Recarga la página.'
  throw error
}
const groups=[
  ['Oruga',[
    ['size','Tamaño',50,160,1,'%'],['segments','Segmentos',3,14,1,''],
    ['width','Grosor',60,145,1,'%'],['shape','Separación',0,100,1,'%'],
    ['color','Tono de la oruga',0,360,1,'°'],
    ['screen','Semitono oruga',0,100,1,'%']
  ]],
  ['Ticker ÑAAM',[
    ['weight','Grosor del texto',0,24,1,' px'],
    ['wide','Ancho',40,220,1,'%'],['tall','Alto',40,440,1,' px'],
    ['tracking','Tracking',-20,90,1,' px'],['gap','Entre palabras',10,260,1,' px'],
    ['level','Posición vertical',100,850,1,' px'],['cycles','Avance por loop',-8,8,1,'×'],
    ['opacity','Opacidad',0,100,1,'%']
  ]],
  ['Movimiento',[
    ['speed','Velocidad manual',120,1200,10,' px/s'],
    ['bite','Radio de mordida',8,75,1,' px'],
    ['roughness','Irregularidad',0,100,1,'%'],
    ['delay','Espera rebrote',0.5,3.5,0.1,' s'],
    ['duration','Loop automático',4,20,1,' s']
  ]],
  ['Pájaros',[
    ['birdSize','Tamaño',12,110,1,' px'],
    ['birdCount','Cantidad',0,28,1,''],
    ['birdSpeed','Velocidad',0,300,5,'%'],
    ['birds','Opacidad',0,100,1,'%']
  ]],
  ['Fondo',[
    ['breeze','Brisa en las hojas',0,100,1,'%'],
    ['sketch','Scribble nubes',0,100,1,'%'],
    ['flicker','Trama parpadeante',0,100,1,'%'],
    ['rate','Ritmo de trama',1,16,1,' fps']
  ]],
  ['Suelo rojo',[
    ['wind','Ráfagas',0,100,1,'%'],
    ['grain','Ruido animado',0,100,1,'%'],
    ['light','Ondas de luz',0,100,1,'%']
  ]],
  ['Color del póster',[
    ['hue','Tono general',-180,180,1,'°'],['saturation','Saturación',0,200,1,'%'],
    ['contrast','Contraste',50,185,1,'%']
  ]],
  ['Óptica',[
    ['split','Desfase RGB',0,36,1,' px'],['wave','Ondas',0,65,1,' px'],['dots','Semitono',0,95,1,'%']
  ]]
]
for (const [section,controls] of groups) {
  const heading = document.createElement('div')
  heading.className='y-sec'
  heading.textContent=section
  $('sliders').append(heading)
  if(section==='Ticker ÑAAM'){
    const toggle=document.createElement('button')
    toggle.className='cam-btn'
    toggle.id='tickerToggle'
    function showState(){
      toggle.textContent=settings.tickerOn?'APAGAR TICKER':'ENCENDER TICKER'
      toggle.setAttribute('aria-pressed',String(settings.tickerOn))
    }
    toggle.onclick=()=>{settings.tickerOn=!settings.tickerOn;showState()}
    showState()
    $('sliders').append(toggle)
    const row=document.createElement('div')
    row.className='ticker-tools'
    row.innerHTML='<select aria-label="Fuente del ticker" id="tickerFont"></select><input aria-label="Color del ticker" type="color" id="tickerInk">'
    const select=row.querySelector('select'),color=row.querySelector('input')
    for(const name of Object.keys(fonts))select.add(new Option(name,name))
    select.value=settings.font
    color.value=settings.ink
    select.onchange=()=>{settings.font=select.value}
    color.oninput=()=>{settings.ink=color.value}
    $('sliders').append(row)
  }
  for(const [key,label,min,max,step,unit] of controls) {
    const row=document.createElement('label')
    row.className='y-row'
    row.innerHTML='<span class="y-lab"><span></span><output></output></span><input type="range">'
    const input=row.querySelector('input'), output=row.querySelector('output')
    row.querySelector('.y-lab span').textContent=label
    Object.assign(input,{id:'naaam-'+key,min,max,step,value:settings[key]})
    let dial
    if(section==='Oruga'){
      dial=document.createElement('span')
      dial.className='dial';dial.setAttribute('aria-hidden','true')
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
      output.value=input.value+unit
      input.style.setProperty('--val',(settings[key]-min)/(max-min)*100+'%')

    }
    input.addEventListener('input',()=>{
      settings[key]=Number(input.value)
      paint()
    })
    paint()
    $('sliders').append(row)
  }
}
let playing=true, exporting=false, phase=0, previous=null, auto=false
function mode(on){
  auto=on
  $('auto').textContent=auto?'VOLVER AL CURSOR':'RECORRIDO AUTOMÁTICO'
}
$('auto').onclick=()=>{mode(!auto);if(!auto)scene.reset()}
$('reset').onclick=()=>{mode(false);scene.reset()}
function follow(e){
  if(exporting||!playing)return
  const rect=canvas.getBoundingClientRect()
  if(auto)mode(false)
  scene.aim((e.clientX-rect.left)*RW/rect.width,(e.clientY-rect.top)*RH/rect.height,settings.wave)
}
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);follow(e)}
canvas.onpointermove=follow
function frame(now){
  const dt=playing&&previous!==null&&!exporting?Math.min(.05,(now-previous)/1000):0
  previous=now
  if(!exporting){
    if(auto){phase=(phase+dt/settings.duration)%1;scene.loop(phase,settings)}
    else scene.live(dt,settings)
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
$('play').onclick=()=>{
  playing=!playing
  $('play').textContent=playing?'PAUSAR':'REANUDAR'
}
GlamRec.montar({contenedor:$('recSlot'),clase:'cam-btn',nombre:'naaam',manual:false,
  ancho:RW,alto:RH,aspecto:RW/RH,dibujar(ctx,w,h){ctx.drawImage(canvas,0,0,w,h)},
  alIniciar(){ $('bLoop').disabled=true },alTerminar(){ $('bLoop').disabled=false }})
$('bLoop').onclick=async()=>{
  if(exporting) return
  const info=$('loopInfo')
  const params={...settings}, fps=60, total=params.duration*fps
  const status=msg=>{info.textContent=msg}
  const controls=[...document.querySelectorAll('#sidebar button, #sidebar input, #sidebar textarea, #sidebar select')]
  const disabled=controls.map(el=>el.disabled)
  let encoder, failure
  exporting=true
  controls.forEach(el=>{el.disabled=true})
  try {
    await ready
    if(!window.VideoEncoder) throw Error('Para exportar MP4 abre la herramienta en Chrome o Edge.')
    let config
    const bitrate=40e6
    search: for(const codec of ['avc1.640033','avc1.4D0033','avc1.420033']) {
      const candidate={codec,width:RW,height:RH,framerate:fps,bitrate,bitrateMode:'variable',latencyMode:'quality',avc:{format:'avc'}}
      if((await VideoEncoder.isConfigSupported(candidate)).supported){ config=candidate;break search }
    }
    if(!config) throw Error('H.264 no está disponible. Puedes usar GRABAR.')
    const muxer=new Mp4Muxer.Muxer({target:new Mp4Muxer.ArrayBufferTarget(),
      video:{codec:'avc',width:RW,height:RH,frameRate:fps},fastStart:'in-memory'})
    encoder=new VideoEncoder({output:(chunk,meta)=>muxer.addVideoChunk(chunk,meta),error:e=>{failure=e}})
    encoder.configure(config)
    const loop=createScene(canvas,...assets,makeCanvas)
    for(let i=0;i<total;i++) {
      if(failure) throw failure
      const t=i/total
      loop.loop(t,params)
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
    a.href=url;a.download='naaam-'+params.duration+'s.mp4';a.click()
    setTimeout(()=>URL.revokeObjectURL(url),60000)
    status('MP4 listo · '+total+' cuadros · 1080×1440 · '+Math.round(config.bitrate/1e6)+' Mbps')
  } catch(e) { status(e.message) }
  finally {
    if(encoder && encoder.state!=='closed') encoder.close()
    exporting=false
    controls.forEach((el,i)=>{el.disabled=disabled[i]})
  }
}
