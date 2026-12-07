// Six-degree-of-freedom rigid-body flight model. Pure JavaScript, no Cesium.
import { clamp, add, sub, scale, length, cross, rotate, rotateInverse,
  quatFromEuler, quatMultiply, quatNormalize } from './mathUtils.js';
import { atmosphere, G, RHO0 } from './atmosphere.js';
import { movePosition } from './geodesy.js';
import { computeAero } from './aerodynamics.js';
import { stepPropEngine } from './propEngine.js';
import { computeLandingGear } from './landingGear.js';
import { eulerFromQuat } from './mathUtils.js';
import { propFuelFlowKgS, consumeFuel } from './fuelSystem.js';
import { windComponents } from '../world/weather.js';

export const STILL_AIR = { windNED: [0, 0, 0] };

export function createState({ lat, lon, height, heading, pitch = 0, speed = 0, rps = 12, fuelKg = 144 }) {
  return {
    lat, lon, height,
    velNED: [speed * Math.cos(heading), speed * Math.sin(heading), 0],
    quat: quatFromEuler(heading, pitch, 0),
    omega: [0, 0, 0], // body rates p, q, r (rad/s)
    rps,
    fuelKg,
    fuelFlowKgS: 0,
    flapAngle: 0,
    crashed: null,
    landed: false,
    telemetry: null,
  };
}

// controls: pitch/roll/yaw in -1..1 (+ = nose up / right), trim, throttle 0..1, flapIndex
export function stepFlight(state, controls, aircraft, env, dt) {
  if (state.crashed) return state;
  const air = atmosphere(state.height - (env.geoidOffset || 0));
  const { mass, inertia } = aircraft;

  const flapTarget = aircraft.flaps.angles[controls.flapIndex];
  const flapStep = aircraft.flaps.degreesPerSecond * dt;
  state.flapAngle += clamp(flapTarget - state.flapAngle, -flapStep, flapStep);

  const relative = rotateInverse(state.quat, sub(state.velNED, env.windNED));
  const V = length(relative);
  const airflow = V > 0.1 ? scale(relative, 1 / V) : [1, 0, 0];
  const alpha = V > 0.5 ? Math.atan2(relative[2], relative[0]) : 0;
  const beta = V > 0.5 ? Math.asin(clamp(relative[1] / V, -1, 1)) : 0;
  const [p, q, r] = state.omega;

  const aero = computeAero(aircraft, {
    alpha, beta, V, rho: air.density, p, q, r, airflow,
    elevator: clamp(controls.pitch + controls.trim, -1, 1),
    aileron: clamp(controls.roll, -1, 1),
    rudder: clamp(controls.yaw, -1, 1),
    flapAngle: state.flapAngle,
    throttle: controls.throttle,
  });

  let engine;
  if (state.fuelKg > 0) {
    engine = stepPropEngine(aircraft.engine, state.rps, controls.throttle,
      Math.max(relative[0], 0), air.density, dt);
    state.rps = engine.rps;
    state.fuelFlowKgS = propFuelFlowKgS(aircraft.fuel, controls.throttle, state.rps,
      aircraft.engine.ratedRps);
    state.fuelKg = consumeFuel(state.fuelKg, state.fuelFlowKgS, dt);
  } else {
    // Fuel starvation stops combustion; the propeller and engine spool down naturally.
    state.rps *= Math.exp(-Math.max(0, dt) / 4);
    state.fuelFlowKgS = 0;
    engine = { thrust: 0 };
  }

  const bodyForce = [aero.force[0] + engine.thrust, aero.force[1], aero.force[2]];
  const gear = computeLandingGear(aircraft, state, env.groundHeight, controls, dt);
  const accel = add(add(scale(rotate(state.quat, bodyForce), 1 / mass),
    scale(gear.forceNED, 1 / mass)), [0, 0, G]);

  // Euler's rotation equations with a diagonal inertia tensor.
  const H = [inertia[0] * p, inertia[1] * q, inertia[2] * r];
  const net = sub(add(aero.moment, gear.momentBody), cross(state.omega, H));
  state.omega = state.omega.map((w, i) => w + (net[i] / inertia[i]) * dt);

  state.velNED = add(state.velNED, scale(accel, dt));
  movePosition(state, state.velNED, dt);
  if (gear.contact && Number.isFinite(env.groundHeight)) {
    state.height = Math.max(state.height, env.groundHeight + aircraft.geometry.groundClearance);
  }

  const dq = quatMultiply(state.quat, [0, ...state.omega]);
  state.quat = quatNormalize(state.quat.map((v, i) => v + 0.5 * dq[i] * dt));

  // Wind components are reported relative to the aircraft's current heading.
  const wind = windComponents(env.windNED, eulerFromQuat(state.quat).heading);

  // Load factor: what a pilot feels along the body "up" axis.
  state.telemetry = {
    tas: V,
    cas: V * Math.sqrt(air.density / RHO0),
    groundSpeed: Math.hypot(state.velNED[0], state.velNED[1]),
    ...wind,
    verticalSpeed: -state.velNED[2],
    alpha, beta,
    loadFactor: -bodyForce[2] / (mass * G),
    thrust: engine.thrust,
    rpm: state.rps * 60,
    fuelKg: state.fuelKg,
    fuelFlowKgS: state.fuelFlowKgS,
    stalled: aero.stalled,
    stallWarning: aero.stallWarning,
    CL: aero.CL, CD: aero.CD,
    gearContact: gear.contact,
    brake: gear.brake,
  };
  return state;
}

// Resolve touchdown. A high sink rate, excessive speed or steep bank is a crash;
// a controlled touchdown leaves the aircraft rolling on its landing gear.
export function checkGroundContact(state, groundHeight, aircraft) {
  if (state.crashed || groundHeight == null) return false;
  const agl = state.height - groundHeight;
  if (agl > aircraft.geometry.groundClearance + 0.25) {
    state.landed = false;
    return false;
  }
  if (agl > aircraft.geometry.groundClearance || state.landed) return false;

  const sinkRate = Math.max(0, state.velNED[2]);
  const groundSpeed = Math.hypot(state.velNED[0], state.velNED[1]);
  const { roll } = eulerFromQuat(state.quat);
  const hardTouchdown = sinkRate > (aircraft.landingGear?.maxTouchdownSinkRate ?? 3.2) ||
    groundSpeed > (aircraft.landingGear?.maxLandingSpeed ?? 40) ||
    Math.abs(roll) > (aircraft.landingGear?.maxTouchdownBank ?? 15 * Math.PI / 180);

  if (hardTouchdown) {
    state.crashed = 'Hard landing';
    return 'crash';
  }

  state.landed = true;
  state.height = groundHeight + aircraft.geometry.groundClearance;
  state.velNED[2] = 0;
  return 'landed';
}
