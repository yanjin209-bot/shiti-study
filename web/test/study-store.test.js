import test from 'node:test'
import assert from 'node:assert/strict'
import {
  mkdtempSync,
  rmSync,
  writeFileSync,
  readFileSync,
  existsSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { studyStore } from '../study-store.js'
function setup(t) {
  const dir = mkdtempSync(join(tmpdir(), 'shiti-store-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const data = { index: 0, courses: [{ papers: [], history: [] }] }
  const state = { rev: 12, data }
  writeFileSync(join(dir, 'study.json'), JSON.stringify(state))
  return { dir, state, tmp: join(dir, 'study.json.tmp') }
}
test('重启时恢复中断在替换前的完整复盘，重复请求不会重复通关', (t) => {
  const { dir, state, tmp } = setup(t)
  state.data.courses[0].history.push({ id: 'done' })
  writeFileSync(tmp, JSON.stringify({ ...state, rev: 13 }))
  const store = studyStore(dir)
  assert.deepEqual(store.load(), { ...state, rev: 13 })
  assert.ok(!existsSync(tmp))
  assert.deepEqual(store.save(state), { rev: 13 })
  const newRound = structuredClone(state)
  newRound.data.courses[0].session = { id: 'new' }
  assert.throws(() => store.save(newRound), { status: 409 })
  assert.deepEqual(store.save({ ...newRound, rev: 13 }), { rev: 14 })
  assert.deepEqual(studyStore(dir).load(), { ...newRound, rev: 14 })
})
test('过期、跳版、缺字段和截断的临时记录不会覆盖正式进度', (t) => {
  for (const blob of [
    '{"rev":',
    '{"rev":13}',
    ...[11, 14].map((rev) =>
      JSON.stringify({
        rev,
        data: { index: 0, courses: [{ papers: [], history: [] }] },
      }),
    ),
  ]) {
    const { dir, state, tmp } = setup(t)
    writeFileSync(tmp, blob)
    const store = studyStore(dir)
    assert.deepEqual(store.load(), state)
    assert.throws(() => store.save({ rev: 12, data: {} }), { status: 400 })
    assert.deepEqual(JSON.parse(readFileSync(join(dir, 'study.json'))), state)
  }
})
