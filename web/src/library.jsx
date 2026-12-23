import React, { useState, useRef, useEffect } from 'react'
import {
  UploadCloud,
  Plus,
  FileText,
  Check,
  X,
  ChevronRight,
  ChevronDown,
  ArrowUp,
  ArrowDown,
  Trash2,
  BookOpen,
} from 'lucide-react'
import { api, Field, Modal, Files, Empty, Busy, Rich, Mark } from './ui'
import { uid, types, emptyCourse, norm, plan, inProgress } from './core'
const blank = () => ({
  id: uid(),
  label: '',
  text: '',
  answers: '',
  files: [],
  qs: [],
})
function readData(f) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result.split(',')[1])
    reader.onerror = reject
    reader.readAsDataURL(f)
  })
}

const supported = window.shiti?.formats ||
  '.doc,.docx,.rtf,.odt,.pdf,.png,.jpeg,.jpg,.heic,.txt,.webp,.md'
function DropZone({ answer = false, busy, add }) {
  const [drag, setDrag] = useState(false)
  const input = useRef(null)
  return (
    <div
      className={
        'upload ' + (drag ? 'dragging ' : '') + (answer ? 'answerdrop' : '')
      }
      role="button"
      tabIndex={busy ? -1 : 0}
      aria-disabled={!!busy}
      onClick={() => !busy && input.current.click()}
      onKeyDown={(e) => {
        if (['Enter', ' '].includes(e.key)) {
          e.preventDefault()
          if (!busy) input.current.click()
        }
      }}
      onDragOver={(e) => {
        if (!e.dataTransfer.types.includes('Files')) return
        e.preventDefault()
        e.dataTransfer.dropEffect = busy ? 'none' : 'copy'
        if (!busy) setDrag(true)
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setDrag(false)
      }}
      onDrop={(e) => {
        e.preventDefault()
        e.stopPropagation()
        setDrag(false)
        if (!busy) add([...e.dataTransfer.files], answer)
      }}
    >
      <UploadCloud size={answer ? 18 : 26} />
      <div>
        <b>
          {drag
            ? '松开即可导入'
            : answer
              ? '拖入答案文件，或点击选择'
              : '把试卷拖到这里，或点击选择文件'}
        </b>
        {!answer && (
          <small>
            {window.shiti ? '支持 Word（DOC、DOCX）、ODT、PDF、图片、TXT、MD，可多选' : '支持 Word（.doc / .docx）、PDF、图片、TXT、MD、RTF、ODT，可多选'}
          </small>
        )}
      </div>
      <input
        type="file"
        hidden
        multiple
        disabled={!!busy}
        accept={supported}
        ref={input}
        onClick={(e) => e.stopPropagation()}
        onChange={(e) => {
          add([...e.target.files], answer)
          e.target.value = ''
        }}
      />
    </div>
  )
}
const visualId = (f) => f.previewId || (f.id.endsWith('.pdf') || (window.shiti && /\.(jpe?g|png|webp|heic)$/i.test(f.id)) ? f.id : null)
function Preview({ files, page }) {
  const fragment = page ? '#page=' + page : ''
  const [index, set] = useState(0)
  const f = files[index] || files[0]
  if (!f) return null
  return (
    <div className="preview">
      <select
        value={f.id}
        onChange={(e) => set(files.findIndex((x) => x.id === e.target.value))}
      >
        {files.map((x) => (
          <option key={x.id} value={x.id}>
            {x.name}
          </option>
        ))}
      </select>
      {window.shiti ? (
        <button className="ghost" type="button" onClick={() => window.shiti.preview(f, page)}>预览试卷</button>
      ) : f.previewId ? (
        <iframe title="原卷 PDF" src={'/file/' + f.previewId + fragment} />
      ) : /\.(docx?|rtf|odt)$/.test(f.id) ? (
        <div className="officePreview">
          <b>{f.answer ? '答案' : '原卷'}文字预览</b>
          {f.text ? (
            <pre>
              <Rich>{f.text}</Rich>
            </pre>
          ) : (
            <p>点击下方文件名下载原件，用 Word 或 WPS 查看。</p>
          )}
        </div>
      ) : f.id.endsWith('.pdf') ? (
        <iframe title="原卷" src={'/file/' + f.id + fragment} />
      ) : (
        <img src={'/file/' + f.id} alt="试卷原图" />
      )}
      <Files files={[f]} page={page} />
      {f.counts && (
        <small>
          本地提取 {f.counts.mathType + f.counts.wordMath} 个公式对象
          {f.counts.unresolved ? '，未解析 ' + f.counts.unresolved + ' 个' : ''}
        </small>
      )}
    </div>
  )
}
function Edit({ q, set, topics }) {
  const field = (k, label, rows = 2) => (
    <Field label={label}>
      <textarea
        rows={rows}
        value={q[k] || ''}
        onChange={(e) => set({ ...q, [k]: e.target.value })}
      />
    </Field>
  )
  return (
    <div className="stack">
      <div className="row">
        <Field label="题型板块">
          <select
            value={q.type}
            onChange={(e) => set({ ...q, type: +e.target.value })}
          >
            {types.map((t, i) => (
              <option key={t} value={i}>
                {t}
              </option>
            ))}
          </select>
        </Field>
        <Field label="关卡名称（同名合并）">
          <input
            list="topics"
            value={q.topic}
            onChange={(e) => set({ ...q, topic: e.target.value })}
          />
          <datalist id="topics">
            {[...new Set(topics)].map((t) => (
              <option key={t} value={t} />
            ))}
          </datalist>
        </Field>
      </div>
      {field('ref', '页码、题号与分值', 1)}
      {field('stem', '题干', 4)}
      {q.type === 0 && (
        <Field label="选项（每行一个，不含字母前缀）">
          <textarea
            rows={4}
            value={q.options.join('\n')}
            onChange={(e) => set({ ...q, options: e.target.value.split('\n') })}
          />
        </Field>
      )}
      {q.sourceAnswer && (
        <div className="notice">
          随卷答案　<Rich>{q.sourceAnswer}</Rich>
        </div>
      )}
      {field(
        'answer',
        q.type === 0 ? '参考答案（大写选项字母）' : '参考答案',
        1,
      )}
      {field('solution', '解析', 3)}
      {field('method', '知识点与通用方法')}
      {field('trap', '易错点')}
    </div>
  )
}
function valid(q) {
  return (
    q.stem.trim() &&
    q.topic.trim() &&
    q.answer.trim() &&
    q.solution.trim() &&
    (q.type !== 0 ||
      (q.options.length >= 2 &&
        q.options.every((x) => x.trim()) &&
        /^[A-Z]$/.test(q.answer) &&
        q.options[q.answer.charCodeAt(0) - 65]))
  )
}
export function Library({ c, show, update, groups }) {
  const [current, select] = useState(''),
    [editing, edit] = useState(null)
  const p = c.papers.find((x) => x.id === current)
  return (
    <div className="stack">
      {!c.papers.length && (
        <Empty title="导入试卷后，在这里核对题目">
          <button className="primary" onClick={() => show('import')}>
            导入试卷
          </button>
        </Empty>
      )}
      {c.demo && (
        <p className="notice">
          以下为虚构示例试卷。导入自己的试卷时将创建独立课程。
        </p>
      )}
      {c.papers.map((x) => (
        <section className="panel library" key={x.id}>
          <button
            className="row full"
            onClick={() => select(x === p ? '' : x.id)}
          >
            <FileText />
            <span className="grow">
              <b>{x.label}</b>
              <small>
                {x.qs.length} 道试题　{x.qs.filter((q) => q.pending).length}{' '}
                道待核对
              </small>
            </span>
            {x === p ? <ChevronDown /> : <ChevronRight />}
          </button>
          {p === x && (
            <>
              <Files files={x.files} />
              {p.qs.map((q, i) => (
                <button
                  className="history full"
                  key={q.id}
                  onClick={() => edit({ q: { ...q }, i })}
                >
                  <Mark t={q.type} />
                  <span className="truncate grow">
                    {q.topic}　{q.ref}
                    <small className="truncate">
                      <Rich>{q.stem}</Rich>
                    </small>
                  </span>
                  <span className="green">
                    {q.pending ? '待核对' : q.audit || '查看'}
                  </span>
                </button>
              ))}
              {!c.demo && !inProgress(c).length && (
                <button
                  className="text danger"
                  onClick={() => {
                    if (confirm('从课程移除这份试卷？已有复盘将保留。')) {
                      c.papers = c.papers.filter((y) => x !== y)
                      update()
                    }
                  }}
                >
                  移出课程
                </button>
              )}
            </>
          )}
        </section>
      ))}
      {editing && p && (
        <Modal
          wide={!!p.files.length}
          title={c.demo ? '示例题目' : '核对与调整关卡'}
          close={() => edit(null)}
        >
          <div className={p.files.length ? 'split' : ''}>
            <Preview files={p.files} page={editing.q.page} />
            <div className="stack">
              {editing.q.reviewNote && (
                <div className="notice">{editing.q.reviewNote}</div>
              )}
              {!c.demo && (
                <div className="notice">
                  <Rich>{editing.q.stem}</Rich>
                  {editing.q.options.map((opt, i) => (
                    <p key={i}>
                      {String.fromCharCode(65 + i)}. <Rich>{opt}</Rich>
                    </p>
                  ))}
                  <details>
                    <summary>查看参考答案与解析</summary>
                    <p>
                      <Rich>{editing.q.answer}</Rich>
                    </p>
                    <Rich>{editing.q.solution}</Rich>
                  </details>
                </div>
              )}
              {c.demo ? (
                <>
                  <Rich>{editing.q.stem}</Rich>
                  {editing.q.options.map((o, j) => (
                    <p key={j}>
                      {String.fromCharCode(65 + j)}. {o}
                    </p>
                  ))}
                  <details>
                    <summary>查看答案与解析</summary>
                    <p>{editing.q.answer}</p>
                    <Rich>{editing.q.solution}</Rich>
                  </details>
                </>
              ) : (
                <>
                  <Edit
                    q={editing.q}
                    set={(q) => edit({ ...editing, q })}
                    topics={groups.map((g) => g.topic)}
                  />
                  <div className="actions">
                    {[true, false].map((pending) => (
                      <button
                        key={String(pending)}
                        className={pending ? 'ghost' : 'primary'}
                        disabled={!pending && !valid(editing.q)}
                        onClick={() => {
                          p.qs[editing.i] = {
                            ...editing.q,
                            topic: editing.q.topic.trim(),
                            id: uid(),
                            pending,
                            audit: pending ? '待核对' : '已手动核对',
                            reviewNote: '',
                          }
                          update()
                          edit(null)
                        }}
                      >
                        {pending ? '标为待核对' : '确认并保存'}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
export function Importer({
  initialFiles = [],
  consumed,
  db,
  c,
  update,
  goto,
  notify,
  close,
  config,
  openSettings,
}) {
  const [papers, setP] = useState([blank()]),
    [ix, choose] = useState(0),
    [course, setC] = useState(c.demo ? '' : c.name),
    [busy, setBusy] = useState(''),
    [error, setError] = useState(''),
    [editing, edit] = useState(-1),
    [mode, setMode] = useState('separate')
  const [visual, enableVisual] = useState(true)
  const p = papers[ix],
    target = db.courses.find((x) => !x.demo && x.name === course.trim())
  const patch = (o) => {
    Object.assign(p, o)
    setP([...papers])
  }
  const refresh = (i) => {
    choose(i)
    edit(-1)
    setError('')
  }
  const adding = useRef(false)
  useEffect(() => {
    if (initialFiles.length) {
      add(initialFiles)
      consumed()
    }
  }, [])
  useEffect(() => {
    const dropAnywhere = (e) => {
      if (
        !e.dataTransfer?.files.length ||
        papers.every((x) => x.qs.length) ||
        !e.target.closest?.('.dialog:has(.upload)')
      )
        return
      e.preventDefault()
      add(
        [...e.dataTransfer.files],
        !!e.target.closest('label.field')?.textContent.includes('随卷答案'),
      )
    }
    window.addEventListener('drop', dropAnywhere)
    return () => window.removeEventListener('drop', dropAnywhere)
  })
  async function add(files, answer = false) {
    if (adding.current || busy) return
    if (!files.length) return
    setError('')
    adding.current = true
    const issues = []
    const copy = [...papers]
    let idx = ix
    try {
      for (const [j, f] of files.entries()) {
        setBusy(
          '正在本地读取 ' + (j + 1) + ' / ' + files.length + '　' + f.name,
        )
        try {
          if (
            !supported
              .split(',')
              .some((ext) => f.name.toLowerCase().endsWith(ext))
          )
            throw Error('不支持此格式，请使用 Word、PDF、图片或文本文件。')
          if (f.size > 30 * 1024 * 1024)
            throw Error('单份文件请控制在 30 MB 以内。')
          const txt = /\.(txt|md)$/i.test(f.name),
            file = txt
              ? { text: await f.text() }
              : await api('extract', {
                  name: f.name,
                  base64: await readData(f),
                })
          if (
            file.id &&
            [...copy, ...(target?.papers || [])].some((x) =>
              x.files.some((y) => y.id === file.id),
            )
          )
            throw Error('已跳过重复文件。')
          if (
            !answer &&
            mode === 'separate' &&
            (copy[idx].text || copy[idx].files.some((f) => !f.answer))
          ) {
            copy.push(blank())
            idx = copy.length - 1
          }
          const x = copy[idx]
          if (!answer && !x.label) x.label = f.name.replace(/\.[^.]+$/, '')
          if (file.id)
            x.files.push({
              id: file.id,
              name: f.name,
              answer,
              text: file.text,
              previewId: file.previewId,
              counts: file.counts,
            })
          x[answer ? 'answers' : 'text'] +=
            (x[answer ? 'answers' : 'text'] ? '\n' : '') + file.text
          x.qs = []
          if (file.warning) issues.push(f.name + '　' + file.warning)
        } catch (e) {
          issues.push(f.name + '　' + e.message)
        }
      }
    } finally {
      adding.current = false
      setError(issues.join('\n'))
      setP(copy)
      choose(idx)
      edit(-1)
      setBusy('')
    }
  }
  function movePage(i, d) {
    const files = [...p.files]
    ;[files[i], files[i + d]] = [files[i + d], files[i]]
    if (!confirm('根据新页序重新拼接识别文字？手动修改的文字会被替换。')) return
    patch({
      files,
      text: files
        .filter((f) => !f.answer)
        .map((f) => f.text)
        .join('\n'),
      answers: files
        .filter((f) => f.answer)
        .map((f) => f.text)
        .join('\n'),
      qs: [],
    })
  }
  async function analyze() {
    setError('')
    try {
      if (
        !course.trim() ||
        papers.some(
          (x) =>
            !x.label.trim() ||
            (!x.text.trim() &&
              !(
                visual &&
                x.files.some(
                  (f) => !f.answer && visualId(f),
                )
              )),
        )
      )
        throw Error('请填写课程、每份试卷的年份与卷别，并核对试卷文字。')
      const all = [...(target?.papers || []), ...papers]
      if (
        new Set(all.map((x) => x.label.trim())).size !== all.length ||
        new Set(
          all.map((x) => norm(x.text) || x.files.map((f) => f.id).join(',')),
        ).size !== all.length
      )
        throw Error('试卷名称或内容重复，请核对后再试。')
      for (const [i, x] of papers.entries()) {
        if (x.qs.length) continue
        choose(i)
        edit(-1)
        setBusy(
          'DeepSeek 正在识别并逐题复核第 ' +
            (i + 1) +
            ' / ' +
            papers.length +
            ' 份试卷…',
        )
        const known = all.flatMap((a) =>
          a.qs.map((q) => ({
            topic: q.topic,
            type: q.type,
            stem: q.stem.slice(0, 130),
          })),
        )
        const { questions } = await api('import', {
          course,
          known,
          exam: x.text,
          answerSheet: x.answers,
          pdfIds: visual
            ? x.files
                .map(
                  (f) => visualId(f),
                )
                .filter(Boolean)
            : [],
        })
        x.qs = questions.map((q) => ({ ...q, id: uid() }))
        setP([...papers])
      }
      choose(0)
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy('')
    }
  }
  function commit() {
    const labels = [...(target?.papers || []), ...papers].map((x) =>
      x.label.trim(),
    )
    if (new Set(labels).size !== labels.length) {
      setError('卷名重复，请核对年份与卷别。')
      return
    }
    const dest = target || emptyCourse(course.trim())
    if (!target) db.courses.push(dest)
    dest.papers.push(
      ...papers.map((a) => ({
        ...a,
        label: a.label.trim(),
        files: a.files.map(({ text, ...f }) => f),
      })),
    )
    db.index = db.courses.indexOf(dest)
    update()
    goto(0)
    notify('已生成训练计划，可在试卷库继续核对。')
  }
  const ready = papers.every((x) => x.qs.length > 0)
  return (
    <Modal
      wide
      title="导入历年试卷"
      close={() => {
        if (
          !busy &&
          (!papers.some((x) => x.text || x.files.length) ||
            confirm('退出后将丢弃本次未保存的导入内容，确定退出？'))
        )
          close()
      }}
    >
      <div className="stack">
        <div className="row wrap">
          <Field label="课程名称">
            <input
              list="courses"
              value={course}
              disabled={ready || !!busy}
              placeholder="例如　高等数学"
              onChange={(e) => setC(e.target.value)}
            />
            <datalist id="courses">
              {db.courses
                .filter((x) => !x.demo)
                .map((x) => (
                  <option key={x.id} value={x.name} />
                ))}
            </datalist>
          </Field>
          <Field label="文件组织">
            <select
              value={mode}
              disabled={!!busy || ready}
              onChange={(e) => setMode(e.target.value)}
            >
              <option value="separate">每个文件一份试卷</option>
              <option value="pages">多个文件合为一份试卷</option>
            </select>
          </Field>
        </div>
        {!ready && <DropZone add={add} busy={busy} />}
        {error && (
          <div className="notice danger" style={{ whiteSpace: 'pre-wrap' }}>
            {error}
          </div>
        )}
        {busy && <Busy text={busy} />}
        <div className="row wrap">
          {papers.map((x, i) => (
            <button
              disabled={!!busy}
              key={x.id}
              className={'tiny ' + (ix === i ? 'green' : '')}
              onClick={() => refresh(i)}
            >
              试卷 {i + 1}
              {x.qs.length ? ' ✓' : ''}
            </button>
          ))}
          {!ready && !busy && (
            <button
              className="text"
              onClick={() => {
                setP([...papers, blank()])
                refresh(papers.length)
              }}
            >
              ＋ 加一份
            </button>
          )}
          {papers.length > 1 && !busy && (
            <button
              className="text danger"
              onClick={() => {
                setP(papers.filter((x) => x !== p))
                refresh(0)
              }}
            >
              移除本卷
            </button>
          )}
        </div>
        <div className={p.files.length ? 'split' : ''}>
          <Preview key={p.id} files={p.files} />
          <div className="stack">
            <Field label="年份与卷别">
              <input
                value={p.label}
                disabled={!!busy}
                onChange={(e) => patch({ label: e.target.value })}
                placeholder="例如　2025 年期末 A 卷"
              />
            </Field>
            {!p.qs.length ? (
              <>
                {p.files.length > 1 &&
                  p.files.map((f, i) => (
                    <div className="row" key={f.id}>
                      <small className="grow truncate">
                        {f.answer ? '答案页' : '试题'}　{f.name}
                      </small>
                      <button
                        className="icon"
                        disabled={!i || !!busy}
                        onClick={() => movePage(i, -1)}
                      >
                        <ArrowUp size={15} />
                      </button>
                      <button
                        className="icon"
                        disabled={i === p.files.length - 1 || !!busy}
                        onClick={() => movePage(i, 1)}
                      >
                        <ArrowDown size={15} />
                      </button>
                    </div>
                  ))}
                <Field label="试卷文字">
                  <textarea
                    rows={8}
                    disabled={!!busy}
                    value={p.text}
                    placeholder="也可以直接粘贴试题。请核对公式、选项和题号，补充图表条件。"
                    onChange={(e) => patch({ text: e.target.value })}
                  />
                </Field>
                <Field label="随卷答案或解析（选填）">
                  <textarea
                    rows={2}
                    disabled={!!busy}
                    value={p.answers}
                    onChange={(e) => patch({ answers: e.target.value })}
                  />
                </Field>
                <DropZone answer add={add} busy={busy} />
              </>
            ) : (
              <>
                <b>已识别 {p.qs.length} 题，点击题目可编辑</b>
                {p.qs.map((q, i) => (
                  <div key={q.id}>
                    <button
                      className="row full"
                      onClick={() => edit(editing === i ? -1 : i)}
                    >
                      <span className="truncate grow">
                        {q.pending ? '待核对　' : ''}
                        {types[q.type]} · {q.topic}　{q.stem}
                      </span>
                      <ChevronDown size={17} />
                    </button>
                    {editing === i && (
                      <>
                        {q.reviewNote && (
                          <p className="notice">{q.reviewNote}</p>
                        )}
                        <Edit
                          q={q}
                          set={(z) => {
                            p.qs[i] = { ...z, pending: true }
                            setP([...papers])
                          }}
                          topics={papers.flatMap((x) =>
                            x.qs.map((y) => y.topic),
                          )}
                        />
                        <button
                          className="ghost"
                          disabled={!valid(q)}
                          onClick={() => {
                            q.pending = false
                            q.audit = '已手动核对'
                            q.reviewNote = ''
                            edit(-1)
                            setP([...papers])
                          }}
                        >
                          确认此题
                        </button>
                      </>
                    )}
                  </div>
                ))}
              </>
            )}
          </div>
        </div>

        {busy ? null : ready ? (
          <button
            className="primary"
            disabled={!course.trim() || papers.some((x) => !x.label.trim())}
            onClick={commit}
          >
            保存并生成训练计划
          </button>
        ) : (
          <>
            {papers.some((x) =>
              x.files.some((f) => visualId(f)),
            ) && (
              <label>
                <input
                  type="checkbox"
                  checked={visual}
                  onChange={(e) => enableVisual(e.target.checked)}
                />
                使用 DeepSeek Flash 对照 PDF{window.shiti ? " 或图片" : ""}
                原页识别公式并复核（将发送整页图片，含答案页，每卷最多 24 页）
              </label>
            )}
            <small>
              原件保存在本机。点击分析后，本卷文字、随卷答案与本课程已有题目摘要将发送至
              DeepSeek。识别与独立复核会分别调用模型，请先去掉个人信息，调用可能产生费用。
            </small>
            <div className="actions">
              {!config.configured && (
                <span className="muted">尚未配置 API Key</span>
              )}
              <button
                className="primary"
                onClick={config.configured ? analyze : openSettings}
              >
                {config.configured ? '用 DeepSeek 分析试卷' : '配置 DeepSeek'}
              </button>
            </div>
          </>
        )}
      </div>
    </Modal>
  )
}
