# GTAD VII

Unofficial fan prototype: a top-down open-world driving and action game set in Dubai at golden hour. It runs in the browser and on Android.

Not affiliated with or endorsed by Rockstar Games or Take-Two Interactive. The code, city and characters are original, and no assets from their games are used.

![Menu](screenshot.png)

## Play

- **Browser:** open `index.html` in Chrome or Edge with hardware acceleration on. There is no build step.
- **Android 7 or newer:** install `GTAD-VII.apk`.

Controls and credits are in [README.txt](README.txt).

## Deploy on Render

`render.yaml` describes a static site. In Render, choose **New > Blueprint** and pick this repository. Every push to `main` redeploys it.

## Build

- **Map:** `tools/mkmap.py` generates `src/map.js`.
- **Android:** `KEYSTORE_PASS=... sh android/build.sh`. The signing key `android/lowsun.keystore` is not in this repository. Updates only install over the old app when signed with the same key.
