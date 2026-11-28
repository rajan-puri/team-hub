import { useEffect, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Html, Line, RoundedBox } from '@react-three/drei'
import { Vector3, type Group } from 'three'
import { Character } from './Character'
import { amenities, anchors, cabins, room, seats, type Point } from './layout'

type Member = { id: string; name: string; status: string }

const navy = '#233448'
const wood = '#ae7853'
const cream = '#e7dacf'
const teal = '#198880'
const trim = '#142735'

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
  return <mesh position={[at[0], .012, at[2]]} rotation-x={-Math.PI / 2} scale={size}>
    <circleGeometry args={[1, 22]} />
    <meshBasicMaterial color="#3a2d28" transparent opacity={.16} depthWrite={false} />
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

function Chair({ at, facing = 0 }: { at: Point; facing?: number }) {
  return <group position={at} rotation-y={facing}>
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
    <Box size={[.53, .28, .01]} at={[.11, 1.17, -.113]} colour={active ? '#277e89' : '#17212c'} glow={active ? '#15545b' : undefined} />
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
      <Soft size={[2.8, .89, .70]} at={[0, .45, 0]} colour={wood} />
      <Soft size={[.57, .38, .38]} at={[0, 1.08, 0]} colour={navy} />
      <Box size={[.37, .09, .02]} at={[0, 1.17, .204]} colour={teal} glow={teal} />
      <Soft size={[.14, .15, .13]} at={[.02, .99, .19]} colour={cream} radius={.03} />
    </group>
    <group position={[3, 0, -4.95]}>
      <Soft size={[.63, 1.42, .66]} at={[0, .72, 0]} colour={navy} />
      <Box size={[.51, .98, .036]} at={[0, .79, .336]} colour="#3a7086" glow="#225464" />
      {[.5, .8, 1.1].map(y => <Box key={y} size={[.42, .032, .04]} at={[0, y, .361]} colour="#73a7ae" />)}
    </group>
    <group position={amenities.meeting}>
      <Shade at={[0, 0, .1]} size={[1.7, 1.1]} />
      <Soft size={[2.67, .12, 1.24]} at={[0, .82, 0]} colour={wood} radius={.055} />
      {[-.94, .94].map(x => <Box key={x} size={[.12, .78, .62]} at={[x, .4, 0]} colour={navy} />)}
      <Plant at={[.32, .9, -.19]} size={.48} />
    </group>
    {anchors.meetingSeats.map((at, index) => <Chair key={at.join(',')} at={at} facing={index < 3 ? 0 : Math.PI} />)}
  </>
}

function Studio({ members, onSelect, reducedMotion }: {
  members: Member[]; onSelect: (id: string) => void; reducedMotion: boolean
}) {
  const target = useRef(new Vector3(0, .85, -1.5))
  const next = useRef(new Vector3())
  useFrame(({ camera, pointer }, delta) => {
    next.current.set(4.2 + (reducedMotion ? 0 : pointer.x * .45), 6.1 + (reducedMotion ? 0 : pointer.y * .25), 14.8)
    camera.position.lerp(next.current, 1 - Math.exp(-4 * delta))
    camera.lookAt(target.current)
  })

  return <>
    <color attach="background" args={['#0d1c2b']} />
    <fog attach="fog" args={['#0d1c2b', 25, 46]} />
    <hemisphereLight args={['#b9d9ed', '#a17356', 1.9]} />
    <directionalLight position={[3, 8, 5]} intensity={2.15} color="#ffe2b7" />
    <pointLight position={[-6, 3, -3]} intensity={19} distance={9} color="#ffb772" />
    <Box size={[room.width, .27, room.depth]} at={[0, -.15, -.15]} colour="#a89183" />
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
    {[-4.8, -2.1, .6].map(z => <group key={z} position={[10.1, 2.62, z]}>
      <Plant at={[0, 0, 0]} size={.42} />
      <Box size={[.025, .52, .025]} at={[0, .50, 0]} colour={trim} />
    </group>)}
    <Line points={[[.3, .021, 6], [-.62, .021, 3], [-1.75, .021, .4], [-1.6, .021, -1.3], [.45, .021, -2.85]]}
      color="#ffc687" lineWidth={4} />
    {[[-5.5, 3.3, -3.5], [4.3, 3.35, .3]].map(([x, y, z]) => <group key={x} position={[x, y, z]}>
      <mesh rotation-x={-Math.PI / 2}>
        <torusGeometry args={[1.04, .045, 10, 48]} /><meshBasicMaterial color="#ffe3ae" />
      </mesh>
      <Box size={[.033, .34, .033]} at={[0, .21, 0]} colour={trim} />
    </group>)}
    <Html position={[-.55, 2.64, -6.12]} center distanceFactor={11} pointerEvents="none">
      <div className="office-wordmark"><b>S</b><span>Savvy<br />Signature</span></div>
    </Html>
    <Html position={[3.4, 2.40, -6.2]} center transform distanceFactor={5.4} pointerEvents="none">
      <svg viewBox="0 0 64 64" className="office-coffee" aria-hidden="true"><path d="M14 30h30v9a15 15 0 0 1-30 0zm30 2h5a6 6 0 0 1 0 12h-6M8 57h45M21 24c-7-6 7-9 0-15m13 15c-7-6 7-9 0-15" /></svg>
    </Html>
    {seats.map(({ id, desk }) => {
      const member = members.find(person => person.id === id)
      const active = !!member && member.status !== 'offline'
      const seat = anchors.desks[id].seat
      const breakIndex = members.filter(person => person.status === 'break').findIndex(person => person.id === id)
      const meetingIndex = members.filter(person => person.status === 'meeting').findIndex(person => person.id === id)
      const part = id === 'dev' || id === 'arjun'
      return <group key={id}>
        <Desk at={desk} active={active && member.status !== 'break' && member.status !== 'meeting'} onSelect={member ? () => onSelect(id) : undefined} />
        <Chair at={seat} />
        {active && <Character id={id}
          position={anchors.breakSpots[breakIndex] ?? anchors.meetingSeats[meetingIndex] ?? seat}
          seated={member.status !== 'break'} facing={breakIndex >= 0 ? .3 : meetingIndex >= 3 ? .22 : part ? 2.22 : 2.68}
          onSelect={() => onSelect(id)} />}
      </group>
    })}
  </>
}

export function OfficeScene({ members, onSelect }: { members: Member[]; onSelect: (id: string) => void }) {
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
  return <Canvas dpr={[1, 1.35]} resize={{ offsetSize: true }} frameloop={hidden || reducedMotion ? 'demand' : 'always'}
    camera={{ position: [4.2, 6.1, 14.8], fov: 44, near: .1, far: 70 }}
    fallback={<p className="office-fallback">The 3D office needs WebGL. You can still use the team controls.</p>}>
    <Studio members={members} onSelect={onSelect} reducedMotion={reducedMotion} />
  </Canvas>
}
