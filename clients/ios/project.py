from pathlib import Path
import shutil,plistlib,zipfile
src=Path('build/apple/Payload/Shiti.app')
target=Path('build/Xcode/Shiti')
project=target/'Shiti.xcodeproj'
project.mkdir(parents=True,exist_ok=True)
for f in ('Info.plist','Icon60@2x.png','Icon60@3x.png'):
 shutil.copy2(src/f,target/f)
shutil.copytree(src/'site',target/'site',dirs_exist_ok=True)
shutil.copy2('ios/main.m',target/'main.m')
info=plistlib.loads((target/'Info.plist').read_bytes())
info['CFBundleIdentifier']='$(PRODUCT_BUNDLE_IDENTIFIER)'
info['CFBundleExecutable']='$(EXECUTABLE_NAME)'
del info['CFBundleSupportedPlatforms']
(target/'Info.plist').write_bytes(plistlib.dumps(info))
objs={}
def ref(n):return '%024X'%n
def put(n,kind,**kwargs):
 objs[ref(n)]={'isa':kind,**kwargs}
 return ref(n)
def files(n,name,typ):
 f=put(n,'PBXFileReference',lastKnownFileType=typ,path=name,sourceTree='<group>')
 return put(n+10,'PBXBuildFile',fileRef=f)
main=files(1,'main.m','sourcecode.c.objc')
assets=[files(2,'site','folder'),files(3,'Icon60@2x.png','image.png'),files(4,'Icon60@3x.png','image.png')]
plist=put(5,'PBXFileReference',lastKnownFileType='text.plist.xml',path='Info.plist',sourceTree='<group>')
app=put(6,'PBXFileReference',explicitFileType='wrapper.application',path='Shiti.app',sourceTree='BUILT_PRODUCTS_DIR')
group=put(7,'PBXGroup',children=[ref(i) for i in range(1,7)],sourceTree='<group>')
def config(n,setting):
 return put(n,'XCConfigurationList',defaultConfigurationIsVisible=0,defaultConfigurationName='Release',buildConfigurations=[put(n+i,'XCBuildConfiguration',name=mode,buildSettings=setting) for i,mode in [(1,'Debug'),(2,'Release')]])
common=config(20,dict(SDKROOT='iphoneos',IPHONEOS_DEPLOYMENT_TARGET='16.0',CLANG_ENABLE_MODULES='YES',CLANG_ENABLE_OBJC_ARC='YES'))
prefs=config(30,dict(INFOPLIST_FILE='Info.plist',PRODUCT_NAME='Shiti',CODE_SIGN_STYLE='Automatic',PRODUCT_BUNDLE_IDENTIFIER='cn.shitistudy.mobile',TARGETED_DEVICE_FAMILY='1',OTHER_LDFLAGS=['-framework','UIKit','-framework','WebKit','-framework','Foundation']))
def phase(n,k,ls):
 return put(n,'PBX'+k+'BuildPhase',files=ls,buildActionMask=2147483647,runOnlyForDeploymentPostprocessing=0)
a=put(41,'PBXNativeTarget',name='Shiti',productName='Shiti',productReference=app,productType='com.apple.product-type.application',buildConfigurationList=prefs,buildPhases=[phase(45,'Sources',[main]),phase(46,'Frameworks',[]),phase(47,'Resources',assets)],buildRules=[],dependencies=[])
root=put(50,'PBXProject',buildConfigurationList=common,compatibilityVersion='Xcode 14.0',developmentRegion='zh-Hans',knownRegions=['zh-Hans','en'],mainGroup=group,projectDirPath='',projectRoot='',targets=[a])
(project/'project.pbxproj').write_bytes(plistlib.dumps(dict(archiveVersion=1,classes={},objectVersion=56,objects=objs,rootObject=root)))
with zipfile.ZipFile('../安装包/iPhone-Xcode工程.zip','w',compression=zipfile.ZIP_DEFLATED) as z:
 for p in target.rglob('*'):
  if p.is_file():z.write(p,p.relative_to(target.parent))
