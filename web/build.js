import { build } from 'esbuild'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync } from 'node:fs'
mkdirSync('.local', { recursive: true, mode: 0o700 })
if (process.platform === 'darwin' && !existsSync('.local/ocr')) {
  const sdk = '/Library/Developer/CommandLineTools/SDKs/MacOSX.sdk'
  try {
    execFileSync('swiftc', [
      ...(existsSync(sdk) ? ['-sdk', sdk] : []),
      'OCR.swift',
      '-o',
      '.local/ocr',
    ])
  } catch {
    console.warn('未启用本地 OCR')
  }
}
await build({
  entryPoints: ['src/main.jsx'],
  external: ['/scene.svg', '/study-bg.jpg', '/ai-companion.jpg'],
  bundle: true,
  minify: true,
  jsx: 'automatic',
  outdir: 'dist',
  assetNames: 'fonts/[name]',
  loader: { '.woff': 'file', '.woff2': 'file', '.ttf': 'file' },
})
