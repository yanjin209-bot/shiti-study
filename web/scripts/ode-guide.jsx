import fs from 'node:fs'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import katex from 'katex'
import { buildMap } from '../src/knowledge.js'
import { plan } from '../src/core.js'
import { Tree } from '../src/map-tree.jsx'
const { data } = JSON.parse(fs.readFileSync('.local/study.json'))
const c = data.courses.find((c) => c.name === '常微分')
const branches = buildMap(c, plan(c))
const palette = [
  '#2366a4',
  '#087568',
  '#ab561d',
  '#7451a5',
  '#9f4265',
  '#116d86',
]
const dest = '../常微分方程复核/'
const root = 'node_modules/katex/dist/'
const css = fs
  .readFileSync(root + 'katex.min.css', 'utf8')
  .replace(
    /url\((fonts\/[^)]+\.woff2)\)[^}]+/g,
    (_, s) =>
      'url(data:font/woff2;base64,' +
      fs.readFileSync(root + s).toString('base64') +
      ') format("woff2")',
  )
function Rich({ s }) {
  return (
    <>
      {s
        .split('$')
        .map((m, i) =>
          i % 2 ? (
            <span
              key={i}
              dangerouslySetInnerHTML={{
                __html: katex.renderToString(m, {
                  strict: false,
                  throwOnError: true,
                  output: 'html',
                }),
              }}
            />
          ) : (
            m
          ),
        )}
    </>
  )
}
function source({ q, paper }) {
  return paper.match(/[ABC]/)[0] + ' ' + q.ref.match(/题第(\d+)/)[1]
}
function cite(x) {
  const part = x.q.ref.match(/(选择|判断|填空|计算|证明)题/)[1]
  return source(x).replace(' ', '·' + part)
}
const shortcuts = [
  '拿到题先圈最高阶导数。若出现“二次近似”，直接写初值和两次定积分。',
  '先验交叉偏导。两边相等时求势函数，不等时检查题目是否给出了积分因子。',
  'A 卷右端是指数且共振，B 卷右端是指数且不共振，C 卷右端是一次多项式。三题放在一起练。',
  '比较 A 卷填空第 4 题和 B 卷填空第 4 题。前者答案是 n，后者答案是 4。差别在于右端是否恒为零。',
  '做 B 卷判断第 3 题后，立即默写 C 卷证明题。检验方法是看常矩阵在哪一侧。',
  '把 A 卷两道系统题分开记。初值问题用常数变易，伴随系统证明用乘积求导。',
]
const pad = (n) => String(n).padStart(2, '0')
const tree = renderToStaticMarkup(
  <Tree offline title="常微分方程" branches={branches} />,
)
const map = (
  <section className="sheet overview" id="map">
    <header>
      <span>期末复习　 /　知识导图</span>
      <b>A · B · C　　60 道真题　 /　 29 个考点</b>
    </header>
    <h1>
      常微分方程<span>三卷考点总览</span>
    </h1>
    <div className="quick">
      <b>优先练计算题</b>　恰当方程（A、C 卷第 2 题，B 卷第 1 题）和待定系数法（三卷第 4 题）合计占 A、C 卷各 16 分，B 卷 24 分。
    </div>
    <div className="mapbox" dangerouslySetInnerHTML={{ __html: tree }} />
    <footer>
      <span>数字表示该考点出现的试卷数。点击考点可跳至对应解法。</span>
      <b>01　/　07</b>
    </footer>
  </section>
)

const sheets = branches.map((b, j) => (
  <section
    id={'chapter' + j}
    className={'sheet chapter count' + b.items.length}
    style={{ '--tone': palette[j] }}
    key={j}
  >
    <header>
      <span>常微分方程　 /　期末速查</span>
      <a href="#map">返回导图 ↑</a>
    </header>
    <h1>
      <em>{pad(j + 1)}</em>
      {b.title}
    </h1>
    <div className="intro">{b.intro}</div>
    <div className="entries">
      {b.items.map((n, i) => (
        <article key={n.name} id={'node' + j + '-' + i}>
          <div className="heading">
            <h2>{n.name}</h2>
            <span>
              {n.papers.size === 3 && <b>三卷都考</b>}{' '}
              {n.sources.map(cite).join('　')}
            </span>
          </div>
          <p>
            <strong>解法</strong>
            <span>
              <Rich s={n.rule} />
            </span>
          </p>
          <p>
            <strong>例题</strong>
            <span>
              <Rich s={n.example} />
            </span>
          </p>
          <p className="warn">
            <strong>易错</strong>
            <span>
              <Rich s={n.pitfall} />
            </span>
          </p>
        </article>
      ))}
    </div>
    <aside>
      <b>串题练习</b>　{shortcuts[j]}
    </aside>
    <footer>
      <span>按 A、B、C 卷原题号索引。例题解法为复习参考。</span>
      <b>{pad(j + 2)}　/　07</b>
    </footer>
  </section>
))
const styles =
  css +
  fs.readFileSync('src/map-tree.css', 'utf8') +
  fs.readFileSync('scripts/ode-guide.css', 'utf8')
const html =
  '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>常微分方程 · 三卷考点导图与期末速查</title><style>' +
  styles +
  '</style><body>' +
  renderToStaticMarkup(map) +
  renderToStaticMarkup(<>{sheets}</>) +
  '</body></html>'
fs.mkdirSync(dest, { recursive: true })
fs.writeFileSync(dest + '常微分方程-导图与期末速查.html', html)
