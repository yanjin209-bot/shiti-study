// Run in the foreground. The launchd process must not depend on access to Desktop.
import {
  cpSync,
  existsSync,
  mkdirSync,
  realpathSync,
  renameSync,
  symlinkSync,
  lstatSync,
  copyFileSync,
  chmodSync,
  unlinkSync,
} from 'node:fs'
import { join, resolve } from 'node:path'
import { homedir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
process.chdir(fileURLToPath(new URL('.', import.meta.url)))
const home = join(homedir(), 'Library', 'Application Support', 'ShitiStudy')
const data = join(home, '.local')
mkdirSync(home, { recursive: true, mode: 0o700 })
const local = lstatSync('.local', { throwIfNoEntry: false })
if (local?.isSymbolicLink()) {
  if (!existsSync(data) || realpathSync('.local') !== realpathSync(data))
    throw Error('本机数据目录链接异常。为避免覆盖进度，已停止启动。')
} else {
  if (local && existsSync(data))
    throw Error('发现两个数据目录，请检查备份，避免覆盖学习记录。')
  if (local) renameSync('.local', data)
  else mkdirSync(data, { recursive: true, mode: 0o700 })
  try {
    symlinkSync(data, resolve('.local'), 'dir')
  } catch (error) {
    if (local) renameSync(data, '.local')
    throw error
  }
}
await import('./build.js')
await build({
  entryPoints: ['server.js'],
  platform: 'node',
  bundle: true,
  format: 'esm',
  target: 'node22',
  outfile: join(home, 'server.mjs'),
})
for (const item of ['public', 'dist', 'vendor', 'word_extract.py']) {
  cpSync(item, join(home, item), { recursive: true })
}
const env = join(home, '.env')
if (existsSync('.env')) {
  copyFileSync('.env', env)
  chmodSync(env, 0o600)
} else if (existsSync(env)) unlinkSync(env)
