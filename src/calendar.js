// Calendar sync: Google (Google Identity Services) or Outlook (Microsoft Graph). Read-only.
import * as g from './graph.js'

let gToken = sessionStorage.getItem('elsie-gtoken') || null

function loadGsi() {
  return new Promise((res, rej) => {
    if (window.google?.accounts) return res()
    const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.onload = res; s.onerror = rej; document.head.appendChild(s)
  })
}

export async function connectGoogle(clientId) {
  if (!clientId) throw new Error('Add your Google client ID in Settings first.')
  await loadGsi()
  return new Promise((res, rej) => {
    const tc = window.google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: 'https://www.googleapis.com/auth/calendar.readonly',
      callback: (r) => { if (r.error) return rej(new Error(r.error)); gToken = r.access_token; sessionStorage.setItem('elsie-gtoken', gToken); res() },
    })
    tc.requestAccessToken({ prompt: gToken ? '' : 'consent' })
  })
}
export function googleConnected() { return !!gToken }
export function disconnectGoogle() { gToken = null; sessionStorage.removeItem('elsie-gtoken') }

async function googleEvents(from, to) {
  const url = `https://www.googleapis.com/calendar/v3/calendars/primary/events?singleEvents=true&orderBy=startTime&maxResults=250&timeMin=${encodeURIComponent(from.toISOString())}&timeMax=${encodeURIComponent(to.toISOString())}`
  const r = await fetch(url, { headers: { Authorization: `Bearer ${gToken}` } })
  if (r.status === 401) { disconnectGoogle(); throw new Error('Google sign-in expired. Connect again.') }
  if (!r.ok) throw new Error(`Google said ${r.status}`)
  const j = await r.json()
  return (j.items || []).filter((e) => e.status !== 'cancelled').map((e) => ({
    id: e.id, title: e.summary || '(no title)', allDay: !!e.start.date,
    start: e.start.dateTime || e.start.date + 'T00:00:00', end: e.end.dateTime || e.end.date + 'T00:00:00', link: e.htmlLink,
  }))
}

async function outlookEvents(clientId, from, to) {
  const j = await g.calendarView(clientId, from.toISOString(), to.toISOString())
  return (j.value || []).map((e) => ({
    id: e.id, title: e.subject || '(no title)', allDay: e.isAllDay,
    start: e.start.dateTime.slice(0, 19), end: e.end.dateTime.slice(0, 19), link: e.webLink, tz: e.start.timeZone,
  }))
}

// events for [from, to). Returns [] when not connected.
export async function fetchEvents(settings, from, to) {
  if (settings.calendarProvider === 'google') return gToken ? googleEvents(from, to) : []
  if (settings.calendarProvider === 'outlook') return (await g.isSignedIn(settings.clientId)) ? outlookEvents(settings.clientId, from, to) : []
  return []
}

export const dayOf = (iso) => iso.slice(0, 10)
export const timeOf = (iso) => iso.slice(11, 16)
