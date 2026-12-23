import {questionsFor} from '../../web/questions.js'
import {chat} from '../../web/deepseek.js'
import {extract,pages,preview,formats} from './documents.js'

const ios=window.webkit?.messageHandlers?.study
const waiting=new Map()
let ticket=0
window.shitiReply=(id,result)=>{
 const resolve=waiting.get(id)
 if(resolve){waiting.delete(id);resolve(result)}
}
async function native(data){
 if(ios)return ios.postMessage(data)
 if(window.desktop)return window.desktop.request(data)
 if(window.ShitiAndroid)return new Promise((resolve,reject)=>{
  const id=++ticket
  const timer=setTimeout(()=>{waiting.delete(id);reject(Error('请求超时'))},245000)
  waiting.set(id,val=>{clearTimeout(timer);resolve(val)})
  window.ShitiAndroid.send(id,JSON.stringify(data))
 })
 throw Error('请在拾题应用中打开。')
}
let db
function open(){
 if(!db)db=new Promise((resolve,reject)=>{
  const r=indexedDB.open('Shiti-App-v1',1)
  r.onupgradeneeded=()=>r.result.createObjectStore('app')
  r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)
 })
 return db
}
async function store(key,value){
 const write=value!==undefined
 if(ios){
  const result=await native({cmd:write?'write':'read',name:key,value:write?JSON.stringify(value):''})
  return !write&&result?JSON.parse(result):null
 }
 const d=await open()
 return new Promise((resolve,reject)=>{
  const tx=d.transaction('app',write?'readwrite':'readonly'), table=tx.objectStore('app')
  const r=write?table.put(value,key):table.get(key)
  tx.oncomplete=()=>resolve(r.result)
  tx.onabort=()=>reject(tx.error||new Error('存储空间不足，请清理设备空间。'))
 })
}
const transport=async(_url,options)=>{
 const result=await native({cmd:'chat',key:options.headers.Authorization.slice(7),body:options.body})
 if(!result.status)throw Error('连接失败')
 return new Response(result.text||'{}',{status:result.status})
}
let cfg={model:'deepseek-flash',key:''}
const config=()=>({model:cfg.model,configured:!!cfg.key})
async function api(path,b={}){
 if(path==='load'){
  cfg=(await store('settings'))||cfg
  return {...(await store('progress')||{rev:0}),config:config()}
 }
 if(path==='ping'){await store('ping');return {app:'shiti'}}
 if(path==='save'){
  const now=await store('progress')||{rev:0}
  if(now.rev!==b.rev)throw Object.assign(Error('已有更新的进度，请重新打开应用。'),{status:409})
  if(!b.data?.courses?.[b.data.index])throw Error('学习记录不完整。')
  await store('progress',{data:b.data,rev:b.rev+1})
  return {rev:b.rev+1}
 }
 if(path==='settings'){
  const next={key:b.remove?'':b.key?.trim()||cfg.key,model:b.model||cfg.model}
  if(b.test){
   const res=await chat({...next,transport},'请输出 JSON {"ok":true}',{ping:1},64)
   if(!res.ok)throw Error('模型测试未通过。')
  }
  await store('settings',next);cfg=next;return config()
 }
 if(path==='extract')return extract(b,store)
 if(path==='generate'||path==='import'){
  const imgs=path==='import'&&b.pdfIds?.length?await pages(b.pdfIds,store):[]
  return questionsFor(path,b,{...cfg,transport},imgs)
 }
 throw Error('未识别的操作')
}
window.shiti={api,formats,preview:(f,p)=>preview(f,p,store)}
document.addEventListener('click',e=>{
 const el=e.target.closest?.('a')
 if(el?.href==='https://platform.deepseek.com/api_keys'){
  e.preventDefault();native({cmd:'keys'}).catch(()=>alert('请在浏览器打开 https://platform.deepseek.com/api_keys'))
 }
})
