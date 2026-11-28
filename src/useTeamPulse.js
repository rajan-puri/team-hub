import { useState } from 'react'
import demo from './demo.json'

export const officeTimeZone = 'Asia/Kolkata'

const officeDay = new Intl.DateTimeFormat('en-CA', {
  timeZone: officeTimeZone, year: 'numeric', month: '2-digit', day: '2-digit',
})

export function dayNumber(date) {
  const parts = Object.fromEntries(officeDay.formatToParts(date).map(({ type, value }) => [type, value]))
  return Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day)) / 86400000
}
const startDay = dayNumber(new Date())

const sample = {
  ...demo,
  isDemo: true,
  deadlines: demo.deadlines.map(({ title, daysFromStart }) => ({
    title,
    dueDay: startDay + daysFromStart,
  })),
}

export function useTeamPulse() {
  const [statuses, setStatuses] = useState({})
  return {
    ...sample,
    members: sample.members.map(member => ({ ...member, status: statuses[member.id] ?? member.status })),
    setDemoStatus: (id, status) => setStatuses(previous => ({ ...previous, [id]: status })),
  }
}
