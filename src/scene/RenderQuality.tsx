import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { Vector2 } from 'three'

export const presets = {
  low: { label: 'Low', dpr: .78, reflection: 0 },
  medium: { label: 'Medium', dpr: .9, reflection: 96 },
  high: { label: 'High', dpr: .84, reflection: 160 },
  tv: { label: 'TV-safe', dpr: .67, reflection: 0, cap: 30 },
} as const

export type Quality = keyof typeof presets

export function RenderQuality({ quality, onFps }: { quality: Quality; onFps?: (fps: number) => void }) {
  const { gl, scene, camera, size } = useThree()
  const composer = useRef<EffectComposer | null>(null)
  const antialias = useRef<ShaderPass | null>(null)
  const rendered = useRef({ last: -Infinity, since: 0, frames: 0 })
  useEffect(() => {
    rendered.current = { last: -Infinity, since: 0, frames: 0 }
    if (quality !== 'high') return
    const pipeline = new EffectComposer(gl)
    const straight = new RenderPass(scene, camera)
    const bloom = new UnrealBloomPass(new Vector2(), .25, .46, 1.25)
    const focus = new BokehPass(scene, camera, { focus: 13, aperture: .00010, maxblur: .003 })
    const output = new OutputPass()
    const edges = new ShaderPass(FXAAShader)
    antialias.current = edges
    for (const pass of [straight, focus, bloom, output, edges]) pipeline.addPass(pass)
    pipeline.setPixelRatio(presets.high.dpr)
    composer.current = pipeline
    return () => {
      composer.current = null
      antialias.current = null
      for (const pass of [straight, focus, bloom, output, edges]) pass.dispose()
      pipeline.dispose()
    }
  }, [camera, gl, quality, scene])
  useEffect(() => {
    composer.current?.setSize(size.width, size.height)
    antialias.current?.uniforms.resolution.value.set(
      1 / (size.width * presets.high.dpr), 1 / (size.height * presets.high.dpr),
    )
  }, [quality, size.width, size.height])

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
