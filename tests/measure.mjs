// Performance measurements shared by the test file and by `node tests/report.mjs`.
import { cessna172 } from '../js/aircraft/cessna172.js';
import { steadyRps } from '../js/physics/propEngine.js';
import { eulerFromQuat, DEG } from '../js/physics/mathUtils.js';
import { KT, FT, DT, trimmedStart, fly, speedPilot, altitudePilot, holdPitch } from './testPilot.mjs';

export function maxLevelSpeedKt() {
  const { state, controls } = trimmedStart({ speed: 55, height: 100 });
  controls.throttle = 1;
  fly(state, controls, 180, altitudePilot(state, controls, 100));
  return state.telemetry.tas / KT;
}

export function climbRateFpm(height = 0, casKt = 74) {
  const { state, controls } = trimmedStart({ speed: 40, height: height + 100 });
  controls.throttle = 1;
  const pilot = speedPilot(state, controls, casKt * KT);
  fly(state, controls, 60, pilot);
  const from = state.height;
  fly(state, controls, 30, pilot);
  return ((state.height - from) / 30 / FT) * 60;
}

export function glide(casKt = 68) {
  const { state, controls } = trimmedStart({ speed: 36, height: 3000 });
  controls.throttle = 0;
  const pilot = speedPilot(state, controls, casKt * KT);
  fly(state, controls, 60, pilot);
  let distance = 0;
  const from = state.height;
  fly(state, controls, 40, () => { pilot(); distance += (state.telemetry?.groundSpeed ?? 0) * DT; });
  return distance / (from - state.height);
}

// Idle power, hold altitude by raising the nose until the wing lets go.
export function stallSpeedKt(flapIndex) {
  const { state, controls } = trimmedStart({ speed: 36, height: 800, flapIndex });
  controls.throttle = 0;
  let target = eulerFromQuat(state.quat).pitch;
  let min = Infinity, warnedAt = null, stalledAt = null;
  fly(state, controls, 60, () => {
    if (stalledAt !== null) return;
    const vs = state.telemetry?.verticalSpeed ?? 0;
    target = Math.min(target + Math.max(-0.2 * vs, 0.15) * DEG * DT * 4, 25 * DEG);
    holdPitch(state, controls, target);
    const t = state.telemetry;
    if (!t) return;
    if (t.stallWarning && warnedAt === null) warnedAt = t.cas / KT;
    min = Math.min(min, t.cas);
    if (t.stalled) stalledAt = t.cas / KT;
  });
  return { min: min / KT, warnedAt, stalledAt };
}

export const staticRpm = () => steadyRps(cessna172.engine, 1, 0, 1.225) * 60;

export function rollRateDegPerSec() {
  const { state, controls } = trimmedStart({ speed: 52 });
  controls.roll = 1;
  fly(state, controls, 0.8);
  return state.omega[0] / DEG;
}
