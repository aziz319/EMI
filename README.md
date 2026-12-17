# EMI Payroll – Windows (.exe), Android (.apk) & iPhone (.ipa) Build Kit

## GitHub Actions builds

The build workflow runs on pull requests targeting `main` and on pushes to `main`. You can also start it from the **Actions** tab. Open the completed run and download the artifacts:

| Artifact | Contents |
| --- | --- |
| `EMI-Payroll-Windows-EXE` | x64 Windows installer and portable executable |
| `EMI-Payroll-Android-APK` | `app-debug.apk`, a debug-signed APK for testing |
| `EMI-Payroll-iPhone-IPA` | `EMI-Payroll-iOS-Unsigned.ipa`, a device build that requires signing before installation |

## Local builds and distribution

Install Node.js 20 and run `npm install` in the repository root before your first local build. The platform commands generate their `www/` folders from the shared `www/index.html`, with bundled Tailwind CSS, Lucide icons, Chart.js, and Vazirmatn fonts. Edit the shared source to update all three apps. An internet connection is required to install build dependencies.

- **Windows:** Install Node.js 20, then run `windows-exe\build-windows.bat`. The executables are written to `windows-exe\dist`.
- **Android:** With Node.js 20, Java 17, and the Android SDK installed, run `bash android-apk/build-android.sh`. Use a release signing key and a release build for distribution. Android updates require the same signing key as the installed app.
- **iOS:** On a Mac with Xcode, CocoaPods, and Node.js 20, go to `ios-ipa`, run `npm install` and `npm run init:ios`, then open the generated `ios/App/App.xcworkspace`. Add `ios-ipa/PrivacyInfo.xcprivacy` to the App target’s resources for a local distribution build. Configure signing in Xcode to run on a device or export for TestFlight or the App Store. The unsigned CI artifact requires compatible signing and provisioning before sideloading.

The installed apps load their UI and demo data offline. On Android and iOS, CSV and JSON exports open the device's share sheet so you can save a copy or choose another app. Browser-based smoke tests cover offline sign-in, employee lists, charts, reports, fonts and icons, theme persistence, and desktop CSV download. To run them locally, run `npm run build:web`, `npx playwright install chromium webkit`, and `npm run test:offline`.

To use EMI in Safari with bundled assets, publish the contents of `dist/web/` (generated with `npm run build:web`) with a [custom GitHub Pages workflow](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site#publishing-with-a-custom-github-actions-workflow), then open the deployed URL and select **Share → Add to Home Screen**.
