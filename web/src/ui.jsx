import React, { useState, useEffect } from 'react'
import {
  X,
  ChevronRight,
  LoaderCircle,
  FileText,
  BookOpen,
  CheckCheck,
  PenLine,
  SquareFunction,
  Shapes,
  CircleCheckBig,
} from 'lucide-react'
import katex from 'katex'
import 'katex/dist/katex.min.css'
import { types } from './core'
export async function api(path, body = {}) {
  if (window.shiti) return window.shiti.api(path, body)
  let r
  try {
    r = await fetch('/api/' + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  } catch {
    throw new Error(
      '连不上拾题本地服务。请双击「启动拾题.command」，再回到本页重试。',
    )
  }
  const result = await r.json().catch(() => {
    throw new Error('本地服务返回异常，请重启拾题并重试。')
  })
  if (!r.ok)
    throw Object.assign(new Error(result.error || '服务暂不可用'), {
      status: r.status,
    })
  return result
}
export function Rich({ children }) {
  return (
    <span className="rich">
      {String(children || '')
        .split(/(\$\$?[^$]+\$\$?|\\\(.+?\\\)|\\\[.+?\\\])/g)
        .map((s, i) =>
          i % 2 ? (
            <span
              key={i}
              dangerouslySetInnerHTML={{
                __html: katex.renderToString(
                  s.replace(/^(?:\$\$?|\\[([])|(?:\$\$?|\\[)\]])$/g, ''),
                  {
                    throwOnError: false,
                    trust: false,
                    maxSize: 10,
                    maxExpand: 300,
                  },
                ),
              }}
            />
          ) : (
            s
          ),
        )}
    </span>
  )
}
export function Modal({ title, close, children, wide }) {
  useEffect(() => {
    const esc = (e) => {
      if (e.key === 'Escape') close()
    }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  })
  return (
    <div
      className="modalBackdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <section
        className={'dialog ' + (wide ? 'wide' : '')}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <header className="row between">
          <h2>{title}</h2>
          <button className="icon" onClick={close} aria-label="关闭">
            <X />
          </button>
        </header>
        {children}
      </section>
    </div>
  )
}
export function Mark({ t }) {
  const I = [CircleCheckBig, PenLine, SquareFunction, Shapes][t] || BookOpen
  return (
    <span className={'mark m' + t}>
      <I size={22} />
    </span>
  )
}
export function Tabs({ value, change, labels, nums }) {
  return (
    <div className="tabs">
      {labels.map((v, i) => (
        <button
          key={v}
          className={value === i ? 'selected' : ''}
          onClick={() => change(i)}
        >
          {v}
          {nums && <small>{nums[i]}</small>}
        </button>
      ))}
    </div>
  )
}
export function Field({ label, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  )
}
export function Busy({ text }) {
  return (
    <span className="row">
      <LoaderCircle className="spin" size={17} />
      {text}
    </span>
  )
}
export function Empty({ title, children }) {
  return (
    <div className="empty">
      <BookOpen size={32} />
      <h3>{title}</h3>
      {children}
    </div>
  )
}
export function Files({ files, page }) {
  return files
    ?.flatMap((f) =>
      f.previewId
        ? [
            {
              id: f.previewId,
              name: page ? '原卷第 ' + page + ' 页' : '查看 PDF 原卷',
            },
            f,
          ]
        : [f],
    )
    .map((f) => (
      <a
        href={
          '/file/' +
          f.id +
          (page && f.id.endsWith('.pdf') ? '#page=' + page : '')
        }
        onClick={window.shiti ? (event) => {
          event.preventDefault()
          window.shiti.preview(f, page)
        } : undefined}
        key={f.id}
        target="_blank"
        rel="noreferrer"
      >
        <FileText size={14} />
        {f.name}
      </a>
    ))
}
export function Settings({ config, setConfig, close }) {
  const [key, set] = useState(''),
    [model, modelSet] = useState(config.model),
    [busy, work] = useState(false),
    [msg, notice] = useState('')
  const [online, connected] = useState(null)
  useEffect(() => {
    let live = true
    const check = () =>
      api('ping')
        .then((r) => live && connected(r.app === 'shiti'))
        .catch(() => live && connected(false))
    check()
    const id = setInterval(check, 5000)
    return () => {
      live = false
      clearInterval(id)
    }
  }, [])
  async function change(test, remove = false) {
    work(true)
    notice('')
    try {
      const next = await api('settings', { model, key, test, remove })
      connected(true)
      setConfig(next)
      set('')
      notice(
        remove
          ? '密钥已移除'
          : test
            ? '连接成功，设置已保存。'
            : '已保存，可随时测试连接。',
      )
    } catch (e) {
      if (e.message.includes('连不上拾题')) connected(false)
      notice(e.message)
    } finally {
      work(false)
    }
  }
  return (
    <Modal title="模型设置" close={close}>
      <div className="stack">
        <div className="notice">
          <div className="row between">
            <b>DeepSeek　{config.configured ? '已配置密钥' : '未配置密钥'}</b>
            <span className={online === false ? 'danger' : 'green'}>
              {online === null
                ? '正在检查本机'
                : online
                  ? (window.shiti ? '本机存储可用' : '本机服务在线')
                  : '本机服务离线'}
            </span>
          </div>
          {online === false && (
            <p className="danger">
              请双击「启动拾题.command」，再回到本页重试。
            </p>
          )}
          <p>
            {window.shiti ? '密钥只保存在本机应用数据中。' : '密钥仅保存在本机服务的私有配置文件中。'}分析试卷和生成变式时，相关题目文字和启用原页核对时的页面图片会发往
            DeepSeek，可能产生 API 费用。示例课不调用接口。
          </p>
        </div>
        <Field label="DeepSeek 模型">
          <select value={model} onChange={(e) => modelSet(e.target.value)}>
            <option value="deepseek-flash">DeepSeek Flash</option>
            <option value="deepseek-v4-pro">DeepSeek V4 Pro</option>
          </select>
        </Field>
        <Field label="API Key">
          <input
            type="password"
            autoComplete="off"
            value={key}
            onChange={(e) => set(e.target.value)}
            placeholder={
              config.configured ? '已保存，留空沿用当前密钥' : 'sk-…'
            }
          />
        </Field>
        <div className="row between">
          <a
            href="https://platform.deepseek.com/api_keys"
            target="_blank"
            rel="noreferrer"
          >
            获取 API Key <ChevronRight size={15} />
          </a>
          {config.configured && (
            <button className="text danger" onClick={() => change(false, true)}>
              移除密钥
            </button>
          )}
        </div>
        {msg && <p className="notice">{msg}</p>}
        <div className="actions">
          <button
            className="ghost"
            disabled={busy || (!config.configured && !key.trim())}
            onClick={() => change(false)}
          >
            仅保存
          </button>
          <button
            className="primary"
            disabled={busy || (!config.configured && !key.trim())}
            onClick={() => change(true)}
          >
            {busy ? <Busy text="连接中" /> : '测试连接并保存'}
          </button>
        </div>
      </div>
    </Modal>
  )
}
