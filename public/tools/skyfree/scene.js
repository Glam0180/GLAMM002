const desktop = new Image()
const skier = new Image()
const width = 540
const height = 720

export async function loadDesktop() {
  desktop.src = new URL('./desktop.png', import.meta.url)
  skier.src = new URL('./skifree.png', import.meta.url)
  await Promise.all([desktop.decode(), skier.decode()])
}

// Each row is a row of pixels in the classic arrow cursor.
const cursor = [
  'X', 'XX', 'X.X', 'X..X', 'X...X', 'X....X', 'X.....X',
  'X......X', 'X.......X', 'X........X', 'X.....XXXXX',
  'X..X..X', 'X.X.X..X', 'XX..X..X', 'X....X..X', '.....XX',
]
const arrow = document.createElement('canvas')
arrow.width = 11
arrow.height = cursor.length
const brush = arrow.getContext('2d')
cursor.forEach((row, y) => {
  for (let x = 0; x < row.length; x++) {
    if (row[x] === '.') {
      // Only pixels inside the outer edge of the arrow have white fill.
      if (x < row.indexOf('X') || x > row.lastIndexOf('X')) continue
    }
    brush.fillStyle = row[x] === 'X' ? '#000' : '#fff'
    brush.fillRect(x, y, 1, 1)
  }
})

export function render(ctx, phase, settings) {
  ctx.save()
  ctx.scale(ctx.canvas.width / width, ctx.canvas.height / height)
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(desktop, 0, 0)
  ctx.drawImage(skier, 436, 159, 60, 60)
  // Periodic movement slows as the pointer reaches the game icon.
  for (let i = settings.trail; i >= 0; i--) {
    const angle = (phase - i * 0.007) * 2 * Math.PI
    const t = (1 - Math.cos(angle)) / 2
    const x = Math.round(152 + 330 * t)
    const y = Math.round(551 - 341 * t - 18 * Math.sin(angle))
    ctx.globalAlpha = i === 0 ? 1 : 0.65 * (1 - i / (settings.trail + 1))
    ctx.drawImage(arrow, x, y)
  }
  ctx.restore()
}
