// Percentages of the office image. Seated poses sit on the tabletop, standing poses on the floor.
export const desks = {
  arjun: { point: [69, 70], monitor: [79.6, 55.4], working: [72, 64.6, 45], break: [53, 73, 30], meeting: [11, 42.5, 13] },
  meera: { point: [91, 69], monitor: [98.5, 55], working: [93, 64.1, 38], break: [48, 68, 28], meeting: [15, 42.5, 12] },
  kabir: { point: [58, 54], monitor: [65, 46], working: [60, 50.3, 22], break: [45, 61, 24], meeting: [10, 42.5, 12] },
  ananya: { point: [74, 46], monitor: [83, 43], working: [75, 43.5, 17], break: [50, 59, 24], meeting: [16, 42.5, 12] },
  rohan: { point: [93, 52], monitor: [96, 45], working: [90, 49.2, 17], break: [54, 55, 21], meeting: [13, 42.5, 12] },
  dev: { point: [30, 47], working: [30, 41.4, 15], break: [40, 60, 24], meeting: [12.5, 42.5, 14] },
}

export const presence = {
  working: ['Working', '#32e4ad'],
  break: ['On break', '#f5c357'],
  meeting: ['In meeting', '#46bdf5'],
  offline: ['Offline', '#a0afbf'],
}

export function memberPoint(id, status) {
  const desk = desks[id]
  const pose = desk?.[status]
  if (status === 'break' && pose) return [pose[0], pose[1] + 2.5]
  if (status === 'meeting' && pose) return [pose[0], pose[1] + 3]
  return desk?.point
}
