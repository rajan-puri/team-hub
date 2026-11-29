import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { Vector2 } from 'three'

export const presets = {
  low: { label: 'Low', dpr: .78, reflection: 0 },
  medium: { label: 'Medium', dpr: 1, reflection: 0 },
  high: { label: 'High', dpr: 1.5, reflection: 160 },
  tv: { label: 'TV-safe', dpr: .67, reflection: 0, cap: 30 },
} as const

export type Quality = keyof typeof presets

export function RenderQuality({ quality, dpr, onFps }: { quality: Quality; dpr: number; onFps?: (fps: number) => void }) {
  const { gl, scene, camera, size } = useThree()
  const composer = useRef<EffectComposer | null>(null)
  const rendered = useRef({ last: -Infinity, since: 0, frames: 0 })
  useEffect(() => {
    rendered.current = { last: -Infinity, since: 0, frames: 0 }
    if (quality !== 'high') return
    const pipeline = new EffectComposer(gl)
    const straight = new RenderPass(scene, camera)
    const bloom = new UnrealBloomPass(new Vector2(), .14, .27, 1.45)
    const output = new OutputPass()
    for (const pass of [straight, bloom, output]) pipeline.addPass(pass)
    composer.current = pipeline
    return () => {
      composer.current = null
      for (const pass of [straight, bloom, output]) pass.dispose()
      pipeline.dispose()
    }
  }, [camera, gl, quality, scene])
  useEffect(() => {
    composer.current?.setPixelRatio(dpr)
    composer.current?.setSize(size.width, size.height)
  }, [quality, dpr, size.width, size.height])

  useFrame((_, delta) => {
    const now = performance.now()
    const counter = rendered.current
    if (quality === 'tv' && now - counter.last < 1000 / presets.tv.cap - 2) return
    if (composer.current) composer.current.render(delta)
    else gl.render(scene, camera)
    counter.last = now
    if (!onFps) return
    if (!counter.since || delta > .25) {
      counter.since = now
      counter.frames = 0
    }
    if (now - counter.since >= 3000) {
      onFps(Math.round(counter.frames * 1000 / (now - counter.since)))
      counter.since = now
      counter.frames = 0
    }
    counter.frames++
  }, 1)
  return null
}
