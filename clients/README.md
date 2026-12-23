# 构建拾题客户端

独立客户端复用 `../web/src` 的课程、计时、闯关、复盘、导图与 `../web/questions.js` 的识别逻辑。入口为 `shared/entry.jsx`。安装包无需另行启动 Node 服务。

## 准备

以下命令从项目根目录运行。打包脚本面向 macOS。需要 Node.js 22+、pnpm、Python 3、Pillow、macOS 命令行工具。使用虚拟环境安装 Pillow。平台运行时、SDK 和签名材料不纳入仓库。

```sh
(cd web && pnpm install --frozen-lockfile)
cd clients
pnpm install --frozen-lockfile
mkdir -p ../安装包
node build.mjs
python3 icon.py
```

后续命令均在 `clients` 下执行。生成的网页资源位于 `build/site`。

## Windows 和 macOS

将 Electron 44.7.0 的 darwin-arm64 包解到 `build/mac`，45.8.2 的 win32-x64 包解到 `build/win`。确认存在 `build/mac/Electron.app` 和 `build/win/electron.exe`。将带有 `mac/makensis` 的 NSIS 放到 `tools/nsis`，或设置 `NSISDIR`。脚本会修改解包副本，请勿指向现有应用安装目录。

```sh
bash desktop/package.sh
mkdir -p build/dmg
ditto build/mac/拾题复习助手.app build/dmg/拾题复习助手.app
ln -s /Applications build/dmg/Applications
hdiutil create -volname 拾题复习助手 -srcfolder build/dmg -format UDZO -fs HFS+ ../安装包/拾题复习助手-Mac-Apple芯片.dmg
```

## Android 和 iPhone

先制作共享资源。

```sh
ditto build/site build/mobile
cat shared/mobile.css >> build/mobile/main.css
```

- **安卓**。设置 `JAVA_HOME` 指向 JDK 17，`ANDROID_HOME` 指向装有 Android 35 平台与 Build Tools 35.0.0 的 SDK。执行 `bash android/package.sh`。第一次会在本机应用支持目录的 ShitiAppBuilder 下生成专用签名材料。请私下备份，后续更新需使用同一签名。
- **iPhone**。优先使用完整的 Xcode 和 iPhoneOS SDK。执行 `python3 ios/package.py` 和 `python3 ios/project.py`，用 Xcode 打开 `build/Xcode/Shiti/Shiti.xcodeproj`，选择自己的签名团队及唯一的 Bundle ID 后在设备上运行。缺少 iPhoneOS SDK 时的命令行兼容路径仅用于实验，不能替代 Xcode 真机构建验证。
- 同时具有上述工具时，可从 `build/site` 直接运行 `bash mobile.sh`，再执行 `python3 ios/project.py`。

## 验证

安装 Google Chrome 后，运行 `node test.cjs` 和 `node verify-app.cjs`。这些脚本在隔离的浏览器环境中执行，使用示例题、合成文件与模拟网络响应，后者还需要桌面资源目录。使用 `node test-desktop.cjs` 可打开 Mac 测试窗口。完成全部平台打包后运行 `python3 check.py` 进行文件清单检查并生成 SHA256.txt。发布时如果更改附件文件名，需要按发布文件名重新生成校验清单。
