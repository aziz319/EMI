# EMI Payroll – Windows (.exe) & Android (.apk) Build Kit

This package wraps the complete EMI Employee Management & Salary Distribution System (`www/index.html`) for **Windows Desktop (.exe)** and **Android (.apk)**.

## Option 1: Build Both Automatically in the Cloud (Zero Local Setup)
1. Create a free GitHub repository and upload all files from this folder (including `.github/workflows/build-apps.yml`).
2. Open the **Actions** tab on GitHub and click **Build EMI Windows EXE & Android APK** → **Run workflow**.
3. In ~3 minutes, download both compiled binaries from the workflow's **Artifacts** section:
   - `EMI-Payroll-Windows-EXE` (`.exe` installer + portable `.exe`)
   - `EMI-Payroll-Android-APK` (`app-debug.apk`)

## Option 2: Build Windows `.exe` Locally
1. Install [Node.js 20 LTS](https://nodejs.org/).
2. Open the `windows-exe/` folder and double-click `build-windows.bat` (or run `npm install && npm run build:win`).
3. Find the `.exe` installer and portable `.exe` in `windows-exe/dist/`.

## Option 3: Build Android `.apk` Locally
1. Install Node.js 20, Java 17 (JDK), and Android Studio (Android SDK).
2. In `android-apk/`, run:
   ```bash
   npm install
   npx cap add android
   npx cap sync android
   cd android && ./gradlew assembleDebug
   ```
3. Install `android-apk/android/app/build/outputs/apk/debug/app-debug.apk` on your Android phone.
