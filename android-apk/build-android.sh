#!/usr/bin/env bash
set -e
npm install
npx cap add android || true
npx cap sync android
cd android
./gradlew assembleDebug
echo "APK built at: android/app/build/outputs/apk/debug/app-debug.apk"
