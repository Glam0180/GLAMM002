const tau = Math.PI * 2

export function drawEyes(c, head, s, chew) {
  c.save()
  c.translate(head.x, head.y)
  c.rotate(head.feelers)
  c.scale(s.size / 100, s.size / 100)
  for (const side of [-1, 1]) {
    c.save()
    c.translate(28 - 4 * chew, side * 15)
    c.rotate(-head.feelers)
    for (const [x,y,r,ink] of [[0,0,6.4,'#050506'],[-2,-2.6,2.7,'white'],[2,1.6,1.1,'white']]) {
      c.beginPath()
      c.fillStyle = ink
      c.arc(x,y,r,0,tau)
      c.fill()
    }
    c.restore()
  }
  c.restore()
}

export function drawBug(c, points, t, s, chew) {
  const scale = s.size / 100
  const hue = s.color - 135
  const green = 'hsl(' + s.color + ' 52% 45%)'
  const lime = 'hsl(' + (68 + hue) + ' 72% 48%)'
  const blue = 'hsl(' + (204 + hue) + ' 65% 53%)'
  const pink = 'hsl(' + (335 + hue) + ' 98% 46%)'
  c.save()
  c.strokeStyle = '#000'
  c.lineWidth = 3 / scale
  c.lineJoin = 'round'

  function disc(x, y, radius, fill) {
    c.fillStyle = fill
    c.beginPath()
    c.arc(x, y, radius, 0, tau)
    c.fill()
    c.stroke()
  }

  // Stack the rings from tail to head so each new disc hides part of the last.
  for (let i = points.length - 1; i > 0; i--) {
    const { x, y, angle } = points[i]
    const gait = Math.sin(t - i * .88)
    const radius = (51 - 15 * (i / points.length) ** 3 + 2 * gait) * s.width / 100
    const color = i % 2 ? lime : green
    c.save()
    c.translate(x, y)
    c.rotate(angle)
    c.scale(scale, scale)
    for (const side of [-1, 1]) {
      disc(side * gait * 9, side * (radius + 1), 9, color)
    }
    disc(0, 0, radius, color)
    c.restore()
  }

  const head = points[0]
  c.save()
  c.translate(head.x, head.y)
  c.rotate(head.feelers)
  c.scale(scale, scale)
  for (const side of [-1, 1]) {
    c.save()
    c.rotate(side * (.63 + .045 * Math.sin(t / 3 + side)))
    c.fillStyle = blue
    c.beginPath()
    c.moveTo(32, -3)
    c.quadraticCurveTo(60, -2, 77, -17)
    c.arc(86, 0, 19, -2.06, 2.06)
    c.quadraticCurveTo(59, 2, 32, 3)
    c.closePath()
    c.fill()
    c.stroke()
    c.restore()
  }
  disc(0, 0, 46 - 5 * chew, pink)
  c.restore()
  c.restore()
}

