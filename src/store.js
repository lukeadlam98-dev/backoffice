import { useEffect, useState } from 'react'

const KEY = 'backoffice-v1'

export const uid = () => Math.random().toString(36).slice(2, 10)
export const today = () => new Date().toISOString().slice(0, 10)

export function currentQuarter(d = new Date()) {
  const q = Math.floor(d.getMonth() / 3) + 1
  return `${d.getFullYear()}-Q${q}`
}
export function quarterBounds(qKey) {
  const [y, q] = qKey.split('-Q').map(Number)
  const start = new Date(y, (q - 1) * 3, 1)
  const end = new Date(y, q * 3, 0)
  return { start, end }
}
export function quarterElapsed(qKey) {
  const { start, end } = quarterBounds(qKey)
  const now = new Date()
  return Math.min(1, Math.max(0, (now - start) / (end - start)))
}

const defaultState = {
  companies: [
    { id: 'c1', name: 'Company one', colour: '#2F7F73', days: [1, 3, 5] },
    { id: 'c2', name: 'Company two', colour: '#6E5A8C', days: [2, 4] },
  ],
  goals: [],     // { id, companyId, quarter, title, progress (0-100, manual), taskLinked (bool) }
  tasks: [],     // { id, companyId, goalId, title, estimateMin, spentMin, done, doneAt, focusDate, createdAt }
  checkins: [],  // { date, morning: { mood, one }, evening: { win, tomorrow } }
  content: [],   // { id, companyId, title, channel, date, status }
  dump: [],      // { id, text, createdAt }
  metrics: [
    { id: 'm1', companyId: 'c1', name: 'Instagram followers', entries: [] },
    { id: 'm2', companyId: 'c1', name: 'Newsletter subscribers', entries: [] },
    { id: 'm3', companyId: 'c1', name: 'Website visits (week)', entries: [] },
    { id: 'm4', companyId: 'c2', name: 'Instagram followers', entries: [] },
    { id: 'm5', companyId: 'c2', name: 'Newsletter subscribers', entries: [] },
    { id: 'm6', companyId: 'c2', name: 'Website visits (week)', entries: [] },
  ],
  settings: { clientId: '', googleClientId: '', calendarProvider: '', dailyCap: 3, name: 'Paige', dayStart: '09:00', dayEnd: '17:30', reward: '', pomodoro: true },
}

export function useStore() {
  const [state, setState] = useState(() => {
    try {
      const raw = localStorage.getItem(KEY)
      return raw ? { ...defaultState, ...JSON.parse(raw) } : defaultState
    } catch { return defaultState }
  })
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(state)) }, [state])

  const update = (fn) => setState((s) => fn(structuredClone(s)))
  return [state, update]
}

export function exportJSON(state) {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `backoffice-${today()}.json`
  a.click()
}

export const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

// Which companies own today. Empty means "both, split it".
export function todaysCompanies(companies, d = new Date()) {
  const wd = d.getDay()
  return companies.filter((c) => (c.days || []).includes(wd))
}

// Order tasks by what deserves attention first:
// overdue -> due today -> today's company -> has a scheduled time -> shortest
export function rankTasks(tasks, companies, d = new Date()) {
  const owners = todaysCompanies(companies, d).map((c) => c.id)
  const t0 = d.toISOString().slice(0, 10)
  const score = (t) => {
    let s = 0
    if (t.urgent) s += 2000
    if (t.dueDate && t.dueDate < t0) s += 1000
    else if (t.dueDate === t0) s += 500
    else if (t.dueDate) s += Math.max(0, 200 - (new Date(t.dueDate) - d) / 86400000 * 10)
    if (owners.length && owners.includes(t.companyId)) s += 100
    if (owners.length === 0) s += 50
    if (t.when) s += 30
    s -= (t.estimateMin || 60) / 60
    return s
  }
  return [...tasks].sort((a, b) => score(b) - score(a))
}

export function reasonFor(t, companies, d = new Date()) {
  const owners = todaysCompanies(companies, d).map((c) => c.id)
  const t0 = d.toISOString().slice(0, 10)
  if (t.urgent) return 'urgent'
  if (t.dueDate && t.dueDate < t0) return 'overdue'
  if (t.dueDate === t0) return 'due today'
  if (t.dueDate) { const n = Math.round((new Date(t.dueDate) - d) / 86400000); if (n <= 3) return `due in ${n} day${n === 1 ? '' : 's'}`; if (n <= 7) return 'due ' + DAY_NAMES[new Date(t.dueDate).getDay()] }
  if (owners.length && owners.includes(t.companyId)) return 'today\'s company'
  return ''
}

export const CHANNELS = ['Instagram', 'TikTok', 'LinkedIn', 'Facebook', 'Newsletter', 'Blog', 'Email', 'Other']
export const STATUSES = ['idea', 'drafting', 'scheduled', 'live']

export function addDays(dateStr, n) { const d = new Date(dateStr); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10) }
export function weekStart(d = new Date()) { const x = new Date(d); const day = (x.getDay() + 6) % 7; x.setDate(x.getDate() - day); return x.toISOString().slice(0, 10) }
export function fmtShort(dateStr) { return new Date(dateStr).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) }

// latest value and change vs previous entry
export function metricSummary(m) {
  const e = [...(m.entries || [])].sort((a, b) => a.date.localeCompare(b.date))
  if (!e.length) return { value: null, delta: null }
  const last = e[e.length - 1], prev = e[e.length - 2]
  return { value: last.value, delta: prev ? last.value - prev.value : null, date: last.date }
}

// when a repeating task is finished, spawn the next one
export function spawnRepeat(s, t) {
  if (!t.repeat) return
  const base = t.dueDate || today()
  const next = t.repeat === 'weekly' ? addDays(base, 7) : addDays(base, 30)
  s.tasks.push({ ...t, id: uid(), done: false, doneAt: null, focusDate: null, spentMin: 0, dueDate: next, steps: (t.steps || []).map((x) => ({ ...x, id: uid(), done: false })), createdAt: today() })
}
