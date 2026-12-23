import {build} from '../web/node_modules/esbuild/lib/main.js'
import {mkdirSync,readFileSync,writeFileSync,copyFileSync,rmSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const dir='build/site'
rmSync(dir,{force:true,recursive:true})
mkdirSync(dir,{recursive:true})
for(const name of ['study-bg.jpg','ai-companion.jpg','scene.svg'])copyFileSync('../web/public/'+name,dir+'/'+name)
let html=readFileSync('../web/public/index.html','utf8').replace('href="/main.css"','href="./main.css"').replace('src="/main.js"','src="./main.js"').replace('<title>DeepSeek 复习助手','<title>拾题 · 复习助手').replace('<title>',`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self'; font-src 'self' data: blob:; base-uri 'none'; form-action 'none'; frame-src 'none'"><title>`)
writeFileSync(dir+'/index.html',html)
await build({entryPoints:['shared/entry.jsx'],bundle:true,jsx:'automatic',target:['safari16','chrome110'],outfile:dir+'/main.js',assetNames:'fonts/[name]',minify:true,legalComments:'eof',external:['/scene.svg','/study-bg.jpg','/ai-companion.jpg'],loader:{'.woff':'file','.ttf':'file','.woff2':'file'}, define:{'import.meta.url':'location.href'}})
const css=dir+'/main.css'
writeFileSync(css,readFileSync(css,'utf8').replace(/url\((['"]?)\//g,'url($1./'))
