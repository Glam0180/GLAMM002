import { SKIER_Y, OPEN_TIME, obstacle, catchFrame } from './game.js'

const images = {}
const SLOPE_ZOOM = 2
export async function loadDesktop() {
  await Promise.all(['desktop', 'skifree', 'window', 'sprites'].map(async name => {
    const img = new Image()
    img.src = new URL(name + '.png', import.meta.url)
    await img.decode()
    images[name] = img
  }))
}

export function bounds(g) {
  return g.inset ? [16, 33, 368, 468] : [0, 0, 400, 534]
}

function sprite(c, tile, x, y, flip = false, angle = 0) {
  c.save()
  c.translate(Math.round(x), Math.round(y))
  c.rotate(angle)
  if (flip) c.scale(-1, 1)
  c.drawImage(images.sprites, tile % 8 * 50, Math.floor(tile / 8) * 55, 50, 55, -25, -55, 50, 55)
  c.restore()
}

function drawGame(c, g) {
  c.drawImage(images.window, 0, 0)
  c.save()
  c.beginPath()
  c.rect(4, 23, 391, 507)
  c.clip()
  // Zoom around the skier's boots so the pointer still targets the same screen X.
  c.translate(g.x, SKIER_Y)
  c.scale(SLOPE_ZOOM, SLOPE_ZOOM)
  c.translate(-g.x, -SKIER_Y)
  const first = Math.max(-4, Math.floor((g.distance - SKIER_Y - 154) / 82))
  for (let row = first; ; row++) {
    const o = obstacle(row)
    const y = SKIER_Y + o.worldY - g.distance
    if (y > 580) break
    sprite(c, o.tile, o.x, y)
  }
  if (g.mode === 'caught' || g.mode === 'over') {
    sprite(c, catchFrame(g.catchTime), g.x, SKIER_Y)
  } else {
    if (g.distance >= 800) {
      const beat = Math.floor(g.elapsed * 7)
      sprite(c, 6 + beat % 6, g.monsterX, g.monsterY - beat % 2 * 2, beat % 2 === 0)
    }
    const lift = Math.round(22 * Math.sin(Math.PI * g.jump / 0.72))
    if (lift > 0) {
      c.fillStyle = '#bababa'
      c.fillRect(Math.round(g.x) - 6, SKIER_Y, 14, 2)
    }
    if (g.crash) {
      sprite(c, 13, g.x, SKIER_Y, g.vx < 0, -1.3)
    } else {
      // Lean into the turn while keeping the frontal skiing pose.
      sprite(c, 20, g.x, SKIER_Y - lift, false, g.vx / 1100)
    }
  }
  c.restore()
  c.fillStyle = '#000'
  c.fillRect(256, 23, 140, 52)
  c.fillStyle = '#fff'
  c.fillRect(257, 24, 138, 50)
  c.fillStyle = '#000'
  c.font = 'bold 12px monospace'
  const hundredths = Math.floor(g.elapsed * 100)
  const pad = v => String(v).padStart(2, '0')
  const clock = Math.floor(hundredths / 6000) + ':' + pad(Math.floor(hundredths / 100) % 60) + '.' + pad(hundredths % 100)
  for (const [i, line] of [['Time:', clock], ['Dist:', Math.floor(g.distance / 8) + 'm'], ['Speed:', Math.round(g.speed / 8) + 'm/s'], ['Style:', g.style]].entries()) {
    c.textAlign = 'left'
    c.fillText(line[0], 259, 35 + i * 12)
    c.textAlign = 'right'
    c.fillText(line[1], 392, 35 + i * 12)
  }
  if (g.mode === 'over') {
    c.fillStyle = '#fff5a3'
    c.fillRect(125, 271, 150, 21)
    c.strokeStyle = '#111'
    c.strokeRect(125.5, 271.5, 149, 20)
    c.textAlign = 'center'
    c.fillStyle = '#000'
    c.fillText('F2 · Jugar de nuevo', 200, 286)
  }
}

export function render(ctx, g) {
  ctx.save()
  ctx.scale(ctx.canvas.width / 400, ctx.canvas.height / 534)
  ctx.imageSmoothingEnabled = false
  if (g.mode === 'desktop' || g.mode === 'opening' || g.inset) {
    ctx.drawImage(images.desktop, 0, 0, 400, 534)
    ctx.drawImage(images.skifree, 436 * 400/540, 159 * 534/720, 60 * 400/540, 60 * 534/720)
  }
  if (g.mode === 'opening') {
    const t = Math.min(1, Math.floor(10 * g.opening / OPEN_TIME) / 9)
    ctx.strokeStyle = '#fff'
    ctx.globalCompositeOperation = 'difference'
    ctx.lineWidth = 2
    ctx.strokeRect(324 * (1-t) + 1, 119 * (1-t) + 1, 43 + 354*t, 43 + 487*t)
  } else if (g.mode !== 'desktop') {
    const [x, y, w, h] = bounds(g)
    ctx.translate(x, y)
    ctx.scale(w/400, h/534)
    drawGame(ctx, g)
  }
  ctx.restore()
}
