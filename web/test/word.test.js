import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
test('Word 正文、表格和分数按文档顺序提取', () => {
  const dir = mkdtempSync(join(tmpdir(), 'shiti-word-'))
  try {
    const file = join(dir, '2025.docx')
    execFileSync('python3', [
      '-c',
      `import sys,zipfile
with zipfile.ZipFile(sys.argv[1],'w') as z:
    z.writestr('word/document.xml','''<w:document xmlns:w="word" xmlns:m="math"><w:body><w:p><w:r><w:t>常微分方程</w:t></w:r><m:oMath><m:f><m:num><m:r><m:t>dy</m:t></m:r></m:num><m:den><m:r><m:t>dx</m:t></m:r></m:den></m:f></m:oMath></w:p><w:tbl><w:tr><w:tc><w:p><w:r><w:t>A</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>B</w:t></w:r></w:p></w:tc></w:tr></w:tbl></w:body></w:document>''')`,
      file,
    ])
    const data = JSON.parse(execFileSync('python3', ['word_extract.py', file]))
    assert.equal(data.text, '常微分方程$\\frac{dy}{dx}$\nA\tB')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
