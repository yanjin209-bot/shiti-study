package cn.shitistudy.mobile;
import android.app.Activity;
import android.os.*;
import android.content.*;
import android.net.Uri;
import android.view.*;
import android.webkit.*;
import java.util.concurrent.*;
import java.nio.charset.StandardCharsets;
import java.io.*;
import java.net.*;
import javax.net.ssl.HttpsURLConnection;
import org.json.*;

public final class StudyActivity extends Activity {
 private WebView web;
 private ValueCallback<Uri[]> upload;
 private final ExecutorService pool=Executors.newSingleThreadExecutor();
 private static final String HOST="https://appassets.androidplatform.net/";
 private static final String KEYS="https://platform.deepseek.com/api_keys";
 private void keys(){
  try{startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(KEYS)));}catch(Exception ignored){}
 }
 public final class Bridge{
  @JavascriptInterface public void send(final int id,final String json){
   if(json.length()>41000000)return;
   pool.submit(()->{
    JSONObject result=new JSONObject();
    HttpsURLConnection conn=null;
    try{
     JSONObject q=new JSONObject(json);
     if("keys".equals(q.optString("cmd")))runOnUiThread(()->keys());
     else if("chat".equals(q.optString("cmd"))){
      conn=(HttpsURLConnection)new URL("https://api.deepseek.com/chat/completions").openConnection();
      conn.setRequestMethod("POST");conn.setDoOutput(true);conn.setConnectTimeout(15000);
      conn.setReadTimeout(240000);conn.setInstanceFollowRedirects(false);
      conn.setRequestProperty("Content-Type","application/json");
      conn.setRequestProperty("Authorization","Bearer "+q.getString("key"));
      byte[] bytes=q.getString("body").getBytes(StandardCharsets.UTF_8);
      conn.setFixedLengthStreamingMode(bytes.length);
      try(OutputStream out=conn.getOutputStream()){out.write(bytes);}
      int status=conn.getResponseCode();result.put("status",status);
      if(status==200)try(InputStream stream=conn.getInputStream(); ByteArrayOutputStream data=new ByteArrayOutputStream()){
       byte[] b=new byte[16384];int n;
       while((n=stream.read(b))!=-1){if(data.size()>8000000)throw new IOException();data.write(b,0,n);}
       result.put("text",data.toString("UTF-8"));
      }
     }
    }catch(Exception e){}finally{if(conn!=null)conn.disconnect();}
    runOnUiThread(()->{if(!isFinishing()&&!isDestroyed())web.evaluateJavascript("window.shitiReply("+id+","+result.toString()+")",null);});
   });
  }
 }
 @Override protected void onCreate(Bundle state){
  super.onCreate(state);
  web=new WebView(this);
  web.setBackgroundColor(0xff102034);
  setContentView(web);
  if(Build.VERSION.SDK_INT>=30){
   web.setOnApplyWindowInsetsListener((v,w)->{
    android.graphics.Insets in=w.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
    v.setPadding(in.left,in.top,in.right,in.bottom);return w;
   });
  }
  WebSettings s=web.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);
  s.setAllowFileAccess(false);s.setAllowContentAccess(false);s.setSupportMultipleWindows(false);
  web.addJavascriptInterface(new Bridge(),"ShitiAndroid");
  web.setWebViewClient(new WebViewClient(){
   @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){if(KEYS.equals(r.getUrl().toString()))keys();return true;}
   @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest req){
    String url=req.getUrl().toString();
    if(url.startsWith(HOST)){
     String file=req.getUrl().getPath().substring(1);
     if(file.matches("(fonts/)?[A-Za-z0-9_-]+[.][a-z0-9]+")){
      String ext=file.substring(file.lastIndexOf('.')+1);
      String type=ext.equals("js")?"application/javascript":ext.equals("css")?"text/css":ext.equals("html")?"text/html":ext.equals("jpg")?"image/jpeg":ext.equals("svg")?"image/svg+xml":"font/"+ext;
      try{return new WebResourceResponse(type,type.startsWith("text/")?"UTF-8":null,getAssets().open(file));}catch(IOException ignored){}
     }
    }
    return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",null,new ByteArrayInputStream(new byte[0]));
   }
  });
  web.setWebChromeClient(new WebChromeClient(){
   @Override public boolean onShowFileChooser(WebView w,ValueCallback<Uri[]> cb,FileChooserParams params){
    if(upload!=null)upload.onReceiveValue(null);
    upload=cb;
    Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
    i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE,true);
    try{startActivityForResult(i,54);}catch(Exception e){upload.onReceiveValue(null);upload=null;}
    return true;
   }
  });
  web.loadUrl(HOST+"index.html");
 }
 @Override protected void onActivityResult(int code,int result,Intent data){
  super.onActivityResult(code,result,data);
  if(code!=54||upload==null)return;
  Uri[] files=null;
  if(result==RESULT_OK&&data!=null){
   ClipData clip=data.getClipData();
   if(clip!=null){files=new Uri[clip.getItemCount()];for(int j=0;j<files.length;j++)files[j]=clip.getItemAt(j).getUri();}
   else if(data.getData()!=null)files=new Uri[]{data.getData()};
  }
  upload.onReceiveValue(files);upload=null;
 }
 @Override public void onBackPressed(){
  web.evaluateJavascript("(function(){let e=document.querySelector('dialog[open] button,.dialog [aria-label=关闭],.trainhead button,aside.open nav button');if(e){e.click();return true}return false})()",v->{if(!"true".equals(v))moveTaskToBack(true);});
 }
 @Override protected void onDestroy(){pool.shutdownNow();web.destroy();super.onDestroy();}
}
