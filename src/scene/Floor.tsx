import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Line, MeshReflectorMaterial } from '@react-three/drei'
import { CanvasTexture, CatmullRomCurve3, SRGBColorSpace, Vector3, type Mesh } from 'three'
import { room } from './layout'
import { useOfficeMaps } from './OfficeAssets'

const path = new CatmullRomCurve3([
  new Vector3(-2.73, .009, 8.58), new Vector3(-3.0, .009, 5.73), new Vector3(-3.5, .009, 4.1),
  new Vector3(-3.6, .009, 1.7), new Vector3(-3.2, .009, -1.2),
  new Vector3(-.05, .009, -2.9), new Vector3(2.12, .009, -3.35),
])
const guide = path.getPoints(70)
const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches

// A soft glow that travels along the floor strip, so the path reads as alive.
function Pulse({ offset }: { offset: number }) {
  const glow = useRef<Mesh>(null)
  useFrame(({ clock }) => {
    if (!glow.current) return
    glow.current.visible = !still
    glow.current.position.copy(path.getPointAt((clock.elapsedTime * .045 + offset) % 1)).setY(.014)
  })
  return <mesh ref={glow} rotation-x={-Math.PI / 2}>
    <circleGeometry args={[.32, 24]} />
    <shaderMaterial transparent depthWrite={false} toneMapped={false}
      vertexShader="varying vec2 coords; void main(){coords=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}"
      fragmentShader="varying vec2 coords; void main(){float a=1.0-smoothstep(0.0,0.5,length(coords-0.5));gl_FragColor=vec4(1.0,0.86,0.62,a*a*0.9);}" />
  </mesh>
}

function concreteTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1024
  const context = canvas.getContext('2d')!
  context.fillStyle = '#928b85'
  context.fillRect(0, 0, 1024, 1024)
  let seed = 82
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (let i = 0; i < 105; i++) {
    const x = random() * 1024, y = random() * 1024, radius = 12 + random() * 105
    const cloud = context.createRadialGradient(x, y, 0, x, y, radius)
    cloud.addColorStop(0, i % 2 ? '#68564b17' : '#e0d2c129')
    cloud.addColorStop(1, '#a29a9100')
    context.fillStyle = cloud
    context.fillRect(x - radius, y - radius, radius * 2, radius * 2)
  }
  for (let i = 0; i < 19000; i++) {
    context.fillStyle = i % 3 ? '#ebe2d414' : '#41382e21'
    context.fillRect(random() * 1024, random() * 1024, 1 + random() * 2, 1)
  }
  context.fillStyle = '#5c54493b'
  for (const y of [257, 512, 768]) context.fillRect(0, y, 1024, .6)
  for (const x of [256, 512, 769]) context.fillRect(x, 0, .6, 1024)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

export function Floor({ reflection }: { reflection: number }) {
  const texture = useMemo(concreteTexture, [])
  const { map = texture, normalMap, roughnessMap } = useOfficeMaps('concrete', 4, 3)
  useEffect(() => () => texture.dispose(), [texture])
  return <>
    <mesh position={[0, 0, 2.35]} rotation-x={-Math.PI / 2} receiveShadow>
      <planeGeometry args={[room.width, room.depth + 5]} />
      {reflection ? <MeshReflectorMaterial map={map} normalMap={normalMap} normalScale={[.3,.3]} roughnessMap={roughnessMap} color="#b3b5ba" roughness={.3} resolution={reflection}
        blur={[130, 68]} mixBlur={.8} mixStrength={1.2} mirror={.2} />
        : <meshStandardMaterial map={map} normalMap={normalMap} normalScale={[.3,.3]} roughnessMap={roughnessMap} color="#b3b5ba" roughness={.42} metalness={.07} />}
    </mesh>
    <mesh position={[8, .011, -2.65]} rotation-x={-Math.PI / 2} scale={[2.4, 3.45, 1]}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial transparent depthWrite={false}
        vertexShader="varying vec2 coords; void main(){coords=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}"
        fragmentShader="varying vec2 coords; void main(){float alpha=1.0-smoothstep(0.08,0.5,length(coords-0.5));gl_FragColor=vec4(0.63,0.78,1.0,alpha*0.20);}" />
    </mesh>
    <Line points={guide} color="#ff9a51" lineWidth={10} transparent opacity={.17} toneMapped={false} />
    <Line points={guide} color="#ffe1b6" lineWidth={3.4} toneMapped={false} />
    <Pulse offset={0} /><Pulse offset={.5} />
  </>
}
