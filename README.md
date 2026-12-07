# Flight Simulator

A browser-based flight simulator built with CesiumJS and a global, token-free OpenStreetMap-based topographic map.

## Current features

- Cessna 172S six-degree-of-freedom flight model, running at a fixed 120 Hz.
- Keyboard, gamepad and joystick controls.
- Cessna flaps, trim, stall warning and propeller-engine simulation.
- Approximate usable avgas capacity, live fuel burn, remaining fuel and endurance estimate; fuel starvation shuts the engine down.
- Three-wheel landing gear with suspension forces, controlled touchdown checks, wheel braking and low-speed nose-wheel steering.
- User-adjustable steady wind direction and speed (0–40 kt), including headwind and crosswind effects.
- Primary flight display with artificial horizon, heading, indicated airspeed, altitude, vertical speed and load factor. Press **U** to toggle it.
- Global topographic map imagery from OpenTopoMap, with OpenStreetMap data attribution; no Cesium ion account or access token is required. The current world surface uses an ellipsoid, so detailed elevation terrain and photorealistic 3D buildings are not yet included.
- Chase camera, time-of-day lighting and scenery quality controls.
- Worldwide route board covering 28 curated airports. Passenger counts are generated estimates, not live airline bookings.
- A320, B737, A350, A380 and B787 appearance options. These are external 3D model swaps only; the aircraft still uses Cessna 172 flight physics and is not an independently flyable airliner.

## Play online

**https://itssethyyt1.github.io/Flightsim/**

GitHub Pages deploys automatically when changes reach `main`. Open the site and fly: no sign-in, Cesium ion account or access token is needed.

## World map

The simulator uses the global OpenTopoMap raster map layer, based on OpenStreetMap data. It loads directly in the browser and does not require a private API key. Map attribution is displayed on the globe. The map is available worldwide, subject to the public tile service's availability and usage policy.

This is a topographic map layer, not Google-style photogrammetry. The current globe uses an ellipsoid surface; realistic elevation meshes, airport buildings and detailed 3D scenery are planned as separate open-data features.

## Run locally

Requires Python 3 and an internet connection:

    py serve.py

Then open **http://localhost:8000**.

## Controls

| Keys | Action |
|---|---|
| Up / Down | Pitch |
| Left / Right | Roll |
| A / D | Rudder in flight; nose-wheel steering on the ground |
| W / S | Throttle |
| B | Wheel brakes |
| F / V | Flaps down / up |
| ] / [ | Trim |
| Space or P | Pause / fly |
| R | Restart |
| Mouse wheel | Chase-camera distance |
| I | Frame-rate counter |
| U | Show / hide flight display |
| C | Cockpit / external view |
| E | Enter / leave walk-around after parking |
| J | Open / close flight planner |
| N | Show / hide navigation display |
| M | Show / hide settings |
| Q | Cycle graphics quality |
| Page Up / Down | Time forward / back one hour |
| , / . | Wind speed down / up |
| H | Controls help |

Gamepad and joystick layouts are shown in the in-game controls panel.

## Development

- `js/physics/`: flight dynamics, aerodynamics, engine and fuel models.
- `js/aircraft/`: aircraft data and 3D model loading.
- `js/world/`: scenery, lighting, ground sampling and wind.
- `js/input/`: keyboard and gamepad.
- `js/ui/`: flight planner, readouts and instruments.
- `tests/`: automated tests.

Run tests with Node.js 22 or newer:

    npm test

GitHub Actions runs the test suite on pushes and pull requests.

## Remaining roadmap

1. Validate and expand Cessna ground operations, including takeoff, runway handling and braking behaviour.
2. Connect the turbofan model to aircraft-specific A320/B737 aerodynamics, mass, handling and engine data.
3. Add interactive cockpit controls, expanded instruments, map and camera modes.
4. Add airport/runway/taxiway data, parking stands and proper runway departure/arrival starts.
5. Add variable weather, gusts, clouds, sound, autopilot and performance optimisation.

The turbofan engine module is a foundation; features are only described as complete once they are integrated and tested.
