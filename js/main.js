// Boots the simulator and runs the frame loop.
/* global Cesium */
import { START, PHYSICS_HZ, startFromUrl } from './config.js';
import { DEG, RAD } from './physics/mathUtils.js';
import { createState, stepFlight, checkGroundContact } from './physics/flightModel.js';
import { trimLevelFlight } from './physics/trim.js';
import { createFixedStepper } from './physics/fixedStepper.js';
import { copyPose, interpolatePose } from './physics/interpolate.js';
import { cessna172 } from './aircraft/cessna172.js';
import { loadAircraftModel } from './aircraft/aircraftModel.js';
import { createKeyboard } from './input/keyboard.js';
import { createGamepad } from './input/gamepad.js';
import { createControls } from './input/controls.js';
import { createChaseCamera } from './camera/chaseCamera.js';
import { cockpitCameraView } from './camera/cockpitCamera.js';
import { createViewer, setClock, clockDate } from './world/viewer.js';
import { loadScenery } from './world/scenery.js';
import { createGroundSampler } from './world/groundHeight.js';
import { dateForSolarHour, solarHour } from './world/sun.js';

import { createReadout, readoutValues } from './ui/readout.js';
import { createAircraftSystems } from './aircraft/aircraftSystems.js';
import { createControlsHelp } from './ui/controlsHelp.js';
import { createSettingsBar, savedScenery, savedQuality } from './ui/settingsBar.js';
import { createFlightPlanner } from './ui/flightPlanner.js';
import { createFlightInfo } from './ui/flightInfo.js';
import { createNavigationMap } from './ui/navigationMap.js';
import { createHud } from './ui/hud.js';
import { createCockpitPanel } from './ui/cockpitPanel.js';
import { createWalkingMode } from './camera/walkingMode.js';
import { showMessage, hideMessage, setStatus, showError } from './ui/messages.js';

const KT = 0.514444;
const FT = 0.3048;

async function startScenery(viewer) {
  return loadScenery(viewer, { onStatus: setStatus });
}

async function main() {
  if (typeof Cesium === 'undefined') throw new Error('CesiumJS did not download. Check your internet connection.');

  const start = startFromUrl(location.search, START);
  const aircraft = cessna172;
  const viewer = createViewer('cesiumContainer');
  const flightPlanner = createFlightPlanner(viewer);
  const flightInfo = createFlightInfo(start);
  const navigationMap = createNavigationMap(document.getElementById('navigation-map'), start);
  viewer.scene.renderError.addEventListener((_, error) => showError(error?.message || String(error)));

  const keyboard = createKeyboard(window);
  const gamepad = createGamepad();
  const controls = createControls(keyboard, gamepad, aircraft);
  let chase = createChaseCamera(aircraft.chaseCamera);
  const stepper = createFixedStepper(1 / PHYSICS_HZ);
  const readout = createReadout(document.getElementById('readout'));
  const hud = createHud(document.getElementById('flight-hud'));
  const cockpitPanel = createCockpitPanel(document.getElementById('cockpit-panel'), aircraft);
  let cockpit = false;
  const aircraftSystems = createAircraftSystems();
  const walkButton = document.getElementById('walk-enter');
  const walkingMode = createWalkingMode(viewer, document.getElementById('walking-mode'), aircraft, () => {
    placeCamera(0);
    showMessage('Back in the aircraft', 'Press Space to continue flying.');
  });
  const help = createControlsHelp(document.getElementById('help'), gamepad);

  const startHeight = start.altitudeFt * FT + start.geoidOffset;
  const startGround = start.groundElevation === null ? null : start.groundElevation + start.geoidOffset;
  let state, previous, paused = true, pose;

  function reset() {
    const speed = start.speedKt * KT;
    const heading = start.headingDeg * DEG;
    const trim = trimLevelFlight(aircraft, speed, start.altitudeFt * FT);
    state = createState({ lat: start.lat * DEG, lon: start.lon * DEG, height: startHeight,
      heading, pitch: trim.alpha, speed, rps: trim.rps });
    controls.reset({ pitch: 0, roll: 0, yaw: 0, trim: trim.trim, throttle: trim.throttle, flapIndex: 0, brake: 0 });
    aircraftSystems.reset();
    previous = copyPose(state);
    pose = copyPose(state);
    stepper.reset();
    chase.reset();
    keyboard.release();
    ground?.reset(startGround);
  }

  let ground = null;
  reset();

  const placeCamera = (dt) => {
    const view = cockpit ? cockpitCameraView(pose) : chase.update(pose, dt, ground?.height ?? null);
    viewer.camera.setView({
      destination: new Cesium.Cartesian3(...view.position),
      orientation: {
        direction: new Cesium.Cartesian3(...view.direction),
        up: new Cesium.Cartesian3(...view.up),
      },
    });
  };
  placeCamera(0);

  // Default to midday so the first flight is in daylight.
  const setHour = (hour) => setClock(viewer, dateForSolarHour(new Date(), hour, pose.lon * RAD));
  setHour(12);

  let scenery = null;
  let windNED = [0, 0, 0];
  const settings = createSettingsBar({
    onHour: setHour,
    onQuality: (q) => scenery?.setQuality(q),
    onWeather: (wind) => { windNED = wind; },
  });

  showMessage('Loading…', 'Loading the global map. No account or token needed.');
  scenery = await startScenery(viewer);
  scenery.setQuality(savedQuality());

  showMessage('Loading…', 'Loading the aircraft.');
  let model = await loadAircraftModel(viewer, aircraft);
  const modelStatus = document.getElementById('model-status');
  const aircraftPicker = document.getElementById('aircraft-model');
  const visualAircraft = {
    c172: { name: 'Cessna 172S', url: '', scale: 1, camera: { distance: 22, height: 5 } },
    a320: { name: 'Airbus A320', url: 'https://raw.githubusercontent.com/amvlab/aircraft-models/main/models/A320_nologo.glb', scale: 1, camera: { distance: 52, height: 13 } },
    b737: { name: 'Boeing 737', url: 'https://raw.githubusercontent.com/amvlab/aircraft-models/main/models/B737_nologo.glb', scale: 1, camera: { distance: 52, height: 13 } },
    a350: { name: 'Airbus A350', url: 'https://raw.githubusercontent.com/amvlab/aircraft-models/main/models/A350_nologo.glb', scale: 1, camera: { distance: 76, height: 19 } },
    a380: { name: 'Airbus A380', url: 'https://raw.githubusercontent.com/amvlab/aircraft-models/main/models/A380_nologo.glb', scale: 1, camera: { distance: 88, height: 22 } },
    b787: { name: 'Boeing 787', url: 'https://raw.githubusercontent.com/amvlab/aircraft-models/main/models/B787_nologo.glb', scale: 1, camera: { distance: 76, height: 19 } },
  };
  let modelLoadId = 0;
  let modelName = 'Cessna 172S';
  aircraftPicker.addEventListener('change', async () => {
    const choice = visualAircraft[aircraftPicker.value] || visualAircraft.c172;
    const loadId = ++modelLoadId;
    modelStatus.textContent = `Loading ${choice.name} model…`;
    const selectedModel = choice.url ? {
      ...aircraft,
      model: { url: choice.url, scale: choice.scale, headingOffsetDeg: 0, offset: [0, 0, 0], propellerNode: '', credit: `${choice.name} model by amvlab, CC BY 4.0 (visual model)` },
    } : aircraft;
    try {
      // Keep the current aircraft visible until the replacement (or its fallback) is ready.
      const loaded = await loadAircraftModel(viewer, selectedModel);
      if (loadId !== modelLoadId) {
        if (loaded.primitive) viewer.scene.primitives.remove(loaded.primitive);
        return;
      }
      if (!loaded.primitive) {
        modelStatus.textContent = loaded.notice || `Could not load ${choice.name}; previous aircraft kept.`;
        aircraftPicker.value = Object.keys(visualAircraft).find((key) => visualAircraft[key].name === modelName) || 'c172';
        return;
      }
      const previousModel = model;
      model = loaded;
      if (model.primitive) model.primitive.show = !cockpit;
      modelName = loaded.notice ? 'Cessna 172S' : choice.name;
      if (previousModel.primitive) viewer.scene.primitives.remove(previousModel.primitive);
      chase = createChaseCamera(loaded.notice ? visualAircraft.c172.camera : choice.camera);
      if (loaded.notice) aircraftPicker.value = 'c172';
      modelStatus.textContent = loaded.notice
        ? `${choice.name} unavailable; using the Cessna fallback. ${loaded.notice}`
        : choice.url
          ? `${choice.name} model loaded. Flight physics still use the Cessna 172 model for now.`
          : 'Cessna 172 flight model ready.';
    } catch (error) {
      if (loadId !== modelLoadId) return;
      console.error('Aircraft selection failed', error);
      modelStatus.textContent = `Could not load ${choice.name}; previous aircraft kept.`;
      aircraftPicker.value = Object.keys(visualAircraft).find((key) => visualAircraft[key].name === modelName) || 'c172';
    }
  });
  modelStatus.textContent = 'Cessna 172 flight model ready.';
  ground = createGroundSampler(viewer, scenery, () => (model.primitive ? [model.primitive] : []));
  ground.reset(startGround);

  const ready = () => showMessage('Press Space to fly', `${start.name}, ${start.altitudeFt} ft. Press H for keybinds.`);
  ready();

  viewer.canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (!cockpit) chase.zoomBy(Math.exp(Math.sign(e.deltaY) * 0.12));
  }, { passive: false });
  document.addEventListener('visibilitychange', () => { if (document.hidden && !paused) togglePause(); });

  function togglePause() {
    if (state.crashed) return;
    paused = !paused;
    keyboard.release();
    if (paused) showMessage('Paused', 'Press Space to carry on.');
    else hideMessage();
  }

  function handle(event) {
    if (event === 'pause') togglePause();
    if (event === 'reset') { reset(); paused = true; ready(); }
    if (event === 'help') help.toggle();
    if (event === 'stats') viewer.scene.debugShowFramesPerSecond = !viewer.scene.debugShowFramesPerSecond;
    if (event === 'hud') hud.toggle();
    if (event === 'settings') {
      const panel = document.getElementById('settings');
      panel.hidden = !panel.hidden;
    }
    if (event === 'routes') flightPlanner.toggle();
    if (event === 'navigation') {
      const panel = document.getElementById('navigation-map');
      panel.hidden = !panel.hidden;
    }
    if (event === 'quality') settings.cycleQuality();
    if (event === 'timeForward') settings.adjustHour(1);
    if (event === 'timeBack') settings.adjustHour(-1);
    if (event === 'windUp') settings.adjustWind(1);
    if (event === 'windDown') settings.adjustWind(-1);
    if (event === 'landingLights') aircraftSystems.toggle('landing');
    if (event === 'navigationLights') aircraftSystems.toggle('navigation');
    if (event === 'beaconLights') aircraftSystems.toggle('beacon');
    if (event === 'strobeLights') aircraftSystems.toggle('strobe');
    if (event === 'walk') {
      if (walkingMode.active) walkingMode.leave();
      else if (state.landed && Math.hypot(state.velNED[0], state.velNED[1]) < 1.5 && controls.state.throttle < 0.1) {
        paused = true;
        keyboard.release();
        if (walkingMode.enter(pose)) {
          walkButton.hidden = true;
          hideMessage();
          cockpitPanel.setVisible(false);
          document.getElementById('readout').hidden = true;
          document.getElementById('flight-hud').hidden = true;
          document.getElementById('settings').hidden = true;
          document.getElementById('flight-info').hidden = true;
          if (model.primitive) model.primitive.show = true;
        }
      } else showMessage('Stop and park first', 'Land safely, hold B to brake, reduce throttle and wait until the aircraft is almost stationary.');
    }
    if (event === 'cockpit' && !walkingMode.active) {
      cockpit = !cockpit;
      if (model.primitive) model.primitive.show = !cockpit;
      cockpitPanel.setVisible(cockpit);
      document.getElementById('readout').hidden = cockpit;
      document.getElementById('flight-hud').hidden = cockpit;
      document.getElementById('settings').hidden = cockpit;
      document.getElementById('flight-info').hidden = cockpit;
      placeCamera(0);
    }
  }

  let last = performance.now();
  let frameSeconds = 0;
  let uiTimer = 0;

  keyboard.read(0); // ignore anything pressed while loading
  viewer.scene.preUpdate.addEventListener(() => {
    const now = performance.now();
    frameSeconds = Math.min((now - last) / 1000, 0.1);
    last = now;
    const flying = !paused && !state.crashed;
    controls.update(frameSeconds, flying).forEach(handle);
    walkButton.disabled = !state.landed || Math.hypot(state.velNED[0], state.velNED[1]) >= 1.5 || controls.state.throttle >= 0.1 || !!state.crashed;
    if (walkingMode.active) walkingMode.update(frameSeconds);

    viewer.clock.shouldAnimate = !paused;
    if (!paused && !state.crashed) {
      const alpha = stepper.advance(frameSeconds, (dt) => {
        previous = copyPose(state);
        stepFlight(state, controls.state, aircraft, { windNED, geoidOffset: start.geoidOffset, groundHeight: ground.height }, dt);
      });
      pose = interpolatePose(previous, state, alpha);
      const touchdown = checkGroundContact(state, ground.height, aircraft);
      if (touchdown === 'crash') showMessage('Hard landing', 'Press R to restart. Try a gentler approach.');
      else if (touchdown === 'landed') showMessage('Landed safely', 'Hold B to brake. Press Space to pause or R to restart.');
    }

    model.update(pose, paused || state.crashed ? 0 : state.rps * 2 * Math.PI, frameSeconds);
    if (!walkingMode.active) placeCamera(frameSeconds);
  });

  viewer.scene.postRender.addEventListener(() => {
    ground.update(pose, frameSeconds);
    uiTimer -= frameSeconds;
    if (uiTimer > 0) return;
    uiTimer = 0.1;
    hud.update(state);
    if (cockpit) cockpitPanel.update(state);
    navigationMap.update(state);
    readout.update(readoutValues(state, controls.state, aircraft, ground.height, start.geoidOffset, aircraftSystems.state),
      !paused && !state.crashed && !!state.telemetry?.stallWarning);
    help.update();
    const date = clockDate(viewer);
    settings.showHour(solarHour(date, pose.lon * RAD));
    scenery.updateLighting(date, pose.lat * RAD, pose.lon * RAD);
  });

  // Handy for debugging from the browser console.
  window.sim = { get state() { return state; }, controls: controls.state, viewer, scenery, flightPlanner, flightInfo, get cockpit() { return cockpit; }, get aircraftModel() { return model; }, aircraftSystems };
}

main().catch((error) => {
  console.error(error);
  showMessage('');
  showError(error?.message || String(error));
});
