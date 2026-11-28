export type Point = [number, number, number]

export const room = { width: 21, depth: 13, height: 4.39 }
export const cabins = [{ x: -7.7, z: -4.25 }, { x: -3.7, z: -4.25 }]
export const seats: { id: string; desk: Point; label: string; cabinet: boolean; facing: number }[] = [
  { id: 'dev', desk: [-7.7, 0, -4.6], label: 'Director cabin', cabinet: true, facing: 0 },
  { id: 'kabir', desk: [-3.7, 0, -4.6], label: 'Creative cabin', cabinet: true, facing: 0 },
  { id: 'meera', desk: [6.65, 0, 1.17], label: 'Brand desk', cabinet: false, facing: Math.PI },
  { id: 'arjun', desk: [2.87, 0, 2.70], label: 'Creative desk', cabinet: false, facing: Math.PI },
  { id: 'ananya', desk: [5.85, 0, -2.2], label: 'Content desk', cabinet: false, facing: Math.PI },
  { id: 'rohan', desk: [8.85, 0, -.15], label: 'Accounts desk', cabinet: false, facing: Math.PI },
]
export const amenities: Record<string, Point> = {
  coffee: [1.1, 0, -4.95],
  fridge: [3.02, 0, -4.95],
  sofa: [-6.72, 0, 1.46],
  loungeTable: [-6.40, 0, 3.25],
  beanBag: [-5.02, 0, 3.43],
  meeting: [-3.78, 0, .60],
  windowStretch: [9.4, 0, -2.8],
}

export const anchors = {
  coffee: [1.74, 0, -3.45] as Point,
  fridge: [3.02, 0, -4.0] as Point,
  sofa: [-8.42, 0, 2.68] as Point,
  windowStretch: amenities.windowStretch,
  meetingApproach: [-1.95, 0, .60] as Point,
  meetingSeats: [[-4.60, 0, 1.75], [-3.78, 0, 1.75], [-2.88, 0, 1.75],
    [-4.60, 0, -.55], [-3.78, 0, -.55], [-2.88, 0, -.55]] as Point[],
  breakSpots: [[1.74, 0, -3.45], [3.02, 0, -4.0], [.55, 0, -3.15],
    [-8.42, 0, 2.68], [-6.4, 0, -.37], [-8.4, 0, -.5]] as Point[],
  desks: Object.fromEntries(seats.map(({ id, facing, desk: [x, , z] }) => {
    const side = Math.cos(facing)
    return [id, { seat: [x, 0, z + side * .85] as Point, pullOut: [x, 0, z + side * 1.28] as Point, side }]
  })),
}
