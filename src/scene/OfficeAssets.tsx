import { Component, Suspense, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useGLTF } from '@react-three/drei'
import { RepeatWrapping, SRGBColorSpace, TextureLoader, type Texture } from 'three'
import type { Point } from './layout'

const root = `${import.meta.env.BASE_URL}assets/`

export class AssetFallback extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? this.props.fallback : this.props.children }
}

function Model({ name }: { name: string }) {
  const { scene } = useGLTF(`${root}models/${name}.glb`, `${root}decoders/draco/`)
  const model = useMemo(() => scene.clone(true), [scene])
  return <primitive object={model} />
}

export function OfficeProp({ name, at, size = 1, rotation = 0, fallback }: {
  name: string; at: Point; size?: number; rotation?: number; fallback: ReactNode
}) {
  return <AssetFallback fallback={fallback}>
    <Suspense fallback={fallback}>
      <group position={at} scale={size} rotation-y={rotation}><Model name={name} /></group>
    </Suspense>
  </AssetFallback>
}

export function useOfficeMaps(surface: 'oak' | 'concrete', width = 1, height = 1) {
  const [maps, setMaps] = useState<{ map?: Texture; normalMap?: Texture; roughnessMap?: Texture }>({})
  useEffect(() => {
    let active = true
    const loader = new TextureLoader()
    const loaded = ([
      ['map', 'diff'], ['normalMap', 'nor_gl'], ['roughnessMap', 'rough'],
    ] as const).map(([key, kind]) => loader.load(`${root}textures/office/${surface}-${kind}.webp`, texture => {
      if (!active) return
      if (key === 'map') texture.colorSpace = SRGBColorSpace
      texture.wrapS = texture.wrapT = RepeatWrapping
      texture.repeat.set(width, height)
      texture.anisotropy = 4
      setMaps(current => ({ ...current, [key]: texture }))
    }, undefined, () => {}))
    return () => { active = false; loaded.forEach(texture => texture.dispose()) }
  }, [surface, width, height])
  return maps
}
