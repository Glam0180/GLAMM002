import { SKIER_Y, OPEN_TIME, obstacle, waves, WAVE_GAP, catchFrame, horde } from './game.js'
import { makeBuf, R, win, txt, bmp, ln } from './pixel.js'
import { buildDesktop, drawDesktop, ICON_DEV } from './desktop.js'

const images = {}
// 1 unidad de juego = 2.7 px de lienzo; la pista se dibuja a 4 px por píxel de sprite (entero = nítido).
const UX = 1080 / 400, UY = 1440 / 534, S = 4

export async function loadDesktop() {
  await Promise.all(['skifree', 'sprites'].map(async name => {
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
// Botones de la barra de título (coordenadas de juego relativas a la ventana).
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

/* ─────────── Esquiador nuevo: vista frontal y lateral ─────────── */
const FRONT = [
  '.......B.......',
  '.......R.......',
  '......RRR......',
  '..K...RRR...K..',
  '.KKK.RRRRR.KKK.',
  '..K.PPPPPPP.K..',
  '..K.RRRRRRR.K..',
  '..K.RRRRRRR.K..',
  '.PPPBBBBBBBPPP.',
  'PPPPBBYYYBBPPPP',
  '.PPRBBYOYBBRPP.',
  '..KRBBBYBBBRK..',
  '..K.BBBBBBB.K..',
  '..K.BBBBBBB.K..',
  '..K.BBB.BBB.K..',
  '....BBB.BBB....',
  '....GGG.GGG....',
  '....GGG.GGG....',
  '....KKK.KKK....',
  '....KYK.KYK....',
  '....KKK.KKK....'
]
const SIDE = [
  '...WW...............',
  '..WWRRR.............',
  '....RRRRR...........',
  '.....RRRRR..........',
  '.......SSS..........',
  '.......SSK..........',
  '......UUUU......K...',
  '.....UUUUUU....K....',
  '.....UUUUUSS..K.....',
  '......UUUU...K......',
  '......BBBB...K......',
  '.....BBBBBB.K.......',
  '.....BBB.BB.K.......',
  '....BBB...BBK.......',
  '....GG.....GG.......',
  '...........K..K.....',
  'KKKKKKKKKKKKKKKK....'
]
const PAL = { B: '#1838f0', R: '#ff3a10', P: '#ff70e8', Y: '#e8c800', O: '#ff2a00', G: '#20d020', K: '#000000',
  W: '#ffffff', S: '#f2b27a', U: '#a040e0' }
function spriteCanvas(rows) {
  const c = makeBuf(rows[0].length, rows.length)
  bmp(c, rows, 0, 0, PAL)
  return c.canvas
}
// Onditas: arcos de 1px como los montículos del SkiFree original.
function arcCanvas(w, h) {
  const c = makeBuf(w, h + 1)
  let py = null
  for (let x = 0; x < w; x++) {
    const u = (2 * x) / (w - 1) - 1
    const y = Math.round(h * u * u)
    if (py !== null) ln(c, x - 1, py, x, y, '#b8b8b8')
    py = y
  }
  return c.canvas
}
let skierFront, skierSide, arcs, chrome, hud

function buildChrome() {
  skierFront = spriteCanvas(FRONT)
  skierSide = spriteCanvas(SIDE)
  arcs = [[16, 3], [22, 4], [28, 5]].map(([w, h]) => arcCanvas(w, h))
  const c = makeBuf(540, 720)
  win(c, 0, 0, 540, 720, 'SkiFree', { active: true, icon: (c, x, y) => c.drawImage(images.skifree, x, y, 16, 16) })
  R(c, 4, 23, 532, 693, '#ffffff')
  chrome = c.canvas
  hud = makeBuf(200, 90)
}

function tile(ctx, t, x, y, flip = false, angle = 0) {
  ctx.save()
  ctx.translate(Math.round(x), Math.round(y))
  if (angle) ctx.rotate(angle)
  if (flip) ctx.scale(-1, 1)
  ctx.drawImage(images.sprites, t % 8 * 50, Math.floor(t / 8) * 55, 50, 55, -25 * S, -55 * S, 50 * S, 55 * S)
  ctx.restore()
}
const A = 6 // el esquiador nuevo va a 6 px por píxel
function art(ctx, cv, x, y, flip = false, angle = 0) {
  const w = cv.width * A, h = cv.height * A
  ctx.save()
  ctx.translate(Math.round(x), Math.round(y))
  if (angle) ctx.rotate(angle)
  if (flip) ctx.scale(-1, 1)
  ctx.drawImage(cv, -Math.round(w / 2 / A) * A, -h, w, h)
  ctx.restore()
}

function drawGame(ctx, g) {
  ctx.drawImage(chrome, 0, 0, 1080, 1440)
  ctx.save()
  ctx.beginPath(); ctx.rect(8, 46, 1064, 1386); ctx.clip()
  const sx = g.x * UX, sy = SKIER_Y * UY
  const toX = x => sx + (x - g.x) * S, toY = wy => sy + (wy - g.distance) * S
  // onditas de nieve
  const top = g.distance - sy / S - 10, bottom = g.distance + (1440 - sy) / S + 10
  for (let r = Math.floor(top / WAVE_GAP) - 1; r * WAVE_GAP < bottom; r++) {
    for (const w of waves(r)) {
      const a = arcs[w.size]
      ctx.drawImage(a, Math.round(toX(w.x) - a.width * S / 2), Math.round(toY(w.worldY)), a.width * S, a.height * S)
    }
  }
  // obstáculos
  for (let row = Math.max(-4, Math.floor((top - 154) / 82)); ; row++) {
    const o = obstacle(row)
    const y = toY(o.worldY)
    if (y > 1440 + 30) break
    tile(ctx, o.tile, toX(o.x), y)
  }
  // la horda
  for (const m of horde(g)) tile(ctx, m.frame, m.x * UX, m.y * UY, m.flip)
  // esquiador
  if (g.mode === 'caught' || g.mode === 'over') {
    tile(ctx, catchFrame(g.catchTime), sx, sy)
  } else {
    const lift = Math.round(20 * Math.sin(Math.PI * g.jump / 0.62)) * S
    if (lift > 0) { ctx.fillStyle = '#bababa'; ctx.fillRect(Math.round(sx) - 8 * A, sy, 16 * A, 2 * A) }
    if (g.crash) art(ctx, skierSide, sx, sy, g.vx < 0, -1.35)
    else if (g.facing) art(ctx, skierSide, sx, sy - lift, g.facing < 0)
    else art(ctx, skierFront, sx, sy - lift)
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
    drawGame(ctx, g)
  }
  ctx.restore()
}
