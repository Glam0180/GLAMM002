import { SKIER_Y, OPEN_TIME, obstacle, waves, WAVE_GAP, catchFrame, horde, hordeCount, hash, HORDE_HOLD } from './game.js'
import { makeBuf, R, px, win, txt, sunken, ln, disc, ellipse } from './pixel.js'
import { buildDesktop, drawDesktop, ICON_DEV } from './desktop.js'

const images = {}
// 1 unidad de juego = 2.7 px de lienzo; los sprites se dibujan a 4 px por píxel (entero = nítido).
const UX = 1080 / 400, UY = 1440 / 534, S = 4

// Sprites sacados de la hoja de personaje (skier98.png): [x, y, w, h]
const ATLAS = {"side": [0, 0, 23, 26], "sharp": [24, 0, 22, 28], "diag": [47, 0, 16, 31], "down": [64, 0, 15, 32], "spread": [80, 0, 32, 32], "flip": [113, 0, 29, 32], "upside": [143, 0, 31, 24], "land": [175, 0, 28, 31], "ouch": [204, 0, 31, 31], "sit": [236, 0, 31, 23], "skate1": [268, 0, 23, 26], "skate2": [292, 0, 23, 26], "tangle": [316, 0, 32, 25], "trick": [349, 0, 25, 31], "m_wave": [375, 0, 32, 40], "m_roar": [408, 0, 28, 42], "m_walk1": [437, 0, 25, 43], "m_walk2": [463, 0, 30, 38], "m_run1": [494, 0, 26, 37], "m_run2": [521, 0, 26, 37]}

export async function loadDesktop() {
  await Promise.all(['skifree', 'sprites', 'skier98'].map(async name => {
    const img = new Image()
    img.src = new URL(name + '.png', import.meta.url)
    await img.decode()
    images[name] = img
  }))
  buildChrome()
  buildDesktop(images)
}

export function bounds(g) {
  return g.inset ? [16, 33, 368, 468] : [0, 0, 400, 534]
}
export function chromeHit(x, y) {
  const X = x * 540 / 400, Y = y * 720 / 534
  if (Y < 5 || Y > 19) return null
  if (X >= 519 && X < 535) return 'close'
  if (X >= 501 && X < 517) return 'max'
  if (X >= 485 && X < 501) return 'min'
  return null
}
export function inContent(x, y) {
  const X = x * 540 / 400, Y = y * 720 / 534
  return X >= 4 && X < 536 && Y >= 23 && Y < 716
}

function arcCanvas(w, h) {
  const c = makeBuf(w, h + 1)
  let py = null
  for (let x = 0; x < w; x++) {
    const u = (2 * x) / (w - 1) - 1, y = Math.round(h * u * u)
    if (py !== null) ln(c, x - 1, py, x, y, '#b8b8b8')
    py = y
  }
  return c.canvas
}
let arcs, chrome, hud, ava, face, faceWin
const FACE_WIN = [8, 598, 96, 114] // en el espacio 540×720 de la ventana

function buildChrome() {
  arcs = [[16, 3], [22, 4], [28, 5]].map(([w, h]) => arcCanvas(w, h))
  const c = makeBuf(540, 720)
  win(c, 0, 0, 540, 720, 'SkiFree', { active: true, icon: (c, x, y) => c.drawImage(images.skifree, x, y, 16, 16) })
  R(c, 4, 23, 532, 693, '#ffffff')
  chrome = c.canvas
  hud = makeBuf(200, 90)
  ava = makeBuf(266, 120)
  face = makeBuf(40, 40)
  const f = makeBuf(FACE_WIN[2], FACE_WIN[3])
  win(f, 0, 0, FACE_WIN[2], FACE_WIN[3], 'CARA', { btns: 'c', icon: (c, x, y) => c.drawImage(images.skifree, x, y, 16, 16) })
  sunken(f, 4, 23, FACE_WIN[2] - 8, FACE_WIN[3] - 27, '#000000')
  faceWin = f.canvas
}

function tile(ctx, t, x, y, flip = false) {
  ctx.save()
  ctx.translate(Math.round(x), Math.round(y))
  if (flip) ctx.scale(-1, 1)
  ctx.drawImage(images.sprites, t % 8 * 50, Math.floor(t / 8) * 55, 50, 55, -25 * S, -55 * S, 50 * S, 55 * S)
  ctx.restore()
}
// Sprite del atlas anclado abajo al centro.
function spr(ctx, name, x, y, flip = false) {
  const [ax, ay, w, h] = ATLAS[name]
  ctx.save()
  ctx.translate(Math.round(x), Math.round(y))
  if (flip) ctx.scale(-1, 1)
  ctx.drawImage(images.skier98, ax, ay, w, h, -Math.round(w / 2) * S, -h * S, w * S, h * S)
  ctx.restore()
}

/* ─────────── pose del esquiador (los sprites miran a la izquierda) ─────────── */
function pose(g) {
  if (g.crash) return g.crash > 0.4 ? ['ouch', g.vx > 0] : ['sit', g.vx > 0]
  if (g.jump > 0) {
    const p = 1 - g.jump / g.jumpLen
    if (p > 0.82) return ['land', false]
    if (g.trick === 0) return ['spread', false]
    if (g.trick === 1) return ['trick', g.x > 200]
    if (g.trick === 2) return [p < 0.3 || p > 0.6 ? 'flip' : 'upside', false]
    return [p < 0.5 ? 'trick' : 'spread', p >= 0.5]
  }
  const v = g.vx
  if (g.speed < 210) return [Math.floor(g.elapsed * 8) % 2 ? 'skate1' : 'skate2', v > 0]
  if (Math.abs(v) > 170) return ['sharp', v > 0]
  if (Math.abs(v) > 60) return ['diag', v > 0]
  return ['down', false]
}

/* ─────────── avalancha ─────────── */
function drawAvalanche(ctx, g) {
  const t = g.elapsed, b = ava
  const grow = Math.min(1, t / 3), surge = t > HORDE_HOLD ? Math.min(1, (t - HORDE_HOLD) / 8) : 0
  const base = 6 + 22 * grow + 16 * surge
  b.clearRect(0, 0, 266, 120)
  for (let x = 0; x < 266; x++) {
    const h = Math.round(base + Math.sin(x * 0.09 + t * 3) * 4 + Math.sin(x * 0.23 - t * 5) * 2 + Math.sin(x * 0.041 + t) * 3)
    R(b, x, 0, 1, h, '#f6f9ff')
    R(b, x, h - 3, 1, 2, '#dbe3ef')
    px(b, x, h - 1, '#8e9ab0')
  }
  const puffs = 16 + Math.round(10 * surge)
  for (let k = 0; k < puffs; k++) {
    const hk = hash(k * 11 + 5), sp = 16 + hk % 30
    const cx = Math.round((((hk % 300) + t * sp * (k % 2 ? 1 : -1)) % 300 + 300) % 300) - 17
    const r = 4 + (hk >>> 6) % 7 + Math.round(4 * surge)
    const cy = Math.round(base - r * 0.4 + Math.sin(t * 5 + k) * 2)
    disc(b, cx, cy, r + 1, '#8e9ab0')
    disc(b, cx, cy, r, '#dbe3ef')
    disc(b, cx - 1, cy - 1, r - 1, '#f6f9ff')
    disc(b, cx - Math.round(r / 3), cy - Math.round(r / 3), Math.max(1, Math.round(r / 3)), '#ffffff')
  }
  const chunks = 14 + Math.round(26 * surge)
  for (let k = 0; k < chunks; k++) {
    const hk = hash(k * 29 + 1)
    const p = (t * (0.7 + (hk % 50) / 100) + ((hk >>> 8) % 100) / 100) % 1
    const x = (hk % 266) + Math.round(Math.sin(t * 2 + k) * 4)
    const y = Math.round(base + p * p * 52)
    const s = 1 + (hk >>> 3) % 3
    R(b, x - 1, y - 1, s + 2, s + 2, '#8e9ab0'); R(b, x, y, s, s, '#ffffff')
  }
  ctx.drawImage(b.canvas, 8, 46, 1064, 480)
}

/* ─────────── líneas de velocidad ─────────── */
function drawSpeed(ctx, g, sx, sy) {
  const v = Math.min(1.4, g.speed / 300)
  if (v < 0.15) return
  const n = Math.floor(4 + 16 * v)
  for (let k = 0; k < n; k++) {
    const h = hash(k * 13 + 7)
    const x = 8 + (h % 266) * 4
    const len = Math.round((8 + (h >>> 8) % 22) * v) * 4
    const P = 1440 + len
    const y = ((((h >>> 4) % 1600) - g.distance * S * (1.6 + (h % 7) / 10)) % P + P) % P - len
    ctx.fillStyle = k % 3 ? '#e2e2e2' : '#c6c6c6'
    ctx.fillRect(x, Math.round(y / 4) * 4, 4, len)
  }
  if (!g.jump && !g.crash) {
    const len = Math.round(g.speed * 0.12) * 4
    ctx.fillStyle = '#c4c4c4'
    ctx.fillRect(Math.round(sx / 4) * 4 - 16, sy - len - 8, 4, len)
    ctx.fillRect(Math.round(sx / 4) * 4 + 12, sy - len - 8, 4, len)
  }
}

/* ─────────── la cara (estilo Doom) ─────────── */
function drawFace(g, t) {
  const f = face, K = '#000000'
  const P = (x, y, w, h, col) => R(f, x, y, w, h, col)
  const panic = Math.min(1, hordeCount(g.elapsed) / 30)
  P(0, 0, 40, 40, '#3c3428')
  P(6, 34, 28, 6, '#1030c0'); P(9, 33, 22, 2, '#1838f0'); P(16, 31, 8, 3, '#8a9aaa')
  ellipse(f, 20, 24, 10, 10, '#b8c8d8'); P(27, 19, 2, 10, '#9aaabb'); P(13, 32, 14, 1, '#8a9aaa')
  P(29, 15, 4, 12, '#202020')
  ellipse(f, 20, 11, 12, 6, '#e01010'); P(4, 8, 10, 5, '#e01010'); P(9, 15, 22, 1, '#900000')
  P(11, 6, 14, 2, '#ff4a3a'); disc(f, 4, 12, 3, '#ffffff'); px(f, 3, 11, '#c8d0e0')
  P(9, 12, 23, 4, '#108a10'); P(10, 13, 9, 2, '#30e030'); P(21, 13, 9, 2, '#30e030'); P(12, 13, 3, 1, '#ffffff'); P(23, 13, 2, 1, '#ffffff')
  const tic = (Math.floor(t * 7) % 5 === 0 ? 1 : 0) + (panic > 0.6 && Math.floor(t * 12) % 2 ? 1 : 0)
  P(12, 20 - tic, 2, 1, K); P(14, 19 - tic, 2, 1, K); P(16, 18 - tic, 2, 1, K)
  P(23, 18 - tic, 2, 1, K); P(25, 19 - tic, 2, 1, K); P(27, 20 - tic, 2, 1, K)
  const blink = (t % 2.7) < 0.1
  if (g.crash) {
    for (const ex of [13, 23]) { ln(f, ex, 21, ex + 3, 24, K); ln(f, ex + 3, 21, ex, 24, K) }
  } else if (blink) {
    P(13, 23, 4, 1, K); P(23, 23, 4, 1, K)
  } else {
    const big = g.jump > 0 ? 1 : 0
    P(13, 21 - big, 4, 3 + big, '#ffffff'); P(23, 21 - big, 4, 3 + big, '#ffffff')
    const look = Math.min(2, Math.max(0, Math.round(Math.sin(t * 2.6) * 1.2 + 1))), up = Math.sin(t * 1.3) > -0.2 ? 0 : 1
    P(13 + look, 21 + up, 2, 2, K); P(23 + look, 21 + up, 2, 2, K)
  }
  P(20, 24, 1, 3, '#8a9aaa'); P(19, 27, 2, 1, '#8a9aaa')
  const m = g.crash ? 0 : g.jump > 0 ? 3 : Math.floor(t * (4 + panic * 4)) % 4
  if (m === 0) { P(17, 28, 6, 5, K); P(18, 29, 4, 3, '#600000'); P(19, 31, 2, 1, '#e04040') }
  else if (m === 1) { for (let i = 0; i < 8; i++) P(16 + i, 29 + (i % 2), 1, 1, K); P(16, 31, 1, 1, K); P(23, 31, 1, 1, K) }
  else if (m === 2) { P(15, 28, 10, 4, K); P(16, 29, 8, 2, '#ffffff'); P(18, 29, 1, 2, K); P(21, 29, 1, 2, K) }
  else { P(18, 27, 4, 6, K); P(19, 28, 2, 4, '#600000') }
  const s1 = (t * 0.9) % 1, s2 = (t * 0.9 + 0.5) % 1
  P(30, 17 + Math.round(s1 * 11), 2, 2, '#60c0ff'); px(f, 30, 16 + Math.round(s1 * 11), '#a8e0ff')
  if (panic > 0.3) { P(10, 18 + Math.round(s2 * 10), 2, 2, '#60c0ff'); px(f, 10, 17 + Math.round(s2 * 10), '#a8e0ff') }
}

function drawGame(ctx, g, time) {
  ctx.drawImage(chrome, 0, 0, 1080, 1440)
  ctx.save()
  ctx.beginPath(); ctx.rect(8, 46, 1064, 1386); ctx.clip()
  // temblor: crece con la horda
  const surge = g.elapsed > HORDE_HOLD ? Math.min(1, (g.elapsed - HORDE_HOLD) / 8) : 0
  const amp = g.mode === 'skiing' ? Math.min(1, g.elapsed / 2) * (2 + 5 * surge) : 0
  ctx.translate(Math.round(Math.sin(g.elapsed * 61) * amp / 2) * 2, Math.round(Math.cos(g.elapsed * 47) * amp / 2) * 2)
  const sx = g.x * UX, sy = SKIER_Y * UY
  const toX = x => sx + (x - g.x) * S, toY = wy => sy + (wy - g.distance) * S
  const top = g.distance - sy / S - 10, bottom = g.distance + (1440 - sy) / S + 10
  for (let r = Math.floor(top / WAVE_GAP) - 1; r * WAVE_GAP < bottom; r++) {
    for (const w of waves(r)) {
      const a = arcs[w.size]
      ctx.drawImage(a, Math.round(toX(w.x) - a.width * S / 2), Math.round(toY(w.worldY)), a.width * S, a.height * S)
    }
  }
  drawSpeed(ctx, g, sx, sy)
  for (let row = Math.max(-4, Math.floor((top - 154) / 82)); ; row++) {
    const o = obstacle(row)
    const y = toY(o.worldY)
    if (y > 1440 + 30) break
    tile(ctx, o.tile, toX(o.x), y)
  }
  for (const m of horde(g)) spr(ctx, m.name, m.x * UX, m.y * UY, m.flip)
  if (g.mode !== 'opening') drawAvalanche(ctx, g)
  if (g.mode === 'caught' || g.mode === 'over') {
    tile(ctx, catchFrame(g.catchTime), sx, sy)
  } else {
    const lift = Math.round(22 * Math.sin(Math.PI * Math.max(0, g.jump) / g.jumpLen)) * S
    if (lift > 0) { ctx.fillStyle = '#bababa'; ctx.fillRect(Math.round(sx) - 8 * S, sy, 16 * S, 2 * S) }
    const [name, flip] = pose(g)
    spr(ctx, name, sx, sy - lift, flip)
  }
  ctx.restore()
  // marcador
  const h = hud
  h.clearRect(0, 0, 200, 90)
  R(h, 0, 0, 186, 64, '#000000'); R(h, 1, 1, 184, 62, '#ffffff')
  const hundredths = Math.floor(g.elapsed * 100), pad = v => String(v).padStart(2, '0')
  const clock = Math.floor(hundredths / 6000) + ':' + pad(Math.floor(hundredths / 100) % 60) + '.' + pad(hundredths % 100)
  ;[['Time:', clock], ['Dist:', Math.floor(g.distance / 8) + 'm'], ['Speed:', Math.round(g.speed / 8) + 'm/s'], ['Style:', g.style]].forEach((l, i) => {
    txt(h, l[0], 5, 14 + i * 14, { bold: true, size: 12, font: '"Courier New", monospace' })
    txt(h, l[1], 181, 14 + i * 14, { bold: true, size: 12, font: '"Courier New", monospace', align: 'right' })
  })
  ctx.drawImage(h.canvas, 0, 0, 200, 90, 698, 48, 400, 180)
  // ventanita de la cara
  drawFace(g, time)
  const [fx, fy, fw, fh] = FACE_WIN
  ctx.drawImage(faceWin, fx * 2, fy * 2, fw * 2, fh * 2)
  const jit = g.mode === 'skiing' ? Math.round(Math.sin(time * 40) * Math.min(1, hordeCount(g.elapsed) / 30)) * 4 : 0
  ctx.save(); ctx.beginPath(); ctx.rect((fx + 6) * 2, (fy + 25) * 2, (fw - 12) * 2, (fh - 31) * 2); ctx.clip()
  ctx.drawImage(face.canvas, (fx + 8) * 2 + jit, (fy + 27) * 2, 160, 160)
  ctx.restore()
}

export function render(ctx, g, time = performance.now() / 1000) {
  ctx.save()
  ctx.imageSmoothingEnabled = false
  if (g.mode === 'desktop' || g.mode === 'opening' || g.inset) drawDesktop(ctx, time)
  if (g.mode === 'opening') {
    const t = Math.min(1, Math.floor(10 * g.opening / OPEN_TIME) / 9)
    const [ix, iy, iw, ih] = ICON_DEV
    ctx.strokeStyle = '#fff'
    ctx.globalCompositeOperation = 'difference'
    ctx.lineWidth = 4
    ctx.strokeRect(ix * (1 - t) + 2, iy * (1 - t) + 2, iw + (1080 - iw) * t - 4, ih + (1440 - ih) * t - 4)
  } else if (g.mode !== 'desktop') {
    const [x, y, w, h] = bounds(g)
    ctx.translate(x * UX, y * UY)
    ctx.scale(w / 400, h / 534)
    drawGame(ctx, g, time)
  }
  ctx.restore()
}
