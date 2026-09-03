import { useEffect, useState } from 'react'
import { today, currentQuarter, quarterElapsed, uid, todaysCompanies, rankTasks, reasonFor } from '../store.js'
import Timer from '../components/Timer.jsx'
import Progress from '../components/Progress.jsx'
import Ring from '../components/Ring.jsx'

const moods = ['😴', '😐', '🙂', '😊', '🔥']
const toMin = (t) => { const [h, m] = (t || '00:00').split(':').map(Number); return h * 60 + m }

export default function Today({ state, update, go }) {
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
  const current = focus.find((t) => t.id === currentId) || focus[0]
  const backlog = rankTasks(state.tasks.filter((t) => !t.done && t.focusDate !== d), state.companies)
  const owners = todaysCompanies(state.companies)
  const spentBy = (cid) => state.tasks.filter((t) => t.companyId === cid && (t.focusDate === d || t.doneAt === d)).reduce((a, t) => a + (t.spentMin || 0), 0)
  const urgent = state.tasks.filter((t) => !t.done && t.focusDate !== d && ['overdue', 'due today'].includes(reasonFor(t, state.companies)))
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
      <div className="row" style={{ alignItems: 'center' }}>
        <div className="grow">
          <h1>{greeting}, {state.settings.name || 'you'}.</h1>
          <p className="muted">{focus.length === 0 && doneToday.length === 0 ? 'Pick up to three things.' : allDone ? 'All done.' : `${focus.length} to go${plannedMin ? `, about ${plannedMin} min` : ''}.`}</p>
        </div>
        <Ring value={1 - dayPct} size={104} stroke={9} colour="var(--pink)" label="Work day left">
          <div className="day-ring"><span className="now">{now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</span>
            <div className="small muted">{leftMin > 0 ? `${Math.floor(leftMin / 60)}h ${leftMin % 60}m left` : 'day done'}</div></div>
        </Ring>
      </div>

      <div className="row" style={{ gap: '0.6rem' }}>
        {owners.length === 1
          ? <span className="pill" style={{ background: owners[0].colour, color: '#fff' }}>{owners[0].name} day</span>
          : <span className="pill">Both companies today</span>}
        {urgent.length > 0 && <span className="pill pink">{urgent.length} due today</span>}
        <span className="grow" />
        {state.companies.map((c) => <span key={c.id} className="tag"><i className="dot" style={{ background: c.colour }} />{spentBy(c.id)} min</span>)}
      </div>

      {!checkin.morning?.mood && (
        <div className="row" style={{ gap: '1rem' }}>
          <span className="muted">How are you arriving?</span>
          <div className="mood">{moods.map((m) => <button key={m} onClick={() => setCheck('morning', { mood: m })}>{m}</button>)}</div>
        </div>
      )}

      {current ? (
        <div className="hero">
          <span className="tag"><i className="dot" style={{ background: company(current.companyId).colour }} />{company(current.companyId).name}{current.when ? ` · ${current.when}` : ''}</span>
          <div className="task-title">{current.title}</div>
          {(current.steps || []).length > 0 && (
            <ul className="steps">
              {current.steps.map((s) => <li key={s.id} className={s.done ? 'done' : ''}><button className={'check' + (s.done ? ' on' : '')} onClick={() => toggleStep(current.id, s.id)}>{s.done ? '✓' : ''}</button>{s.text}</li>)}
            </ul>
          )}
          {breaking || (current.steps || []).length > 0
            ? <div className="row" style={{ margin: '0.6rem 0 0.2rem' }}>
                <input className="grow" placeholder="Next small step" value={stepDraft} onChange={(e) => setStepDraft(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addStep(current.id)} style={{ maxWidth: 380 }} />
                <button className="quiet" onClick={() => addStep(current.id)}>Add</button>
              </div>
            : <button className="quiet small" style={{ marginTop: '0.3rem', paddingLeft: 0 }} onClick={() => setBreaking(true)}>Feels big? Break it into steps</button>}
          <Timer key={current.id} estimateMin={current.estimateMin} spentMin={current.spentMin || 0} pomodoro={state.settings.pomodoro !== false}
            onTick={() => tick(current.id)} onDone={(m) => finish(current.id, m)} />
        </div>
      ) : allDone ? (
        <div className="hero celebrate">
          <h2>That is the list done.</h2>
          <p className="muted" style={{ marginTop: '0.4rem' }}>{state.settings.reward ? `You said the reward was ${state.settings.reward}. Go and have it.` : 'Anything else today is a bonus, not a debt.'}</p>
        </div>
      ) : null}

      <div>
        <div className="block-head"><h2>Today</h2><span className="small muted">{focus.length + doneToday.length} of {cap}</span></div>
        <div className="list">
          {[...focus, ...doneToday].map((t) => (
            <div key={t.id} className={'item' + (t.done ? ' done' : ' clickable') + (current?.id === t.id ? ' current' : '')} onClick={() => !t.done && setCurrentId(t.id)}>
              <button className={'check' + (t.done ? ' on' : '')} aria-label="Mark done" onClick={(e) => { e.stopPropagation(); !t.done && finish(t.id, 0) }}>{t.done ? '✓' : ''}</button>
              <i className="dot" style={{ background: company(t.companyId).colour }} />
              <span className="title">{t.title}{t.when && !t.done ? <span className="small muted"> · {t.when}</span> : null}</span>
              {t.estimateMin ? <Ring value={t.done ? 1 : Math.max(0, 1 - (t.spentMin || 0) / t.estimateMin)} size={38} stroke={5} colour="var(--pink)" label="Minutes left"><span style={{ fontSize: '0.62rem', fontWeight: 700 }}>{t.done ? '✓' : Math.max(0, t.estimateMin - (t.spentMin || 0))}</span></Ring> : null}
              {!t.done && <button className="quiet" onClick={(e) => { e.stopPropagation(); removeFocus(t.id) }} aria-label="Not today" title="Not today">×</button>}
            </div>
          ))}
          {focus.length + doneToday.length === 0 && backlog.length === 0 && <div className="empty">No tasks yet. <button className="quiet" onClick={() => go('tasks')}>Add one</button></div>}
        </div>
      </div>

      {!listFull && backlog.length > 0 && (
        <div>
          <div className="block-head"><h2>Add one</h2><button className="quiet small" onClick={() => go('tasks')}>All tasks</button></div>
          <div className="list">
            {backlog.slice(0, 4).map((t) => { const why = reasonFor(t, state.companies); const hot = why.startsWith('overdue') || why === 'due today'; return (
              <div key={t.id} className="item suggest clickable" onClick={() => addFocus(t.id)}>
                <i className="dot" style={{ background: company(t.companyId).colour }} />
                <span className="title">{t.title}</span>
                {hot && <span className="pill pink small" style={{ padding: '0.15rem 0.6rem' }}>{why}</span>}
                <span className="muted">+</span>
              </div>
            ) })}
          </div>
        </div>
      )}

      <div className="card quarter-block" onClick={() => go('goals')} style={{ padding: '1rem 1.3rem' }}>
        <div className="stack" style={{ gap: '0.6rem' }}>
          {state.companies.map((c) => {
            const goals = state.goals.filter((g) => g.companyId === c.id && g.quarter === q)
            const avg = goals.length ? goals.reduce((a, g) => a + g.progress, 0) / goals.length : 0
            return (
              <div key={c.id} className="quarter-line">
                <i className="dot" style={{ background: c.colour }} />
                <span className="small" style={{ minWidth: 150 }}>{c.name} <span className="muted">{q}</span></span>
                <Progress value={avg} colour={c.colour} marker={quarterElapsed(q)} thin />
                <span className="small muted" style={{ minWidth: 40, textAlign: 'right' }}>{goals.length ? `${Math.round(avg)}%` : '—'}</span>
              </div>
            )
          })}
        </div>
      </div>

      {(hour >= 15 || allDone) && (
        <div className="card">
          <h3>Closing the day</h3>
          <div className="field" style={{ marginTop: '0.6rem' }}>
            <label>One thing that went well</label>
            <input value={checkin.evening?.win || ''} onChange={(e) => setCheck('evening', { win: e.target.value })} placeholder="Even a small one counts" />
          </div>
          <div className="field">
            <label>First thing tomorrow</label>
            <input value={checkin.evening?.tomorrow || ''} onChange={(e) => setCheck('evening', { tomorrow: e.target.value })} placeholder="So tomorrow-you doesn't have to decide" />
          </div>
          <button onClick={summary}>{checkin.evening?.copied ? 'Copied' : 'Copy summary to send someone'}</button>
        </div>
      )}
    </div>
  )
}
