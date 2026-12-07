import test from 'node:test';
import assert from 'node:assert/strict';
import { createAircraftSystems } from '../js/aircraft/aircraftSystems.js';

test('aircraft lights toggle independently and reset to a sensible parked state', () => {
  const systems = createAircraftSystems();
  assert.deepEqual(systems.state, { landing: false, navigation: true, beacon: true, strobe: false });
  assert.equal(systems.toggle('landing'), true);
  assert.equal(systems.toggle('navigation'), false);
  assert.equal(systems.toggle('beacon'), false);
  assert.equal(systems.toggle('strobe'), true);
  systems.reset();
  assert.deepEqual(systems.state, { landing: false, navigation: true, beacon: true, strobe: false });
  assert.equal(systems.toggle('unknown'), false);
});
