import test from 'node:test'
import assert from 'node:assert/strict'
import { issue, applyAudit } from '../verify.js'
const q = {
  type: 0,
  stem: "$x^2+(y')^2=1$",
  topic: '分支',
  answer: 'B',
  options: ['正', '正负'],
  solution: '两支',
  pending: true,
}
test('复核可修正题干和答案，缺项、歧义与无效修正仍待核对', () => {
  const items = applyAudit(
    [q, q, q, q, q, q],
    [
      { index: 0, status: 'corrected', patch: { answer: 'A', stem: '新题' } },
      { index: 1, status: 'ok' },
      { index: 2, status: 'unsure', reason: '请核对原图' },
      { index: 3, status: 'ok' },
      { index: 3, status: 'ok' },
      { index: 4, status: 'corrected', patch: { foo: '?' } },
    ],
  )
  assert.equal(items[0].answer, 'A')
  assert.equal(items[0].stem, '新题')
  assert.deepEqual(
    items.map((i) => i.pending),
    [false, false, true, true, true, true],
  )
  assert.equal(items[2].reviewNote, '请核对原图')
  assert.equal(q.answer, 'B')
})
test('强制拦截无法渲染的公式、残缺选项与答案冲突', () => {
  assert.equal(issue(q), '')
  for (const p of [
    { answer: 'C' },
    { options: ['a', 'a'] },
    { sourceAnswer: 'A' },
    { stem: '$x^{2$' },
    { stem: '$x' },
    { stem: '$y^{\\square}$' },
    { stem: 'EMBED Equation.DSMT4' },
  ]) {
    assert.ok(
      applyAudit([{ ...q, ...p }], [{ index: 0, status: 'ok' }])[0].pending,
    )
  }
})
