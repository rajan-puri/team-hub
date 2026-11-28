import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Mesh, type Group, type Material } from 'three'
import type { Actor } from './BehaviorDirector'
import { Html, Line, RoundedBox } from '@react-three/drei'
import type { Point } from './layout'

type Appearance = {
  skin: string
  hair: string
  top: string
  size?: number
  style?: 'bun' | 'long' | 'short'
  beard?: boolean
  glasses?: boolean
  headphones?: boolean
  jacket?: string
}

const looks: Record<string, Appearance> = {
  arjun: { skin: '#ba7b59', hair: '#292029', top: '#526489', jacket: '#ded1b7', beard: true, size: 1.04 },
  meera: { skin: '#bd805d', hair: '#302028', top: '#84b6ea', style: 'bun', glasses: true },
  kabir: { skin: '#ae7250', hair: '#261b24', top: '#8798ad', headphones: true, size: 1.01 },
  ananya: { skin: '#cd9063', hair: '#392522', top: '#e2b75d', style: 'long', size: .97 },
  rohan: { skin: '#9e6447', hair: '#261b19', top: '#414b59', size: 1.02 },
  dev: { skin: '#a76d4f', hair: '#312620', top: '#6e7d8b', jacket: '#6e7d8b', style: 'short', size: 1.05 },
}

function Oval({ at, size, colour }: { at: Point; size: Point; colour: string }) {
  return <mesh position={at} scale={size}>
    <sphereGeometry args={[1, 20, 12]} />
    <meshStandardMaterial color={colour} roughness={.72} />
  </mesh>
}

export function Character({ id, actor, onSelect, reducedMotion }: {
  id: string; actor: Actor; onSelect: () => void; reducedMotion: boolean
}) {
  const look = looks[id] ?? { skin: '#b97d5a', hair: '#332824', top: '#449688' }
  const scale = 1.5 * (look.size ?? 1)
  const root = useRef<Group>(null)
  const pelvis = useRef<Group>(null)
  const head = useRef<Group>(null)
  const legs = useRef<Group[]>([])
  const thighs = useRef<Group[]>([])
  const shins = useRef<Group[]>([])
  const shoulders = useRef<Group[]>([])
  const elbows = useRef<Group[]>([])
  const brows = useRef<Group[]>([])
  const props = useRef<Group[]>([])
  const smile = useRef<Group>(null)
  const frown = useRef<Group>(null)
  const helpBubble = useRef<HTMLSpanElement>(null)
  const renderedOpacity = useRef(-1)
  const materials = useRef<Map<Material, { transparent: boolean; depthWrite: boolean; opacity: number }>>(new Map())
  const posture = (from: number, to: number) => from + (to - from) * actor.seat

  useFrame((_, delta) => {
    if (!root.current || !pelvis.current || !head.current) return
    root.current.position.set(...actor.point)
    root.current.rotation.y = actor.facing
    root.current.visible = actor.visible
    if (renderedOpacity.current !== actor.opacity) {
      if (!materials.current.size) root.current.traverse(node => {
        if (!(node instanceof Mesh)) return
        for (const material of Array.isArray(node.material) ? node.material : [node.material]) {
          const { transparent, depthWrite, opacity } = material
          materials.current.set(material, { transparent, depthWrite, opacity })
        }
      })
      for (const [material, original] of materials.current) {
        material.opacity = original.opacity * actor.opacity
        material.transparent = original.transparent || actor.opacity < 1
        material.depthWrite = original.depthWrite && actor.opacity === 1
      }
      renderedOpacity.current = actor.opacity
    }
    if (helpBubble.current) helpBubble.current.hidden = !actor.visible || actor.action !== 'help'
    if (!actor.visible) return

    const { action, time, seat } = actor
    const sway = (from: number, to: number) => from + (to - from) * Math.min(1, delta * 11)
    const walking = action === 'walking'
    const stress = action === 'stressed'
    const victory = action === 'celebrate'
    const sip = action === 'coffee' || action === 'energy'
    const phone = action === 'phone'
    const help = action === 'help'
    const gesture = !reducedMotion || walking
    const bob = walking ? Math.abs(Math.sin(time * 13)) * .037 : victory && gesture ? Math.sin(time * 9) * .025 : 0
    pelvis.current.position.y = (posture(.87, .52) + bob) / scale
    head.current.rotation.y = sway(head.current.rotation.y, posture(.12, -1.18) + (stress && gesture ? Math.sin(time * 6) * .10 : 0))
    head.current.rotation.x = sway(head.current.rotation.x, phone ? .28 : action === 'thinking' ? .14 : sip ? -.10 : 0)
    if (smile.current) smile.current.visible = !stress
    if (frown.current) frown.current.visible = stress
    props.current.forEach((item, index) => { item.visible = index === 0 ? action === 'coffee' : index === 1 ? action === 'energy' : phone })
    for (let index = 0; index < 2; index++) {
      const side = index ? 1 : -1
      const gait = walking && gesture ? Math.sin(time * 13) * side : 0
      const typing = (action === 'typing' || stress) && gesture ? Math.sin(time * (stress ? 23 : 12) + side) * .09 : 0
      legs.current[index].rotation.x = gait * .39
      legs.current[index].scale.z = posture(1, .87)
      thighs.current[index].position.set(0, posture(-.25, -.07), posture(0, .18))
      thighs.current[index].scale.set(.104, posture(.29, .105), posture(.105, .27))
      shins.current[index].position.set(0, posture(-.38, -.11), posture(0, .36))
      shins.current[index].rotation.x = Math.max(0, -gait) * .32
      let arm = -gait * .30
      let elbow = posture(-.14, -1.15) + typing
      let outward = side * .14
      if (victory || (help && side === 1)) {
        arm = -2.54 + (victory && gesture ? Math.sin(time * 11) * .28 : 0)
        elbow = -.65
        outward = side * .32
      } else if (side === 1 && (sip || phone || action === 'thinking')) {
        arm = sip ? -.84 : -.58
        elbow = sip ? -1.8 : phone ? -1.14 : -1.58
        outward = .36
      } else if (action === 'chill' && gesture) arm = Math.sin(time * 1.5) * .14
      shoulders.current[index].rotation.x = sway(shoulders.current[index].rotation.x, arm)
      shoulders.current[index].rotation.z = sway(shoulders.current[index].rotation.z, outward)
      elbows.current[index].rotation.x = sway(elbows.current[index].rotation.x, elbow)
      brows.current[index].rotation.z = sway(brows.current[index].rotation.z, side * (stress ? .46 : seat > .5 ? -.14 : .12))
    }
  }, 0)

  return <group ref={root} visible={actor.visible} scale={scale}
    onClick={event => { event.stopPropagation(); onSelect() }}>
    <Html position={[0, 1.48, 0]} center pointerEvents="none"><span ref={helpBubble} className="help-bubble" hidden>Needs help</span></Html>
    <group ref={pelvis}>
      <Oval at={[0, 0, 0]} size={[.21, .17, .16]} colour="#233347" />
      {[-1, 1].map((side, index) => <group key={side} position-x={side * .124} scale-y={1 / scale}
        ref={node => { if (node) legs.current[index] = node }}>
        <group ref={node => { if (node) thighs.current[index] = node }}>
          <Oval at={[0, 0, 0]} size={[1, 1, 1]} colour="#233347" />
        </group>
        <group ref={node => { if (node) shins.current[index] = node }}>
          <Oval at={[0, -.17, 0]} size={[.083, .24, .082]} colour="#233347" />
          <Oval at={[0, -.40, .045]} size={[.095, .065, .15]} colour="#152331" />
        </group>
      </group>)}
      <group position-y={.11}>
        <RoundedBox args={[.46, .49, .31]} radius={.115} smoothness={3} position-y={.22}>
          <meshStandardMaterial color={look.top} />
        </RoundedBox>
        {look.jacket && <Oval at={[0, .29, .154]} size={[.065, .16, .02]} colour="#dae5eb" />}
        {[-1, 1].map((side, index) => <group key={side} position={[side * .237, .34, 0]} rotation-z={side * .14}
          ref={node => { if (node) shoulders.current[index] = node }}>
          <Oval at={[0, -.10, .04]} size={[.084, .16, .085]} colour={look.jacket ?? look.top} />
          <group position={[0, -.22, .06]} ref={node => { if (node) elbows.current[index] = node }}>
            <Oval at={[0, -.10, 0]} size={[.071, .14, .071]} colour={look.jacket ?? look.top} />
            <Oval at={[0, -.24, .012]} size={[.063, .078, .043]} colour={look.skin} />
            {side === 1 && <group position={[0, -.255, .071]}>
              <group visible={false} ref={node => { if (node) props.current[0] = node }}>
                <mesh><cylinderGeometry args={[.054, .045, .10, 12]} /><meshStandardMaterial color="#e8c197" /></mesh>
                <mesh position={[.058, 0, 0]}><torusGeometry args={[.028, .009, 6, 12]} /><meshStandardMaterial color="#e8c197" /></mesh>
              </group>
              <group visible={false} ref={node => { if (node) props.current[1] = node }}>
                <mesh><cylinderGeometry args={[.045, .045, .12, 12]} /><meshStandardMaterial color="#41d7c2" metalness={.35} /></mesh>
              </group>
              <group visible={false} ref={node => { if (node) props.current[2] = node }}>
                <RoundedBox args={[.085, .134, .018]} radius={.01} smoothness={2}><meshStandardMaterial color="#203d52" emissive="#287a8a" emissiveIntensity={.6} /></RoundedBox>
              </group>
            </group>}
          </group>
        </group>)}
        <Oval at={[0, .49, 0]} size={[.085, .115, .083]} colour={look.skin} />
        <group position-y={.70} ref={head}>
          {look.style === 'long' && <Oval at={[0, -.085, -.082]} size={[.266, .308, .144]} colour={look.hair} />}
          <Oval at={[0, .018, 0]} size={[.209, .235, .187]} colour={look.skin} />
          <Oval at={[0, .145, -.037]} size={[.221, look.style === 'short' ? .107 : .15, .191]} colour={look.hair} />
          {look.style === 'bun' && <Oval at={[0, .255, -.129]} size={[.112, .102, .10]} colour={look.hair} />}
          {[-1, 1].map((side, index) => <group key={side} position-x={side * .09}>
            <Oval at={[0, .02, .169]} size={[.044, .046, .025]} colour="#fff5eb" />
            <Oval at={[.006, .018, .195]} size={[.025, .032, .012]} colour="#50302a" />
            <Oval at={[.008, .018, .204]} size={[.014, .023, .009]} colour="#211b25" />
            <Oval at={[.002, .031, .210]} size={[.008, .009, .004]} colour="#fff5ea" />
            <group position={[0, .084, .158]} ref={node => { if (node) brows.current[index] = node }}>
              <Oval at={[0, 0, 0]} size={[.053, .014, .014]} colour={look.hair} />
            </group>
            <Oval at={[side * .034, -.047, .147]} size={[.028, .019, .013]} colour={look.skin} />
            {look.glasses && <mesh position={[0, .02, .194]}>
              <torusGeometry args={[.059, .009, 8, 20]} /><meshStandardMaterial color="#233344" />
            </mesh>}
          </group>)}
          {look.glasses && <Oval at={[0, .026, .192]} size={[.04, .009, .01]} colour="#233344" />}
          <Oval at={[0, -.012, .18]} size={[.041, .044, .04]} colour={look.skin} />
          {look.beard && <Oval at={[0, -.13, .066]} size={[.166, .106, .109]} colour={look.hair} />}
          <group ref={smile}><Line points={[[-.055, -.085, .171], [-.03, -.099, .183], [.002, -.104, .186],
            [.034, -.097, .183], [.058, -.080, .169]]}
            color={look.beard ? '#d99572' : '#874d41'} lineWidth={1.75} /></group>
          <group ref={frown} visible={false}><Line points={[[-.055, -.104, .171], [-.025, -.09, .186], [.006, -.087, .190], [.03, -.094, .185], [.053, -.111, .171]]} color="#874d41" lineWidth={1.85} /></group>
          {[-1, 1].map(side => <Oval key={side} at={[side * .206, -.01, -.016]}
            size={[.042, .063, .047]} colour={look.headphones ? '#203447' : look.skin} />)}
          {look.headphones && <mesh position={[0, .014, -.022]}>
            <torusGeometry args={[.222, .021, 8, 24, Math.PI]} /><meshStandardMaterial color="#203447" />
          </mesh>}
        </group>
      </group>
    </group>
  </group>
}
