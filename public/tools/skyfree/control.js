import { advance, newGame, STEP, startFeast } from './game.js'
import { render, loadDesktop, bounds, chromeHit, inContent, setZoom } from './scene.js'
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

const canvas = $('poster')
const context = canvas.getContext('2d', { alpha: false })
const launch = $('launch')
let state = newGame()
let playing = true, exporting = false, previous = null, accumulator = 0
const keys = new Set()
let target = null, jump = false
let auto = true, lastManual = -1e9, clicks = []
const manual = () => { lastManual = performance.now() }
const replay = new Array(480)
let recorded = 0
let minimized = null
function resetInput() {
  keys.clear()
  target = null
  jump = false
}
function reset(mode) {
  minimized = null
  state = newGame(mode)
  recorded = 0
  playing = true
  accumulator = 0
  resetInput()
  launch.hidden = mode !== 'desktop'
  $('play').textContent = 'PAUSAR'
  if (launch.hidden) canvas.focus({preventScroll:true})
  else launch.focus({preventScroll:true})
}
function pause() {
  playing = !playing
  resetInput()
  $('play').textContent = playing ? 'PAUSAR' : 'REANUDAR'
}
launch.onclick = () => {
  if (exporting) return
  if (!minimized) { reset('opening'); return }
  state = minimized
  minimized = null
  launch.hidden = true
  canvas.focus({preventScroll:true})
}
$('play').onclick = pause
$('auto').onclick = () => { auto = !auto; $('auto').textContent = 'PILOTO AUTOMÁTICO: ' + (auto ? 'SÍ' : 'NO') }
$('restart').onclick = () => reset('opening')
$('desk').onclick = () => reset('desktop')
const pace = $('pace')
function updatePace() {
  $('paceValue').value = pace.value + '%'
  pace.style.setProperty('--val', (pace.value - 60) / 80 * 100 + '%')
}
pace.oninput = updatePace
updatePace()
const zoom = $('zoom')
function updateZoom() {
  $('zoomValue').value = zoom.value + '%'
  zoom.style.setProperty('--val', (zoom.value - 75) / 125 * 100 + '%')
  setZoom(zoom.value / 100)
}
zoom.oninput = updateZoom
updateZoom()
function position(e) {
  const rect = canvas.getBoundingClientRect()
  const [x,y,w,h] = bounds(state)
  return [((e.clientX-rect.left)*400/rect.width-x)*400/w,
    ((e.clientY-rect.top)*534/rect.height-y)*534/h]
}
canvas.onpointermove = e => {
  if (!exporting && playing && state.mode === 'skiing') { target = position(e)[0]; manual() }
}
canvas.onpointerdown = e => {
  if (exporting || !e.isPrimary || e.button !== 0) return
  canvas.focus({preventScroll:true})
  const [x,y] = position(e)
  if (state.mode === 'opening' || state.mode === 'desktop') return
  const hit = chromeHit(x, y)
  if (hit) {
    if (hit === 'close') reset('desktop')
    else if (hit === 'min') {
      minimized = state
      state = newGame()
      resetInput()
      launch.hidden = false
      launch.focus({preventScroll:true})
    }
    else state.inset = !state.inset
    return
  }
  if (!inContent(x, y)) return
  if (state.mode === 'over') { reset('opening'); return }
  // triple clic = la horda lo alcanza
  const t = performance.now()
  clicks = clicks.filter(c => t - c < 650); clicks.push(t)
  if (clicks.length >= 3 && state.mode === 'skiing') { clicks = []; startFeast(state); resetInput(); return }
  if (playing && state.mode === 'skiing') {
    target = x
    jump = true
    manual()
    canvas.setPointerCapture(e.pointerId)
  }
}
canvas.onpointerleave = () => { target = null }
canvas.onpointercancel = resetInput
canvas.onkeydown = e => {
  if (exporting || !['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','F2','F3','Escape','Enter'].includes(e.code)) return
  e.preventDefault()
  if (e.repeat) return
  if (e.code === 'Escape') reset('desktop')
  else if (e.code === 'F2' || (e.code === 'Enter' && state.mode === 'over')) reset('opening')
  else if (e.code === 'F3') pause()
  else if (playing) {
    keys.add(e.code)
    manual()
    if (e.code === 'Space') jump = true
    if (e.code.startsWith('Arrow')) target = null
  }
}
canvas.onkeyup = e => keys.delete(e.code)
canvas.onblur = resetInput
window.addEventListener('blur', resetInput)
try {
  await loadDesktop()
} catch (error) {
  $('loopInfo').textContent = 'Error al cargar los gráficos de SkiFree.'
  launch.disabled = $('play').disabled = $('bLoop').disabled = true
  throw error
}
function frame(now) {
  if (!exporting) {
    if (playing && previous !== null && state.mode !== 'desktop' && state.mode !== 'over') {
      accumulator += Math.min((now-previous)/1000, 0.1)
      while (accumulator >= STEP) {
        const piloto = auto && !keys.size && now - lastManual > 1500
        advance(state, { auto: piloto, target: piloto ? null : target, jump, axis: Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft')),
          throttle: (pace.value - 100)/40 + Number(keys.has('ArrowDown')) - Number(keys.has('ArrowUp')) })
        jump = false
        replay[recorded++ % replay.length] = {...state}
        accumulator -= STEP
      }
    }
    render(context, state, now / 1000)
  }
  previous = now
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)

function exportFrames() {
  if (recorded) {
    const count = Math.min(recorded, replay.length)
    return Array.from({length:replay.length}, (_,i) => replay[(recorded-count+Math.floor(i*count/replay.length)) % replay.length])
  }
  const demo = newGame('opening')
  return Array.from({length:replay.length}, (_,i) => {
    const snapshot = i === 0 ? newGame() : {...demo}
    advance(demo,{auto:true, throttle:0, jump:false})
    return snapshot
  })
}

GlamRec.montar({contenedor:$('recSlot'),clase:'cam-btn',nombre:'skyfree',manual:false,
  ancho:RW,alto:RH,aspecto:RW/RH,zonaCursor:()=>$('sketch-holder'),dibujar(ctx,w,h){ctx.drawImage(canvas,0,0,w,h)},
  alIniciar(){ $('bLoop').disabled=true },alTerminar(){ $('bLoop').disabled=false }})
$('bLoop').onclick=async()=>{
  if(exporting) return
  const info=$('loopInfo')
  const frames=exportFrames(), fps=60, total=frames.length
  const seam=document.createElement("canvas")
  seam.width=RW; seam.height=RH
  render(seam.getContext("2d"), frames[0], 0)
  const status=msg=>{info.textContent=msg}
  const controls=[...document.querySelectorAll('#sidebar button, #sidebar input, #sidebar textarea')]
  const disabled=controls.map(el=>el.disabled)
  let encoder, failure
  exporting=true
  controls.forEach(el=>{el.disabled=true})
  try {
    if(!window.VideoEncoder) throw Error('Para exportar MP4 abre la herramienta en Chrome o Edge.')
    let config
    for(const codec of ['avc1.640033','avc1.4D0033','avc1.420033']) {
      const candidate={codec,width:RW,height:RH,framerate:fps,bitrate:40e6,avc:{format:'avc'}}
      if((await VideoEncoder.isConfigSupported(candidate)).supported){ config=candidate;break }
    }
    if(!config) throw Error('H.264 no está disponible. Puedes usar GRABAR.')
    const muxer=new Mp4Muxer.Muxer({target:new Mp4Muxer.ArrayBufferTarget(),
      video:{codec:'avc',width:RW,height:RH,frameRate:fps},fastStart:'in-memory'})
    encoder=new VideoEncoder({output:(chunk,meta)=>muxer.addVideoChunk(chunk,meta),error:e=>{failure=e}})
    encoder.configure(config)
    for(let i=0;i<total;i++) {
      if(failure) throw failure
      render(context,frames[i],i/fps)
      if(i >= total-16) {
        context.globalAlpha=(i-(total-16))/16
        context.drawImage(seam,0,0)
        context.globalAlpha=1
      }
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
    a.href=url;a.download='skyfree-partida-'+(total/fps)+'s.mp4';a.click()
    setTimeout(()=>URL.revokeObjectURL(url),60000)
    status('MP4 listo · '+total+' cuadros · 1080×1440')
  } catch(e) { status(e.message) }
  finally {
    if(encoder && encoder.state!=='closed') encoder.close()
    exporting=false
    controls.forEach((el,i)=>{el.disabled=disabled[i]})
  }
}
