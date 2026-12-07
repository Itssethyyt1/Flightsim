// Simplified high-bypass turbofan model for transport aircraft.
// This is a simulator model, not a certified engine deck. Values are aircraft-level
// estimates and should be tuned against published aircraft performance data.

import { clamp } from './mathUtils.js';
import { RHO0 } from './atmosphere.js';

const KNOT = 0.514444;

export function createJetEngineState(engine) {
  return {
    n1: engine.idleN1 ?? 0.28,
    fuelUsedKg: 0,
    thrustN: 0,
    fuelFlowKgS: 0,
  };
}

export function jetThrustAvailable(engine, state, { altitudeM = 0, mach = 0, temperatureK = 288.15 } = {}) {
  const densityRatio = Math.max(0.08, Math.exp(-altitudeM / 8500));
  const temperatureRatio = clamp(288.15 / Math.max(180, temperatureK), 0.65, 1.25);
  // High-bypass turbofans lose static thrust with altitude; ram recovery partly
  // offsets the loss at cruise speed. Keep the approximation bounded.
  const altitudeFactor = Math.pow(densityRatio, 0.72) * temperatureRatio;
  const ramFactor = clamp(1 + 0.22 * mach, 1, 1.18);
  const spool = clamp((state.n1 - (engine.idleN1 ?? 0.28)) /
    (1 - (engine.idleN1 ?? 0.28)), 0, 1);
  const idleFraction = engine.idleThrustFraction ?? 0.045;
  return engine.maxThrustN * (idleFraction + (1 - idleFraction) * spool) *
    altitudeFactor * ramFactor;
}

// Advance one turbofan spool/fuel step. throttle is 0..1; speed is true airspeed m/s.
export function stepJetEngine(engine, state, throttle, speedMps, densityKgM3, dt, altitudeM = 0, temperatureK = 288.15) {
  const command = clamp(throttle, 0, 1);
  const targetN1 = (engine.idleN1 ?? 0.28) +
    command * (1 - (engine.idleN1 ?? 0.28));
  const tau = targetN1 > state.n1
    ? (engine.spoolUpSeconds ?? 5.5)
    : (engine.spoolDownSeconds ?? 3.5);
  const response = 1 - Math.exp(-Math.max(0, dt) / Math.max(0.1, tau));
  state.n1 += (targetN1 - state.n1) * response;

  const mach = speedMps / 340.3;
  const thrust = jetThrustAvailable(engine, state, { altitudeM, mach, temperatureK });
  const densityFactor = clamp(densityKgM3 / RHO0, 0.08, 1.15);
  // Fuel flow interpolates from idle to maximum using corrected spool power.
  const spool = clamp((state.n1 - (engine.idleN1 ?? 0.28)) /
    (1 - (engine.idleN1 ?? 0.28)), 0, 1);
  const fuelFlow = (engine.maxFuelFlowKgS ?? 0.8) *
    ((engine.idleFuelFraction ?? 0.12) + (1 - (engine.idleFuelFraction ?? 0.12)) * spool) *
    Math.sqrt(densityFactor);
  const safeDt = Math.max(0, dt);
  state.fuelFlowKgS = fuelFlow;
  state.fuelUsedKg += fuelFlow * safeDt;
  state.thrustN = thrust;
  return { thrust, n1: state.n1, fuelFlowKgS: fuelFlow, fuelUsedKg: state.fuelUsedKg, mach };
}

export function remainingFuelKg(initialFuelKg, state) {
  return Math.max(0, initialFuelKg - state.fuelUsedKg);
}
