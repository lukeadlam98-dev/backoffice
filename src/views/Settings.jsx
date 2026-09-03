import { exportJSON, DAY_NAMES } from '../store.js'

export default function Settings({ state, update }) {
  const set = (k, v) => update((s) => { s.settings[k] = v; return s })
  const setCompany = (id, k, v) => update((s) => { s.companies.find((c) => c.id === id)[k] = v; return s })
  const toggleDay = (id, day) => update((s) => { const c = s.companies.find((c) => c.id === id); const set = new Set(c.days || []); set.has(day) ? set.delete(day) : set.add(day); c.days = [...set].sort(); return s })
  const importJSON = (file) => { const r = new FileReader(); r.onload = () => { try { update(() => JSON.parse(r.result)) } catch { alert('That file is not a valid backup.') } }; r.readAsText(file) }

  return (
    <div className="stack">
      <h1>Settings</h1>
      <div className="card">
        <h3 style={{ marginBottom: '0.8rem' }}>You</h3>
        <div className="field"><label>Your first name</label><input value={state.settings.name} onChange={(e) => set('name', e.target.value)} /></div>
        <div className="field"><label>How many tasks a day feels right</label>
          <select value={state.settings.dailyCap} onChange={(e) => set('dailyCap', Number(e.target.value))}>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}</select></div>
        <div className="row" style={{ marginBottom: '0.9rem' }}>
          <div><label>Work day starts</label><input type="time" value={state.settings.dayStart || '09:00'} onChange={(e) => set('dayStart', e.target.value)} /></div>
          <div><label>Ends</label><input type="time" value={state.settings.dayEnd || '17:30'} onChange={(e) => set('dayEnd', e.target.value)} /></div>
        </div>
        <div className="field"><label>Small reward for finishing the day's list</label><input value={state.settings.reward || ''} onChange={(e) => set('reward', e.target.value)} placeholder="e.g. a walk, an episode, a fancy coffee" /></div>
        <label style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', color: 'var(--ink)' }}><input type="checkbox" style={{ width: 'auto' }} checked={state.settings.pomodoro !== false} onChange={(e) => set('pomodoro', e.target.checked)} />Nudge me to take a 5 minute break every 25 minutes</label>
      </div>
      <div className="card">
        <h3 style={{ marginBottom: '0.8rem' }}>Companies</h3>
        <p className="small muted" style={{ marginBottom: '0.8rem' }}>Give each company its days. On a shared day, Today will split the list between them. Deadlines always win regardless.</p>
        {state.companies.map((c) => (
          <div key={c.id} style={{ marginBottom: '1rem' }}>
            <div className="row" style={{ marginBottom: '0.4rem' }}>
              <input type="color" value={c.colour} onChange={(e) => setCompany(c.id, 'colour', e.target.value)} style={{ width: 48, padding: 2, height: 42 }} aria-label="Colour" />
              <input className="grow" value={c.name} onChange={(e) => setCompany(c.id, 'name', e.target.value)} />
            </div>
            <div className="row">{[1, 2, 3, 4, 5].map((d) => <button key={d} className={'chip' + ((c.days || []).includes(d) ? ' on' : '')} onClick={() => toggleDay(c.id, d)}>{DAY_NAMES[d]}</button>)}</div>
          </div>
        ))}
      </div>
      <div className="card">
        <h3>Outlook</h3>
        <p className="small muted" style={{ margin: '0.3rem 0 0.8rem' }}>One-off setup, about five minutes. In <strong>entra.microsoft.com</strong> go to App registrations, New registration. Name it anything, choose "Accounts in any organizational directory and personal Microsoft accounts", and under Redirect URI pick <strong>Single-page application</strong> and paste this page's address: <code>{window.location.origin + window.location.pathname}</code>. Then copy the Application (client) ID here.</p>
        <div className="field"><label>Application (client) ID</label><input value={state.settings.clientId} onChange={(e) => set('clientId', e.target.value.trim())} placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" /></div>
      </div>
      <div className="card">
        <h3 style={{ marginBottom: '0.8rem' }}>Backup</h3>
        <p className="small muted" style={{ marginBottom: '0.8rem' }}>Everything lives in this browser. Export now and then so nothing is lost.</p>
        <div className="row">
          <button onClick={() => exportJSON(state)}>Download backup</button>
          <label className="chip" style={{ cursor: 'pointer', margin: 0 }}>Restore from file<input type="file" accept=".json" style={{ display: 'none' }} onChange={(e) => e.target.files[0] && importJSON(e.target.files[0])} /></label>
        </div>
      </div>
    </div>
  )
}
