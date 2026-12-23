import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import {
  readFile,
  writeFile,
  mkdir,
  mkdtemp,
  rm,
  symlink,
  readdir,
  copyFile,
  chmod,
} from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { tmpdir, homedir } from 'node:os'
import { join, resolve, basename } from 'node:path'
import { createHash } from 'node:crypto'
import { fail } from './deepseek.js'
const run = promisify(execFile)
const bins = join(
  homedir(),
  '.cache/codex-runtimes/codex-primary-runtime/dependencies/bin/override',
)
const opts = { timeout: 120000, maxBuffer: 8_000_000 }
const getBin = (n) => (existsSync(join(bins, n)) ? join(bins, n) : n)
async function temporary(fn) {
  const work = await mkdtemp(join(tmpdir(), 'shiti-math-'))
  try {
    return await fn(work)
  } finally {
    await rm(work, { recursive: true, force: true })
  }
}
export async function officePaper(file, dir) {
  return temporary(async (work) => {
    const fonts = join(work, 'fonts')
    await mkdir(fonts)
    for (const name of [
      'Arial Unicode.ttf',
      'Songti.ttc',
      'STHeiti Medium.ttc',
      'Times New Roman.ttf',
      'Times New Roman Bold.ttf',
      'Times New Roman Italic.ttf',
      'Times New Roman Bold Italic.ttf',
      'Symbol.ttf',
      'STIXTwoMath.otf',
      'Apple Symbols.ttf',
    ]) {
      const font = [
        '/System/Library/Fonts/Supplemental/',
        '/System/Library/Fonts/',
        '/Library/Fonts/',
      ]
        .map((d) => d + name)
        .find(existsSync)
      if (font) await symlink(font, join(fonts, name))
    }
    const conf = join(work, 'fonts.conf')
    await writeFile(
      conf,
      '<fontconfig><dir>' +
        fonts +
        '</dir><cachedir>' +
        work +
        '/cache</cachedir></fontconfig>',
    )
    const env = { ...process.env, SAL_FONTPATH: fonts, FONTCONFIG_FILE: conf }
    const convert = async (fmt) => {
      await run(
        getBin('soffice'),
        ['--headless', '--convert-to', fmt, '--outdir', work, resolve(file)],
        { ...opts, env },
      )
      return join(work, basename(file).replace(/\.[^.]+$/, '.' + fmt))
    }
    const pdf = await convert('pdf')
    const previewId =
      createHash('sha256')
        .update(await readFile(pdf))
        .digest('hex') + '.pdf'
    await copyFile(pdf, join(dir, previewId))
    await chmod(join(dir, previewId), 0o600)
    try {
      const docx = file.endsWith('.docx') ? file : await convert('docx')
      const { stdout } = await run(
        '/usr/bin/python3',
        ['-B', 'word_extract.py', docx],
        opts,
      )
      const result = JSON.parse(stdout)
      if (result.text) return { previewId, ...result }
    } catch {}
    const ocr = await run('.local/ocr', [pdf], opts).catch(() => ({
      stdout: '',
    }))
    return {
      previewId,
      text: ocr.stdout,
      warning: '无法读取公式对象，已保留 PDF。请对照页面核对题目。',
    }
  })
}
export async function pageImages(ids, dir) {
  return temporary(async (work) => {
    const images = []
    let bytes = 0
    for (const id of ids) {
      if (!/^[a-f0-9]{64}\.pdf$/.test(id) || !existsSync(join(dir, id)))
        fail('找不到原卷 PDF，请重新导入。')
      const file = join(dir, id)
      const { stdout } = await run(getBin('pdfinfo'), [file], opts)
      const count = Number(stdout.match(/Pages:\s+(\d+)/)?.[1])
      if (!count || count + images.length > 24)
        fail('原页核对每批最多 24 页，请拆分试卷或关闭原页核对。')
      const prefix = 'p' + images.length + '-'
      await run(
        getBin('pdftoppm'),
        ['-scale-to', '2048', '-png', file, join(work, prefix)],
        opts,
      )
      const pages = (await readdir(work))
        .filter((n) => n.startsWith(prefix) && n.endsWith('.png'))
        .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
      if (pages.length !== count) fail('PDF 页面转换不完整，请检查原件。')
      for (const page of pages) {
        const img = await readFile(join(work, page))
        bytes += img.length
        if (bytes > 42_000_000) fail('原页过大，请分批导入。')
        images.push('data:image/png;base64,' + img.toString('base64'))
      }
    }
    return images
  })
}
