import { useState } from 'react'
import { uid, today, currentQuarter, reasonFor } from '../store.js'

export default function Tasks({ state, update }) {
  const [title, setTitle] = useState('')
  const [companyId, setCompanyId] = useState(state.companies[0]?.id)
  const [estimate, setEstimate] = useState(30)
  const [goalId, setGoalId] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [filter, setFilter] = useState('all')
  const [showDone, setShowDone] = useState(false)
  const company = (id) => state.companies.find((c) => c.id === id) || {}
  const goalsFor = state.goals.filter((g) => g.companyId === companyId && g.quarter === currentQuarter())

  const add = () => {
    if (!title.trim()) return
    update((s) => {
      s.tasks.unshift({ id: uid(), title: title.trim(), companyId, goalId: goalId || null, estimateMin: Number(estimate) || 0, dueDate: dueDate || null, spentMin: 0, done: false, focusDate: null, createdAt: today() })
      return s
    })
    setTitle('')
  }
  const remove = (id) => update((s) => { s.tasks = s.tasks.filter((t) => t.id !== id); return s })
  const toggle = (id) => update((s) => { const t = s.tasks.find((t) => t.id === id); t.done = !t.done; t.doneAt = t.done ? today() : null; return s })
  const setFocus = (id, on) => update((s) => { s.tasks.find((t) => t.id === id).focusDate = on ? today() : null; return s })

  const visible = state.tasks.filter((t) => (filter === 'all' || t.companyId === filter) && (showDone || !t.done))

  return (
    <div className="stack">
      <div><h1>All tasks</h1><p className="muted">Give every job a time. Estimates get better the more you compare them with reality.</p></div>

      <div className="card">
        <div className="field"><label>What needs doing?</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} placeholder="e.g. Draft October newsletter" /></div>
        <div className="row">
          <div className="grow"><label>Company</label>
            <select value={companyId} onChange={(e) => { setCompanyId(e.target.value); setGoalId('') }}>{state.companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
          <div className="grow"><label>Part of a goal</label>
            <select value={goalId} onChange={(e) => setGoalId(e.target.value)}><option value="">None</option>{goalsFor.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}</select></div>
          <div style={{ width: 110 }}><label>Minutes</label>
            <input type="number" min="5" step="5" value={estimate} onChange={(e) => setEstimate(e.target.value)} /></div>
          <div style={{ width: 170 }}><label>Due (optional)</label>
            <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} /></div>
          <div style={{ alignSelf: 'flex-end' }}><button className="primary" onClick={add}>Add task</button></div>
        </div>
      </div>

      <div className="row">
        <button className={'chip' + (filter === 'all' ? ' on' : '')} onClick={() => setFilter('all')}>Both</button>
        {state.companies.map((c) => <button key={c.id} className={'chip' + (filter === c.id ? ' on' : '')} onClick={() => setFilter(c.id)}>{c.name}</button>)}
        <span className="grow" />
        <button className="quiet small" onClick={() => setShowDone(!showDone)}>{showDone ? 'Hide finished' : 'Show finished'}</button>
      </div>

      <div className="list">
        {visible.map((t) => (
          <div key={t.id} className={'item' + (t.done ? ' done' : '')}>
            <button className={'check' + (t.done ? ' on' : '')} onClick={() => toggle(t.id)} aria-label="Toggle done">{t.done ? '✓' : ''}</button>
            <i className="dot" style={{ background: company(t.companyId).colour }} />
            <span className="title">{t.title}{t.goalId && <span className="small muted"> · {state.goals.find((g) => g.id === t.goalId)?.title}</span>}{t.dueDate && !t.done && <span className="small" style={{ color: reasonFor(t, state.companies).startsWith('overdue') ? 'var(--pink-deep)' : 'var(--muted)' }}> · {reasonFor(t, state.companies) || 'due ' + new Date(t.dueDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>}</span>
            <span className="small muted">{t.spentMin ? `${t.spentMin} / ` : ''}{t.estimateMin || '—'} min</span>
            {!t.done && t.focusDate === today() && <input className="time" type="time" value={t.when || ''} onChange={(e) => update((s) => { s.tasks.find((x) => x.id === t.id).when = e.target.value; return s })} aria-label="When today" />}
            {!t.done && (t.focusDate === today()
              ? <button className="quiet" onClick={() => setFocus(t.id, false)}>On today</button>
              : <button onClick={() => setFocus(t.id, true)}>Do today</button>)}
            <button className="quiet" onClick={() => remove(t.id)} aria-label="Delete">×</button>
          </div>
        ))}
        {visible.length === 0 && <div className="empty">Nothing here. Add a task above.</div>}
      </div>
    </div>
  )
}
