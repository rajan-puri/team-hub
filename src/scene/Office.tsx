import { Suspense, type ReactNode, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Environment, Html, Lightformer, Line, OrbitControls, RoundedBox } from '@react-three/drei'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { ACESFilmicToneMapping, BufferGeometry, CanvasTexture, Color, DoubleSide, Float32BufferAttribute, Object3D, SRGBColorSpace, Vector3, type Group, type InstancedMesh, type MeshBasicMaterial, type MeshStandardMaterial, type PointLight, type Texture } from 'three'
import { Person } from './Person'
import { BehaviorDirector, type Actor, type Member } from './BehaviorDirector'
import { Floor } from './Floor'
import { AssetFallback, OfficeProp, useOfficeMaps } from './OfficeAssets'
import { presets, RenderQuality, type Quality } from './RenderQuality'
import { paintFabric, paintMarble, paintMark, paintOak, paintSkyline, useSurface } from './Surfaces'
import { amenities, anchors, cabins, deskPlanters, room, seats, type Point } from './layout'

const navy = '#233448'
const cream = '#fff5ed'
const trim = '#142735'
// Eye-level cinematic default: a person's height, angled across the room from the lounge side.
const cameraPosition: Point = [-5.0, 2.5, 8.0]
const focus: Point = [-1.0, 1.45, -2.6]

function Box({ size, at, colour, glow, opacity = 1, map, roughness = .72, metalness = 0 }: {
  size: Point; at: Point; colour: string; glow?: string; opacity?: number; map?: Texture; roughness?: number; metalness?: number
}) {
  return <mesh position={at} castShadow={opacity === 1 && !glow} receiveShadow>
    <boxGeometry args={size} />
    <meshStandardMaterial color={colour} emissive={glow} emissiveIntensity={glow ? .9 : 0}
      transparent={opacity < 1} opacity={opacity} depthWrite={opacity === 1} map={map} roughness={roughness} metalness={metalness} />
  </mesh>
}

function Soft({ size, at, colour, radius = .08, map, roughness = .78 }: {
  size: Point; at: Point; colour: string; radius?: number; map?: Texture; roughness?: number
}) {
  return <RoundedBox args={size} castShadow receiveShadow position={at} radius={radius} smoothness={3}>
    <meshStandardMaterial color={colour} map={map} roughness={roughness} />
  </RoundedBox>
}

function Shade({ at, size }: { at: Point; size: [number, number] }) {
  return <mesh position={[at[0], .012, at[2]]} rotation-x={-Math.PI / 2} scale={[size[0], size[1], 1]}>
    <planeGeometry args={[2, 2]} />
    <shaderMaterial transparent depthWrite={false}
      vertexShader="varying vec2 coords; void main(){ coords = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }"
      fragmentShader="varying vec2 coords; void main(){ float fade = 1.0 - smoothstep(0.10, 0.50, length(coords - 0.5)); gl_FragColor = vec4(0.10, 0.065, 0.05, fade * 0.48); }" />
  </mesh>
}

function leafBlade() {
  const geometry = new BufferGeometry()
  const points = [0, -.87, 0, -.52, -.50, -.11, -1, .03, -.39, -.67, .55, -.72,
    0, 1, -1.4, .68, .55, -.72, 1, .03, -.39, .50, -.50, -.11, 0, .04, .43]
  geometry.setAttribute('position', new Float32BufferAttribute(points, 3))
  geometry.setIndex([0,1,8, 1,2,8, 2,3,8, 3,4,8, 4,5,8, 5,6,8, 6,7,8, 7,0,8])
  geometry.computeVertexNormals()
  return geometry
}
const blade = leafBlade()

type Instance = { at: Point; size: Point; colour: string; rotation?: Point }

function Batch({ entries, shape = 'box', maps }: {
  entries: Instance[]; shape?: 'box' | 'leaf'; maps?: ReturnType<typeof useOfficeMaps>
}) {
  const mesh = useRef<InstancedMesh>(null)
  useLayoutEffect(() => {
    if (!mesh.current) return
    const dummy = new Object3D()
    const colour = new Color()
    entries.forEach((entry, index) => {
      dummy.position.set(...entry.at)
      dummy.scale.set(...entry.size)
      dummy.rotation.set(...(entry.rotation ?? [0, 0, 0]))
      dummy.updateMatrix()
      mesh.current!.setMatrixAt(index, dummy.matrix)
      mesh.current!.setColorAt(index, colour.set(entry.colour))
    })
    mesh.current.instanceMatrix.needsUpdate = true
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true
    mesh.current.computeBoundingSphere()
  }, [entries])
  return <instancedMesh castShadow receiveShadow ref={mesh} args={[undefined, undefined, entries.length]}>
    {shape === 'leaf' ? <primitive object={blade} attach="geometry" dispose={null} /> : <boxGeometry />}
    <meshStandardMaterial roughness={shape === 'leaf' ? .47 : .72} side={shape === 'leaf' ? DoubleSide : undefined} {...maps} />
  </instancedMesh>
}

function SimplePlant({ at, size = 1, pot = '#e6d8bf', trailing = false }: { at: Point; size?: number; pot?: string; trailing?: boolean }) {
  const leaves = useMemo<Instance[]>(() => Array.from({ length: trailing ? 60 : 23 }, (_, i) => {
    const fall = i >= 23
    const strand = (i - 23) % 5
    const row = Math.floor((i - 23) / 5)
    const angle = i * 2.39996
    const spread = .15 + (i % 7) * .034
    return {
      at: fall ? [(strand - 2) * .093 + Math.sin(row * 1.5 + strand) * .08,
        .47 - row * .133, .205 + .065 * Math.cos(strand * 2 + row * .28)]
        : [Math.cos(angle) * spread, .54 + (i % 8) * .061, Math.sin(angle) * spread],
      rotation: fall ? [.50 + i % 3 * .17, .37 * Math.sin(i * 3), (i % 2 ? -1 : 1) * (.45 + i % 5 * .17)]
        : [.35 + (i % 5) * .26, angle, .48 * Math.sin(i)],
      size: fall ? [.064 + (i % 4) * .012, .096 + (i % 5) * .018, .046]
        : [.083 + (i % 4) * .019, .155 + (i % 5) * .035, .059],
      colour: ['#315229', '#4d6e35', '#6b8d37', '#708d3c', '#365b2d', '#4f793d'][i % 6],
    }
  }), [trailing])
  return <group position={at} scale={size}>
    <mesh position-y={.25}><cylinderGeometry args={[.23, .18, .49, 16]} /><meshStandardMaterial color={pot} roughness={.38} /></mesh>
    <mesh position-y={.495}><cylinderGeometry args={[.206, .206, .021, 16]} /><meshStandardMaterial color="#4c392a" /></mesh>
    <Batch entries={leaves} shape="leaf" />
  </group>
}

// shortcut: read once at load, so changing the OS setting needs a reload.
const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Leaves drift slightly, each plant on its own phase, so the room never looks frozen.
function Sway({ seed, children }: { seed: number; children: ReactNode }) {
  const group = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (!group.current || still) return
    const time = clock.elapsedTime * .8 + seed
    group.current.rotation.z = Math.sin(time) * .03
    group.current.rotation.x = Math.sin(time * .73 + 1.3) * .022
  })
  return <group ref={group}>{children}</group>
}

function Plant(props: Parameters<typeof SimplePlant>[0]) {
  const size = props.size ?? 1
  const local = { ...props, at: [0, 0, 0] as Point }
  return <group position={props.at}><Sway seed={props.at[0] * 1.7 + props.at[2] * 2.3}>
    {props.trailing ? <SimplePlant {...local} />
      : <OfficeProp name={size < .7 ? 'potted_plant_04' : 'potted_plant_01'} at={local.at}
        size={size < .7 ? size * 2.4 : size * .83} rotation={props.at[0] * .72} fallback={<SimplePlant {...local} />} />}
  </Sway></group>
}

function Mug({ at, colour = '#dcefea' }: { at: Point; colour?: string }) {
  return <group position={at}>
    <mesh><cylinderGeometry args={[.054, .045, .10, 14]} /><meshStandardMaterial color={colour} roughness={.29} /></mesh>
    <mesh position={[0, .0505, 0]} rotation-x={-Math.PI / 2}><circleGeometry args={[.043, 16]} /><meshBasicMaterial color="#4e3428" /></mesh>
    <mesh position={[.055, 0, 0]}><torusGeometry args={[.025, .009, 6, 10]} /><meshStandardMaterial color={colour} roughness={.29} /></mesh>
  </group>
}

function Can({ at, colour }: { at: Point; colour: string }) {
  return <group position={at}>
    <mesh><cylinderGeometry args={[.035, .035, .12, 10]} /><meshStandardMaterial color={colour} metalness={.30} roughness={.31} /></mesh>
    <mesh position-y={.062}><cylinderGeometry args={[.033, .033, .008, 10]} /><meshStandardMaterial color="#d8e0db" metalness={.54} roughness={.32} /></mesh>
    <Box size={[.023,.052,.012]} at={[0, .006, .030]} colour="#e2e5ca" />
  </group>
}

function Chair({ at, facing = 0, actor }: { at: Point; facing?: number; actor?: Actor }) {
  const chair = useRef<Group>(null)
  useFrame(() => {
    if (chair.current && actor) chair.current.position.z = at[2] - Math.cos(facing) * (1 - actor.chair) * .30
  })
  return <group ref={chair} position={at} rotation-y={facing}>
    <Shade at={[0, 0, 0]} size={[.46, .43]} />
    <Soft size={[.61, .10, .55]} at={[0, .47, 0]} colour="#2b2e33" />
    <Soft size={[.62, .57, .12]} at={[0, .77, .25]} colour="#23262b" radius={.055} />
    <Soft size={[.50, .45, .028]} at={[0, .77, .318]} colour="#3d4249" radius={.012} />
    {[-.34, .34].map(x => <group key={x}>
      <Soft size={[.075,.09,.33]} at={[x,.70,.03]} colour="#1d2024" radius={.028} />
      <Box size={[.035,.25,.041]} at={[x,.57,.06]} colour="#34383d" />
    </group>)}
    <Box size={[.09, .38, .09]} at={[0, .24, 0]} colour={trim} />
    <Box size={[.54, .07, .09]} at={[0, .08, 0]} colour={trim} />
    <Box size={[.09, .07, .54]} at={[0, .08, 0]} colour={trim} />
  </group>
}

function Desk({ at, active, cabinet, facing, oak, mark, reducedMotion, onSelect }: {
  at: Point; active: boolean; cabinet: boolean; facing: number; oak: Texture; mark: Texture; reducedMotion: boolean; onSelect?: () => void
}) {
  const screen = useRef<MeshStandardMaterial>(null)
  useFrame(({ clock }) => {
    if (screen.current) screen.current.emissiveIntensity = active
      ? 1.05 + (reducedMotion ? 0 : Math.sin(clock.elapsedTime * 1.25) * .18) : 0
  })
  return <group position={at} rotation-y={facing} onClick={event => { if (onSelect) { event.stopPropagation(); onSelect() } }}>
    <Shade at={[0, 0, .2]} size={[1.12, .91]} />
    <OfficeProp name="studio-desk" at={[0,0,0]} enabled={!cabinet} fallback={<>
      <Soft size={[1.78,.105,.94]} at={[0,.82,0]} colour={cabinet ? '#f5e7cf' : cream} map={cabinet ? oak : undefined} radius={.035} />
      {[-.73, .73].map(x => <Soft key={x} size={[.075,.77,.72]}
        at={[x,.39,0]} colour={cabinet ? '#534335' : '#e6ded7'} radius={.022} />)}
    </>} />
    {/* Monitor sits beside the person and angles towards them, so it doesn't hide their face from the room.
        Cabins are seen from their other side, so the monitor goes on the opposite side there. */}
    <group position={[cabinet ? .61 : -.37, 0, -.13]} rotation-y={cabinet ? -.4 : .4}><group position={[-.11, 0, .13]}>
        <OfficeProp name="studio-monitor" at={[0,0,0]} fallback={<>
          <Soft size={[.68,.40,.067]} at={[.11,1.17,-.15]} colour="#24333e" radius={.033} />
          <Soft size={[.092,.19,.07]} at={[.11,.94,-.15]} colour="#3a4651" radius={.02} />
          <Soft size={[.25,.026,.15]} at={[.11,.888,-.11]} colour="#414c55" radius={.012} />
        </>} />
        {active && !cabinet && <mesh position={[.11, 1.243, -.200]} rotation-y={Math.PI}>
          <planeGeometry args={[.118,.136]} /><meshBasicMaterial map={mark} transparent toneMapped={false} depthWrite={false} />
        </mesh>}
        <mesh position={[.11,1.17,-.114]}>
          <planeGeometry args={[.592,.318]} />
          <meshStandardMaterial ref={screen} color={active ? '#18414d' : '#111b22'} emissive={active ? '#195875' : '#000000'} roughness={.28} />
        </mesh>
        {active && <mesh position={[.11,1.174,-.112]}>
          <planeGeometry args={[.200,.224]} />
          <meshBasicMaterial map={mark} toneMapped={false} transparent depthWrite={false} />
        </mesh>}
    </group></group>
    <Soft size={[.39, .027, .14]} at={[.12, .887, .22]} colour="#303c48" radius={.012} />
    <Batch entries={Array.from({length: 24}, (_, i) => ({
      at: [-.038 + i % 8 * .046, .905, .184 + Math.floor(i / 8) * .036],
      size: [.033,.008,.024], colour: '#778793',
    }))} />
    <Soft size={[.068,.031,.105]} at={[.39,.895,.24]} colour="#354650" radius={.02} />
    <Soft size={[.21,.021,.16]} at={[-.42,.89,.25]} colour="#cca978" radius={.009} />
    <Box size={[.17,.007,.135]} at={[-.42,.905,.25]} colour="#ddd3be" />
    <Mug at={[.60,.925,.24]} colour={cabinet ? '#a5d1ce' : '#223e4b'} />
    {!cabinet && <Can at={[.42,.93,.30]} colour="#419887" />}
    <Plant at={[cabinet ? -.66 : .62, .874, -.27]} size={.38} pot="#ede1cd" />
  </group>
}

function Cabin({ x, z, oak, mark }: { x: number; z: number; oak: Texture; mark: Texture }) {
  return <group position={[x, 0, z]}>
    <Box size={[3.56,2.99,.08]} at={[0,1.51,-1.50]} colour="#967052" map={oak} />
    <Box size={[3.42,.047,.065]} at={[0,2.83,-1.43]} colour="#ffedc7" glow="#ffbb78" />
    <Box size={[3.65, .023, 3.05]} at={[0, .014, 0]} colour="#c5a07e" map={oak} roughness={.53} />
    <Soft size={[3.65, .10, 3.05]} at={[0, 3.10, 0]} colour="#eceae4" radius={.03} />
    <Soft size={[3.65,.36,.13]} at={[0,3.27,1.47]} colour="#f4f2ed" radius={.023} />
    {[-1.25, -.15, 1.05].map(px => <Plant key={px} at={[px, 3.12, 1.15]} size={.62} pot="#f4f2ed" trailing />)}
    <Box size={[3.60,.027,.026]} at={[0,3.081,1.49]} colour="#ffebcf" glow="#ffc187" />
    <Box size={[3.42,.022,.06]} at={[0,3.032,.71]} colour="#ffe5ba" glow="#ffc880" />
    {[-1.79, 1.79].map(side => <group key={side}>
      <Box size={[.043, 2.93, 2.96]} at={[side, 1.61, 0]} colour="#9fced4" opacity={.11} roughness={.10} metalness={.20} />
      {[-1.49, 1.49].map(end => <Box key={end} size={[.065, 3.05, .065]} at={[side, 1.56, end]} colour="#222b34" metalness={.58} roughness={.28} />)}
    </group>)}
    <Box size={[2.40, 2.77, .037]} at={[-.56, 1.53, 1.48]} colour="#a0e1df" opacity={.115} roughness={.13} metalness={.28} />
    <Box size={[.075, 2.95, .075]} at={[.66, 1.52, 1.48]} colour="#27323b" />
    <Box size={[.046,2.93,.062]} at={[-.77,1.50,1.49]} colour="#27323b" />
    <Box size={[3.62, .07, .07]} at={[0, 3.04, 1.48]} colour="#252e35" />
    <Box size={[2.41,.06,.06]} at={[-.55,1.07,1.48]} colour="#35454f" />
    <Soft size={[.050,.33,.09]} at={[.58,1.23,1.52]} colour="#617480" radius={.018} />
    <Box size={[1.30, 1.87, .24]} at={[-.94, .94, -1.30]} colour="#bb916d" map={oak} />
    {[.28, .72, 1.16, 1.60].map(y => <group key={y}>
      <Soft size={[1.32, .050, .31]} at={[-.94, y, -1.17]} colour="#d4ab83" map={oak} radius={.012} />
      <Box size={[1.23,.011,.015]} at={[-.94,y+.40,-1.041]} colour="#ffe9bc" glow="#ffc789" />
    </group>)}
    <Batch entries={Array.from({length: 31}, (_, i) => {
      const book = i % 8, row = Math.floor(i / 8), height = .17 + (i * 13 % 11) * .014
      return {at: [-1.48 + book * .145, .308 + row * .44 + height / 2, -1.079],
        size: [.097 + (i % 3) * .009, height, .101],
        colour: ['#8d5f50','#335f6c','#8a8059','#d0b190','#566d63','#5c5b70'][i % 6]}
    })} />
    <Plant at={[-1.45,1.87,-1.11]} size={.38} pot="#bda58f" trailing />
    <mesh position={[.64, 2.13, -1.438]}>
      <planeGeometry args={[.62,.66]} /><meshBasicMaterial map={mark} transparent toneMapped={false} depthWrite={false} />
    </mesh>
    <pointLight position={[.05, 2.71, -.20]} color="#ffbf81" intensity={16.0} distance={4.7} />
  </group>
}

function Furnishings({ oak, fabric, marble }: { oak: Texture; fabric: Texture; marble: Texture }) {
  return <>
    <group position={amenities.rearSofa}>
      <Soft size={[1.86,.40,.66]} at={[0,.20,0]} colour="#a68255" map={oak} radius={.034} />
      <Soft size={[1.82,.10,.66]} at={[0,.445,.006]} colour="#206260" map={fabric} radius={.040} />
      <Soft size={[1.80,.36,.138]} at={[0,.651,-.258]} colour="#235a56" map={fabric} radius={.052} />
      <Soft size={[.32,.33,.134]} at={[-.61,.661,-.137]} colour="#d6bb97" map={fabric} radius={.057} />
      <Soft size={[.30,.30,.136]} at={[.54,.653,-.141]} colour="#bca184" map={fabric} radius={.053} />
    </group>
    <group position={amenities.coffee}>
      <Soft size={[2.94,1.08,.09]} at={[0,1.49,-.58]} colour="#c6af92" map={marble} radius={.025} roughness={.38} />
      <Box size={[2.65,.063,.56]} at={[0,.036,.03]} colour="#392a22" />
      <Box size={[2.84,.018,.032]} at={[0,2.03,-.519]} colour="#ffe6c7" glow="#ffc18e" />
      <Soft size={[2.85, .89, .79]} at={[0, .45, 0]} colour="#cfaa81" map={oak} />
      <Soft size={[2.95, .11, .86]} at={[0, .91, 0]} colour="#faf1df" map={marble} roughness={.34} radius={.045} />
      {[-.95, 0, .95].map(x => <group key={x}>
        <Box size={[.887, .72, .034]} at={[x, .46, .407]} colour="#d7b18a" map={oak} />
        <Box size={[.24, .034, .034]} at={[x, .72, .436]} colour="#d7b27c" />
      </group>)}
      <OfficeProp name="espresso-machine" at={[.66,.969,-.088]} fallback={
        <Soft size={[.83,.47,.48]} at={[.66,1.204,-.088]} colour="#50595e" radius={.041} />
      } />
      <Mug at={[.81,1.110,.004]} colour="#e9ddca" />
      <Soft size={[.45,.020,.26]} at={[-.42,.976,.09]} colour="#a38364" radius={.010} />
      <Mug at={[-.31,1.04,.09]} colour="#efe4d1" />
      <Mug at={[-.51,1.04,.09]} colour="#d1dfd1" />
      <Soft size={[.31,.46,.35]} at={[-1.01,1.16,-.01]} colour="#e1ded7" radius={.045} />
      <mesh position={[-1.01,1.56,-.01]}>
        <cylinderGeometry args={[.137,.137,.30,16]} /><meshPhysicalMaterial color="#71afcb" opacity={.72} transparent roughness={.21} clearcoat={1} />
      </mesh>
      <Box size={[.20,.09,.015]} at={[-1.01,1.16,.168]} colour="#6b8291" />
      <pointLight position={[0, 1.64, .52]} intensity={2.5} distance={3.5} color="#ffd9a3" />
    </group>
    <OfficeProp name="glass-cooler" at={amenities.fridge} fallback={
      <Soft size={[.79,1.57,.73]} at={[amenities.fridge[0],.80,amenities.fridge[2]]} colour="#263f49" radius={.05} />
    } />
    <group position={amenities.meeting}>
      <Soft size={[3.95, .02, 2.95]} at={[0, .01, 0]} colour="#345254" radius={.008} />
      <Shade at={[0, 0, .1]} size={[1.7, 1.1]} />
      <Soft size={[2.67, .12, 1.24]} at={[0, .82, 0]} colour="#dfae82" map={oak} roughness={.42} radius={.055} />
      {[-.94, .94].map(x => <Box key={x} size={[.12, .78, .62]} at={[x, .4, 0]} colour={navy} />)}
      <Plant at={[.32, .9, -.19]} size={.48} />
      {[-.83, .82].map(x => <Soft key={x} size={[.30, .026, .24]} at={[x, .9, .25]} colour="#edf0d9" radius={.01} />)}
    </group>
    {anchors.meetingSeats.map((at, index) => <Chair key={at.join(',')} at={at} facing={index < 3 ? 0 : Math.PI} />)}
    {/* Front lounge: curved teal sofa, round table and pouf on a soft rug. */}
    <mesh position={[-6.9, .007, 1.0]} rotation-x={-Math.PI / 2} receiveShadow>
      <circleGeometry args={[1.6, 64]} /><meshStandardMaterial color="#d6d0c8" map={fabric} roughness={1} />
    </mesh>
    <OfficeProp name="teal-sectional" at={amenities.sofa} rotation={.9} size={.8} fallback={<group position={amenities.sofa} rotation-y={.9}>
      <Soft size={[3.3, .43, 1.18]} at={[0, .28, 0]} colour="#126760" map={fabric} radius={.15} />
      <Soft size={[3.28, .58, .25]} at={[0, .61, -.46]} colour="#1d7c74" map={fabric} radius={.10} />
    </group>} />
    <group position={amenities.loungeTable}>
      <Shade at={[0, 0, 0]} size={[.85, .67]} />
      <OfficeProp name="coffee_table_round_01" at={[0, 0, 0]} fallback={<>
        <mesh position-y={.43}><cylinderGeometry args={[.67,.67,.09,36]} /><meshStandardMaterial map={marble} roughness={.22} /></mesh>
        <Box size={[.15,.39,.15]} at={[0,.21,0]} colour={navy} />
      </>} />
      <Plant at={[.32, .477, -.18]} size={.46} pot="#c9c1b2" />
      <Soft size={[.36,.037,.25]} at={[-.24,.496,.11]} colour="#2c2f33" radius={.018} />
      <Soft size={[.29,.033,.23]} at={[-.19,.532,.08]} colour="#3c4148" radius={.014} />
      <Mug at={[.23,.527,.24]} colour="#2a2c30" />
    </group>
    <mesh position={[amenities.beanBag[0], .30, amenities.beanBag[2]]} scale={[.52, .31, .50]} castShadow>
      <sphereGeometry args={[1, 22, 12]} /><meshStandardMaterial color="#7d7f86" map={fabric} roughness={.98} />
    </mesh>
  </>
}

function Wordmark() {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 1440
    canvas.height = 480
    const context = canvas.getContext('2d')!
    context.scale(3, 3)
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
  // Centred on the part of the slat wall the default camera can see (cabin 2 hides the left side).
  return <mesh position={[1.1, 2.95, -6.12]}>
    <planeGeometry args={[4.2, 1.40]} />
    <meshBasicMaterial map={texture} transparent depthWrite={false} toneMapped={false} />
  </mesh>
}

function RingLights() {
  const warm = useMemo(() => new Color().setRGB(2.35, 1.55, .86), [])
  const rings = useRef<MeshBasicMaterial[]>([])
  useFrame(({ clock }) => {
    if (!still) rings.current.forEach(ring => ring.color.copy(warm).multiplyScalar(1 + Math.sin(clock.elapsedTime * .9) * .09))
  })
  return <>
    {([[4.4,3.2,.8,1.40], [1.6,3.25,-2.2,1.12]] as const).map(([x,y,z,r], index) =>
      <group key={x} position={[x,y,z]}>
        <mesh position-y={.045} rotation-x={-1.54}>
          <torusGeometry args={[r,.058,10,72]} /><meshStandardMaterial color="#2e343a" roughness={.35} metalness={.55} />
        </mesh>
        <mesh rotation-x={-1.54}>
          <torusGeometry args={[r,.052,10,72]} /><meshBasicMaterial ref={ring => { if (ring) rings.current[index] = ring }} color={warm} />
        </mesh>
        {[-.68,.68].map(offset => <Box key={offset} size={[.025,1.2,.025]} at={[offset*r,.62,0]} colour="#3c3d3e" />)}
      </group>)}
  </>
}

function Neon({ reducedMotion }: { reducedMotion: boolean }) {
  const light = useRef<PointLight>(null)
  useFrame(({ clock }) => {
    if (light.current) light.current.intensity = 2.85 + (reducedMotion ? 0 : .90 * Math.sin(clock.elapsedTime * 1.5))
  })
  const drawing: Point[][] = [
    [[-.33,.04,0],[.28,.04,0],[.27,-.12,0],[.18,-.25,0],[0,-.30,0],[-.20,-.25,0],[-.31,-.12,0],[-.33,.04,0]],
    [[.28,.02,0],[.44,.02,0],[.51,-.06,0],[.46,-.15,0],[.25,-.16,0]],
    [[-.42,-.37,0],[.52,-.37,0]],
    [[-.15,.14,0],[-.21,.22,0],[-.13,.31,0],[-.17,.39,0]],
    [[.09,.14,0],[.03,.22,0],[.11,.31,0],[.07,.39,0]],
  ]
  return <group position={[3.64,2.90,-6.13]}>
    {drawing.map((points, i) => <group key={i}>
      <Line points={points} color="#ff8a2b" lineWidth={12} opacity={.15} transparent toneMapped={false} />
      <Line points={points} color="#ffe3a1" lineWidth={3.4} toneMapped={false} />
    </group>)}
    <pointLight ref={light} position={[0,0,.20]} intensity={2.85} distance={2.3} color="#ffa856" />
  </group>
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

function Studio({ members, onSelect, reducedMotion, debug, quality, viewVersion }: {
  members: Member[]; onSelect: (id: string) => void; reducedMotion: boolean; debug: boolean; quality: Quality; viewVersion: number
}) {
  const [director] = useState(() => new BehaviorDirector())
  const oakFallback = useSurface(1024, 1024, paintOak)
  const oakMaps = useOfficeMaps('oak')
  const oak = oakMaps.map ?? oakFallback
  const fabric = useSurface(1024, 1024, paintFabric)
  const marble = useSurface(1024, 1024, paintMarble)
  const skyline = useSurface(2048, 1024, paintSkyline)
  const mark = useSurface(256, 256, paintMark)
  const slats = useMemo<Instance[]>(() => Array.from({length:49}, (_, i) => ({
    at: [-5.05 + i * .196, 1.94, -6.34], size: [.150,3.80,.115],
    colour: ['#c39774','#b78662','#b58461','#c2916d'][i % 4],
  })), [])
  useFrame((_, delta) => director.update(members, delta), -1)
  const controls = useRef<OrbitControlsImpl>(null)
  useEffect(() => {
    // controls.reset() would restore the target saved before the target prop applied, so set both explicitly.
    if (!viewVersion || !controls.current) return
    controls.current.target.set(...focus)
    controls.current.object.position.set(...cameraPosition)
    controls.current.update()
  }, [viewVersion])
  useFrame(({ camera, size }) => {
    // Lens shift: lifts the floor clear of the dashboard panels without tilting the camera down.
    camera.setViewOffset(size.width, size.height, 0, size.height * .21, size.width, size.height)
  })

  return <>
    <color attach="background" args={['#0d1c2b']} />
    <fog attach="fog" args={['#0d1c2b', 25, 46]} />
    <hemisphereLight args={['#fff1e2', '#b58b73', 1.65]} />
    <directionalLight position={[-3, 3.64, 7]} intensity={2.15} color="#ffe3ca" castShadow={quality === 'high'}
      shadow-mapSize={[1024, 1024]} shadow-camera-left={-13} shadow-camera-right={13}
      shadow-camera-top={11} shadow-camera-bottom={-11} shadow-camera-far={26} shadow-normalBias={.045} />
    <pointLight position={[-6, 3, -3]} intensity={19} distance={9} color="#ffb772" />
    <pointLight position={[4, 2.8, 1.85]} intensity={12} distance={9} color="#ffcf99" />
    <pointLight position={[-.65, 2.31, 6.65]} intensity={8} distance={5.8} color="#ffe2c7" />
    <pointLight position={[2.88, 2.85, 4.88]} intensity={5.7} distance={5.2} color="#a7d9ff" />
    {(quality === 'high' || quality === 'medium') && <Environment resolution={128} frames={1} environmentIntensity={.32}>
      <Lightformer form="rect" intensity={2.6} color="#ffd9a8" position={[8, 4, 2]} scale={[9, 7]} target={[0, 0, 0]} />
      <Lightformer form="rect" intensity={1.8} color="#ffc38d" position={[-6, 5, 0]} scale={[10, 5]} target={[0, 0, 0]} />
    </Environment>}
    <directionalLight position={[14, 4, -2]} intensity={3.1} color="#ffcf94" />
    <Floor reflection={presets[quality].reflection} />
    <Box size={[room.width, .18, room.depth + 5]} at={[0, -.11, 2.35]} colour="#70513e" />
    <Box size={[22.2,.15,17.3]} at={[0,4.43,1.92]} colour="#23282e" glow="#242930" />
    {[-5.5,-3.8,-2.1,-.4,1.3,3,4.7,6.4,8.1].map(z => <group key={z}>
      <Box size={[21.7,.175,.185]} at={[0,4.28,z]} colour="#37393a" roughness={.42} metalness={.35} />
      {[-6.6,6.3].map(x => <group key={x} position={[x,4.14,z+.13]}>
        <Soft size={[2.36,.061,.11]} at={[0,0,0]} colour="#171f28" radius={.024} />
        <Box size={[2.29,.015,.077]} at={[0,-.036,0]} colour="#fff1d3" glow="#ffc98c" />
      </group>)}
    </group>)}
    {[-2.55,5.36].map(x => <group key={x} position={[x,4.08,-.4]} rotation-x={Math.PI/2}>
      <mesh><cylinderGeometry args={[.16,.16,11.85,18]} /><meshStandardMaterial color="#455158" metalness={.64} roughness={.4} /></mesh>
      {[-5.4,-3.8,-2.2,-.6,1,2.6,4.2,5.75].map(y => <mesh key={y} position-y={y}>
        <cylinderGeometry args={[.171,.171,.041,18]} /><meshStandardMaterial color="#667078" metalness={.6} roughness={.39} />
      </mesh>)}
    </group>)}
    <Box size={[room.width,room.height,.21]} at={[0,room.height / 2,-6.56]} colour="#434048" />
    <Box size={[.2,room.height,room.depth]} at={[-10.49,room.height / 2,-.15]} colour="#43434a" />
    <Box size={[10.1,3.88,.10]} at={[-.34,1.94,-6.41]} colour="#615047" map={oak} />
    <Batch entries={slats} maps={oakMaps} />
    <group position={[10.42,0,-1.01]}>
      <mesh position={[.072,2.16,0]} rotation-y={-Math.PI/2}>
        <planeGeometry args={[10.56,4.13]} /><meshBasicMaterial map={skyline} toneMapped={false} />
      </mesh>
      <Box size={[.043,4.12,10.5]} at={[0,2.16,0]} colour="#8ec4d6" opacity={.12} roughness={.15} metalness={.20} />
      {Array.from({length:8},(_,i) => <Box key={i} size={[.12,4.25,.073]} at={[0,2.155,-5.22+i*1.49]} colour="#26313a" metalness={.44} roughness={.31} />)}
      {[.09,3.62,4.245].map(y => <Box key={y} size={[.13,.078,10.60]} at={[0,y,0]} colour="#26313a" />)}
    </group>
    <group position={[7.52,2.14,-6.33]}>
      <mesh><planeGeometry args={[5.38,4.14]} /><meshBasicMaterial map={skyline} toneMapped={false} /></mesh>
      <Box size={[5.38,4.12,.028]} at={[0,0,.031]} colour="#9ecbe0" opacity={.09} roughness={.14} metalness={.17} />
      {[-2.7,-1.34,0,1.34,2.7].map(x => <Box key={x} size={[.073,4.20,.08]} at={[x,0,.071]} colour="#26313a" metalness={.35} roughness={.33} />)}
      {[-2.06,1.48,2.08].map(y => <Box key={y} size={[5.45,.083,.080]} at={[0,y,.076]} colour="#26313a" />)}
    </group>
    {cabins.map(cabin => <Cabin key={cabin.x} {...cabin} oak={oak} mark={mark} />)}
    <Furnishings oak={oak} fabric={fabric} marble={marble} />
    {([-9.2,5.8,9.5] as const).map((x,i) =>
      <Plant key={x} at={[x,0,[-2.1,-5.9,2.6][i]]}
        size={i === 0 ? 1.38 : 1.13} pot={i > 0 ? '#f1eee6' : '#d9c7ae'} trailing={i > 0} />)}
    {([[-9,3.02,-.7],[-2.62,3.05,-4.9],[4.7,3.02,-4.9],[9.6,3.02,-3.2],[9.6,3.04,-.55],[-8.3,3.2,3.4],[-6.2,3.3,4.9],[9.5,3.1,1.8],
      ...[-4.6,-2.2,.3,2.9,4.6].map(z => [9.75,3.35,z] as Point), ...[5.8,7.4,9.0].map(x => [x,3.35,-6.0] as Point)] as Point[]).map(at =>
      <group key={at.join(',')} position={at}>
        <Plant at={[0,0,0]} size={.67} pot="#b9ac94" trailing />
        <Box size={[.022,.70,.022]} at={[0,.52,0]} colour="#5b5049" />
      </group>)}
    <Plant at={[-8.76,0,4.1]} size={1.42} />
    <Plant at={[9.17,0,3.31]} size={1.58} />
    <Plant at={[-9.5,0,5.7]} size={1.75} />
    <Plant at={[9.7,0,5.6]} size={1.8} />

    {deskPlanters.map(([x, y, z]) =>
      <group key={`${x},${z}`} position={[x, y, z]}>
        <Shade at={[0,0,0]} size={[.57,.43]} />
        <Soft size={[.73,.92,.48]} at={[0,.46,0]} colour="#f1ede6" radius={.03} />
        <Box size={[.75,.012,.50]} at={[0,.012,0]} colour="#ffe1b6" glow="#ffb46e" />
        <Box size={[.63,.02,.39]} at={[0,.927,0]} colour="#4b4537" />
        <group position-y={.36}><Sway seed={x + z}>
          <OfficeProp name="potted_plant_01" at={[0,.22,0]} size={.76} foliageOnly fallback={null} />
          <SimplePlant at={[0,.06,.02]} size={.62} pot="#ece6dc" trailing />
        </Sway></group>
      </group>)}
    <RingLights />
    <Wordmark />
    {[-2.3, -1.8, -1.3, -.8, -.3, .2, .7, 1.2, 1.7, 2.2].map(z =>
      <Box key={z} size={[.07, 1.6, .09]} at={[-10.34, 2.12, z]} colour="#865a44" />)}
    <pointLight position={[-8.65, 2.7, 1.30]} intensity={6} distance={5} color="#ffbe8e" />
    <Neon reducedMotion={reducedMotion} />
    <OrbitControls ref={controls} makeDefault target={focus} enableDamping dampingFactor={.08}
      minDistance={3} maxDistance={15} minPolarAngle={.75} maxPolarAngle={1.53}
      minAzimuthAngle={-1.25} maxAzimuthAngle={.55} rotateSpeed={.6} zoomSpeed={.7} panSpeed={.6}
      onChange={event => {
        // Keep panning inside the room so the office never slides out of view.
        const { target } = event!.target as OrbitControlsImpl
        target.set(Math.min(8, Math.max(-8, target.x)), Math.min(2.4, Math.max(.4, target.y)), Math.min(4, Math.max(-5.5, target.z)))
      }} />
    {debug && <DebugScene director={director} />}
    {seats.map(({ id, desk, cabinet, facing }) => {
      const member = members.find(person => person.id === id)
      const active = member?.status === 'working'
      const actor = director.actors[id]
      return <group key={id}>
        <Desk at={desk} active={active} cabinet={cabinet} facing={facing} oak={oak} mark={mark} reducedMotion={reducedMotion} onSelect={member ? () => onSelect(id) : undefined} />
        <Chair at={anchors.desks[id].seat} actor={actor} facing={facing} />
        {actor && <AssetFallback fallback={null}><Suspense fallback={null}>
          <Person id={id} actor={actor} reducedMotion={reducedMotion} onSelect={() => onSelect(id)} />
        </Suspense></AssetFallback>}
      </group>
    })}
  </>
}

export function OfficeScene({ members, onSelect, debug = false, quality, displayScale, onFps, viewVersion = 0 }: { members: Member[]; onSelect: (id: string) => void; debug?: boolean; quality: Quality; displayScale: number; onFps?: (fps: number) => void; viewVersion?: number }) {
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
  const pixelRatio = window.devicePixelRatio * displayScale
  const dpr = quality === 'high' ? Math.max(1, Math.min(presets.high.dpr, pixelRatio)) : presets[quality].dpr
  return <Canvas dpr={dpr} shadows={quality === 'high'} gl={{ toneMapping: ACESFilmicToneMapping }} resize={{ offsetSize: true }} frameloop={hidden ? 'never' : 'always'}
    camera={{ position: cameraPosition, fov: 50, near: .1, far: 70 }}
    fallback={<p className="office-fallback">The 3D office needs WebGL. You can still use the team controls.</p>}>
    <Studio members={members} onSelect={onSelect} reducedMotion={reducedMotion} debug={debug} quality={quality} viewVersion={viewVersion} />
    <RenderQuality quality={quality} dpr={dpr} onFps={onFps} />
  </Canvas>
}
