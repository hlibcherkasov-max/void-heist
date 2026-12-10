# Void Heist

A 3D stealth heist on a floating vault where gravity flips every 40 seconds. Sneak past guards, steal the reality shard and escape before the void swallows everything, with Sable, Tamsin and Nill.

## Install on Android

1. On your phone, open **Releases** on this page (or go to `releases/latest/download/void-heist.apk` under this repository's address).
2. Download `void-heist.apk` and open it.
3. If your phone asks, allow your browser to install apps, then tap **Install**.
4. Open **Void Heist** from your home screen. Start with the tutorial.

New versions appear in Releases automatically a few minutes after each update. Installing a new one keeps your progress.

## How it's built

- `game/` is the game itself (HTML, JavaScript, art). It also runs as a web page.
- `www/` is the offline build that goes into the app: `python3 tools/build_www.py` makes it from `game/`.
- `android/` is the Android app (Capacitor). It shows `www/` full screen in landscape.
- `.github/workflows/android.yml` builds the APK on GitHub's servers after every change to `main`.
- `.github/workflows/web.yml` (optional) puts the web version on GitHub Pages.

The APK uses a fixed test signature (`android/app/voidheist-debug.keystore`, password `android`) so updates install over each other. That's fine for your own phone; publishing on Google Play would need a private release key.
