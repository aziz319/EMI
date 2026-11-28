# EMI Payroll – Windows (.exe), Android (.apk) & iPhone (.ipa) Build Kit

## Cloud Build via GitHub Actions (No Mac or PC Needed)
1. Upload this folder to a free GitHub repository (or unzip inside GitHub Codespaces and push).
2. Open the **Actions** tab and run **Build EMI Windows EXE, Android APK & iPhone IPA**.
3. Download all three compiled binaries from **Artifacts**:
   - `EMI-Payroll-Windows-EXE` (`.exe` installer + portable `.exe`)
   - `EMI-Payroll-Android-APK` (`app-debug.apk`)
   - `EMI-Payroll-iPhone-IPA` (`EMI-Payroll-iOS-Unsigned.ipa`)

## Installing the iPhone `.ipa`
Because Apple requires code signing to install `.ipa` files on iOS:
- **Free sideloading**: Sign and install `EMI-Payroll-iOS-Unsigned.ipa` using **AltStore**, **Sideloadly**, or **SideStore** with your Apple ID.
- **Official distribution**: Open `ios-ipa/ios/App/App.xcworkspace` in Xcode with an Apple Developer account to export a signed `.ipa` for TestFlight or the App Store.
- **Zero-signing alternative**: Enable **GitHub Pages** on your repo (`www/` folder) and open the URL in iPhone Safari → **Share → Add to Home Screen** to run EMI full-screen like a native iOS app.
