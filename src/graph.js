import { PublicClientApplication } from '@azure/msal-browser'

const SCOPES = ['User.Read', 'Mail.Read', 'Mail.ReadWrite', 'Calendars.Read']
let msal = null

export async function getClient(clientId) {
  if (!clientId) throw new Error('Add your Microsoft app client ID in Settings first.')
  if (!msal) {
    msal = new PublicClientApplication({
      auth: {
        clientId,
        authority: 'https://login.microsoftonline.com/common',
        redirectUri: window.location.origin + window.location.pathname,
      },
      cache: { cacheLocation: 'localStorage' },
    })
    await msal.initialize()
  }
  return msal
}

export async function signIn(clientId) {
  const c = await getClient(clientId)
  const res = await c.loginPopup({ scopes: SCOPES })
  c.setActiveAccount(res.account)
  return res.account
}

export async function signOut(clientId) {
  const c = await getClient(clientId)
  await c.logoutPopup()
}

async function token(clientId) {
  const c = await getClient(clientId)
  const account = c.getActiveAccount() || c.getAllAccounts()[0]
  if (!account) throw new Error('Not signed in')
  c.setActiveAccount(account)
  try {
    const r = await c.acquireTokenSilent({ scopes: SCOPES, account })
    return r.accessToken
  } catch {
    const r = await c.acquireTokenPopup({ scopes: SCOPES })
    return r.accessToken
  }
}

async function graph(clientId, path, opts = {}) {
  const t = await token(clientId)
  const r = await fetch('https://graph.microsoft.com/v1.0' + path, {
    ...opts,
    headers: { Authorization: `Bearer ${t}`, 'Content-Type': 'application/json', ...(opts.headers || {}) },
  })
  if (!r.ok) throw new Error(`Outlook said ${r.status}: ${await r.text()}`)
  return r.status === 204 ? null : r.json()
}

export const listInbox = (cid) =>
  graph(cid, '/me/mailFolders/inbox/messages?$top=40&$orderby=receivedDateTime desc&$select=id,subject,from,receivedDateTime,bodyPreview,isRead,flag,webLink')
export const listFolders = (cid) => graph(cid, '/me/mailFolders?$top=50')
export const markRead = (cid, id, isRead = true) =>
  graph(cid, `/me/messages/${id}`, { method: 'PATCH', body: JSON.stringify({ isRead }) })
export const flagMail = (cid, id, on = true) =>
  graph(cid, `/me/messages/${id}`, { method: 'PATCH', body: JSON.stringify({ flag: { flagStatus: on ? 'flagged' : 'notFlagged' } }) })
export const moveMail = (cid, id, folderId) =>
  graph(cid, `/me/messages/${id}/move`, { method: 'POST', body: JSON.stringify({ destinationId: folderId }) })
export const createFolder = (cid, name) =>
  graph(cid, '/me/mailFolders', { method: 'POST', body: JSON.stringify({ displayName: name }) })
export const isSignedIn = async (cid) => {
  try { const c = await getClient(cid); return c.getAllAccounts().length > 0 } catch { return false }
}
export const calendarView = (cid, start, end) =>
  graph(cid, `/me/calendarview?startDateTime=${encodeURIComponent(start)}&endDateTime=${encodeURIComponent(end)}&$orderby=start/dateTime&$top=100&$select=id,subject,start,end,isAllDay,webLink`, { headers: { Prefer: 'outlook.timezone="Europe/London"' } })
