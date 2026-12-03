export const STEP = 1 / 60
export const OPEN_TIME = 0.48
export const SKIER_Y = 255
const catchTiming = [0.2, 0.4, 0.6, 0.8, 1, 2, 2.2, 2.4, 2.6, 2.8, 3, 3.2, 4.2]
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))

export function newGame(mode = 'desktop') {
  return { mode, elapsed: 0, opening: 0, x: 200, vx: 0, distance: 0, speed: 0,
    crash: 0, jump: 0, style: 0, monsterX: 200, monsterY: -60, catchTime: 0,
    lastHit: -1, inset: false, facing: 0 }
}

// Each row has a stable position so the video and the live run share one slope.
export function obstacle(row) {
  let hash = Math.imul(row + 1, 2654435761) >>> 0
  hash = Math.imul(hash ^ (hash >>> 16), 2246822519) >>> 0
  const kinds = [14, 15, 16, 14, 17, 19, 18, 14]
  return { x: 24 + hash % 350, worldY: 154 + row * 82,
    tile: kinds[((hash >>> 12) + row + 8) % kinds.length] }
}

export function catchFrame(time) {
  const index = catchTiming.findIndex(end => time < end)
  return index < 0 ? 12 : index
}

export function advance(g, input) {
  if (g.mode === 'opening') {
    g.opening += STEP
    if (g.opening >= OPEN_TIME) g.mode = 'skiing'
    return
  }
  if (g.mode === 'caught') {
    g.catchTime += STEP
    if (g.catchTime >= 4.2) g.mode = 'over'
    return
  }
  if (g.mode !== 'skiing') return
  g.elapsed += STEP
  g.crash = Math.max(0, g.crash - STEP)
  g.jump = Math.max(0, g.jump - STEP)
  if (input.jump && !g.crash && !g.jump) g.jump = 0.72
  const steer = input.axis || (input.target == null ? 0 : clamp((input.target - g.x) / 28, -1, 1))
  g.vx += ((g.crash ? 0 : steer * 180) - g.vx) * 0.15
  const nextX = clamp(g.x + g.vx * STEP, 18, 381)
  const lateralSpeed = (nextX - g.x) / STEP
  // Separate thresholds keep small corrections from flickering between poses.
  if (Math.abs(lateralSpeed) > 80) g.facing = Math.sign(lateralSpeed)
  else if (Math.abs(lateralSpeed) < 40) g.facing = 0
  g.x = nextX
  const desiredSpeed = g.crash ? 0 : (160 + input.throttle * 64)
  g.speed += (desiredSpeed - g.speed) * 0.07
  g.distance += g.speed * STEP
  const row = Math.round((g.distance - 154) / 82)
  if (row >= 0 && row !== g.lastHit) {
    const o = obstacle(row)
    if (Math.abs(g.distance - o.worldY) < 7 && Math.abs(g.x - o.x) < 13) {
      g.lastHit = row
      if (g.jump > 0.1 || o.tile === 18) {
        g.style += 10
        if (o.tile === 18) g.jump = 0.72
      } else if (o.tile !== 19) g.crash = 0.85
    }
  }
  if (g.distance >= 800) {
    g.monsterX += clamp(g.x - g.monsterX, -130 * STEP, 130 * STEP)
    g.monsterY = Math.min(SKIER_Y, g.monsterY + (g.crash ? 120 : 38 - 14 * input.throttle) * STEP)
    if (Math.hypot(g.x - g.monsterX, SKIER_Y - g.monsterY) < 12 && !g.jump) {
      g.mode = 'caught'
      g.speed = 0
    }
  }
}
