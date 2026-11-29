import { anchors, seats, type Point } from './layout'
import { findPath } from './navigation'

export type Member = { id: string; name: string; status: string; reaction?: string; reactionVersion?: number }
export type Action = 'typing' | 'thinking' | 'phone' | 'coffee' | 'energy' | 'smile' | 'chill'
  | 'meeting' | 'celebrate' | 'stressed' | 'help' | 'stand' | 'sit' | 'walking' | 'yielding' | 'offline'

type Destination = { key: string; point: Point; seated: boolean; facing: number }
export type Actor = {
  point: Point; facing: number; seat: number; chair: number; seatFrom: number; chairFrom: number; visible: boolean; opacity: number; action: Action; time: number
  route: Point[]; destination: Destination; pending?: Destination; stage: 'rest' | 'stand' | 'walk' | 'sit'
  retryAt: number; reactionToken?: string; celebrationUntil: number
}

const deskDestination = (id: string): Destination => ({
  key: 'desk', point: anchors.desks[id].seat, seated: true, facing: anchors.desks[id].side > 0 ? 2.15 : .12,
})

export function createActor(id: string): Actor {
  const destination = deskDestination(id)
  return { point: [...destination.point], facing: destination.facing, seat: 1, chair: 0, seatFrom: 1, chairFrom: 0, visible: false, opacity: 0,
    action: 'offline', time: 0, route: [], destination, stage: 'rest', retryAt: 0, celebrationUntil: 0 }
}

function destinationFor(member: Member, actors: Record<string, Actor>): Destination {
  if (member.status !== 'break' && member.status !== 'meeting') return deskDestination(member.id)
  const category = member.status
  const assigned = actors[member.id].pending ?? actors[member.id].destination
  if (assigned.key.startsWith(category)) return assigned
  const available = category === 'break' ? anchors.breakSpots : anchors.meetingSeats
  const used = new Set(Object.entries(actors).filter(([id, actor]) => id !== member.id && actor.visible)
    .flatMap(([, actor]) => [actor.destination.key, actor.pending?.key]))
  const index = available.findIndex((_, slot) => !used.has(`${category}-${slot}`))
  if (index === -1) return actors[member.id].destination
  return { key: `${category}-${index}`, point: available[index], seated: category === 'meeting',
    facing: category === 'break' ? .28 : index >= 3 ? .22 : 2.15 }
}

function cosmetic(actor: Actor, member: Member, now: number): Action {
  if (actor.destination.key.startsWith('meeting')) return 'meeting'
  const seed = [...member.id].reduce((sum, letter) => sum + letter.charCodeAt(0), 0)
  if (actor.destination.key.startsWith('break')) {
    const choices: Action[] = ['coffee', 'energy', 'phone', 'chill']
    return choices[Math.floor((now + seed % 6) / 3) % choices.length]
  }
  if (member.reaction === 'help') return 'help'
  if (member.reaction === 'overdue') return 'stressed'
  if (actor.celebrationUntil === Infinity) actor.celebrationUntil = now + 2.8
  if (now < actor.celebrationUntil) return 'celebrate'
  const phase = (now + seed % 17) % 16
  if (phase < 10) return 'typing'
  if (phase < 11.8) return 'thinking'
  if (phase < 13.1) return 'phone'
  if (phase < 14.7) return 'coffee'
  return 'smile'
}

function setAction(actor: Actor, action: Action, delta: number) {
  actor.time = actor.action === action ? actor.time + delta : 0
  actor.action = action
}

const ease = (time: number) => {
  const t = Math.min(1, Math.max(0, time))
  return t * t * (3 - 2 * t)
}

const blendAngle = (a: number, b: number, delta: number) =>
  a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, delta * 10)

export class BehaviorDirector {
  readonly actors = Object.fromEntries(seats.map(({ id }) => [id, createActor(id)]))
  private now = 0
  private initialised = false

  update(members: Member[], delta: number) {
    // A single walker owns the aisle. Everyone else holds position as a dynamic obstacle.
    delta = Math.min(delta, .05)
    this.now += delta
    const now = this.now
    if (!this.initialised) {
      this.initialised = true
      for (const member of members) {
        if (this.actors[member.id] && member.status !== 'offline') {
          this.actors[member.id].visible = true
          this.actors[member.id].opacity = 1
          this.actors[member.id].chair = 1
        }
      }
    }
    for (const { id } of seats) {
      const actor = this.actors[id]
      const member = members.find(item => item.id === id)
      if (!member || member.status === 'offline') {
        if (actor.stage !== 'rest') {
          actor.destination = { key: 'paused', point: [...actor.point], seated: false, facing: actor.facing }
          actor.route = []
          actor.pending = undefined
          actor.stage = 'rest'
        }
        setAction(actor, 'offline', delta)
        actor.opacity = Math.max(0, actor.opacity - delta / .4)
        actor.visible = actor.opacity > 0
        actor.chair = Math.max(0, actor.chair - delta / .36)
        continue
      }
      if (!actor.visible) {
        if (Object.values(this.actors).some(other => other.stage !== 'rest')) continue
        const blocked = (point: Point) => Object.values(this.actors).some(other => other !== actor && other.visible &&
          Math.hypot(other.point[0] - point[0], other.point[2] - point[2]) < .74)
        if (blocked(actor.point)) {
          const home = deskDestination(id)
          if (blocked(home.point)) continue
          // An occupied return spot is resolved before fading the member back in.
          actor.point = [...home.point]
          actor.destination = home
          actor.facing = home.facing
          actor.seat = 1
        }
        actor.visible = true
      }
      actor.opacity = Math.min(1, actor.opacity + delta / .34)
      if (actor.stage === 'rest' && actor.destination.key === 'desk' && member.status === 'working') {
        actor.chair = Math.min(1, actor.chair + delta / .36)
      }
      const token = `${member.reaction ?? ''}:${member.reactionVersion ?? 0}`
      if (token !== actor.reactionToken) {
        actor.reactionToken = token
        actor.celebrationUntil = member.reaction === 'completed' ? Infinity : 0
      }
      const target = destinationFor(member, this.actors)
      if (actor.stage === 'rest') {
        if (target.key === actor.destination.key) setAction(actor, cosmetic(actor, member, now), delta)
        else {
          const moving = Object.values(this.actors).some(other => other !== actor && other.stage !== 'rest')
          if (!moving && now >= actor.retryAt) {
            const people = Object.values(this.actors).filter(other => other !== actor && other.visible).map(other => other.point)
            const chairs = seats.filter(seat => seat.id !== id).map(({ id }) => {
              const { seat: [x, , z], side } = anchors.desks[id]
              return [x, 0, z - side * (1 - this.actors[id].chair) * .30] as Point
            }).concat(anchors.meetingSeats.filter(point => point !== actor.destination.point && point !== target.point))
            const route = findPath(actor.point, target.point, people, chairs)
            if (route) {
              actor.pending = target
              actor.route = route
              actor.seatFrom = actor.seat
              actor.chairFrom = actor.chair
              actor.stage = actor.seat > .01 ? 'stand' : 'walk'
              setAction(actor, actor.stage === 'stand' ? 'stand' : 'walking', delta)
            } else {
              actor.retryAt = now + .65
              setAction(actor, 'yielding', delta)
            }
          } else setAction(actor, 'yielding', delta)
        }
      }
      if (actor.stage === 'stand') {
        setAction(actor, 'stand', delta)
        actor.seat = actor.seatFrom * (1 - ease(actor.time / .52))
        if (actor.destination.key === 'desk') actor.chair = actor.chairFrom * (1 - ease((actor.time - .20) / .39))
        if (actor.time >= .60) actor.stage = 'walk'
      }
      if (actor.stage === 'walk') {
        setAction(actor, 'walking', delta)
        const end = actor.route.at(-1)
        const distanceToEnd = end ? Math.hypot(end[0] - actor.point[0], end[2] - actor.point[2]) : 0
        const cruise = Math.min(1.4, .20 + actor.time * 2.4)
        let budget = Math.min(cruise, Math.max(.40, Math.sqrt(10 * distanceToEnd))) * delta
        while (budget > 0 && actor.route.length) {
          const step = actor.route[0]
          const x = step[0] - actor.point[0]
          const z = step[2] - actor.point[2]
          const length = Math.hypot(x, z)
          if (length > .001) {
            actor.facing = blendAngle(actor.facing, Math.atan2(x, z), delta)
            const stride = Math.min(budget, length)
            actor.point[0] += x * stride / length
            actor.point[2] += z * stride / length
            budget -= stride
            if (stride < length) break
          }
          actor.route.shift()
        }
        if (!actor.route.length && actor.pending) {
          actor.destination = actor.pending
          actor.pending = undefined
          actor.stage = actor.destination.seated ? 'sit' : 'rest'
          setAction(actor, actor.destination.seated ? 'sit' : cosmetic(actor, member, now), delta)
        }
      }
      if (actor.stage === 'sit') {
        setAction(actor, 'sit', delta)
        actor.facing = blendAngle(actor.facing, actor.destination.facing, delta)
        actor.seat = ease(actor.time / .60)
        if (actor.destination.key === 'desk') actor.chair = ease(actor.time / .52)
        if (actor.time >= .61) actor.stage = 'rest'
      }
      if (actor.stage === 'rest') actor.facing = blendAngle(actor.facing, actor.destination.facing, delta)
    }
  }
}
