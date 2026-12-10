import { createRenderer } from './psd-scene.js'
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
const settings = { zoom: 100, height: 0, bounce: 2, duration: 6, laps: 1, grain: 0, saturation: 100, hue: 0, contrast: 100, posterize: 0,
  posts: 3, clouds: 60, fisheye: 0, swirl: 0, waves: 0, ripple: 0, pulse: 0, chromatic: 0, busWarp: 0 }
const canvas = $('poster')
let render
try {
  render = await createRenderer(canvas)
} catch (error) {
  $('loopInfo').textContent = 'Error al iniciar Bus · ' + error.message
  $('play').disabled = $('bLoop').disabled = true
  throw error
}
const groups = [
  ['Cámara', [
    ['zoom','Zoom',55,115,1,'%'],
    ['height','Posición vertical',-110,100,1,''],
    ['bounce','Suspensión',0,16,1,'']
  ]],
  ['Recorrido', [
    ['duration','Duración del loop',3,20,1,' s'],
    ['laps','Vueltas por loop',1,4,1,''],
    ['posts','Postes por lado',0,8,1,''],
    ['clouds','Movimiento de nubes',0,100,1,'%']
  ]],
  ['Distorsión', [
    ['fisheye','Ojo de pez',-80,150,1,'%'],
    ['swirl','Remolino',-100,100,1,'%'],
    ['waves','Ondas',0,100,1,'%'],
    ['ripple','Ondas radiales',0,100,1,'%'],
    ['pulse','Pulso del escenario',0,100,1,'%'],
    ['chromatic','Separación RGB',0,100,1,'%'],
    ['busWarp','Distorsionar también el bus',0,100,1,'%']
  ]]
]
const colorControls = [
  ['hue','Tono / Hue',-180,180,1,'°'],
  ['saturation','Saturación',0,200,1,'%'],
  ['contrast','Contraste',60,180,1,'%']
]
if (canvas.getContext('webgl2')) {
  colorControls.push(
    ['posterize','Bloques de color',0,12,1,''],
    ['grain','Grano',0,60,1,'']
  )
}
groups.push(['Color y luz',colorControls])
for (const [section,controls] of groups) {
  const heading = document.createElement('div')
  heading.className='y-sec'
  heading.textContent=section
  $('sliders').append(heading)
  for(const [key,label,min,max,step,unit] of controls) {
    const row=document.createElement('label')
    row.className='y-row'
    row.innerHTML='<span class="y-lab"><span></span><output></output></span><input type="range">'
    const input=row.querySelector('input'), output=row.querySelector('output')
    row.querySelector('.y-lab span').textContent=label
    Object.assign(input,{id:'bus-'+key,min,max,step,value:settings[key]})
    let dial
    if(section==='Cámara'){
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
let playing=true, exporting=false, phase=0, previous=null
function frame(now) {
  if(previous!==null && playing && !exporting) phase=(phase+Math.max(0,now-previous)/(settings.duration*1000))%1
  previous=now
  if(!exporting) render(phase,settings)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
$('play').onclick=()=>{
  playing=!playing
  $('play').textContent=playing?'PAUSAR LOOP':'REANUDAR LOOP'
}
GlamRec.montar({contenedor:$('recSlot'),clase:'cam-btn',nombre:'bus',manual:false,
  ancho:RW,alto:RH,aspecto:RW/RH,dibujar(ctx,w,h){ctx.drawImage(canvas,0,0,w,h)},
  alIniciar(){ $('bLoop').disabled=true },alTerminar(){ $('bLoop').disabled=false }})
$('bLoop').onclick=async()=>{
  if(exporting) return
  const info=$('loopInfo')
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
    for(let i=0;i<total;i++) {
      if(failure) throw failure
      const t=i/total
      render(t,params)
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
    a.href=url;a.download='bus-'+params.duration+'s.mp4';a.click()
    setTimeout(()=>URL.revokeObjectURL(url),60000)
    status('MP4 listo · '+total+' cuadros · 1080×1440 · '+Math.round(config.bitrate/1e6)+' Mbps')
  } catch(e) { status(e.message) }
  finally {
    if(encoder && encoder.state!=='closed') encoder.close()
    exporting=false
    controls.forEach((el,i)=>{el.disabled=disabled[i]})
  }
}
