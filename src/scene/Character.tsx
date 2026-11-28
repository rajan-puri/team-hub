import { RoundedBox } from '@react-three/drei'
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

export function Character({ id, position, seated = true, facing = 2.5, onSelect }: {
  id: string; position: Point; seated?: boolean; facing?: number; onSelect: () => void
}) {
  const look = looks[id] ?? { skin: '#b97d5a', hair: '#332824', top: '#449688' }
  const height = seated ? .52 : .87
  return <group position={position} rotation-y={facing} scale={look.size ?? 1}
    onClick={event => { event.stopPropagation(); onSelect() }}>
    <group position-y={height}>
      <Oval at={[0, 0, 0]} size={[.21, .17, .16]} colour="#233347" />
      {[-1, 1].map(side => <group key={side} position-x={side * .124}>
        <Oval at={[0, seated ? -.07 : -.25, seated ? .18 : 0]}
          size={[.104, seated ? .105 : .29, seated ? .27 : .105]} colour="#233347" />
        <group position={[0, seated ? -.11 : -.38, seated ? .36 : 0]}>
          <Oval at={[0, -.17, 0]} size={[.083, .24, .082]} colour="#233347" />
          <Oval at={[0, seated ? -.37 : -.43, .045]} size={[.095, .065, .15]} colour="#152331" />
        </group>
      </group>)}
      <group position-y={.11}>
        <RoundedBox args={[.46, .49, .31]} radius={.115} smoothness={3} position-y={.22}>
          <meshStandardMaterial color={look.top} />
        </RoundedBox>
        {look.jacket && <Oval at={[0, .29, .154]} size={[.065, .16, .02]} colour="#dae5eb" />}
        {[-1, 1].map(side => <group key={side} position={[side * .237, .34, 0]} rotation-z={side * .14}>
          <Oval at={[0, -.10, .04]} size={[.084, .16, .085]} colour={look.jacket ?? look.top} />
          <group position={[0, -.22, .06]} rotation-x={seated ? -1.15 : -.14}>
            <Oval at={[0, -.10, 0]} size={[.071, .14, .071]} colour={look.jacket ?? look.top} />
            <Oval at={[0, -.24, .012]} size={[.063, .078, .043]} colour={look.skin} />
          </group>
        </group>)}
        <Oval at={[0, .49, 0]} size={[.085, .115, .083]} colour={look.skin} />
        <group position-y={.70}>
          {look.style === 'long' && <Oval at={[0, -.085, -.082]} size={[.266, .308, .144]} colour={look.hair} />}
          <Oval at={[0, .018, 0]} size={[.209, .235, .187]} colour={look.skin} />
          <Oval at={[0, .145, -.037]} size={[.221, look.style === 'short' ? .107 : .15, .191]} colour={look.hair} />
          {look.style === 'bun' && <Oval at={[0, .255, -.129]} size={[.112, .102, .10]} colour={look.hair} />}
          {[-1, 1].map(side => <group key={side} position-x={side * .09}>
            <Oval at={[0, .02, .166]} size={[.046, .048, .03]} colour="#f4eae1" />
            <Oval at={[0, .02, .189]} size={[.025, .033, .013]} colour="#302132" />
            <Oval at={[0, .079, .155]} size={[.052, .013, .013]} colour={look.hair} />
            {look.glasses && <mesh position={[0, .02, .194]}>
              <torusGeometry args={[.059, .009, 8, 20]} /><meshStandardMaterial color="#233344" />
            </mesh>}
          </group>)}
          {look.glasses && <Oval at={[0, .026, .192]} size={[.04, .009, .01]} colour="#233344" />}
          <Oval at={[0, -.012, .18]} size={[.041, .044, .04]} colour={look.skin} />
          {look.beard && <Oval at={[0, -.13, .066]} size={[.166, .106, .109]} colour={look.hair} />}
          <Oval at={[0, -.093, .162]} size={[.059, .011, .013]} colour={look.beard ? '#ce936c' : '#874d41'} />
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
