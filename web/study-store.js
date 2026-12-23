import { existsSync, readFileSync, writeFileSync, renameSync } from 'node:fs'
import { join } from 'node:path'
import { fail } from './deepseek.js'

const valid = (state) =>
  Number.isSafeInteger(state?.rev) &&
  state.rev >= 0 &&
  Array.isArray(state.data?.courses) &&
  Number.isInteger(state.data.index) &&
  !!state.data.courses[state.data.index] &&
  state.data.courses.every(
    (c) => Array.isArray(c?.papers) && Array.isArray(c.history),
  )

export function studyStore(dir) {
  const file = join(dir, 'study.json')
  const temp = file + '.tmp'
  const read = (path) => JSON.parse(readFileSync(path, 'utf8'))
  const load = () => (existsSync(file) ? read(file) : { rev: 0 })
  const current = load()
  if (existsSync(temp)) {
    let pending
    try {
      pending = read(temp)
    } catch (e) {
      if (!(e instanceof SyntaxError)) throw e
    }
    if (valid(pending) && pending.rev === current.rev + 1) {
      renameSync(temp, file)
      console.info('已恢复上次中断的学习记录，版本', pending.rev)
    } else {
      // An incomplete or stale write must not displace committed progress.
      renameSync(temp, temp + '.unmerged-' + Date.now())
    }
  }
  function save({ rev, data }) {
    const now = load()
    if (rev !== now.rev) {
      if (
        rev + 1 === now.rev &&
        JSON.stringify(data) === JSON.stringify(now.data)
      )
        return { rev: now.rev }
      fail('其他页面已更新进度，请勿覆盖。请先导出本页进度。', 409)
    }
    const next = { rev: rev + 1, data }
    if (!valid(next)) fail('学习记录不完整，已保留原进度。')
    try {
      writeFileSync(temp, JSON.stringify(next), { mode: 0o600, flush: true })
      renameSync(temp, file)
    } catch (e) {
      console.error('进度写入失败', e.code, e.syscall)
      if (e.code === 'ENOSPC') fail('磁盘空间不足，请清理空间后重试。', 507)
      if (['EPERM', 'EACCES', 'EROFS'].includes(e.code))
        fail('无法写入本机数据目录，请重新启动拾题服务。', 503)
      fail('本机进度写入失败，请重试。', 503)
    }
    return { rev: next.rev }
  }
  return { load, save }
}
