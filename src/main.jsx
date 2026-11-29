import { memo, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { dayNumber, officeTimeZone, useTeamPulse } from './useTeamPulse'
import { presence, reactions } from './office'
import { OfficeScene } from './scene/Office'
import { presets } from './scene/RenderQuality'
import './styles.css'

const width = 1920
const height = 1080
const clockFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: officeTimeZone, hour: '2-digit', minute: '2-digit',
})
const dateFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: officeTimeZone, weekday: 'short', day: 'numeric', month: 'short',
})
const deadlineFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'UTC', day: '2-digit', month: 'short',
})
const viewportScale = () => Math.min(window.innerWidth / width, window.innerHeight / height)
const temperatureUrl = 'https://api.open-meteo.com/v1/forecast?latitude=28.46&longitude=77.03&current=temperature_2m'

function Icon({ name, size = 24 }) {
  const paths = {
    team: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
    tasks: 'm12 2 10 5-10 5L2 7l10-5Zm10 10-10 5-10-5m20 5-10 5-10-5',
    projects: 'M3 5h6l2 2h9a1 1 0 0 1 1 1v11H3Z',
    calendar: 'M3 5h18v16H3zm0 5h18M7 2v5m10-5v5M7 15h2m3 0h2m3 0h1',
    enter: 'M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5',
    exit: 'M3 8h5V3m13 5h-5V3M8 21v-5H3m13 5v-5h5',
    weather: 'M8 2v2M2 8h2m.5-4.5L6 5m7-1.5L11.5 5M6 10a3 3 0 0 1 5-3m6 13H7a4 4 0 0 1-.4-8 6 6 0 0 1 11.3.3A4 4 0 0 1 17 20Z',
    coffee: 'M4 10h14v4a7 7 0 0 1-14 0v-4Zm14 1h2a2 2 0 0 1 0 4h-2M2 22h20M8 7c-2-2 2-3 0-5m5 5c-2-2 2-3 0-5',
  }
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
    <path d={paths[name]} />
  </svg>
}

function Brand() {
  return <div className="brand">
    <b aria-hidden="true">S</b><span>Savvy<br />Signature</span>
  </div>
}

function Header({ now, isDemo }) {
  const [temperature, setTemperature] = useState(null)
  const [fullscreen, setFullscreen] = useState(false)
  const [fullscreenError, setFullscreenError] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    async function refreshWeather() {
      try {
        const response = await fetch(temperatureUrl, { signal: controller.signal })
        if (!response.ok) throw new Error('Weather unavailable')
        const { current } = await response.json()
        setTemperature(Number.isFinite(current?.temperature_2m) ? Math.round(current.temperature_2m) : null)
      } catch {
        if (!controller.signal.aborted) setTemperature(null)
      }
    }
    refreshWeather()
    const refresh = window.setInterval(refreshWeather, 15 * 60 * 1000)
    const syncFullscreen = () => setFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', syncFullscreen)
    return () => {
      controller.abort()
      window.clearInterval(refresh)
      document.removeEventListener('fullscreenchange', syncFullscreen)
    }
  }, [])

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
      setFullscreenError(false)
    } catch {
      setFullscreenError(true)
    }
  }

  return <header className="topbar flex items-center justify-between">
    <div className="flex items-center gap-8">
      <Brand />
      <div className="top-divider" />
      <div>
        <div className="flex items-center gap-4"><h1>Team Pulse</h1><span className="live"><i />Live</span></div>
        <small className="muted">Real-time team activity, tasks and progress{isDemo && ' · Demo data'}</small>
      </div>
    </div>
    <div className="flex items-center gap-8">
      <time dateTime={now.toISOString()} className="clock"><strong>{clockFormat.format(now)}</strong><small>{dateFormat.format(now)} · IST</small></time>
      <div className="top-divider" />
      <div className="weather flex items-center gap-3">
        <Icon name="weather" size={34} />
        <div><strong>{temperature === null ? '—' : `${temperature}°C`}</strong>
          <small>Gurugram · <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a></small>
        </div>
      </div>
      <button className="square" type="button" onClick={toggleFullscreen}
        aria-label={fullscreen ? 'Exit fullscreen' : 'Enter fullscreen'} title={fullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}>
        <Icon name={fullscreen ? 'exit' : 'enter'} size={27} />
      </button>
      {fullscreenError && <span className="fullscreen-error" role="status">Fullscreen unavailable on this device</span>}
    </div>
  </header>
}

const Office = memo(function Office({ members, setDemoStatus, displayScale }) {
  const [selected, setSelected] = useState(null)
  const [debug, setDebug] = useState(false)
  const [quality, setQuality] = useState('medium')
  const [fps, setFps] = useState(null)
  const [viewVersion, setViewVersion] = useState(0)
  const metrics = new URLSearchParams(window.location.search).has('metrics')
  const trigger = useRef(null)
  const member = members.find(item => item.id === selected)
  const reaction = member && reactions[member.reaction]
  function selectMember(id) {
    setSelected(current => current === id ? null : id)
  }

  function closeCard() {
    setSelected(null)
    trigger.current?.focus()
  }

  return <section className="office absolute inset-0" aria-label="Virtual office"
    onKeyDown={event => { if (event.key === 'Escape' && member) closeCard() }}>
    <div className="office-canvas"><OfficeScene displayScale={displayScale} members={members} onSelect={selectMember} debug={debug} quality={quality} onFps={metrics ? setFps : undefined} viewVersion={viewVersion} /></div>
    <div className="office-roster" aria-label="Team members">
      {members.map(({ id, name, status }) => {
        const [label, colour] = presence[status]
        return <button key={id} type="button" className="hotspot" style={{ '--status': colour }}
          aria-label={`${name}, ${label}`} aria-expanded={selected === id}
          aria-controls={selected === id ? 'member-card' : undefined}
          onClick={event => { trigger.current = event.currentTarget; selectMember(id) }}>
          <i /><span>{name.split(' ')[0]}</span>
        </button>
      })}
      <div className="quality-tools">
        <button type="button" className="hotspot" onClick={() => setViewVersion(version => version + 1)}>Reset view</button>
        {metrics && <output aria-label="Rendered frames per second"><span>{fps ?? '—'}</span> fps</output>}
        <label><span className="sr-only">Scene quality</span>
          <select value={quality} onChange={event => { setQuality(event.target.value); setFps(null) }}>
            {Object.entries(presets).map(([id, preset]) => <option key={id} value={id}>{preset.label}</option>)}
          </select>
        </label>
      </div>
      {import.meta.env.DEV && <button type="button" className="hotspot debug-toggle"
        aria-pressed={debug} onClick={() => setDebug(value => !value)}>Debug paths</button>}
    </div>
    {member && <aside className="member-card" id="member-card" aria-label={member.name}>
      <button className="square close" type="button" onClick={closeCard} aria-label="Close member card">×</button>
      <strong>{member.name}</strong><p>{member.role}</p>
      <div className="member-status">
        <i style={{ background: reaction?.colour ?? presence[member.status][1] }} />
        <span>{reaction?.primary ?? presence[member.status][0]}</span>
        {reaction?.flag && <span className="member-flag" style={{ '--flag': reaction.colour }}>{reaction.flag}</span>}
      </div>
      {setDemoStatus && <label className="demo-status">Demo status
        <select value={member.reaction ?? member.status} onChange={event => setDemoStatus(member.id, event.target.value)}>
          {Object.entries(presence).map(([status, [label]]) => <option key={status} value={status}>{label}</option>)}
          <optgroup label="Task reactions">
            {Object.entries(reactions).map(([value, { primary, flag }]) => <option key={value} value={value}>{flag ? `${primary} · ${flag}` : primary}</option>)}
          </optgroup>
        </select>
      </label>}
    </aside>}
  </section>
})

function Panel({ title, icon, children }) {
  return <section className="panel">
    <h2 className="flex items-center gap-3"><Icon name={icon} />{title}</h2>
    {children}
  </section>
}

function Donut({ rows, figure, caption }) {
  const total = rows.reduce((sum, row) => sum + row.value, 0)
  let offset = 0
  return <div className="donut-layout">
    <div className="chart" aria-hidden="true">
      <svg viewBox="0 0 120 120">
        <circle cx="60" cy="60" r="52" fill="none" stroke="#ffffff1a" strokeWidth="12" />
        {rows.map(({ label, value, colour }) => {
          const share = total ? value / total * 100 : 0
          const start = offset
          offset += share
          return share > 0 && <circle key={label} cx="60" cy="60" r="52" fill="none" stroke={colour}
            strokeWidth="12" pathLength="100" strokeDasharray={`${share} ${100 - share}`}
            strokeDashoffset={-start} transform="rotate(-90 60 60)" />
        })}
      </svg>
      <div><strong>{figure}</strong><small>{caption}</small></div>
    </div>
    <span className="sr-only">{figure} {caption}</span>
    <ul className="legend">{rows.map(({ label, value, colour }) =>
      <li key={label}><i style={{ background: colour }} /><span>{label}</span><strong>{value}</strong></li>)}</ul>
  </div>
}

const taskTypes = [
  ['completed', 'Completed', '#30d158'],
  ['inProgress', 'In progress', '#0a84ff'],
  ['review', 'Review', '#ffd60a'],
  ['overdue', 'Overdue', '#ff453a'],
]
const projectColours = ['#30d158', '#64d2ff', '#bf5af2']

function Panels({ data, now }) {
  const teamRows = Object.entries(presence).map(([status, [label, colour]]) => ({
    label, colour, value: data.members.filter(member => member.status === status).length,
  }))
  const taskRows = taskTypes.map(([key, label, colour]) => ({ label, colour, value: data.tasks[key] }))
  const totalTasks = taskRows.reduce((sum, row) => sum + row.value, 0)
  const completed = totalTasks ? Math.round(data.tasks.completed / totalTasks * 100) : 0
  const today = dayNumber(now)

  return <div className="panels grid grid-cols-4">
    <Panel title="Team Overview" icon="team"><Donut rows={teamRows} figure={data.members.length} caption="Team members" /></Panel>
    <Panel title="Task Progress" icon="tasks"><Donut rows={taskRows} figure={`${completed}%`} caption="Completed" /></Panel>
    <Panel title="Active Projects" icon="projects">
      {!data.projects.length && <p className="panel-empty">No active projects</p>}
      <ul className="projects">{data.projects.map(({ name, progress }, index) =>
        <li key={name}>
          <div className="flex justify-between gap-3"><span>{name}</span><strong>{progress}%</strong></div>
          <progress value={progress} max={100} aria-label={name} style={{ '--bar': projectColours[index % projectColours.length] }} />
        </li>)}</ul>
    </Panel>
    <Panel title="Upcoming Deadlines" icon="calendar">
      {!data.deadlines.length && <p className="panel-empty">No upcoming deadlines</p>}
      <ul className="deadlines">{data.deadlines.map(({ title, dueDay }, index) => {
        const date = new Date(dueDay * 86400000)
        const remaining = dueDay - today
        const countdown = remaining < 0 ? 'Overdue' : remaining === 0 ? 'Today' : `${remaining} ${remaining === 1 ? 'day' : 'days'}`
        return <li key={title}>
          <time dateTime={date.toISOString().slice(0, 10)}>{deadlineFormat.format(date)}</time>
          <span>{title}</span><strong className={remaining <= 0 ? 'urgent' : ''} style={{ '--tag': projectColours[index % projectColours.length] }}>{countdown}</strong>
        </li>
      })}</ul>
    </Panel>
  </div>
}

function App() {
  const [scale, setScale] = useState(viewportScale)
  const [now, setNow] = useState(() => new Date())
  const data = useTeamPulse(now)
  useEffect(() => {
    const resize = () => setScale(viewportScale())
    window.addEventListener('resize', resize)
    const clock = window.setInterval(() => setNow(new Date()), 1000)
    return () => {
      window.removeEventListener('resize', resize)
      window.clearInterval(clock)
    }
  }, [])

  return <main className="stage" style={{ width, height, transform: `translate(-50%, -50%) scale(${scale})` }}>
    <Office displayScale={scale} members={data.members} setDemoStatus={data.setDemoStatus} />
    <Header now={now} isDemo={data.isDemo} />
    <Panels data={data} now={now} />
  </main>
}

createRoot(document.getElementById('root')).render(<App />)
