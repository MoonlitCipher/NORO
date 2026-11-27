# NORO — Android Application Build Guide

## 1. Application Identity
- **Product Name**: NORO
- **Application ID / Package**: `com.moonlitcipher.noro`
- **Framework**: Capacitor 8 + Android SDK 34
- **Architecture**: Single unified hybrid application for Customers and Delivery Partners.

---

## 2. Prerequisites
- **Node.js**: v20.x or higher
- **Java Development Kit (JDK)**: OpenJDK 21 or 17
- **Android SDK**: API Level 34 (Android 14) + Build Tools 34.0.0
- **Gradle**: 8.2+

---

## 3. Project Configuration

### `capacitor.config.json`
```json
{
  "appId": "com.moonlitcipher.noro",
  "appName": "NORO PDMS",
  "webDir": "dist"
}
```

### Android Manifest Permissions (`pdms-frontend/android/app/src/main/AndroidManifest.xml`)
The following hardware permissions are required for driver dispatch and real-time tracking:
```xml
<uses-permission android:name="android.permission.INTERNET" />
<uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
```

---

## 4. Build & Sync Workflow

### Step 1: Compile Web Assets
```bash
cd pdms-frontend
npm run build
```

### Step 2: Sync Assets with Capacitor
```bash
npx cap sync android
```

### Step 3: Compile Debug APK
```bash
cd android
./gradlew assembleDebug
```
The output APK is generated at:
`pdms-frontend/android/app/build/outputs/apk/debug/app-debug.apk`

---

## 5. Release Keystore Signing Workflow

### Generate Release Keystore
```bash
keytool -genkey -v -keystore noro-release-key.jks \
  -keyalg RSA -keysize 2048 -validity 10000 \
  -alias noro-key
```

### Build Signed Release Bundle (AAB / APK)
```bash
./gradlew bundleRelease
```
Sign and align using `jarsigner` and `zipalign` or configure `signingConfigs` in `build.gradle` using environment variables `KEYSTORE_PASSWORD`, `KEY_ALIAS`, and `KEY_PASSWORD`.
