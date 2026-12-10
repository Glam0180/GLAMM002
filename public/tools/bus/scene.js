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
  speed: 1, wheel: 1, susp: 5, blur: .6, lines: .35, clouds: 1, side: 4, zoom: 1, duration: 20,
  fisheye: 0, swirl: 0, waves: 0, pulse: 0, rgb: 0, fxBus: 0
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
const Z_FAR = 40, Z_NEAR = .9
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
  for (const t of tires) {    // fila de la textura (v) que corresponde a cada fila de pantalla
    t.v = new Float32Array(t.h)
    for (let r = 0; r < t.h; r++) t.v[r] = TR * acos(clamp((t.y + r + .5 - TYC) / TR, -1, 1))
  }

  const sceneCv = canvas(CW, CH), busCv = canvas(CW, CH), objCv = canvas(CW, CH), accCv = canvas(CW, CH)
  const sc = sceneCv.getContext('2d'), bc = busCv.getContext('2d'), oc = objCv.getContext('2d'), ac = accCv.getContext('2d')
  for (const c of [sc, bc, oc, ac]) { c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high' }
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
uniform sampler2D uScene,uBus;uniform vec2 uRes,uTex;uniform float uM,uT,uFish,uSwirl,uWaves,uPulse,uRgb,uBusFx,uPK,uWK;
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
void main(){
  vec2 p=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y);
  float beat=pow(.5+.5*cos(6.2831853*uPK*uT),5.);
  vec2 q=warp(p,beat);
  vec2 d=p-uRes*.5;float dl=length(d);
  vec2 o=(dl>.5?d/dl*.65:vec2(0.))+vec2(.35,0.);o*=uRgb*18.*(.75+.25*beat);
  vec3 s=vec3(tex(uScene,q+o).r,tex(uScene,q).g,tex(uScene,q-o).b);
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
  const texs = [0, 1].map(i => {
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t)
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
    return t
  })
  gl.uniform1i(U('uScene'), 0); gl.uniform1i(U('uBus'), 1)
  gl.uniform2f(U('uRes'), W, H); gl.uniform2f(U('uTex'), CW, CH); gl.uniform1f(U('uM'), M)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
  gl.viewport(0, 0, W, H)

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

  // Patrón de elementos por lado (se repite idéntico en cada loop)
  function sideObjects(side, n) {
    const r = seeded(91 + side * 7 + n * 13)
    const list = []
    for (let j = 0; j < n; j++) {
      const house = n > 1 && (j % 3 === (side ? 2 : 1) || (n > 5 && j === n - 1))
      list.push(house
        ? { type: 'house', j, X: .24 + r() * .14, w: 1.2 + r() * .5, d: 1.6 + r() * 1.1, wall: 2 + r() * .6,
            color: PALETTE.walls[floor(r() * PALETTE.walls.length)], trim: PALETTE.trims[floor(r() * PALETTE.trims.length)], win: r() }
        : { type: 'pole', j, X: .22 })
    }
    return list
  }

  function drawPole(ctx, side, o, z, f, a) {
    const s = K / z, lw = max(.8, .012 * s)
    const [bx, by] = project(side, o.X, CAM_H, z), [, ty] = project(side, o.X, CAM_H - 3.2, z)
    const hw = max(1.2, .05 * s)
    ctx.globalAlpha = a
    poly(ctx, [[bx - hw, by], [bx + hw, by], [bx + hw * .8, ty], [bx - hw * .8, ty]], fog(PALETTE.pole, f), lw)
    // luz lateral del poste
    poly(ctx, [[bx - hw * .15, by], [bx + hw * .75, by], [bx + hw * .6, ty], [bx - hw * .1, ty]], fog(PALETTE.poleLit, f))
    // cruceta
    const arm = [project(side, o.X - .5, CAM_H - 2.95, z), project(side, o.X + .5, CAM_H - 2.95, z)]
    const ah = max(1, .035 * s)
    poly(ctx, [[arm[0][0], arm[0][1] - ah], [arm[1][0], arm[1][1] - ah], [arm[1][0], arm[1][1] + ah], [arm[0][0], arm[0][1] + ah]], fog(PALETTE.pole, f), lw)
    for (const [x, y] of arm) {
      ctx.fillStyle = fog(PALETTE.insul, f); ctx.beginPath()
      ctx.ellipse(x, y - ah * 2.2, max(1, .03 * s), max(1.2, .06 * s), 0, 0, TAU); ctx.fill()
    }
    ctx.globalAlpha = 1
  }
  function cableEnds(side, o, z) {
    return [project(side, o.X - .5, CAM_H - 3.02, z), project(side, o.X + .5, CAM_H - 3.02, z)]
  }
  function drawCables(ctx, side, near, far, zn, zf, f, a) {
    const A = cableEnds(side, near, zn), B = cableEnds(side, far, zf)
    ctx.globalAlpha = a
    ctx.strokeStyle = fog(PALETTE.cable, f); ctx.lineWidth = max(1.1, .006 * K / zn)
    for (let i = 0; i < 2; i++) {
      const [x1, y1] = A[i], [x2, y2] = B[i]
      const sag = .14 * K * 2 / (zn + zf)
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 + sag, x2, y2); ctx.stroke()
    }
    ctx.globalAlpha = 1
  }
  function drawHouse(ctx, side, o, z, f, a) {
    // casa de barrio de dos pisos, techo plano con muro de remate
    const s = K / z, lw = max(.8, .012 * s)
    const xi = o.X, xo = o.X + o.w, zf = z, zb = z + o.d
    const g = CAM_H, top = CAM_H - o.wall, mid = CAM_H - o.wall * .52
    const P = (X, Y, Z) => project(side, X, Y, Z)
    const quad = (pts, c, l = lw) => poly(ctx, pts, fog(c, f), l)
    const sideQ = (z0, z1, y0, y1, c, l) => quad([P(xi, y0, z0), P(xi, y0, z1), P(xi, y1, z1), P(xi, y1, z0)], c, l)
    const frontQ = (x0, x1, y0, y1, c, l) => quad([P(x0, y0, zf), P(x1, y0, zf), P(x1, y1, zf), P(x0, y1, zf)], c, l)
    ctx.globalAlpha = a
    // costado que mira a la carretera (un poco más oscuro)
    poly(ctx, [P(xi, g, zf), P(xi, g, zb), P(xi, top, zb), P(xi, top, zf)], fog(o.color, min(1, f + .1)), lw)
    poly(ctx, [P(xi, g, zf), P(xi, g, zb), P(xi, top, zb), P(xi, top, zf)], 'rgba(20,10,30,' + (.22 * (1 - f)).toFixed(3) + ')')
    sideQ(zf, zb, top, top + .12, o.trim, lw * .7)
    for (const [y0, y1] of [[top + o.wall * .16, top + o.wall * .36], [mid + o.wall * .1, mid + o.wall * .3]])
      for (let k = 0; k < 2; k++) {
        const z0 = zf + o.d * (.16 + k * .45), z1 = z0 + o.d * .24
        sideQ(z0, z1, y0, y1, PALETTE.win, lw * .7)
      }
    // fachada
    frontQ(xi, xo, g, top, o.color, lw)
    frontQ(xi, xo, top, top + .12, o.trim, lw * .7)
    frontQ(xi, xo, mid - .03, mid + .05, o.trim, lw * .6)          // franja del entrepiso
    const ww = o.w * .24
    frontQ(xi + o.w * .14, xi + o.w * .14 + ww, top + o.wall * .16, top + o.wall * .36, PALETTE.win, lw * .7)
    frontQ(xo - o.w * .14 - ww, xo - o.w * .14, top + o.wall * .16, top + o.wall * .36, PALETTE.win, lw * .7)
    const dx = o.win > .5 ? xi + o.w * .16 : xo - o.w * .4
    frontQ(dx, dx + o.w * .24, g, mid + o.wall * .14, PALETTE.win, lw * .7)
    const wx = o.win > .5 ? xo - o.w * .4 : xi + o.w * .16
    frontQ(wx, wx + o.w * .24, mid + o.wall * .1, mid + o.wall * .3, PALETTE.win, lw * .7)
    ctx.globalAlpha = 1
  }
  function drawSide(ctx, side, n, cyc, phase) {
    if (!n) return
    const list = sideObjects(side, n)
    const L = Z_FAR - Z_NEAR
    const items = list.map(o => {
      const p = frac(o.j / n + phase * cyc + side * .5 / n)      // 0 lejos → 1 cerca
      return { o, p, z: Z_FAR - p * L }
    })
    const look = it => ({ f: .82 * Math.pow(clamp((it.z - 2) / (Z_FAR - 2), 0, 1), .6), a: smooth(0, .07, it.p) * (1 - smooth(.9, .995, it.p)) })
    // cables entre postes consecutivos (con el siguiente poste que viene detrás, también a través del borde)
    const poles = items.filter(it => it.o.type === 'pole').sort((a, b) => b.p - a.p)
    for (let i = 0; i < poles.length; i++) {
      const near = poles[i], nx = poles[i + 1] ?? { ...poles[0], p: poles[0].p - 1 }
      const zf = Z_FAR - nx.p * L
      const lk = look(near), lf = look({ z: zf, p: max(0, nx.p) })
      drawCables(ctx, side, near.o, nx.o, near.z, zf, (lk.f + lf.f) / 2, min(lk.a, smooth(-.1, .03, nx.p)))
    }
    items.sort((a, b) => a.p - b.p)
    for (const it of items) {
      const { f, a } = look(it)
      if (a <= 0) continue
      if (it.o.type === 'pole') drawPole(ctx, side, it.o, it.z, f, a)
      else drawHouse(ctx, side, it.o, it.z, f, a)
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
        for (let r = 0; r < t.h; r++) {
          let sy = (t.v[r] - o) % t.tileH; if (sy < 0) sy += t.tileH
          const take = min(1, t.tileH - sy)
          tc.drawImage(t.tileImg, 0, sy, t.w, take, 0, r, t.w, 1)
        }
      }
      tc.globalAlpha = 1
      tc.globalCompositeOperation = 'multiply'; tc.drawImage(t.shadeImg, 0, 0)
      tc.globalCompositeOperation = 'destination-in'; tc.drawImage(t.shadeImg, 0, 0)
      tc.globalCompositeOperation = 'source-over'
      ctx.drawImage(t.cv, t.x, t.y)
    }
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
    // detrás de la cresta del horizonte
    ctx.globalCompositeOperation = 'destination-out'; ctx.fillRect(-1200, HORIZON - 2, 4600, 3000)
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-atop'; ctx.globalAlpha = .16
    ctx.fillStyle = grainPattern; ctx.fillRect(0, 0, CW, CH)
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'
    view(ctx)
    drawSpeedLines(ctx, phase, p, cyc)
    drawDashes(ctx, phase, cyc)
  }

  function render(phase, p) {
    phase = frac(phase)
    const cyc = rhythm(p)
    const a = .5 * p.zoom
    const view = ctx => ctx.setTransform(a, 0, 0, a, CW / 2 - 1080 * a, CH / 2 - 1440 * a)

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
    for (const b of bushes) sc.drawImage(b.img, b.x, b.y)
    // capa en movimiento (postes, casas, líneas de velocidad y de la carretera) con desenfoque de movimiento:
    // se promedian varias muestras dentro del obturador, todas en la misma fase del loop
    const n = p.blur > 0 && p.speed > 0 ? clamp(round(6 + p.blur * 12), 2, 18) : 1
    const shutter = p.blur * 2.4 / (p.duration * 60)
    ac.setTransform(1, 0, 0, 1, 0, 0); ac.globalCompositeOperation = 'source-over'; ac.globalAlpha = 1
    ac.clearRect(0, 0, CW, CH)
    for (let k = 0; k < n; k++) {
      const target = n > 1 ? oc : ac
      if (n > 1) { oc.setTransform(1, 0, 0, 1, 0, 0); oc.clearRect(0, 0, CW, CH) }
      drawMoving(target, phase - (n > 1 ? shutter * k / (n - 1) : 0), p, cyc, view)
      if (n > 1) {
        ac.setTransform(1, 0, 0, 1, 0, 0); ac.globalCompositeOperation = 'lighter'; ac.globalAlpha = 1 / n
        ac.drawImage(objCv, 0, 0)
      }
    }
    ac.globalCompositeOperation = 'source-over'; ac.globalAlpha = 1
    sc.setTransform(1, 0, 0, 1, 0, 0); sc.drawImage(accCv, 0, 0)
    view(sc)
    sc.globalCompositeOperation = 'multiply'
    sc.drawImage(shadow, meta.shadow.x, meta.shadow.y)
    sc.globalCompositeOperation = 'source-over'

    // ── bus: llantas fijas al piso, carrocería con suspensión vertical ──
    bc.setTransform(1, 0, 0, 1, 0, 0); bc.clearRect(0, 0, CW, CH)
    view(bc)
    drawTires(bc, phase, cyc, p)
    const [k1, k2] = cyc.susp
    const dy = p.susp * 2 * (.7 * sin(TAU * k1 * phase) + .3 * (sin(TAU * k2 * phase + 1.1) - sin(1.1)))
    bc.drawImage(body, meta.body.x, meta.body.y + dy)

    // ── efectos + composición final ──
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texs[0])
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sceneCv)
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texs[1])
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, busCv)
    gl.uniform1f(U('uT'), phase)
    gl.uniform1f(U('uFish'), p.fisheye); gl.uniform1f(U('uSwirl'), p.swirl); gl.uniform1f(U('uWaves'), p.waves)
    gl.uniform1f(U('uPulse'), p.pulse); gl.uniform1f(U('uRgb'), p.rgb); gl.uniform1f(U('uBusFx'), p.fxBus)
    gl.uniform1f(U('uPK'), cyc.pulse); gl.uniform1f(U('uWK'), cyc.waves)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }
  return { render, rhythm }
}
