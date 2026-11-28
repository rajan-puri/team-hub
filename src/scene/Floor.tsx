import { useEffect, useMemo } from 'react'
import { Line, MeshReflectorMaterial } from '@react-three/drei'
import { CanvasTexture, CatmullRomCurve3, SRGBColorSpace, Vector3 } from 'three'
import { room } from './layout'

const guide = new CatmullRomCurve3([
  new Vector3(.22, .009, 6.15), new Vector3(-.73, .009, 2.9),
  new Vector3(-1.72, .009, .5), new Vector3(-1.65, .009, -1.4),
  new Vector3(-.05, .009, -2.9),
]).getPoints(64)

function woodTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 640
  const context = canvas.getContext('2d')!
  let seed = 82
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (let row = 0; row < 32; row++) {
    const y = row * 20
    const offset = row % 3 * 93
    for (let x = -offset; x < 1024; x += 302) {
      const light = 42 + random() * 12
      context.fillStyle = `hsl(${23 + random() * 7} 31% ${light}%)`
      context.fillRect(x, y, 302, 20)
      context.fillStyle = '#472a1c55'
      context.fillRect(x, y, 302, 1)
      context.fillRect(x, y, 1, 20)
      for (let grain = 0; grain < 24; grain++) {
        context.fillStyle = grain % 2 ? '#f9ca8f12' : '#37231a18'
        context.fillRect(x + random() * 242, y + 2 + random() * 17, random() * 58, .65)
      }
    }
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

export function Floor() {
  const texture = useMemo(woodTexture, [])
  useEffect(() => () => texture.dispose(), [texture])
  return <>
    <mesh position={[0, 0, -.15]} rotation-x={-Math.PI / 2}>
      <planeGeometry args={[room.width, room.depth]} />
      <MeshReflectorMaterial map={texture} roughness={.58} resolution={256}
        blur={[210, 85]} mixBlur={1} mixStrength={.48} mirror={.08} />
    </mesh>
    <Line points={guide} color="#ff9a51" lineWidth={10} transparent opacity={.14} toneMapped={false} />
    <Line points={guide} color="#ffddb0" lineWidth={3} toneMapped={false} />
  </>
}
