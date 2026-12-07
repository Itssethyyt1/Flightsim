import test from 'node:test';
import assert from 'node:assert/strict';
import { quatFromEuler } from '../js/physics/mathUtils.js';
import { computeLandingGear } from '../js/physics/landingGear.js';

const aircraft = {
  mass: 1100,
  landingGear: {
    rollingResistance: 0.025,
    brakingFriction: 0.75,
    steeringMoment: 1800,
    legs: [
      { id: 'nose', position: [1.4, 0, 0.92], wheelRadius: 0.32, maxCompression: 0.18, spring: 80000, damping: 12000, maxNormalForce: 18000, friction: 0.65 },
      { id: 'left', position: [-0.8, -1.1, 0.9], wheelRadius: 0.34, maxCompression: 0.2, spring: 90000, damping: 14000, maxNormalForce: 26000, friction: 0.7 },
      { id: 'right', position: [-0.8, 1.1, 0.9], wheelRadius: 0.34, maxCompression: 0.2, spring: 90000, damping: 14000, maxNormalForce: 26000, friction: 0.7 },
    ],
  },
};

function state(height, speed = 0, down = 0) {
  return {
    height,
    velNED: [speed, 0, down],
    quat: quatFromEuler(0, 0, 0),
  };
}

test('gear reports no contact while wheels are above the surface', () => {
  const result = computeLandingGear(aircraft, state(10), 0);
  assert.equal(result.contact, false);
  assert.deepEqual(result.forceNED, [0, 0, 0]);
});

test('gear struts generate upward support when compressed', () => {
  const result = computeLandingGear(aircraft, state(0.8, 0, 0.4), 0);
  assert.equal(result.contact, true);
  assert.ok(result.forceNED[2] < 0);
  assert.ok(result.wheels.some((wheel) => wheel.normalForce > 0));
});

test('brakes increase available tyre friction', () => {
  const moving = state(0.8, 30, 0);
  const free = computeLandingGear(aircraft, moving, 0, { brake: 0 });
  const braking = computeLandingGear(aircraft, moving, 0, { brake: 1 });
  assert.ok(Math.hypot(braking.forceNED[0], braking.forceNED[1]) >
    Math.hypot(free.forceNED[0], free.forceNED[1]));
});

test('no ground force is applied when no ground height is available', () => {
  const result = computeLandingGear(aircraft, state(0.8, 20), null);
  assert.equal(result.contact, false);
  assert.deepEqual(result.forceNED, [0, 0, 0]);
});

test('nose-wheel steering creates a yaw moment while taxiing', () => {
  const taxiState = state(1.22, 5, 0);
  const right = computeLandingGear(aircraft, taxiState, 0, { yaw: 1 });
  const left = computeLandingGear(aircraft, taxiState, 0, { yaw: -1 });
  assert.ok(right.wheels.some((wheel) => wheel.id === 'nose' && wheel.contact));
  assert.ok(right.momentBody[2] > 0);
  assert.ok(left.momentBody[2] < 0);
});

test('nose-wheel steering is inactive at standstill', () => {
  const stopped = computeLandingGear(aircraft, state(1.22, 0, 0), 0, { yaw: 1 });
  assert.equal(stopped.momentBody[2], 0);
});

test('combined tyre braking force is capped at the aircraft stopping requirement', () => {
  const moving = state(0.8, 30, 0);
  const result = computeLandingGear(aircraft, moving, 0, { brake: 1 }, 1 / 120);
  const requiredStopForce = aircraft.mass * 30 / (1 / 120);
  assert.ok(result.frictionApplied <= requiredStopForce + 1e-6);
  const wheelTotal = result.wheels.reduce((sum, wheel) => sum + wheel.frictionMagnitude, 0);
  assert.ok(Math.abs(wheelTotal - result.frictionApplied) < 1e-6);
});
