import { useState } from 'react'
import { uid, today, metricSummary, fmtShort } from '../store.js'

export default function Numbers({ state, update }) {
  const [drafts, setDrafts] = useState({})
  const [newName, setNewName] = useState({})
  const date = today()
  const save = (mid) => {
    const v = Number(drafts[mid]); if (Number.isNaN(v) || drafts[mid] === '' || drafts[mid] == null) return
    update((s) => { const m = s.metrics.find((m) => m.id === mid); m.entries = (m.entries || []).filter((e) => e.date !== date); m.entries.push({ date, value: v }); return s })
    setDrafts({ ...drafts, [mid]: '' })
  }
  const add = (cid) => { const n = (newName[cid] || '').trim(); if (!n) return; update((s) => { s.metrics.push({ id: uid(), companyId: cid, name: n, entries: [] }); return s }); setNewName({ ...newName, [cid]: '' }) }
  const remove = (mid) => update((s) => { s.metrics = s.metrics.filter((m) => m.id !== mid); return s })

  return (
    <div className="stack">
      <div><h1>Numbers</h1><p className="muted">Type in this week's figures once a week. Elsie shows the change on the dashboard.</p></div>
      <div className="grid2">
        {state.companies.map((c) => (
          <div key={c.id} className="card">
            <div className="row" style={{ marginBottom: '0.8rem' }}><i className="dot" style={{ background: c.colour, width: 12, height: 12 }} /><h3>{c.name}</h3></div>
            <table>
              <thead><tr><th>Metric</th><th>Latest</th><th>Change</th><th>This week</th><th /></tr></thead>
              <tbody>
                {state.metrics.filter((m) => m.companyId === c.id).map((m) => { const s = metricSummary(m); return (
                  <tr key={m.id}>
                    <td>{m.name}<div className="small muted">{s.date ? fmtShort(s.date) : 'no data yet'}</div></td>
                    <td><strong>{s.value ?? '—'}</strong></td>
                    <td className={s.delta == null ? 'muted' : ''} style={{ color: s.delta > 0 ? 'var(--up)' : s.delta < 0 ? 'var(--pink-deep)' : undefined }}>{s.delta == null ? '—' : (s.delta > 0 ? '+' : '') + s.delta}</td>
                    <td><input type="number" value={drafts[m.id] ?? ''} onChange={(e) => setDrafts({ ...drafts, [m.id]: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && save(m.id)} onBlur={() => save(m.id)} placeholder="0" /></td>
                    <td><button className="quiet small" onClick={() => remove(m.id)}>×</button></td>
                  </tr>
                ) })}
              </tbody>
            </table>
            <div className="row" style={{ marginTop: '0.8rem' }}>
              <input className="grow" placeholder="Add a metric, e.g. TikTok followers" value={newName[c.id] || ''} onChange={(e) => setNewName({ ...newName, [c.id]: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && add(c.id)} />
              <button onClick={() => add(c.id)}>Add</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
