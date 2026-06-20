# Cat Finder — Android (Capacitor) build

This project is a Vite + React SPA. To produce an Android APK:

## 1. Install dependencies

```bash
npm install
```

## 2. Build the web assets

```bash
npm run build
```

This outputs the static SPA into `./dist` (index.html + assets), which is what
Capacitor packages into the APK.

## 3. Add the Android platform (first time only)

You need a working Android SDK + Android Studio + JDK 17 installed.

```bash
npx cap add android
```

This creates an `./android` folder containing a native Gradle project.

## 4. Sync web assets into the Android project

Run this every time you rebuild the web app:

```bash
npx cap sync android
```

Or use the combined script:

```bash
npm run cap:sync
```

## 5. Open in Android Studio and build the APK

```bash
npx cap open android
```

In Android Studio: **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
The signed/debug APK is written to
`android/app/build/outputs/apk/debug/app-debug.apk`.

For a release/signed APK use **Build → Generate Signed Bundle / APK** and
follow the keystore prompts.

## Notes

- Routing uses hash history (`/#/levels`, `/#/play/1`) so deep links work
  inside the Android WebView (file://) without any server.
- All game state is stored in `localStorage` — fully offline.
- App ID: `app.lovable.catfinder` (edit in `capacitor.config.ts`).
