// Public Objective-C interfaces used by the command line build without UIKit headers.
#import <Foundation/Foundation.h>
#import <CoreGraphics/CoreGraphics.h>
@class UIWindowScene, UIEvent, WKWebView, WKContentWorld;
@protocol UIApplicationDelegate <NSObject> @end
@protocol UIWindowSceneDelegate <NSObject> @end
@protocol WKUIDelegate <NSObject> @end
@protocol WKNavigationDelegate <NSObject> @end
@protocol WKScriptMessageHandlerWithReply <NSObject> @end
@interface UIResponder:NSObject @end
@interface UIApplication:UIResponder
+(instancetype)sharedApplication;
-(void)openURL:(NSURL*)url options:(NSDictionary*)o completionHandler:(void(^)(BOOL))handler;
@end
extern int UIApplicationMain(int,char**,NSString*,NSString*);
@interface UIScene:UIResponder @end
@interface UIWindowScene:UIScene @end
@interface UIView:UIResponder
@property CGRect frame;
@property(readonly) CGRect bounds;
@property(readonly) id safeAreaLayoutGuide;
@property BOOL translatesAutoresizingMaskIntoConstraints;
-(void)addSubview:(UIView*)view;
@end
@interface UIViewController:UIResponder
@property(strong) UIView *view;
-(void)viewDidLoad;
-(void)presentViewController:(UIViewController*)controller animated:(BOOL)animated completion:(void(^)(void))done;
@end
@interface UIWindow:UIView
-(instancetype)initWithWindowScene:(UIWindowScene*)scene;
@property(strong) UIViewController *rootViewController;
-(void)makeKeyAndVisible;
@end
@interface UIAlertAction:NSObject
+(instancetype)actionWithTitle:(NSString*)s style:(NSInteger)style handler:(void(^)(UIAlertAction*))handler;
@end
@interface UIAlertController:UIViewController
+(instancetype)alertControllerWithTitle:(NSString*)title message:(NSString*)message preferredStyle:(NSInteger)style;
-(void)addAction:(UIAlertAction*)action;
@end
@interface NSLayoutConstraint:NSObject
+(void)activateConstraints:(NSArray*)constraints;
@end
@interface NSObject(Constraints)
-(id)topAnchor;
-(id)bottomAnchor;
-(id)leadingAnchor;
-(id)trailingAnchor;
-(id)constraintEqualToAnchor:(id)anchor;
@end
@interface WKContentWorld:NSObject
+(instancetype)pageWorld;
@end
@interface WKUserContentController:NSObject
-(void)addScriptMessageHandlerWithReply:(id)handler contentWorld:(WKContentWorld*)world name:(NSString*)name;
@end
@interface WKWebViewConfiguration:NSObject
@property(strong) WKUserContentController *userContentController;
@end
@interface WKWebView:UIView
-(instancetype)initWithFrame:(CGRect)frame configuration:(WKWebViewConfiguration*)configuration;
@property(weak) id UIDelegate;
@property(weak) id navigationDelegate;
-(id)loadFileURL:(NSURL*)file allowingReadAccessToURL:(NSURL*)dir;
-(void)reload;
@end
@interface WKFrameInfo:NSObject
@property(readonly,getter=isMainFrame) BOOL mainFrame;
@end
@interface WKScriptMessage:NSObject
@property(readonly) id body;
@property(readonly) WKFrameInfo *frameInfo;
@end
@interface WKNavigationAction:NSObject
@property(readonly) NSURLRequest *request;
@end
typedef NSInteger WKNavigationActionPolicy;
