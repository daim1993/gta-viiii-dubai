#!/bin/sh
# Rebuilds GTAD-VII.apk on Ubuntu 24.04. Needs: apt install default-jdk aapt apksigner zipalign dalvik-exchange android-sdk-platform-23
set -e
KP=${KEYSTORE_PASS:?set KEYSTORE_PASS to the keystore password}
cd "$(dirname "$0")"; G=${GAME:-..}; J=/usr/lib/android-sdk/platforms/android-23/android.jar
rm -rf out; mkdir -p out/classes out/assets
cp -r "$G/index.html" "$G/src" "$G/vendor" "$G/fonts" out/assets/
javac -nowarn -source 8 -target 8 -bootclasspath $J -d out/classes src/com/lowsun/game/MainActivity.java
dalvik-exchange --dex --min-sdk-version=24 --output=out/classes.dex out/classes
aapt package -f -M AndroidManifest.xml -S res -A out/assets -I $J -F out/a.apk
(cd out && aapt add a.apk classes.dex >/dev/null)
zipalign -f -p 4 out/a.apk out/b.apk
[ -f lowsun.keystore ] || keytool -genkeypair -keystore lowsun.keystore -storepass "$KP" -keypass "$KP" -alias lowsun -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Low Sun"
apksigner sign --ks lowsun.keystore --ks-pass "pass:$KP" --out GTAD-VII.apk out/b.apk
rm -rf out GTAD-VII.apk.idsig
