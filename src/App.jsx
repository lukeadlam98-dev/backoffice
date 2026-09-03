import { useState } from 'react'
import { useStore } from './store.js'
import Today from './views/Today.jsx'
import Tasks from './views/Tasks.jsx'
import Goals from './views/Goals.jsx'
import Inbox from './views/Inbox.jsx'
import Settings from './views/Settings.jsx'

const views = [
  ['today', 'Today'],
  ['tasks', 'All tasks'],
  ['goals', 'Quarter goals'],
  ['inbox', 'Inbox'],
  ['settings', 'Settings'],
]

export default function App() {
  const [state, update] = useStore()
  const [view, setView] = useState('today')
  const props = { state, update, go: setView }
  return (
    <div className="app">
      <nav>
        <div className="brand">
          Back office
          <small>{state.settings.name ? `for ${state.settings.name}` : 'one thing at a time'}</small>
        </div>
        {views.map(([k, label]) => (
          <button key={k} className={view === k ? 'active' : ''} onClick={() => setView(k)}>{label}</button>
        ))}
        <div className="spacer" />
      </nav>
      <main>
        {view === 'today' && <Today {...props} />}
        {view === 'tasks' && <Tasks {...props} />}
        {view === 'goals' && <Goals {...props} />}
        {view === 'inbox' && <Inbox {...props} />}
        {view === 'settings' && <Settings {...props} />}
      </main>
    </div>
  )
}
