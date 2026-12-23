const {chromium}=require('playwright')
const assert=require('node:assert/strict'), path=require('node:path')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true})
 try{
 for (const platform of ['android','ios','windows']){
 const p=await b.newPage({viewport:{width:platform==='windows'?1290:375,height:812}})
 await p.addInitScript(platform=>{
  const mock=q=>{
   if(q.cmd==='read')return localStorage.getItem(q.name)
   if(q.cmd==='write'){localStorage.setItem(q.name,q.value);return true}
   const obj=JSON.parse(q.body)
   const data=obj.messages[0].content.includes('校对老师')?{checks:[{index:0,status:'ok'}],missing:[]}:{questions:[{type:1,topic:'整数加法',stem:'求一加一的结果。',answer:'2',method:'直接加法',trap:'看清题意',solution:'由一加一等于二可得。'}]}
   return {status:200,text:JSON.stringify({choices:[{message:{content:JSON.stringify(data)}}]})}
  }
  if(platform==='ios')window.webkit={messageHandlers:{study:{postMessage:async q=>mock(q)}}}
  if(platform==='android')window.ShitiAndroid={send:(id,s)=>window.shitiReply(id,mock(JSON.parse(s)))}
  if(platform==='windows')window.desktop={request:async q=>mock(q)}
 },platform)
 p.setDefaultTimeout(4500)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto('file://'+path.resolve(platform==='windows'?'build/win/resources/app/site/index.html':'build/mobile/index.html'))
 await p.locator('.hero .primary').click()
 await p.getByRole('button',{name:'开始本关'}).click()
 await p.locator('.options button').first().click()
 await p.getByRole('button',{name:'提交答案'}).click()
 await p.waitForTimeout(350)
 const snap=await p.evaluate(()=>window.shiti.api('load'))
 assert.ok(snap.rev>0)
 await p.reload()
 await p.waitForTimeout(400)
 const r=await p.evaluate(async()=>{
  const call=window.shiti.api
  const state=await call('load')
  await call('settings',{key:'test'})
  const {questions}=await call('import',{exam:'求一加一的结果。',course:'试用',pdfIds:[]})
  return [state.data.courses[0].session.group,questions[0].topic,questions[0].audit]
 })
 console.log(platform,r,errors)
 assert.equal(r[0],snap.data.courses[0].session.group)
 assert.equal(r[1],'整数加法')
 assert.deepEqual(errors,[])
 await p.close()
 }
 }finally{await b.close()}
})()
