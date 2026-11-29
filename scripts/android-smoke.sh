#!/usr/bin/env bash
# Emulatorda: APK quraşdır, aç, crash varsa logcat-dan çıxar, sonra Maestro.
set -u
APK=android/app/build/outputs/apk/release/app-release.apk
adb install -r "$APK"
adb logcat -c
adb logcat -v time > logcat.txt 2>&1 &
LOGPID=$!
adb shell monkey -p az.vitrin.app -c android.intent.category.LAUNCHER 1
sleep 30
if adb shell pidof az.vitrin.app >/dev/null; then echo "APP RUNNING"; else echo "APP NOT RUNNING (crash?)"; fi
adb exec-out screencap -p > launch.png || true
grep -n -E "FATAL EXCEPTION|AndroidRuntime|ReactNativeJS|SoLoader|Unhandled|Invariant" logcat.txt | head -300 > crash.txt || true
echo "===== crash.txt ====="; cat crash.txt
TAGS="${1:-}"
set +e
if [ -n "$TAGS" ]; then
  maestro test .maestro/ --include-tags "$TAGS" --format junit --output maestro-report.xml --test-output-dir maestro-out
else
  maestro test .maestro/ --format junit --output maestro-report.xml --test-output-dir maestro-out
fi
RC=$?
# Uğursuz olanda: ekrandakı testID-lərin siyahısı (yalnız resource-id, mətn yox) — loga
if [ $RC -ne 0 ]; then
  adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1 && adb pull /sdcard/ui.xml ui.xml >/dev/null 2>&1
  echo "===== ekrandakı testID-lər ====="; grep -o 'resource-id="[^"]*"' ui.xml | sort -u | head -80 || true
fi
kill $LOGPID 2>/dev/null
grep -n -E "FATAL EXCEPTION|AndroidRuntime|ReactNativeJS" logcat.txt | head -300 > crash-after-e2e.txt || true
exit $RC
