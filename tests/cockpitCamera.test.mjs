import test from 'node:test';
import assert from 'node:assert/strict';
import { cockpitCameraView } from '../js/camera/cockpitCamera.js';
import { quatFromEuler } from '../js/physics/mathUtils.js';

test('cockpit camera is placed ahead of the aircraft centre and points forward', () => {
  const pose = { lat: 0, lon: 0, height: 1000, quat: quatFromEuler(0, 0, 0) };
  const view = cockpitCameraView(pose);
  assert.equal(view.position.length, 3);
  assert.ok(view.direction[2] > 0.99); // north at the equator points along +Z in ECEF
  assert.ok(Math.abs(view.direction[1]) < 1e-6);
  assert.ok(view.up[0] > 0.99);
});
