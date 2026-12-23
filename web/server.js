import { studyStore } from './study-store.js'
import { officePaper, pageImages } from './paper.js'
import { questionsFor } from './questions.js'
import { fail, chat } from './deepseek.js'
import http from 'node:http'
import {
  readFileSync,
  writeFileSync,
  existsSync,
  mkdirSync,
  renameSync,
} from 'node:fs'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { extname } from 'node:path'
process.chdir(fileURLToPath(new URL('.', import.meta.url)))
const dir = process.env.STUDY_DIR || '.local'
mkdirSync(dir, { recursive: true, mode: 0o700 })
if (existsSync('.env')) process.loadEnvFile('.env')
const port = Number(process.env.PORT || 4177)
const read = (f, fallback) =>
  existsSync(dir + '/' + f)
    ? JSON.parse(readFileSync(dir + '/' + f, 'utf8'))
    : fallback
function save(f, data) {
  const path = dir + '/' + f
  writeFileSync(path + '.tmp', JSON.stringify(data), { mode: 0o600 })
  renameSync(path + '.tmp', path)
}
let cfg = read('config.json', {
  model: 'deepseek-flash',
  key: process.env.DEEPSEEK_API_KEY || '',
})
const study = studyStore(dir)
const config = () => ({
  model: cfg.model,
  configured: !!cfg.key,
  ocr: existsSync('.local/ocr'),
})
async function companion({ key, model }, body) {
  if (!key) fail('请先在模型设置中填写 DeepSeek API Key。')
  const course = String(body.course || '当前课程').slice(0, 60)
  const topics = Array.isArray(body.topics)
    ? body.topics.slice(0, 12).join('、')
    : ''
  const history = Array.isArray(body.messages)
    ? body.messages
        .slice(-10)
        .filter((m) => m && ['user', 'assistant'].includes(m.role) && m.content)
        .map((m) => ({
          role: m.role,
          content: String(m.content).slice(0, 2000),
        }))
    : []
  if (!history.length) fail('请输入你想提问的内容。')
  const system =
    '你是「DeepSeek 复习助手」里的 AI 伴学助教，温柔、清晰、专业。当前学生的复习课程是「' +
    course +
    '」' +
    (topics ? '，高频考点包括：' + topics + '。' : '。') +
    '回答简洁有条理，公式统一用 $...$ 包裹的 LaTeX 书写，尽量分点说明并给出可执行的复习或解题思路。'
  let response
  try {
    response = await fetch('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + key,
      },
      body: JSON.stringify({
        model,
        thinking: { type: 'disabled' },
        max_tokens: 1800,
        messages: [{ role: 'system', content: system }, ...history],
      }),
      signal: AbortSignal.timeout(60000),
    })
  } catch (e) {
    if (e.name === 'TimeoutError')
      fail('本机服务正常，DeepSeek 响应超时。请稍后重试。', 504)
    fail('本机服务正常，但无法连接 DeepSeek，请检查网络后重试。', 502)
  }
  if (!response.ok)
    fail(
      {
        401: 'DeepSeek 未通过密钥验证，请检查 API Key。',
        402: 'DeepSeek 余额不足。',
        429: '调用过于频繁，请稍后重试。',
      }[response.status] ||
        'DeepSeek 请求失败（' + response.status + '），请稍后重试。',
      502,
    )
  const result = await response.json().catch(() => null)
  const reply = result?.choices?.[0]?.message?.content?.trim()
  if (!reply) fail('模型未返回有效回复，请重试。', 502)
  return { reply }
}
async function ai(mode, body) {
  const images = mode === 'import' && body.pdfIds?.length ? await pageImages(body.pdfIds, dir) : []
  return questionsFor(mode, body, cfg, images)
}
const types = {
  '.docx':
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.doc': 'application/msword',
  '.rtf': 'application/rtf',
  '.odt': 'application/vnd.oasis.opendocument.text',
  '.pdf': 'application/pdf',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.heic': 'image/heic',
  '.js': 'text/javascript',
  '.html': 'text/html',
  '.svg': 'image/svg+xml',
  '.css': 'text/css',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.woff': 'font/woff',
}
async function api(path, b) {
  if (path === 'ping') return { app: 'shiti' }
  if (path === 'load') return { ...study.load(), config: config() }
  if (path === 'save') return study.save(b)
  if (path === 'settings') {
    const next = {
      key: b.remove ? '' : b.key?.trim() || cfg.key,
      model: b.model || cfg.model,
    }
    if (!['deepseek-flash', 'deepseek-v4-pro'].includes(next.model))
      fail('请选择 DeepSeek 模型。')
    if (b.test) {
      const res = await chat(next, '请输出 JSON {"ok":true}', { ping: 1 }, 40)
      if (!res.ok) fail('测试未通过。')
    }
    cfg = next
    save('config.json', cfg)
    return config()
  }
  if (path === 'import' || path === 'generate') return ai(path, b)
  if (path === 'companion') return companion(cfg, b)
  if (path === 'extract') {
    const ext = extname(b.name).toLowerCase()
    const office = ['.docx', '.doc', '.rtf', '.odt'].includes(ext)
    if (
      !office &&
      !['.pdf', '.jpg', '.jpeg', '.png', '.webp', '.heic'].includes(ext)
    )
      fail('请上传 Word、RTF、ODT、PDF 或图片。')
    const bytes = Buffer.from(b.base64, 'base64'),
      id = createHash('sha256').update(bytes).digest('hex') + ext
    const file = dir + '/' + id
    writeFileSync(file, bytes, { mode: 0o600 })
    if (office) {
      try {
        return { id, ...(await officePaper(file, dir)) }
      } catch {
        fail('无法转换 Word 文件，请确认文档未加密，或另存为 PDF 导入。')
      }
    }
    try {
      const { stdout } = await promisify(execFile)('.local/ocr', [file], {
        timeout: 180000,
        maxBuffer: 8000000,
      })
      return { id, text: stdout.trim() }
    } catch {
      return { id, text: '', warning: '未能提取文字，请在原卷旁手动补录。' }
    }
  }
  fail('没有这个接口。', 404)
}
http
  .createServer(async (req, res) => {
    const end = (status, data, type = 'application/json') => {
      res.writeHead(status, {
        'Content-Type': type,
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'SAMEORIGIN',
        'Referrer-Policy': 'no-referrer',
        'Content-Security-Policy':
          "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; object-src 'self'; frame-ancestors 'self'",
      })
      res.end(Buffer.isBuffer(data) ? data : JSON.stringify(data))
    }
    try {
      if (
        !['127.0.0.1:' + port, 'localhost:' + port].includes(req.headers.host)
      )
        fail('仅限本机使用', 403)
      const p = req.url.split('?')[0]
      if (req.method === 'POST' && p.startsWith('/api/')) {
        if (
          req.headers.origin !== 'http://' + req.headers.host ||
          req.headers['content-type'] !== 'application/json'
        )
          fail('请在本机页面中操作。', 403)
        let raw = ''
        req.setEncoding('utf8')
        for await (const chunk of req) {
          raw += chunk
          if (raw.length > 46000000) fail('文件过大，请分批上传。')
        }
        return end(200, await api(p.slice(5), JSON.parse(raw)))
      }
      let file =
        p === '/'
          ? 'public/index.html'
          : /^\/(scene\.svg|study-bg\.(png|jpe?g|webp)|ai-companion\.(png|jpe?g|webp))$/.test(
                p,
              )
            ? 'public' + p
            : /^\/(main\.(js|css)|fonts\/[\w.-]+)$/.test(p)
              ? 'dist' + p
              : /^\/file\/[a-f0-9]{64}\.(pdf|png|jpe?g|webp|heic|docx?|odt|rtf)$/.test(
                    p,
                  )
                ? dir + p.slice(5)
                : null
      if (!file || !existsSync(file)) return end(404, {})
      if (/\.(docx?|odt|rtf)$/.test(file))
        res.setHeader(
          'Content-Disposition',
          'attachment; filename="exam' + extname(file) + '"',
        )
      end(200, readFileSync(file), types[extname(file)])
    } catch (e) {
      if (!e.status) console.error('本地服务异常', e.code || e.name, e.syscall)
      if (e.code === 'EPERM' || e.code === 'EACCES')
        return end(503, {
          error: '本地服务无法访问文件，请双击「启动拾题.command」重新启动。',
        })
      end(e.status || 500, {
        error: e.status ? e.message : '本地处理失败，请检查文件或稍后再试。',
      })
    }
  })
  .listen(port, '127.0.0.1', () => console.log('拾题 http://127.0.0.1:' + port))
