import React, { useState, useEffect, useRef } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Maximize,
  Minimize,
  Coffee,
  Bookmark,
  Check,
  Pause,
  Play,
  Lightbulb,
  Timer,
  History,
  List,
  Settings2,
  Flag,
  BookOpen,
  ChevronRight,
  RefreshCw,
} from 'lucide-react'
import { Modal, Mark, Rich, Field, Busy, Files, Empty, api } from './ui'
import {
  types,
  clock,
  tick,
  switchMode,
  advance,
  passed,
  current,
  norm,
  uid,
} from './core'
import { variants } from './sample'
export function Prepare({ g, begin, close, c, config, openSettings }) {
  const [pref, set] = useState({ ...g.pref }),
    [remember, r] = useState(true)
  const change = (obj) => set({ ...pref, ...obj })
  const q = g.qs[0],
    ok =
      Number.isInteger(pref.focus) &&
      pref.focus > 0 &&
      pref.focus <= 180 &&
      Number.isInteger(pref.rest) &&
      pref.rest > 0 &&
      pref.rest <= 60
  return (
    <Modal title="训练准备" close={close}>
      <div className="stack">
        <div className="row">
          <Mark t={g.type} />
          <div>
            <h2>{g.topic}</h2>
            <small>
              {types[g.type]}　{Array.from(g.papers).join('、')}
            </small>
          </div>
        </div>
        <div className="notice">
          <b>知识点速览</b>
          <p>
            <Rich>{q.method}</Rich>
          </p>
          <p>
            易错点　<Rich>{q.trap}</Rich>
          </p>
        </div>
        <div className="flow">
          {g.qs.length} 道真题 <ArrowRight /> {pref.count} 道变式 <ArrowRight />{' '}
          复盘通关
        </div>
        <div className="row between">
          <b>变式题量</b>
          <div className="segments">
            {[3, 4, 5].map((n) => (
              <button
                key={n}
                className={pref.count === n ? 'on' : ''}
                onClick={() => change({ count: n })}
              >
                {n} 道
              </button>
            ))}
          </div>
        </div>
        <div className="row">
          <Field label="每轮专注（分钟）">
            <input
              type="number"
              min="1"
              max="180"
              value={pref.focus || ''}
              onChange={(e) => change({ focus: +e.target.value })}
            />
          </Field>
          <Field label="短休（分钟）">
            <input
              type="number"
              min="1"
              max="60"
              value={pref.rest || ''}
              onChange={(e) => change({ rest: +e.target.value })}
            />
          </Field>
        </div>
        <div className="row muted">
          快捷专注{' '}
          {[
            [5, 8, 10],
            [10, 15],
            [25, 35],
            [25, 35],
          ][g.type].map((t) => (
            <button
              className="tiny"
              key={t}
              onClick={() => change({ focus: t })}
            >
              {t} 分钟
            </button>
          ))}
        </div>
        <label>
          <input
            type="checkbox"
            checked={pref.mix}
            onChange={(e) => change({ mix: e.target.checked })}
          />
          最后一道变式加入关联考点
        </label>
        <label>
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => r(e.target.checked)}
          />
          为{types[g.type]}板块记住本次设置
        </label>
        <small>
          {c.demo
            ? '示例课使用本地编写的练习题，不调用 API。'
            : '变式训练会将本关题目和考点发送给 DeepSeek。'}
          可随时选关，每关进度单独保存。完成复盘后计为通关。
        </small>
        {!ok && <p>专注时间为 1～180 分钟，短休为 1～60 分钟，请输入整数。</p>}
        {!c.demo && !config.configured ? (
          <button className="primary" onClick={openSettings}>
            配置 DeepSeek 后开始
          </button>
        ) : (
          <button
            disabled={!ok}
            className="primary"
            onClick={() => begin(pref, remember)}
          >
            开始本关 <ArrowRight size={17} />
          </button>
        )}
      </div>
    </Modal>
  )
}
function Answer({ q, draft, set, locked }) {
  return (
    <>
      <div className="question">
        <Rich>{q.stem}</Rich>
      </div>
      {q.type === 0 ? (
        <div className="options">
          {q.options.map((o, i) => {
            const letter = String.fromCharCode(65 + i)
            return (
              <button
                key={i}
                className={draft === letter ? 'chosen' : ''}
                disabled={locked}
                onClick={() => set(letter)}
              >
                <b>{letter}</b>
                <Rich>{o}</Rich>
              </button>
            )
          })}
        </div>
      ) : (
        <textarea
          value={draft}
          rows={q.type === 1 ? 2 : 6}
          disabled={locked}
          placeholder={
            q.type === 1
              ? '填写答案'
              : '写下解题步骤，或在纸上完成后点击下方核对答案。'
          }
          onChange={(e) => set(e.target.value)}
        />
      )}
    </>
  )
}
function Solution({ q }) {
  return (
    <div className="notice solution">
      <b>
        {q.example
          ? '示例解析'
          : q.sourceAnswer
            ? '随卷答案　' + q.sourceAnswer + '　／　AI 参考解答'
            : 'AI 参考解答'}
        {'　'}
        <Rich>{q.answer}</Rich>
      </b>
      <p>
        <Rich>{q.solution}</Rich>
      </p>
      {q.compare && (
        <p>
          题目对照　<Rich>{q.compare}</Rich>
        </p>
      )}
    </div>
  )
}
function RecordContent({ r }) {
  return (
    <>
      <p>
        <Rich>{r.q.stem}</Rich>
      </p>
      {r.q.options.map((o, j) => (
        <p key={j}>
          {String.fromCharCode(65 + j)}. <Rich>{o}</Rich>
        </p>
      ))}
      <p>
        我的答案　<Rich>{r.answer || (r.skip ? '不会' : '纸上作答')}</Rich>
      </p>
      <Solution q={r.q} />
    </>
  )
}

function PreviousQuestions({ s, timer, close }) {
  const [index, view] = useState(s.records.length - 1)
  const n = s.originals.length
  const r = s.records[index]
  const { q } = r
  const questionLabel = (i) =>
    i < n ? '历年真题 ' + (i + 1) : '变式训练 ' + (i - n + 1)
  const backLabel =
    s.stage === 'review'
      ? '回到复盘'
      : s.mode === 'focus'
        ? '回到当前题'
        : '回到训练'
  return (
    <Modal
      wide
      title={'回看本关 · ' + (index + 1) + ' / ' + s.records.length}
      close={close}
    >
      <div className="row historyNav">
        <button
          className="ghost"
          disabled={index === 0}
          onClick={() => view(index - 1)}
        >
          <ArrowLeft size={16} />
          上一题
        </button>
        <select
          autoFocus
          aria-label="选择已答题目"
          value={index}
          onChange={(e) => view(Number(e.target.value))}
        >
          {s.records.map((_, i) => (
            <option key={i} value={i}>
              {questionLabel(i)}
            </option>
          ))}
        </select>
        <button
          className="ghost"
          disabled={index === s.records.length - 1}
          onClick={() => view(index + 1)}
        >
          下一题
          <ArrowRight size={16} />
        </button>
      </div>
      <section
        className="questionHistory"
        key={index}
        tabIndex={0}
        aria-label={questionLabel(index)}
      >
        <small>
          {q.origin || (q.example ? '示例变式' : '变式训练')}　{q.ref}{' '}
          <Files files={q.files} page={q.page} />
        </small>
        <p className="historyResult">
          {r.skip ? '不会' : r.ok ? '回答正确' : '回答有误'}
          {r.cause && ' · ' + r.cause}
          {r.hint && ' · 用过提示'}　用时 {clock(r.ms)}
        </p>
        <RecordContent r={r} />
      </section>
      <div className="row between historyReturn">
        <small>
          {s.stage === 'review'
            ? '已完成本关答题'
            : s.mode === 'focus'
              ? '专注剩余 ' + timer
              : s.mode === 'break'
                ? '短休剩余 ' + timer
                : s.mode === 'timeout'
                  ? '本轮专注结束'
                  : '回看已答题目'}
        </small>
        <button className="primary" onClick={close}>
          {backLabel}
          <ArrowRight size={16} />
        </button>
      </div>
    </Modal>
  )
}

export function Training({
  c,
  goto,
  update,
  openSettings,
  notify,
  groups,
  pick,
  show,
}) {
  const s = c.session,
    [now, time] = useState(Date.now()),
    [, redraw] = useState(0),
    [lookingBack, lookBack] = useState(false),
    [busy, work] = useState(false),
    [error, msg] = useState(''),
    [full, fs] = useState(!!document.fullscreenElement),
    loading = useRef(false)
  const groupIndex = groups.findIndex((g) => g.id === s.group)
  const nextGroup = groupIndex >= 0 ? groups[groupIndex + 1] : null
  const previous = groups[groupIndex]?.attempts[0]
  const mutate = (patch) => {
    Object.assign(s, patch)
    update()
  }
  const q = current(s),
    i = s.records.length,
    n = s.originals.length,
    v = i >= n,
    f = s.feedback
  const pause = (mode) => {
    switchMode(s, mode)
    time(Date.now())
    update()
  }
  async function generate(replace = false) {
    if (loading.current) return
    if (replace) s.replacing = true
    switchMode(s, 'waiting')
    update()
    work(true)
    msg('')
    loading.current = true
    try {
      const input = {
        originals: s.originals.map(({ stem, answer, solution, options }) => ({
          stem,
          options,
          answer,
          solution,
        })),
        topic: s.topic,
        type: s.type,
        count: replace ? 1 : s.pref.count - s.variants.length,
        mix: s.pref.mix && (!replace || i === n + s.pref.count - 1),
        used: s.variants.map(({ stem }) => ({ stem })),
        topics: groups.map((g) => g.topic),
      }
      const more = c.demo
        ? variants(s)
        : (await api('generate', input)).questions.map((q) => ({
            ...q,
            id: uid(),
          }))
      if (replace) {
        s.variants[i - n] = more[0]
        s.draft = ''
        s.hint = false
        s.star = false
        s.feedback = null
        s.cause = ''
        s.replacing = false
      } else s.variants.push(...more)
      pause('focus')
    } catch (e) {
      msg(e.message)
    } finally {
      loading.current = false
      work(false)
    }
  }
  useEffect(() => {
    if (s.stage === 'review') return
    tick(s)
    if (s.mode === 'waiting' && !s.replacing)
      msg('变式题尚未生成，请点击重试。')
    const t = setInterval(() => {
      const state = s.mode
      tick(s)
      time(Date.now())
      if (s.mode !== state) update()
    }, 400)
    const sync = () => {
      tick(s)
      update()
    }
    document.addEventListener('visibilitychange', sync)
    return () => {
      clearInterval(t)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [s.stage])
  useEffect(() => {
    const onfull = () => fs(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', onfull)
    return () => document.removeEventListener('fullscreenchange', onfull)
  }, [])
  function leave() {
    if (s.mode === 'focus' && s.stage === 'run') switchMode(s, 'paused')
    update()
    if (document.fullscreenElement) document.exitFullscreen()
    goto(0)
  }
  function finish(continueNext = false) {
    if (!passed(s) || c.session !== s) return
    s.finished = Date.now()
    c.cleared = c.cleared.filter(
      (id) =>
        !s.records.some((r) => r.q.id === id && (!r.ok || r.star || r.hint)),
    )
    c.history.unshift(s)
    delete c.session
    update()
    if (document.fullscreenElement) document.exitFullscreen()
    goto(0)
    notify('本关已完成，复盘已保存。')
    if (continueNext && nextGroup) pick(nextGroup, 'practice')
  }
  function submit(skip) {
    const auto =
      q.type === 0 || (q.type === 1 && norm(s.draft) === norm(q.answer))
    mutate({
      feedback: {
        ok: skip ? false : auto ? norm(s.draft) === norm(q.answer) : undefined,
        skip,
      },
    })
  }
  function next() {
    advance(s)
    update()
    window.scrollTo(0, 0)
    if (s.stage === 'run' && s.mode === 'waiting') generate()
  }
  const mode = s.mode,
    rest = mode === 'break' || mode === 'rested'
  const timer = clock(mode === 'paused' ? s.left : Math.max(0, s.until - now))
  const training = (
    <main
      className="training"
      inert={lookingBack}
      aria-hidden={lookingBack || undefined}
    >
      <div className="row between trainhead">
        <button disabled={busy} className="text" onClick={leave}>
          <ArrowLeft size={18} />
          训练总览
        </button>
        <b className="truncate">
          {types[s.type]}　/　{s.topic}
        </b>
        <div className="row">
          {previous && (
            <button
              className="text pastTrigger"
              onClick={() => show({ history: previous })}
            >
              <History size={16} />
              历史记录
            </button>
          )}
          {i > 0 && (
            <button
              className="tiny previousQuestion"
              aria-haspopup="dialog"
              onClick={() => lookBack(true)}
            >
              <ArrowLeft size={16} />
              上一题
            </button>
          )}
          <button
            className="text"
            disabled={busy}
            onClick={() => show('levels')}
          >
            <List size={17} />
            选关
          </button>
          <button
            className="icon"
            title={full ? '退出全屏' : '全屏'}
            onClick={async () => {
              try {
                if (document.fullscreenElement) await document.exitFullscreen()
                else await document.documentElement.requestFullscreen()
              } catch {
                notify('当前浏览器不支持全屏')
              }
            }}
          >
            {full ? <Minimize /> : <Maximize />}
          </button>
        </div>
      </div>
      <div className="steps">
        {['历年真题', '变式训练', '本关复盘'].map((a, j) => (
          <span
            key={j}
            className={
              (s.stage === 'review' ? 2 : v ? 1 : 0) >= j ? 'green' : ''
            }
          >
            {j + 1}　{a}
          </span>
        ))}
      </div>
      {s.stage === 'review' ? (
        <section className="panel recap">
          <Review s={s} mutate={mutate} finish={finish} hasNext={!!nextGroup} />
        </section>
      ) : mode === 'waiting' ? (
        <div className="panel empty">
          {busy ? (
            <Busy text="正在生成并核对变式题，计时已暂停…" />
          ) : (
            <>
              <h3>{error || '出题未完成'}</h3>
              <div className="row">
                <button className="ghost" onClick={openSettings}>
                  模型设置
                </button>
                <button
                  className="primary"
                  onClick={() => generate(s.replacing)}
                >
                  重新生成
                </button>
                {s.replacing && (
                  <button
                    className="ghost"
                    onClick={() => {
                      s.replacing = false
                      pause('focus')
                    }}
                  >
                    保留原题
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="studygrid">
          <section className="panel timer" data-mode={mode}>
            <div className="row muted">
              <Timer size={17} />
              {mode === 'focus'
                ? '本轮专注剩余'
                : rest
                  ? '短休时间'
                  : mode === 'timeout'
                    ? '本轮专注结束'
                    : '专注已暂停'}
            </div>
            <div
              className="clock"
              style={
                timer.length > 5 ? { fontSize: 'clamp(31px,5vw,62px)' } : {}
              }
            >
              {timer}
            </div>
            <div className="track">
              <div
                style={{
                  width:
                    Math.min(
                      100,
                      Math.max(
                        0,
                        (100 * (mode === 'paused' ? s.left : s.until - now)) /
                          ((rest ? s.pref.rest : s.pref.focus) * 60000),
                      ),
                    ) + '%',
                }}
              />
            </div>
            {(mode === 'focus' || mode === 'timeout') && (
              <button className="ghost" onClick={() => pause('break')}>
                <Coffee size={17} />
                休息一下 · {s.pref.rest} 分钟
              </button>
            )}
            {mode !== 'focus' && (
              <button className="primary" onClick={() => pause('focus')}>
                {mode === 'timeout'
                  ? '再专注一轮'
                  : mode === 'break'
                    ? '提前结束休息'
                    : '继续本关'}
              </button>
            )}
            <small>
              已专注 {clock(s.focus)}　休息 {clock(s.rest)}
            </small>
          </section>
          {mode !== 'focus' ? (
            <div className="panel empty">
              <Coffee size={40} />
              <h2>
                {rest
                  ? '放松一下，稍后继续'
                  : mode === 'timeout'
                    ? '时间到，选个节奏继续吧'
                    : '训练进度已保留'}
              </h2>
              <p>本关还在进行中，继续后回到刚才的题目。</p>
            </div>
          ) : (
            <section className="panel stack quiz" key={i}>
              <div className="row between">
                <b className="green">
                  {v
                    ? '变式训练 ' + (i - n + 1) + ' / ' + s.pref.count
                    : '历年真题 ' + (i + 1) + ' / ' + n}
                </b>
                <button
                  className="icon"
                  title="加入重练"
                  onClick={() => mutate({ star: !s.star })}
                >
                  <Bookmark fill={s.star ? '#efa94b' : 'none'} size={19} />
                </button>
              </div>
              <small>
                {q.origin || (c.demo ? '本地示例变式' : 'DeepSeek 生成练习')}　
                {q.ref} <Files files={q.files} page={q.page} />
              </small>
              <Answer
                q={q}
                draft={s.draft}
                set={(draft) => mutate({ draft })}
                locked={!!f}
              />
              {s.hint && (
                <p className="notice">
                  <Rich>{q.method}</Rich>
                </p>
              )}
              {!f ? (
                <>
                  <div className="actions">
                    <button
                      className="text"
                      onClick={() => mutate({ hint: true })}
                    >
                      <Lightbulb size={17} />
                      提示
                    </button>
                    <button className="text" onClick={() => submit(true)}>
                      不会
                    </button>
                    <button
                      className="primary"
                      disabled={q.type < 2 && !s.draft.trim()}
                      onClick={() => submit(false)}
                    >
                      {q.type >= 2 ? '已作答，核对步骤' : '提交答案'}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <h3>
                    {f.skip
                      ? '先看解析，再标记原因'
                      : f.ok === undefined
                        ? '对照解析后自评'
                        : f.ok
                          ? '回答正确'
                          : '再看一下解法'}
                  </h3>
                  <Solution q={q} />
                  {q.type > 0 && !f.skip && (
                    <div className="row">
                      <button
                        className={f.ok ? 'primary' : 'ghost'}
                        onClick={() =>
                          mutate({ feedback: { ok: true }, cause: '' })
                        }
                      >
                        我的答案正确
                      </button>
                      <button
                        className={f.ok === false ? 'primary' : 'ghost'}
                        onClick={() => mutate({ feedback: { ok: false } })}
                      >
                        需要再练
                      </button>
                    </div>
                  )}
                  {f.ok === false && (
                    <Field label="确认错因">
                      <select
                        value={s.cause}
                        onChange={(e) => mutate({ cause: e.target.value })}
                      >
                        <option value="">请选择</option>
                        {[
                          '认错条件',
                          '公式不熟',
                          '漏写依据',
                          '计算失误',
                          '没有思路',
                          '题目存疑',
                        ].map((x) => (
                          <option key={x}>{x}</option>
                        ))}
                      </select>
                    </Field>
                  )}
                  <button
                    className="primary"
                    onClick={next}
                    disabled={f.ok === undefined || (!f.ok && !s.cause)}
                  >
                    {i + 1 === n
                      ? '进入变式训练'
                      : i + 1 === n + s.pref.count
                        ? '进入本关复盘'
                        : '下一题'}
                    <ArrowRight size={16} />
                  </button>
                </>
              )}
              {v && !c.demo && (
                <button className="text" onClick={() => generate(true)}>
                  <RefreshCw size={15} />
                  题目有误，换一道
                </button>
              )}
            </section>
          )}
        </div>
      )}
    </main>
  )
  return (
    <>
      {training}
      {lookingBack && (
        <PreviousQuestions s={s} timer={timer} close={() => lookBack(false)} />
      )}
    </>
  )
}
export function Review({ s, mutate, finish, readOnly, hasNext }) {
  const n = s.originals.length
  const parts = [s.records.slice(0, n), s.records.slice(n)]
  const longest = s.records.reduce((a, r) => (a.ms >= r.ms ? a : r))
  return (
    <div className="stack">
      <h2>
        {s.topic} · {readOnly ? s.mastery : '本关复盘'}
      </h2>
      <div className="notice">
        <b>解题方法</b>
        <p>
          <Rich>{s.originals[0].method}</Rich>
        </p>
        <p>
          易错点　<Rich>{s.originals[0].trap}</Rich>
        </p>
      </div>
      <div className="row spread">
        {parts.map((a, i) => (
          <div key={i}>
            <small>{i ? '变式' : '真题'}独立答对</small>
            <h2>
              {a.filter((r) => r.ok && !r.hint).length} / {a.length}
            </h2>
          </div>
        ))}
        <div>
          <small>专注用时</small>
          <h2>{clock(s.focus)}</h2>
        </div>
        <div>
          <small>休息用时</small>
          <h2>{clock(s.rest)}</h2>
        </div>
      </div>
      <details className="record">
        <summary>真题与变式对照</summary>
        <p>
          <Rich>{parts[0][0].q.stem}</Rich>
        </p>
        <p>
          <Rich>{parts[1][0].q.stem}</Rich>
        </p>
        <Rich>{parts[1][0].q.compare || parts[0][0].q.method}</Rich>
      </details>
      {s.records.map((r, i) => (
        <details key={i} className="record" open={readOnly || undefined}>
          <summary>
            {i < n ? '真题 ' + (i + 1) : '变式 ' + (i - n + 1)}　
            {r.ok
              ? '正确'
              : (r.skip ? '不会' : '回答有误') +
                (r.cause ? ' · ' + r.cause : '')}{' '}
            {r.hint ? ' · 用过提示' : ''} {r.star ? ' · 收藏' : ''}　
            {clock(r.ms)}
            {r === longest ? ' · 最耗时' : ''}
          </summary>
          {readOnly && r.q.origin && (
            <small>
              {r.q.origin}　{r.q.ref}{' '}
              <Files files={r.q.files} page={r.q.page} />
            </small>
          )}
          <RecordContent r={r} />
        </details>
      ))}
      {!readOnly && (
        <>
          <p className="muted">错题、收藏题和使用过提示的题会进入重练清单。</p>
          <div className="reviewActions">
            <div className="row">
              {['已掌握', '需再练'].map((m) => (
                <button
                  key={m}
                  aria-pressed={s.mastery === m}
                  className={s.mastery === m ? 'primary' : 'ghost'}
                  onClick={() => mutate({ mastery: m })}
                >
                  {m}
                </button>
              ))}
            </div>
            <div className="row">
              <button
                className={hasNext ? 'ghost' : 'primary'}
                disabled={!passed(s)}
                onClick={() => finish()}
              >
                完成复盘并通关 <Check size={17} />
              </button>
              {hasNext && (
                <button
                  className="primary"
                  disabled={!passed(s)}
                  onClick={() => finish(true)}
                >
                  通关并进入下一关 <ArrowRight size={17} />
                </button>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
export function Mistakes({ list, c, update, goto }) {
  const [r, select] = useState(null),
    [draft, set] = useState(''),
    [locked, lock] = useState(false)
  if (!list.length)
    return (
      <Empty title="暂无需要重练的题目">
        <button className="primary" onClick={() => goto(0)}>
          返回训练总览
        </button>
      </Empty>
    )
  return (
    <div className="stack">
      {list.map(({ q, cause }, i) => (
        <button
          key={q.id}
          className="history panel"
          onClick={() => {
            select(list[i])
            set('')
            lock(false)
          }}
        >
          <Mark t={q.type} />
          <span className="grow truncate">
            <b>
              {q.topic}　{cause || '巩固'}
            </b>
            <small className="truncate">{q.stem}</small>
          </span>
          <ChevronRight />
        </button>
      ))}
      {r && (
        <Modal title={'重练 · ' + r.q.topic} close={() => select(null)}>
          <div className="stack">
            <Answer q={r.q} draft={draft} set={set} locked={locked} />
            {!locked ? (
              <button className="primary" onClick={() => lock(true)}>
                核对答案
              </button>
            ) : (
              <>
                <Solution q={r.q} />
                <div className="actions">
                  <button className="ghost" onClick={() => select(null)}>
                    继续保留
                  </button>
                  <button
                    className="primary"
                    onClick={() => {
                      c.cleared.push(r.q.id)
                      update()
                      select(null)
                    }}
                  >
                    已掌握，移出重练
                  </button>
                </div>
              </>
            )}
          </div>
        </Modal>
      )}
    </div>
  )
}
