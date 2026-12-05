// Piston engine driving a fixed-pitch propeller. RPM follows from torque balance.
import { clamp } from './mathUtils.js';
import { RHO0 } from './atmosphere.js';

const TWO_PI = 2 * Math.PI;
const poly = ([a, b, c], x) => a + b * x + c * x * x;

export function propTorques(engine, rps, throttle, axialSpeed, rho) {
  const D = engine.propDiameter;
  const n = Math.max(rps, 1);
  const J = clamp(axialSpeed / (n * D), 0, 1.6);
  const thrust = poly(engine.CT, J) * rho * n * n * D ** 4;
  const load = (poly(engine.CP, J) * rho * n * n * D ** 5) / TWO_PI;

  // Gagg-Farrar altitude lapse for a normally aspirated engine.
  const sigma = rho / RHO0;
  const lapse = Math.max(sigma - (1 - sigma) / 7.55, 0);
  const maxTorque = engine.maxPower / (TWO_PI * engine.ratedRps);
  const open = engine.idleThrottle + (1 - engine.idleThrottle) * clamp(throttle, 0, 1);
  const friction = engine.frictionTorque * (n / engine.ratedRps);
  const over = clamp((n - engine.ratedRps * 1.02) / 3, 0, 1); // soft RPM limiter
  const torque = (maxTorque + engine.frictionTorque) * open * lapse * (1 - over) - friction;
  return { thrust, torque, load };
}

export function stepPropEngine(engine, rps, throttle, axialSpeed, rho, dt) {
  const t = propTorques(engine, rps, throttle, axialSpeed, rho);
  const next = rps + ((t.torque - t.load) / (TWO_PI * engine.inertia)) * dt;
  return { rps: clamp(next, 5, engine.ratedRps * 1.15), thrust: t.thrust };
}

// RPM the engine settles at for a fixed throttle and airspeed.
export function steadyRps(engine, throttle, axialSpeed, rho) {
  let lo = 5, hi = engine.ratedRps * 1.15;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    const t = propTorques(engine, mid, throttle, axialSpeed, rho);
    if (t.torque > t.load) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}
