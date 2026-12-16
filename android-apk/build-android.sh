#!/usr/bin/env bash
set -euo pipefail

cd -- "$(dirname -- "${BASH_SOURCE[0]}")"
npm install
npm --prefix .. run build:web -- android
if [[ ! -d android ]]; then
  npx cap add android
fi
npx cap sync android

(
  cd android
  bash ./gradlew assembleDebug
)

apk=android/app/build/outputs/apk/debug/app-debug.apk
if [[ ! -s "$apk" ]]; then
  printf 'Missing or empty APK: %s\n' "$apk" >&2
  exit 1
fi
printf 'APK built at: %s\n' "$apk"
