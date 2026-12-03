// Primitivas de pixel art estilo Windows 98: todo se dibuja con rectángulos de 1px
// sobre un búfer a resolución "real" de 98 y luego se escala ×2 sin suavizado.
export const C = {
  face: '#c0c0c0', light: '#dfdfdf', hi: '#ffffff', shadow: '#808080', dark: '#000000',
  navy: '#000080', teal: '#008080', white: '#ffffff', black: '#000000'
}
const FONT = 'Tahoma, "MS Sans Serif", Geneva, Arial, sans-serif'

export function makeBuf(w, h) {
  const cv = document.createElement('canvas')
  cv.width = w; cv.height = h
  const c = cv.getContext('2d')
  c.imageSmoothingEnabled = false
  return c
}

export function R(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(x | 0, y | 0, w | 0, h | 0) }
export function px(c, x, y, col) { R(c, x, y, 1, 1, col) }

function edges(c, x, y, w, h, tl, br) {
  R(c, x, y, w - 1, 1, tl); R(c, x, y, 1, h - 1, tl)
  R(c, x, y + h - 1, w, 1, br); R(c, x + w - 1, y, 1, h, br)
}
export function raised(c, x, y, w, h, fill = C.face) {
  if (fill) R(c, x, y, w, h, fill)
  edges(c, x, y, w, h, C.light, C.dark); edges(c, x + 1, y + 1, w - 2, h - 2, C.hi, C.shadow)
}
export function button(c, x, y, w, h, pressed = false) {
  R(c, x, y, w, h, C.face)
  if (pressed) { edges(c, x, y, w, h, C.dark, C.hi); edges(c, x + 1, y + 1, w - 2, h - 2, C.shadow, C.light) }
  else { edges(c, x, y, w, h, C.hi, C.dark); edges(c, x + 1, y + 1, w - 2, h - 2, C.light, C.shadow) }
}
export function sunken(c, x, y, w, h, fill = C.white) {
  if (fill) R(c, x, y, w, h, fill)
  edges(c, x, y, w, h, C.shadow, C.hi); edges(c, x + 1, y + 1, w - 2, h - 2, C.dark, C.light)
}
export function thin(c, x, y, w, h, fill = null) { if (fill) R(c, x, y, w, h, fill); edges(c, x, y, w, h, C.shadow, C.hi) }

// Texto "bitmap": se rasteriza y se umbraliza el alfa para que no haya antialias.
const cache = new Map()
function hex(col) { const n = parseInt(col.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255] }
function glyph(s, col, bold, size, font) {
  const key = s + '|' + col + '|' + bold + '|' + size + '|' + font
  let t = cache.get(key)
  if (t) return t
  if (cache.size > 900) cache.clear()
  const f = (bold ? 'bold ' : '') + size + 'px ' + font
  const b = makeBuf(4, 4); b.font = f
  const w = Math.max(1, Math.ceil(b.measureText(s).width) + 2), h = size + 6
  const t2 = makeBuf(w, h)
  t2.font = f; t2.fillStyle = '#000'; t2.fillText(s, 1, size)
  const d = t2.getImageData(0, 0, w, h), [r, g, bl] = hex(col)
  for (let i = 0; i < d.data.length; i += 4) {
    const on = d.data[i + 3] > 100
    d.data[i] = r; d.data[i + 1] = g; d.data[i + 2] = bl; d.data[i + 3] = on ? 255 : 0
  }
  t2.putImageData(d, 0, 0)
  t = { cv: t2.canvas, w: w - 2, size }
  cache.set(key, t)
  return t
}
export function textW(s, { bold = false, size = 11, font = FONT } = {}) { return glyph(s, '#000000', bold, size, font).w }
export function txt(c, s, x, y, { col = '#000000', bold = false, size = 11, align = 'left', font = FONT } = {}) {
  const t = glyph(String(s), col, bold, size, font)
  const dx = align === 'center' ? x - (t.w >> 1) : align === 'right' ? x - t.w : x
  c.drawImage(t.cv, Math.round(dx) - 1, Math.round(y - t.size))
  return t.w
}

export function bmp(c, rows, x, y, pal, scale = 1, flip = false) {
  for (let j = 0; j < rows.length; j++) {
    const r = rows[j]
    for (let i = 0; i < r.length; i++) {
      const col = pal[r[i]]
      if (col) R(c, x + (flip ? r.length - 1 - i : i) * scale, y + j * scale, scale, scale, col)
    }
  }
}
export function disc(c, cx, cy, r, col) {
  for (let dy = -r; dy <= r; dy++) {
    const w = Math.floor(Math.sqrt(r * r - dy * dy) + 0.35)
    R(c, cx - w, cy + dy, w * 2 + 1, 1, col)
  }
}
export function ellipse(c, cx, cy, rx, ry, col) {
  for (let dy = -ry; dy <= ry; dy++) {
    const w = Math.floor(rx * Math.sqrt(1 - (dy * dy) / (ry * ry)) + 0.35)
    R(c, cx - w, cy + dy, w * 2 + 1, 1, col)
  }
}
export function ring(c, cx, cy, r, col) {
  let x = r, y = 0, e = 1 - r
  while (x >= y) {
    for (const [a, b] of [[x, y], [y, x], [-y, x], [-x, y], [-x, -y], [-y, -x], [y, -x], [x, -y]]) px(c, cx + a, cy + b, col)
    y++
    if (e < 0) e += 2 * y + 1
    else { x--; e += 2 * (y - x) + 1 }
  }
}
export function ln(c, x0, y0, x1, y1, col) {
  x0 |= 0; y0 |= 0; x1 |= 0; y1 |= 0
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1
  let e = dx + dy
  for (;;) {
    px(c, x0, y0, col)
    if (x0 === x1 && y0 === y1) break
    const e2 = 2 * e
    if (e2 >= dy) { e += dy; x0 += sx }
    if (e2 <= dx) { e += dx; y0 += sy }
  }
}
export function dotted(c, x, y, w, h, col) {
  for (let i = 0; i < w; i += 2) { px(c, x + i, y, col); px(c, x + i, y + h - 1, col) }
  for (let j = 0; j < h; j += 2) { px(c, x, y + j, col); px(c, x + w - 1, y + j, col) }
}

const GLYPHS = {
  c: ['xx....xx', '.xx..xx.', '..xxxx..', '...xx...', '..xxxx..', '.xx..xx.', 'xx....xx'],
  x: ['xxxxxxxxx', 'xxxxxxxxx', 'x.......x', 'x.......x', 'x.......x', 'x.......x', 'x.......x', 'x.......x', 'xxxxxxxxx'],
  h: ['.xxxx.', 'xx..xx', '....xx', '...xx.', '..xx..', '..xx..', '......', '..xx..']
}
export function capButton(c, x, y, kind) {
  button(c, x, y, 16, 14)
  if (kind === 'c') bmp(c, GLYPHS.c, x + 4, y + 3, { x: C.black })
  else if (kind === 'x') bmp(c, GLYPHS.x, x + 3, y + 2, { x: C.black })
  else if (kind === 'm') R(c, x + 4, y + 9, 6, 2, C.black)
  else if (kind === 'h') bmp(c, GLYPHS.h, x + 5, y + 3, { x: C.black })
}

// Ventana completa: marco, barra de título con degradado y botones.
export function win(c, x, y, w, h, title, { active = false, icon = null, btns = 'mxc' } = {}) {
  raised(c, x, y, w, h)
  const g = c.createLinearGradient(x + 3, 0, x + w - 3, 0)
  g.addColorStop(0, active ? '#000080' : '#808080'); g.addColorStop(1, active ? '#1084d0' : '#b5b5b5')
  c.fillStyle = g; c.fillRect(x + 3, y + 3, w - 6, 18)
  let bx = x + w - 5 - 16
  const right = []
  for (let i = btns.length - 1; i >= 0; i--) {
    right.push([bx, btns[i]])
    bx -= btns[i] === 'c' && i > 0 ? 18 : 16
  }
  c.save(); c.beginPath(); c.rect(x + 3, y + 3, bx + 14 - x, 18); c.clip()
  let tx = x + 5
  if (icon) { icon(c, x + 5, y + 4); tx += 19 }
  txt(c, title, tx, y + 16, { col: active ? '#ffffff' : '#d4d0c8', bold: true })
  c.restore()
  for (const [bx2, k] of right) capButton(c, bx2, y + 5, k)
}

export function menuBar(c, x, y, items) {
  let cx = x
  for (const it of items) {
    const w = txt(c, it, cx + 6, y + 13)
    const u = textW(it[0])
    R(c, cx + 6, y + 15, u, 1, C.black)
    cx += w + 12
  }
}

export function scrollV(c, x, y, h, thumbY = 0, thumbH = 40) {
  R(c, x, y, 16, h, '#e0e0e0')
  for (let j = 0; j < h; j++) for (let i = (j & 1); i < 16; i += 2) px(c, x + i, y + j, '#ffffff')
  button(c, x, y, 16, 16); bmp(c, ['...x...', '..xxx..', '.xxxxx.', 'xxxxxxx'], x + 4, y + 6, { x: C.black })
  button(c, x, y + h - 16, 16, 16); bmp(c, ['xxxxxxx', '.xxxxx.', '..xxx..', '...x...'], x + 4, y + h - 10, { x: C.black })
  button(c, x, y + 16 + thumbY, 16, thumbH)
}
export function scrollH(c, x, y, w, thumbX = 0, thumbW = 60) {
  R(c, x, y, w, 16, '#e0e0e0')
  for (let j = 0; j < 16; j++) for (let i = (j & 1); i < w; i += 2) px(c, x + i, y + j, '#ffffff')
  button(c, x, y, 16, 16); bmp(c, ['...x', '..xx', '.xxx', 'xxxx', '.xxx', '..xx', '...x'], x + 6, y + 4, { x: C.black })
  button(c, x + w - 16, y, 16, 16); bmp(c, ['x...', 'xx..', 'xxx.', 'xxxx', 'xxx.', 'xx..', 'x...'], x + w - 10, y + 4, { x: C.black })
  button(c, x + 16 + thumbX, y, thumbW, 16)
}
