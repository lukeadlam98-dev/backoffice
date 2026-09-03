import { useState } from 'react'
import { uid, currentQuarter, quarterElapsed, quarterBounds } from '../store.js'
import Progress from '../components/Progress.jsx'

export default function Goals({ state, update }) {
  const [q, setQ] = useState(currentQuarter())
  const [drafts, setDrafts] = useState({})
  const { start, end } = quarterBounds(q)
  const fmt = (d) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
  const elapsed = quarterElapsed(q)
  const shift = (n) => { const [y, qq] = q.split('-Q').map(Number); let nq = qq + n, ny = y; if (nq > 4) { nq = 1; ny++ } if (nq < 1) { nq = 4; ny-- } setQ(`${ny}-Q${nq}`) }

  const add = (companyId) => {
    const title = (drafts[companyId] || '').trim()
    if (!title) return
    update((s) => { s.goals.push({ id: uid(), companyId, quarter: q, title, progress: 0, taskLinked: false }); return s })
    setDrafts({ ...drafts, [companyId]: '' })
  }
  const setProgress = (id, v) => update((s) => { s.goals.find((g) => g.id === id).progress = Number(v); return s })
  const toggleLinked = (id) => update((s) => {
    const g = s.goals.find((g) => g.id === id); g.taskLinked = !g.taskLinked
    if (g.taskLinked) { const l = s.tasks.filter((t) => t.goalId === id); g.progress = l.length ? Math.round(l.filter((t) => t.done).length / l.length * 100) : 0 }
    return s
  })
  const remove = (id) => update((s) => { s.goals = s.goals.filter((g) => g.id !== id); s.tasks.forEach((t) => { if (t.goalId === id) t.goalId = null }); return s })

  return (
    <div className="stack">
      <div className="row">
        <div className="grow"><h1>Quarter goals</h1><p className="muted">{fmt(start)} to {fmt(end)}. The grey line on each bar shows where today is in the quarter.</p></div>
        <button className="quiet" onClick={() => shift(-1)}>‹</button><strong>{q}</strong><button className="quiet" onClick={() => shift(1)}>›</button>
      </div>

      <div className="grid2">
      {state.companies.map((c) => {
        const goals = state.goals.filter((g) => g.companyId === c.id && g.quarter === q)
        return (
          <div key={c.id} className="card">
            <div className="row" style={{ marginBottom: '1rem' }}><i className="dot" style={{ background: c.colour, width: 14, height: 14 }} /><h3>{c.name}</h3></div>
            <div className="stack">
              {goals.map((g) => {
                const linked = state.tasks.filter((t) => t.goalId === g.id)
                return (
                  <div key={g.id}>
                    <div className="row" style={{ marginBottom: '0.4rem' }}>
                      <strong className="grow">{g.title}</strong>
                      <span className="small muted">{g.progress}%</span>
                      <button className="quiet small" onClick={() => remove(g.id)} aria-label="Delete goal">×</button>
                    </div>
                    <Progress value={g.progress} colour={c.colour} marker={elapsed} />
                    <div className="row" style={{ marginTop: '0.5rem' }}>
                      {g.taskLinked
                        ? <span className="small muted">Moves as tasks finish ({linked.filter((t) => t.done).length} of {linked.length} done)</span>
                        : <input type="range" min="0" max="100" step="5" value={g.progress} onChange={(e) => setProgress(g.id, e.target.value)} style={{ padding: 0 }} aria-label="Progress" />}
                      <button className="quiet small" onClick={() => toggleLinked(g.id)}>{g.taskLinked ? 'Set by hand instead' : 'Track from tasks'}</button>
                    </div>
                  </div>
                )
              })}
              {goals.length === 0 && <p className="muted small">Three goals is plenty for a quarter.</p>}
              <div className="row">
                <input className="grow" placeholder="Add a goal for this quarter" value={drafts[c.id] || ''} onChange={(e) => setDrafts({ ...drafts, [c.id]: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && add(c.id)} />
                <button onClick={() => add(c.id)}>Add goal</button>
              </div>
            </div>
          </div>
        )
      })}
      </div>
    </div>
  )
}
