import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateNavigation } from '../js/ui/navigationMap.js';

const close = (actual, expected, tolerance = 0.15) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} was not within ${tolerance} of ${expected}`);

test('moving-map navigation calculates a northbound destination and track', () => {
  const result = calculateNavigation(
    { lat: 0, lon: 0, velNED: [100, 0, 0] },
    { lat: 1, lon: 0 },
  );
  close(result.bearing, 0);
  close(result.track, 0);
  close(result.distanceNm, 60.04, 0.2);
});

test('moving-map navigation calculates eastbound bearing and track', () => {
  const result = calculateNavigation(
    { lat: 0, lon: 0, velNED: [0, 100, 0] },
    { lat: 0, lon: 1 },
  );
  close(result.bearing, 90);
  close(result.track, 90);
  close(result.distanceNm, 60.04, 0.2);
});

test('moving-map navigation wraps bearings across north', () => {
  const result = calculateNavigation(
    { lat: 0, lon: 0, velNED: [-1, -0.01, 0] },
    { lat: 1, lon: -0.01 },
  );
  assert.ok(result.bearing >= 0 && result.bearing < 360);
  assert.ok(result.track >= 0 && result.track < 360);
});
