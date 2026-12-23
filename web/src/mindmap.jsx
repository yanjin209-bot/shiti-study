import React, { useState } from 'react'
import {
  ChevronRight,
  Search,
  Check,
  Map as MapIcon,
  BookOpen,
} from 'lucide-react'
import { types } from './core'
import { buildMap, finished, colors } from './knowledge'
import { Tree } from './map-tree'
import { Modal, Rich, Files, Empty } from './ui'
import './map-tree.css'
import './mindmap.css'

function Guide({ node }) {
  return (
    <div className="km-guide">
      {node.rule && (
        <p>
          <b>解法</b>
          <Rich>{node.rule}</Rich>
        </p>
      )}
      {node.example && (
        <p>
          <b>举例</b>
          <Rich>{node.example}</Rich>
        </p>
      )}
      {node.pitfall && (
        <p>
          <b>易错</b>
          <Rich>{node.pitfall}</Rich>
        </p>
      )}
    </div>
  )
}
function KnowledgeDetail({ node, close, pick }) {
  return (
    <Modal wide title={node.name} close={close}>
      <div className="stack km-detail">
        <small>
          {node.papers.size} 份试卷 · {node.sources.length} 道真题 ·{' '}
          {node.groups.length} 个关卡
        </small>
        <Guide node={node} />
        <div className="row wrap">
          {node.groups.map((g) => (
            <button className="ghost" key={g.id} onClick={() => pick(g)}>
              {g.topic.startsWith('判断题') ? '判断题' : types[g.type]} ·{' '}
              {g.attempts.length
                ? '查看记录'
                : g.session
                  ? '继续训练'
                  : '开始训练'}
              <ChevronRight size={15} />
            </button>
          ))}
        </div>
        <h3>历年真题</h3>
        {node.sources.map(({ q, paper, files }) => (
          <details className="record" key={q.id}>
            <summary>
              {paper}　{q.ref}
            </summary>
            <p>
              <Rich>{q.stem}</Rich>
            </p>
            {q.options.map((v, i) => (
              <p key={i}>
                {String.fromCharCode(65 + i)}．<Rich>{v}</Rich>
              </p>
            ))}
            <p>
              <b>参考答案　</b>
              <Rich>{q.answer}</Rich>
            </p>
            <p>
              <Rich>{q.solution}</Rich>
            </p>
            <Files files={files} page={q.page} />
          </details>
        ))}
      </div>
    </Modal>
  )
}
export function MindMap({ c, groups, pick, show }) {
  const [filter, setFilter] = useState('all'),
    [query, search] = useState(''),
    [collapsed, setCollapsed] = useState([]),
    [selected, select] = useState(null),
    [notes, changeView] = useState(false)
  const all = buildMap(c, groups),
    nodes = all.flatMap((b) => b.items)
  const branches = all
    .map((b) => ({
      ...b,
      items: b.items.filter(
        (n) =>
          (filter === 'all' ||
            (filter === 'high' ? n.papers.size >= 2 : !finished(n))) &&
          [b.title, n.name, n.rule, n.example, n.pitfall]
            .join(' ')
            .toLowerCase()
            .includes(query.toLowerCase().trim()),
      ),
    }))
    .filter((b) => b.items.length)
  const toggle = (i) =>
    setCollapsed((v) => (v.includes(i) ? v.filter((n) => n !== i) : [...v, i]))
  if (!nodes.length)
    return (
      <Empty title="还没有可展示的考点">
        <button className="primary" onClick={() => show('import')}>
          导入试卷
        </button>
      </Empty>
    )
  return (
    <section className="panel km-panel">
      <div className="row between wrap km-bar">
        <div className="row wrap">
          <div className="segments">
            {[
              ['all', '全部'],
              ['high', '两卷及以上'],
              ['todo', '未通关'],
            ].map(([key, label]) => (
              <button
                key={key}
                aria-pressed={filter === key}
                className={filter === key ? 'on' : ''}
                onClick={() => {
                  setFilter(key)
                  setCollapsed([])
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <label className="km-search">
            <Search size={15} />
            <input
              type="search"
              placeholder="搜索考点或解法"
              aria-label="搜索考点或解法"
              value={query}
              onChange={(e) => {
                search(e.target.value)
                setCollapsed([])
              }}
            />
          </label>
        </div>
        <button className="ghost" onClick={() => changeView(!notes)}>
          {notes ? <MapIcon size={16} /> : <BookOpen size={16} />}
          {notes ? '思维导图' : '考点速记'}
        </button>
      </div>
      <div className="row between wrap km-help">
        <small>
          {c.papers.length} 份卷 ·{' '}
          {nodes.reduce((a, n) => a + n.sources.length, 0)}{' '}
          道已确认真题　点击考点查看解法、原题和训练记录
        </small>
        <small>
          <Check size={14} />
          对应关卡均已通关
        </small>
      </div>
      {!branches.length ? (
        <Empty title="当前条件下没有考点">
          <button
            className="ghost"
            onClick={() => {
              search('')
              setFilter('all')
            }}
          >
            清除筛选
          </button>
        </Empty>
      ) : notes ? (
        branches.map((b) => (
          <section
            className="km-notes"
            key={b.index}
            style={{ '--tone': colors[b.index % 6] }}
          >
            <h2>{b.title}</h2>
            <p>{b.intro}</p>
            {b.items.map((n) => (
              <article key={n.name}>
                <button className="row between full" onClick={() => select(n)}>
                  <b>{n.name}</b>
                  <span>
                    {n.sources.length} 道真题 <ChevronRight size={16} />
                  </span>
                </button>
                <Guide node={n} />
              </article>
            ))}
          </section>
        ))
      ) : (
        <Tree
          branches={branches}
          select={select}
          collapsed={collapsed}
          toggle={toggle}
          title={c.name}
        />
      )}
      {selected && (
        <KnowledgeDetail
          node={selected}
          close={() => select(null)}
          pick={(g) => {
            select(null)
            pick(g)
          }}
        />
      )}
    </section>
  )
}
