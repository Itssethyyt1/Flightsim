import test from 'node:test';
import assert from 'node:assert/strict';
import { createJetEngineState, jetThrustAvailable, stepJetEngine, remainingFuelKg } from '../js/physics/jetEngine.js';

const engine = {
  maxThrustN: 120000,
  maxFuelFlowKgS: 0.85,
  idleN1: 0.28,
  idleThrustFraction: 0.045,
  idleFuelFraction: 0.12,
  spoolUpSeconds: 5.5,
  spoolDownSeconds: 3.5,
};

test('jet engine starts at idle and increases thrust with spool', () => {
  const state = createJetEngineState(engine);
  const idle = jetThrustAvailable(engine, state);
  state.n1 = 1;
  const full = jetThrustAvailable(engine, state);
  assert.ok(idle > 0);
  assert.ok(full > idle);
  assert.ok(full <= engine.maxThrustN * 1.01);
});

test('available thrust decreases with altitude', () => {
  const state = createJetEngineState(engine);
  state.n1 = 1;
  const seaLevel = jetThrustAvailable(engine, state, { altitudeM: 0 });
  const highAltitude = jetThrustAvailable(engine, state, { altitudeM: 9000 });
  assert.ok(highAltitude < seaLevel);
});

test('spool responds gradually rather than instantly', () => {
  const state = createJetEngineState(engine);
  const first = stepJetEngine(engine, state, 1, 0, 1.225, 0.1);
  assert.ok(first.n1 > engine.idleN1);
  assert.ok(first.n1 < 0.5);
  const later = stepJetEngine(engine, state, 1, 0, 1.225, 10);
  assert.ok(later.n1 > first.n1);
});

test('fuel is consumed and remaining fuel never goes negative', () => {
  const state = createJetEngineState(engine);
  const result = stepJetEngine(engine, state, 0.8, 220, 0.38, 2);
  assert.ok(result.fuelFlowKgS > 0);
  assert.ok(result.fuelUsedKg > 0);
  assert.equal(remainingFuelKg(1, { fuelUsedKg: 4 }), 0);
  assert.ok(remainingFuelKg(100, state) < 100);
});
