import React, { useState, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import {
  LayoutDashboard,
  Network,
  BookOpen,
  BookOpenCheck,
  Files,
  Bookmark,
  History,
  Settings2,
  Plus,
  ChevronsUpDown,
  ChevronRight,
  ArrowRight,
  Timer,
  Layers,
  FileText,
  Flame,
  ChartNoAxesColumn,
  Sparkles,
  Check,
  Menu,
  X,
  Clock3,
  CalendarDays,
  GraduationCap,
  CloudCheck,
  Target,
  ArrowUp,
  ArrowDown,
  ListFilter,
  LibraryBig,
  BookMarked,
  FileCheck2,
  Flag,
  Play,
  NotebookPen,
  FolderOpen,
  PanelLeftClose,
} from 'lucide-react'
import { demo } from './sample'
import {
  types,
  plan,
  high,
  emptyCourse,
  start,
  activate,
  inProgress,
  clock,
  tick,
  uid,
} from './core'
import { Modal, Settings, Mark, Tabs, api, Empty, Field, Rich } from './ui'
import { Library, Importer } from './library'
import { Prepare, Training, Review, Mistakes } from './training'
import './style.css'
import { MindMap } from './mindmap'

const nav = [
  ['训练总览', LayoutDashboard],
  ['试卷库', Files],
  ['错题重练', BookMarked],
  ['复盘记录', History],
  ['思维导图', Network],
]
const root = createRoot(document.getElementById('root'))
let revision = 0,
  saving = false,
  pending = null,
  failed = false
let retryTimer,
  retries = 0
function progressWarning(message, conflict) {
  const bar = document.getElementById('error')
  bar.replaceChildren(message + ' 本次更改尚未保存。')
  const action = (label, onClick) => {
    const button = document.createElement('button')
    button.textContent = label
    button.onclick = onClick
    bar.append(button)
  }
  if (!conflict) action('重试保存', () => flush())
  action('导出进度', () => {
    if (!pending) return
    const url = URL.createObjectURL(
      new Blob([JSON.stringify({ rev: revision, data: JSON.parse(pending) })], {
        type: 'application/json',
      }),
    )
    const link = document.createElement('a')
    link.href = url
    link.download = '拾题-未保存进度-' + Date.now() + '.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 5000)
  })
}
function save(data) {
  pending = JSON.stringify(data)
  retries = 0
  return flush()
}
async function flush() {
  if (saving || !pending) return
  clearTimeout(retryTimer)
  saving = true
  try {
    while (pending) {
      const snap = pending
      try {
        const res = await api('save', { rev: revision, data: JSON.parse(snap) })
        revision = res.rev
        if (pending === snap) pending = null
        failed = false
        retries = 0
        document.getElementById('error').replaceChildren()
      } catch (e) {
        failed = true
        progressWarning(e.message, e.status === 409)
        if ((!e.status || e.status >= 500) && retries < 3)
          retryTimer = setTimeout(flush, 1000 * 2 ** retries++)
        break
      }
    }
  } finally {
    saving = false
  }
}
window.addEventListener('beforeunload', (e) => {
  if (saving || failed) {
    e.preventDefault()
    e.returnValue = ''
  }
})
function Logo() {
  return (
    <div className="brand">
      <span className="logo">
        <BookOpenCheck size={25} strokeWidth={2.3} />
      </span>
      DeepSeek<span className="brandSmall">复习助手</span>
    </div>
  )
}
function App({ init }) {
  const [db] = useState(init.data || { courses: [demo()], index: 0 }),
    [config, setConfig] = useState(init.config),
    [, refresh] = useState(0)
  const c = db.courses[db.index],
    s = c.session
  const [page, go] = useState(
      location.hash === '#mindmap' &&
        (!s || s.mode === 'paused' || s.stage === 'review')
        ? 4
        : s
          ? 'training'
          : 0,
    ),
    [modal, show] = useState(null),
    [menu, toggle] = useState(false),
    [setting, settings] = useState(false),
    [notice, say] = useState(''),
    [name, rename] = useState('')
  const update = () => {
    refresh((v) => v + 1)
    save(db)
  }
  const notify = (msg) => {
    say(msg)
    clearTimeout(window.toasting)
    window.toasting = setTimeout(() => say(''), 3100)
  }
  const groups = plan(c)
  const mistakes = c.history
    .flatMap((h) => h.records)
    .filter((r) => (!r.ok || r.star || r.hint) && !c.cleared.includes(r.q.id))
    .filter((r, i, all) => all.findIndex((a) => a.q.id === r.q.id) === i)
  const goto = (p) => {
    if (p === 4 || location.hash === '#mindmap')
      window.history.replaceState(
        null,
        '',
        window.shiti ? (p === 4 ? '#mindmap' : '#') : location.pathname + location.search + (p === 4 ? '#mindmap' : ''),
      )
    go(p)
    show(null)
    toggle(false)
    window.scrollTo(0, 0)
  }
  const pick = (g, intent = 'open') => {
    if (intent === 'open' && g?.attempts?.length) {
      show({ history: g.attempts[0] })
      return
    }
    const session = g ? inProgress(c).find((x) => x.group === g.id) : c.session
    if (session) {
      if (session !== c.session) {
        activate(c, session)
        update()
      }
      goto('training')
    } else if (g) show({ group: g })
    else show('import')
  }
  const addCourse = (n) => {
    if (!n.trim()) return
    db.courses.push(emptyCourse(n.trim()))
    db.index = db.courses.length - 1
    update()
    goto(0)
    rename('')
    show('import')
  }
  const openSettings = () => {
    settings(true)
    toggle(false)
  }
  const changeCourse = (i) => {
    db.index = i
    update()
    goto(db.courses[i].session ? 'training' : 0)
  }
  const [dropped, receive] = useState([])
  useEffect(() => {
    const prevent = (e) => {
      if (e.dataTransfer?.types.includes('Files')) e.preventDefault()
    }
    const drop = (e) => {
      if (!e.dataTransfer?.files.length) return
      e.preventDefault()
      if (modal || setting || page === 'training') return
      receive([...e.dataTransfer.files])
      show('import')
    }
    window.addEventListener('dragover', prevent)
    window.addEventListener('drop', drop)
    return () => {
      window.removeEventListener('dragover', prevent)
      window.removeEventListener('drop', drop)
    }
  }, [modal, setting, page])
  const props = {
    c,
    db,
    update,
    notify,
    config,
    openSettings,
    groups,
    goto,
    pick,
    show,
  }
  return (
    <>
      <div id="error" />
      {page === 'training' && s ? (
        <Training key={s.id} {...props} />
      ) : (
        <div className="shell">
          {menu && <div className="shade" onClick={() => toggle(false)} />}
          <aside className={menu ? 'visible' : ''}>
            <Logo />
            <button
              className="course"
              title={c.name}
              onClick={() => show('courses')}
            >
              <span className="book">
                <GraduationCap size={20} />
              </span>
              <span className="truncate">{c.name}</span>
              <ChevronsUpDown size={15} />
            </button>
            <div className="caption">学习空间</div>
            <nav>
              {nav.map(([label, I], i) => (
                <button
                  className={page === i ? 'current' : ''}
                  key={i}
                  onClick={() => goto(i)}
                >
                  <I size={19} />
                  {label}
                  {i === 2 && mistakes.length > 0 && <em>{mistakes.length}</em>}
                </button>
              ))}
            </nav>
            <div className="sideBottom">
              <button className="set" onClick={openSettings}>
                <Settings2 size={19} />
                模型设置
              </button>
              <div className="model">
                <span className="ai">
                  <Sparkles size={18} />
                </span>
                <div>
                  <b>DeepSeek</b>
                  <small>
                    <i className={config.configured ? 'dot' : 'dot grey'} />
                    {config.configured ? '密钥已配置' : '未配置密钥'}
                  </small>
                </div>
                <button
                  className="icon"
                  aria-label="配置 DeepSeek"
                  onClick={openSettings}
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </aside>
          <div className="workspace">
            <main>
              <header className="top row between">
                <div className="row">
                  <button
                    className="icon mobile"
                    aria-label="导航"
                    onClick={() => toggle(true)}
                  >
                    <Menu />
                  </button>
                  <h1>{nav[page][0]}</h1>
                  {<span className="demo">{c.demo ? '示例课程' : c.name}</span>}
                </div>
                <div className="row">
                  <span className="date">
                    <CalendarDays size={16} />
                    {new Intl.DateTimeFormat('zh-CN', {
                      month: 'long',
                      day: 'numeric',
                      weekday: 'long',
                    }).format(new Date())}
                  </span>
                  <button className="primary" onClick={() => show('import')}>
                    <Plus size={18} />
                    导入试卷
                  </button>
                </div>
              </header>
              {page === 4 && <MindMap key={c.id} {...props} />}
              {page === 0 && <Home key={c.id} {...props} />}
              {page === 1 && <Library {...props} />}
              {page === 2 && <Mistakes {...props} list={mistakes} />}
              {page === 3 && (
                <div className="stack">
                  {!c.history.length && (
                    <Empty title="完成一关后，复盘会保存在这里">
                      <button className="primary" onClick={() => goto(0)}>
                        返回训练总览
                      </button>
                    </Empty>
                  )}
                  {c.history.map((h) => (
                    <button
                      className="panel history"
                      key={h.id}
                      onClick={() => show({ history: h })}
                    >
                      <Mark t={h.type} />
                      <span className="grow">
                        <b>
                          {types[h.type]} · {h.topic}
                        </b>
                        <small>
                          {new Date(h.finished).toLocaleString('zh-CN')}　专注{' '}
                          {clock(h.focus)}
                        </small>
                      </span>
                      {h.mastery}
                      <ChevronRight size={18} />
                    </button>
                  ))}
                </div>
              )}
            </main>
          </div>
        </div>
      )}
      {modal === 'courses' && (
        <Modal title="我的课程" close={() => show(null)}>
          <div className="stack">
            {db.courses.map((d, i) => (
              <button
                key={d.id}
                className="courseRow"
                onClick={() => changeCourse(i)}
              >
                <GraduationCap />
                {d.name}
                {d.demo ? '（示例）' : ''}
                {inProgress(d).length ? ' · 训练中' : ''}
                {i === db.index && <Check size={18} />}
              </button>
            ))}
            <form
              className="row"
              onSubmit={(e) => {
                e.preventDefault()
                addCourse(name)
              }}
            >
              <input
                value={name}
                onChange={(e) => rename(e.target.value)}
                placeholder="新课程名称"
                maxLength={50}
              />
              <button className="primary" disabled={!name.trim()}>
                新建课程
              </button>
            </form>
          </div>
        </Modal>
      )}
      {modal === 'import' && (
        <Importer
          {...props}
          initialFiles={dropped}
          consumed={() => receive([])}
          close={() => show(null)}
        />
      )}
      {modal === 'levels' && (
        <Modal title="自由选关" close={() => show(null)} wide>
          <p className="muted">每关单独保存进度，随时可以回来继续。</p>
          <Levels groups={groups} pick={pick} current={s?.group} />
        </Modal>
      )}
      {modal?.group && (
        <Prepare
          g={modal.group}
          close={() => show(null)}
          {...props}
          begin={(pref, remember) => {
            if (remember) c.prefs[modal.group.type] = pref
            activate(c, start(modal.group, pref))
            update()
            goto('training')
          }}
        />
      )}
      {modal?.history && (
        <PastAttempts
          initial={modal.history}
          c={c}
          groups={groups}
          pick={pick}
          close={() => show(null)}
        />
      )}
      {setting && (
        <Settings
          config={config}
          setConfig={setConfig}
          close={() => settings(false)}
        />
      )}
      {notice && <div className="toast">{notice}</div>}
    </>
  )
}
function PastAttempts({ initial, c, groups, pick, close }) {
  const [selected, select] = useState(initial)
  const group = groups.find((g) => g.id === initial.group)
  const attempts =
    group?.attempts || c.history.filter((h) => h.group === initial.group)
  const format = (h) =>
    new Date(h.finished).toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })
  return (
    <Modal wide title={types[selected.type] + ' · 历史记录'} close={close}>
      <div className="pastToolbar row between">
        {attempts.length > 1 ? (
          <select
            aria-label="选择训练记录"
            value={selected.id}
            onChange={(e) =>
              select(attempts.find((h) => h.id === e.target.value))
            }
          >
            {attempts.map((h, i) => (
              <option key={h.id} value={h.id}>
                第 {attempts.length - i} 次　{format(h)}　{h.mastery}
              </option>
            ))}
          </select>
        ) : (
          <small>
            {format(selected)}　共 {selected.records.length} 题
          </small>
        )}
        {group && (
          <button className="ghost" onClick={() => pick(group, 'practice')}>
            {group.session
              ? group.session.stage === 'review'
                ? '继续本关复盘'
                : '继续训练'
              : group.done
                ? '重新练习'
                : '练习当前题组'}
            <ArrowRight size={16} />
          </button>
        )}
      </div>
      <div className="pastBody" key={selected.id}>
        <Review s={selected} readOnly />
      </div>
    </Modal>
  )
}
function Levels({ groups, pick, sort = false, move, recommended, current }) {
  const [filter, set] = useState(0)
  const total = groups.length
  return (
    <>
      {!sort && (
        <Tabs value={filter} change={set} labels={['全部', ...types]} />
      )}
      {!total && <Empty title="暂时没有可训练的题目" />}
      {groups.map((x, i) => {
        const active = x.session,
          first = recommended === x.id
        if (filter && x.type !== filter - 1) return null
        return (
          <div className="level" key={x.id}>
            <button
              className="levelMain"
              onClick={() => !sort && pick(x)}
              disabled={sort}
            >
              <Mark t={x.type} />
              <span className="grow">
                <span className="levelTitle">
                  <Rich>{x.topic}</Rich>
                  {first && !x.done && <em>推荐</em>}
                </span>
                <small>
                  {types[x.type]}
                  <i />
                  {(active?.originals || x.qs).length} 道真题
                  <i />
                  {(active?.pref || x.pref).count} 道变式
                </small>
              </span>
              {!sort && (
                <>
                  <span
                    className={'status ' + (active || x.done ? 'green' : '')}
                  >
                    {current === x.id
                      ? '当前关'
                      : active?.stage === 'review'
                        ? '待复盘'
                        : active
                          ? x.attempts.length
                            ? '重练中'
                            : '继续训练'
                          : x.done
                            ? '已通关'
                            : '未开始'}
                  </span>
                  {!!x.attempts.length && (
                    <span className="historyLink">
                      <History size={15} />
                      查看记录
                    </span>
                  )}
                  <ChevronRight className="chev" size={18} />
                </>
              )}
            </button>
            {sort && (
              <>
                <button
                  className="icon"
                  disabled={!i}
                  onClick={() => move(i, -1)}
                >
                  <ArrowUp />
                </button>
                <button
                  className="icon"
                  disabled={i === total - 1}
                  onClick={() => move(i, 1)}
                >
                  <ArrowDown />
                </button>
              </>
            )}
          </div>
        )
      })}
      {!!total && !groups.some((x) => !filter || x.type === filter - 1) && (
        <Empty title="这个板块还没有题目" />
      )}
    </>
  )
}
function Home({ c, groups, pick, show, goto, update }) {
  const [sort, sorting] = useState(false)
  const pending = inProgress(c)
  const s = pending[0]
  const attempts = [...c.history, ...pending]
  const g = s
    ? {
        id: s.group,
        topic: s.topic,
        type: s.type,
        pref: s.pref,
        qs: s.originals,
      }
    : groups.find((x) => !x.done) || groups[0]
  const done = groups.filter((x) => x.done).length,
    total = groups.length,
    percent = total ? Math.round((done * 100) / total) : 0
  const n = c.papers.flatMap((p) => p.qs).filter((q) => q.pending).length
  const move = (i, dir) => {
    const order = groups.map((g) => g.id)
    ;[order[i], order[i + dir]] = [order[i + dir], order[i]]
    c.order = order
    update()
  }
  return (
    <>
      <section className="hero">
        {g ? (
          <>
            <div className="eyebrow">
              <Flag size={15} fill="currentColor" />
              {s ? '进行中' : done === total ? '重温关卡' : '推荐训练'}
              <i />
              {types[g.type]}板块
            </div>
            <h2>{g.topic}</h2>
            <div className="meta">
              <span>
                <FileText /> {g.qs.length} 道真题
              </span>
              <span>
                <Layers /> {g.pref.count} 道变式
              </span>
              <span>
                <Timer /> {g.pref.focus} 分钟专注
              </span>
            </div>
            <button
              className="primary"
              onClick={() => pick(g, s ? 'practice' : 'open')}
            >
              {s
                ? s.stage === 'review'
                  ? '继续复盘'
                  : '继续训练'
                : g.attempts?.length
                  ? '查看记录'
                  : '开始训练'}
              <ArrowRight size={18} />
            </button>
          </>
        ) : (
          <>
            <div className="eyebrow">
              <BookOpen size={16} />
              我的课程
            </div>
            <h2>准备好你的历年试卷</h2>
            <p>导入试卷，按考点生成闯关计划。</p>
            <button className="primary" onClick={() => show('import')}>
              导入第一份试卷
              <ArrowRight size={17} />
            </button>
          </>
        )}
      </section>
      {n > 0 && (
        <button className="notice pending" onClick={() => goto(1)}>
          还有 {n} 道题待核对，确认后加入计划 <ChevronRight size={15} />
        </button>
      )}
      <div className="dashboard">
        <section className="panel plan">
          <div className="row between">
            <h2>闯关计划</h2>
            <button
              className="text"
              onClick={() => {
                sorting(!sort)
              }}
            >
              {sort ? <Check size={16} /> : <ListFilter size={16} />}
              {sort ? '完成排序' : '调整顺序'}
            </button>
          </div>
          <Levels
            key={String(sort)}
            groups={groups}
            pick={pick}
            sort={sort}
            move={move}
            recommended={!s && g?.id}
          />
        </section>
        <div className="rightcol">
          <section className="panel progress">
            <h2>学习进度</h2>
            <div className="ringRow">
              <div className="ring" style={{ '--arc': percent * 3.6 + 'deg' }}>
                <strong>
                  {percent}
                  <small>%</small>
                </strong>
              </div>
              <div className="numbers">
                <p>
                  已通关
                  <b>
                    {done} / {total} 关
                  </b>
                </p>
                <p>
                  已练习
                  <b>{attempts.reduce((a, h) => a + h.records.length, 0)} 题</b>
                </p>
                <p>
                  专注时长
                  <b>
                    {Math.floor(
                      attempts.reduce((a, h) => a + h.focus, 0) / 60000,
                    )}{' '}
                    分钟
                  </b>
                </p>
              </div>
            </div>
          </section>
          <section className="panel topics">
            <div className="row between">
              <h2>高频考点</h2>
              <span className="muted">共 {c.papers.length} 份卷</span>
            </div>
            {high(c).map(([topic, set], i) => (
              <button
                key={topic}
                title={[...set].join('、')}
                onClick={() =>
                  pick(
                    groups.find((x) => x.topic === topic && !x.done) ||
                      groups.find((x) => x.topic === topic),
                  )
                }
              >
                <div className="row between">
                  <span className="truncate">
                    <Rich>{topic}</Rich>
                  </span>
                  <span>
                    {set.size} / {c.papers.length} 卷
                  </span>
                </div>
                <div className="track">
                  <div
                    style={{
                      width: (100 * set.size) / c.papers.length + '%',
                      background: ['#24a17c', '#72bda9', '#eab670'][i % 3],
                    }}
                  />
                </div>
              </button>
            ))}
            {!total && <p className="muted">核对试题后显示考点分布</p>}
          </section>
        </div>
      </div>
    </>
  )
}
api('load')
  .then((init) => {
    revision = init.rev
    root.render(<App init={init} />)
  })
  .catch((err) =>
    root.render(
      <div className="empty">
        <h2>暂时无法加载学习记录</h2>
        <p>{err.message}</p>
        <button className="primary" onClick={() => location.reload()}>
          重新连接
        </button>
      </div>,
    ),
  )
