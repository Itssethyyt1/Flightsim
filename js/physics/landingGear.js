// Landing-gear contact and tyre forces. Coordinates: body x forward, y right, z down;
// world velocities/forces use local north/east/down axes.
import { clamp, cross, rotate, rotateInverse, scale, sub } from './mathUtils.js';

export function computeLandingGear(aircraft, state, groundHeight, controls = {}, dt = 1 / 120) {
  const gear = aircraft.landingGear;
  if (!gear || !Number.isFinite(groundHeight)) {
    return { contact: false, forceNED: [0, 0, 0], momentBody: [0, 0, 0], wheels: [] };
  }

  const wheels = [];
  let forceNED = [0, 0, 0];
  let momentBody = [0, 0, 0];
  const brake = clamp(controls.brake ?? 0, 0, 1);
  const horizontalSpeed = Math.hypot(state.velNED[0], state.velNED[1]);

  for (const leg of gear.legs) {
    const offsetNED = rotate(state.quat, leg.position);
    const wheelHeight = state.height - offsetNED[2] - groundHeight;
    const compression = clamp(leg.wheelRadius - wheelHeight, 0, leg.maxCompression);
    if (compression <= 0) {
      wheels.push({ id: leg.id, contact: false, compression: 0, normalForce: 0 });
      continue;
    }

    // NED down velocity is positive. Damping therefore increases support while
    // descending and naturally unloads the wheel while the aircraft rebounds.
    const dampingForce = leg.damping * state.velNED[2];
    const normalForce = clamp(leg.spring * compression + dampingForce, 0, leg.maxNormalForce);
    const mu = leg.friction;
    const rolling = gear.rollingResistance ?? 0;
    const braking = brake * (gear.brakingFriction ?? 0.75);
    const frictionLimit = normalForce * (mu + rolling + braking);
    const requiredStopForce = horizontalSpeed > 1e-4
      ? aircraft.mass * horizontalSpeed / Math.max(dt, 1e-4)
      : 0;
    const frictionMagnitude = Math.min(frictionLimit, requiredStopForce);
    const frictionN = horizontalSpeed > 1e-4 ? -state.velNED[0] / horizontalSpeed * frictionMagnitude : 0;
    const frictionE = horizontalSpeed > 1e-4 ? -state.velNED[1] / horizontalSpeed * frictionMagnitude : 0;
    const wheelForce = [frictionN, frictionE, -normalForce];

    forceNED = [
      forceNED[0] + wheelForce[0],
      forceNED[1] + wheelForce[1],
      forceNED[2] + wheelForce[2],
    ];
    const forceBody = rotateInverse(state.quat, wheelForce);
    momentBody = [
      momentBody[0] + cross(leg.position, forceBody)[0],
      momentBody[1] + cross(leg.position, forceBody)[1],
      momentBody[2] + cross(leg.position, forceBody)[2],
    ];
    wheels.push({ id: leg.id, contact: true, compression, normalForce, frictionMagnitude });
  }

  const noseContact = wheels.some((wheel) => wheel.id === 'nose' && wheel.contact);
  const steeringRange = clamp((20 - horizontalSpeed) / 5, 0, 1) *
    clamp(horizontalSpeed / 2, 0, 1);
  if (noseContact && steeringRange > 0) {
    momentBody[2] += (gear.steeringMoment ?? 0) *
      clamp(controls.yaw ?? 0, -1, 1) * steeringRange;
  }

  return {
    contact: wheels.some((wheel) => wheel.contact),
    forceNED,
    momentBody,
    wheels,
    brake,
    horizontalSpeed,
  };
}
