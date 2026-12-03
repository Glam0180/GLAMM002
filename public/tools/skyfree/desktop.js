// Escritorio Windows 98 propio: se dibuja a 540×720 "píxeles 98" y se escala ×2 sin suavizado.
import { makeBuf, R, px, raised, button, sunken, thin, win, txt, textW, bmp, disc, ring, ln, ellipse, dotted, menuBar, scrollV, scrollH, C } from './pixel.js'
import * as I from './icons.js'

// Icono de SkiFree en el escritorio (espacio 540×720) y su versión en px de lienzo.
const SKI = { x: 474, y: 84 }
export const ICON_DEV = [SKI.x * 2, SKI.y * 2, 64, 64]

let base, dyn, imgs, catImg, butImg

export function buildDesktop(images) {
  imgs = images
  base = makeBuf(540, 720)
  dyn = makeBuf(540, 720)
  catImg = dyn.createImageData(CAT_AREA[2], CAT_AREA[3])
  butImg = dyn.createImageData(BUT_AREA[2], BUT_AREA[3])
  paintBase(base)
}

export function drawDesktop(ctx, t) {
  dyn.drawImage(base.canvas, 0, 0)
  animate(dyn, t)
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(dyn.canvas, 0, 0, 1080, 1440)
}

/* ───────── geometría de las ventanas ───────── */
const PAINT = [56, 10, 300, 286]
const VIRUS = [170, 232, 252, 112]
const CATW = [6, 316, 160, 170]
const BUTW = [20, 498, 220, 186]
const EXTR = [246, 352, 290, 228]
const CAT_AREA = [CATW[0] + 6, CATW[1] + 25, CATW[2] - 12, CATW[3] - 31]
const BUT_AREA = [BUTW[0] + 6, BUTW[1] + 25, BUTW[2] - 12, 122]

function deskIcon(c, cx, y, draw, label, sel = false) {
  draw(c, cx - 16, y)
  const w = textW(label) + 4
  if (sel) { R(c, cx - (w >> 1), y + 35, w, 13, C.navy); dotted(c, cx - (w >> 1), y + 35, w, 13, '#ffff80') }
  txt(c, label, cx + 1, y + 45, { col: '#ffffff', align: 'center' })
}

function paintBase(c) {
  R(c, 0, 0, 540, 720, C.teal)

  // iconos del escritorio
  deskIcon(c, 27, 8, I.computer, 'Mi PC')
  deskIcon(c, 27, 70, I.recycle, 'Papelera')
  deskIcon(c, 27, 132, I.globe, 'Internet')
  deskIcon(c, 27, 194, (c, x, y) => I.folder(c, x, y), 'Mis docs')
  deskIcon(c, 27, 256, I.notepad, 'Notas')
  deskIcon(c, 490, 8, I.cd, 'Música')
  deskIcon(c, SKI.x + 16, SKI.y, (c, x, y) => I.skifree(c, x, y, imgs.skifree), 'SkiFree', true)
  deskIcon(c, 490, 160, I.mine, 'Buscaminas')
  deskIcon(c, 490, 236, (c, x, y) => I.folder(c, x, y, '#ffb000'), 'Fotos 98')
  deskIcon(c, 300, 600, I.notepad, 'LEEME.txt')
  deskIcon(c, 384, 600, I.virus, 'NO_ABRIR.exe')
  deskIcon(c, 470, 600, I.computer, 'Panel')

  paint(c)
  extractor(c)
  catWin(c)
  butWin(c)
  virusWin(c)
  taskbar(c)
}

/* ───────── Paint ───────── */
function toolGlyph(c, i, x, y) {
  const k = C.black
  switch (i) {
    case 0: for (let j = 0; j < 12; j += 2) { px(c, x + 2 + j, y + 2 + (j % 4), k); px(c, x + 12, y + 3 + j, k); px(c, x + 2 + j, y + 13 - (j % 3), k) } break
    case 1: dotted(c, x + 2, y + 3, 13, 11, k); break
    case 2: for (let j = 0; j < 6; j++) { R(c, x + 4 + j, y + 9 - j, 7, 1, j < 2 ? '#ffd0e0' : '#ffffff'); px(c, x + 4 + j, y + 9 - j, k); px(c, x + 10 + j, y + 9 - j, k) } R(c, x + 4, y + 10, 7, 1, k); break
    case 3: R(c, x + 4, y + 5, 8, 8, k); R(c, x + 5, y + 6, 6, 6, '#c0c0c0'); R(c, x + 12, y + 7, 2, 6, '#0000ff'); ln(c, x + 6, y + 2, x + 10, y + 5, k); break
    case 4: ln(c, x + 3, y + 13, x + 11, y + 5, k); R(c, x + 11, y + 2, 4, 4, k); R(c, x + 3, y + 12, 2, 2, '#0000ff'); break
    case 5: ring(c, x + 7, y + 7, 4, k); ln(c, x + 10, y + 10, x + 14, y + 14, k); ln(c, x + 11, y + 10, x + 14, y + 13, k); break
    case 6: ln(c, x + 3, y + 14, x + 13, y + 4, k); ln(c, x + 4, y + 14, x + 14, y + 4, '#e0c000'); ln(c, x + 4, y + 15, x + 14, y + 5, k); R(c, x + 2, y + 14, 2, 2, k); break
    case 7: ln(c, x + 7, y + 9, x + 13, y + 3, '#804000'); R(c, x + 3, y + 9, 5, 5, k); R(c, x + 3, y + 13, 2, 2, '#0000ff'); break
    case 8: R(c, x + 6, y + 6, 6, 9, k); R(c, x + 7, y + 7, 4, 7, '#c0c0c0'); R(c, x + 8, y + 3, 2, 3, k); for (let j = 0; j < 5; j++) px(c, x + 2 + (j * 3) % 4, y + 2 + j * 2, '#0000ff'); break
    case 9: txt(c, 'A', x + 4, y + 13, { bold: true, size: 13, font: 'Times New Roman, serif' }); break
    case 10: ln(c, x + 2, y + 13, x + 13, y + 2, k); break
    case 11: ln(c, x + 3, y + 13, x + 6, y + 6, k); ln(c, x + 6, y + 6, x + 10, y + 9, k); ln(c, x + 10, y + 9, x + 12, y + 2, k); break
    case 12: R(c, x + 2, y + 4, 12, 1, k); R(c, x + 2, y + 12, 12, 1, k); R(c, x + 2, y + 4, 1, 9, k); R(c, x + 13, y + 4, 1, 9, k); break
    case 13: ln(c, x + 2, y + 13, x + 6, y + 3, k); ln(c, x + 6, y + 3, x + 13, y + 6, k); ln(c, x + 13, y + 6, x + 10, y + 13, k); ln(c, x + 10, y + 13, x + 2, y + 13, k); break
    case 14: { for (let a = 0; a < 64; a++) { const t = a / 64 * Math.PI * 2; px(c, x + 8 + Math.round(Math.cos(t) * 6), y + 8 + Math.round(Math.sin(t) * 4), k) } break }
    case 15: R(c, x + 4, y + 4, 8, 1, k); R(c, x + 4, y + 12, 8, 1, k); R(c, x + 2, y + 6, 1, 5, k); R(c, x + 13, y + 6, 1, 5, k); px(c, x + 3, y + 5, k); px(c, x + 12, y + 5, k); px(c, x + 3, y + 11, k); px(c, x + 12, y + 11, k); break
  }
}
const HEART = ['.rr...rr.', 'rrrr.rrrr', 'rrrrrrrrr', 'rrrrrrrrr', '.rrrrrrr.', '..rrrrr..', '...rrr...', '....r....']
function paint(c) {
  const [x, y, w, h] = PAINT
  win(c, x, y, w, h, 'untitled - Paint', { icon: I.paint16 })
  menuBar(c, x + 2, y + 22, ['File', 'Edit', 'View', 'Image', 'Options', 'Help'])
  R(c, x + 3, y + 40, w - 6, 1, C.shadow); R(c, x + 3, y + 41, w - 6, 1, C.hi)
  for (let i = 0; i < 16; i++) {
    const bx = x + 5 + (i % 2) * 24, by = y + 44 + Math.floor(i / 2) * 23
    button(c, bx, by, 23, 22, i === 6)
    if (i === 6) for (let j = 0; j < 20; j++) for (let k = (j & 1); k < 21; k += 2) px(c, bx + 1 + k, by + 1 + j, '#ffffff')
    toolGlyph(c, i, bx + 3, by + 3)
  }
  // área de trabajo
  const ax = x + 55, ay = y + 42, aw = w - 59, ah = h - 42 - 62
  sunken(c, ax, ay, aw, ah, C.shadow)
  const cx = ax + 5, cy = ay + 5, cw = aw - 30, ch = ah - 30
  R(c, cx, cy, cw, ch, '#ffffff')
  R(c, cx + cw, cy + ch, 3, 3, C.navy); R(c, cx + cw, cy + (ch >> 1), 3, 3, C.navy); R(c, cx + (cw >> 1), cy + ch, 3, 3, C.navy)
  // dibujo a lápiz
  bmp(c, HEART, cx + 18, cy + 18, { r: '#ff0000' }, 2)
  let lx = cx + 60, ly = cy + 40
  for (let i = 0; i < 90; i++) { const nx = cx + 60 + i * 1.4, ny = cy + 40 + Math.round(Math.sin(i / 7) * 10); ln(c, lx, ly, nx, ny, '#000000'); lx = nx; ly = ny }
  ring(c, cx + 150, cy + 105, 18, '#0000ff'); ring(c, cx + 150, cy + 105, 17, '#0000ff')
  txt(c, 'GLAM 98', cx + 22, cy + 118, { col: '#008000', bold: true, size: 14 })
  scrollV(c, ax + aw - 18, ay + 2, ah - 20, 0, 60)
  scrollH(c, ax + 2, ay + ah - 18, aw - 20, 0, 90)
  R(c, ax + aw - 18, ay + ah - 18, 16, 16, C.face)
  // paleta
  const py = y + h - 58
  thin(c, x + 5, py + 2, 30, 30, C.face)
  R(c, x + 16, py + 14, 13, 13, '#ffffff'); R(c, x + 16, py + 14, 13, 1, C.black); R(c, x + 16, py + 14, 1, 13, C.black)
  R(c, x + 9, py + 7, 13, 13, C.black); R(c, x + 10, py + 8, 11, 11, '#000000')
  const pal = ['#000000', '#808080', '#800000', '#808000', '#008000', '#008080', '#000080', '#800080', '#808040', '#004040', '#0080ff', '#004080', '#4000ff', '#804000',
    '#ffffff', '#c0c0c0', '#ff0000', '#ffff00', '#00ff00', '#00ffff', '#0000ff', '#ff00ff', '#ffff80', '#00ff80', '#80ffff', '#8080ff', '#ff0080', '#ff8040']
  pal.forEach((col, i) => { const sx = x + 38 + (i % 14) * 16, sy = py + 2 + Math.floor(i / 14) * 16; sunken(c, sx, sy, 16, 16, col) })
  // barra de estado
  const sy = y + h - 22
  thin(c, x + 4, sy, w - 74, 18); txt(c, 'For Help, click Help Topics on the Help Menu.', x + 8, sy + 13)
  thin(c, x + w - 68, sy, 30, 18); thin(c, x + w - 36, sy, 30, 18)
  for (let i = 0; i < 3; i++) ln(c, x + w - 9 - i * 4, sy + 16, x + w - 7, sy + 14 - i * 4, C.shadow)
}

/* ───────── Icon Extractor ───────── */
function extractor(c) {
  const [x, y, w, h] = EXTR
  win(c, x, y, w, h, 'ToolBar.icl - Icon Extractor', { icon: I.extract16 })
  menuBar(c, x + 2, y + 22, ['File', 'Edit', 'View', 'Recent', 'Favorites', 'Help'])
  R(c, x + 3, y + 40, w - 6, 1, C.shadow); R(c, x + 3, y + 41, w - 6, 1, C.hi)
  const tools = [
    (c, a, b) => { R(c, a + 3, b + 6, 13, 9, C.black); R(c, a + 4, b + 7, 11, 7, '#ffd800'); R(c, a + 4, b + 5, 5, 2, '#ffd800') },
    (c, a, b) => { R(c, a + 4, b + 4, 12, 12, '#2040a0'); R(c, a + 6, b + 4, 8, 4, '#c0c0c0'); R(c, a + 6, b + 10, 8, 6, '#ffffff') },
    (c, a, b) => { R(c, a + 4, b + 4, 9, 11, C.black); R(c, a + 5, b + 5, 7, 9, '#ffffff'); R(c, a + 8, b + 7, 9, 10, C.black); R(c, a + 9, b + 8, 7, 8, '#ffffff') },
    (c, a, b) => { R(c, a + 4, b + 5, 12, 10, C.black); R(c, a + 5, b + 6, 10, 8, '#ffd800') },
    (c, a, b) => { R(c, a + 4, b + 4, 6, 6, '#ff0000'); R(c, a + 10, b + 4, 6, 6, '#00c000'); R(c, a + 4, b + 10, 6, 6, '#0000ff'); R(c, a + 10, b + 10, 6, 6, '#ffd800') },
    (c, a, b) => { for (let i = 0; i < 5; i++) R(c, a + 5 + i, b + 10 - i, 1, 1 + i * 2, C.black); R(c, a + 10, b + 8, 5, 5, C.black) },
    (c, a, b) => { for (let i = 0; i < 5; i++) R(c, a + 14 - i, b + 10 - i, 1, 1 + i * 2, C.black); R(c, a + 5, b + 8, 5, 5, C.black) },
    (c, a, b) => { R(c, a + 4, b + 4, 5, 4, '#ffd800'); R(c, a + 11, b + 10, 5, 4, '#ffd800'); R(c, a + 11, b + 4, 5, 4, '#00ffff'); ln(c, a + 6, b + 8, a + 6, b + 12, C.black); ln(c, a + 6, b + 12, a + 11, b + 12, C.black) },
    (c, a, b) => { R(c, a + 4, b + 9, 12, 2, C.black); R(c, a + 13, b + 6, 2, 8, C.black); R(c, a + 4, b + 8, 3, 4, '#808080') },
    (c, a, b) => { ln(c, a + 4, b + 15, a + 13, b + 6, '#804000'); R(c, a + 12, b + 3, 4, 4, '#ffd800') },
    (c, a, b) => { R(c, a + 4, b + 3, 11, 14, '#800080'); R(c, a + 6, b + 5, 7, 10, '#ffd800') },
    (c, a, b) => txt(c, '?', a + 6, b + 15, { bold: true, size: 13 })
  ]
  tools.forEach((f, i) => { const bx = x + 6 + i * 23 + (i > 3 ? 6 : 0) + (i > 6 ? 6 : 0); button(c, bx, y + 44, 22, 22); f(c, bx + 1, y + 45) })
  // cuadrícula de iconos
  const gx = x + 4, gy = y + 70, gw = w - 8, gh = h - 70 - 24
  sunken(c, gx, gy, gw, gh, C.face)
  scrollV(c, gx + gw - 18, gy + 2, gh - 4, 0, 34)
  const cols = 7, cw = 37, rh = 42
  I.EXTRACT.slice(0, 21).forEach((fn, i) => {
    const ix = gx + 8 + (i % cols) * cw, iy = gy + 6 + Math.floor(i / cols) * rh
    fn(c, ix, iy)
    if (i === 16) { R(c, ix - 3, iy - 3, 38, 1, '#ffff40'); R(c, ix - 3, iy + 34, 38, 1, '#ffff40'); R(c, ix - 3, iy - 3, 1, 38, '#ffff40'); R(c, ix + 34, iy - 3, 1, 38, '#ffff40') }
  })
  const sy = y + h - 22
  thin(c, x + 4, sy, 170, 18); txt(c, 'File contains 220 icon resources', x + 8, sy + 13)
  thin(c, x + 177, sy, w - 181, 18); txt(c, 'Icon #19 selected', x + 183, sy + 13)
}

/* ───────── Gatito (moiré arcoíris) ───────── */
const CAT = [
  '...................KK..',
  '..................KKK..',
  '.K.....K..........KK...',
  '.KK...KK.........KK....',
  '.KKKKKKK.........KK....',
  'KKKKKKKKK.......KK.....',
  'KKPKKKPKK.......KK.....',
  'KKKKKKKKK......KK......',
  '.KKKKKKK......KK.......',
  '..KKKKK......KK........',
  '.KKKKKKK....KKK........',
  'KKKKKKKKKK.KKK.........',
  'KK.KKKKKKKKKK..........',
  'K..KKKKKKKKK...........',
  'K...KKKKKKKK...........',
  '....KKKKKKKK...........',
  '...KKKKKKKKK...........',
  '...KKKK..KKKK..........',
  '..KKK......KKK.........',
  '.KKK........KKK........',
  'KKK..........KK........',
  'KK...........KKK.......'
]
function catWin(c) {
  const [x, y, w, h] = CATW
  win(c, x, y, w, h, 'gatito.gif', { icon: I.cat16 })
  sunken(c, x + 4, y + 23, w - 8, h - 27, C.black)
}
function hsl(h) { // tono 0..1 → rgb saturado
  const r = Math.abs(h * 6 - 3) - 1, g = 2 - Math.abs(h * 6 - 2), b = 2 - Math.abs(h * 6 - 4)
  return [Math.max(0, Math.min(1, r)), Math.max(0, Math.min(1, g)), Math.max(0, Math.min(1, b))]
}
function drawCat(c, t) {
  const [ax, ay, aw, ah] = CAT_AREA, d = catImg.data
  for (let y = 0; y < ah; y++) for (let x = 0; x < aw; x++) {
    const hue = (((x - y * 0.7) * 0.045 + t * 0.35) % 1 + 1) % 1
    const band = 0.72 + 0.28 * Math.sin((x + y) * 1.9)
    const [r, g, b] = hsl(hue), m = (x + y) % 3, i = (y * aw + x) * 4
    d[i] = 255 * (0.35 + 0.65 * r) * band * (m === 0 ? 1 : 0.62)
    d[i + 1] = 255 * (0.35 + 0.65 * g) * band * (m === 1 ? 1 : 0.62)
    d[i + 2] = 255 * (0.35 + 0.65 * b) * band * (m === 2 ? 1 : 0.62)
    d[i + 3] = 255
  }
  c.putImageData(catImg, ax, ay)
  const beat = Math.floor(t * 4), hop = Math.round(Math.abs(Math.sin(t * Math.PI * 2)) * 6)
  const sc = 4, cw = CAT[0].length * sc
  bmp(c, CAT, ax + ((aw - cw) >> 1), ay + ah - CAT.length * sc - 8 - hop, { K: '#050505', P: '#ff6af0' }, sc, beat % 2 === 1)
  // cursor encima, como en la foto
  bmp(c, ['K.......', 'KK......', 'KWK.....', 'KWWK....', 'KWWWK...', 'KWWWWK..', 'KWWKKK..', 'KK.KWK..', 'K...KWK.', '....KK..'],
    ax + aw - 22, ay + ah - 16, { K: '#000000', W: '#ffffff' })
}

/* ───────── BUT.avi ───────── */
function butWin(c) {
  const [x, y, w, h] = BUTW
  win(c, x, y, w, h, 'BUT.avi - Media Player', { icon: I.media16 })
  sunken(c, x + 4, y + 23, w - 8, 126, C.black)
  const by = y + 154
  ;[['p', 0], ['s', 1], ['b', 2], ['f', 3]].forEach(([k, i]) => {
    const bx = x + 6 + i * 23
    button(c, bx, by, 22, 20, k === 'p')
    if (k === 'p') bmp(c, ['x...', 'xx..', 'xxx.', 'xxxx', 'xxx.', 'xx..', 'x...'], bx + 9, by + 6, { x: C.black })
    if (k === 's') R(c, bx + 7, by + 6, 8, 8, C.black)
    if (k === 'b') { R(c, bx + 6, by + 6, 2, 8, C.black); bmp(c, ['...x', '..xx', '.xxx', 'xxxx', '.xxx', '..xx', '...x'], bx + 9, by + 6, { x: C.black }) }
    if (k === 'f') { bmp(c, ['x...', 'xx..', 'xxx.', 'xxxx', 'xxx.', 'xx..', 'x...'], bx + 7, by + 6, { x: C.black }); R(c, bx + 12, by + 6, 2, 8, C.black) }
  })
  sunken(c, x + 102, by + 8, w - 110, 4, '#ffffff')
}
function drawBut(c, t) {
  const [ax, ay, aw, ah] = BUT_AREA, d = butImg.data
  for (let y = 0; y < ah; y++) {
    const scan = y % 2 ? 0.78 : 1, fall = 1 - Math.max(0, (y - ah * 0.55) / ah) * 0.9
    for (let x = 0; x < aw; x++) {
      const [r, g, b] = hsl((((x / aw) * 0.95 - t * 0.06) % 1 + 1) % 1)
      const wob = 0.9 + 0.1 * Math.sin(y * 0.3 + t * 9)
      const i = (y * aw + x) * 4
      d[i] = 255 * r * scan * fall * wob; d[i + 1] = 255 * g * scan * fall * wob; d[i + 2] = 255 * b * scan * fall * wob; d[i + 3] = 255
    }
  }
  c.putImageData(butImg, ax, ay)
  c.save(); c.beginPath(); c.rect(ax, ay, aw, ah); c.clip()
  const span = aw + 90, p = (t * 38) % span
  for (const [ox, oy] of [[p - 60, 52], [p - 60 - span / 2, 92], [p - 60 + span / 2, 92]]) {
    const xx = ax + Math.round(ox), yy = ay + oy
    txt(c, 'BUT', xx - 2, yy, { col: '#ff4040', bold: true, size: 20, font: 'Arial Black, Arial, sans-serif' })
    txt(c, 'BUT', xx + 2, yy, { col: '#40ffff', bold: true, size: 20, font: 'Arial Black, Arial, sans-serif' })
    txt(c, 'BUT', xx, yy, { col: '#f4f4ff', bold: true, size: 20, font: 'Arial Black, Arial, sans-serif' })
  }
  c.restore()
  const [x, y, w] = BUTW
  R(c, x + 104, y + 154 + 10, w - 114, 1, '#ffffff')
  button(c, x + 102 + Math.round(((t * 0.08) % 1) * (w - 122)), y + 154 + 2, 10, 16)
}

/* ───────── Virus Alert ───────── */
function virusWin(c) {
  const [x, y, w, h] = VIRUS
  win(c, x, y, w, h, 'Virus Alert!', { active: true, btns: 'hc' })
  I.virus(c, x + 14, y + 30)
  txt(c, 'Downloading Virus...', x + 66, y + 46)
  sunken(c, x + 62, y + 56, 176, 18, '#ffffff')
  button(c, x + 66, y + 82, 74, 23); R(c, x + 65, y + 81, 76, 1, C.black); R(c, x + 65, y + 105, 76, 1, C.black); R(c, x + 65, y + 81, 1, 25, C.black); R(c, x + 141, y + 81, 1, 25, C.black)
  txt(c, 'OK', x + 103, y + 98, { align: 'center' }); dotted(c, x + 70, y + 86, 66, 15, C.black)
  button(c, x + 150, y + 82, 74, 23); txt(c, 'Cancel', x + 187, y + 98, { align: 'center' })
}
function drawVirus(c, t) {
  const [x, y] = VIRUS
  const w = Math.floor(((t % 7) / 7) * 170)
  R(c, x + 65, y + 59, w, 12, C.navy)
}

/* ───────── Barra de tareas ───────── */
const TRAY = [444, 695, 94, 22]
function taskbar(c) {
  R(c, 0, 692, 540, 28, C.face); R(c, 0, 692, 540, 1, C.light); R(c, 0, 693, 540, 1, C.hi)
  button(c, 2, 695, 56, 22)
  I.flag(c, 7, 701)
  txt(c, 'Start', 19, 711, { bold: true })
  R(c, 61, 696, 1, 20, C.shadow); R(c, 62, 696, 1, 20, C.hi)
  ;[I.paint16, I.media16, I.extract16].forEach((f, i) => f(c, 67 + i * 19, 698))
  R(c, 125, 696, 1, 20, C.shadow); R(c, 126, 696, 1, 20, C.hi)
  const tasks = [[I.paint16, 'untitled - Paint'], [I.extract16, 'Icon Extractor'], [I.media16, 'BUT.avi'], [I.cat16, 'gatito.gif'], [null, 'Virus Alert!']]
  tasks.forEach(([ic, label], i) => {
    const bx = 130 + i * 62, active = i === 4
    button(c, bx, 695, 60, 22, active)
    if (active) for (let j = 2; j < 20; j++) for (let k = 2 + (j & 1); k < 58; k += 2) px(c, bx + k, 695 + j, '#ffffff')
    c.save(); c.beginPath(); c.rect(bx + 3, 697, 54, 18); c.clip()
    if (ic) ic(c, bx + 4, 698)
    txt(c, label, bx + (ic ? 22 : 6), 711, { bold: active })
    c.restore()
  })
  thin(c, ...TRAY, C.face)
  bmp(c, ['....k...', '...kk...', 'kkkwk.k.', 'kwwwk..k', 'kwwwk..k', 'kkkwk.k.', '...kk...', '....k...'], TRAY[0] + 6, 702, { k: C.black, w: '#ffff80' })
}
function drawClock(c) {
  const d = new Date(), h = d.getHours(), m = String(d.getMinutes()).padStart(2, '0')
  R(c, TRAY[0] + 20, TRAY[1] + 2, TRAY[2] - 22, TRAY[3] - 4, C.face)
  txt(c, ((h + 11) % 12 + 1) + ':' + m + (h < 12 ? ' AM' : ' PM'), TRAY[0] + TRAY[2] - 6, TRAY[1] + 16, { align: 'right' })
}

function animate(c, t) {
  drawCat(c, t)
  drawBut(c, t)
  drawVirus(c, t)
  drawClock(c)
}
