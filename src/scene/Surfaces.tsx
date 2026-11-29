import { useEffect, useMemo } from 'react'
import { CanvasTexture, SRGBColorSpace } from 'three'

type Paint = (context: CanvasRenderingContext2D, width: number, height: number) => void

export function useSurface(width: number, height: number, paint: Paint) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    paint(canvas.getContext('2d')!, width, height)
    const map = new CanvasTexture(canvas)
    map.colorSpace = SRGBColorSpace
    map.anisotropy = 4
    return map
  }, [width, height, paint])
  useEffect(() => () => texture.dispose(), [texture])
  return texture
}

function noise(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

export const paintOak: Paint = (ctx, w, h) => {
  const random = noise(296)
  const base = ctx.createLinearGradient(0, 0, 0, h)
  base.addColorStop(0, '#b47e4c')
  base.addColorStop(.53, '#92603b')
  base.addColorStop(1, '#a56a43')
  ctx.fillStyle = base
  ctx.fillRect(0, 0, w, h)
  for (let i = 0; i < 950; i++) {
    const x = random() * w, y = random() * h, length = 10 + random() * 280
    ctx.fillStyle = i % 2 ? '#edbf8924' : '#48291924'
    ctx.fillRect(x, y, length, .5 + random() * 1.2)
  }
}

export const paintFabric: Paint = (ctx, w, h) => {
  const random = noise(84)
  ctx.fillStyle = '#a8afac'
  ctx.fillRect(0, 0, w, h)
  for (let x = 0; x < w; x += 2) {
    ctx.fillStyle = x % 4 === 0 ? '#ffffff25' : '#141c2230'
    ctx.fillRect(x, 0, 1, h)
  }
  for (let y = 0; y < h; y += 2) {
    ctx.fillStyle = y % 4 === 0 ? '#13272322' : '#ffffff36'
    ctx.fillRect(0, y, w, 1)
  }
  for (let i = 0; i < 8000; i++) {
    ctx.fillStyle = i % 2 ? '#18232233' : '#ffffff37'
    ctx.fillRect(random() * w, random() * h, random() * 3, .6)
  }
}

export const paintMarble: Paint = (ctx, w, h) => {
  const random = noise(4)
  ctx.fillStyle = '#e9e0cf'
  ctx.fillRect(0, 0, w, h)
  for (let i = 0; i < 40; i++) {
    const y = random() * h
    ctx.beginPath()
    ctx.moveTo(-30, y)
    ctx.bezierCurveTo(w * .28, y - random() * 62, w * .70, y + random() * 94, w + 20, y - h * .24)
    ctx.strokeStyle = i % 2 ? '#91816c41' : '#b6a58b69'
    ctx.lineWidth = .3 + random() * 2.2
    ctx.stroke()
  }
}

export const paintMark: Paint = (ctx, w, h) => {
  const blue = ctx.createLinearGradient(0, 0, w, h)
  blue.addColorStop(0, '#c0fff3')
  blue.addColorStop(.45, '#60dbd6')
  blue.addColorStop(.7, '#2796a5')
  blue.addColorStop(1, '#a2fcf0')
  ctx.fillStyle = blue
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `italic 950 ${h * .85}px system-ui`
  ctx.fillText('S', w * .47, h * .53)
}

export const paintSkyline: Paint = (ctx, w, h) => {
  const random = noise(4390)
  const sky = ctx.createLinearGradient(0, 0, 0, h)
  sky.addColorStop(0, '#4f86d0')
  sky.addColorStop(.66, '#9cc3ec')
  sky.addColorStop(1, '#f3d9c4')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, w, h)
  for (let i = 0; i < 13; i++) {
    const x = random() * w, y = 24 + random() * 120
    const cloud = ctx.createRadialGradient(x, y, 0, x, y, 27 + random() * 85)
    cloud.addColorStop(0, '#ffffff99')
    cloud.addColorStop(1, '#ffffff00')
    ctx.fillStyle = cloud
    ctx.fillRect(x - 130, y - 130, 260, 260)
  }
  for (let layer = 0; layer < 3; layer++) {
    let x = -18 + layer * 21
    while (x < w) {
      const width = 18 + random() * (layer === 2 ? 82 : 60)
      const height = 40 + random() ** .80 * (layer === 2 ? 360 : 220)
      const base = h * (.68 + layer * .078)
      const y = base - height
      const face = ctx.createLinearGradient(x, y, x, base)
      face.addColorStop(0, ['#c4d3e6', '#93a9c4', '#6c8099'][layer])
      face.addColorStop(1, ['#d3deec', '#a6b7cc', '#7a8ca3'][layer])
      ctx.fillStyle = face
      ctx.fillRect(x, y, width, height)
      ctx.fillStyle = ['#aebfd6', '#7d93b0', '#55677e'][layer]
      ctx.fillRect(x + width * .79, y + width * .075, width * .21, height)
      ctx.fillStyle = ['#eef3fa', '#c9d6e6', '#a8b8cc'][layer]
      ctx.fillRect(x, y, width * .79, 3)
      if (layer && random() < .42) ctx.fillRect(x + width * .16, y - 8, width * .47, 8)
      if (layer > 0) for (let row = y + 10; row < base - 5; row += 13) {
        ctx.fillStyle = '#ffe9c855'
        ctx.fillRect(x + 3, row + 7, width * .77, 1)
        for (let column = x + 4; column < x + width * .76 - 2; column += 8) {
          ctx.fillStyle = random() > .55 ? '#ffe6bfb0' : '#4a3b3179'
          ctx.fillRect(column, row, 4, 6)
        }
      }
      x += width + 6 + random() * 18
    }
  }

  const hills = ctx.createLinearGradient(0, h * .77, 0, h)
  hills.addColorStop(0, '#92b5ae')
  hills.addColorStop(1, '#567c4e')
  ctx.fillStyle = hills
  ctx.beginPath()
  ctx.moveTo(0, h)
  for (let x = 0; x <= w; x += 8) {
    ctx.lineTo(x, h * (.80 + Math.sin(x / 149) * .018 + Math.sin(x / 61) * .009))
  }
  ctx.lineTo(w, h)
  ctx.fill()
  for (let i = 0; i < 410; i++) {
    const x = random() * w
    const y = h * (.791 + (i / 410) ** 1.48 * .238)
    const size = 5 + random() * (i / 11 + 7)
    const canopy = ctx.createRadialGradient(x - size * .29, y - size * .43, 1, x, y, size)
    canopy.addColorStop(0, ['#a9bd79', '#86ab6c', '#a1b88a'][i % 3])
    canopy.addColorStop(.58, ['#69945c', '#5a895a', '#79a36b'][i % 3])
    canopy.addColorStop(1, ['#44734c', '#3c694a', '#4a7952'][i % 3])
    ctx.fillStyle = canopy
    ctx.beginPath()
    ctx.ellipse(x, y, size * (1 + random() * .37), size * (.68 + random() * .30), 0, 0, Math.PI * 2)
    ctx.fill()
  }
}
