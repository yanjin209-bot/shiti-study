import {unzipSync,strFromU8} from 'fflate'
import * as cfb from 'cfb'
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs'
import * as worker from 'pdfjs-dist/legacy/build/pdf.worker.mjs'
globalThis.pdfjsWorker=worker
export const formats='.doc,.docx,.odt,.pdf,.png,.jpeg,.jpg,.txt,.webp,.md'
function legacy(bytes){
 const db=cfb.read(bytes,{type:'array'})
 const stream=name=>cfb.find(db,name)?.content
 const doc=stream('WordDocument')
 const view=b=>new DataView(b.buffer,b.byteOffset,b.byteLength)
 if(!doc)throw Error('请用 Word 将此文件另存为 DOCX。')
 const header=view(doc)
 const table=stream(header.getUint16(10,true)&512?'1Table':'0Table')
 const main=header.getUint32(76,true)
 let i=header.getUint32(418,true)
 const t=view(table)
 while(table[i]===1)i+=3+t.getUint16(i+1,true)
 if(table[i]!==2)throw Error('无法读取旧版 Word，请另存为 DOCX 或 PDF。')
 const n=(t.getUint32(i+1,true)-4)/12
 if(!Number.isInteger(n)||n<1||n>100000)throw Error('Word 索引异常，请另存为 DOCX。')
 i+=5
 let text=''
 for(let j=0;j<n;j++){
  const begin=t.getUint32(i+j*4,true)
  if(begin>=main)break
  const count=Math.min(main,t.getUint32(i+j*4+4,true))-begin
  const fc=t.getUint32(i+(n+1)*4+8*j+2,true)
  const ascii=!!(fc&0x40000000),pos=(fc&0x3fffffff)/(ascii?2:1)
  if(count<0 || pos+count*(ascii?1:2)>doc.length)throw Error('Word 文件已损坏。')
  text+=new TextDecoder(ascii?'windows-1252':'utf-16le').decode(doc.subarray(pos,pos+count*(ascii?1:2)))
 }
 return text.replace(/[\r\x07]/g,'\n').replace(/[\x00-\x08\x0b-\x1f]/g,' ').trim()
}
function word(bytes,ext){
 if(ext==='doc')return legacy(bytes)
 const file=ext==='odt'?'content.xml':'word/document.xml'
 const unpacked=unzipSync(bytes,{filter:f=>f.name===file&&f.originalSize<16000000})
 if(!unpacked[file])throw Error('文档无法读取，请另存为 PDF。')
 const xml=new DOMParser().parseFromString(strFromU8(unpacked[file]),'application/xml')
 if(xml.querySelector('parsererror'))throw Error('文档内容不完整。')
 const read=n=>{
  const k=n.localName, kids=[...n.children]
  const get=name=>kids.filter(q=>q.localName===name).map(read).join('')
  if(k==='t')return n.textContent
  if(k==='tab')return ' '
  if(k==='br')return '\n'
  if(k==='f')return '('+get('num')+')/('+get('den')+')'
  if(k==='rad')return '根式('+ (get('deg')||'2')+','+get('e')+')'
  if(/^s(Sup|Sub|SubSup)$/.test(k))return get('e')+(get('sub')?'_('+get('sub')+')':'')+(get('sup')?'^('+get('sup')+')':'')
  if(k==='d')return '('+get('e')+')'
  if(k==='object'||k==='drawing')return '【插图或公式对象，请核对】'
  return kids.map(read).join('')+(k==='p'?'\n':'')
 }
 return ext==='odt'?[...xml.getElementsByTagNameNS('*','p')].map(n=>n.textContent).join('\n'):read(xml.documentElement).trim()
}
const decode=data=>Uint8Array.from(atob(data),c=>c.charCodeAt(0))
async function pdf(data,fn){
 const doc=await pdfjs.getDocument({data:decode(data),isEvalSupported:false,useSystemFonts:true,disableFontFace:false}).promise
 try{
  if(doc.numPages>80)throw Error('单份 PDF 请控制在 80 页以内。')
  return await fn(doc)
 }finally{await doc.destroy()}
}
async function draw(data,ext,page=1,scale=1500){
 const c=document.createElement('canvas')
 try{
  if(ext==='pdf'){
   const p=await data.getPage(page)
   const v=p.getViewport({scale:1}),viewport=p.getViewport({scale:scale/Math.max(v.width,v.height)})
   c.width=viewport.width;c.height=viewport.height
   await p.render({canvasContext:c.getContext('2d'),viewport}).promise
   p.cleanup()
  }else{
   const im=new Image();im.src='data:image/'+(ext==='jpg'?'jpeg':ext)+';base64,'+data
   await im.decode()
   const ratio=Math.min(1,scale/Math.max(im.width,im.height))
   c.width=im.width*ratio;c.height=im.height*ratio
   const ctx=c.getContext('2d')
   ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(im,0,0,c.width,c.height)
  }
  return c.toDataURL('image/jpeg',.92)
 }finally{c.width=c.height=0}
}
export async function extract({name,base64},put){
 const ext=name.split('.').pop().toLowerCase(), bytes=decode(base64)
 const id=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('')+'.'+ext
 let text='',warning=''
 if(['docx','odt','doc'].includes(ext)){
  text=word(bytes,ext)
  if(!text)throw Error('没有提取到文字，请转成 PDF 导入。')
  warning='已提取正文。含图、复杂公式或 MathType 时，建议另存为 PDF 再导入。'
 }else if(ext==='pdf'){
  text=await pdf(base64,async doc=>{
   const a=[]
   for(let i=1;i<=doc.numPages;i++){
    const page=await doc.getPage(i)
    const s=(await page.getTextContent()).items.map(it=>(it.str||'')+(it.hasEOL?'\n':' ')).join('').trim()
    if(s)a.push('【页码 '+i+'】\n'+s)
    page.cleanup()
   }
   return a.join('\n')
  })
 }else await draw(base64,ext,1,160)
 await put(id,{base64,text,ext})
 return {id,text,warning}
}
export async function pages(ids,get){
 let total=0
 const out=[]
 const add=url=>{
  total+=url.length
  if(total>32000000||out.length>=24)throw Error('请把试卷拆成更小的文件，每批最多 24 页。')
  out.push(url)
 }
 for(const id of ids){
  const {ext,base64}=await get(id)
  if(ext==='pdf')await pdf(base64,async doc=>{
   for(let i=1;i<=doc.numPages;i++)add(await draw(doc,ext,i,1800))
  })
  else add(await draw(base64,ext,1,1800))
 }
 return out
}
export async function preview(f,page,get){
 const root=document.createElement('dialog')
 root.className='fileViewer'
 root.innerHTML='<header><button>关闭</button><button>上一页</button><span></span><button>下一页</button></header><section>正在读取原件…</section>'
 document.body.append(root)
 const [close,prev,next]=root.querySelectorAll('button'),el=root.querySelector('section')
 function dismiss(){root.close();root.remove()}
 root.oncancel=dismiss;close.onclick=dismiss;prev.hidden=next.hidden=true
 root.showModal()
 try{
  const {ext,base64,text}=await get(f.id)
  if(['docx','odt','doc'].includes(ext)){el.textContent=text;return}
  let cur=page||1
  async function show(){
   prev.disabled=next.disabled=true
   const img=new Image()
   if(ext==='pdf')await pdf(base64,async d=>{
    cur=Math.max(1,Math.min(cur,d.numPages))
    root.querySelector('span').textContent=cur+' / '+d.numPages
    img.src=await draw(d,ext,cur,2100)
    prev.hidden=next.hidden=false;prev.disabled=cur===1;next.disabled=cur>=d.numPages
   })
   else img.src=await draw(base64,ext,1,2100)
   el.replaceChildren(img);el.scrollTop=0
  }
  const error=e=>{el.textContent=e.message}
  prev.onclick=()=>{cur--;show().catch(error)}
  next.onclick=()=>{cur++;show().catch(error)}
  await show()
 }catch{el.textContent='无法预览原件，请检查文件。'}
}
