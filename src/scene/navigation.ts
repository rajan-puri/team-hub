import { amenities, cabins, deskPlanters, foregroundDesk, room, seats, type Point } from './layout'

const step = .25
const radius = .34
const width = Math.floor(room.width / step) + 1
const depth = Math.floor(room.depth / step) + 1

// Footprints mirror the visible furniture. The front wall of each cabin leaves its door open.
const fixtures = [
  ...seats.map(({ id, desk: [x, , z] }) => id === 'arjun'
    ? [x - foregroundDesk.offset, z, foregroundDesk.width / 2, .47]
    : [x, z, .89, .47]),
  ...cabins.flatMap(({ x, z }) => [
    [x - 1.79, z, .045, 1.50], [x + 1.79, z, .045, 1.50],
    [x - .56, z + 1.48, 1.21, .035],
    [x - .94, z - 1.22, .68, .19],
  ]),
  ...([
    ['coffee', 1.48, .43], ['fridge', .40, .37], ['sofa', 1.65, .59],
    ['rearSofa', .94, .34], ['loungeTable', .74, .74], ['beanBag', .52, .50], ['meeting', 1.34, .62],
  ] as const).map(([name, halfX, halfZ]) => [amenities[name][0], amenities[name][2], halfX, halfZ]),
  ...deskPlanters.map(([x, , z]) => [x, z, .37, .24]),
  [-6.70, 1.83, .44, .54], [-8.76, 4.1, .32, .32], [9.17, 3.31, .32, .32],
  ...([-9.2, .2, 5.8, 9.5].map((x, i) => [x, [-2.1, -2.85, -5.9, 2.6][i], .25, .25])),
]

function isClear(x: number, z: number, people: Point[], chairs: Point[]) {
  if (Math.abs(x) > room.width / 2 - radius || z < -6.55 + radius || z > 6.35 - radius) return false
  if (fixtures.some(([cx, cz, halfX, halfZ]) =>
    Math.hypot(Math.max(0, Math.abs(x - cx) - halfX), Math.max(0, Math.abs(z - cz) - halfZ)) < radius)) return false
  if (chairs.some(p => Math.hypot(p[0] - x, p[2] - z) < .54)) return false
  return !people.some(p => Math.hypot(p[0] - x, p[2] - z) < .74)
}

const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[2] - b[2])

function segmentClear(a: Point, b: Point, people: Point[], chairs: Point[]) {
  const samples = Math.max(1, Math.ceil(distance(a, b) / .08))
  for (let i = 1; i <= samples; i++) {
    const t = i / samples
    if (!isClear(a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t, people, chairs)) return false
  }
  return true
}

const point = (id: number): Point => [(id % width) * step - room.width / 2, 0, Math.floor(id / width) * step - room.depth / 2]

function connect(anchor: Point, people: Point[], chairs: Point[]) {
  const col = Math.round((anchor[0] + room.width / 2) / step)
  const row = Math.round((anchor[2] + room.depth / 2) / step)
  const candidates: number[] = []
  for (let z = Math.max(0, row - 2); z <= Math.min(depth - 1, row + 2); z++) {
    for (let x = Math.max(0, col - 2); x <= Math.min(width - 1, col + 2); x++) {
      const id = z * width + x
      if (segmentClear(anchor, point(id), people, chairs)) candidates.push(id)
    }
  }
  return candidates.sort((a, b) => distance(point(a), anchor) - distance(point(b), anchor))
}

export function findPath(from: Point, to: Point, people: Point[], chairs: Point[]): Point[] | null {
  if (!isClear(to[0], to[2], people, chairs)) return null
  if (segmentClear(from, to, people, chairs)) return [to]

  const starts = connect(from, people, chairs)
  const goals = new Set(connect(to, people, chairs))
  if (!starts.length || !goals.size) return null

  const open = new Set(starts)
  const cost = new Map(starts.map(id => [id, distance(from, point(id))]))
  const previous = new Map<number, number>()
  while (open.size) {
    let current = -1
    let score = Infinity
    for (const id of open) {
      const estimate = cost.get(id)! + distance(point(id), to)
      if (estimate < score) { current = id; score = estimate }
    }
    if (goals.has(current)) {
      const route: Point[] = [to]
      for (let id: number | undefined = current; id !== undefined; id = previous.get(id)) route.unshift(point(id))
      const smooth: Point[] = []
      let last = from
      while (route.length) {
        let next = route.length - 1
        while (next > 0 && !segmentClear(last, route[next], people, chairs)) next--
        last = route[next]
        smooth.push(last)
        route.splice(0, next + 1)
      }
      return smooth
    }
    open.delete(current)

    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = current % width + dx
      const z = Math.floor(current / width) + dz
      if (x < 0 || x >= width || z < 0 || z >= depth) continue
      const id = z * width + x
      const nextCost = cost.get(current)! + step
      if (nextCost >= (cost.get(id) ?? Infinity) || !segmentClear(point(current), point(id), people, chairs)) continue
      cost.set(id, nextCost)
      previous.set(id, current)
      open.add(id)
    }
  }
  return null
}
