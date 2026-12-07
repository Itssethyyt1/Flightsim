// Landing-gear contact and tyre forces. Coordinates: body x forward, y right, z down;
// world velocities/forces use local north/east/down axes.
import { clamp, cross, rotate, rotateInverse } from './mathUtils.js';

export function computeLandingGear(aircraft, state, groundHeight, controls = {}, dt = 1 / 120) {
  const gear = aircraft.landingGear;
  if (!gear || !Number.isFinite(groundHeight)) {
    return { contact: false, forceNED: [0, 0, 0], momentBody: [0, 0, 0], wheels: [] };
  }

  const brake = clamp(controls.brake ?? 0, 0, 1);
  const horizontalSpeed = Math.hypot(state.velNED[0], state.velNED[1]);
  const rolling = gear.rollingResistance ?? 0;
  const braking = brake * (gear.brakingFriction ?? 0.75);

  // First pass: calculate suspension loads and each tyre's friction capacity.
  const contacts = gear.legs.map((leg) => {
    const offsetNED = rotate(state.quat, leg.position);
    const wheelHeight = state.height - offsetNED[2] - groundHeight;
    const compression = clamp(leg.wheelRadius - wheelHeight, 0, leg.maxCompression);
    const dampingForce = leg.damping * state.velNED[2];
    const normalForce = compression > 0
      ? clamp(leg.spring * compression + dampingForce, 0, leg.maxNormalForce)
      : 0;
    const frictionLimit = normalForce * (leg.friction + rolling + braking);
    return { leg, compression, normalForce, frictionLimit, offsetNED };
  });

  const totalFrictionLimit = contacts.reduce((sum, item) => sum + item.frictionLimit, 0);
  const requiredStopForce = horizontalSpeed > 1e-4
    ? aircraft.mass * horizontalSpeed / Math.max(dt, 1e-4)
    : 0;
  // Distribute the requested braking force across the wheels in proportion to
  // their available grip. The combined tyres can never apply more than m*v/dt.
  const totalFriction = Math.min(totalFrictionLimit, requiredStopForce);

  let forceNED = [0, 0, 0];
  let momentBody = [0, 0, 0];
  const wheels = [];

  for (const item of contacts) {
    const { leg, compression, normalForce, frictionLimit } = item;
    const frictionMagnitude = totalFrictionLimit > 0
      ? totalFriction * frictionLimit / totalFrictionLimit
      : 0;
    const frictionN = horizontalSpeed > 1e-4
      ? -state.velNED[0] / horizontalSpeed * frictionMagnitude : 0;
    const frictionE = horizontalSpeed > 1e-4
      ? -state.velNED[1] / horizontalSpeed * frictionMagnitude : 0;
    const wheelForce = [frictionN, frictionE, -normalForce];

    forceNED = [
      forceNED[0] + wheelForce[0],
      forceNED[1] + wheelForce[1],
      forceNED[2] + wheelForce[2],
    ];
    const forceBody = rotateInverse(state.quat, wheelForce);
    const wheelMoment = cross(leg.position, forceBody);
    momentBody = [
      momentBody[0] + wheelMoment[0],
      momentBody[1] + wheelMoment[1],
      momentBody[2] + wheelMoment[2],
    ];
    wheels.push({
      id: leg.id,
      contact: compression > 0,
      compression,
      normalForce,
      frictionMagnitude,
    });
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
    frictionCapacity: totalFrictionLimit,
    frictionApplied: totalFriction,
  };
}
