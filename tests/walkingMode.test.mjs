import test from 'node:test';
import assert from 'node:assert/strict';
import { createWalkingMode } from '../js/camera/walkingMode.js';

function fixture() {
  const listeners = {};
  globalThis.window = { addEventListener: (name, fn) => { listeners[name] = fn; } };
  globalThis.Cesium = { Cartesian3: { fromRadians: (lon, lat, height) => ({ lon, lat, height }) } };
  const canvasListeners = {};
  const canvas = { addEventListener: (name, fn) => { canvasListeners[name] = fn; }, setPointerCapture() {} };
  const buttonListeners = {};
  const button = { addEventListener: (name, fn) => { buttonListeners[name] = fn; } };
  const hint = { textContent: '' };
  const root = { hidden: true, querySelector: (selector) => selector === '[data-walk-exit]' ? button : hint, querySelectorAll: () => [] };
  const cameraCalls = [];
  const viewer = { canvas, camera: { setView: (view) => cameraCalls.push(view) } };
  let exited = false;
  const mode = createWalkingMode(viewer, root, { geometry: { groundClearance: 1.2 } }, () => { exited = true; });
  return { mode, root, listeners, canvasListeners, buttonListeners, cameraCalls, get exited() { return exited; } };
}

test('walk-around mode enters at eye height and updates the first-person camera', () => {
  const f = fixture();
  const pose = { lat: 0.5, lon: -0.1, height: 100, quat: [1, 0, 0, 0] };
  assert.equal(f.mode.enter(pose), true);
  assert.equal(f.mode.active, true);
  assert.equal(f.root.hidden, false);
  f.mode.update(1 / 60);
  assert.equal(f.cameraCalls.length, 1);
  assert.ok(Math.abs(f.cameraCalls[0].destination.height - 100.5) < 1e-9);
});

test('walk-around WASD movement changes the ground position', () => {
  const f = fixture();
  f.mode.enter({ lat: 0.5, lon: -0.1, height: 100, quat: [1, 0, 0, 0] });
  f.listeners.keydown({ code: 'KeyW', preventDefault() {} });
  f.mode.update(0.05);
  assert.ok(f.cameraCalls[0].destination.lat > 0.5);
});

test('returning to the aircraft exits walk-around mode', () => {
  const f = fixture();
  f.mode.enter({ lat: 0.5, lon: -0.1, height: 100, quat: [1, 0, 0, 0] });
  f.buttonListeners.click();
  assert.equal(f.mode.active, false);
  assert.equal(f.root.hidden, true);
  assert.equal(f.exited, true);
});
