import { useEffect, useState } from 'react'
import { today, currentQuarter, quarterElapsed, uid, todaysCompanies, rankTasks, reasonFor, metricSummary, weekStart, addDays, spawnRepeat } from '../store.js'
import { WeekStrip } from './Calendar.jsx'
import Timer from '../components/Timer.jsx'
import Progress from '../components/Progress.jsx'
import Ring from '../components/Ring.jsx'

const moods = ['Low', 'Okay', 'Good']
const toMin = (t) => { const [h, m] = (t || '00:00').split(':').map(Number); return h * 60 + m }

export default function Today({ state, update, go, cal }) {
  const meetings = (cal?.events || []).filter((e) => e.start.slice(0, 10) === today())
  const d = today()
  const q = currentQuarter()
  const [now, setNow] = useState(new Date())
  useEffect(() => { const i = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(i) }, [])
  const checkin = state.checkins.find((c) => c.date === d) || {}
  const focus = state.tasks.filter((t) => t.focusDate === d && !t.done).sort((a, b) => toMin(a.when || '23:59') - toMin(b.when || '23:59'))
  const doneToday = state.tasks.filter((t) => t.doneAt === d)
  const [currentId, setCurrentId] = useState(null)
  const [stepDraft, setStepDraft] = useState('')
  const [breaking, setBreaking] = useState(false)
  const [dumpDraft, setDumpDraft] = useState('')
  const addDump = () => { if (!dumpDraft.trim()) return; update((s) => { s.dump.unshift({ id: uid(), text: dumpDraft.trim(), createdAt: d }); return s }); setDumpDraft('') }
  const dumpToTask = (item) => update((s) => { s.tasks.unshift({ id: uid(), title: item.text, companyId: (todaysCompanies(s.companies)[0] || s.companies[0]).id, goalId: null, estimateMin: 15, spentMin: 0, done: false, focusDate: null, createdAt: d }); s.dump = s.dump.filter((x) => x.id !== item.id); return s })
  const binDump = (id) => update((s) => { s.dump = s.dump.filter((x) => x.id !== id); return s })
  const current = focus.find((t) => t.id === currentId) || focus[0]
  const backlog = rankTasks(state.tasks.filter((t) => !t.done && t.focusDate !== d), state.companies)
  const owners = todaysCompanies(state.companies)
  const spentBy = (cid) => state.tasks.filter((t) => t.companyId === cid && (t.focusDate === d || t.doneAt === d)).reduce((a, t) => a + (t.spentMin || 0), 0)
  const urgent = state.tasks.filter((t) => !t.done && t.focusDate !== d && ['urgent', 'overdue', 'due today'].includes(reasonFor(t, state.companies)))
  const urgentCount = state.tasks.filter((t) => !t.done && t.urgent).length
  const cap = state.settings.dailyCap || 3
  const company = (id) => state.companies.find((c) => c.id === id) || {}
  const hour = now.getHours()
  const greeting = hour < 12 ? 'Morning' : hour < 17 ? 'Afternoon' : 'Evening'
  const dayStart = toMin(state.settings.dayStart || '09:00'), dayEnd = toMin(state.settings.dayEnd || '17:30')
  const nowMin = hour * 60 + now.getMinutes()
  const dayPct = Math.min(1, Math.max(0, (nowMin - dayStart) / (dayEnd - dayStart)))
  const leftMin = Math.max(0, dayEnd - nowMin)
  const plannedMin = focus.reduce((a, t) => a + Math.max(0, (t.estimateMin || 0) - (t.spentMin || 0)), 0)
  const allDone = focus.length === 0 && doneToday.length > 0
  const listFull = focus.length + doneToday.length >= cap
  const week7 = addDays(d, 7)
  const deadlines = state.tasks.filter((t) => !t.done && t.dueDate && t.dueDate <= week7).sort((a, b) => a.dueDate.localeCompare(b.dueDate))
  const kpis = state.companies.flatMap((c) => state.metrics.filter((m) => m.companyId === c.id).slice(0, 2).map((m) => ({ c, m, ...metricSummary(m) })))
  const dateLine = now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })

  const setCheck = (part, patch) => update((s) => {
    let c = s.checkins.find((x) => x.date === d)
    if (!c) { c = { date: d }; s.checkins.push(c) }
    c[part] = { ...(c[part] || {}), ...patch }
    return s
  })
  const edit = (id, fn) => update((s) => { fn(s.tasks.find((t) => t.id === id), s); return s })
  const addFocus = (id) => edit(id, (t) => { t.focusDate = d })
  const removeFocus = (id) => edit(id, (t) => { t.focusDate = null })
  const tick = (id) => edit(id, (t) => { t.spentMin = (t.spentMin || 0) + 1 })
  const addStep = (id) => { if (!stepDraft.trim()) return; edit(id, (t) => { t.steps = [...(t.steps || []), { id: uid(), text: stepDraft.trim(), done: false }] }); setStepDraft('') }
  const toggleStep = (id, sid) => edit(id, (t) => { const s = t.steps.find((x) => x.id === sid); s.done = !s.done })
  const finish = (id, extraMin) => update((s) => {
    const t = s.tasks.find((t) => t.id === id)
    t.done = true; t.doneAt = d
    t.spentMin = Math.round((t.spentMin || 0) + (extraMin % 1))
    spawnRepeat(s, t)
    if (t.goalId) {
      const g = s.goals.find((g) => g.id === t.goalId)
      if (g && g.taskLinked) { const l = s.tasks.filter((x) => x.goalId === g.id); g.progress = Math.round((l.filter((x) => x.done).length / l.length) * 100) }
    }
    return s
  })
  const summary = () => {
    const lines = [new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }), '',
      'Done:', ...doneToday.map((t) => `  ✓ ${t.title} (${company(t.companyId).name}${t.spentMin ? `, ${t.spentMin} min` : ''})`),
      ...(focus.length ? ['', 'Carried over:', ...focus.map((t) => `  • ${t.title}`)] : []),
      ...(checkin.evening?.win ? ['', `Went well: ${checkin.evening.win}`] : []),
      ...(checkin.evening?.tomorrow ? [`First thing tomorrow: ${checkin.evening.tomorrow}`] : [])]
    navigator.clipboard?.writeText(lines.join('\n'))
    setCheck('evening', { copied: true })
  }

  return (
    <div className="stack">
      <div className="row" style={{ alignItems: 'flex-end' }}>
        <div className="grow">
          <p className="small muted" style={{ marginBottom: '0.3rem' }}>{dateLine}</p>
          <h1>{greeting}, {state.settings.name || 'you'}.</h1>
        </div>
        <div className="daybar">
          <div className="row" style={{ gap: '0.5rem' }}>
            <strong className="now">{now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</strong>
            <span className="small muted">{leftMin > 0 ? `${Math.floor(leftMin / 60)}h ${leftMin % 60}m left today` : 'day done'}</span>
            <span className="grow" />
            {state.companies.map((c) => <span key={c.id} className="tag"><i className="dot" style={{ background: c.colour }} />{spentBy(c.id)}m</span>)}
          </div>
          <div className="bar thin"><i style={{ width: `${dayPct * 100}%`, background: 'var(--pink)' }} /></div>
          <div className="row" style={{ gap: '0.5rem', marginTop: '0.5rem' }}>
          {owners.length === 1
            ? <span className="pill" style={{ background: owners[0].colour, color: '#fff' }}>{owners[0].name} day</span>
            : <span className="pill">Both companies today</span>}
          {urgentCount > 0 && <span className="pill dark">{urgentCount} urgent</span>}
          {urgent.length - urgentCount > 0 && <span className="pill pink">{urgent.length - urgentCount} due today</span>}
          {!checkin.morning?.mood && <div className="mood" style={{ marginLeft: 'auto' }}>{moods.map((m) => <button key={m} onClick={() => setCheck('morning', { mood: m })}>{m}</button>)}</div>}
          </div>
        </div>
      </div>

      <div>
        <div className="block-head"><h2>Going out this week</h2><button className="quiet small" onClick={() => go('calendar')}>Open calendar</button></div>
        <WeekStrip state={state} update={update} start={weekStart()} compact events={cal?.events} />
      </div>

      <div className="two">
        <div className="stack">
          {current ? (
            <div className="focus">
              <Timer key={current.id} estimateMin={current.estimateMin} spentMin={current.spentMin || 0} pomodoro={state.settings.pomodoro !== false}
                onTick={() => tick(current.id)} onDone={(m) => finish(current.id, m)}
                render={({ ring, controls, breakBox }) => (
                  <>
                    {ring}
                    <div className="focus-body">
                      <span className="tag"><i className="dot" style={{ background: company(current.companyId).colour }} />{company(current.companyId).name}{current.when ? ` · ${current.when}` : ''}</span>
                      <div className="task-title">{current.urgent && <span className="urgent" style={{ verticalAlign: 'middle', marginRight: 8 }}>urgent</span>}{current.title}</div>
                      {(current.assignee || current.notes) && <div className="small muted">{current.assignee && <span className="assignee" style={{ marginRight: 8 }}>{current.assignee}</span>}{current.notes && <span className="notes" style={{ display: 'inline' }}>{current.notes}</span>}</div>}
                      {(current.steps || []).length > 0 && (
                        <ul className="steps">{current.steps.map((s) => <li key={s.id} className={s.done ? 'done' : ''}><button className={'check' + (s.done ? ' on' : '')} onClick={() => toggleStep(current.id, s.id)}>{s.done ? '✓' : ''}</button>{s.text}</li>)}</ul>
                      )}
                      {breaking || (current.steps || []).length > 0
                        ? <div className="row" style={{ marginTop: '0.4rem' }}>
                            <input placeholder="Next small step" value={stepDraft} onChange={(e) => setStepDraft(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addStep(current.id)} style={{ maxWidth: 300 }} />
                            <button className="quiet" onClick={() => addStep(current.id)}>Add</button>
                          </div>
                        : <button className="quiet small" style={{ paddingLeft: 0, alignSelf: 'flex-start' }} onClick={() => setBreaking(true)}>Break it into steps</button>}
                      {breakBox}
                    </div>
                    <div className="focus-actions">{controls}</div>
                  </>
                )} />
            </div>
          ) : allDone ? (
            <div className="focus celebrate">
              <div className="focus-body"><div className="task-title">That is the list done.</div>
              <p className="muted">{state.settings.reward ? `You said the reward was ${state.settings.reward}. Go and have it.` : 'Anything else today is a bonus, not a debt.'}</p></div>
            </div>
          ) : (
            <div className="focus">
              <div className="focus-body"><div className="task-title">Nothing on yet.</div>
              <p className="muted">Add something from the right and it will show up here with a timer.</p></div>
            </div>
          )}

          <div>
            <div className="block-head"><h2>Today</h2><span className="small muted">{focus.length + doneToday.length} of {cap}{plannedMin ? ` · ${plannedMin} min left` : ''}</span></div>
            <div className="list">
              {[...focus, ...doneToday].map((t) => (
                <div key={t.id} className={'item' + (t.done ? ' done' : ' clickable') + (current?.id === t.id ? ' current' : '')} onClick={() => !t.done && setCurrentId(t.id)}>
                  <button className={'check' + (t.done ? ' on' : '')} aria-label="Mark done" onClick={(e) => { e.stopPropagation(); !t.done && finish(t.id, 0) }}>{t.done ? '✓' : ''}</button>
                  <i className="dot" style={{ background: company(t.companyId).colour }} />
                  <span className="title">{t.urgent && !t.done && <span className="urgent" style={{ marginRight: 6 }}>urgent</span>}{t.title}{t.assignee && <span className="assignee" style={{ marginLeft: 6 }}>{t.assignee}</span>}{t.when && !t.done ? <span className="small muted"> · {t.when}</span> : null}</span>
                  {t.estimateMin ? <Ring value={t.done ? 1 : Math.max(0, 1 - (t.spentMin || 0) / t.estimateMin)} size={38} stroke={5} colour="var(--pink)" label="Minutes left"><span style={{ fontSize: '0.62rem', fontWeight: 700 }}>{t.done ? '✓' : Math.max(0, t.estimateMin - (t.spentMin || 0))}</span></Ring> : null}
                  {!t.done && <button className="quiet" onClick={(e) => { e.stopPropagation(); removeFocus(t.id) }} aria-label="Not today" title="Not today">×</button>}
                </div>
              ))}
              {focus.length + doneToday.length === 0 && <div className="empty">Empty on purpose.</div>}
            </div>
          </div>

          {(hour >= 15 || allDone) && (
            <div className="card">
              <h3 style={{ marginBottom: '0.8rem' }}>Closing the day</h3>
              <div className="grid2">
                <div><label>One thing that went well</label><input value={checkin.evening?.win || ''} onChange={(e) => setCheck('evening', { win: e.target.value })} placeholder="Even a small one counts" /></div>
                <div><label>First thing tomorrow</label><input value={checkin.evening?.tomorrow || ''} onChange={(e) => setCheck('evening', { tomorrow: e.target.value })} placeholder="So tomorrow-you doesn't have to decide" /></div>
              </div>
              <button style={{ marginTop: '0.9rem' }} onClick={summary}>{checkin.evening?.copied ? 'Copied' : 'Copy summary to send someone'}</button>
            </div>
          )}
        </div>

        <div className="side">
          {meetings.length > 0 && (
            <div>
              <div className="block-head"><h2>Meetings today</h2></div>
              <div className="list">
                {meetings.map((e) => <a key={e.id} className="item suggest" href={e.link} target="_blank" rel="noreferrer" style={{ textDecoration: 'none', color: 'inherit' }}><strong className="small" style={{ minWidth: 48 }}>{e.allDay ? 'All day' : e.start.slice(11, 16)}</strong><span className="title small">{e.title}</span></a>)}
              </div>
            </div>
          )}

          {!listFull && (
            <div>
              <div className="block-head"><h2>Add one</h2><button className="quiet small" onClick={() => go('tasks')}>All tasks</button></div>
              <div className="list">
                {backlog.slice(0, 5).map((t) => { const why = reasonFor(t, state.companies); const hot = why.startsWith('overdue') || why === 'due today'; return (
                  <div key={t.id} className="item suggest clickable" onClick={() => addFocus(t.id)}>
                    <i className="dot" style={{ background: company(t.companyId).colour }} />
                    <span className="title small">{t.title}</span>
                    {why === 'urgent' ? <span className="urgent">urgent</span> : hot && <span className="pill pink small" style={{ padding: '0.1rem 0.55rem' }}>{why}</span>}
                    <span className="muted">+</span>
                  </div>
                ) })}
                {backlog.length === 0 && <div className="empty small">Nothing waiting. <button className="quiet small" onClick={() => go('tasks')}>Add a task</button></div>}
              </div>
            </div>
          )}

          <div className="dump">
            <div className="block-head" style={{ marginBottom: '0.5rem', padding: 0 }}><h2>Brain dump</h2><span className="small muted">{(state.dump || []).length}</span></div>
            <input placeholder="Anything in your head. Enter to park it." value={dumpDraft} onChange={(e) => setDumpDraft(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addDump()} />
            {(state.dump || []).length > 0 && (
              <ul>
                {state.dump.slice(0, 8).map((x) => <li key={x.id}><span>{x.text}</span><button className="pink" onClick={() => dumpToTask(x)} title="Turn into a task">→ task</button><button onClick={() => binDump(x.id)} aria-label="Bin">×</button></li>)}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
