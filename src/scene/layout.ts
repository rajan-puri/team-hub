export type Point = [number, number, number]

export const room = { width: 21, depth: 13, height: 4.39 }
export const cabins = [{ x: -7.7, z: -4.25 }, { x: -3.7, z: -4.25 }]
export const seats: { id: string; desk: Point; label: string; cabinet: boolean; facing: number }[] = [
  { id: 'dev', desk: [-7.7, 0, -3.95], label: 'Director cabin', cabinet: true, facing: Math.PI },
  { id: 'kabir', desk: [-3.7, 0, -3.95], label: 'Creative cabin', cabinet: true, facing: Math.PI },
  { id: 'ishaan', desk: [-1.6, 0, .3], label: 'Motion desk', cabinet: false, facing: Math.PI },
  { id: 'ananya', desk: [1.05, 0, .3], label: 'Content desk', cabinet: false, facing: Math.PI },
  { id: 'rohan', desk: [3.7, 0, .3], label: 'Accounts desk', cabinet: false, facing: Math.PI },
  { id: 'arjun', desk: [-1.6, 0, 3.2], label: 'Creative desk', cabinet: false, facing: Math.PI },
  { id: 'priya', desk: [1.05, 0, 3.2], label: 'UX desk', cabinet: false, facing: Math.PI },
  { id: 'meera', desk: [3.7, 0, 3.2], label: 'Brand desk', cabinet: false, facing: Math.PI },
]
// White planter boxes at the row ends and between desks, as in the reference.
export const deskPlanters: Point[] = [[-2.85, 0, .3], [4.95, 0, .3], [-2.85, 0, 3.2], [4.95, 0, 3.2]]
// Clothing tint per person until each member has their own avatar GLB.
export const outfits: Record<string, string> = {
  dev: '#9aa6b8', kabir: '#5f8f6a', ishaan: '#4b5563', ananya: '#d8b24a', rohan: '#20262e',
  priya: '#6c8fb3', meera: '#9e4f63',
}

export const amenities: Record<string, Point> = {
  coffee: [2.28, 0, -4.95],
  fridge: [4.20, 0, -4.95],
  rearSofa: [-.84, 0, -5.53],
  meeting: [7.79, 0, -4.62],
  // Front lounge from the reference: curved teal sofa, round table and pouf on a rug.
  sofa: [-8.0, 0, .9],
  loungeTable: [-6.0, 0, 1.4],
  beanBag: [-5.8, 0, .2],
  windowStretch: [9.4, 0, -2.8],
}

const coffee: Point = [2.92, 0, -3.45]
const fridge: Point = [4.20, 0, -4.0]
const meeting: Point = amenities.meeting

export const anchors = {
  coffee,
  fridge,
  sofa: [-4.9, 0, 1.0] as Point,
  windowStretch: amenities.windowStretch,
  meetingApproach: [meeting[0] - 1.86, 0, meeting[2]] as Point,
  meetingSeats: [1.15, -1.15].flatMap(z => [-.82, 0, .90].map(x => [meeting[0] + x, 0, meeting[2] + z] as Point)),
  breakSpots: [coffee, fridge, [1.73, 0, -3.15],
    [-4.9, 0, 1.0], [-6.4, 0, -.37], [-8.4, 0, -.5]] as Point[],
  desks: Object.fromEntries(seats.map(({ id, facing, desk: [x, , z] }) => {
    const side = Math.cos(facing)
    return [id, { seat: [x, 0, z + side * .85] as Point, pullOut: [x, 0, z + side * 1.28] as Point, side }]
  })),
}
