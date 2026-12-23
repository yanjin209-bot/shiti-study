#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
mkdir -p ../安装包
export JAVA_HOME="${JAVA_HOME:-$PWD/tools/jdk/Contents/Home}"
if [[ -n "${ANDROID_HOME:-}" ]]; then
 export PATH="$JAVA_HOME/bin:$ANDROID_HOME/build-tools/35.0.0:$PATH"
 jar="$ANDROID_HOME/platforms/android-35/android.jar"
else
 export PATH="$JAVA_HOME/bin:$PWD/tools/android-15:$PATH"
 jar="$PWD/tools/android-35/android.jar"
fi
mkdir -p build/droid/{classes,dex,res/drawable-nodpi}
d=build/droid
cp build/android.png "$d/res/drawable-nodpi/icon.png"
aapt package -f -M android/AndroidManifest.xml -A build/mobile -S "$d/res" -I "$jar" -F "$d/base.apk"
javac --release 8 -classpath "$jar" -encoding UTF-8 -d "$d/classes" android/StudyActivity.java
d8 --min-api 26 --lib "$jar" --output "$d/dex" "$d"/classes/cn/shitistudy/mobile/*.class
(cd "$d/dex";aapt add ../base.apk classes.dex)
zipalign -f 4 "$d/base.apk" "$d/ready.apk"
sign="$HOME/Library/Application Support/ShitiAppBuilder"
mkdir -p -m 700 "$sign"
umask 077
if [[ ! -f "$sign/upload.jks" ]];then
 openssl rand -hex 32 > "$sign/secret"
 keytool -genkeypair -keystore "$sign/upload.jks" -storepass:file "$sign/secret" -keypass:file "$sign/secret" -alias app -dname "CN=Shiti Study" -keyalg RSA -keysize 3072 -validity 10000
fi
out="../安装包/拾题复习助手-Android.apk"
apksigner sign --v4-signing-enabled false --ks "$sign/upload.jks" --ks-pass "file:$sign/secret" --out "$out" "$d/ready.apk"
chmod 644 "$out"
apksigner verify --verbose "$out" |head
aapt dump badging "$out" |head
