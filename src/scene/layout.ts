export type Point = [number, number, number]

export const room = { width: 21, depth: 13, height: 4.39 }
export const cabins = [{ x: -7.7, z: -4.25 }, { x: -3.7, z: -4.25 }]
export const seats: { id: string; desk: Point; label: string; cabinet: boolean; facing: number }[] = [
  { id: 'dev', desk: [-7.7, 0, -4.6], label: 'Director cabin', cabinet: true, facing: 0 },
  { id: 'kabir', desk: [-3.7, 0, -4.6], label: 'Creative cabin', cabinet: true, facing: 0 },
  { id: 'meera', desk: [3.39, 0, 2.18], label: 'Brand desk', cabinet: false, facing: Math.PI },
  { id: 'arjun', desk: [.71, 0, 5.73], label: 'Creative desk', cabinet: false, facing: Math.PI },
  { id: 'ananya', desk: [5.85, 0, -2.2], label: 'Content desk', cabinet: false, facing: Math.PI },
  { id: 'rohan', desk: [6.83, 0, .48], label: 'Accounts desk', cabinet: false, facing: Math.PI },
]
export const foregroundDesk = { width: 2.60, offset: -.36 }
export const deskPlanters: Point[] = [[-1.56, 0, -2.87], [2.77, 0, 5.92], [1.71, 0, 2.39], [7.92, 0, .90]]

export const amenities: Record<string, Point> = {
  coffee: [2.28, 0, -4.95],
  fridge: [4.20, 0, -4.95],
  sofa: [-5.79, 0, 1.26],
  loungeTable: [-5.74, 0, 3.01],
  beanBag: [-4.29, 0, 3.46],
  rearSofa: [-.84, 0, -5.53],
  meeting: [7.79, 0, -4.62],
  windowStretch: [9.4, 0, -2.8],
}

const coffee: Point = [2.92, 0, -3.45]
const fridge: Point = [4.20, 0, -4.0]
const meeting: Point = amenities.meeting

export const anchors = {
  coffee,
  fridge,
  sofa: [-7.66, 0, 2.70] as Point,
  windowStretch: amenities.windowStretch,
  meetingApproach: [meeting[0] - 1.86, 0, meeting[2]] as Point,
  meetingSeats: [1.15, -1.15].flatMap(z => [-.82, 0, .90].map(x => [meeting[0] + x, 0, meeting[2] + z] as Point)),
  breakSpots: [coffee, fridge, [1.73, 0, -3.15],
    [-7.66, 0, 2.70], [-6.4, 0, -.37], [-8.4, 0, -.5]] as Point[],
  desks: Object.fromEntries(seats.map(({ id, facing, desk: [x, , z] }) => {
    const side = Math.cos(facing)
    return [id, { seat: [x, 0, z + side * .85] as Point, pullOut: [x, 0, z + side * 1.28] as Point, side }]
  })),
}
