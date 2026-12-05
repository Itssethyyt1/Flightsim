// Prints the model's performance next to the handbook figures.
import * as m from './measure.mjs';
const clean = m.stallSpeedKt(0), full = m.stallSpeedKt(3);
const rows = [
  ['Max level speed, sea level (KTAS)', 126, m.maxLevelSpeedKt()],
  ['Rate of climb, sea level (ft/min)', 730, m.climbRateFpm()],
  ['Stall, flaps up (KCAS)', 53, clean.min],
  ['Stall, flaps 30 (KCAS)', 48, full.min],
  ['Stall warning, flaps up (KCAS)', '58-63', clean.warnedAt],
  ['Glide ratio at 68 kt', 'about 9', m.glide()],
  ['Static RPM, full throttle', '2300-2400', m.staticRpm()],
  ['Roll rate, full aileron (deg/s)', '45-65', m.rollRateDegPerSec()],
];
console.table(rows.map(([what, handbook, sim]) => ({ what, handbook, sim: +sim.toFixed(1) })));
