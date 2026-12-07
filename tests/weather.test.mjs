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

 
import { windComponents } from '../js/world/weather.js';

test('wind components identify headwind and crosswind relative to heading', () => {
  const northHeadwind = windComponents(windFrom(0, 20), 0);
  assert.ok(Math.abs(northHeadwind.headwindKt - 20) < 1e-8);
  assert.ok(Math.abs(northHeadwind.crosswindKt) < 1e-8);

  const eastCrosswind = windComponents(windFrom(90, 15), 0);
  assert.ok(Math.abs(eastCrosswind.headwindKt) < 1e-8);
  assert.ok(Math.abs(eastCrosswind.crosswindKt - 15) < 1e-8);

  const tailwind = windComponents(windFrom(180, 12), 0);
  assert.ok(Math.abs(tailwind.headwindKt + 12) < 1e-8);
});
