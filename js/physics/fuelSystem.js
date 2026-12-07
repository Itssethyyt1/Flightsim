// Approximate Cessna 172S avgas use. This is a training-game estimate, not an engine POH.
import { clamp } from './mathUtils.js';

export function propFuelFlowKgS(fuel, throttle, rps, ratedRps) {
  const idle = fuel.idleFlowKgS ?? 0.0015;
  const maximum = fuel.maxFlowKgS ?? 0.0072;
  const power = clamp(throttle, 0, 1) ** 1.4;
  const rpmFactor = 0.4 + 0.6 * clamp(rps / Math.max(1, ratedRps), 0, 1.15);
  return (idle + (maximum - idle) * power) * rpmFactor;
}

export function consumeFuel(fuelKg, flowKgS, dt) {
  return Math.max(0, fuelKg - Math.max(0, flowKgS) * Math.max(0, dt));
}

export function fuelLitres(fuelKg, densityKgL = 0.72) {
  return Math.max(0, fuelKg) / densityKgL;
}

export function fuelEnduranceMinutes(fuelKg, flowKgS) {
  return flowKgS > 0 ? Math.max(0, fuelKg) / flowKgS / 60 : Infinity;
}
