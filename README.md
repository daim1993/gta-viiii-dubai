# GTAD VII

Unofficial fan prototype: a top-down open-world driving and action game set in a desert city at golden hour. It runs in the browser and on Android.

Not affiliated with or endorsed by Rockstar Games or Take-Two Interactive. The code, city and characters are original, and no assets from their games are used.

![A toll gate on the main highway](screenshot.png)

## Play

- **Browser:** open `index.html` in Chrome or Edge with hardware acceleration on. There is no build step.
- **Android 7 or newer:** install `GTAD-VII.apk`. The apk is still the previous version, without the hills, out-of-town areas and new rain.

Controls and credits are in [README.txt](README.txt).

## Deploy on Render

`render.yaml` describes a static site. In Render, choose **New > Blueprint** and pick this repository. Every push to `main` redeploys it.

## Build

- **Map:** `tools/mkmap.py --core downtown_raw.json` generates `src/map.js` from an OpenStreetMap export, with a hand-traced city around it.
- **Android:** `KEYSTORE_PASS=... sh android/build.sh`. The signing key `android/lowsun.keystore` is not in this repository. Updates only install over the old app when signed with the same key.

## Map data

Streets, buildings, water and parks of Downtown Dubai, Business Bay and the Dubai Canal are from [OpenStreetMap](https://www.openstreetmap.org/copyright), © OpenStreetMap contributors. `src/map.js` is made available under the [Open Database License](https://opendatacommons.org/licenses/odbl/).

## Textures, sounds and font

Photo textures: Poly Haven (CC0). Recorded sounds: Kenney and OpenGameArt authors (CC0). Font: Archivo (SIL Open Font License).
