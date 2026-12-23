# atc for Android

A remake of **atc**, the *Air Traffic Controller* game by Ed James (UC Berkeley, 1987) from the BSD games collection. You control a square of airspace: planes appear at the edge and at airports, and you must guide each one to its destination. That is an exit at altitude 9, or an airport at altitude 0 flying in the runway's direction. The game ends at the first collision or mistake. Your score is the number of planes you brought home.

The game is a single `index.html`. It plays in any browser and is wrapped as an Android app.

| | |
|---|---|
| Name | atc |
| Package | `nl.vogel.atc` |
| Version | 1.1 (versionCode 2) |
| Android | minSdk 21 (Android 5.0), targetSdk 34 (Android 14) |
| Screens | phone and tablet, portrait and landscape |
| Permissions | `VIBRATE` only; no internet |

## Version history

- **1.1:** The plane list no longer clips its two-line rows in landscape on a phone.
- **1.0:** first version.

## Screenshots

<table><tr><td align="center" valign="top"><img src="docs/screenshots/atc-default.png" width="240" alt="The original BSD airspace"><br><sub>The original BSD airspace</sub></td><td align="center" valign="top"><img src="docs/screenshots/atc-easy.png" width="240" alt="Easy, amber theme"><br><sub>Easy, amber theme</sub></td><td align="center" valign="top"><img src="docs/screenshots/atc-conflict.png" width="240" alt="Conflict alert on Crossfire"><br><sub>Conflict alert on Crossfire</sub></td></tr></table>

<table><tr><td align="center" valign="top"><img src="docs/screenshots/atc-start.png" width="240" alt="Choosing an airspace"><br><sub>Choosing an airspace</sub></td></tr></table>

<table><tr><td align="center" valign="top"><img src="docs/screenshots/atc-landscape.png" width="600" alt="Default in landscape"><br><sub>Default in landscape</sub></td></tr></table>

## The game

**Rules, as in BSD atc:**

- **Planes:** capitals are jets and move every update; lower-case planes are props and move every other update.
- **Altitude:** planes fly at altitude 0–9 and change it one step per move.
- **Turning:** a plane turns at most 90° per move, so a U-turn takes two moves. It can also circle.
- **Delayed orders:** a turn or circle can wait until the plane reaches a beacon.
- **Take-off:** a plane at an airport stays on the ground until you give it an altitude, then takes off in the runway's direction.
- **Collisions:** two planes within one square of each other at the same altitude collide.
- **Other mistakes:** reaching altitude 0 away from the right airport, landing the wrong way, leaving the edge anywhere but at the destination exit at altitude 9, and running out of fuel.
- **Traffic:** new planes arrive at a fixed interval per airspace.

**Airspaces:**

- **Default:** the original BSD map (30 × 21, two airports, two beacons, eight exits, a new plane every 5 updates). Best in landscape on a phone.
- **Easy:** new, 15 × 15, one airport and one beacon, a new plane every 8 updates.
- **Crossfire:** new, 26 × 20, two airports facing each other and three beacons, a new plane every 4 updates on a faster clock.

**Fuel** is three times the width plus height of the airspace, in moves. The original also has fuel, but I could not check its exact amount.

**For the phone:**

- Tap a plane on the radar or in the list, then use the compass (eight headings, with the dot to keep course), the altitude buttons 0–9, *Circle left/right*, and *At beacon* (tap a beacon first, then a turn or circle).
- The list shows each plane's destination, heading, pending orders, type and fuel.
- The selected plane's destination is outlined on the radar, and a dashed line leads to the beacon of a delayed order.
- Planes at risk blink, with a conflict alert.
- The clock can be paused at any time; you can still give orders while paused. There are four speeds: *Relaxed*, *Normal* (as the original), *Fast* and *Turn-based*. In turn-based mode the clock only moves when you tap *Next ▸*.
- Themes (green, amber, white, C64), scanlines, sound, vibration and a best-10 list per airspace.
- The game saves after every update and every order. It resumes paused, and pauses itself when the app goes to the background.

**Keyboard:** the original commands work on a tablet or computer. Type them and press Enter:

| Command | Meaning |
|---|---|
| `a a 5` | plane a to altitude 5 |
| `b a c2`, `b a d2` | climb or descend 2 |
| `c t e` | turn to heading e |
| `c t l`, `c t r` | turn 45° left or right |
| `c t L`, `c t R` | turn 90° left or right |
| `d c l` | circle left |
| `… a b1` | wait for beacon 1 (`@ b1` also works) |

The headings w e d c x z a q lie around s. Space pauses or resumes.

## How the app works

- **One activity:** `MainActivity` holds a full-screen `WebView` that loads `file:///android_asset/index.html`, fully offline.
- **WebView settings:** JavaScript and DOM storage are on (key `atc.v1`), `textZoom` is 100 and zooming is off.
- **Back button:** the page recognises `file:`, so `canGoBack()` → `goBack()` closes an open panel. With nothing left to go back to, the app exits.
- **Pausing:** `onPause` and `onResume` pause and resume the WebView and its JavaScript timers.
- **Rotation:** rotation and other configuration changes are handled through `configChanges`, so the page never reloads.
- **Look:** window, status bar and navigation bar are `#04100a`, with no white flash on start. Nothing is drawn behind the system bars or a camera cutout.
- **Icon:** an adaptive icon of a radar screen, plus PNGs for Android 5 to 7.

## Project layout

```
AndroidManifest.xml
assets/index.html                  the game
src/nl/vogel/atc/MainActivity.java
res/values*/                       theme and colours (v21, v27, v28)
res/drawable/                      adaptive icon background and foreground
res/mipmap-anydpi-v26/             adaptive icon
res/mipmap-*dpi/                   PNG icons for older Android versions
build.sh                           build script, no Gradle
zipalign.py                        minimal zipalign
atc-release.jks                    signing key (PKCS12, alias "atc")
keystore-password.txt              password for the key
test/rules.js                      20 rule tests on exact situations
test/fuzz.js                       random taps on every control for thousands of steps
test/autopilot.js                  a simple autopilot plays each airspace
test/shots.js                      screenshots, back button and resume check
test/screenshots.js                makes the README screenshots
docs/screenshots/                  the README screenshots
```

## Building

No Android Studio or Gradle needed. `build.sh` expects in `~/tools` (or in `$TOOLS`):

- `aapt/package/bin/x64/linux/aapt2`
- `android.jar` (API 34)
- `dx.jar`
- `apksigner.jar`

Then:

```sh
./build.sh
```

The result is `atc.apk`, signed with v1, v2 and v3 signatures.

### Making a new version

1. Change `assets/index.html`.
2. In `AndroidManifest.xml`, raise `android:versionCode` and `android:versionName`.
3. Build with the **same** `atc-release.jks`.

Only then does Android install the update over the old app, keeping scores and the running game.

Certificate SHA-256: `35bbf594303d1835bcc23e4e2d31f49ca1e3d4a1711666a082bb4a1d9f396c8b`

> **Warning:** `atc-release.jks` and `keystore-password.txt` do **not** belong in a public GitHub repository. Anyone who has both can build an app that poses as your atc and installs over it. Keep them separately, with a backup. Put them in `.gitignore` if you publish the rest of the project.

## Testing

```sh
NODE_PATH=$(npm root -g) node test/rules.js
NODE_PATH=$(npm root -g) node test/fuzz.js 12000
node test/autopilot.js assets/index.html 300
NODE_PATH=$(npm root -g) node test/shots.js
NODE_PATH=$(npm root -g) node test/screenshots.js     # remakes docs/screenshots/
```

`rules.js`, `fuzz.js` and `shots.js` use Playwright with Chromium and open the game via `file://`, as the app does. `autopilot.js` runs in plain Node on the rules taken straight from `index.html`.

## Credits

Based on atc by Ed James, from the BSD games collection. The *Default* airspace follows the original game file. This is a non-commercial hobby remake.
