import { useCallback, useMemo, useState } from 'react'
import demo from './demo.json'
import { presence, reactions } from './office'

export const officeTimeZone = 'Asia/Kolkata'

const officeDay = new Intl.DateTimeFormat('en-CA', {
  timeZone: officeTimeZone, year: 'numeric', month: '2-digit', day: '2-digit',
})

export function dayNumber(date) {
  const parts = Object.fromEntries(officeDay.formatToParts(date).map(({ type, value }) => [type, value]))
  return Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day)) / 86400000
}

const startDay = dayNumber(new Date())
const initialTasks = demo.tasks.map(task => ({ ...task, dueDay: startDay + task.dueOffset }))

export function useTeamPulse(now) {
  const [demoState, setDemoState] = useState({ statuses: {}, records: initialTasks })
  const today = dayNumber(now)
  const { statuses, records } = demoState
  const tasks = { completed: 0, inProgress: 0, review: 0, overdue: 0 }
  for (const task of records) {
    tasks[task.state !== 'completed' && task.dueDay < today ? 'overdue' : task.state]++
  }

  const projects = demo.projects.flatMap(project => {
    const assigned = records.filter(task => task.projectId === project.id)
    const done = assigned.filter(task => task.state === 'completed').length
    return assigned.length && done < assigned.length
      ? [{ ...project, progress: Math.round(done / assigned.length * 100) }]
      : []
  })
  // Stable identities, so the per-second clock tick doesn't re-render the 3D office.
  const members = useMemo(() => demo.members.map(member => ({ ...member, ...statuses[member.id] })), [statuses])
  const setDemoStatus = useCallback((id, value) => {
    if (!demo.members.some(member => member.id === id) || (!Object.hasOwn(presence, value) && !Object.hasOwn(reactions, value))) return
    const reaction = Object.hasOwn(reactions, value)
    setDemoState(previous => ({
      statuses: {
        ...previous.statuses,
        [id]: {
          status: reaction ? 'working' : value,
          reaction: reaction ? value : undefined,
          reactionVersion: (previous.statuses[id]?.reactionVersion ?? 0) + 1,
        },
      },
      records: value === 'completed' || value === 'overdue'
        ? previous.records.map(task => task.id !== id ? task : value === 'completed'
          ? { ...task, state: 'completed' }
          : { ...task, state: 'inProgress', dueDay: Math.min(task.dueDay, today - 1) })
        : previous.records,
    }))
  }, [today])
  const deadlines = records.filter(task => task.state !== 'completed' && task.dueDay >= today)
    .sort((a, b) => a.dueDay - b.dueDay)
    .slice(0, 3)

  return {
    isDemo: true,
    members,
    tasks,
    projects,
    deadlines,
    setDemoStatus,
  }
}
