// Village Rewards: daily wheel, entries into ONE prize draw, referral codes and sharing.
// Pure helpers only (no Firebase) so every rule of the game can be tested.

export const rewardCaps = { spin: 5, share: 1, referral: 10, welcome: 3 }

// The wheel is configured by the admin on each draw: 2 to 10 equal slices, each one of
//   lose    "No win"                     (nothing happens, the spin is used)
//   entries "+N entries" (1 to 5)        (tickets into the prize draw)
//   free    "Free spin"                  (spin again straight away)
//   prize   e.g. "R10 voucher"           (instant win: an admin confirms it, then the draw closes)
// Each slice has a weight (1 to 20) that sets how often it comes up. Slices are drawn the same size.
export const wheelKinds = { lose: 'No win', entries: 'Entries', free: 'Free spin', prize: 'Win the prize' }
export const wheelPalette = ['#7b3fe4', '#e8458b', '#2d9cdb', '#f2a93b', '#2fb67c', '#b72591', '#4f46e5', '#ef6b4a', '#14b8a6', '#8b5cf6']
export const wheelMin = 2, wheelMax = 10, maxFreeInARow = 3

export const segmentLabel = seg => String(seg && seg.label || '').trim() || (seg && seg.kind === 'entries' ? '+' + (seg.value || 1) : seg && seg.kind === 'free' ? 'Free spin' : seg && seg.kind === 'prize' ? 'Prize' : 'No win')

export const defaultWheel = () => [1, 3, 1, 2, 1, 5, 2, 1].map(v => ({ kind: 'entries', value: v, weight: 1, label: '+' + v }))

export const wheelPreset = (prize = 'R10 voucher') => [
  { kind: 'lose', value: 0, weight: 3, label: 'No win' },
  { kind: 'entries', value: 1, weight: 3, label: '+1' },
  { kind: 'free', value: 0, weight: 2, label: 'Free spin' },
  { kind: 'entries', value: 3, weight: 1, label: '+3' },
  { kind: 'lose', value: 0, weight: 3, label: 'Lost' },
  { kind: 'entries', value: 2, weight: 2, label: '+2' },
  { kind: 'free', value: 0, weight: 1, label: 'Free spin' },
  { kind: 'prize', value: 0, weight: 1, label: String(prize).slice(0, 14) }
]

// Validates what the admin typed. Throws a plain sentence when something is wrong.
export function wheelDetails(list) {
  if (!Array.isArray(list)) throw Error('Add at least ' + wheelMin + ' slices to the wheel.')
  if (list.length < wheelMin) throw Error('Add at least ' + wheelMin + ' slices to the wheel.')
  if (list.length > wheelMax) throw Error('The wheel can have at most ' + wheelMax + ' slices.')
  const out = list.map((raw, i) => {
    const kind = String(raw && raw.kind || '')
    if (!wheelKinds[kind]) throw Error('Slice ' + (i + 1) + ': pick what happens.')
    const label = String(raw.label || '').trim().slice(0, 14)
    if (kind === 'prize' && !label) throw Error('Slice ' + (i + 1) + ': name the prize, for example R10 voucher.')
    const weight = Number(raw.weight === undefined || raw.weight === '' ? 1 : raw.weight)
    if (!Number.isInteger(weight) || weight < 1 || weight > 20) throw Error('Slice ' + (i + 1) + ': how often it comes up must be 1 to 20.')
    let value = 0
    if (kind === 'entries') {
      value = Number(raw.value === undefined || raw.value === '' ? 1 : raw.value)
      if (!Number.isInteger(value) || value < 1 || value > rewardCaps.spin) throw Error('Slice ' + (i + 1) + ': entries must be 1 to ' + rewardCaps.spin + '.')
    }
    return { kind, value, weight, label: label || (kind === 'entries' ? '+' + value : kind === 'free' ? 'Free spin' : 'No win') }
  })
  if (!out.some(s => s.kind === 'entries' || s.kind === 'prize')) throw Error('At least one slice must give entries or the prize.')
  return out
}
// The wheel a draw really uses: its own, or the standard one when it has none or it is invalid.
export function wheelFor(draw) { try { return wheelDetails(draw && draw.wheel) } catch { return defaultWheel() } }
export const wheelOdds = wheel => { const total = wheel.reduce((t, s) => t + (s.weight || 1), 0) || 1; const by = { lose: 0, entries: 0, free: 0, prize: 0 }; wheel.forEach(s => { by[s.kind] += (s.weight || 1) / total * 100 }); return { by, each: wheel.map(s => (s.weight || 1) / total * 100) } }
export const wheelClosedReason = (draw, latest) => draw && draw.status === 'Open' ? '' : latest && latest.status === 'Drawn' && latest.winnerName ? latest.winnerName + ' won ' + (latest.prize || 'the prize') + '. The wheel is closed.' : 'The wheel opens when the next prize draw starts.'

// Entries reset at midnight in South Africa (UTC+2). The Firestore rules use the same clock.
export function dayKey(now = Date.now()) {
  const d = new Date(now + 2 * 3600e3)
  return String(d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate())
}

// How often the wheel can be spun is set by the admin on each draw: every N days (1 to 30).
export const spinDaysMax = 30
export const dayNumber = (now = Date.now()) => Math.floor((now + 2 * 3600e3) / 86400e3)
export const spinEvery = draw => { const n = Math.floor(Number(draw && draw.spinEveryDays)); return n >= 1 && n <= spinDaysMax ? n : 1 }
// Periods count from the day the draw opened, so everyone gets a full first period.
const toMs = t => { if (!t) return 0; if (typeof t === 'number') return t; if (typeof t.toMillis === 'function') return t.toMillis(); const v = new Date(t).getTime(); return Number.isFinite(v) ? v : 0 }
const anchorDay = draw => { const ms = toMs(draw && draw.createdAt); return ms ? dayNumber(ms) : 0 }
const periodIndex = (draw, now) => Math.floor(Math.max(0, dayNumber(now) - anchorDay(draw)) / spinEvery(draw))
export const spinIndex = (draw, now = Date.now()) => periodIndex(draw, now)
export const spinPeriod = (draw, now = Date.now()) => 'p' + periodIndex(draw, now)
// Millisecond timestamp when the current spin period ends (the next spin opens).
export const nextSpinAt = (draw, now = Date.now()) => (anchorDay(draw) + (periodIndex(draw, now) + 1) * spinEvery(draw)) * 86400e3 - 2 * 3600e3
export const spinEveryLabel = n => n <= 1 ? 'once a day' : n === 7 ? 'once a week' : 'once every ' + n + ' days'

export function claimId(kind, uid, day) {
  if (kind === 'referral') return 'ref_' + uid
  if (kind === 'welcome') return 'welcome_' + uid
  return uid + '_' + kind + '_' + day
}

export function randomFloat() {
  try {
    const a = new Uint32Array(2)
    globalThis.crypto.getRandomValues(a)
    return (a[0] * 2 ** 21 + (a[1] >>> 11)) / 2 ** 53
  } catch { return Math.random() }
}

// Picks a slice by weight. After `maxFreeInARow` free spins in a row the next one can no longer be free.
export function spinOutcome(rand = randomFloat(), wheel = defaultWheel(), { noFree = false } = {}) {
  const pool = wheel.map((seg, index) => ({ seg, index })).filter(x => !(noFree && x.seg.kind === 'free'))
  const list = pool.length ? pool : wheel.map((seg, index) => ({ seg, index }))
  const total = list.reduce((t, x) => t + (x.seg.weight || 1), 0)
  let at = Math.min(0.999999999, Math.max(0, rand)) * total
  let pick = list[list.length - 1]
  for (const x of list) { at -= (x.seg.weight || 1); if (at < 0) { pick = x; break } }
  const seg = pick.seg
  return { index: pick.index, kind: seg.kind, value: seg.kind === 'entries' ? seg.value : 0, label: segmentLabel(seg), seg }
}

// Rotation (degrees) that lands slice `index` under the pointer at the top, after `turns` full spins.
export function wheelRotation(index, turns = 5, jitter = 0.5, count = 8) {
  const slice = 360 / count
  const centre = index * slice + slice * (0.2 + 0.6 * jitter)
  return turns * 360 + (360 - centre)
}

// ---- odds ---------------------------------------------------------------
export const chancePercent = (mine, total) => (!mine || !total) ? 0 : Math.min(100, (mine / total) * 100)
export function chanceText(mine, total) {
  const p = chancePercent(mine, total)
  if (!p) return 'No entries yet'
  return (p >= 10 ? p.toFixed(0) : p.toFixed(1)) + '% chance'
}

// ---- drawing the winner ---------------------------------------------------
// Every entry is one ticket, so 10 entries are twice as likely to win as 5. One prize, one winner.
// `rand` is a number in [0,1). The result records the winning ticket so the draw can be checked afterwards.
export function pickWinner(entries, rand = randomFloat()) {
  const pool = entries.filter(e => e && e.uid && Number(e.count) > 0).map(e => ({ ...e, count: Math.floor(Number(e.count)) })).sort((a, b) => a.uid < b.uid ? -1 : 1)
  const total = pool.reduce((n, e) => n + e.count, 0)
  if (!total) return null
  const ticket = Math.min(total - 1, Math.floor(rand * total))
  let walked = 0
  for (const e of pool) {
    if (ticket < walked + e.count) return { winner: e, ticket: ticket + 1, total, entrants: pool.length }
    walked += e.count
  }
  return null
}

// ---- referral codes -------------------------------------------------------
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789' // no 0/O/1/I/L, easy to read out loud
export function newReferralCode(rand = randomFloat) {
  let out = 'SV-'
  for (let i = 0; i < 5; i++) out += CODE_CHARS[Math.floor(rand() * CODE_CHARS.length)]
  return out
}
export function normaliseCode(value) {
  const v = String(value || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
  const body = v.startsWith('SV') ? v.slice(2) : v
  return body.length === 5 ? 'SV-' + body : ''
}
export const validCode = c => /^SV-[A-HJKMNP-Z2-9]{5}$/.test(String(c || ''))

// ---- sharing ---------------------------------------------------------------
export function appLink(origin, code = '') {
  const base = String(origin || '').replace(/\/+$/, '')
  return code ? base + '/?ref=' + encodeURIComponent(code) : base + '/'
}
export function shareAppMessage({ origin, code, name = 'Star Village' } = {}) {
  const link = appLink(origin, code)
  return {
    title: name,
    text: 'Join me on ' + name + ' — chat with neighbours, spin the wheel and win prizes.' + (code ? ' Use my code ' + code + ' when you sign up.' : ''),
    url: link
  }
}
export function shareGroupMessage({ origin, room, code = '' } = {}) {
  const base = String(origin || '').replace(/\/+$/, '')
  return {
    title: room?.name || 'Star Village group',
    text: 'Join the “' + (room?.name || 'Village') + '” group on Star Village.' + (code ? ' Sign up with my code ' + code + '.' : ''),
    url: base + '/' + (code ? '?ref=' + encodeURIComponent(code) : '') + '#/chat/' + encodeURIComponent(room?.id || 'community')
  }
}
export const shareWhatsappUrl = m => 'https://wa.me/?text=' + encodeURIComponent(m.text + ' ' + m.url)
export const shareText = m => m.text + ' ' + m.url

// ---- names & drafts --------------------------------------------------------
export function entryName(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return 'Neighbour'
  return (parts[0] + (parts[1] ? ' ' + parts[parts.length - 1][0].toUpperCase() + '.' : '')).slice(0, 40)
}

export function drawDetails(d = {}) {
  const prize = String(d.prize || '').trim()
  if (!prize) throw Error('Name the prize.')
  if (prize.length > 80) throw Error('Keep the prize name under 80 characters.')
  const details = String(d.details || '').trim()
  if (details.length > 300) throw Error('Keep the description under 300 characters.')
  const closes = String(d.closesAt || '').trim()
  if (closes && !/^\d{4}-\d{2}-\d{2}$/.test(closes)) throw Error('Pick a valid closing date.')
  const every = d.spinEveryDays === undefined || d.spinEveryDays === '' ? 1 : Number(d.spinEveryDays)
  if (!Number.isInteger(every) || every < 1 || every > spinDaysMax) throw Error('Spins can be set to once every 1 to ' + spinDaysMax + ' days.')
  const wheel = wheelDetails(d.wheel === undefined ? defaultWheel() : d.wheel)
  return { prize, details, closesAt: closes, spinEveryDays: every, wheel, emoji: String(d.emoji || '🎁').trim().slice(0, 4) || '🎁' }
}

export const drawIsOpen = (draw, now = Date.now()) => !!draw && draw.status === 'Open' && !(draw.closesAt && now > new Date(draw.closesAt + 'T23:59:59+02:00').getTime())

export function rewardsSeed(now = Date.now()) {
  const at = ms => new Date(now - ms).toISOString()
  return {
    draws: [
      { id: 'dr-open', status: 'Open', prize: 'R500 grocery voucher', details: 'One winner for the whole village. Every entry is a ticket in the hat — the more you collect, the better your chance.', emoji: '🎁', closesAt: '', spinEveryDays: 1, wheel: wheelPreset('R10 voucher'), totalEntries: 214, entrants: 38, createdAt: at(5 * 86400e3) },
      { id: 'dr-old', status: 'Drawn', prize: 'Braai pack for the family', details: '', emoji: '🔥', totalEntries: 187, entrants: 33, winnerUid: 'sample-nhlamulo', winnerName: 'Nhlamulo K.', winnerHouse: '37', winningTicket: 91, drawnAt: at(20 * 86400e3), createdAt: at(34 * 86400e3) }
    ],
    entries: [
      { id: 'sample-tiyani', uid: 'sample-tiyani', name: 'Tiyani M.', house: '12', count: 31, spin: 20, share: 5, referral: 6, bonus: 0 },
      { id: 'sample-naledi', uid: 'sample-naledi', name: 'Naledi P.', house: '8', count: 24, spin: 14, share: 4, referral: 6, bonus: 0 },
      { id: 'sample-refilwe', uid: 'sample-refilwe', name: 'Refilwe D.', house: '55', count: 17, spin: 12, share: 5, referral: 0, bonus: 0 }
    ],
    claims: []
  }
}
