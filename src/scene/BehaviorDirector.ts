import { anchors, seats, type Point } from './layout'
import { findPath } from './navigation'

export type Member = { id: string; name: string; status: string; reaction?: string; reactionVersion?: number }
export type Action = 'typing' | 'thinking' | 'phone' | 'coffee' | 'energy' | 'smile' | 'chill'
  | 'meeting' | 'celebrate' | 'stressed' | 'help' | 'stand' | 'sit' | 'walking' | 'yielding' | 'offline'

type Destination = { key: string; point: Point; seated: boolean; facing: number }
export type Actor = {
  point: Point; facing: number; seat: number; chair: number; visible: boolean; action: Action; time: number
  route: Point[]; destination: Destination; pending?: Destination; stage: 'rest' | 'stand' | 'walk' | 'sit'
  retryAt: number; reactionToken?: string; celebrationUntil: number
}

const deskDestination = (id: string): Destination => ({
  key: 'desk', point: anchors.desks[id].seat, seated: true, facing: id === 'dev' || id === 'arjun' ? 2.15 : 2.30,
})

export function createActor(id: string): Actor {
  const destination = deskDestination(id)
  return { point: [...destination.point], facing: destination.facing, seat: 1, chair: 0, visible: false,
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
          this.actors[member.id].chair = 1
        }
      }
    }
    for (const { id } of seats) {
      const actor = this.actors[id]
      const member = members.find(item => item.id === id)
      if (!member || member.status === 'offline') {
        if (actor.visible) Object.assign(actor, createActor(id))
        continue
      }
      if (!actor.visible) {
        const home = deskDestination(id)
        const occupied = Object.values(this.actors).some(other => other !== actor && other.visible &&
          Math.hypot(other.point[0] - home.point[0], other.point[2] - home.point[2]) < .74)
        if (occupied || Object.values(this.actors).some(other => other.stage !== 'rest')) continue
        actor.visible = true
        actor.chair = 1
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
              const [x, , z] = anchors.desks[id].seat
              return [x, 0, z - (1 - this.actors[id].chair) * .30] as Point
            }).concat(anchors.meetingSeats.filter(point => point !== actor.destination.point && point !== target.point))
            const route = findPath(actor.point, target.point, people, chairs)
            if (route) {
              actor.pending = target
              actor.route = route
              actor.stage = actor.destination.seated ? 'stand' : 'walk'
              setAction(actor, actor.destination.seated ? 'stand' : 'walking', delta)
            } else {
              actor.retryAt = now + .65
              setAction(actor, 'yielding', delta)
            }
          } else setAction(actor, 'yielding', delta)
        }
      }
      if (actor.stage === 'stand') {
        setAction(actor, 'stand', delta)
        actor.seat = Math.max(0, 1 - actor.time / .46)
        if (actor.destination.key === 'desk') actor.chair = Math.max(0, 1 - Math.max(0, actor.time - .22) / .35)
        if (actor.time >= .60) actor.stage = 'walk'
      }
      if (actor.stage === 'walk') {
        setAction(actor, 'walking', delta)
        const step = actor.route[0]
        if (step) {
          const x = step[0] - actor.point[0]
          const z = step[2] - actor.point[2]
          const length = Math.hypot(x, z)
          if (length > .01) {
            actor.facing = blendAngle(actor.facing, Math.atan2(x, z), delta)
            const fraction = Math.min(1, 2.75 * delta / length)
            actor.point[0] += x * fraction
            actor.point[2] += z * fraction
          }
          if (length <= .01) actor.route.shift()
        } else if (actor.pending) {
          actor.destination = actor.pending
          actor.pending = undefined
          actor.stage = actor.destination.seated ? 'sit' : 'rest'
          setAction(actor, actor.destination.seated ? 'sit' : cosmetic(actor, member, now), delta)
        }
      }
      if (actor.stage === 'sit') {
        setAction(actor, 'sit', delta)
        actor.facing = blendAngle(actor.facing, actor.destination.facing, delta)
        actor.seat = Math.min(1, actor.time / .55)
        if (actor.destination.key === 'desk') actor.chair = Math.min(1, actor.time / .48)
        if (actor.time >= .56) actor.stage = 'rest'
      }
      if (actor.stage === 'rest') actor.facing = blendAngle(actor.facing, actor.destination.facing, delta)
    }
  }
}
