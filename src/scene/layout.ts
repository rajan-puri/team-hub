export type Point = [number, number, number]

export const room = { width: 21, depth: 13, height: 4.39 }
export const cabins = [{ x: -7.7, z: -4.25 }, { x: -3.7, z: -4.25 }]
export const seats: { id: string; desk: Point; label: string }[] = [
  { id: 'dev', desk: [-7.7, 0, -4.6], label: 'Director cabin' },
  { id: 'arjun', desk: [-3.7, 0, -4.6], label: 'Creative cabin' },
  { id: 'meera', desk: [6.65, 0, 1.17], label: 'Brand desk' },
  { id: 'kabir', desk: [3.2, 0, .7], label: 'Development desk' },
  { id: 'ananya', desk: [6, 0, -.7], label: 'Content desk' },
  { id: 'rohan', desk: [8.85, 0, .55], label: 'Accounts desk' },
]
export const amenities: Record<string, Point> = {
  coffee: [1.1, 0, -4.95],
  fridge: [3.02, 0, -4.95],
  sofa: [-6.58, 0, 2.45],
  loungeTable: [-6.8, 0, 1.02],
  beanBag: [-6.65, 0, 3.78],
  meeting: [-3.78, 0, .60],
  windowStretch: [9.4, 0, -2.8],
}

export const anchors = {
  coffee: [1.74, 0, -3.45] as Point,
  fridge: [3.02, 0, -4.0] as Point,
  sofa: [-8.18, 0, 1.23] as Point,
  windowStretch: amenities.windowStretch,
  meetingApproach: [-1.95, 0, .60] as Point,
  meetingSeats: [[-4.60, 0, 1.75], [-3.78, 0, 1.75], [-2.88, 0, 1.75],
    [-4.60, 0, -.55], [-3.78, 0, -.55], [-2.88, 0, -.55]] as Point[],
  breakSpots: [[1.74, 0, -3.45], [3.02, 0, -4.0], [.55, 0, -3.15],
    [-8.18, 0, 1.23], [-6.4, 0, -.37], [-8.4, 0, -.5]] as Point[],
  desks: Object.fromEntries(seats.map(({ id, desk: [x, , z] }) => [
    id, { seat: [x, 0, z + .85] as Point, pullOut: [x, 0, z + 1.28] as Point },
  ])),
}
