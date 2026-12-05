// A simple scripted pilot used to measure performance in the tests.
import { clamp, eulerFromQuat, DEG, wrapPi } from '../js/physics/mathUtils.js';
import { createState, stepFlight, STILL_AIR } from '../js/physics/flightModel.js';
import { trimLevelFlight } from '../js/physics/trim.js';
import { cessna172 } from '../js/aircraft/cessna172.js';

export const KT = 0.514444;
export const FT = 0.3048;
export const DT = 1 / 120;

export function trimmedStart({ speed = 52, height = 600, flapIndex = 0, heading = 0 } = {}) {
  const t = trimLevelFlight(cessna172, speed, height, flapIndex);
  const state = createState({ lat: 0.9, lon: 0, height, heading, pitch: t.alpha, speed, rps: t.rps });
  state.flapAngle = cessna172.flaps.angles[flapIndex];
  const controls = { pitch: 0, roll: 0, yaw: 0, trim: t.trim, throttle: t.throttle, flapIndex };
  return { state, controls, trim: t };
}

export function fly(state, controls, seconds, pilot, env = STILL_AIR) {
  for (let i = 0; i < seconds / DT; i++) {
    pilot?.(i * DT);
    stepFlight(state, controls, cessna172, env, DT);
  }
  return state;
}

export const wingsLevel = (state, controls) => {
  const { roll } = eulerFromQuat(state.quat);
  controls.roll = clamp(-2 * roll - 0.6 * state.omega[0], -1, 1);
};

// Hold a pitch attitude with the elevator.
export function holdPitch(state, controls, target) {
  const { pitch } = eulerFromQuat(state.quat);
  controls.pitch = clamp(3 * (target - pitch) - 1.0 * state.omega[1], -1, 1);
  wingsLevel(state, controls);
}

// Hold a calibrated airspeed by adjusting pitch attitude.
export function speedPilot(state, controls, cas) {
  let integral = eulerFromQuat(state.quat).pitch;
  return () => {
    const error = (state.telemetry?.cas ?? cas) - cas;
    integral = clamp(integral + 0.004 * error * DT, -0.4, 0.4);
    holdPitch(state, controls, integral + clamp(0.02 * error, -0.2, 0.2));
  };
}

// Hold an altitude by commanding vertical speed through pitch.
export function altitudePilot(state, controls, height) {
  let integral = eulerFromQuat(state.quat).pitch;
  return () => {
    const vs = state.telemetry?.verticalSpeed ?? 0;
    const wanted = clamp(0.3 * (height - state.height), -4, 4);
    integral = clamp(integral + 0.01 * (wanted - vs) * DT, -0.2, 0.3);
    holdPitch(state, controls, integral + 0.02 * (wanted - vs));
  };
}

export const headingError = (state, heading) => wrapPi(heading - eulerFromQuat(state.quat).heading) / DEG;
