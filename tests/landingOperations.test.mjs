import test from 'node:test';
import assert from 'node:assert/strict';
import { createState, checkGroundContact } from '../js/physics/flightModel.js';
import { cessna172 } from '../js/aircraft/cessna172.js';

function setup({ speed = 28, sink = 1.2, roll = 0 } = {}) {
  const state = createState({
    lat: 0, lon: 0, height: cessna172.geometry.groundClearance,
    heading: 0, speed,
  });
  state.velNED[2] = sink;
  state.quat = [
    Math.cos(roll / 2), Math.sin(roll / 2), 0, 0,
  ];
  state.telemetry = { verticalSpeed: -sink };
  return state;
}

test('controlled touchdown is accepted and settles vertical speed', () => {
  const state = setup();
  const result = checkGroundContact(state, 0, cessna172);
  assert.equal(result, 'landed');
  assert.equal(state.landed, true);
  assert.equal(state.velNED[2], 0);
  assert.equal(state.height, cessna172.geometry.groundClearance);
});

test('excessive sink rate is treated as a hard landing', () => {
  const state = setup({ sink: 4.1 });
  assert.equal(checkGroundContact(state, 0, cessna172), 'crash');
  assert.equal(state.crashed, 'Hard landing');
});

test('excessive touchdown speed is rejected', () => {
  const state = setup({ speed: 42 });
  assert.equal(checkGroundContact(state, 0, cessna172), 'crash');
});

test('excessive bank angle is rejected', () => {
  const state = setup({ roll: 20 * Math.PI / 180 });
  assert.equal(checkGroundContact(state, 0, cessna172), 'crash');
});

test('aircraft above gear height is not marked landed', () => {
  const state = setup();
  state.height += 20;
  assert.equal(checkGroundContact(state, 0, cessna172), false);
  assert.equal(state.landed, false);
});

test('already-landed aircraft does not repeatedly trigger touchdown', () => {
  const state = setup();
  assert.equal(checkGroundContact(state, 0, cessna172), 'landed');
  assert.equal(checkGroundContact(state, 0, cessna172), false);
});
