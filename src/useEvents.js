import { useCallback, useEffect, useState } from 'react'
import { fetchEvents } from './calendar.js'
import { weekStart, addDays } from './store.js'

// Loads calendar events for this week + next, refreshes every 10 min.
export function useEvents(settings) {
  const [events, setEvents] = useState([])
  const [error, setError] = useState('')
  const [tick, setTick] = useState(0)
  const refresh = useCallback(() => setTick((t) => t + 1), [])
  useEffect(() => {
    let alive = true
    const from = new Date(weekStart()), to = new Date(addDays(weekStart(), 21))
    fetchEvents(settings, from, to).then((e) => { if (alive) { setEvents(e); setError('') } }).catch((e) => alive && setError(e.message))
    const i = setInterval(refresh, 10 * 60 * 1000)
    return () => { alive = false; clearInterval(i) }
  }, [settings.calendarProvider, settings.clientId, settings.googleClientId, tick])
  return { events, error, refresh }
}
