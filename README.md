# 拾题复习助手

把历年试卷按题型和考点放在一起练。比如三份试卷都考了「恰当方程」，可以集中做完这几道真题，接着练 3～5 道变式，最后对照答案、记录错因并复盘。

[下载安装包](https://github.com/yanjin209-bot/shiti-study/releases/latest) · [安装说明](docs/安装说明.txt) · [网页版使用说明](web/README.md) · [客户端构建](clients/README.md)

![训练总览，展示示例课程的闯关计划、学习进度和高频考点](docs/overview.jpg)

## 下载 v1.0.0

| 平台 | 文件 | 说明 |
| --- | --- | --- |
| Windows x64 | [安装程序](https://github.com/yanjin209-bot/shiti-study/releases/download/v1.0.0/ShitiStudy-1.0.0-Windows-x64.exe) | 安装到当前账户，未做发布者签名 |
| macOS · Apple 芯片 | [DMG](https://github.com/yanjin209-bot/shiti-study/releases/download/v1.0.0/ShitiStudy-1.0.0-macOS-arm64.dmg) | 拖到「应用程序」，本地签名，未公证 |
| Android | [APK](https://github.com/yanjin209-bot/shiti-study/releases/download/v1.0.0/ShitiStudy-1.0.0-Android.apk) | Android 8 及以上，需要较新的系统 WebView |
| iPhone · 实验版 | [Xcode 工程](https://github.com/yanjin209-bot/shiti-study/releases/download/v1.0.0/ShitiStudy-1.0.0-iOS-Xcode.zip) · [待签名 IPA](https://github.com/yanjin209-bot/shiti-study/releases/download/v1.0.0/ShitiStudy-1.0.0-iOS-unsigned.ipa) | iOS 16 及以上，需要自行完成 Apple 开发者签名和设备授权 |

Mac 版做过启动与文件读取测试。Windows、Android、iPhone 尚未在对应设备上完整验证。AI 调用流程使用模拟响应验证。

## 从一份卷子开始

1. **体验示例课**。打开「概率论与数理统计」，可以离线完成一关，熟悉计时、短休和复盘。
2. **导入试卷**。在模型设置中填写自己的 DeepSeek API Key。选择一门课，导入 Word、PDF、图片或文本，也可以粘贴题目。含复杂公式的 Word 建议先导出为 PDF。
3. **检查识别结果**。核对题号、公式和选项，修正存疑题目。相同题型下的同名考点归到同一关。
4. **训练与复盘**。先做历年真题，再做变式。可以回看上一题，自由切换关卡，或从已通关关卡直接查看历史记录。
5. **查漏补缺**。打开思维导图，筛选「两卷及以上」或「未通关」。点开考点可以查看解法、原题和训练记录。

<details>
<summary>查看思维导图和手机界面</summary>

![示例课程思维导图](docs/map.jpg)

<img alt="手机上的训练总览" src="docs/mobile.png" width="320">

</details>

## 本地运行网页

使用 Node.js 22 或更新版本、pnpm 和 Python 3。在项目根目录执行以下命令。

```sh
cd web
pnpm install --frozen-lockfile
pnpm run build
pnpm test
pnpm start
```

打开 [本地复习助手](http://127.0.0.1:4177/)。原网页版的本地 OCR 依赖 macOS 的 Vision 和 PDFKit，Word 转换和 PDF 原页处理还需 LibreOffice 和 Poppler。独立客户端内置文件读取功能，无需电脑启动网页服务。

## 数据与隐私

- 各设备分开保存在本机，不自动同步。仓库和安装包不附带个人试卷、学习记录或 API Key。
- API Key 存在本机应用数据中。请勿共享配置文件、应用数据目录或含密钥的截图。
- 分析试卷、复核和生成变式需要联网。相关题目文字和启用原页核对时的页面图像会发送给 DeepSeek，可能产生费用。请先移除个人信息，并对照原卷检查生成内容。

## 源码目录

| 路径 | 内容 |
| --- | --- |
| `web/src` | React 页面、训练流程、思维导图、示例课程 |
| `web` | 本地服务、DeepSeek 请求、题目复核、文档提取与测试 |
| `clients/shared` | 客户端存储、文件预览、原生接口 |
| `clients/desktop` | Electron 主进程、预加载脚本、NSIS 与 Mac 打包脚本 |
| `clients/android` | Android WebView 客户端和 APK 构建脚本 |
| `clients/ios` | WKWebView 客户端、IPA 和 Xcode 工程生成脚本 |

Word 公式解析器沿用上游许可，见 [许可证](web/vendor/mtef/LICENSE) 和 [来源与修改说明](web/vendor/mtef/NOTICE)。
