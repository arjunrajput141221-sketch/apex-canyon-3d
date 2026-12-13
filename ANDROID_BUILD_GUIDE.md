# Apex Canyon 3D — Android APK & Play Store AAB Build Guide

This folder contains the complete native Android Studio + Capacitor project for **Apex Canyon 3D** (`com.apexcanyon.racing3d`), preserving all 20 racing levels, Never Ending Mode, Extreme Hard Mode, 3D graphics, wet-road rain weather, audio synthesis, leaderboard persistence, and multi-touch controls.

---

## Option 1: Build APK & Play Store AAB in Android Studio (Recommended)

1. Install **Android Studio** (includes JDK 17 and Android SDK 35).
2. Extract `Apex-Canyon-3D-Android-Project.zip` on your computer.
3. Open a terminal inside the extracted folder and run:
   ```bash
   npm install
   npm run android:sync
   ```
4. Open the `android/` folder inside **Android Studio** (`File -> Open -> select the android folder`) and wait for Gradle sync to finish.
5. **To build a quick installable APK for your phone:**
   - Top menu: **Build -> Build Bundle(s) / APK(s) -> Build APK(s)**
   - Output file: `android/app/build/outputs/apk/debug/app-debug.apk`
6. **To build a signed APK + Play Store AAB (`.aab`):**
   - Top menu: **Build -> Generate Signed Bundle / APK...**
   - Choose **Android App Bundle** (for Google Play Store) or **APK** (for direct install)
   - Click **Create new...** to generate your release keystore (`.jks`), save the password safely, and choose **release**
   - Output AAB: `android/app/build/outputs/bundle/release/app-release.aab`
   - Output APK: `android/app/build/outputs/apk/release/app-release.apk`

---

## Option 2: Build APK & AAB via Command Line (Gradle CLI)

From the root of the extracted project:

```bash
npm install
npm run build
npx cap sync android
cd android
```

- **Build Debug APK (install directly on phone):**
  - macOS/Linux: `./gradlew assembleDebug`
  - Windows: `gradlew.bat assembleDebug`
  - Output: `android/app/build/outputs/apk/debug/app-debug.apk`

- **Create a Release Signing Key (one-time for Play Store):**
  ```bash
  keytool -genkey -v -keystore android/release-key.jks -keyalg RSA -keysize 2048 -validity 10000 -alias apexkey
  ```
  Create `android/keystore.properties`:
  ```properties
  storeFile=release-key.jks
  storePassword=YOUR_STORE_PASSWORD
  keyAlias=apexkey
  keyPassword=YOUR_KEY_PASSWORD
  ```

- **Build Signed Release APK & Play Store AAB:**
  - macOS/Linux: `./gradlew assembleRelease bundleRelease`
  - Windows: `gradlew.bat assembleRelease bundleRelease`
  - Signed APK: `android/app/build/outputs/apk/release/app-release.apk`
  - Play Store AAB: `android/app/build/outputs/bundle/release/app-release.aab`

---

## Option 3: Build APK & AAB Online via GitHub Actions (No Android Studio Needed)

1. Create a free GitHub repository and push this extracted project folder (including `.github/workflows/build-android.yml`).
2. Open the **Actions** tab in GitHub and run **Build Android APK & AAB**.
3. Once finished, download **Apex-Canyon-3D-Android-Builds.zip** from the workflow Artifacts—it contains both `app-debug.apk`, release `.apk`, and `app-release.aab`.

---

## Installing APK on Android Phone

1. Copy `app-debug.apk` (or signed `app-release.apk`) to your Android phone.
2. Tap the APK file in your **Files** app and allow **"Install unknown apps"** when prompted.
3. For Google Play Store publishing, upload `app-release.aab` inside **Google Play Console -> Release -> Production / Closed Testing**.
