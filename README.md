# Flight Simulator

A browser-based flight simulator built with CesiumJS.

## Current build

The main branch currently contains the globe/scenery, a Cessna 172 flight model, controls, route board and visual airliner selector. The selected airliner models are currently visual-only: they do not yet have their own jet flight dynamics.

The `feature/realistic-flight-systems` branch is the next development step. It adds:
- A separate turbofan engine simulation module with spool response, altitude/temperature effects, thrust and fuel-flow tracking.
- Automated unit tests for the turbofan model.
- A GitHub Pages deployment workflow, so changes merged to `main` publish automatically.
- Initial Cessna landing-gear geometry plus a standalone suspension/tyre-force module (contact loads, damping, rolling resistance and braking friction). The model is not yet connected to the live flight loop.
- User-adjustable wind direction and speed (0–40 kt), saved in the browser and passed into the flight model, so crosswind and headwind affect air-relative flight.
- A primary flight display overlay with an artificial horizon, heading, indicated airspeed, altitude, vertical speed and load factor. Press U to show or hide it.

The turbofan module is currently a tested foundation, not yet connected to a selectable airliner. Aircraft-specific mass, aerodynamic data, engine performance decks, cockpit systems and handling still need implementation and validation before an airliner can be described as realistically flyable.

## Play online

https://itssethyyt1.github.io/Flightsim/

The repository owner must enable GitHub Pages in **Settings > Pages**. The deployment workflow in this branch publishes the repository root after it is merged to `main`.

## Scenery setup

1. Create a Cesium ion account at https://ion.cesium.com
2. Add Google Photorealistic 3D Tiles to My Assets.
3. Create/copy an access token with `assets:read` permission.
4. Open the simulator in a current Chrome, Edge or Firefox browser and paste the token.

The token is stored in the current browser's local storage. Do not share it or commit it to the repository.

## Run locally

Requires Python 3 and an internet connection:

    py serve.py

Then open http://localhost:8000.

## Controls

| Keys | Action |
|---|---|
| Up / Down | Pitch |
| Left / Right | Roll |
| A / D | Rudder / nose-wheel steering |
| W / S | Throttle |
| B | Wheel brakes (on ground) |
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

- `js/physics/`: flight dynamics and engine models.
- `js/aircraft/`: aircraft data and model loading.
- `js/world/`: Cesium scenery, lighting and ground sampling.
- `js/input/`: keyboard and gamepad.
- `js/ui/`: simulator panels.
- `tests/`: automated tests.

Run tests with Node.js 22 or newer. The GitHub Actions test workflow also runs on this development branch:

    npm test

## Roadmap

1. Validate ground handling, takeoff, landing, brakes and gear contact. Controlled touchdown and keyboard wheel braking are now implemented for the Cessna 172.
2. Connect turbofan models to aircraft-specific flight dynamics and build a first flyable airliner.
3. Expand the primary flight display into a full cockpit instrument suite, plus map and camera modes.
4. Expand airport data, runways, airport surfaces and route operations.
5. Add weather, wind controls, clouds, sound, autopilot and performance optimisation.

Landing-gear tyre forces are now distributed across all contacting wheels, so total braking force is not accidentally multiplied by the number of wheels.

Features are only marked complete after they are implemented and tested.