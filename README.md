# Flight Simulator: stage 1 (globe and Cessna 172)

## Play in your browser

https://itssethyyt1.github.io/Flightsim/ (works once GitHub Pages is switched on: **Settings > Pages >
Deploy from a branch > main > / (root) > Save**). Nothing to download. You need a keyboard or gamepad.

## Before the first run (about 5 minutes, once)

1. Create a free account at https://ion.cesium.com
2. Open **Asset Depot** and make sure **Google Photorealistic 3D Tiles** is in **My Assets**
   (add it if it is not).
3. Open **Access Tokens** and copy your default token, or create one with the `assets:read` permission.
4. Use a current Chrome, Edge or Firefox.

The free Community plan is for personal, non-commercial use and includes 1,000 Google 3D Tiles
"root tile" requests a month. Each page load normally uses one.

## Run it on your own computer instead (optional, needs Python 3)

Download the repository, open a terminal in its folder, then:

    python3 serve.py        (Mac / Linux)
    py serve.py             (Windows)

Visit **http://localhost:8000**, paste your token, wait for **Press Space to fly**, press Space.
Press Ctrl+C in the terminal to stop. You need an internet connection (CesiumJS and the map load online).

## Controls (also on screen, H hides them)

| Keys | Action |
|---|---|
| Down / Up arrow | Nose up / down |
| Left / Right arrow | Roll |
| A / D | Rudder |
| W / S | Throttle up / down |
| F / V | Flaps down / up |
| ] / [ | Trim nose up / down |
| P or Space | Pause / fly |
| R | Restart |
| Mouse wheel | Camera distance |
| I | Frame-rate counter |

**Gamepad:** left stick flies, right stick sideways is rudder, triggers (or right stick up/down)
are throttle, bumpers are flaps, d-pad is trim, Start pauses, Back restarts.
**Joystick:** stick flies, twist is rudder, lever is throttle. Sticks differ a lot: the controls panel
shows live axis numbers, and `GAMEPAD.joystick` in `js/config.js` sets which is which.

## What to check, and tell me about

1. Does the photorealistic London appear? The status line (bottom left) says which scenery is in use.
2. Does the aircraft face the way it is flying, and does the sky change as you drag **Time**?
3. Frame rate (press I) on Medium quality, high up and low down. Any regular stutter near the ground?
4. Any "Crashed" message while clearly still in the air?
5. How the controls feel: too twitchy, too sluggish, pitch the wrong way round?
6. Any red error box. Copy its text to me.

## Things to try

- **Stall:** close the throttle (hold S), hold the nose up. A STALL warning appears, then the nose drops.
  Lower the nose and add power to recover.
- **Elsewhere:** http://localhost:8000/?lat=36.06&lon=-112.14&alt=10000&hdg=90 (Grand Canyon).
  `alt` is in feet. Airport selection comes in stage 4.
- **Test without using Google quota:** add `?scenery=terrain` to the address.

## Not in this stage

- Landing, takeoff, taxiing and brakes: touching anything ends the flight (stage 2).
- Full HUD, artificial horizon, mini-map, cockpit and orbit cameras (stage 3).
- Airports, destinations, autopilot, time acceleration (stage 4).
- Boeing 737, F-16, wind controls, clouds and sound (stage 5). Wind is already in the physics.
  I put clouds with the other weather so they can be tuned for frame rate together.

## Known limits

- The altitude readout is corrected to sea level for London only. Far away it can be out by a few
  hundred feet.
- Night over Google scenery is a darkening of daytime photographs; there are no city lights.
- No propeller torque or "left-turning tendency" yet; that belongs with the takeoff work in stage 2.

## How well the Cessna matches the handbook

Measured by scripted test flights (`node tests/report.mjs`):

| | Handbook | Simulator |
|---|---|---|
| Max level speed, sea level | 126 kt | 127 kt |
| Rate of climb, sea level | 730 ft/min | 710 ft/min |
| Stall, flaps up | 53 kt | 53 kt |
| Stall, full flaps | 48 kt | 47 kt |
| Glide ratio | about 9:1 | 8.8:1 |
| Static RPM | 2300-2400 | 2367 |

Wing area, span, weight, power and speeds are Cessna 172S figures. Stability and control values are
typical estimates tuned to match the table, not manufacturer data.

## Folder guide

    js/physics/    flight model (plain JavaScript, fixed 120 Hz step)
    js/aircraft/   Cessna data and 3D model loading
    js/world/      scenery, sun, ground height
    js/input/      keyboard and gamepad
    js/camera/     chase camera
    js/ui/         panels and dialogs
    js/config.js   start position, quality, gamepad layout
    models/        3D models
    tests/         automated tests: npm test  (needs Node 22+, not needed to play)

Your token is kept in this browser's local storage only. "Change token" removes it.
