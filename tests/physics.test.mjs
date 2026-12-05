import test from 'node:test';
import assert from 'node:assert/strict';
import { atmosphere } from '../js/physics/atmosphere.js';
import { eulerFromQuat, quatFromEuler, rotate, rotateInverse, DEG } from '../js/physics/mathUtils.js';
import { toEcef, nedToEcef, movePosition } from '../js/physics/geodesy.js';
import { createFixedStepper } from '../js/physics/fixedStepper.js';
import { interpolatePose } from '../js/physics/interpolate.js';
import { createState, stepFlight, checkGroundContact } from '../js/physics/flightModel.js';
import { cessna172 } from '../js/aircraft/cessna172.js';
import { DT, trimmedStart, fly, holdPitch } from './testPilot.mjs';

const close = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg ?? ''} ${a} vs ${b}`);

test('ISA density at sea level and 3,000 m', () => {
  close(atmosphere(0).density, 1.225, 0.001);
  close(atmosphere(3000).density, 0.909, 0.002);
  close(atmosphere(11000).temperature, 216.65, 0.1);
});

test('quaternion round trips', () => {
  const q = quatFromEuler(1.2, 0.3, -0.5);
  const e = eulerFromQuat(q);
  close(e.heading, 1.2, 1e-9); close(e.pitch, 0.3, 1e-9); close(e.roll, -0.5, 1e-9);
  rotateInverse(q, rotate(q, [1, 2, 3])).forEach((v, i) => close(v, i + 1, 1e-9));
});

test('geodesy: north is north and up is up', () => {
  const pos = { lat: 0.9, lon: -0.01, height: 100 };
  const before = toEcef(pos);
  const moved = { ...pos };
  movePosition(moved, [100, 0, -10], 1);
  const delta = toEcef(moved).map((v, i) => v - before[i]);
  nedToEcef(pos.lat, pos.lon, [100, 0, -10]).forEach((v, i) => close(delta[i], v, 0.05));
});

test('longitude wraps across the date line without a jump', () => {
  const pos = { lat: 0, lon: Math.PI - 1e-6, height: 100 };
  movePosition(pos, [0, 200, 0], 1);
  assert.ok(pos.lon < 0);
  const mid = interpolatePose(
    { lat: 0, lon: Math.PI - 0.001, height: 0, quat: [1, 0, 0, 0] },
    { lat: 0, lon: -Math.PI + 0.001, height: 0, quat: [1, 0, 0, 0] }, 0.5);
  close(Math.abs(mid.lon), Math.PI, 1e-9);
});

test('trimmed flight holds speed and altitude hands-off', () => {
  const { state, controls } = trimmedStart({ speed: 52, height: 600 });
  fly(state, controls, 60);
  close(state.height, 600, 25, 'height');
  close(state.telemetry.tas, 52, 2, 'speed');
});

test('a pitch disturbance dies away', () => {
  const { state, controls } = trimmedStart({ speed: 52, height: 1000 });
  fly(state, controls, 2, () => { controls.pitch = 0.3; });
  controls.pitch = 0;
  let swing = 0;
  fly(state, controls, 150);
  fly(state, controls, 30, () => { swing = Math.max(swing, Math.abs(state.telemetry.verticalSpeed)); });
  assert.ok(swing < 2.0, `still oscillating at ${swing} m/s`);
});

test('wind changes ground speed but not airspeed', () => {
  const { state, controls } = trimmedStart({ speed: 52, height: 600 });
  const env = { windNED: [-10, 0, 0] }; // headwind when heading north
  state.velNED[0] -= 10;
  fly(state, controls, 20, null, env);
  close(state.telemetry.tas, 52, 2);
  close(state.telemetry.groundSpeed, 42, 2);
});

test('stall breaks, then recovers with the stick forward', () => {
  const { state, controls } = trimmedStart({ speed: 40, height: 1500 });
  controls.throttle = 0;
  let sawStall = false;
  fly(state, controls, 12, () => { controls.pitch = 1; sawStall ||= !!state.telemetry?.stalled; });
  assert.ok(sawStall, 'never stalled');
  controls.throttle = 1;
  fly(state, controls, 4, () => holdPitch(state, controls, -10 * DEG));
  fly(state, controls, 10, () => holdPitch(state, controls, 3 * DEG));
  assert.equal(state.telemetry.stalled, false);
  assert.ok(state.telemetry.tas > 30);
});

test('violent random inputs never produce NaN', () => {
  const { state, controls } = trimmedStart({ speed: 50, height: 3000 });
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  fly(state, controls, 120, (t) => {
    if (Math.round(t / DT) % 90) return;
    Object.assign(controls, { pitch: rnd(), roll: rnd(), yaw: rnd(), throttle: Math.abs(rnd()),
      flapIndex: Math.floor(Math.abs(rnd()) * 3.99) });
  });
  [state.lat, state.lon, state.height, ...state.quat, ...state.velNED, ...state.omega, state.rps]
    .forEach((v) => assert.ok(Number.isFinite(v)));
});

test('a standing start does not blow up', () => {
  const state = createState({ lat: 0.9, lon: 0, height: 100, heading: 0 });
  const controls = { pitch: 0, roll: 0, yaw: 0, trim: 0, throttle: 1, flapIndex: 0 };
  for (let i = 0; i < 600; i++) stepFlight(state, controls, cessna172, { windNED: [0, 0, 0] }, DT);
  assert.ok(state.quat.every(Number.isFinite) && Number.isFinite(state.height));
});

test('same flight at 30, 60 and 144 frames per second', () => {
  const results = [30, 60, 144].map((fps) => {
    const { state, controls } = trimmedStart();
    controls.roll = 0.2;
    const stepper = createFixedStepper(DT);
    let steps = 0;
    for (let f = 0; f < fps * 5; f++) {
      stepper.advance(1 / fps, (dt) => { if (steps++ < 590) stepFlight(state, controls, cessna172, { windNED: [0, 0, 0] }, dt); });
    }
    return [state.lat, state.height, ...state.quat];
  });
  results[1].forEach((v, i) => close(v, results[0][i], 1e-12));
  results[2].forEach((v, i) => close(v, results[0][i], 1e-12));
});

test('a long stall in the frame rate is clamped', () => {
  let steps = 0;
  createFixedStepper(DT).advance(30, () => steps++);
  assert.ok(steps <= 12);
});

test('touching the ground ends the flight', () => {
  const { state, controls } = trimmedStart({ height: 101 });
  assert.equal(checkGroundContact(state, null, cessna172), false);
  assert.equal(checkGroundContact(state, 50, cessna172), false);
  assert.equal(checkGroundContact(state, 100, cessna172), true);
  const before = state.height;
  fly(state, controls, 1);
  assert.equal(state.height, before);
});
