import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadWithFallback, describeFailure } from '../js/aircraft/modelFallback.js';
import { STANDIN_GLB } from '../js/aircraft/standinData.js';
import { createKeyboard } from '../js/input/keyboard.js';
import { createGamepad, shapeAxis } from '../js/input/gamepad.js';
import { createControls } from '../js/input/controls.js';
import { createChaseCamera } from '../js/camera/chaseCamera.js';
import { modelMatrixElements } from '../js/aircraft/modelMatrix.js';
import { cessna172 } from '../js/aircraft/cessna172.js';
import { quatFromEuler, DEG } from '../js/physics/mathUtils.js';
import { toEcef, nedToEcef } from '../js/physics/geodesy.js';
import { sunElevationDeg, dateForSolarHour, solarHour, formatHour } from '../js/world/sun.js';
import { startFromUrl } from '../js/config.js';

const close = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const key = (code, extra = {}) => ({ code, preventDefault() {}, ...extra });
const noPad = createGamepad(() => []);

test('down arrow pulls the nose up and releases to centre', () => {
  const kb = createKeyboard();
  const controls = createControls(kb, noPad, cessna172);
  kb.down(key('ArrowDown'));
  controls.update(0.5, true);
  assert.ok(controls.state.pitch > 0.5);
  kb.up(key('ArrowDown'));
  controls.update(0.5, true);
  assert.equal(controls.state.pitch, 0);
});

test('throttle, trim and flaps change only while flying, and stay in range', () => {
  const kb = createKeyboard();
  const controls = createControls(kb, noPad, cessna172);
  kb.down(key('KeyW'));
  controls.update(1, false);
  assert.equal(controls.state.throttle, 0);
  controls.update(10, true);
  assert.equal(controls.state.throttle, 1);
  for (let i = 0; i < 6; i++) {
    kb.down(key('KeyF'));
    controls.update(0.01, true);
    kb.up(key('KeyF'));
  }
  assert.equal(controls.state.flapIndex, 3);
});

test('browser shortcuts are not captured', () => {
  const kb = createKeyboard();
  kb.down(key('KeyR', { ctrlKey: true }));
  assert.deepEqual(kb.read(0.1).events, []);
});

test('gamepad has a deadzone and fires buttons once', () => {
  assert.equal(shapeAxis(0.05), 0);
  close(shapeAxis(1), 1, 1e-9);
  close(shapeAxis(-1), -1, 1e-9);
  const buttons = Array.from({ length: 16 }, () => ({ pressed: false, value: 0 }));
  const pad = { id: 'test', mapping: 'standard', axes: [1, 0.5, 0, 0], buttons };
  const gamepad = createGamepad(() => [pad]);
  buttons[5] = { pressed: true, value: 1 };
  const first = gamepad.read();
  assert.deepEqual(first.events, ['flapsDown']);
  assert.ok(first.roll > 0.99 && first.pitch > 0);
  assert.deepEqual(gamepad.read().events, []);
});

test('a joystick throttle lever takes over only once moved', () => {
  const pad = { id: 'stick', mapping: '', axes: [0, 0, 1, 0, 0, 0], buttons: [] };
  const gamepad = createGamepad(() => [pad]);
  assert.equal(gamepad.read().throttle, null);
  pad.axes[2] = -1;
  assert.equal(gamepad.read().throttle, 1);
});

const pose = { lat: 51.47 * DEG, lon: -0.45 * DEG, height: 500, quat: quatFromEuler(270 * DEG, 0, 0) };
const upAt = (p) => nedToEcef(p.lat, p.lon, [0, 0, -1]);

test('chase camera sits behind and above, with a level horizon', () => {
  const cam = createChaseCamera(cessna172.chaseCamera);
  const view = cam.update(pose, 0.016);
  const offset = view.position.map((v, i) => v - toEcef(pose)[i]);
  const east = nedToEcef(pose.lat, pose.lon, [0, 1, 0]);
  assert.ok(dot(offset, east) > 15, 'flying west, so the camera is to the east');
  assert.ok(dot(offset, upAt(pose)) > 3, 'above');
  close(dot(view.up, view.direction), 0, 1e-9);
  assert.ok(dot(view.up, upAt(pose)) > 0.9);
});

test('chase camera stays above the ground and survives a vertical dive', () => {
  const cam = createChaseCamera(cessna172.chaseCamera);
  const view = cam.update(pose, 0.016, 520);
  const height = dot(view.position.map((v, i) => v - toEcef(pose)[i]), upAt(pose)) + pose.height;
  assert.ok(height >= 521.9, `camera at ${height}`);
  const dive = cam.update({ ...pose, quat: quatFromEuler(0, -90 * DEG, 0) }, 0.016);
  assert.ok([...dive.position, ...dive.up, ...dive.direction].every(Number.isFinite));
});

test('model matrix points the nose along the heading', () => {
  const m = modelMatrixElements(pose, cessna172.model);
  const forward = [m[0], m[4], m[8]];
  const left = [m[1], m[5], m[9]];
  const up = [m[2], m[6], m[10]];
  close(dot(forward, nedToEcef(pose.lat, pose.lon, [0, -1, 0])), 1, 1e-9);
  close(dot(left, nedToEcef(pose.lat, pose.lon, [-1, 0, 0])), 1, 1e-9); // heading west: left is south
  close(dot(up, upAt(pose)), 1, 1e-9);
  const turned = modelMatrixElements(pose, { ...cessna172.model, headingOffsetDeg: 90 });
  close(dot([turned[0], turned[4], turned[8]], nedToEcef(pose.lat, pose.lon, [1, 0, 0])), 1, 1e-9);
});

test('the sun is where it should be', () => {
  const noon = dateForSolarHour(new Date('2026-12-05T07:00:00Z'), 12, -0.45);
  close(sunElevationDeg(noon, 51.47, -0.45), 16.1, 0.5);
  assert.ok(sunElevationDeg(dateForSolarHour(noon, 0, -0.45), 51.47, -0.45) < -50);
  close(sunElevationDeg(new Date('2026-06-21T12:00:00Z'), 23.44, 0), 90, 1);
  close(solarHour(dateForSolarHour(noon, 17.5, 139.8), 139.8), 17.5, 1e-6);
  assert.equal(formatHour(7.5), '07:30');
});

test('a custom start can be given in the address bar', () => {
  assert.equal(startFromUrl('').name, 'East of London Heathrow');
  const s = startFromUrl('?lat=36.06&lon=-112.1&alt=9000');
  assert.deepEqual([s.lat, s.lon, s.altitudeFt, s.groundElevation], [36.06, -112.1, 9000, null]);
});

test('a plane file that fails falls back to the built-in copy', async () => {
  const load = async (url) => { if (url === 'missing.glb') throw new Error('Failed to load'); return { url }; };
  const describe = (url, error) => describeFailure(url, error, async () => ({ ok: false, status: 404 }));
  const result = await loadWithFallback([{ url: 'missing.glb' }, { url: STANDIN_GLB }], load, describe);
  assert.equal(result.model.url, STANDIN_GLB);
  assert.deepEqual(result.problems, ['HTTP 404']);
  const none = await loadWithFallback([{ url: 'missing.glb' }], load, describe);
  assert.equal(none.model, null);
});

test('a blocked request is reported as such', async () => {
  const reason = await describeFailure('x.glb', new Error('no'), async () => { throw new TypeError('blocked'); });
  assert.match(reason, /blocked/);
});

test('the built-in copy matches the stand-in file', () => {
  const file = readFileSync(new URL('../models/c172-standin.glb', import.meta.url));
  assert.ok(Buffer.from(STANDIN_GLB.split(',')[1], 'base64').equals(file));
});


test('keyboard-first simulator actions are mapped to their documented keys', () => {
  const kb = createKeyboard();
  const expected = [
    ['KeyM', 'settings'], ['KeyJ', 'routes'], ['KeyN', 'navigation'],
    ['KeyQ', 'quality'], ['PageUp', 'timeForward'], ['PageDown', 'timeBack'],
    ['Comma', 'windDown'], ['Period', 'windUp'], ['KeyC', 'cockpit'], ['KeyE', 'walk'],
  ];
  for (const [code, action] of expected) {
    kb.down(key(code));
    assert.deepEqual(kb.read(0).events, [action], code);
    kb.up(key(code));
  }
});
