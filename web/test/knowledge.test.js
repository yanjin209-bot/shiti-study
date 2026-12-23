import test from 'node:test'
import assert from 'node:assert/strict'
import katex from 'katex'
import { buildMap, chapters, finished } from '../src/knowledge.js'
import { plan } from '../src/core.js'
import { demo } from '../src/sample.js'

test('常微分速记的考点唯一、字段完整、公式可渲染', () => {
  const items = chapters.flatMap((b) => b.items)
  assert.equal(chapters.length, 6)
  assert.equal(items.length, 29)
  assert.equal(new Set(items.map((n) => n.name)).size, 29)
  for (const item of items) {
    for (const text of [item.rule, item.example, item.pitfall]) {
      assert.ok(text)
      const parts = text.split('$')
      assert.equal(parts.length % 2, 1)
      for (let i = 1; i < parts.length; i += 2)
        katex.renderToString(parts[i], { strict: false, throwOnError: true })
    }
  }
})

test('跨题型合并考点，保留每个出处和关卡，所有关卡完成才标为已通关', () => {
  const topic = '基解矩阵之间的关系'
  const judge = { type: 0, topic: '判断题 · ' + topic, stem: '判断' }
  const proof = { type: 3, topic, stem: '证明' }
  const c = {
    name: '常微分',
    papers: [
      { label: 'B', qs: [judge, { ...judge, stem: '再判断' }] },
      { label: 'C', qs: [proof] },
      { label: 'D', qs: [{ ...proof, pending: true }] },
    ],
    history: [],
    prefs: {},
  }
  const groups = plan(c)
  const branches = buildMap(c, groups)
  assert.equal(branches.length, 1)
  assert.equal(branches[0].items.length, 1)
  const node = branches[0].items[0]
  assert.equal(node.name, topic)
  assert.equal(node.sources.length, 3)
  assert.equal(node.papers.size, 2)
  assert.equal(node.groups.length, 2)
  groups[0].done = true
  assert.equal(finished(node), false)
  groups[1].done = true
  assert.equal(finished(node), true)
})

test('其他课程按题型展示，生成导图不修改课程记录', () => {
  const c = demo()
  const before = structuredClone(c)
  const nodes = buildMap(c, plan(c)).flatMap((b) => b.items)
  assert.equal(
    nodes.flatMap((n) => n.sources).length,
    c.papers.flatMap((p) => p.qs).filter((q) => !q.pending).length,
  )
  assert.ok(nodes.every((n) => n.groups.length && n.rule === n.sources[0].q.method))
  assert.deepEqual(c, before)
})
