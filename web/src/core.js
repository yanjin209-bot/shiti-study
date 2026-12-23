export const types = ['选择题', '填空题', '大题', '证明题']
export const defaults = (t) => ({
  count: 3,
  focus: [8, 10, 25, 25][t],
  rest: [1, 2, 5, 5][t],
  mix: false,
})
export const uid = () => crypto.randomUUID()
export const key = (q) => q.type + '-' + q.topic
export const norm = (t) => t.replace(/\s+/g, '').trim()
export const clock = (ms) =>
  [
    Math.floor(Math.max(0, Math.ceil(ms / 1000)) / 60),
    Math.max(0, Math.ceil(ms / 1000)) % 60,
  ]
    .map((x) => String(x).padStart(2, '0'))
    .join(':')
export function inProgress(c) {
  return c.session ? [c.session, ...(c.suspended || [])] : c.suspended || []
}

// Each unfinished group owns its questions, answers and timer until review is submitted.
export function activate(c, session, now = Date.now()) {
  if (c.session === session) return
  const previous = c.session
  if (previous?.stage === 'run' && previous.mode === 'focus')
    switchMode(previous, 'paused', now)
  c.suspended = inProgress(c).filter((s) => s.group !== session.group)
  c.session = session
}

export function plan(c) {
  const groups = new Map()
  for (const paper of [...c.papers].sort((a, b) =>
    b.label.localeCompare(a.label, 'zh', { numeric: true }),
  )) {
    for (const q of paper.qs) {
      if (q.pending) continue
      const id = key(q)
      if (!groups.has(id))
        groups.set(id, {
          id,
          type: q.type,
          topic: q.topic,
          papers: new Set(),
          qs: [],
        })
      const g = groups.get(id)
      g.papers.add(paper.label)
      const same = g.qs.find(
        (z) =>
          norm(z.stem + JSON.stringify(z.options)) ===
          norm(q.stem + JSON.stringify(q.options)),
      )
      if (same) {
        same.origin += '、' + paper.label
        continue
      }
      g.qs.push({ ...q, origin: paper.label, files: paper.files })
    }
  }
  // Keep a started round accessible even if the source paper was edited.
  for (const s of inProgress(c)) {
    if (!groups.has(s.group))
      groups.set(s.group, {
        id: s.group,
        type: s.type,
        topic: s.topic,
        papers: new Set(s.originals.map((q) => q.origin)),
        qs: s.originals,
      })
    groups.get(s.group).session = s
  }
  const list = [...groups.values()]
  for (const g of list) {
    g.signature = JSON.stringify(g.qs.map((q) => q.id).sort())
    // Keep past attempts available even if the set of papers later changes.
    g.attempts = c.history
      .filter((h) => h.group === g.id)
      .sort((a, b) => b.finished - a.finished)
    g.done = g.attempts.some((h) => h.signature === g.signature)
    g.pref = c.prefs[g.type] || defaults(g.type)
  }
  const rank = (g) =>
    c.order?.includes(g.id) ? c.order.indexOf(g.id) : Infinity
  return list.sort(
    (a, b) =>
      rank(a) - rank(b) ||
      a.type - b.type ||
      b.papers.size - a.papers.size ||
      b.qs.length - a.qs.length,
  )
}
export function start(g, pref, now = Date.now()) {
  return {
    group: g.id,
    signature: g.signature,
    topic: g.topic,
    type: g.type,
    originals: g.qs,
    variants: [],
    records: [],
    pref,
    stage: 'run',
    mode: 'focus',
    until: now + pref.focus * 60000,
    last: now,
    focus: 0,
    rest: 0,
    spent: 0,
    draft: '',
    id: uid(),
  }
}
export function tick(s, now = Date.now()) {
  if (s.stage !== 'run' || !['focus', 'break'].includes(s.mode)) return s
  const dur = Math.max(0, Math.min(now, s.until) - s.last)
  if (s.mode === 'focus') {
    s.focus += dur
    s.spent += dur
  } else s.rest += dur
  s.last = now
  if (now >= s.until) s.mode = s.mode === 'focus' ? 'timeout' : 'rested'
  return s
}
export function switchMode(s, mode, now = Date.now()) {
  tick(s, now)
  if (s.mode === 'focus') s.left = Math.max(0, s.until - now)
  if (s.mode === 'timeout') s.left = 0
  s.mode = mode
  s.last = now
  s.until =
    now +
    (mode === 'break' ? s.pref.rest * 60000 : s.left || s.pref.focus * 60000)
}
export const current = (s) => s.originals.concat(s.variants)[s.records.length]
export function advance(s, now = Date.now()) {
  tick(s, now)
  const q = current(s)
  if (
    !q ||
    !s.feedback ||
    s.feedback.ok === undefined ||
    (!s.feedback.ok && !s.cause)
  )
    return
  s.records.push({
    q,
    answer: s.draft,
    ...s.feedback,
    cause: s.cause || '',
    hint: s.hint,
    star: s.star,
    ms: s.spent,
  })
  s.feedback = null
  s.draft = ''
  s.spent = 0
  s.hint = false
  s.star = false
  s.cause = ''
  if (s.records.length === s.originals.length + s.pref.count) s.stage = 'review'
  else if (!current(s)) switchMode(s, 'waiting', now)
}
export const passed = (s) =>
  s.stage === 'review' &&
  s.mastery &&
  s.records.length === s.originals.length + s.pref.count
export function high(c) {
  const topics = new Map()
  for (const p of c.papers)
    for (const q of p.qs)
      if (!q.pending) {
        if (!topics.has(q.topic)) topics.set(q.topic, new Set())
        topics.get(q.topic).add(p.label)
      }
  return [...topics].sort((a, b) => b[1].size - a[1].size)
}
export const emptyCourse = (name) => ({
  id: uid(),
  name,
  papers: [],
  prefs: {},
  history: [],
  order: [],
  cleared: [],
})
