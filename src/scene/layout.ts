export type Point = [number, number, number]

export const room = { width: 21, depth: 13, height: 4.39 }
export const cabins = [{ x: -7.7, z: -4.25 }, { x: -3.7, z: -4.25 }]
export const seats: { id: string; desk: Point; label: string }[] = [
  { id: 'dev', desk: [-7.7, 0, -4.6], label: 'Director cabin' },
  { id: 'arjun', desk: [-3.7, 0, -4.6], label: 'Creative cabin' },
  { id: 'meera', desk: [5.8, 0, 1.73], label: 'Brand desk' },
  { id: 'kabir', desk: [3.2, 0, .7], label: 'Development desk' },
  { id: 'ananya', desk: [6, 0, -.7], label: 'Content desk' },
  { id: 'rohan', desk: [8.7, 0, 1.5], label: 'Accounts desk' },
]
export const amenities: Record<string, Point> = {
  coffee: [1.1, 0, -4.95],
  fridge: [3.1, 0, -4.95],
  sofa: [-6.9, 0, 2.45],
  loungeTable: [-6.8, 0, 1.02],
  beanBag: [-4.9, 0, 2.3],
  meeting: [7.6, 0, -4.4],
  windowStretch: [9.4, 0, -2.8],
}

export const anchors = {
  coffee: [1.74, 0, -3.45] as Point,
  fridge: [3.1, 0, -3.45] as Point,
  sofa: [-6.9, 0, 1.82] as Point,
  windowStretch: amenities.windowStretch,
  meetingApproach: [7.6, 0, -2.67] as Point,
  meetingSeats: [[6.7, 0, -3.25], [7.6, 0, -3.25], [8.5, 0, -3.25],
    [6.7, 0, -5.55], [7.6, 0, -5.55], [8.5, 0, -5.55]] as Point[],
  breakSpots: [[1.74, 0, -3.45], [3.1, 0, -3.45], [.55, 0, -3.15],
    [-4.65, 0, .95], [-5.05, 0, -.32], [-7.9, 0, -.3]] as Point[],
  desks: Object.fromEntries(seats.map(({ id, desk: [x, , z] }) => [
    id, { seat: [x, 0, z + .85] as Point, pullOut: [x, 0, z + 1.28] as Point },
  ])),
}
