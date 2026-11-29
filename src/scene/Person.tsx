import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html, useGLTF } from '@react-three/drei'
import { Bone, Box3, Matrix4, Mesh, Quaternion, SkinnedMesh, Vector3, type Group } from 'three'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import type { Actor } from './BehaviorDirector'
import { outfits, seats } from './layout'

const assets = `${import.meta.env.BASE_URL}assets/`
const xAxis = new Vector3(1, 0, 0)
const yAxis = new Vector3(0, 1, 0)
const zAxis = new Vector3(0, 0, 1)

// Room geometry uses metres. Heights vary per person so the team doesn't look cloned.
const statures: Record<string, number> = {
  dev: 1.80, kabir: 1.76, ishaan: 1.72, ananya: 1.66, rohan: 1.85, arjun: 1.83, priya: 1.63, meera: 1.69,
}
const sides = ['left', 'right'] as const

function palmFrame(forward: Vector3, back: Vector3, matrix: Matrix4, across = new Vector3()) {
  forward.normalize()
  back.addScaledVector(forward, -back.dot(forward)).normalize()
  return matrix.makeBasis(across.crossVectors(back, forward), back, forward)
}

export function Person({ id, actor, onSelect, reducedMotion }: {
  id: string; actor: Actor; onSelect: () => void; reducedMotion: boolean
}) {
  const desk = seats.find(seat => seat.id === id)!.desk
  const outfit = outfits[id]
  const { scene } = useGLTF(`${assets}models/arjun-avatar.glb`, `${assets}decoders/draco/`)
  const root = useRef<Group>(null)
  const posture = useRef<Group>(null)
  const bubble = useRef<HTMLSpanElement>(null)
  const drink = useRef<Group>(null)
  const lastOpacity = useRef(-1)
  const stride = useRef({ phase: 0, x: 0, z: 0 })
  const [rotation, swing, handPoint] = useMemo(() => [new Quaternion(), new Quaternion(), new Vector3()] as const, [])
  const contact = useMemo(() => ({
    shoulder: new Vector3(), elbow: new Vector3(), wrist: new Vector3(), target: new Vector3(),
    direction: new Vector3(), pole: new Vector3(), bend: new Vector3(), from: new Vector3(),
    to: new Vector3(), palm: new Matrix4(), world: new Quaternion(), local: new Quaternion(),
  }), [])
  const rig = useMemo(() => {
    const model = clone(scene)
    model.updateMatrixWorld(true)
    const box = new Box3()
    model.traverse(object => {
      if (!(object instanceof SkinnedMesh)) return
      object.computeBoundingBox()
      box.union(object.boundingBox!.clone().applyMatrix4(object.matrixWorld))
    })
    const centre = box.getCenter(new Vector3())
    const scale = (statures[id] ?? 1.78) / (box.max.y - box.min.y)
    const joints = new Map<string, { bone: Bone; bind: Quaternion; x: Vector3; y: Vector3; z: Vector3; side: number }>()
    const face: Mesh[] = []
    const surfaces = new Set<import('three').Material>()
    model.traverse(object => {
      if (object instanceof Bone) {
        const inverse = object.getWorldQuaternion(new Quaternion()).invert()
        const name = object.name.toLowerCase().replace(/^.*[:|]|mixamorig\d*|[^a-z]/g, '')
        joints.set(name, { bone: object, bind: object.quaternion.clone(),
          x: xAxis.clone().applyQuaternion(inverse), y: yAxis.clone().applyQuaternion(inverse),
          z: zAxis.clone().applyQuaternion(inverse), side: Math.sign(object.getWorldPosition(new Vector3()).x - centre.x) || 1 })
      }
      if (object instanceof Mesh) {
        // Clear cornea shells (alpha 0) would turn into white caps over the irises once the fade sets opacity to 1.
        if (!Array.isArray(object.material) && object.material.opacity === 0) { object.visible = false; return }
        object.castShadow = true
        object.receiveShadow = true
        object.material = Array.isArray(object.material) ? object.material.map(mat => mat.clone()) : object.material.clone()
        for (const material of Array.isArray(object.material) ? object.material : [object.material]) surfaces.add(material)
        if (object.morphTargetDictionary) face.push(object)
        if (outfit && object.name.includes('outfit_top') && !Array.isArray(object.material)) {
          const material = object.material as import('three').MeshStandardMaterial
          material.map = null
          material.color.set(outfit)
        }
      }
    })
    const calibration = model.getObjectByProperty('type', 'SkinnedMesh')?.parent?.userData ?? {}
    const hips = joints.get('hips')!.bone.getWorldPosition(new Vector3())
    const sitDrop = (hips.y - box.min.y) * scale - .59
    const palms = Object.fromEntries(sides.map(side => {
      const hand = joints.get(`${side}hand`)!.bone
      const forearm = joints.get(`${side}forearm`)!.bone
      const rest = hand.getWorldPosition(new Vector3()).sub(forearm.getWorldPosition(new Vector3()))
      const forward = calibration[`${side}_forward`]
      const back = calibration[`${side}_back`]
      const finger = forward ? new Vector3().fromArray(forward) : rest.setLength(.17 / scale)
      const reach = finger.length() * scale
      const frame = palmFrame(finger, back ? new Vector3().fromArray(back) : zAxis.clone(), new Matrix4())
      return [side, { reach, orientation: new Quaternion().setFromRotationMatrix(frame).invert()
        .multiply(hand.getWorldQuaternion(new Quaternion())) }]
    }))
    return { model, joints, palms, face, surfaces, scale, sitDrop, offset: new Vector3(-centre.x * scale, -box.min.y * scale, -centre.z * scale) }
  }, [scene, outfit, id])

  useFrame((_, delta) => {
    if (!root.current || !posture.current) return
    const { point, facing, visible, opacity, action, seat, time } = actor
    // Step phase follows distance walked (about 1.4 m per stride), so feet don't slide or shuffle.
    const gaitState = stride.current
    gaitState.phase += Math.hypot(point[0] - gaitState.x, point[2] - gaitState.z) * 4.5
    gaitState.x = point[0]
    gaitState.z = point[2]
    root.current.position.set(...point)
    root.current.rotation.y = facing
    root.current.visible = visible
    if (bubble.current) bubble.current.hidden = !visible || action !== 'help'
    if (!visible) return
    if (opacity !== lastOpacity.current) {
      for (const mat of rig.surfaces) {
        mat.opacity = opacity
        mat.transparent = opacity < .999
        mat.depthWrite = opacity >= .999
      }
      lastOpacity.current = opacity
    }

    const step = action === 'walking' ? Math.sin(gaitState.phase) : 0
    const gesture = reducedMotion ? 0 : Math.sin(time * 7)
    const atDesk = actor.destination.key === 'desk'
    const typing = atDesk && (action === 'typing' || action === 'stressed')
    const sipping = action === 'coffee' || action === 'energy'
    const blend = 1 - Math.exp(-delta * 9)
    const faceBlend = 1 - Math.exp(-delta * 5)
    const bounce = .035 * Math.abs(step)
    posture.current.position.y = -rig.sitDrop * seat + bounce + (action === 'celebrate' ? .027 * Math.max(0, gesture) : 0)

    function pose(name: string, pitch = 0, yaw = 0, roll = 0) {
      const joint = rig.joints.get(name)
      if (!joint) return
      rotation.copy(joint.bind)
        .multiply(swing.setFromAxisAngle(joint.x, pitch))
        .multiply(swing.setFromAxisAngle(joint.y, yaw))
        .multiply(swing.setFromAxisAngle(joint.z, roll))
      joint.bone.quaternion.slerp(rotation, blend)
    }

    pose('spine', typing ? .07 : .02 * seat, step * .06)
    pose('head', action === 'thinking' ? -.13 : action === 'phone' ? .23 : typing ? .055 : 0,
      action === 'help' ? -.25 : atDesk ? -.15 : .04 * step)
    for (const prefix of sides) {
      const arm = rig.joints.get(`${prefix}arm`)
      const right = prefix === 'right'
      const side = arm?.side ?? (right ? -1 : 1)
      const gait = step * (right ? 1 : -1)
      pose(`${prefix}upleg`, -.47 * gait - 1.40 * seat)
      pose(`${prefix}leg`, .62 * Math.max(0, gait) + 1.43 * seat)
      pose(`${prefix}foot`, -.17 * gait - .15 * seat)
      const raised = action === 'celebrate' || (action === 'help' && right)
      const checking = right && (sipping || action === 'phone' || action === 'thinking')
      pose(`${prefix}arm`, raised ? -1.75 + gesture * .11 : checking ? -.69 : -.45 * seat + .30 * gait,
        0, side * (raised ? .38 : -.66 + .12 * seat))
      pose(`${prefix}forearm`, raised ? -.75 : checking ? -1.25 : -.88 * seat)
      if (!typing) pose(`${prefix}hand`)
    }
    if (typing && seat > .95) {
      const { shoulder, elbow, wrist, target, direction, pole, bend, from, to, palm, world, local } = contact
      posture.current.updateWorldMatrix(true, true)
      function aim(joint: Bone, child: Bone, desired: Vector3) {
        joint.getWorldPosition(from)
        child.getWorldPosition(to)
        to.sub(from).normalize()
        from.subVectors(desired, from).normalize()
        world.setFromUnitVectors(to, from).multiply(joint.getWorldQuaternion(local))
        joint.quaternion.copy(joint.parent!.getWorldQuaternion(local).invert().multiply(world))
        joint.updateWorldMatrix(false, true)
      }
      for (const prefix of sides) {
        const upper = rig.joints.get(`${prefix}arm`)
        const lower = rig.joints.get(`${prefix}forearm`)
        const hand = rig.joints.get(`${prefix}hand`)
        if (!upper || !lower || !hand) continue
        upper.bone.getWorldPosition(shoulder)
        lower.bone.getWorldPosition(elbow)
        hand.bone.getWorldPosition(wrist)
        const upperLength = shoulder.distanceTo(elbow)
        const lowerLength = elbow.distanceTo(wrist)
        target.set(desk[0] - .12 + upper.side * .074, .93, desk[2] - .202 - rig.palms[prefix].reach)
        direction.subVectors(target, shoulder)
        const reach = Math.min(direction.length(), (upperLength + lowerLength) * .96)
        direction.normalize()
        const run = (upperLength ** 2 + reach ** 2 - lowerLength ** 2) / (2 * reach)
        pole.set(upper.side * .44, -1, -.12).applyAxisAngle(yAxis, facing)
        pole.addScaledVector(direction, -pole.dot(direction)).normalize()
        bend.copy(shoulder).addScaledVector(direction, run).addScaledVector(pole, Math.sqrt(Math.max(0, upperLength ** 2 - run ** 2)))
        aim(upper.bone, lower.bone, bend)
        aim(lower.bone, hand.bone, target)
        palmFrame(from.set(-upper.side * .10, -.09, 1), to.copy(yAxis), palm, direction)
        world.setFromRotationMatrix(palm).multiply(rig.palms[prefix].orientation)
        hand.bone.quaternion.slerp(hand.bone.parent!.getWorldQuaternion(local).invert().multiply(world), blend)
      }
    }
    const fingerTick = (phase: number) => typing && seat > .95 && !reducedMotion
      ? Math.max(0, Math.sin(time * (action === 'stressed' ? 23 : 13) + phase)) ** 3 : 0
    const blink = reducedMotion ? 0 : Math.max(0, 1 - Math.abs(time % 3.9 - 3.8) * 13)
    for (const mesh of rig.face) {
      const dictionary = mesh.morphTargetDictionary!
      const weights = mesh.morphTargetInfluences!
      for (const [name, weight] of [
        ['Smile', action === 'celebrate' ? 1 : action === 'smile' ? .72 : .06],
        ['Concern', action === 'stressed' ? 1 : action === 'help' ? .42 : 0],
        ['Blink', blink],
        ['LeftTap1', fingerTick(0)], ['LeftTap2', fingerTick(2.8)],
        ['RightTap1', fingerTick(1.5)], ['RightTap2', fingerTick(4.4)],
      ] as const) {
        if (dictionary[name] !== undefined) {
          const index = dictionary[name]
          weights[index] += (weight - weights[index]) * (name.includes('Tap') || name === 'Blink' ? 1 : faceBlend)
        }
      }
    }
    if (drink.current) {
      const hand = rig.joints.get('righthand')?.bone
      drink.current.visible = Boolean(hand && (sipping || action === 'phone'))
      if (hand && drink.current.visible) {
        hand.getWorldPosition(handPoint)
        root.current.worldToLocal(handPoint)
        drink.current.position.copy(handPoint).addScaledVector(yAxis, .041)
        drink.current.children.forEach((object, index) => {
          object.visible = index === 0 ? action === 'coffee' : index === 1 ? action === 'energy' : action === 'phone'
        })
      }
    }
  })

  return <group ref={root} visible={false} onClick={event => { event.stopPropagation(); onSelect() }}>
    <group ref={posture}>
      <group scale={rig.scale} position={rig.offset}><primitive object={rig.model} /></group>
      <Html position={[0, 1.79, 0]} center pointerEvents="none"><span ref={bubble} className="help-bubble" hidden>Needs help</span></Html>
    </group>
    <group ref={drink} visible={false}>
      <group>
        <mesh><cylinderGeometry args={[.044, .035, .084, 16]} /><meshStandardMaterial color="#e4cfab" /></mesh>
        <mesh position-x={.043}><torusGeometry args={[.024, .007, 8, 14]} /><meshStandardMaterial color="#e4cfab" /></mesh>
      </group>
      <mesh><cylinderGeometry args={[.034,.034,.11,16]} /><meshStandardMaterial color="#159884" metalness={.44} roughness={.3} /></mesh>
      <mesh><boxGeometry args={[.058,.105,.009]} /><meshStandardMaterial color="#284c65" emissive="#103552" /></mesh>
    </group>
  </group>
}
