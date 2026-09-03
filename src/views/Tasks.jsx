import { useState } from 'react'
import { uid, today, currentQuarter, reasonFor, spawnRepeat } from '../store.js'

export default function Tasks({ state, update }) {
  const [title, setTitle] = useState('')
  const [companyId, setCompanyId] = useState(state.companies[0]?.id)
  const [estimate, setEstimate] = useState(30)
  const [goalId, setGoalId] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [repeat, setRepeat] = useState('')
  const [urgent, setUrgent] = useState(false)
  const [assignee, setAssignee] = useState('')
  const [notes, setNotes] = useState('')
  const [openId, setOpenId] = useState(null)
  const [filter, setFilter] = useState('all')
  const [showDone, setShowDone] = useState(false)
  const company = (id) => state.companies.find((c) => c.id === id) || {}
  const goalsFor = state.goals.filter((g) => g.companyId === companyId && g.quarter === currentQuarter())

  const add = () => {
    if (!title.trim()) return
    update((s) => {
      s.tasks.unshift({ id: uid(), title: title.trim(), companyId, goalId: goalId || null, estimateMin: Number(estimate) || 0, dueDate: dueDate || null, repeat: repeat || null, urgent, assignee: assignee.trim() || null, notes: notes.trim() || null, spentMin: 0, done: false, focusDate: null, createdAt: today() })
      return s
    })
    setTitle(''); setDueDate(''); setUrgent(false); setAssignee(''); setNotes('')
  }
  const remove = (id) => update((s) => { s.tasks = s.tasks.filter((t) => t.id !== id); return s })
  const toggle = (id) => update((s) => { const t = s.tasks.find((t) => t.id === id); t.done = !t.done; t.doneAt = t.done ? today() : null; if (t.done) spawnRepeat(s, t); return s })
  const setFocus = (id, on) => update((s) => { s.tasks.find((t) => t.id === id).focusDate = on ? today() : null; return s })
  const patch = (id, k, v) => update((s) => { s.tasks.find((t) => t.id === id)[k] = v; return s })
  const setWhen = (id, v) => update((s) => { s.tasks.find((t) => t.id === id).when = v; return s })

  const visible = state.tasks.filter((t) => (filter === 'all' || t.companyId === filter) && (showDone || !t.done))

  return (
    <div className="stack">
      <div><h1>All tasks</h1><p className="muted">Click a task to add notes or assign it.</p></div>
      <div className="two">
        <div className="stack">
          <div className="row">
            <button className={'chip' + (filter === 'all' ? ' on' : '')} onClick={() => setFilter('all')}>Both</button>
            {state.companies.map((c) => <button key={c.id} className={'chip' + (filter === c.id ? ' on' : '')} onClick={() => setFilter(c.id)}>{c.name}</button>)}
            <span className="grow" />
            <button className="quiet small" onClick={() => setShowDone(!showDone)}>{showDone ? 'Hide finished' : 'Show finished'}</button>
          </div>
          <div className="list">
            {visible.map((t) => { const why = t.done ? '' : reasonFor(t, state.companies); const hot = why.startsWith('overdue') || why === 'due today'; const open = openId === t.id; return (
              <div key={t.id} className={'item' + (t.done ? ' done' : '') + (open ? ' open' : '')}>
                <button className={'check' + (t.done ? ' on' : '')} onClick={() => toggle(t.id)} aria-label="Toggle done">{t.done ? '✓' : ''}</button>
                <i className="dot" style={{ background: company(t.companyId).colour }} />
                <span className="title clickable" style={{ cursor: 'pointer' }} onClick={() => setOpenId(open ? null : t.id)}>{t.urgent && !t.done && <span className="urgent" style={{ marginRight: 6 }}>urgent</span>}{t.title}{t.assignee && <span className="assignee" style={{ marginLeft: 6 }}>{t.assignee}</span>}
                  {t.goalId && <span className="small muted"> · {state.goals.find((g) => g.id === t.goalId)?.title}</span>}
                  {t.repeat && <span className="small muted"> · {t.repeat}</span>}
                  {t.dueDate && !t.done && <span className="small" style={{ color: hot ? 'var(--pink-deep)' : 'var(--muted)' }}> · {why || 'due ' + new Date(t.dueDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>}
                </span>
                <span className="small muted">{t.spentMin ? `${t.spentMin} / ` : ''}{t.estimateMin || '—'} min</span>
                {!t.done && t.focusDate === today() && <input className="time" type="time" value={t.when || ''} onChange={(e) => setWhen(t.id, e.target.value)} aria-label="When today" />}
                {!t.done && (t.focusDate === today()
                  ? <button className="quiet" onClick={() => setFocus(t.id, false)}>On today</button>
                  : <button onClick={() => setFocus(t.id, true)}>Do today</button>)}
                <button className="quiet" onClick={() => remove(t.id)} aria-label="Delete">×</button>
                {open && (
                  <div className="extra stack" style={{ gap: '0.6rem', marginTop: '0.4rem' }}>
                    <div className="grid2" style={{ gap: '0.6rem' }}>
                      <div><label>Assigned to</label><input value={t.assignee || ''} onChange={(e) => patch(t.id, 'assignee', e.target.value)} placeholder="Me, or a name" /></div>
                      <div><label>Urgent</label><button className={'chip' + (t.urgent ? ' on' : '')} onClick={() => patch(t.id, 'urgent', !t.urgent)}>{t.urgent ? 'Yes, urgent' : 'No'}</button></div>
                    </div>
                    <div><label>Notes</label><textarea value={t.notes || ''} onChange={(e) => patch(t.id, 'notes', e.target.value)} placeholder="Links, brief, who to chase, anything" /></div>
                  </div>
                )}
              </div>
            ) })}
            {visible.length === 0 && <div className="empty">Nothing here yet.</div>}
          </div>
        </div>
        <div className="side">
          <div className="card">
            <h3 style={{ marginBottom: '0.9rem' }}>New task</h3>
            <div className="stack" style={{ gap: '0.9rem' }}>
              <div><label>What needs doing?</label>
                <input value={title} onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} placeholder="e.g. Draft October newsletter" /></div>
              <div><label>Company</label>
                <select value={companyId} onChange={(e) => { setCompanyId(e.target.value); setGoalId('') }}>{state.companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
              <div><label>Part of a goal</label>
                <select value={goalId} onChange={(e) => setGoalId(e.target.value)}><option value="">None</option>{goalsFor.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}</select></div>
              <div className="grid2" style={{ gap: '0.9rem' }}>
                <div><label>Minutes</label><input type="number" min="5" step="5" value={estimate} onChange={(e) => setEstimate(e.target.value)} /></div>
                <div><label>Due (optional)</label><input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} /></div>
              </div>
              <div><label>Assigned to</label><input value={assignee} onChange={(e) => setAssignee(e.target.value)} placeholder="Leave blank if it's you" /></div>
              <div><label>Notes</label><textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Links, brief, who to chase" style={{ minHeight: '3.2rem' }} /></div>
              <div className="row"><button className={'chip' + (urgent ? ' on' : '')} onClick={() => setUrgent(!urgent)}>{urgent ? 'Urgent' : 'Mark urgent'}</button></div>
              <div><label>Repeats</label><select value={repeat} onChange={(e) => setRepeat(e.target.value)}><option value="">No</option><option value="weekly">Every week</option><option value="monthly">Every month</option></select></div>
              <button className="pink" onClick={add}>Add task</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
