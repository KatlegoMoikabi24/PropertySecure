// In-app inbox: personal messages (stored per person) merged with community notices (stored once, read by everyone).
// Pure helpers only, so they can be tested without Firebase.

export const inboxKinds = {
  gate: { icon: 'bell-ring-outline', tone: 'pink', label: 'At the gate' },
  report: { icon: 'message-text-outline', tone: 'purple', label: 'Your report' },
  approval: { icon: 'shield-check-outline', tone: 'green', label: 'Your account' },
  message: { icon: 'email-outline', tone: 'purple', label: 'Message' },
  reward: { icon: 'trophy-outline', tone: 'amber', label: 'Rewards' },
  notice: { icon: 'bullhorn-outline', tone: 'amber', label: 'Community' }
}

export function inboxMillis(x) {
  const v = x && (x.at || x.createdAt || x.date)
  if (!v) return 0
  if (typeof v === 'number') return v
  if (typeof v.toMillis === 'function') return v.toMillis()
  const t = new Date(v).getTime()
  return Number.isFinite(t) ? t : 0
}

const clip = (s, n) => String(s ?? '').trim().slice(0, n)

// What we store. Titles and bodies are clipped to the limits the Firestore rules enforce.
export function inboxPayload(kind, x = {}) {
  return {
    kind: inboxKinds[kind] ? kind : 'message',
    title: clip(x.title, 100),
    body: clip(x.body, 300),
    route: clip(x.route, 60),
    ...(x.houseId ? { houseId: clip(x.houseId, 20) } : {})
  }
}

export function gateInboxMessage({ visitorName, purpose, houseId } = {}) {
  const who = clip(visitorName, 80) || 'A visitor'
  const why = clip(purpose, 80)
  return inboxPayload('gate', {
    title: 'Someone is at the gate',
    body: who + ' is asking for your house.' + (why ? ' Reason: ' + why + '.' : '') + ' Open the app and tell security yes or no.',
    route: '#/overview',
    houseId
  })
}

export function reportInboxMessage(report = {}, action = 'resolved', reply = '') {
  const title = clip(report.title, 60) || 'your report'
  const note = clip(reply, 220)
  if (action === 'reply') return inboxPayload('report', { title: 'The community team replied', body: (note || 'Open the app to read the reply.') + ' · About: ' + title, route: '#/village/Issues' })
  return inboxPayload('report', { title: 'Your report was resolved', body: (note ? note + ' · ' : '') + 'About: ' + title, route: '#/village/Issues' })
}

export function approvalInboxMessage(status, kind = 'Membership', reason = '') {
  const approved = status === 'Approved'
  const what = kind === 'vehicle' ? 'vehicle' : kind === 'member' ? 'household member' : 'account'
  const note = clip(reason, 200)
  return inboxPayload('approval', {
    title: approved ? (what === 'account' ? 'Welcome to Star Village' : 'Your ' + what + ' request was approved') : 'Your ' + what + ' request was not approved',
    body: approved ? (what === 'account' ? 'Your account is approved. Everything in the app is now open to you.' : 'It has been added to your household.') : (note || 'The community team could not approve it. Contact them if you have questions.'),
    route: approved ? '#/overview' : ''
  })
}

// Merge personal items and notices into one sorted feed.
// seenAt: when this device last marked everything read (used for notices, which are shared and have no per-person state).
export function inboxFeed({ items = [], notices = [], seenAt = 0, noticeLimit = 6 } = {}) {
  const personal = items.map(i => ({
    key: 'p:' + i.id, id: i.id, source: 'personal', kind: inboxKinds[i.kind] ? i.kind : 'message',
    title: i.title || 'Message', body: i.body || '', route: i.route || '', t: inboxMillis(i), unread: i.read !== true, raw: i
  }))
  const shared = notices.slice(0, noticeLimit * 3).map(n => {
    const t = inboxMillis({ createdAt: n.createdAt, at: n.postedAt }) || 0
    return {
      key: 'n:' + n.id, id: n.id, source: 'notice', kind: 'notice', title: n.title || 'Community notice',
      body: [n.category, n.date].filter(Boolean).join(' · '), route: '', t, unread: t > seenAt, raw: n, icon: n.icon
    }
  }).sort((a, b) => b.t - a.t).slice(0, noticeLimit)
  return [...personal, ...shared].sort((a, b) => b.t - a.t)
}

export const inboxUnread = rows => rows.reduce((n, r) => n + (r.unread ? 1 : 0), 0)

export function inboxGroups(rows, now = Date.now()) {
  const day = 86400000
  const startToday = new Date(now); startToday.setHours(0, 0, 0, 0)
  const s = startToday.getTime()
  const buckets = { Today: [], Yesterday: [], Earlier: [] }
  for (const r of rows) (r.t >= s ? buckets.Today : r.t >= s - day ? buckets.Yesterday : buckets.Earlier).push(r)
  return Object.entries(buckets).filter(([, list]) => list.length).map(([label, list]) => ({ label, rows: list }))
}

export function inboxAgo(t, now = Date.now()) {
  if (!t) return ''
  const m = Math.max(0, Math.round((now - t) / 60000))
  if (m < 1) return 'Just now'
  if (m < 60) return m + ' min ago'
  const h = Math.round(m / 60)
  if (h < 24) return h + ' h ago'
  const d = Math.round(h / 24)
  return d === 1 ? 'Yesterday' : d + ' days ago'
}

// New unread personal items since the last snapshot (used to pop a toast while the app is open).
export function inboxArrivals(previousIds, items) {
  if (!previousIds) return []
  return items.filter(i => i.read !== true && !previousIds.has(i.id))
}

export function inboxSeed(now = Date.now()) {
  const at = ms => new Date(now - ms).toISOString()
  return [
    { id: 'ib1', forRole: 'Resident', kind: 'approval', title: 'Welcome to Star Village', body: 'Your account is approved. Say hello in Village chats.', route: '#/chat', at: at(3600e3 * 2), read: false },
    { id: 'ib2', forRole: 'Resident', kind: 'report', title: 'The community team replied', body: 'Thanks for flagging the street light. It is on this week’s repair list. · About: Street light', route: '#/village/Issues', at: at(3600e3 * 27), read: true },
    { id: 'ib3', forRole: 'Security', kind: 'message', title: 'New gate procedure', body: 'Use “Notify household” when you cannot confirm who a visitor is.', route: '#/gate', at: at(3600e3 * 5), read: false },
    { id: 'ib4', forRole: 'Admin', kind: 'message', title: 'Requests are waiting', body: 'New neighbours are waiting for approval in the admin portal.', route: '#/admin/Members', at: at(3600e3 * 1), read: false }
  ]
}

// ---- Rewards messages (written by an administrator when a draw is announced or a referral is approved) ----
export const winnerInboxMessage = ({ prize, ticket, total } = {}) => inboxPayload('reward', {
  title: 'You won! 🎉',
  body: 'You won the draw: ' + clip(prize, 80) + '. Your winning ticket was ' + ticket + ' of ' + total + '. The community team will contact you about collecting it.',
  route: '#/rewards'
})
export const wheelWinInboxMessage = ({ prize, label } = {}) => inboxPayload('reward', {
  title: 'You won! 🎉',
  body: 'Your wheel spin landed on ' + clip(label || prize, 40) + ' and an administrator confirmed it. Prize: ' + clip(prize, 80) + '. The community team will contact you about collecting it.',
  route: '#/rewards'
})
export const drawResultInboxMessage = ({ winnerName, prize } = {}) => inboxPayload('reward', {
  title: 'Draw result is in',
  body: clip(winnerName, 40) + ' won ' + clip(prize, 80) + '. A new draw is open, so spin the wheel and collect more entries.',
  route: '#/rewards'
})
export const referralInboxMessage = ({ friend, amount } = {}) => inboxPayload('reward', {
  title: 'Your neighbour joined! +' + amount + ' entries',
  body: clip(friend, 40) + ' joined with your code. ' + amount + ' entries were added to the current prize draw.',
  route: '#/rewards'
})
export const welcomeBonusInboxMessage = ({ amount } = {}) => inboxPayload('reward', {
  title: 'Welcome bonus: +' + amount + ' entries',
  body: 'You joined with a friend’s code, so ' + amount + ' entries were added to the current prize draw. Spin the wheel every day for more.',
  route: '#/rewards'
})
