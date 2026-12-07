import test from 'node:test';
import assert from 'node:assert/strict';
import { windFrom, windSpeedKt, windDirectionFrom } from '../js/world/weather.js';

test('wind direction uses the direction the wind comes from', () => {
  const westerly = windFrom(270, 20);
  assert.ok(westerly[1] > 0);
  assert.ok(Math.abs(westerly[0]) < 1e-10);
  assert.equal(Math.round(windSpeedKt(westerly)), 20);
  assert.equal(Math.round(windDirectionFrom(westerly)), 270);
});

test('north wind blows south and south wind blows north', () => {
  assert.ok(windFrom(0, 10)[0] < 0);
  assert.ok(windFrom(180, 10)[0] > 0);
});

test('calm wind has zero speed and a stable direction', () => {
  assert.deepEqual(windFrom(225, 0), [0, 0, 0]);
  assert.equal(windSpeedKt([0, 0, 0]), 0);
  assert.equal(windDirectionFrom([0, 0, 0]), 0);
});

test('direction wraps around 360 degrees', () => {
  assert.deepEqual(windFrom(360, 10), windFrom(0, 10));
});
