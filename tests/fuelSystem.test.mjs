import test from 'node:test';
import assert from 'node:assert/strict';
import { propFuelFlowKgS, consumeFuel, fuelLitres, fuelEnduranceMinutes } from '../js/physics/fuelSystem.js';

const fuel = { usableKg: 144, densityKgL: 0.72, idleFlowKgS: 0.0015, maxFlowKgS: 0.0072 };

test('fuel flow rises with throttle and RPM', () => {
  const idle = propFuelFlowKgS(fuel, 0, 20, 45);
  const cruise = propFuelFlowKgS(fuel, 0.65, 38, 45);
  const full = propFuelFlowKgS(fuel, 1, 45, 45);
  assert.ok(idle > 0);
  assert.ok(cruise > idle);
  assert.ok(full > cruise);
  assert.ok(full <= fuel.maxFlowKgS);
});

test('fuel consumption is time-based and never becomes negative', () => {
  assert.equal(consumeFuel(1, 0.1, 5), 0.5);
  assert.equal(consumeFuel(0.1, 1, 5), 0);
  assert.equal(consumeFuel(1, -1, 5), 1);
});

test('fuel quantity converts to litres and endurance', () => {
  assert.equal(fuelLitres(72, 0.72), 100);
  assert.equal(fuelEnduranceMinutes(6, 0.001), 100);
  assert.equal(fuelEnduranceMinutes(6, 0), Infinity);
});
