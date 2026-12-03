// Iconos 32×32 (y algunos 16×16) dibujados píxel a píxel.
import { R, px, bmp, disc, ring, ln, ellipse, txt, C } from './pixel.js'

const K = C.black, W = C.white

export function computer(c, x, y) {
  R(c, x + 4, y + 1, 24, 20, K); R(c, x + 5, y + 2, 22, 18, C.face)
  R(c, x + 5, y + 2, 22, 1, W); R(c, x + 5, y + 2, 1, 18, W)
  R(c, x + 7, y + 4, 18, 13, K); R(c, x + 8, y + 5, 16, 11, C.teal); R(c, x + 9, y + 6, 6, 1, '#5fd7d7'); R(c, x + 9, y + 7, 3, 1, '#5fd7d7')
  R(c, x + 11, y + 21, 10, 2, C.shadow)
  R(c, x + 2, y + 23, 28, 7, K); R(c, x + 3, y + 24, 26, 5, C.face); R(c, x + 3, y + 24, 26, 1, W)
  R(c, x + 21, y + 26, 5, 1, '#00a000'); R(c, x + 5, y + 26, 10, 1, C.shadow)
}
export function recycle(c, x, y) {
  R(c, x + 6, y + 3, 20, 4, K); R(c, x + 7, y + 4, 18, 2, '#e8e8e8')
  for (let i = 0; i < 23; i++) {
    const s = Math.floor(i / 9)
    R(c, x + 8 + s, y + 7 + i, 16 - s * 2, 1, K)
    R(c, x + 9 + s, y + 7 + i, 14 - s * 2, 1, i % 4 === 0 ? '#ffffff' : '#c8c8c8')
  }
  for (let k = 0; k < 3; k++) R(c, x + 12 + k * 4, y + 9, 1, 18, C.shadow)
  bmp(c, ['..gg..', '.g..g.', 'g....g', '.g..g.', '..gg..'], x + 13, y + 14, { g: '#008000' })
}
export function globe(c, x, y) {
  disc(c, x + 16, y + 16, 13, K); disc(c, x + 16, y + 16, 12, '#1a5fd0')
  disc(c, x + 11, y + 11, 4, '#1fa83a'); disc(c, x + 20, y + 20, 5, '#1fa83a'); disc(c, x + 19, y + 8, 2, '#1fa83a'); disc(c, x + 9, y + 21, 2, '#1fa83a')
  R(c, x + 9, y + 7, 3, 1, '#9cd2ff'); R(c, x + 8, y + 8, 1, 2, '#9cd2ff')
  bmp(c, ['.wwww.', 'w....w', 'wwwww.', 'w.....', '.wwww.'], x + 22, y + 22, { w: '#ffd800' }, 1)
}
export function folder(c, x, y, col = '#ffd800') {
  R(c, x + 2, y + 7, 13, 4, K); R(c, x + 3, y + 8, 11, 3, col)
  R(c, x + 2, y + 10, 28, 18, K); R(c, x + 3, y + 11, 26, 16, col)
  R(c, x + 3, y + 11, 26, 1, '#fff8b0'); R(c, x + 3, y + 26, 26, 1, '#a08000')
}
export function mine(c, x, y) {
  R(c, x + 2, y + 2, 28, 28, C.face); R(c, x + 2, y + 2, 28, 1, W); R(c, x + 2, y + 2, 1, 28, W); R(c, x + 2, y + 29, 28, 1, C.shadow); R(c, x + 29, y + 2, 1, 28, C.shadow)
  ln(c, x + 16, y + 5, x + 16, y + 27, K); ln(c, x + 5, y + 16, x + 27, y + 16, K)
  ln(c, x + 9, y + 9, x + 23, y + 23, K); ln(c, x + 23, y + 9, x + 9, y + 23, K)
  disc(c, x + 16, y + 16, 7, K); R(c, x + 13, y + 13, 3, 3, W)
}
export function notepad(c, x, y) {
  R(c, x + 7, y + 3, 19, 27, K); R(c, x + 8, y + 4, 17, 25, W)
  for (let i = 0; i < 5; i++) R(c, x + 10, y + 10 + i * 4, 13, 1, '#0000a0')
  for (let k = 0; k < 6; k++) R(c, x + 9 + k * 3, y + 1, 1, 5, K)
}
export function cd(c, x, y) {
  disc(c, x + 16, y + 16, 13, K); disc(c, x + 16, y + 16, 12, '#d8d8d8')
  for (const [r, col] of [[10, '#ff9ad5'], [9, '#9ae7ff'], [8, '#fff59a']]) ring(c, x + 16, y + 16, r, col)
  disc(c, x + 16, y + 16, 4, C.shadow); disc(c, x + 16, y + 16, 2, C.teal)
}
const SKI = [
  '......rr......',
  '.....rrrr.....',
  '......ss......',
  '....bbbbbb....',
  '...b.bbbb.b...',
  '..k..bbbb..k..',
  '.k...gggg...k.',
  'k....g..g....k',
  '.....g..g.....',
  '....kk..kk....',
  'kkkkkk..kkkkkk'
]
export function skifree(c, x, y, img) {
  if (img) { c.drawImage(img, x, y, 32, 32); return }
  R(c, x + 2, y + 2, 28, 28, W); bmp(c, SKI, x + 2, y + 6, { r: '#e00000', s: '#f0c090', b: '#1040d0', g: '#00a000', k: K }, 2)
}
export function virus(c, x, y) {
  R(c, x + 1, y + 1, 24, 19, K); R(c, x + 2, y + 2, 22, 17, W); R(c, x + 2, y + 2, 22, 4, C.navy)
  R(c, x + 4, y + 9, 8, 1, C.shadow); R(c, x + 4, y + 12, 12, 1, C.shadow)
  R(c, x + 13, y + 13, 15, 3, '#804000'); R(c, x + 13, y + 29, 15, 3, '#804000')
  for (let i = 0; i < 6; i++) {
    R(c, x + 15 + i, y + 16 + i, 11 - i * 2, 1, i < 2 ? '#e8e8ff' : '#c00000')
    R(c, x + 15 + i, y + 28 - i, 11 - i * 2, 1, i < 4 ? '#c00000' : '#e8e8ff')
    px(c, x + 14 + i, y + 16 + i, K); px(c, x + 26 - i, y + 16 + i, K)
    px(c, x + 14 + i, y + 28 - i, K); px(c, x + 26 - i, y + 28 - i, K)
  }
}
export function paint16(c, x, y) {
  R(c, x + 1, y + 2, 13, 11, K); R(c, x + 2, y + 3, 11, 9, W)
  R(c, x + 3, y + 4, 3, 3, '#ff0000'); R(c, x + 7, y + 4, 3, 3, '#0000ff'); R(c, x + 3, y + 8, 3, 3, '#ffff00'); R(c, x + 7, y + 8, 3, 3, '#00a000')
  ln(c, x + 15, y, x + 9, y + 9, '#804000'); ln(c, x + 15, y + 1, x + 10, y + 9, '#c08040')
}
export function extract16(c, x, y) {
  disc(c, x + 7, y + 8, 6, '#ff8000'); R(c, x + 4, y + 6, 2, 2, K); R(c, x + 9, y + 6, 2, 2, K); R(c, x + 4, y + 11, 7, 1, K)
  R(c, x + 3, y + 1, 2, 3, '#ff8000'); R(c, x + 10, y + 1, 2, 3, '#ff8000')
}
export function cat16(c, x, y) {
  R(c, x + 1, y + 1, 14, 14, '#ff00ff'); R(c, x + 2, y + 2, 12, 12, '#00ffff'); disc(c, x + 8, y + 9, 4, K); R(c, x + 4, y + 3, 2, 3, K); R(c, x + 10, y + 3, 2, 3, K)
}
export function media16(c, x, y) {
  R(c, x + 1, y + 2, 14, 12, K); R(c, x + 2, y + 3, 12, 10, '#404040')
  for (let i = 0; i < 4; i++) R(c, x + 6 + i, y + 5 + i, 1, 7 - i * 2, '#00ff00')
}
export function flag(c, x, y, s = 1) {
  bmp(c, [
    'rrrr.gggg',
    'rrrr.gggg',
    'rrrr.gggg',
    '.........',
    'bbbb.yyyy',
    'bbbb.yyyy',
    'bbbb.yyyy'
  ], x, y, { r: '#ff2020', g: '#20c020', b: '#2040ff', y: '#ffd800' }, s)
}

/* ───────── iconos del Icon Extractor ───────── */
function moon(c, x, y) {
  R(c, x + 2, y + 2, 28, 28, '#000030'); R(c, x + 2, y + 22, 28, 8, '#103070'); ellipse(c, x + 10, y + 26, 10, 4, '#1850a0')
  disc(c, x + 20, y + 11, 6, '#ffffff'); disc(c, x + 23, y + 9, 5, '#000030')
  px(c, x + 6, y + 6, W); px(c, x + 11, y + 12, W); px(c, x + 27, y + 18, W)
}
function tree(c, x, y) {
  folder(c, x - 6, y - 6); ln(c, x + 8, y + 22, x + 8, y + 28, K); ln(c, x + 8, y + 28, x + 16, y + 28, K)
  R(c, x + 16, y + 23, 12, 8, K); R(c, x + 17, y + 24, 10, 6, '#ffd800')
  R(c, x + 18, y + 3, 12, 10, K); R(c, x + 19, y + 4, 10, 8, '#00ffff'); R(c, x + 22, y + 13, 4, 2, K)
}
function eye(c, x, y) {
  ellipse(c, x + 16, y + 16, 14, 8, K); ellipse(c, x + 16, y + 16, 13, 7, W)
  disc(c, x + 16, y + 16, 6, '#2060c0'); disc(c, x + 16, y + 16, 3, K); R(c, x + 13, y + 13, 2, 2, W)
  for (let i = 0; i < 5; i++) ln(c, x + 6 + i * 5, y + 7, x + 5 + i * 5, y + 4, K)
}
function network(c, x, y) {
  R(c, x + 1, y + 3, 14, 11, K); R(c, x + 2, y + 4, 12, 9, '#00a0a0'); R(c, x + 4, y + 14, 8, 2, C.shadow)
  R(c, x + 17, y + 13, 14, 11, K); R(c, x + 18, y + 14, 12, 9, '#00a0a0'); R(c, x + 20, y + 24, 8, 2, C.shadow)
  ln(c, x + 8, y + 17, x + 8, y + 29, K); ln(c, x + 8, y + 29, x + 24, y + 29, K); ln(c, x + 24, y + 29, x + 24, y + 27, K)
}
function colors(c, x, y) {
  R(c, x + 2, y + 2, 28, 28, K); R(c, x + 3, y + 3, 13, 13, '#ff0000'); R(c, x + 16, y + 3, 13, 13, '#00c000')
  R(c, x + 3, y + 16, 13, 13, '#0040ff'); R(c, x + 16, y + 16, 13, 13, '#ffe000')
}
function fax(c, x, y) {
  R(c, x + 3, y + 12, 26, 16, K); R(c, x + 4, y + 13, 24, 14, '#d0d0d0'); R(c, x + 8, y + 4, 14, 10, K); R(c, x + 9, y + 5, 12, 9, W)
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) R(c, x + 17 + i * 3, y + 17 + j * 3, 2, 2, '#404040')
  R(c, x + 6, y + 16, 8, 8, '#606060')
}
function camera(c, x, y) {
  R(c, x + 2, y + 9, 28, 18, K); R(c, x + 3, y + 10, 26, 16, '#404040'); R(c, x + 6, y + 6, 7, 4, K); R(c, x + 23, y + 7, 5, 3, '#c0c0c0')
  disc(c, x + 16, y + 18, 7, '#c0c0c0'); disc(c, x + 16, y + 18, 5, K); disc(c, x + 16, y + 18, 3, '#3060a0'); px(c, x + 15, y + 16, W)
}
function news(c, x, y) {
  R(c, x + 4, y + 3, 24, 26, K); R(c, x + 5, y + 4, 22, 24, W); R(c, x + 7, y + 6, 18, 3, K)
  R(c, x + 7, y + 11, 8, 7, '#808080')
  for (let i = 0; i < 4; i++) R(c, x + 17, y + 11 + i * 2, 8, 1, '#606060')
  for (let i = 0; i < 4; i++) R(c, x + 7, y + 20 + i * 2, 18, 1, '#606060')
}
function calc(c, x, y) {
  R(c, x + 6, y + 2, 20, 28, K); R(c, x + 7, y + 3, 18, 26, '#a0a0a0'); R(c, x + 9, y + 5, 14, 5, '#90c090')
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) R(c, x + 9 + i * 4, y + 13 + j * 4, 3, 3, j === 3 && i === 3 ? '#e00000' : '#303030')
}
function ruler(c, x, y) {
  R(c, x + 13, y + 1, 6, 30, K); R(c, x + 1, y + 13, 30, 6, K); R(c, x + 14, y + 2, 4, 28, '#ffe000'); R(c, x + 2, y + 14, 28, 4, '#ffe000')
  for (let i = 0; i < 7; i++) { R(c, x + 3 + i * 4, y + 14, 1, 2, K); R(c, x + 14, y + 3 + i * 4, 2, 1, K) }
}
function clock(c, x, y) {
  disc(c, x + 16, y + 16, 14, K); disc(c, x + 16, y + 16, 12, W)
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; px(c, x + 16 + Math.round(Math.cos(a) * 10), y + 16 + Math.round(Math.sin(a) * 10), K) }
  ln(c, x + 16, y + 16, x + 16, y + 7, K); ln(c, x + 16, y + 16, x + 22, y + 19, K); R(c, x + 15, y + 15, 3, 3, '#c00000')
}
function watch(c, x, y) {
  R(c, x + 11, y + 1, 10, 30, '#404040'); disc(c, x + 16, y + 16, 9, K); disc(c, x + 16, y + 16, 8, '#c0c0c0'); disc(c, x + 16, y + 16, 6, W)
  ln(c, x + 16, y + 16, x + 16, y + 11, K); ln(c, x + 16, y + 16, x + 19, y + 18, K)
}
function stopwatch(c, x, y) {
  R(c, x + 14, y + 1, 5, 4, K); disc(c, x + 16, y + 18, 12, K); disc(c, x + 16, y + 18, 10, W); ring(c, x + 16, y + 18, 8, '#c0c0c0')
  ln(c, x + 16, y + 18, x + 21, y + 11, '#c00000'); R(c, x + 15, y + 17, 3, 3, K)
}
function detective(c, x, y) {
  ellipse(c, x + 16, y + 10, 13, 3, '#30304a'); R(c, x + 9, y + 2, 14, 8, '#30304a'); R(c, x + 9, y + 7, 14, 2, '#800000')
  disc(c, x + 16, y + 18, 7, '#f0c090'); R(c, x + 11, y + 16, 4, 2, K); R(c, x + 18, y + 16, 4, 2, K)
  R(c, x + 6, y + 25, 20, 7, '#606080'); R(c, x + 14, y + 25, 4, 7, '#c0c0c0')
}
function wizard(c, x, y) {
  for (let i = 0; i < 12; i++) R(c, x + 16 - Math.floor(i / 2), y + 1 + i, 1 + Math.floor(i / 2) * 2, 1, '#2030c0')
  R(c, x + 8, y + 13, 16, 2, '#2030c0'); px(c, x + 15, y + 6, '#ffff00'); px(c, x + 17, y + 9, '#ffff00')
  disc(c, x + 16, y + 17, 3, '#f0c090')
  for (let i = 0; i < 11; i++) R(c, x + 13 - Math.floor(i / 2), y + 20 + i, 7 + Math.floor(i / 2) * 2, 1, '#2030c0')
  ln(c, x + 24, y + 14, x + 28, y + 30, '#804000'); px(c, x + 24, y + 13, '#ffff00'); px(c, x + 23, y + 14, '#ffff00'); px(c, x + 25, y + 14, '#ffff00')
  R(c, x + 14, y + 20, 5, 6, W)
}
function notebook(c, x, y) {
  R(c, x + 5, y + 2, 22, 28, K)
  for (let j = 0; j < 26; j++) for (let i = 0; i < 20; i++) if (((i * 7 + j * 3) ^ (i * j)) % 5 < 2) px(c, x + 6 + i, y + 3 + j, W)
  R(c, x + 9, y + 9, 14, 8, W); R(c, x + 10, y + 12, 12, 1, K)
}
function toolbox(c, x, y) {
  R(c, x + 3, y + 12, 26, 16, K); R(c, x + 4, y + 13, 24, 14, '#d02020'); R(c, x + 4, y + 13, 24, 2, '#ff6060')
  R(c, x + 11, y + 7, 10, 6, K); R(c, x + 12, y + 8, 8, 4, '#d02020'); R(c, x + 14, y + 10, 4, 3, K)
  ln(c, x + 20, y + 3, x + 26, y + 12, '#c0c0c0'); R(c, x + 4, y + 20, 24, 1, '#800000')
}
function dos(c, x, y) {
  computer(c, x, y); R(c, x + 8, y + 5, 16, 11, K); txt(c, 'MS', x + 10, y + 11, { col: '#ffffff', size: 7 }); R(c, x + 10, y + 13, 8, 1, '#c0c0c0')
}
function redcross(c, x, y) { R(c, x + 11, y + 2, 10, 28, '#e00000'); R(c, x + 2, y + 11, 28, 10, '#e00000'); R(c, x + 12, y + 3, 3, 26, '#ff6060') }
function nobug(c, x, y) {
  disc(c, x + 16, y + 16, 14, '#e00000'); disc(c, x + 16, y + 16, 11, W)
  ellipse(c, x + 16, y + 17, 4, 6, K); disc(c, x + 16, y + 10, 2, K)
  for (let i = 0; i < 3; i++) { ln(c, x + 12, y + 14 + i * 3, x + 8, y + 12 + i * 4, K); ln(c, x + 20, y + 14 + i * 3, x + 24, y + 12 + i * 4, K) }
  for (let i = -1; i <= 1; i++) ln(c, x + 7 + i, y + 7, x + 25 + i, y + 25, '#e00000')
}
function person(c, x, y) {
  disc(c, x + 16, y + 11, 7, '#f0c090'); R(c, x + 9, y + 4, 14, 4, '#6a3a10'); ring(c, x + 16, y + 11, 9, '#404040'); R(c, x + 23, y + 13, 4, 2, '#404040')
  R(c, x + 6, y + 20, 20, 11, '#2060c0'); R(c, x + 14, y + 20, 4, 5, W)
}
function winflag(c, x, y) { flag(c, x + 3, y + 6, 3); R(c, x + 2, y + 2, 1, 28, '#606060') }
function key(c, x, y) {
  ring(c, x + 9, y + 9, 6, '#c09000'); ring(c, x + 9, y + 9, 5, '#ffd000'); ln(c, x + 13, y + 13, x + 27, y + 27, '#c09000'); ln(c, x + 14, y + 13, x + 28, y + 27, '#ffd000')
  R(c, x + 21, y + 24, 3, 2, '#c09000'); R(c, x + 24, y + 27, 3, 2, '#c09000')
}
function floppy(c, x, y) {
  R(c, x + 3, y + 3, 26, 26, K); R(c, x + 4, y + 4, 24, 24, '#2040a0'); R(c, x + 9, y + 4, 14, 9, '#c0c0c0'); R(c, x + 18, y + 5, 3, 7, '#2040a0')
  R(c, x + 7, y + 17, 18, 11, W); R(c, x + 9, y + 20, 14, 1, '#808080'); R(c, x + 9, y + 23, 10, 1, '#808080')
}
function plane(c, x, y) {
  R(c, x + 4, y + 15, 24, 3, W); R(c, x + 4, y + 18, 24, 1, '#808080')
  for (let i = 0; i < 10; i++) R(c, x + 12 + Math.floor(i / 2), y + 5 + i, 3, 1, W)
  for (let i = 0; i < 9; i++) R(c, x + 12 + Math.floor(i / 2), y + 26 - i, 3, 1, W)
  R(c, x + 3, y + 12, 2, 4, W); R(c, x + 27, y + 15, 2, 3, '#808080'); px(c, x + 25, y + 16, '#2040ff')
}
function wheel(c, x, y) {
  R(c, x + 2, y + 2, 28, 28, '#1040c0'); disc(c, x + 15, y + 7, 2, W); R(c, x + 13, y + 10, 4, 8, W); R(c, x + 13, y + 17, 9, 3, W); R(c, x + 20, y + 17, 3, 9, W)
  ring(c, x + 13, y + 21, 7, W)
}
export const EXTRACT = [moon, computer, tree, folder, eye, network, colors,
  fax, camera, news, calc, ruler, clock, watch,
  stopwatch, detective, wizard, notebook, toolbox, dos, redcross,
  nobug, person, winflag, key, floppy, plane, wheel]
