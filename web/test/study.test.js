import test from 'node:test'
import assert from 'node:assert/strict'
import { demo, variants } from '../src/sample.js'
import {
  plan,
  activate,
  inProgress,
  start,
  tick,
  switchMode,
  advance,
  passed,
  current,
  clock,
} from '../src/core.js'
test('按板块分关，跨卷重复题合并，待核对题不参加训练', () => {
  const c = demo()
  c.papers[1].qs.push(c.papers[0].qs[0], {
    ...c.papers[0].qs[0],
    pending: true,
    topic: '待核对',
  })
  const g = plan(c)
  assert.deepEqual(
    g.map((x) => x.qs.length),
    [4, 2, 3, 2, 1],
  )
  assert.equal(g[0].papers.size, 3)
  assert.match(g[0].qs[0].origin, /2024/)
})
test('短休、回到原题、计时结束、跨轮及等待出题', () => {
  const g = plan(demo())[0]
  const s = start(g, g.pref, 0)
  s.draft = 'A'
  switchMode(s, 'break', 120000)
  tick(s, 190000)
  assert.equal(s.mode, 'rested')
  switchMode(s, 'focus', 195000)
  assert.equal(clock(s.until - 195000), '06:00')
  assert.equal(s.rest, 60000)
  tick(s, 560000)
  assert.equal(s.mode, 'timeout')
  assert.equal(s.records.length, 0)
  assert.equal(s.draft, 'A')
  switchMode(s, 'focus', 600000)
  assert.equal(clock(s.until - 600000), '08:00')
  switchMode(s, 'waiting', 605000)
  tick(s, 800000)
  assert.equal(s.focus, 485000)
})
test('不会必须填写错因，所有题型均需完成 3～5 题和复盘', () => {
  for (const g of plan(demo()))
    for (const count of [3, 4, 5])
      for (const mix of [true, false]) {
        const s = start(g, { ...g.pref, count, mix })
        s.feedback = { ok: false }
        advance(s)
        assert.equal(s.records.length, 0)
        s.cause = '没有思路'
        for (let i = 0; i < g.qs.length + count; i++) {
          if (i === g.qs.length) {
            assert.equal(s.mode, 'waiting')
            s.variants = variants(s)
            switchMode(s, 'focus')
          }
          if (i) s.feedback = { ok: true }
          const q = current(s)
          if (!q.type) {
            assert.equal(new Set(q.options).size, 4)
            assert.ok(q.options[q.answer.charCodeAt(0) - 65])
          }
          assert.ok(!passed(s))
          advance(s)
        }
        assert.equal(s.stage, 'review')
        assert.ok(!passed(s))
        s.mastery = '需再练'
        assert.ok(passed(s))
      }
})
test('自由选关会独立保留复盘、答题草稿和剩余专注时间', () => {
  const c = demo()
  const groups = plan(c)
  const first = start(groups[0], groups[0].pref, 0)
  first.draft = 'B'
  c.session = first
  const second = start(groups[3], groups[3].pref, 45000)
  activate(c, second, 45000)
  assert.equal(first.mode, 'paused')
  assert.equal(first.left, first.pref.focus * 60000 - 45000)
  second.stage = 'review'
  second.mastery = '已掌握'
  const restored = JSON.parse(JSON.stringify(c))
  const pending = plan(restored).find((g) => g.id === first.group)
  activate(restored, pending.session, 100000)
  assert.equal(restored.session.draft, 'B')
  assert.equal(restored.session.left, first.left)
  const reviewing = plan(restored).find((g) => g.id === second.group)
  assert.equal(reviewing.session.mastery, '已掌握')
  assert.equal(reviewing.done, false)
  activate(restored, reviewing.session, 120000)
  assert.equal(inProgress(restored).length, 2)
  assert.equal(restored.session.stage, 'review')
  assert.equal(restored.history.length, 0)
  delete restored.session
  assert.equal(inProgress(restored)[0].id, first.id)
})
test('已通关的记录按板块和关卡匹配，重练中仍能看过去每一次答题', () => {
  const c = demo()
  const g = plan(c)[0]
  const a = start(g, g.pref, 0)
  const b = start(g, g.pref, 10)
  a.finished = 20
  b.finished = 30
  c.history = [
    a,
    b,
    { ...b, id: 'other', group: '2-' + g.topic, type: 2, finished: 40 },
  ]
  c.session = start(g, g.pref, 50)
  const before = JSON.stringify(c)
  const result = plan(c).find((x) => x.id === g.id)
  assert.equal(result.done, true)
  assert.equal(result.session.id, c.session.id)
  assert.deepEqual(
    result.attempts.map((x) => x.id),
    [b.id, a.id],
  )
  assert.equal(JSON.stringify(c), before)
  c.papers[0].qs.push({ ...g.qs[0], stem: '新增试题', id: 'extra' })
  const changed = plan(c).find((x) => x.id === g.id)
  assert.equal(changed.done, false)
  assert.equal(changed.attempts.length, 2)
})
