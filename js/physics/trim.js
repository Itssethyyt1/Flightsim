// Find the angle of attack, elevator trim and throttle for steady level flight.
import { clamp } from './mathUtils.js';
import { atmosphere, G } from './atmosphere.js';
import { computeAero, flapEffect } from './aerodynamics.js';
import { propTorques, steadyRps } from './propEngine.js';

export function trimLevelFlight(aircraft, tas, altitude, flapIndex = 0) {
  const rho = atmosphere(altitude).density;
  const flapAngle = aircraft.flaps.angles[flapIndex];
  const flap = flapEffect(aircraft.flaps, flapAngle);
  const { aero, engine, mass } = aircraft;
  let alpha = 0.03, elevator = 0, throttle = 0.7, rps = engine.ratedRps, thrust = 0;

  for (let i = 0; i < 40; i++) {
    const out = computeAero(aircraft, {
      alpha, beta: 0, V: tas, rho, p: 0, q: 0, r: 0, aileron: 0, rudder: 0,
      elevator, flapAngle, throttle, airflow: [Math.cos(alpha), 0, Math.sin(alpha)],
    });
    const qS = 0.5 * rho * tas * tas * aircraft.geometry.S;
    const liftError = (mass * G - thrust * Math.sin(alpha)) / qS - out.CL;
    alpha = clamp(alpha + liftError / aero.CLalpha, -0.1, 0.3);

    const Cm = aero.Cm0 + flap.dCm + aero.Cmalpha * alpha;
    elevator = clamp(-Cm / (Cm > 0 ? aero.CmElevDown : aero.CmElevUp), -1, 1);

    const needed = (qS * out.CD) / Math.cos(alpha);
    let lo = 0, hi = 1;
    for (let k = 0; k < 20; k++) {
      throttle = (lo + hi) / 2;
      rps = steadyRps(engine, throttle, tas * Math.cos(alpha), rho);
      thrust = propTorques(engine, rps, throttle, tas * Math.cos(alpha), rho).thrust;
      if (thrust > needed) hi = throttle; else lo = throttle;
    }
  }
  return { alpha, trim: elevator, throttle, rps };
}
