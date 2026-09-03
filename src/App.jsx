import { useState } from 'react'
import { useStore } from './store.js'
import { useEvents } from './useEvents.js'
import Today from './views/Today.jsx'
import Tasks from './views/Tasks.jsx'
import Calendar from './views/Calendar.jsx'
import Numbers from './views/Numbers.jsx'
import Goals from './views/Goals.jsx'
import Inbox from './views/Inbox.jsx'
import Settings from './views/Settings.jsx'

const I = {
  today: <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>,
  tasks: <svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h10"/></svg>,
  calendar: <svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>,
  numbers: <svg viewBox="0 0 24 24"><path d="M4 19V11M10 19V5M16 19v-8M22 19H2"/></svg>,
  goals: <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1"/></svg>,
  inbox: <svg viewBox="0 0 24 24"><path d="M3 13l2.5-8h13L21 13v6H3z"/><path d="M3 13h5l1.5 3h5L16 13h5"/></svg>,
  settings: <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/></svg>,
}
const views = [['today', 'Today'], ['tasks', 'Tasks'], ['calendar', 'Calendar'], ['numbers', 'Numbers'], ['goals', 'Goals'], ['inbox', 'Inbox'], ['settings', 'Settings']]

export default function App() {
  const [state, update] = useStore()
  const [view, setView] = useState('today')
  const [open, setOpen] = useState(localStorage.getItem('elsie-nav') !== 'closed')
  const toggle = () => { const o = !open; setOpen(o); localStorage.setItem('elsie-nav', o ? 'open' : 'closed') }
  const cal = useEvents(state.settings)
  const props = { state, update, go: setView, cal }
  return (
    <div className={'app' + (open ? '' : ' nav-closed')}>
      <nav>
        <div className="brand"><img src="./elsie.png" alt="Elsie" /><span>Elsie</span></div>
        {views.map(([k, label]) => <button key={k} className={view === k ? 'active' : ''} onClick={() => setView(k)} title={label}>{I[k]}<span>{label}</span></button>)}
        <div className="spacer" />
        <button className="collapse" onClick={toggle} title={open ? 'Hide labels' : 'Show labels'}>
          <svg viewBox="0 0 24 24" style={{ transform: open ? 'none' : 'rotate(180deg)' }}><path d="M15 6l-6 6 6 6"/></svg><span>Hide</span>
        </button>
      </nav>
      <main>
        {view === 'today' && <Today {...props} />}
        {view === 'tasks' && <Tasks {...props} />}
        {view === 'calendar' && <Calendar {...props} />}
        {view === 'numbers' && <Numbers {...props} />}
        {view === 'goals' && <Goals {...props} />}
        {view === 'inbox' && <Inbox {...props} />}
        {view === 'settings' && <Settings {...props} />}
      </main>
    </div>
  )
}
