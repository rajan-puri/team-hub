import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Environment, Html, Lightformer, Line, RoundedBox } from '@react-three/drei'
import { ACESFilmicToneMapping, CanvasTexture, SRGBColorSpace, Vector3, type Group } from 'three'
import { Character } from './Character'
import { BehaviorDirector, type Actor, type Member } from './BehaviorDirector'
import { Floor } from './Floor'
import { presets, RenderQuality, type Quality } from './RenderQuality'
import { amenities, anchors, cabins, room, seats, type Point } from './layout'

const navy = '#233448'
const wood = '#ae7853'
const cream = '#e7dacf'
const teal = '#198880'
const trim = '#142735'
const cameraPosition: Point = [1.15, 4.05, 12.8]
const focus = new Vector3(.04, 1.57, -2.75)

function Box({ size, at, colour, glow, opacity = 1 }: {
  size: Point; at: Point; colour: string; glow?: string; opacity?: number
}) {
  return <mesh position={at}>
    <boxGeometry args={size} />
    <meshStandardMaterial color={colour} emissive={glow} emissiveIntensity={glow ? .9 : 0}
      transparent={opacity < 1} opacity={opacity} depthWrite={opacity === 1} roughness={.72} />
  </mesh>
}

function Soft({ size, at, colour, radius = .08 }: {
  size: Point; at: Point; colour: string; radius?: number
}) {
  return <RoundedBox args={size} position={at} radius={radius} smoothness={3}>
    <meshStandardMaterial color={colour} roughness={.78} />
  </RoundedBox>
}

function Shade({ at, size }: { at: Point; size: [number, number] }) {
  return <mesh position={[at[0], .012, at[2]]} rotation-x={-Math.PI / 2} scale={[size[0], size[1], 1]}>
    <planeGeometry args={[2, 2]} />
    <shaderMaterial transparent depthWrite={false}
      vertexShader="varying vec2 coords; void main(){ coords = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }"
      fragmentShader="varying vec2 coords; void main(){ float fade = 1.0 - smoothstep(0.10, 0.50, length(coords - 0.5)); gl_FragColor = vec4(0.10, 0.065, 0.05, fade * 0.29); }" />
  </mesh>
}

function Plant({ at, size = 1 }: { at: Point; size?: number }) {
  return <group position={at} scale={size}>
    <mesh position-y={.27}><cylinderGeometry args={[.23, .17, .54, 14]} /><meshStandardMaterial color="#e0b989" /></mesh>
    {Array.from({ length: 7 }, (_, i) => <mesh key={i} position={[
      Math.cos(i * 2.4) * .17, .64 + i * .04, Math.sin(i * 2.4) * .17,
    ]} rotation={[.38 * Math.sin(i), i, .53 * Math.cos(i)]} scale={[.12, .37, .065]}>
      <sphereGeometry args={[1, 10, 8]} />
      <meshStandardMaterial color={['#48775b', '#659260', '#34745e'][i % 3]} />
    </mesh>)}
  </group>
}

function Chair({ at, facing = 0, actor }: { at: Point; facing?: number; actor?: Actor }) {
  const chair = useRef<Group>(null)
  useFrame(() => {
    if (chair.current && actor) chair.current.position.z = at[2] - (1 - actor.chair) * .30
  })
  return <group ref={chair} position={at} rotation-y={facing}>
    <Shade at={[0, 0, 0]} size={[.46, .43]} />
    <Soft size={[.61, .10, .55]} at={[0, .47, 0]} colour={navy} />
    <Soft size={[.62, .57, .12]} at={[0, .77, .25]} colour={navy} />
    <Box size={[.09, .38, .09]} at={[0, .24, 0]} colour={trim} />
    <Box size={[.54, .07, .09]} at={[0, .08, 0]} colour={trim} />
    <Box size={[.09, .07, .54]} at={[0, .08, 0]} colour={trim} />
  </group>
}

function Desk({ at, active, onSelect }: { at: Point; active: boolean; onSelect?: () => void }) {
  const screen = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (screen.current && active) screen.current.position.y = Math.sin(clock.elapsedTime * 1.3) * .014
  })
  return <group position={at} onClick={event => { if (onSelect) { event.stopPropagation(); onSelect() } }}>
    <Shade at={[0, 0, .2]} size={[1.12, .91]} />
    <Soft size={[1.78, .105, .94]} at={[0, .82, 0]} colour={cream} radius={.045} />
    {[-.73, .73].map(x => <Box key={x} size={[.075, .77, .72]} at={[x, .39, 0]} colour={navy} />)}
    <Soft size={[.63, .38, .066]} at={[.11, 1.17, -.15]} colour={navy} radius={.032} />
    <Box size={[.53, .28, .01]} at={[.11, 1.17, -.113]} colour={active ? '#329bad' : '#17212c'} glow={active ? '#269aaf' : undefined} />
    {active && <pointLight position={[.11, 1.16, .14]} color="#78eeff" intensity={.31} distance={1.05} />}
    {active && <group ref={screen}>
      {[0, 1, 2].map(i => <Box key={i} size={[.21 - i * .03, .013, .008]}
        at={[.02, 1.23 - i * .06, -.104]} colour="#77d7d3" glow="#52aba8" />)}
    </group>}
    <Box size={[.08, .19, .08]} at={[.11, .94, -.15]} colour={navy} />
    <Soft size={[.39, .027, .14]} at={[.12, .887, .24]} colour={navy} radius={.012} />
    <Soft size={[.10, .08, .10]} at={[.56, .915, .21]} colour={teal} radius={.025} />
    <Plant at={[-.64, .87, -.27]} size={.38} />
  </group>
}

function Cabin({ x, z }: { x: number; z: number }) {
  return <group position={[x, 0, z]}>
    <Box size={[3.65, .023, 3.05]} at={[0, .014, 0]} colour="#9d6f57" />
    <Box size={[3.65, .10, 3.05]} at={[0, 3.10, 0]} colour={navy} opacity={.45} />
    {[-1.79, 1.79].map(side => <group key={side}>
      <Box size={[.052, 2.93, 2.96]} at={[side, 1.61, 0]} colour="#8cdee6" opacity={.13} />
      {[-1.49, 1.49].map(end => <Box key={end} size={[.065, 3.05, .065]} at={[side, 1.56, end]} colour={trim} />)}
    </group>)}
    <Box size={[2.40, 2.77, .045]} at={[-.56, 1.53, 1.48]} colour="#a0edf1" opacity={.15} />
    <Box size={[.075, 2.95, .075]} at={[.66, 1.52, 1.48]} colour={trim} />
    <Box size={[3.62, .07, .07]} at={[0, 3.04, 1.48]} colour={trim} />
    <Box size={[1.3, 1.38, .24]} at={[-.94, .69, -1.27]} colour={wood} />
    {[.32, .69, 1.06].map(y => <Box key={y} size={[1.32, .06, .34]} at={[-.94, y, -1.14]} colour={cream} />)}
  </group>
}

function Furnishings() {
  return <>
    <group position={amenities.sofa}>
      <Shade at={[0, 0, 0]} size={[1.88, .87]} />
      <Soft size={[3.3, .42, 1.18]} at={[0, .28, 0]} colour="#156c6b" />
      <Soft size={[3.3, .63, .23]} at={[0, .59, .49]} colour={teal} />
      {[-1.52, 1.52].map(x => <Soft key={x} size={[.25, .49, 1.06]} at={[x, .49, .06]} colour={teal} />)}
      {[-.91, 0, .91].map(x => <Soft key={x} size={[.83, .18, .85]} at={[x, .50, -.06]} colour="#27998d" />)}
      <Soft size={[.46, .39, .19]} at={[-.92, .76, .36]} colour="#ddac77" />
    </group>
    <group position={amenities.loungeTable}>
      <Shade at={[0, 0, 0]} size={[.85, .67]} />
      <mesh position-y={.43}><cylinderGeometry args={[.74, .74, .09, 36]} /><meshStandardMaterial color="#d2a47e" /></mesh>
      <Box size={[.15, .39, .15]} at={[0, .21, 0]} colour={navy} />
      <Plant at={[.29, .48, .10]} size={.37} />
    </group>
    <mesh position={[amenities.beanBag[0], .30, amenities.beanBag[2]]} scale={[.52, .31, .50]}>
      <sphereGeometry args={[1, 22, 12]} /><meshStandardMaterial color="#886e9a" />
    </mesh>
    <group position={amenities.coffee}>
      <Soft size={[2.85, .89, .79]} at={[0, .45, 0]} colour="#855839" />
      <Soft size={[2.95, .11, .86]} at={[0, .91, 0]} colour="#d8b58e" radius={.045} />
      {[-.95, 0, .95].map(x => <group key={x}>
        <Box size={[.86, .72, .034]} at={[x, .46, .407]} colour="#a1714f" />
        <Box size={[.24, .034, .034]} at={[x, .72, .436]} colour="#d7b27c" />
      </group>)}
      <group position-x={.64}>
        <Soft size={[.88, .52, .48]} at={[0, 1.23, -.12]} colour="#26313d" radius={.05} />
        <Box size={[.64, .19, .022]} at={[0, 1.34, .13]} colour="#9aaab1" />
        <Box size={[.31, .077, .027]} at={[-.07, 1.352, .147]} colour="#64cbd0" glow="#329ab4" />
        <Soft size={[.73, .037, .32]} at={[0, .99, .18]} colour="#26313d" radius={.015} />
        <Box size={[.21, .06, .11]} at={[-.04, 1.18, .19]} colour="#354a51" />
        <Soft size={[.14, .15, .13]} at={[-.04, 1.07, .23]} colour={cream} radius={.032} />
      </group>
      <pointLight position={[0, 1.64, .52]} intensity={2.5} distance={3.5} color="#ffd9a3" />
    </group>
    <group position={amenities.fridge}>
      <Soft size={[.79, 1.57, .73]} at={[0, .80, 0]} colour="#213d4b" radius={.075} />
      <Box size={[.65, 1.19, .031]} at={[0, .77, .36]} colour="#355e75" glow="#1e495f" />
      {[.38, .65, .92, 1.19].map((y, row) => <group key={y}>
        <Box size={[.65, .024, .052]} at={[0, y, .381]} colour="#7bcbd2" />
        {[-.22, -.075, .075, .22].map((x, index) => <mesh key={x} position={[x, y + .085, .397]}>
          <cylinderGeometry args={[.042, .042, .14, 9]} />
          <meshStandardMaterial color={['#edb351', '#39c3ab', '#d96656', '#8c91e9'][(row + index) % 4]} metalness={.23} roughness={.35} />
        </mesh>)}
      </group>)}
      <Box size={[.04, .40, .05]} at={[.32, .81, .43]} colour="#a6d8d8" />
    </group>
    <group position={amenities.meeting}>
      <Soft size={[3.95, .02, 2.95]} at={[0, .01, 0]} colour="#345254" radius={.008} />
      <Shade at={[0, 0, .1]} size={[1.7, 1.1]} />
      <Soft size={[2.67, .12, 1.24]} at={[0, .82, 0]} colour={wood} radius={.055} />
      {[-.94, .94].map(x => <Box key={x} size={[.12, .78, .62]} at={[x, .4, 0]} colour={navy} />)}
      <Plant at={[.32, .9, -.19]} size={.48} />
      {[-.83, .82].map(x => <Soft key={x} size={[.30, .026, .24]} at={[x, .9, .25]} colour="#edf0d9" radius={.01} />)}
    </group>
    {anchors.meetingSeats.map((at, index) => <Chair key={at.join(',')} at={at} facing={index < 3 ? 0 : Math.PI} />)}
  </>
}

function Wordmark() {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 480
    canvas.height = 160
    const context = canvas.getContext('2d')!
    context.textBaseline = 'middle'
    context.fillStyle = '#6ee4d8'
    context.font = 'italic 900 132px system-ui'
    context.fillText('S', 16, 83)
    context.fillStyle = '#f2f7ff'
    context.font = '750 49px system-ui'
    context.fillText('Savvy', 145, 54)
    context.fillText('Signature', 145, 104)
    const map = new CanvasTexture(canvas)
    map.colorSpace = SRGBColorSpace
    return map
  }, [])
  useEffect(() => () => texture.dispose(), [texture])
  return <mesh position={[-1.1, 2.70, -6.14]}>
    <planeGeometry args={[2.75, .92]} />
    <meshBasicMaterial map={texture} transparent depthWrite={false} toneMapped={false} />
  </mesh>
}

const debugPins = [
  ['Coffee', anchors.coffee], ['Fridge', anchors.fridge], ['Lounge', anchors.sofa],
  ['Meeting', anchors.meetingApproach],
  ...Object.entries(anchors.desks).map(([id, value]) => [id, value.seat] as const),
] as const

function DebugScene({ director }: { director: BehaviorDirector }) {
  const [routes, setRoutes] = useState<{ id: string; action: string; points: Point[] }[]>([])
  const [labels, setLabels] = useState<{ text: string; x: number; y: number; width: number }[]>([])
  const last = useRef(-1)
  const projected = useRef(new Vector3())
  useFrame(({ clock, camera, size }) => {
    if (clock.elapsedTime - last.current < .12) return
    last.current = clock.elapsedTime
    setRoutes(Object.entries(director.actors).map(([id, actor]) => ({
      id, action: actor.action, points: [[...actor.point], ...actor.route],
    })))
    const placed: typeof labels = []
    for (const [text, point] of debugPins) {
      const vector = projected.current.set(point[0], .24, point[2]).project(camera)
      const x = (vector.x + 1) * size.width / 2
      const top = (1 - vector.y) * size.height / 2
      const width = 12 + text.length * 6.5
      if (x < width / 2 || x > size.width - width / 2 || top < 18 || top > size.height - 12) continue
      for (const offset of [0, -15, 15, -30, 30]) {
        const y = top + offset
        if (y < 10 || y > size.height - 10 || placed.some(label =>
          Math.abs(label.x - x) < (label.width + width) / 2 + 4 && Math.abs(label.y - y) < 15)) continue
        placed.push({ text, x, y, width })
        break
      }
    }
    setLabels(placed)
  })
  return <>
    {debugPins.map(([name, point]) => <mesh key={name} position={[point[0], .045, point[2]]} rotation-x={-Math.PI / 2}>
      <ringGeometry args={[.09, .12, 16]} /><meshBasicMaterial color="#ffdd78" depthTest={false} transparent opacity={.54} />
    </mesh>)}
    {routes.filter(route => route.points.length > 1).map(route => <Line key={route.id}
      points={route.points.map(([x, , z]) => [x, .05, z])} color="#32e4ad" depthTest={false} lineWidth={2} />)}
    <Html fullscreen pointerEvents="none" calculatePosition={(_, __, size) => [size.width / 2, size.height / 2]} zIndexRange={[5, 4]}>
      {labels.map(({ text, x, y }) => <span key={text} className="route-anchor" style={{ left: x, top: y }}>{text}</span>)}
      <ul className="route-states">{routes.map(route => <li key={route.id}><b>{route.id}</b><span>{route.action}</span></li>)}</ul>
    </Html>
  </>
}

function Studio({ members, onSelect, reducedMotion, debug, quality }: {
  members: Member[]; onSelect: (id: string) => void; reducedMotion: boolean; debug: boolean; quality: Quality
}) {
  const [director] = useState(() => new BehaviorDirector())
  useFrame((_, delta) => director.update(members, delta), -1)
  const next = useRef(new Vector3())
  useFrame(({ camera, pointer }, delta) => {
    next.current.set(cameraPosition[0] + (reducedMotion ? 0 : pointer.x * .34), cameraPosition[1] + (reducedMotion ? 0 : pointer.y * .16), cameraPosition[2])
    camera.position.lerp(next.current, 1 - Math.exp(-4 * delta))
    camera.lookAt(focus)
  })

  return <>
    <color attach="background" args={['#0d1c2b']} />
    <fog attach="fog" args={['#0d1c2b', 25, 46]} />
    <hemisphereLight args={['#e2efff', '#a68c72', 1.58]} />
    <directionalLight position={[3, 8, 5]} intensity={2.10} color="#ffe5c9" />
    <pointLight position={[-6, 3, -3]} intensity={19} distance={9} color="#ffb772" />
    <pointLight position={[4, 2.8, 1.85]} intensity={12} distance={9} color="#ffcf99" />
    {(quality === 'high' || quality === 'medium') && <Environment resolution={128} frames={1} environmentIntensity={.32}>
      <Lightformer form="rect" intensity={2.3} color="#cfe7ff" position={[8, 4, 2]} scale={[9, 7]} target={[0, 0, 0]} />
      <Lightformer form="rect" intensity={1.8} color="#ffc38d" position={[-6, 5, 0]} scale={[10, 5]} target={[0, 0, 0]} />
    </Environment>}
    <directionalLight position={[10, 5, -3]} intensity={1.2} color="#bedcff" />
    <Floor reflection={presets[quality].reflection} />
    <Box size={[room.width, .18, room.depth]} at={[0, -.11, -.15]} colour="#70513e" />
    <Box size={[22.2, .15, 17.3]} at={[0, 4.43, 1.92]} colour="#2c3a43" glow="#151a21" />
    {[-5.5, -3.8, -2.1, -.4, 1.3, 3, 4.7, 6.4, 8.1].map(z => <group key={z}>
      <Box size={[21.7, .19, .17]} at={[0, 4.28, z]} colour="#41464a" />
      <Box size={[1.8, .019, .085]} at={[-6.6, 4.175, z]} colour="#ffc894" glow="#f6a864" />
      <Box size={[1.8, .019, .085]} at={[6.3, 4.175, z]} colour="#ffc894" glow="#f6a864" />
    </group>)}
    <Box size={[room.width, room.height, .21]} at={[0, room.height / 2, -6.56]} colour={trim} />
    <Box size={[.2, room.height, room.depth]} at={[-10.49, room.height / 2, -.15]} colour="#293a4b" />
    {Array.from({ length: 46 }, (_, i) => <Box key={i} size={[.103, 3.48, .12]}
      at={[-5.4 + i * .24, 1.77, -6.35]} colour={i % 3 === 0 ? '#996345' : '#74523e'} />)}
    <group position={[10.42, 0, -1.01]}>
      <Box size={[.043, 3.05, 10.5]} at={[0, 1.86, 0]} colour="#87b5cf" glow="#253d57" opacity={.53} />
      {Array.from({ length: 8 }, (_, i) => <Box key={i} size={[.12, 3.35, .065]} at={[0, 1.85, -5.22 + i * 1.49]} colour={trim} />)}
      {[.29, 2.25, 3.49].map(y => <Box key={y} size={[.13, .1, 10.6]} at={[0, y, 0]} colour={trim} />)}

    </group>
    <group position={[7.42, 1.85, -6.39]}>
      <Box size={[5.34, 2.9, .045]} at={[0, 0, 0]} colour="#719ab9" glow="#335b80" />
      {Array.from({ length: 14 }, (_, i) => {
        const height = .44 + (i * 7 % 13) * .085
        return <Box key={i} size={[.36, height, .035]} at={[-2.4 + i * .37, -1.4 + height / 2, .036]} colour={i % 3 ? '#406887' : '#567798'} />
      })}
      {[-2.7, -1.34, 0, 1.34, 2.7].map(x => <Box key={x} size={[.08, 2.98, .07]} at={[x, 0, .07]} colour={trim} />)}
      {[-1.44, .42, 1.44].map(y => <Box key={y} size={[5.46, .08, .077]} at={[0, y, .07]} colour={trim} />)}
    </group>
    {cabins.map(cabin => <Cabin key={cabin.x} {...cabin} />)}
    <Furnishings />
    {([-9.2, -4.7, .2, 5.8, 9.5] as const).map((x, i) =>
      <Plant key={x} at={[x, 0, [-2.1, 3.5, -2.85, -5.9, 2.6][i]]} size={1.1} />)}
    {([[-9, 3.02, -.7], [-2.62, 3.05, -4.9], [4.7, 3.02, -4.9], [9.6, 3.02, -3.2], [9.6, 3.04, -.55]] as Point[]).map(at =>
      <group key={at.join(',')} position={at}>
        <Plant at={[0, 0, 0]} size={.62} />
        <Box size={[.023, .61, .023]} at={[0, .45, 0]} colour={trim} />
        {Array.from({ length: 7 }, (_, index) => <mesh key={index}
          position={[Math.sin(index * 1.9) * .10, .19 - index * .086, .14]}
          rotation-z={Math.sin(index * 2.1) * .68} scale={[.07, .13, .043]}>
          <sphereGeometry args={[1, 9, 6]} /><meshStandardMaterial color={index % 2 ? '#529877' : '#37775f'} />
        </mesh>)}
      </group>)}
    {[[-5.5, 3.3, -3.5], [4.3, 3.35, .3]].map(([x, y, z]) => <group key={x} position={[x, y, z]}>
      <mesh rotation-x={-Math.PI / 2}>
        <torusGeometry args={[1.04, .045, 10, 48]} /><meshBasicMaterial color="#ffe3ae" />
      </mesh>
      <Box size={[.033, .34, .033]} at={[0, .21, 0]} colour={trim} />
    </group>)}
    <Wordmark />
    {[-2.3, -1.8, -1.3, -.8, -.3, .2, .7, 1.2, 1.7, 2.2].map(z =>
      <Box key={z} size={[.07, 1.6, .09]} at={[-10.34, 2.12, z]} colour="#865a44" />)}
    <pointLight position={[-8.65, 2.7, 1.30]} intensity={6} distance={5} color="#ffbe8e" />
    <group position={[1.76, 2.8, -6.13]}>
      {([
        [[-.33,.04,0],[.28,.04,0],[.27,-.12,0],[.18,-.25,0],[0,-.30,0],[-.20,-.25,0],[-.31,-.12,0],[-.33,.04,0]],
        [[.28,.02,0],[.44,.02,0],[.51,-.06,0],[.46,-.15,0],[.25,-.16,0]],
        [[-.42,-.37,0],[.52,-.37,0]],
        [[-.15,.14,0],[-.21,.22,0],[-.13,.31,0],[-.17,.39,0]],
        [[.09,.14,0],[.03,.22,0],[.11,.31,0],[.07,.39,0]],
      ] as Point[][]).map((points, i) => <Line key={i} points={points} color="#ffdc92" lineWidth={4.5} toneMapped={false} />)}
      <pointLight position={[0, 0, .19]} intensity={1.7} distance={1.8} color="#ffad57" />
    </group>
    {debug && <DebugScene director={director} />}
    {seats.map(({ id, desk }) => {
      const member = members.find(person => person.id === id)
      const active = member?.status === 'working'
      const actor = director.actors[id]
      return <group key={id}>
        <Desk at={desk} active={active} onSelect={member ? () => onSelect(id) : undefined} />
        <Chair at={anchors.desks[id].seat} actor={actor} />
        <Character id={id} actor={actor} reducedMotion={reducedMotion} onSelect={() => onSelect(id)} />
      </group>
    })}
  </>
}

export function OfficeScene({ members, onSelect, debug = false, quality, onFps }: { members: Member[]; onSelect: (id: string) => void; debug?: boolean; quality: Quality; onFps?: (fps: number) => void }) {
  const [hidden, setHidden] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(false)
  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const updateVisibility = () => setHidden(document.hidden)
    const updateMotion = () => setReducedMotion(preference.matches)
    updateVisibility()
    updateMotion()
    document.addEventListener('visibilitychange', updateVisibility)
    preference.addEventListener('change', updateMotion)
    return () => {
      document.removeEventListener('visibilitychange', updateVisibility)
      preference.removeEventListener('change', updateMotion)
    }
  }, [])
  return <Canvas dpr={presets[quality].dpr} gl={{ toneMapping: ACESFilmicToneMapping }} resize={{ offsetSize: true }} frameloop={hidden ? 'never' : 'always'}
    camera={{ position: cameraPosition, fov: 48, near: .1, far: 70 }}
    fallback={<p className="office-fallback">The 3D office needs WebGL. You can still use the team controls.</p>}>
    <Studio members={members} onSelect={onSelect} reducedMotion={reducedMotion} debug={debug} quality={quality} />
    <RenderQuality quality={quality} onFps={onFps} />
  </Canvas>
}
