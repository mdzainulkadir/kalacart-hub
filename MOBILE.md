# Producing an Android APK / PWA Wrapper for KalaCart

KalaCart is fully configured as an installable Progressive Web App (PWA) with a web app manifest (`/manifest.json`), theme color `#C1622F`, standalone display mode, and high-resolution icons (`192x192` and `512x512`).

You can easily wrap the deployed KalaCart web app into a native Android APK using either of the following two methods:

---

## Method 1: PWABuilder (Easiest — No Local Android Studio Required)

1. Deploy your KalaCart app to production (e.g. Vercel, Netlify, Cloudflare Pages, or Lovable).
2. Go to [PWABuilder](https://www.pwabuilder.com/).
3. Enter your live production URL and click **Start**.
4. PWABuilder will analyze your PWA manifest, service workers, and security headers.
5. Click **Generate** under the **Android** section.
6. Download the generated ZIP package. It contains a ready-to-sign Android Studio project and a pre-compiled `.apk` / `.aab` file for Google Play Store submission.

---

## Method 2: Capacitor (Local Development & Custom Native Features)

If you want to build locally using Capacitor:

1. Install Capacitor dependencies in your project:
   ```bash
   npm install @capacitor/core @capacitor/cli
   npx cap init KalaCart com.kalacart.app --web-dir .output/public
   ```
2. Add the Android platform:
   ```bash
   npm install @capacitor/android
   npx cap add android
   ```
3. Build your web app for production:
   ```bash
   npm run build
   ```
4. Sync the build to the native Android project:
   ```bash
   npx cap sync android
   ```
5. Open Android Studio to build and export the APK:
   ```bash
   npx cap open android
   ```
6. In Android Studio, go to **Build > Build Bundle(s) / APK(s) > Build APK(s)** to generate your debug/release APK.
