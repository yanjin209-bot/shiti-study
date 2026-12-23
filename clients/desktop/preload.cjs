const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('desktop',{request:q=>ipcRenderer.invoke('shiti:send',q)})
