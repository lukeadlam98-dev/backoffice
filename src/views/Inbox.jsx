import { useEffect, useState } from 'react'
import * as g from '../graph.js'
import { uid, today } from '../store.js'

export default function Inbox({ state, update, go }) {
  const cid = state.settings.clientId
  const [signedIn, setSignedIn] = useState(false)
  const [mail, setMail] = useState([])
  const [folders, setFolders] = useState([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [onlyUnread, setOnlyUnread] = useState(true)
  const company = (id) => state.companies.find((c) => c.id === id) || {}

  const load = async () => {
    setBusy(true); setError('')
    try {
      const [m, f] = await Promise.all([g.listInbox(cid), g.listFolders(cid)])
      setMail(m.value); setFolders(f.value)
    } catch (e) { setError(e.message) }
    setBusy(false)
  }
  useEffect(() => { if (cid) g.isSignedIn(cid).then((ok) => { setSignedIn(ok); if (ok) load() }) }, [cid])

  const act = async (fn, id, patch) => {
    try { await fn(); setMail((ms) => ms.map((m) => m.id === id ? { ...m, ...patch } : m).filter((m) => !patch?.__gone)) }
    catch (e) { setError(e.message) }
  }
  const ensureFolder = async (name) => {
    let f = folders.find((x) => x.displayName.toLowerCase() === name.toLowerCase())
    if (!f) { f = await g.createFolder(cid, name); setFolders((fs) => [...fs, f]) }
    return f.id
  }
  const fileTo = async (m, companyName) => act(async () => g.moveMail(cid, m.id, await ensureFolder(companyName)), m.id, { __gone: true })
  const toTask = (m) => {
    update((s) => { s.tasks.unshift({ id: uid(), title: `Reply: ${m.subject || '(no subject)'}`, companyId: s.companies[0].id, goalId: null, estimateMin: 15, spentMin: 0, done: false, focusDate: null, createdAt: today() }); return s })
    act(() => g.markRead(cid, m.id), m.id, { isRead: true })
  }

  if (!cid) return (
    <div className="stack"><h1>Inbox</h1>
      <div className="notice">Outlook is not connected yet. Add the Microsoft app client ID in <button className="quiet" onClick={() => go('settings')}>Settings</button> and this page will come alive.</div>
    </div>
  )
  if (!signedIn) return (
    <div className="stack"><h1>Inbox</h1>
      <div className="card"><p style={{ marginBottom: '0.8rem' }}>Sign in with the Microsoft account that has the work mailbox. Nothing is stored here except a sign-in token on this device.</p>
        <button className="primary" onClick={async () => { try { await g.signIn(cid); setSignedIn(true); load() } catch (e) { setError(e.message) } }}>Sign in to Outlook</button>
        {error && <p className="small muted" style={{ marginTop: '0.6rem' }}>{error}</p>}</div>
    </div>
  )

  const list = mail.filter((m) => !onlyUnread || !m.isRead)
  return (
    <div className="stack">
      <div className="row">
        <div className="grow"><h1>Inbox</h1><p className="muted">{list.length} to look at. Each one gets a single decision.</p></div>
        <button className={'chip' + (onlyUnread ? ' on' : '')} onClick={() => setOnlyUnread(!onlyUnread)}>Unread only</button>
        <button onClick={load} disabled={busy}>{busy ? 'Loading' : 'Refresh'}</button>
        <button className="quiet small" onClick={async () => { await g.signOut(cid); setSignedIn(false); setMail([]) }}>Sign out</button>
      </div>
      {error && <div className="notice">{error}</div>}
      <div className="list">
        {list.map((m) => (
          <div key={m.id} className={'mail' + (m.isRead ? '' : ' unread')}>
            <span className="from">{m.from?.emailAddress?.name || m.from?.emailAddress?.address || 'Unknown'}{m.flag?.flagStatus === 'flagged' ? ' ⚑' : ''}</span>
            <span className="small muted">{new Date(m.receivedDateTime).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>
            <span style={{ gridColumn: '1 / -1' }}>{m.subject || '(no subject)'}</span>
            <span className="preview">{m.bodyPreview}</span>
            <div className="actions">
              {state.companies.map((c) => <button key={c.id} onClick={() => fileTo(m, c.name)}><i className="dot" style={{ background: c.colour, marginRight: 6 }} />{c.name}</button>)}
              <button onClick={() => toTask(m)}>Make it a task</button>
              <button onClick={() => act(() => g.flagMail(cid, m.id, m.flag?.flagStatus !== 'flagged'), m.id, { flag: { flagStatus: m.flag?.flagStatus === 'flagged' ? 'notFlagged' : 'flagged' } })}>{m.flag?.flagStatus === 'flagged' ? 'Unflag' : 'Flag'}</button>
              {!m.isRead && <button className="quiet" onClick={() => act(() => g.markRead(cid, m.id), m.id, { isRead: true })}>Seen it</button>}
              <a className="quiet small" href={m.webLink} target="_blank" rel="noreferrer" style={{ alignSelf: 'center', color: 'var(--muted)' }}>Open in Outlook</a>
            </div>
          </div>
        ))}
        {list.length === 0 && !busy && <div className="empty">Inbox is clear. Go do something nicer.</div>}
      </div>
    </div>
  )
}
