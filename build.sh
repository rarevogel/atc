#!/bin/sh
# Builds atc without Gradle: aapt2 -> javac -> dx -> zip -> zipalign -> apksigner
set -e
cd "$(dirname "$0")"
T=${TOOLS:-$HOME/tools}
AAPT2=$T/aapt/package/bin/x64/linux/aapt2
JAR=$T/android.jar            # android-34
B=build
rm -rf $B && mkdir -p $B/res $B/classes $B/apk $B/gen

$AAPT2 compile --dir res -o $B/res/res.zip
$AAPT2 link -o $B/apk/base.apk -I $JAR --manifest AndroidManifest.xml \
    -A assets --java $B/gen $B/res/res.zip --auto-add-overlay \
    -0 html

javac -nowarn -encoding UTF-8 --release 8 -classpath $JAR -d $B/classes \
    $(find src $B/gen -name '*.java') 2>&1 | grep -v -E '_JAVA_OPTIONS|JAVA_TOOL_OPTIONS' || true
test -f $B/classes/nl/vogel/atc/MainActivity.class

java -jar $T/dx.jar --dex --min-sdk-version=21 --output=$B/apk/classes.dex $B/classes 2>&1 \
    | grep -v -E '_JAVA_OPTIONS|JAVA_TOOL_OPTIONS' || true
(cd $B/apk && cp base.apk raw.apk && zip -q -0 raw.apk classes.dex)
python3 zipalign.py $B/apk/raw.apk $B/apk/unsigned.apk

KS=${KEYSTORE:-atc-release.jks}
PW=${KEYPASS:-$(cat keystore-password.txt)}
java -jar $T/apksigner.jar sign --ks "$KS" --ks-key-alias atc --ks-pass pass:$PW --key-pass pass:$PW \
    --min-sdk-version 21 --v4-signing-enabled false --out atc.apk $B/apk/unsigned.apk 2>&1 \
    | grep -v -E '_JAVA_OPTIONS|JAVA_TOOL_OPTIONS' || true
java -jar $T/apksigner.jar verify -v atc.apk 2>&1 | grep -v -E '_JAVA_OPTIONS|JAVA_TOOL_OPTIONS' | head -5
ls -l atc.apk
