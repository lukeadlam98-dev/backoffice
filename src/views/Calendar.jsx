import { useState } from 'react'
import { uid, today, weekStart, addDays, CHANNELS, STATUSES } from '../store.js'
import { dayOf, timeOf } from '../calendar.js'

export function WeekStrip({ state, update, start, compact, onOpen, events = [] }) {
  const company = (id) => state.companies.find((c) => c.id === id) || {}
  const days = [...Array(7)].map((_, i) => addDays(start, i))
  const cycle = (id) => update((s) => { const c = s.content.find((x) => x.id === id); c.status = STATUSES[(STATUSES.indexOf(c.status) + 1) % STATUSES.length]; return s })
  return (
    <div className="week">
      {days.map((d) => {
        const items = state.content.filter((c) => c.date === d)
        const dt = new Date(d)
        return (
          <div key={d} className={'day' + (d === today() ? ' today' : '')} style={compact ? { minHeight: 80 } : {}}>
            <div className="dh"><span>{dt.toLocaleDateString('en-GB', { weekday: 'short' })}</span><span>{dt.getDate()}</span></div>
            {events.filter((e) => dayOf(e.start) === d).map((e) => <a key={e.id} className="ev" href={e.link} target="_blank" rel="noreferrer" title={e.title}><b>{e.allDay ? 'All day' : timeOf(e.start)}</b><span>{e.title}</span></a>)}
            {items.map((c) => (
              <div key={c.id} className={'post ' + c.status} style={{ borderColor: company(c.companyId).colour }} onClick={() => onOpen ? onOpen(c) : cycle(c.id)} title={`${company(c.companyId).name} · ${c.status} (click to change)`}>
                {c.title}<span className="ch">{c.channel} · {c.status}</span>
              </div>
            ))}
          </div>
        )
      })}
    </div>
  )
}

export default function Calendar({ state, update, cal, go }) {
  const [start, setStart] = useState(weekStart())
  const [editing, setEditing] = useState(null)
  const blank = { title: '', companyId: state.companies[0]?.id, channel: 'Instagram', date: today(), status: 'idea' }
  const [form, setForm] = useState(blank)
  const set = (k, v) => setForm({ ...form, [k]: v })
  const save = () => {
    if (!form.title.trim()) return
    update((s) => { if (editing) { Object.assign(s.content.find((c) => c.id === editing), form) } else { s.content.push({ id: uid(), ...form }) } return s })
    setForm(blank); setEditing(null)
  }
  const open = (c) => { setEditing(c.id); setForm({ title: c.title, companyId: c.companyId, channel: c.channel, date: c.date, status: c.status }) }
  const remove = () => { update((s) => { s.content = s.content.filter((c) => c.id !== editing); return s }); setForm(blank); setEditing(null) }
  const end = addDays(start, 6)
  const fmt = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })

  return (
    <div className="stack">
      <div className="row">
        <div className="grow"><h1>Calendar</h1><p className="muted">What goes out, where, and when. Click a post to edit it.</p></div>
        <button className="quiet" onClick={() => setStart(addDays(start, -7))}>‹</button>
        <strong>{fmt(start)} – {fmt(end)}</strong>
        <button className="quiet" onClick={() => setStart(addDays(start, 7))}>›</button>
        <button className="quiet small" onClick={() => setStart(weekStart())}>This week</button>
      </div>
      {!state.settings.calendarProvider && <div className="notice small">Meetings aren't showing yet. Connect Google or Outlook calendar in <button className="quiet small" onClick={() => go('settings')}>Settings</button> and they'll appear alongside the posts.</div>}
      {cal?.error && <div className="notice small">{cal.error}</div>}
      <div className="two">
        <div className="stack">
          <WeekStrip state={state} update={update} start={start} onOpen={open} events={cal?.events} />
          <WeekStrip state={state} update={update} start={addDays(start, 7)} onOpen={open} compact events={cal?.events} />
        </div>
        <div className="side">
          <div className="card">
            <h3 style={{ marginBottom: '0.9rem' }}>{editing ? 'Edit post' : 'New post'}</h3>
            <div className="stack" style={{ gap: '0.8rem' }}>
              <div><label>What</label><input value={form.title} onChange={(e) => set('title', e.target.value)} onKeyDown={(e) => e.key === 'Enter' && save()} placeholder="e.g. Autumn cocktail reel" /></div>
              <div className="grid2" style={{ gap: '0.8rem' }}>
                <div><label>Company</label><select value={form.companyId} onChange={(e) => set('companyId', e.target.value)}>{state.companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
                <div><label>Channel</label><select value={form.channel} onChange={(e) => set('channel', e.target.value)}>{CHANNELS.map((c) => <option key={c}>{c}</option>)}</select></div>
                <div><label>Date</label><input type="date" value={form.date} onChange={(e) => set('date', e.target.value)} /></div>
                <div><label>Status</label><select value={form.status} onChange={(e) => set('status', e.target.value)}>{STATUSES.map((c) => <option key={c}>{c}</option>)}</select></div>
              </div>
              <div className="row">
                <button className="pink" onClick={save}>{editing ? 'Save' : 'Add to calendar'}</button>
                {editing && <><button className="quiet" onClick={() => { setEditing(null); setForm(blank) }}>Cancel</button><button className="quiet" onClick={remove}>Delete</button></>}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
