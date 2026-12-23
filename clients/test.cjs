const { chromium }=require('playwright')
const http=require('http'), fs=require('fs'), assert=require('assert/strict')
const {zipSync,strToU8}=require('fflate')
fs.mkdirSync('build',{recursive:true})
fs.writeFileSync('build/test.docx',zipSync({'word/document.xml':strToU8('<w:document xmlns:w="urn:word"><w:p><w:r><w:t>一阶导数</w:t></w:r></w:p></w:document>')}))
const server=http.createServer((req,res)=>{
 const p='build/mobile'+(req.url==='/'?'/index.html':req.url)
 if(!fs.existsSync(p)){res.writeHead(404);res.end();return}
 res.setHeader('Content-Type',p.endsWith('.js')?'text/javascript':p.endsWith('.css')?'text/css':p.endsWith('.html')?'text/html':'application/octet-stream');res.end(fs.readFileSync(p))
})
server.listen(0,'127.0.0.1',async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true})
 try{
 const p=await b.newPage({viewport:{width:390,height:844}})
 p.on('pageerror',e=>console.log('ERROR',e.message))
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,160))})
 p.setDefaultTimeout(3500)
 await p.goto('http://127.0.0.1:'+server.address().port+'/')
 await p.waitForSelector('.top button.primary')
 console.log((await p.locator('body').innerText()).slice(0,240))
 await p.screenshot({path:'build/phone.png'})
 await p.getByLabel('导航',{exact:true}).click()
 await p.getByRole('button',{name:'思维导图'}).click()
 await p.waitForSelector('.km-leaf')
 console.log('map',await p.locator('.km-leaf').count())
 await p.evaluate(async()=>{
  const a=window.shiti.api; const init=await a('load')
  if(init.rev||init.config.configured)throw Error('not clean')
  await a('settings',{key:'sample-for-test',model:'deepseek-flash'})
  await a('save',{rev:0,data:{index:0,courses:[{id:'abc',name:'test',prefs:{},papers:[],history:[]}]}})
 })
 await p.reload()
 await p.waitForSelector('.top button.primary')
 assert.equal((await p.evaluate(()=>window.shiti.api('load'))).rev,1)
 const pdf=await p.pdf()
 for(const [file,data] of [['demo.pdf',pdf],['demo.png',fs.readFileSync('build/phone.png')],['paper.docx',fs.readFileSync('build/test.docx')]]){
 const result=await p.evaluate(async ([name,base64])=>{const f=await window.shiti.api('extract',{name,base64}); window.shiti.preview(f);return f},[file,data.toString('base64')])
 console.log(file,result.text.slice(0,60)); await p.waitForSelector('dialog'); if(!file.endsWith('docx'))await p.waitForSelector('dialog img')
 else assert(result.text.includes('导数'))
 await p.locator('dialog button').first().click()
 }
 await p.evaluate(async()=>{
  window.desktop={request:async x=>({status:200,text:JSON.stringify({choices:[{message:{content:'{"ok":true}'}}]})})}
  const r=await window.shiti.api('settings',{key:'test',test:true});if(!r.configured)throw Error('bridge')
 })
 console.log('OK')
 }finally{await b.close();server.close()}
})
