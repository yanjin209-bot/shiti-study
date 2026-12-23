#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
mkdir -p ../安装包
app="build/mac/拾题复习助手.app"
if [ -d build/mac/Electron.app ];then mv build/mac/Electron.app "$app";fi
for dir in "$app/Contents/Resources" build/win/resources; do
 rm -f "$dir/default_app.asar"
 mkdir -p "$dir/app"
 cp desktop/{package.json,main.cjs,preload.cjs} "$dir/app/"
 ditto build/site "$dir/app/site"
done
cp build/shiti.icns "$app/Contents/Resources/electron.icns"
cp build/mac/{LICENSE,LICENSES.chromium.html} "$app/Contents/Resources/"
plist="$app/Contents/Info.plist"
plutil -remove ElectronAsarIntegrity "$plist" 2>/dev/null || true
plutil -replace CFBundleIdentifier -string cn.shitistudy.desktop "$plist"
plutil -replace CFBundleName -string 拾题复习助手 "$plist"
plutil -replace CFBundleDisplayName -string 拾题复习助手 "$plist"
plutil -replace CFBundleShortVersionString -string 1.0.0 "$plist"
plutil -replace CFBundleVersion -string 1 "$plist"
codesign --force --deep --sign - "$app"
codesign --verify --deep --strict "$app"
node desktop/brand.mjs
python3 - <<'PY'
from pathlib import Path
base=Path("build/win")
with open('build/remove.nsh','w') as f:
 for p in sorted(base.rglob('*'),key=lambda x:-len(x.parts)):
  print(('RMDir' if p.is_dir() else 'Delete')+' "$INSTDIR\\'+str(p.relative_to(base)).replace('/','\\')+'"',file=f)
PY
export NSISDIR="${NSISDIR:-$PWD/tools/nsis}"
"$NSISDIR/mac/makensis" -V2 desktop/installer.nsi
