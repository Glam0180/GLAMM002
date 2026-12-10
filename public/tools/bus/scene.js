// BUS — póster animado a partir de las capas de BUS2.psd.
// Coordenadas de diseño = píxeles del PSD (2160×2880, el doble del póster de 1080×1440).
// Todo lo que se mueve completa un número entero de ciclos por loop: la fase 0 y la fase 1 son idénticas.
const TAU = Math.PI * 2
const { sin, cos, max, min, round, floor, acos, sqrt } = Math
export const W = 1080, H = 1440
const M = 90                       // margen fuera del póster (px finales) para los efectos
const CW = W + M * 2, CH = H + M * 2
const BASE = new URL('./', import.meta.url).href

export const defaults = {
  speed: 1, wheel: 1, susp: 5, blur: .45, lines: .35, clouds: 1, side: 4, hillSize: 1, hillHeight: 1.8, hillWidth: 1, hillTri: 0, peakWidth: 180, zoom: 1, duration: 20,
  doppler: .35, fisheye: 0, swirl: 0, waves: 0, pulse: 0, rgb: 0, fxBus: 0, pastel: 0
}

const frac = x => x - floor(x)
const clamp = (x, a, b) => min(b, max(a, x))
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
function seeded(seed) { return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296) }

function loadImage(src) {
  return new Promise((ok, fail) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => fail(Error('No se pudo cargar ' + src)); im.src = BASE + src })
}
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }

// ── carretera (perspectiva medida sobre las líneas del PSD) ──
const ROAD_VY = 1240                        // punto de fuga de las líneas
const DASH_U0 = 1 / (2276 - ROAD_VY)        // borde superior de la primera línea
const DASH_LEN = DASH_U0 - 1 / (2556 - ROAD_VY)
const DASH_PERIOD = DASH_U0 - 1 / (2728 - ROAD_VY)
const ASPHALT_TOP = 2240
// ── elementos laterales: aparecen en el horizonte junto a los bordes del bus ──
const HORIZON = 2168, VPX = [196, 1966], K = 900, CAM_H = 1
const Z_FAR = 40, Z_NEAR = -4, Z_CLIP = .15
// ── nubes: profundidad (z = 1 en su posición del PSD) y punto de fuga del cielo ──
const CLOUD_VP = [1080, 2050], CLOUD_DZ = 2.2
const CLOUD_Q0 = [.7, .74, .6, .66, .63]
// ── líneas de velocidad: salen del punto de fuga, detrás del bus ──
const LINE_C = [1080, 1900]
const LINES = (() => {
  const r = seeded(4410)
  return Array.from({ length: 84 }, (_, i) => ({
    a: (i / 84) * TAU + (r() - .5) * .07, off: r(), rate: 1 + (r() < .35 ? 1 : 0),
    w: .7 + r() * 1.6, len: .18 + r() * .4, op: .25 + r() * .5 }))
})()
const HAZE = [216, 96, 104]
const PALETTE = { walls: ['#f2c230', '#f28fa6', '#2fb3bd', '#efe4d2', '#ff6a3d'], trims: ['#d9271c', '#1f5fae', '#f7f1e6', '#123a44'],
  win: '#123a44', ink: '#1b1414', pole: '#3b3431', poleLit: '#6d625c', insul: '#d9f1f2', cable: '#1b1414' }

const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
function fog(color, f) {
  const c = hex(color)
  return 'rgb(' + c.map((v, i) => round(v + (HAZE[i] - v) * f)).join(',') + ')'
}

export async function createRenderer(out) {
  try { await Promise.race([Promise.all(['78px Anton', '34px "Archivo Black"'].map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 3000))]) } catch (e) {}
  const meta = await (await fetch(BASE + 'layers.json')).json()
  const [bg, body, shadow, dash, ...rest] = await Promise.all([
    loadImage(meta.bg.file), loadImage(meta.body.file), loadImage(meta.shadow.file), loadImage(meta.dash.file),
    ...meta.bushes.map(b => loadImage(b.file)), ...meta.clouds.map(c => loadImage(c.file)),
    ...meta.tires.flatMap(t => [loadImage(t.tile), loadImage(t.shade)])
  ])
  const bushes = meta.bushes.map((b, i) => ({ ...b, img: rest[i] }))
  const clouds = meta.clouds.map((c, i) => ({ ...c, img: rest[bushes.length + i] }))
  const off = bushes.length + clouds.length
  const tires = meta.tires.map((t, i) => ({ ...t, tileImg: rest[off + i * 2], shadeImg: rest[off + i * 2 + 1], cv: canvas(t.w, t.h) }))
  const { yc: TYC, R: TR } = meta.tireGeo
  for (const t of tires) {    // tira con la banda invertida tres veces: la fila y' contiene la banda en v = -y'
    t.strip = canvas(t.w, t.tileH * 3)
    const g = t.strip.getContext('2d'); g.scale(1, -1)
    for (let k = 0; k < 3; k++) g.drawImage(t.tileImg, 0, -(k + 1) * t.tileH)
  }
  for (const t of tires) {    // fila de la textura (v) que corresponde a cada fila de pantalla
    t.v = new Float32Array(t.h)
    for (let r = 0; r < t.h; r++) t.v[r] = TR * acos(clamp((t.y + r + .5 - TYC) / TR, -1, 1))
  }

  const sceneCv = canvas(CW, CH), busCv = canvas(CW, CH), objCv = canvas(CW, CH), accCv = canvas(CW, CH), ovCv = canvas(CW, CH)
  const sc = sceneCv.getContext('2d'), bc = busCv.getContext('2d'), oc = objCv.getContext('2d'), ac = accCv.getContext('2d'), vc = ovCv.getContext('2d')
  const shadowA = canvas(shadow.width, shadow.height)
  { const g = shadowA.getContext('2d'); g.drawImage(shadow, 0, 0); const d = g.getImageData(0, 0, shadowA.width, shadowA.height)
    for (let i = 0; i < d.data.length; i += 4) { const a = 255 - d.data[i + 1]; d.data[i] = d.data[i + 1] = d.data[i + 2] = 0; d.data[i + 3] = a }
    g.putImageData(d, 0, 0) }
  for (const c of [sc, bc, oc, ac, vc]) { c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high' }
  // grano para los postes y casas (como el del fondo)
  const noise = canvas(256, 256), nctx = noise.getContext('2d'), nd = nctx.createImageData(256, 256), rnd = seeded(58)
  for (let i = 0; i < nd.data.length; i += 4) { const n = rnd() * 255; nd.data.set([n, n, n, 255], i) }
  nctx.putImageData(nd, 0, 0)
  const grainPattern = oc.createPattern(noise, 'repeat')

  // ─────────────── WebGL: efectos sobre el escenario (y opcionalmente el bus) ───────────────
  const gl = out.getContext('webgl', { preserveDrawingBuffer: true, premultipliedAlpha: true, antialias: false, alpha: false })
  if (!gl) throw Error('WebGL no está disponible en este navegador.')
  const vs = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'
  const fs = `precision highp float;
uniform sampler2D uScene,uBus,uMov,uOver;uniform vec2 uRes,uTex;uniform float uM,uT,uFish,uSwirl,uWaves,uPulse,uRgb,uBusFx,uPK,uWK,uDop,uMB;uniform vec2 uVP,uVL,uVR;
vec2 warp(vec2 p,float beat){
  vec2 c=uRes*.5;float R=length(c);vec2 d=p-c;
  d/=1.+uPulse*.11*beat;
  float r=length(d)/R;float k=.72*uFish;
  d*=(1.-k)+k*r*r;
  r=length(d)/R;
  float a=uSwirl*2.8*pow(max(0.,1.-r),2.)*(.88+.12*sin(6.2831853*uT));
  d=mat2(cos(a),sin(a),-sin(a),cos(a))*d;
  vec2 q=c+d;
  q.x+=uWaves*30.*sin(q.y/uRes.y*31.415927+6.2831853*uWK*uT);
  q.y+=uWaves*16.*sin(q.x/uRes.x*25.132741-6.2831853*uWK*uT);
  return q;}
vec4 tex(sampler2D s,vec2 q){return texture2D(s,(q+uM)/uTex);}
// Estiramiento por velocidad: lo que pasa cerca (lejos del punto de fuga) se alarga hacia afuera
// + desenfoque de movimiento: cada cosa se arrastra desde su punto de fuga (calle izquierda, derecha o centro)
vec4 mov(vec2 q){
  vec4 acc=tex(uMov,q);
  vec2 dc=q-uVP;float rc=length(dc)/900.;
  float wl=1.-smoothstep(150.,240.,q.x),wr=smoothstep(840.,930.,q.x);
  vec2 vp=mix(mix(uVP,uVL,wl),uVR,wr);
  vec2 st=dc*uDop*.17*pow(rc,1.6)+(q-vp)*uMB;
  if(dot(st,st)<.25)return acc;
  float w=1.;
  for(int i=1;i<=12;i++){float t=float(i)/12.;float wt=1.-t*.75;acc+=tex(uMov,q-st*t)*wt;w+=wt;}
  return acc/w;}
vec3 scene(vec2 q){
  vec3 c=tex(uScene,q).rgb;vec4 m=mov(q);c=c*(1.-m.a)+m.rgb;
  vec4 o=tex(uOver,q);return c*(1.-o.a)+o.rgb;}
void main(){
  vec2 p=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y);
  float beat=pow(.5+.5*cos(6.2831853*uPK*uT),5.);
  vec2 q=warp(p,beat);
  vec2 d=p-uRes*.5;float dl=length(d);
  vec2 o=(dl>.5?d/dl*.65:vec2(0.))+vec2(.35,0.);o*=uRgb*18.*(.75+.25*beat);
  vec3 s=scene(q);if(uRgb>0.){s.r=scene(q+o).r;s.b=scene(q-o).b;}
  vec4 bg=tex(uBus,q),br=bg,bb=bg;
  if(uBusFx>.5){br=tex(uBus,q+o);bb=tex(uBus,q-o);}else{bg=tex(uBus,p);br=bg;bb=bg;}
  gl_FragColor=vec4(br.r+s.r*(1.-br.a),bg.g+s.g*(1.-bg.a),bb.b+s.b*(1.-bb.a),1.);}`
  function shader(type, src) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s))
    return s
  }
  const prog = gl.createProgram()
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, vs)); gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(prog)
  gl.useProgram(prog)
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
  const aLoc = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(aLoc); gl.vertexAttribPointer(aLoc, 2, gl.FLOAT, false, 0, 0)
  const U = n => gl.getUniformLocation(prog, n)
  const texs = [0, 1, 3, 4].map(i => {
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t)
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
    return t
  })
  gl.uniform1i(U('uScene'), 0); gl.uniform1i(U('uBus'), 1); gl.uniform1i(U('uMov'), 3); gl.uniform1i(U('uOver'), 4)
  gl.uniform2f(U('uRes'), W, H); gl.uniform2f(U('uTex'), CW, CH); gl.uniform1f(U('uM'), M)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
  gl.viewport(0, 0, W, H)
  // Trazos pastel (como el filtro de Photoshop): pase final sobre la imagen ya compuesta
  const fs2 = `precision highp float;
uniform sampler2D uImg;uniform vec2 uRes;uniform float uAmt;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
vec3 img(vec2 p){return texture2D(uImg,p/uRes).rgb;}
void main(){
  vec2 p=gl_FragCoord.xy;vec3 c=img(p);
  if(uAmt<=0.){gl_FragColor=vec4(c,1.);return;}
  vec2 d=normalize(vec2(1.,.78)),n=vec2(-d.y,d.x);
  float L=2.+7.*uAmt;vec3 acc=vec3(0.);float w=0.;
  for(int i=-5;i<=5;i++){float t=float(i)/5.;float wt=1.-abs(t)*.6;acc+=img(p+d*t*L)*wt;w+=wt;}
  vec3 sm=acc/w;
  vec2 q=vec2(dot(p,d),dot(p,n));
  float st=0.;
  for(int k=0;k<2;k++){
    float sc=k==0?1.:1.8;
    float row=floor(q.y/(3.1*sc));
    float qx=q.x/(17.*sc)+hash(vec2(row,7.+float(k)))*9.;
    float cell=floor(qx),t=fract(qx);
    float taper=smoothstep(0.,.18,t)*smoothstep(1.,.78,t);
    float across=1.-abs(fract(q.y/(3.1*sc))-.5)*1.4;
    st+=(hash(vec2(cell,row+31.*float(k)))-.5)*taper*across*(k==0?.65:.45);
  }
  float paper=vn(p/1.3)*.5+vn(p/2.9)*.5;
  float emb=vn((p+1.)/2.4)-vn((p-1.)/2.4);
  vec3 col=mix(c,sm,clamp(uAmt*.9,0.,1.));
  float lum=dot(col,vec3(.299,.587,.114));
  col*=1.+st*.75*uAmt;
  col+=((paper-.5)*.1+emb*.16)*uAmt*(.35+lum);
  col=mix(vec3(lum),col,1.+.12*uAmt)+.02*uAmt;
  gl_FragColor=vec4(clamp(col,0.,1.),1.);}`
  const prog2 = gl.createProgram()
  gl.attachShader(prog2, shader(gl.VERTEX_SHADER, vs)); gl.attachShader(prog2, shader(gl.FRAGMENT_SHADER, fs2)); gl.linkProgram(prog2)
  const aLoc2 = gl.getAttribLocation(prog2, 'a')
  const fboTex = gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, fboTex)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
  const fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, fboTex, 0)
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  gl.useProgram(prog2)
  gl.uniform1i(gl.getUniformLocation(prog2, 'uImg'), 2); gl.uniform2f(gl.getUniformLocation(prog2, 'uRes'), W, H)
  const uAmt = gl.getUniformLocation(prog2, 'uAmt')

  // ─────────────── ciclos enteros por loop ───────────────
  function rhythm(p) {
    const T = p.duration
    const road = round(p.speed * 1.35 * T)
    const obj = p.speed > 0 ? max(1, round(p.speed * T / 3.3)) : 0
    const tread = p.wheel * p.speed * 230               // px de banda (2x) por segundo
    return {
      road, obj,
      tires: tires.map(t => round(tread * T / t.tileH)),
      clouds: round(p.clouds),
      lines: p.speed > 0 ? max(1, round(p.speed * T * .55)) : 0,
      susp: [max(1, round(T * .85)), max(1, round(T * 1.9))],
      pulse: max(1, round(T * .75)), waves: max(1, round(T / 4))
    }
  }

  function project(side, X, Y, z) {
    const s = K / z
    return [VPX[side] + (side ? 1 : -1) * X * s, HORIZON + Y * s]
  }
  function poly(ctx, pts, fill, lw) {
    ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath()
    ctx.fillStyle = fill; ctx.fill()
    if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = PALETTE.ink; ctx.lineJoin = 'round'; ctx.stroke() }
  }

  // ─────────────── barrio: tiendas, casas y postes de concreto ───────────────
  // Texturas pintadas una sola vez: avisos de tienda, interior con estantes, persiana metálica, rejas y toldo.
  function tex(w, h, paint) { const c = canvas(w, h); paint(c.getContext('2d'), w, h); return c }
  const SIGNS = [
    ['TIENDA', 'DOÑA ROSA', '#f2c230', '#d9271c'], ['MISCELÁNEA', 'EL PROGRESO', '#f7f1e6', '#1f5fae'],
    ['CIGARRERÍA', 'LA 15', '#d9271c', '#f7f1e6'], ['PANADERÍA', 'EL TRIGAL', '#ffe9c4', '#a8160f'],
    ['FRUVER', 'LA COSECHA', '#2a9d4b', '#fff6d8'], ['MINIMERCADO', 'LA ESQUINA', '#1f5fae', '#f2c230'],
    ['DROGUERÍA', 'SAN JORGE', '#f7f1e6', '#178a4a'], ['TIENDA', 'DON CHUCHO', '#ff6a3d', '#fff6d8']
  ].map(([a, b, bgc, ink]) => tex(512, 150, (g, w, h) => {
    g.fillStyle = bgc; g.fillRect(0, 0, w, h)
    g.strokeStyle = ink; g.lineWidth = 8; g.strokeRect(9, 9, w - 18, h - 18)
    g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'
    g.font = '78px Anton, "Archivo Black", Impact, sans-serif'; g.fillText(a, w / 2, h * .42, w - 50)
    g.font = '34px "Archivo Black", Anton, Impact, sans-serif'; g.fillText(b, w / 2, h * .8, w - 80)
  }))
  const SHOP = tex(256, 160, (g, w, h) => {
    g.fillStyle = '#2b1b1d'; g.fillRect(0, 0, w, h)
    const rr = seeded(77), cols = ['#f2c230', '#d9271c', '#2fb3bd', '#f7f1e6', '#ff6a3d', '#2a9d4b', '#1f5fae']
    for (let row = 0; row < 3; row++) {
      const y = 18 + row * 34
      g.fillStyle = '#5b3a2a'; g.fillRect(0, y + 24, w, 5)
      for (let x = 6; x < w - 10;) { const bw = 7 + rr() * 12; g.fillStyle = cols[floor(rr() * cols.length)]; g.fillRect(x, y + 24 - (12 + rr() * 12), bw, 12 + rr() * 12); x += bw + 2 }
    }
    g.fillStyle = '#c9b08a'; g.fillRect(0, h - 44, w, 44)           // mostrador
    g.fillStyle = '#8a6a45'; g.fillRect(0, h - 44, w, 6)
    g.fillStyle = '#f2c230'; g.fillRect(w * .62, h - 70, 40, 26)   // vitrina de dulces
  })
  const SHUTTER = tex(128, 160, (g, w, h) => {
    g.fillStyle = '#9da3a6'; g.fillRect(0, 0, w, h)
    for (let y = 0; y < h; y += 8) { g.fillStyle = '#7b8184'; g.fillRect(0, y, w, 2); g.fillStyle = '#c3c8ca'; g.fillRect(0, y + 3, w, 1) }
    g.fillStyle = '#5d6366'; g.fillRect(w * .45, h - 14, w * .1, 8)
  })
  const BARS = tex(128, 128, (g, w, h) => {
    g.fillStyle = '#183a44'; g.fillRect(0, 0, w, h)
    g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(0, 0, w * .45, h)
    g.strokeStyle = '#151111'; g.lineWidth = 7
    for (let x = 14; x < w; x += 25) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke() }
    g.beginPath(); g.moveTo(0, h * .5); g.lineTo(w, h * .5); g.stroke()
    g.lineWidth = 5; for (let x = 14; x < w - 20; x += 25) { g.beginPath(); g.arc(x + 12.5, h * .5, 12, Math.PI, 0); g.stroke() }
    g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8)
  })
  const AWNINGS = [['#d9271c', '#f7f1e6'], ['#1f5fae', '#f7f1e6'], ['#2a9d4b', '#f2c230'], ['#f2c230', '#d9271c']].map(([a, b]) =>
    tex(256, 64, (g, w, h) => { for (let x = 0; x < w; x += 32) { g.fillStyle = (x / 32) % 2 ? b : a; g.fillRect(x, 0, 32, h) }
      g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, h - 10, w, 10) }))

  // Pinta una textura sobre una cara en perspectiva, en franjas finas (casi perspectiva correcta)
  function mapTex(ctx, img, P, u0, u1, v0, v1, f, a, slices = 8) {
    // P(u, v) → punto en pantalla; u, v en [0, 1] de la cara
    ctx.save(); ctx.globalAlpha = a
    for (let i = 0; i < slices; i++) {
      const ua = u0 + (u1 - u0) * i / slices, ub = u0 + (u1 - u0) * (i + 1) / slices
      const TL = P(ua, v0), TR = P(ub, v0), BL = P(ua, v1)
      const sx = img.width * i / slices, sw = img.width / slices
      ctx.save()
      ctx.transform((TR[0] - TL[0]) / sw, (TR[1] - TL[1]) / sw, (BL[0] - TL[0]) / img.height, (BL[1] - TL[1]) / img.height, TL[0], TL[1])
      ctx.drawImage(img, sx, 0, sw, img.height, -.6, 0, sw + 1.2, img.height)
      ctx.restore()
    }
    if (f > .01) {   // bruma de la distancia sobre la textura
      ctx.globalAlpha = a * f
      const c = [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)]
      ctx.beginPath(); c.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath()
      ctx.fillStyle = 'rgb(' + HAZE.join(',') + ')'; ctx.fill()
    }
    ctx.restore()
  }

  // Patrón de cada lado: una hilera de casas pegadas y postes cada dos casas
  const patterns = new Map()
  function sideObjects(side, n) {
    const key = side + ':' + n
    if (patterns.has(key)) return patterns.get(key)
    const r = seeded(91 + side * 7 + n * 13)
    const houses = n * 2, poles = n, slot = (Z_FAR - Z_NEAR) / houses
    const list = []
    for (let j = 0; j < houses; j++) {
      const shop = j % 2 === side || r() < .3
      list.push({ type: 'house', off: j / houses, X: .72 + r() * .1, w: 1.8 + r() * .8, d: slot * (.82 + r() * .16),
        wall: 2.1 + r() * .5 + (r() < .25 ? .9 : 0), color: PALETTE.walls[floor(r() * PALETTE.walls.length)],
        trim: PALETTE.trims[floor(r() * PALETTE.trims.length)], shop, sign: floor(r() * SIGNS.length),
        awning: floor(r() * AWNINGS.length), shutter: r() < .45, balcony: r() < .4, tank: r() < .7, rebar: r() < .55, seed: r() })
    }
    for (let j = 0; j < poles; j++)
      list.push({ type: 'pole', off: (j + .35) / poles, X: .5, transformer: j % 2 === 0, lamp: true })
    patterns.set(key, list)
    return list
  }

  function drawPole(ctx, side, o, z, f, a) {
    // poste de concreto (sección cónica), cruceta con aisladores, transformador y brazo de alumbrado
    if (z < Z_CLIP) return
    const s = K / z, lw = max(.8, .011 * s)
    const P = (X, Y) => project(side, X, Y, z)
    const [bx, by] = P(o.X, CAM_H), [tx, ty] = P(o.X, CAM_H - 3.5)
    const hb = max(1.4, .075 * s), ht = max(1, .045 * s), dir = side ? 1 : -1
    ctx.globalAlpha = a
    poly(ctx, [[bx - hb, by], [bx + hb, by], [tx + ht, ty], [tx - ht, ty]], fog('#b9b2a7', f), lw)
    poly(ctx, [[bx + dir * hb * .1, by], [bx + dir * hb, by], [tx + dir * ht, ty], [tx + dir * ht * .1, ty]], fog('#8c857c', f))
    // franjas de pintura en la base (como en los postes de barrio)
    const band = (y0, y1, c) => { const [x0, yy0] = P(o.X, y0), [, yy1] = P(o.X, y1); poly(ctx, [[x0 - hb * 1.02, yy0], [x0 + hb * 1.02, yy0], [x0 + hb * 1.02, yy1], [x0 - hb * 1.02, yy1]], fog(c, f)) }
    band(CAM_H - .32, CAM_H - .5, '#f7f1e6'); band(CAM_H - .5, CAM_H - .68, '#d9271c')
    // crucetas
    for (const [Y, half] of [[CAM_H - 3.3, .62], [CAM_H - 2.75, .42]]) {
      const A = P(o.X - half, Y), B = P(o.X + half, Y), ah = max(1, .04 * s)
      poly(ctx, [[A[0], A[1] - ah], [B[0], B[1] - ah], [B[0], B[1] + ah], [A[0], A[1] + ah]], fog('#6e655c', f), lw * .8)
      for (const t of [0, .5, 1]) {
        const x = A[0] + (B[0] - A[0]) * t, y = A[1] + (B[1] - A[1]) * t
        ctx.fillStyle = fog('#e9f3f2', f); ctx.beginPath(); ctx.ellipse(x, y - ah * 2, max(1, .028 * s), max(1.2, .05 * s), 0, 0, TAU); ctx.fill()
      }
    }
    if (o.transformer) {
      const [cx, cy] = P(o.X + .2, CAM_H - 2.35), rw = max(2, .16 * s), rh = max(3, .32 * s)
      ctx.fillStyle = fog('#8f979b', f); ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = lw * .8
      ctx.beginPath(); ctx.roundRect(cx - rw, cy - rh, rw * 2, rh * 2, rw * .5); ctx.fill(); ctx.stroke()
      ctx.fillStyle = fog('#b9c1c4', f); ctx.fillRect(cx - rw * .7, cy - rh * .8, rw * .4, rh * 1.6)
    }
    if (o.lamp) {   // brazo curvo hacia la calle con luminaria
      const A = P(o.X, CAM_H - 2.55), B = P(o.X - .55, CAM_H - 2.95), C = P(o.X - .95, CAM_H - 2.85)
      ctx.strokeStyle = fog('#6e655c', f); ctx.lineWidth = max(1.2, .03 * s)
      ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.quadraticCurveTo(B[0], B[1], C[0], C[1]); ctx.stroke()
      ctx.fillStyle = fog('#5b5650', f); ctx.beginPath(); ctx.ellipse(C[0], C[1] + .03 * s, max(2, .14 * s), max(1.2, .05 * s), 0, 0, TAU); ctx.fill()
      ctx.fillStyle = fog('#ffe8a8', f); ctx.beginPath(); ctx.ellipse(C[0], C[1] + .06 * s, max(1.5, .1 * s), max(.8, .025 * s), 0, 0, TAU); ctx.fill()
    }
    ctx.globalAlpha = 1
  }
  function cableEnds(side, o, z) {
    z = max(z, Z_CLIP)
    return [[o.X - .62, CAM_H - 3.36], [o.X, CAM_H - 3.36], [o.X + .62, CAM_H - 3.36], [o.X - .42, CAM_H - 2.8], [o.X + .42, CAM_H - 2.8], [o.X + .1, CAM_H - 2.5]]
      .map(([X, Y]) => project(side, X, Y, z))
  }
  function drawCables(ctx, side, near, far, zn, zf, f, a) {
    const A = cableEnds(side, near, zn), B = cableEnds(side, far, zf)
    ctx.globalAlpha = a
    ctx.strokeStyle = fog(PALETTE.cable, f)
    for (let i = 0; i < A.length; i++) {
      const [x1, y1] = A[i], [x2, y2] = B[i]
      const sag = (i === 5 ? .55 : .18 + i * .03) * K * 2 / (zn + zf)
      ctx.lineWidth = max(1, (i === 5 ? .016 : .007) * K / zn)
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 + sag, x2, y2); ctx.stroke()
    }
    ctx.globalAlpha = 1
  }
  function drawHouse(ctx, side, o, z, f, a) {
    const zf = z, zb = z + o.d
    if (zb <= Z_CLIP + .05) return                                   // ya pasó del todo junto a la cámara
    const s = K / max(z, .6), lw = max(.7, .01 * s)
    const xi = o.X, xo = o.X + o.w
    const g = CAM_H, top = CAM_H - o.wall, flo = CAM_H - 1.15
    // lo que queda detrás del plano de la cámara se pega a él (fuera de cuadro): la casa sigue hasta salir
    const P = (X, Y, Z) => project(side, X, Y, max(Z, Z_CLIP))
    const front = zf >= Z_CLIP
    // costado = fachada que da a la calle (u: de cerca a lejos, v: de arriba a abajo)
    const S = (u0, u1, y0, y1) => (u, v) => P(xi, y0 + (y1 - y0) * v, zf + o.d * (u0 + (u1 - u0) * u))
    const sideQ = (u0, u1, y0, y1, c, l = lw * .7) => poly(ctx, [S(u0, u1, y0, y1)(0, 0), S(u0, u1, y0, y1)(1, 0), S(u0, u1, y0, y1)(1, 1), S(u0, u1, y0, y1)(0, 1)], fog(c, f), l)
    const frontQ = (x0, x1, y0, y1, c, l = lw * .7) => poly(ctx, [P(x0, y0, zf), P(x1, y0, zf), P(x1, y1, zf), P(x0, y1, zf)], fog(c, f), l)
    ctx.globalAlpha = a
    // muro de la fachada
    sideQ(0, 1, top, g, o.color, lw)
    poly(ctx, [P(xi, g, zf), P(xi, g, zb), P(xi, top, zb), P(xi, top, zf)], 'rgba(30,12,30,' + (.16 * (1 - f)).toFixed(3) + ')')
    sideQ(0, 1, g - .2, g, o.trim)                                 // zócalo
    sideQ(0, 1, flo - .05, flo + .04, o.trim)                       // entrepiso
    sideQ(0, 1, top, top + .14, o.trim)                             // remate
    if (o.shop) {
      // local abierto con estantes, persiana enrollada arriba, aviso y toldo de rayas
      mapTex(ctx, SHOP, S(.08, .62, g - .92, g), 0, 1, 0, 1, f, a)
      { const q = S(.08, .62, g - .92, g); poly(ctx, [q(0, 0), q(1, 0), q(1, 1), q(0, 1)], 'rgba(0,0,0,0)', lw * .7) }
      sideQ(.07, .63, g - 1.02, g - .92, '#7b8184')
      mapTex(ctx, SIGNS[o.sign], S(.05, .66, flo - .42, flo - .06), 0, 1, 0, 1, f, a, 10)
      ctx.globalAlpha = a
      const aw = (u, v) => { const zz = zf + o.d * (.06 + .58 * u); return P(xi - .36 * v, g - .98 + .22 * v, zz) }
      mapTex(ctx, AWNINGS[o.awning], aw, 0, 1, 0, 1, f, a, 8)
      ctx.globalAlpha = a
      if (o.shutter) mapTex(ctx, SHUTTER, S(.7, .93, g - .95, g), 0, 1, 0, 1, f, a, 3)
      else { sideQ(.72, .9, g - .9, g, '#5a3a2a'); sideQ(.74, .88, g - .84, g - .5, '#7d5537', lw * .5) }
      ctx.globalAlpha = a
    } else {
      // casa: puerta metálica y ventana con reja
      sideQ(.12, .32, g - .95, g, o.seed > .5 ? '#2c3e50' : '#6b3a26')
      mapTex(ctx, BARS, S(.45, .78, g - .85, g - .3), 0, 1, 0, 1, f, a, 4)
      ctx.globalAlpha = a
      if (o.shutter) mapTex(ctx, SHUTTER, S(.8, .97, g - .95, g), 0, 1, 0, 1, f, a, 3)
      ctx.globalAlpha = a
    }
    // segundo piso (y tercero si lo hay): ventanas con reja y a veces balcón
    for (let fl = flo - .16; fl - .7 > top + .1; fl -= 1.0) {
      for (const [u0, u1] of [[.12, .38], [.56, .82]]) mapTex(ctx, BARS, S(u0, u1, fl - .72, fl - .12), 0, 1, 0, 1, f, a, 4)
      ctx.globalAlpha = a
      if (o.balcony) {
        const bal = (u, v) => P(xi - .28 * (1 - v * 0), fl - .32 + .32 * v, zf + o.d * (.08 + .8 * u))
        poly(ctx, [bal(0, 1), bal(1, 1), P(xi, fl, zf + o.d * .88), P(xi, fl, zf + o.d * .08)], fog('#5d4c44', f), lw * .7)
        ctx.strokeStyle = fog(PALETTE.ink, f); ctx.lineWidth = max(.7, .008 * s)
        for (let k = 0; k <= 10; k++) { const t = k / 10, p1 = bal(t, 0), p2 = bal(t, 1); ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.stroke() }
        const r0 = bal(0, 0), r1 = bal(1, 0); ctx.lineWidth = max(1, .016 * s); ctx.beginPath(); ctx.moveTo(r0[0], r0[1]); ctx.lineTo(r1[0], r1[1]); ctx.stroke()
      }
    }
    // fachada frontal (culata) que mira a la cámara
    if (front) {
      frontQ(xi, xo, g, top, o.color, lw)
      poly(ctx, [P(xi, g, zf), P(xo, g, zf), P(xo, top, zf), P(xi, top, zf)], 'rgba(255,255,255,' + (.08 * (1 - f)).toFixed(3) + ')')
      frontQ(xi, xo, top, top + .14, o.trim)
      frontQ(xi, xo, g - .2, g, o.trim)
      if (o.wall > 2.6) frontQ(xi + o.w * .3, xi + o.w * .55, top + .4, top + .85, PALETTE.win)
    }
    // techo: tanque de agua y varillas a la vista
    if (o.tank) {
      const [cx, cy] = P(xi + o.w * .45, top, zf + o.d * .55), rw = max(2, .2 * s), rh = max(3, .3 * s)
      ctx.fillStyle = fog('#20262b', f); ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = lw * .7
      ctx.beginPath(); ctx.roundRect(cx - rw, cy - rh, rw * 2, rh, rw * .35); ctx.fill(); ctx.stroke()
      ctx.fillStyle = fog('#3f4a52', f); ctx.beginPath(); ctx.ellipse(cx, cy - rh, rw, rw * .28, 0, 0, TAU); ctx.fill()
    }
    if (o.rebar) {
      ctx.strokeStyle = fog('#5a3d2c', f); ctx.lineWidth = max(.7, .008 * s)
      for (const [u, X] of [[.02, xi], [.98, xi], [.02, xo]]) {
        const [x, y] = P(X, top, zf + o.d * u)
        for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(x + k * .02 * s, y); ctx.lineTo(x + k * .03 * s, y - .28 * s); ctx.stroke() }
      }
    }
    ctx.globalAlpha = 1
  }

  function drawSide(ctx, side, n, cyc, phase) {
    if (!n) return
    const list = sideObjects(side, n)
    const L = Z_FAR - Z_NEAR
    const items = list.map(o => {
      const p = frac(o.off + phase * cyc + side * .37 / n)      // 0 lejos → 1 cerca
      return { o, p, z: Z_FAR - p * L }
    })
    const look = it => ({ f: .82 * Math.pow(clamp((it.z - 2) / (Z_FAR - 2), 0, 1), .6), a: smooth(0, .07, it.p) })
    // de lejos a cerca: casas y postes intercalados por profundidad
    items.sort((a, b) => a.p - b.p)
    for (const it of items) {
      const { f, a } = look(it)
      if (a <= 0) continue
      if (it.o.type === 'pole') drawPole(ctx, side, it.o, it.z, f, a)
      else drawHouse(ctx, side, it.o, it.z, f, a)
    }
    // cables entre postes consecutivos (con el siguiente poste que viene detrás, también a través del borde)
    const poles = items.filter(it => it.o.type === 'pole').sort((a, b) => b.p - a.p)
    for (let i = 0; i < poles.length; i++) {
      const near = poles[i], nx = poles[i + 1] ?? { ...poles[0], p: poles[0].p - 1 }
      const zf = Z_FAR - nx.p * L
      const lk = look(near), lf = look({ z: zf, p: max(0, nx.p) })
      drawCables(ctx, side, near.o, nx.o, max(near.z, Z_CLIP), zf, (lk.f + lf.f) / 2, min(lk.a, smooth(-.1, .03, nx.p), smooth(Z_CLIP, .8, near.z)))
    }
  }

  function drawTires(ctx, phase, cyc, p) {
    for (let i = 0; i < tires.length; i++) {
      const t = tires[i], tc = t.cv.getContext('2d')
      const travel = cyc.tires[i] * t.tileH                     // px de banda por loop
      const offset = frac(phase * cyc.tires[i]) * t.tileH
      const perFrame = travel / (p.duration * 60)
      const n = clamp(Math.ceil(perFrame / 5), 1, 6)
      tc.globalCompositeOperation = 'source-over'; tc.globalAlpha = 1
      tc.clearRect(0, 0, t.w, t.h)
      for (let k = 0; k < n; k++) {
        const o = offset - (n > 1 ? perFrame * .8 * k / (n - 1) : 0)
        tc.globalAlpha = 1 / (k + 1)
        for (let r = 0; r < t.h; r += 4) {
          const r1 = min(r + 4, t.h - 1), span = max(.01, t.v[r] - t.v[r1])
          let sy = (o - t.v[r]) % t.tileH; if (sy < 0) sy += t.tileH
          tc.drawImage(t.strip, 0, sy + t.tileH, t.w, span, 0, r, t.w, r1 - r)
        }
      }
      tc.globalAlpha = 1
      tc.globalCompositeOperation = 'multiply'; tc.drawImage(t.shadeImg, 0, 0)
      tc.globalCompositeOperation = 'destination-in'; tc.drawImage(t.shadeImg, 0, 0)
      tc.globalCompositeOperation = 'source-over'
      ctx.drawImage(t.cv, t.x, t.y)
    }
  }

  // montañitas triangulares en fila, una al lado de la otra (sin superponerse), desde el borde del póster
  function drawPeaks(ctx, left, x, base, w, h, pw) {
    const heights = [1, .78, .9, .68, .84, .72]
    const n = max(1, Math.ceil(w / pw - .05))
    ctx.save(); ctx.lineJoin = 'round'
    for (let i = 0; i < n; i++) {
      const hh = h * heights[i % heights.length]
      const a = i * pw, b = a + pw, pk = a + pw / 2
      const X = u => left ? x + u : x + w - u
      const top = [X(pk), base - hh], L = [X(a), base], R = [X(b), base]
      ctx.beginPath(); ctx.moveTo(...L); ctx.lineTo(...top); ctx.lineTo(...R); ctx.closePath()
      ctx.fillStyle = '#7a8a10'; ctx.fill()
      // cara en sombra (la que mira hacia la carretera)
      ctx.beginPath(); ctx.moveTo(...top); ctx.lineTo(...R); ctx.lineTo(X(pk + pw * .08), base); ctx.closePath()
      ctx.fillStyle = '#5f6c0c'; ctx.fill()
      ctx.beginPath(); ctx.moveTo(...L); ctx.lineTo(...top); ctx.lineTo(...R)
      ctx.strokeStyle = '#1d1a10'; ctx.lineWidth = 3; ctx.stroke()
    }
    ctx.restore()
  }
  function drawDashes(ctx, phase, cyc) {
    // líneas de la carretera que vienen hacia la cámara
    const shiftU = frac(phase * cyc.road) * DASH_PERIOD
    for (let k = -2; k < 8; k++) {
      const uTop = DASH_U0 + k * DASH_PERIOD - shiftU, uBot = uTop - DASH_LEN
      if (uTop <= 0) continue
      let y0 = ROAD_VY + 1 / uTop
      const y1 = uBot > 1 / 2400 ? ROAD_VY + 1 / uBot : 3700
      y0 = max(y0, ASPHALT_TOP)
      if (y1 <= y0 || y0 > 3600) continue
      const yy1 = min(y1, 3480 - 300)
      ctx.drawImage(dash, 0, y0 - meta.dash.y, dash.width, yy1 - y0, meta.dash.x, y0, dash.width, yy1 - y0)
    }
  }
  function drawSpeedLines(ctx, phase, p, cyc) {
    if (!(p.lines > 0) || !cyc.lines) return
    ctx.lineCap = 'round'
    for (const l of LINES) {
      const q = frac(l.off + phase * cyc.lines * l.rate)
      const r = 260 * Math.pow(16, q)
      const al = p.lines * l.op * smooth(0, .22, q) * (1 - smooth(.78, 1, q))
      if (al <= .003) continue
      const dx = cos(l.a), dy = sin(l.a), r2 = r * (1 + l.len * (.5 + p.lines))
      ctx.strokeStyle = 'rgba(255,248,236,' + al.toFixed(3) + ')'
      ctx.lineWidth = l.w * (1.2 + r / 520)
      ctx.beginPath(); ctx.moveTo(LINE_C[0] + dx * r, LINE_C[1] + dy * r); ctx.lineTo(LINE_C[0] + dx * r2, LINE_C[1] + dy * r2); ctx.stroke()
    }
  }
  function drawMoving(ctx, phase, p, cyc, view) {
    view(ctx)
    drawSide(ctx, 0, round(p.side), cyc.obj, phase)
    drawSide(ctx, 1, round(p.side), cyc.obj, phase)
    // la carretera queda delante de las casas y los postes
    ctx.globalCompositeOperation = 'destination-out'
    ctx.beginPath(); ctx.moveTo(254, 2164); ctx.lineTo(1969, 2164); ctx.lineTo(1993 + .513 * (3800 - 2210), 3800); ctx.lineTo(225 - .624 * (3800 - 2210), 3800); ctx.closePath(); ctx.fill()
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-atop'; ctx.globalAlpha = .07
    ctx.fillStyle = grainPattern; ctx.fillRect(0, 0, CW, CH)
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'
    view(ctx)
    drawSpeedLines(ctx, phase, p, cyc)
    drawDashes(ctx, phase, cyc)
  }

  let lastZoom = null
  function render(phase, p) {
    phase = frac(phase)
    const cyc = rhythm(p)
    const a = .5
    const view = ctx => ctx.setTransform(a, 0, 0, a, CW / 2 - 1080 * a, CH / 2 - 1440 * a)
    // el zoom solo mueve el bus por la carretera: se acerca o se aleja hacia el punto de fuga de la vía
    const k = p.zoom
    const busView = ctx => { view(ctx); ctx.translate(1080, ROAD_VY); ctx.scale(k, k); ctx.translate(-1080, -ROAD_VY) }

    // ── escenario ──
    sc.setTransform(1, 0, 0, 1, 0, 0); sc.globalCompositeOperation = 'source-over'
    sc.fillStyle = '#000'; sc.fillRect(0, 0, CW, CH)
    view(sc)
    sc.drawImage(bg, meta.bg.x, meta.bg.y)
    // nubes: vienen hacia el frente desde detrás del bus, crecen y se abren (paralaje en profundidad)
    // cada forma tiene tres copias separadas un tercio del recorrido: en la fase 0 las otras dos están ocultas detrás del bus
    for (let j = 0; j < clouds.length * (cyc.clouds ? 3 : 1); j++) {
      const i = j % clouds.length, c = clouds[i], q0 = CLOUD_Q0[i % CLOUD_Q0.length]
      const q = frac(q0 + phase * cyc.clouds + floor(j / clouds.length) / 3)
      const z = 1 + (q0 - q) * CLOUD_DZ, k = 1 / z
      const alpha = cyc.clouds ? smooth(0, .14, q) * (1 - smooth(.93, 1, q)) : 1
      if (alpha <= 0 || k > 14) continue
      sc.globalAlpha = alpha
      sc.drawImage(c.img, CLOUD_VP[0] + (c.x - CLOUD_VP[0]) * k, CLOUD_VP[1] + (c.y - CLOUD_VP[1]) * k, c.w * k, c.h * k)
    }
    sc.globalAlpha = 1
    // montañitas del horizonte: tamaño y altura ajustables, crecen desde su base y desde el borde del póster
    for (const b of bushes) {
      const left = b.x < 1080
      const sx = left ? max(0, -b.x) : 0, sw = left ? b.img.width - sx : min(b.img.width, 2160 - b.x)   // solo la parte dentro del PSD
      const w = sw * p.hillSize * p.hillWidth, h = b.img.height * p.hillSize * p.hillHeight
      const x = left ? b.x + sx : 2160 - w, base = b.y + b.img.height
      if (p.hillTri) drawPeaks(sc, left, x, base, w, h, p.peakWidth * p.hillSize)
      else sc.drawImage(b.img, sx, 0, sw, b.img.height, x, base - h, w, h)
    }
    // capa en movimiento (postes, casas, líneas de velocidad y de la carretera) con desenfoque de movimiento:
    // se promedian varias muestras dentro del obturador, todas en la misma fase del loop
    // capa en movimiento: se pinta una vez; el desenfoque y el estiramiento los hace la GPU
    ac.setTransform(1, 0, 0, 1, 0, 0); ac.globalCompositeOperation = 'source-over'; ac.globalAlpha = 1
    ac.clearRect(0, 0, CW, CH)
    drawMoving(ac, phase, p, cyc, view)
    ac.globalCompositeOperation = 'source-over'; ac.globalAlpha = 1
    // capa superior: sombra del bus (solo se vuelve a pintar y subir si cambia la distancia del bus)
    const overDirty = k !== lastZoom
    if (overDirty) {
      lastZoom = k
      vc.setTransform(1, 0, 0, 1, 0, 0); vc.clearRect(0, 0, CW, CH)
      busView(vc)
      vc.drawImage(shadowA, meta.shadow.x, meta.shadow.y)
    }

    // ── bus: llantas fijas al piso, carrocería con suspensión vertical ──
    bc.setTransform(1, 0, 0, 1, 0, 0); bc.clearRect(0, 0, CW, CH)
    busView(bc)
    drawTires(bc, phase, cyc, p)
    const [k1, k2] = cyc.susp
    const dy = p.susp * 2 * (.7 * sin(TAU * k1 * phase) + .3 * (sin(TAU * k2 * phase + 1.1) - sin(1.1)))
    bc.drawImage(body, meta.body.x, meta.body.y + dy)

    // ── efectos + composición final ──
    gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.vertexAttribPointer(aLoc, 2, gl.FLOAT, false, 0, 0)
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texs[0])
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sceneCv)
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texs[1])
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, busCv)
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, texs[2])
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, accCv)
    gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, texs[3])
    if (overDirty) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, ovCv)
    gl.uniform1f(U('uDop'), p.doppler || 0)
    gl.uniform1f(U('uMB'), p.blur * min(p.speed, 2) * .06)
    gl.uniform2f(U('uVL'), (VPX[0] - 1080) * .5 + W / 2, (HORIZON - 1440) * .5 + H / 2)
    gl.uniform2f(U('uVR'), (VPX[1] - 1080) * .5 + W / 2, (HORIZON - 1440) * .5 + H / 2)
    gl.uniform2f(U('uVP'), W / 2, H / 2 + (HORIZON - 1440) * .5)
    gl.uniform1f(U('uT'), phase)
    gl.uniform1f(U('uFish'), p.fisheye); gl.uniform1f(U('uSwirl'), p.swirl); gl.uniform1f(U('uWaves'), p.waves)
    gl.uniform1f(U('uPulse'), p.pulse); gl.uniform1f(U('uRgb'), p.rgb); gl.uniform1f(U('uBusFx'), p.fxBus)
    gl.uniform1f(U('uPK'), cyc.pulse); gl.uniform1f(U('uWK'), cyc.waves)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    // trazos pastel encima de todo (escenario y bus)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.useProgram(prog2); gl.enableVertexAttribArray(aLoc2); gl.vertexAttribPointer(aLoc2, 2, gl.FLOAT, false, 0, 0)
    gl.uniform1f(uAmt, p.pastel || 0)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }
  return { render, rhythm }
}
