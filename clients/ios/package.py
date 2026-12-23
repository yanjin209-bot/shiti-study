from pathlib import Path
import shutil,subprocess,plistlib,zipfile,os
from PIL import Image
os.chdir(Path(__file__).parent.parent)
out=Path('build/apple')
bundle=out/'Payload'/'Shiti.app'
bundle.mkdir(parents=True,exist_ok=True)
app=bundle/'Shiti'
def run(*cmd):subprocess.run(list(map(str,cmd)),check=True)
sdk=subprocess.run(['xcrun','--sdk','iphoneos','--show-sdk-path'],capture_output=True,text=True)
flags=['clang','-target','arm64-apple-ios16.0','-fobjc-arc','-fblocks','-Os']
if sdk.returncode==0:
 run(*flags,'-isysroot',sdk.stdout.strip(),'-framework','UIKit','-framework','Foundation','-framework','WebKit','ios/main.m','-o',app)
else:
 # The fallback only uses standard Apple system frameworks. Link by install name
 # with minimal API declarations; no framework implementation is shipped.
 obj=out/'app.o'
 run(*flags,'-isysroot','/Library/Developer/CommandLineTools/SDKs/MacOSX26.5.sdk','-c','ios/main.m','-o',obj)
 frameworks={'UIKit':[], 'WebKit':[], 'CoreFoundation':[], 'Foundation':[], 'objc':['_objc_msgSend'], 'System':['dyld_stub_binder']}
 for sym in subprocess.check_output(['nm','-u',obj],text=True).split():
  if sym.startswith('_objc_msgSend$'):continue
  if sym.startswith('_OBJC_'):
   name=sym.split('$')[-1].strip('_')
   lib='UIKit' if name.startswith('UI') else 'WebKit' if name.startswith('WK') else 'objc' if name=='NSObject' else 'Foundation'
  elif sym.startswith(('_objc','__objc')):lib='objc'
  elif sym.startswith('___CF') or sym=='___kCFBooleanTrue':lib='CoreFoundation'
  elif sym=='_UIApplicationMain':lib='UIKit'
  elif sym.startswith('_NS'):lib='Foundation'
  elif sym.startswith(('__Block','__NSConcrete','___stack','__dispatch','_dispatch')):lib='System'
  else:raise ValueError(sym)
  frameworks[lib].append(sym)
 stubs=[]
 for lib,names in frameworks.items():
  name={'objc':'/usr/lib/libobjc.A.dylib','System':'/usr/lib/libSystem.B.dylib'}.get(lib,f'/System/Library/Frameworks/{lib}.framework/{lib}')
  path=out/(lib+'.tbd')
  path.write_text("--- !tapi-tbd\ntbd-version: 4\ntargets: [ arm64-ios ]\ninstall-name: '"+name+"'\nexports:\n  - targets: [ arm64-ios ]\n    symbols: "+repr(sorted(set(names)))+"\n...\n")
  stubs.append(path)
 run('ld','-arch','arm64','-platform_version','ios','16.0','18.0','-o',app,obj,*stubs)
shutil.copytree('build/mobile',bundle/'site',dirs_exist_ok=True)
icon=Image.open('build/icon.png')
for sz,suffix in [(120,'@2x'),(180,'@3x')]:
 icon.resize((sz,sz),Image.Resampling.LANCZOS).save(bundle/('Icon60'+suffix+'.png'))
plist=dict(CFBundleDevelopmentRegion='zh_CN',CFBundleDisplayName='拾题复习助手',CFBundleName='Shiti',CFBundleIdentifier='cn.shitistudy.mobile',CFBundlePackageType='APPL',CFBundleExecutable='Shiti',CFBundleInfoDictionaryVersion='6.0',CFBundleVersion='1',CFBundleShortVersionString='1.0',CFBundleSupportedPlatforms=['iPhoneOS'],CFBundleIcons=dict(CFBundlePrimaryIcon=dict(CFBundleIconFiles=['Icon60'])),LSRequiresIPhoneOS=True,MinimumOSVersion='16.0',UIDeviceFamily=[1],UIRequiredDeviceCapabilities=['arm64'],UILaunchScreen={},UISupportedInterfaceOrientations=['UIInterfaceOrientationPortrait','UIInterfaceOrientationLandscapeLeft','UIInterfaceOrientationLandscapeRight'],NSCameraUsageDescription='拍摄需要导入的试卷',NSPhotoLibraryUsageDescription='选择需要导入的试卷',UIApplicationSceneManifest={'UIApplicationSupportsMultipleScenes':False,'UISceneConfigurations':{'UIWindowSceneSessionRoleApplication':[{'UISceneConfigurationName':'Study','UISceneDelegateClassName':'StudyScene'}]}})
(bundle/'Info.plist').write_bytes(plistlib.dumps(plist))
run('codesign','--force','--sign','-',bundle)
run('codesign','--verify','--strict',bundle)
with zipfile.ZipFile('../安装包/拾题复习助手-iPhone-待签名.ipa','w',compression=zipfile.ZIP_DEFLATED) as z:
 for p in bundle.rglob('*'):
  if p.is_file():z.write(p,p.relative_to(out))
