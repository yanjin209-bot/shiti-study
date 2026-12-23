import Cocoa
import WebKit
let app = NSApplication.shared
let config = WKWebViewConfiguration()
config.websiteDataStore = .nonPersistent()
let view=WKWebView(frame:NSRect(x:0,y:0,width:390,height:844),configuration:config)
let url=URL(fileURLWithPath:FileManager.default.currentDirectoryPath+"/build/mobile/index.html")
let native="""
window.addEventListener("error", function(e){window.runtimeErr=e.message});
window.addEventListener('unhandledrejection', e=>window.runtimeErr=e.reason?.message);
"""
config.userContentController.addUserScript(WKUserScript(source:native,injectionTime:.atDocumentStart,forMainFrameOnly:true))
view.loadFileURL(url,allowingReadAccessTo:url.deletingLastPathComponent())
DispatchQueue.main.asyncAfter(deadline:.now()+4){
 view.evaluateJavaScript("[!!window.shiti,typeof crypto.randomUUID,!!crypto.subtle,document.body.innerText.slice(0,80),window.runtimeErr||''].join(' • ')"){ val,err in
 print(val ?? "nil",err?.localizedDescription ?? "ok");exit(0)
 }
}
DispatchQueue.main.asyncAfter(deadline:.now()+15){exit(1)}
app.run()
