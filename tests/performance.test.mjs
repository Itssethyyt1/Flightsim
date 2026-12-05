import test from 'node:test';
import assert from 'node:assert/strict';
import * as m from './measure.mjs';

const within = (value, lo, hi) => assert.ok(value >= lo && value <= hi, `${value.toFixed(1)} not in ${lo}..${hi}`);

test('max level speed is close to 126 knots', () => within(m.maxLevelSpeedKt(), 121, 131));
test('sea level climb is close to 730 ft/min', () => within(m.climbRateFpm(), 670, 790));
test('climb falls away with altitude', () => within(m.climbRateFpm(3000), 150, 500));
test('clean stall is close to 53 knots', () => within(m.stallSpeedKt(0).min, 50, 55));
test('full flap stall is close to 48 knots', () => within(m.stallSpeedKt(3).min, 45, 50));
test('stall warning sounds before the stall', () => {
  const s = m.stallSpeedKt(0);
  assert.ok(s.warnedAt > s.stalledAt + 2, `warned ${s.warnedAt}, stalled ${s.stalledAt}`);
});
test('glide ratio is about 9 to 1', () => within(m.glide(), 8, 10.5));
test('static rpm is in the handbook band', () => within(m.staticRpm(), 2300, 2400));
test('roll rate is brisk but not twitchy', () => within(m.rollRateDegPerSec(), 45, 65));
