const {app,BrowserWindow,Menu,ipcMain,shell}=require('electron')
const path=require('node:path')
const entry=path.join(__dirname,'site','index.html')
const uri=require('node:url').pathToFileURL(entry).href
app.setName('拾题复习助手')
app.setPath('userData',path.join(app.getPath('appData'),'ShitiDesktopV1'))
if(!app.requestSingleInstanceLock()){app.quit()}else{
 let win
 function show(){
  if(win&&!win.isDestroyed()){if(win.isMinimized())win.restore();win.show();win.focus();return}
  win=new BrowserWindow({width:1330,height:870,minWidth:360,minHeight:540,backgroundColor:'#122438',autoHideMenuBar:true,
    webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true,webSecurity:true}})
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}))
  win.webContents.on('will-navigate',e=>e.preventDefault())
  win.webContents.session.setPermissionRequestHandler((wc,permission,cb)=>cb(false))
  win.loadFile(entry)
 }
 ipcMain.handle('shiti:send',async(e,q)=>{
  if(e.senderFrame!==win?.webContents.mainFrame||e.senderFrame.url.split('#')[0]!==uri)throw Error('无权限')
  if(q.cmd==='keys'){await shell.openExternal('https://platform.deepseek.com/api_keys');return true}
  if(q.cmd!=='chat'||typeof q.body!=='string'||q.body.length>40000000||!q.key)throw Error('参数异常')
  const res=await fetch('https://api.deepseek.com/chat/completions',{method:'POST',redirect:'error',headers:{Authorization:'Bearer '+q.key,'Content-Type':'application/json'},body:q.body,signal:AbortSignal.timeout(240000)})
  return {status:res.status,text:await res.text()}
 })
 app.on('second-instance',()=>{if(app.isReady())show()})
 app.whenReady().then(()=>{
  if(process.platform==='darwin'){
   Menu.setApplicationMenu(Menu.buildFromTemplate([{label:'拾题',submenu:[{role:'about'},{type:'separator'},{role:'hide'},{role:'quit'}]},{label:'编辑',submenu:[{role:'undo'},{role:'redo'},{type:'separator'},{role:'cut'},{role:'copy'},{role:'paste'},{role:'selectAll'}]},{label:'窗口',submenu:[{role:'minimize'},{role:'togglefullscreen'},{role:'close'}]}]))
  }else Menu.setApplicationMenu(null)
  show()
  app.on('activate',show)
 })
 app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit()})
}
