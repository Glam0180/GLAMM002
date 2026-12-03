export const STEP = 1 / 60
export const JUMP = 0.62
export const OPEN_TIME = 0.42
export const SKIER_Y = 372
const catchTiming = [0.2, 0.4, 0.6, 0.8, 1, 2, 2.2, 2.4, 2.6, 2.8, 3, 3.2, 4.2]
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
export const hash = n => {
  let h = Math.imul(n + 1, 2654435761) >>> 0
  h = Math.imul(h ^ (h >>> 16), 2246822519) >>> 0
  return (h ^ (h >>> 13)) >>> 0
}

export function newGame(mode = 'desktop') {
  return { mode, elapsed: 0, opening: 0, x: 200, vx: 0, distance: 0, speed: 0,
    crash: 0, jump: 0, style: 0, catchTime: 0, lastHit: -1, inset: false, facing: 0, trick: 0, jumpLen: JUMP, feast: 0 }
}

// Cada fila tiene una posición estable: el video y la partida en vivo comparten la pista.
export function obstacle(row) {
  const h = hash(row)
  const kinds = [14, 15, 16, 14, 17, 19, 18, 14]
  return { x: 24 + h % 350, worldY: 154 + row * 82, tile: kinds[((h >>> 12) + row + 8) % kinds.length] }
}

// Onditas de nieve: decoración sin colisión, también estable por fila.
export const WAVE_GAP = 20
export function waves(row) {
  const h = hash(row * 7 + 3), out = []
  const n = 3 + h % 3
  for (let k = 0; k < n; k++) {
    const hk = hash(row * 31 + k * 977)
    out.push({ x: 8 + hk % 390, worldY: row * WAVE_GAP + (hk >>> 9) % 14, size: (hk >>> 5) % 3 })
  }
  return out
}

export function catchFrame(time) {
  const index = catchTiming.findIndex(end => time < end)
  return index < 0 ? 12 : index
}

/* ─────────── La horda ───────────
   Dos filas llenan la parte de arriba entrando en orden, se sostienen un rato
   y luego empiezan a llegar más y más. Nunca alcanzan al esquiador. */
const COLS = 8, GAP = 46, LEFT = 200 - GAP * (COLS - 1) / 2
const ROWS_Y = [96, 140, 184, 228, 266]
const FILL_Y = [118, 162, 206, 247]
export const HORDE_START = 0.55, HORDE_STEP = 0.17, HORDE_HOLD = 8.5
const SLOTS = []
;(() => {
  let t = HORDE_START
  for (const r of [0, 1]) for (let k = 0; k < COLS; k++) {
    const col = r % 2 ? COLS - 1 - k : k
    SLOTS.push({ x: LEFT + col * GAP + (r ? 11 : -11), y: ROWS_Y[r], t })
    t += HORDE_STEP
  }
  const extra = []
  for (const r of [2, 3, 4]) for (let k = 0; k < COLS; k++) {
    const col = r % 2 ? COLS - 1 - k : k
    extra.push({ x: LEFT + col * GAP + (r % 2 ? 11 : -11), y: ROWS_Y[r] })
  }
  const fill = []
  FILL_Y.forEach((y, r) => { for (let k = 0; k < COLS - 1; k++) fill.push({ x: LEFT + GAP / 2 + k * GAP, y, o: hash(r * 50 + k) }) })
  fill.sort((a, b) => a.o - b.o)
  t = HORDE_HOLD
  ;[...extra, ...fill].forEach((s, j) => { SLOTS.push({ x: s.x, y: s.y, t }); t += Math.max(0.07, 0.42 * Math.pow(0.92, j)) })
})()

const MONSTERS = [['m_run1', 'm_run2'], ['m_walk1', 'm_walk2'], ['m_wave', 'm_roar']]
export function hordeCount(t) { let n = 0; for (const s of SLOTS) if (t >= s.t) n++; return n }
export function horde(g) {
  const t = g.elapsed, out = []
  const follow = (g.x - 200) * 0.22
  const lunge = g.crash > 0 ? 14 * Math.min(1, g.crash * 3) : 0
  SLOTS.forEach((s, i) => {
    const age = t - s.t
    if (age < 0) return
    const p = Math.min(1, age / 0.45), e = 1 - Math.pow(1 - p, 3)
    const run = t * 12 + i * 2.3
    const bob = Math.abs(Math.sin(run * 0.5)) * 3
    const sway = Math.sin(t * 2.3 + i * 1.7) * 5
    const surge = Math.sin(t * 0.9 + i * 0.6) * 5
    const startX = s.x + (s.x - 200) * 0.35
    out.push({
      x: startX + (s.x - startX) * e + (sway + follow) * e,
      y: -20 + (s.y + 20) * e + (surge - bob + lunge) * e,
      idx: i,
      name: MONSTERS[i % 3][Math.floor(run / 2) % 2],
      flip: (i * 7 + 3) % 5 < 2
    })
  })
  return out.sort((a, b) => a.y - b.y)
}

export function advance(g, input) {
  if (g.mode === 'opening') {
    g.opening += STEP
    if (g.opening >= OPEN_TIME) g.mode = 'skiing'
    return
  }
  if (g.mode === 'feast') { g.feast += STEP; g.elapsed += STEP; return }
  if (g.mode !== 'skiing') return
  if (input.auto) { const a = autopilot(g); input = { ...input, axis: 0, target: a.target, jump: input.jump || a.jump } }
  g.elapsed += STEP
  g.crash = Math.max(0, g.crash - STEP)
  g.jump = Math.max(0, g.jump - STEP)
  if (input.jump && !g.crash && !g.jump) { g.jump = g.jumpLen = JUMP; g.trick = (g.trick + 1) % 4 }
  const steer = input.axis || (input.target == null ? 0 : clamp((input.target - g.x) / 24, -1, 1))
  g.vx += ((g.crash ? 0 : steer * 250) - g.vx) * 0.2
  const nextX = clamp(g.x + g.vx * STEP, 18, 381)
  const lateralSpeed = (nextX - g.x) / STEP
  // Umbrales separados para que las correcciones pequeñas no parpadeen entre poses.
  if (Math.abs(lateralSpeed) > 90) g.facing = Math.sign(lateralSpeed)
  else if (Math.abs(lateralSpeed) < 45) g.facing = 0
  g.x = nextX
  const desiredSpeed = g.crash ? 0 : (300 + input.throttle * 110)
  g.speed += (desiredSpeed - g.speed) * (g.speed < desiredSpeed ? 0.035 : 0.09)
  g.distance += g.speed * STEP
  const row = Math.round((g.distance - 154) / 82)
  if (row >= 0 && row !== g.lastHit) {
    const o = obstacle(row)
    if (Math.abs(g.distance - o.worldY) < 8 && Math.abs(g.x - o.x) < 13) {
      g.lastHit = row
      if (g.jump > 0.1 || o.tile === 18) {
        g.style += 10
        if (o.tile === 18) { g.jump = g.jumpLen = JUMP * 1.4; g.trick = (g.trick + 1) % 4 }
      } else if (o.tile !== 19) g.crash = 0.8
    }
  }
}

/* ─────────── Piloto automático ───────────
   Zigzag suave, esquiva lo que choca, busca las rampas y salta los montículos. */
export function autopilot(g) {
  const t = g.elapsed
  let want = 200 + Math.sin(t * 0.83) * 115 + Math.sin(t * 2.1 + 1) * 35
  let jump = false
  const row0 = Math.max(0, Math.round((g.distance - 154) / 82) - 1)
  for (let r = row0; r < row0 + 4; r++) {
    const o = obstacle(r), dy = o.worldY - g.distance
    if (dy < -8 || dy > 170) continue
    if (o.tile === 19) { if (dy > 0 && dy < 12 && Math.abs(g.x - o.x) < 22) jump = true; continue }
    if (o.tile === 18) { if (dy < 130) want = o.x; continue }
    const dx = want - o.x
    if (Math.abs(dx) < 32) want = o.x + (dx >= 0 ? 36 : -36)
    if (want < 28 || want > 372) want = o.x + (dx >= 0 ? -36 : 36)
    if (dy > 0 && dy < 18 && Math.abs(g.x - o.x) < 16) jump = true
  }
  return { target: clamp(want, 28, 372), jump }
}

/* ─────────── Triple clic: la horda lo alcanza ─────────── */
export const FEAST_GRAB = 0.8, FEAST_BURST = 1.0
export function startFeast(g) {
  if (g.mode !== 'skiing') return false
  g.mode = 'feast'; g.feast = 0; g.speed = 0; g.jump = 0; g.crash = 0; g.vx = 0
  return true
}
