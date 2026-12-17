#!/usr/bin/env bash
set -euo pipefail

adb install native-artifacts/app-debug.apk
adb shell mkdir -p /sdcard/Download
adb shell cmd connectivity airplane-mode enable
adb shell svc wifi disable
adb shell svc data disable
adb shell am start -W -n af.emi.payroll/.MainActivity
for ((attempt = 0; attempt < 30; attempt++)); do
  if adb shell cat /proc/net/unix | grep 'webview_devtools_remote' > /dev/null; then
    break
  fi
  sleep 1
done
node scripts/test-native.cjs android
