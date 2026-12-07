# Flight Simulator

A browser-based flight simulator built with CesiumJS and Google Photorealistic 3D Tiles.

## Current features

- Cessna 172S six-degree-of-freedom flight model, running at a fixed 120 Hz.
- Keyboard, gamepad and joystick controls.
- Cessna flaps, trim, stall warning and propeller-engine simulation.
- Approximate usable avgas capacity, live fuel burn, remaining fuel and endurance estimate; fuel starvation shuts the engine down.
- Three-wheel landing gear with suspension forces, controlled touchdown checks, wheel braking and low-speed nose-wheel steering.
- User-adjustable steady wind direction and speed (0–40 kt), including headwind and crosswind effects.
- Primary flight display with artificial horizon, heading, indicated airspeed, altitude, vertical speed and load factor. Press **U** to toggle it.
- Chase camera, time-of-day lighting, scenery quality controls and terrain fallback.
- Worldwide route board covering 28 curated airports. Passenger counts are generated estimates, not live airline bookings.
- A320, B737, A350, A380 and B787 appearance options. These are external 3D model swaps only; the aircraft still uses Cessna 172 flight physics and is not an independently flyable airliner.

## Play online

**https://itssethyyt1.github.io/Flightsim/**

GitHub Pages deploys automatically when changes reach `main`. The first visit requires a Cesium ion access token.

## Scenery setup

1. Create an account at https://ion.cesium.com
2. Add Google Photorealistic 3D Tiles to My Assets.
3. Create or copy an access token with `assets:read` permission.
4. Open the simulator in a current Chrome, Edge or Firefox browser and paste the token.

The token is stored in the current browser's local storage. Never share it or commit it to the repository.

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
