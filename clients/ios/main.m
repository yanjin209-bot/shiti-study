#if __has_include(<UIKit/UIKit.h>)
#import <UIKit/UIKit.h>
#import <WebKit/WebKit.h>
#else
#import "Interfaces.h"
#endif
@interface StudyView : UIViewController <WKScriptMessageHandlerWithReply,WKUIDelegate,WKNavigationDelegate>
@property(strong) NSURL *entry;
@end
@implementation StudyView
- (void)viewDidLoad {
 [super viewDidLoad];
 WKWebViewConfiguration *config=[WKWebViewConfiguration new];
 [config.userContentController addScriptMessageHandlerWithReply:self contentWorld:WKContentWorld.pageWorld name:@"study"];
 WKWebView *web=[[WKWebView alloc] initWithFrame:(CGRect){0,0,320,640} configuration:config];
 web.navigationDelegate=self;
 web.UIDelegate=self;
 web.translatesAutoresizingMaskIntoConstraints=NO;
 [self.view addSubview:web];
 id guide=self.view.safeAreaLayoutGuide;
 [NSClassFromString(@"NSLayoutConstraint") activateConstraints:@[[web.topAnchor constraintEqualToAnchor:[guide topAnchor]],[web.bottomAnchor constraintEqualToAnchor:[guide bottomAnchor]],[web.leadingAnchor constraintEqualToAnchor:[guide leadingAnchor]],[web.trailingAnchor constraintEqualToAnchor:[guide trailingAnchor]]]];
 self.entry=[[NSBundle mainBundle] URLForResource:@"index" withExtension:@"html" subdirectory:@"site"];
 [web loadFileURL:self.entry allowingReadAccessToURL:self.entry.URLByDeletingLastPathComponent];
}
- (void)webView:(WKWebView*)web decidePolicyForNavigationAction:(WKNavigationAction*)action decisionHandler:(void(^)(WKNavigationActionPolicy))decide {
 NSURL *url=action.request.URL;
 decide(url.isFileURL&&[url.path isEqual:self.entry.path]?1:0);
}
- (void)webViewWebContentProcessDidTerminate:(WKWebView*)web { [web reload]; }
- (void)webView:(WKWebView*)web runJavaScriptConfirmPanelWithMessage:(NSString*)msg initiatedByFrame:(WKFrameInfo*)frame completionHandler:(void(^)(BOOL))reply {
 UIAlertController *box=[UIAlertController alertControllerWithTitle:@"拾题复习助手" message:msg preferredStyle:1];
 [box addAction:[UIAlertAction actionWithTitle:@"取消" style:1 handler:^(UIAlertAction *a){ reply(NO); }]];
 [box addAction:[UIAlertAction actionWithTitle:@"确定" style:0 handler:^(UIAlertAction *a){ reply(YES); }]];
 [self presentViewController:box animated:YES completion:nil];
}
- (void)userContentController:(WKUserContentController*)c didReceiveScriptMessage:(WKScriptMessage*)m replyHandler:(void(^)(id,NSString*))reply {
 if(!m.frameInfo.isMainFrame||![m.body isKindOfClass:NSDictionary.class]){reply(nil,@"参数错误");return;}
 NSDictionary *d=m.body;NSString *cmd=d[@"cmd"];
 if([cmd isEqual:@"keys"]){
  [UIApplication.sharedApplication openURL:[NSURL URLWithString:@"https://platform.deepseek.com/api_keys"] options:[NSDictionary dictionary] completionHandler:nil];reply(@YES,nil);return;
 }
 if([cmd isEqual:@"chat"]){
  NSString *key=d[@"key"],*body=d[@"body"];
  if(![key isKindOfClass:NSString.class]||![body isKindOfClass:NSString.class]||body.length>40000000||[key rangeOfCharacterFromSet:NSCharacterSet.newlineCharacterSet].location!=NSNotFound){reply(nil,@"参数错误");return;}
  NSMutableURLRequest *req=[NSMutableURLRequest requestWithURL:[NSURL URLWithString:@"https://api.deepseek.com/chat/completions"]];
  req.HTTPMethod=@"POST";req.timeoutInterval=240;
  [req setValue:@"application/json" forHTTPHeaderField:@"Content-Type"];
  [req setValue:[@"Bearer " stringByAppendingString:key] forHTTPHeaderField:@"Authorization"];
  req.HTTPBody=[body dataUsingEncoding:NSUTF8StringEncoding];
  [[[NSURLSession sharedSession] dataTaskWithRequest:req completionHandler:^(NSData *data,NSURLResponse *res,NSError *err){
    NSString *s=data?[[NSString alloc] initWithData:data encoding:NSUTF8StringEncoding]:@"";
    dispatch_async(dispatch_get_main_queue(),^{reply(@{@"status":@(((NSHTTPURLResponse*)res).statusCode),@"text":s?:@""},nil);});
  }] resume];return;
 }
 NSString *name=d[@"name"];
 if(![name isKindOfClass:NSString.class]||[name rangeOfString:@"^(progress|settings|ping|[0-9a-f]{64}\\.(docx?|odt|pdf|png|webp|jpe?g))$" options:NSRegularExpressionSearch].location==NSNotFound){reply(nil,@"文件名无效");return;}
 NSFileManager *fm=NSFileManager.defaultManager;
 NSURL *base=[fm URLForDirectory:NSApplicationSupportDirectory inDomain:NSUserDomainMask appropriateForURL:nil create:YES error:NULL];
 NSURL *url=[base URLByAppendingPathComponent:name];
 if([cmd isEqual:@"read"]){
  if(![fm fileExistsAtPath:url.path]){reply(@"",nil);return;}
  NSString *s=[NSString stringWithContentsOfURL:url encoding:NSUTF8StringEncoding error:NULL];
  reply(s,s?nil:@"无法读取记录");return;
 }
 if([cmd isEqual:@"write"]&&[d[@"value"] isKindOfClass:NSString.class]){
  BOOL ok=[[d[@"value"] dataUsingEncoding:NSUTF8StringEncoding] writeToURL:url options:NSDataWritingAtomic|NSDataWritingFileProtectionCompleteUntilFirstUserAuthentication error:NULL];
  reply(ok?@YES:nil,ok?nil:@"无法保存记录");return;
 }
 reply(nil,@"未知请求");
}
@end
@interface StudyApp : UIResponder <UIApplicationDelegate>
@end
@implementation StudyApp
@end
@interface StudyScene : UIResponder <UIWindowSceneDelegate>
@property(strong) UIWindow *window;
@end
@implementation StudyScene
- (void)scene:(UIScene*)scene willConnectToSession:(id)session options:(id)options {
 self.window=[[UIWindow alloc] initWithWindowScene:(UIWindowScene*)scene];
 self.window.rootViewController=[StudyView new];
 [self.window makeKeyAndVisible];
}
@end
int main(int argc,char **argv){@autoreleasepool{return UIApplicationMain(argc,argv,nil,@"StudyApp");}}
