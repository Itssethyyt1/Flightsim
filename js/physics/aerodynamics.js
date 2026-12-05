// Aerodynamic forces and moments in body axes (x forward, y right, z down).
import { DEG, clamp, lerp, smoothstep } from './mathUtils.js';

const ROUNDING = 4 * DEG; // width of the rounded top of the lift curve
const BREAK = 9 * DEG;    // how quickly lift is lost beyond the peak

// Interpolate a flap table entry by the current (moving) flap angle.
export function flapEffect(flaps, angle) {
  const a = flaps.angles;
  let i = 0;
  while (i < a.length - 2 && angle > a[i + 1]) i++;
  const t = clamp((angle - a[i]) / (a[i + 1] - a[i]), 0, 1);
  const pick = (k) => lerp(flaps[k][i], flaps[k][i + 1], t);
  return { dCL: pick('dCL'), dCLmax: pick('dCLmax'), dCD: pick('dCD'), dCm: pick('dCm') };
}

export function stallAngle(aero, flap) {
  return (aero.CLmax + flap.dCLmax - aero.CL0 - flap.dCL) / aero.CLalpha + ROUNDING / 2;
}

export function liftCoefficient(aero, flap, alpha) {
  const CL0 = aero.CL0 + flap.dCL;
  const peak = stallAngle(aero, flap);
  const negPeak = (aero.CLmin - CL0) / aero.CLalpha - ROUNDING / 2;
  const flatPlate = 1.15 * Math.sin(2 * alpha);

  const positive = alpha >= (peak + negPeak) / 2;
  const edge = positive ? peak : negPeak;
  const top = positive ? aero.CLmax + flap.dCLmax : aero.CLmin;
  const past = positive ? alpha - edge : edge - alpha;

  let CL;
  if (past <= -ROUNDING) CL = CL0 + aero.CLalpha * alpha;
  else if (past <= 0) CL = top - Math.sign(top) * (aero.CLalpha * past * past) / (2 * ROUNDING);
  else CL = lerp(top, flatPlate, smoothstep(0, BREAK, past));

  return { CL, stallBlend: smoothstep(0, BREAK * 0.6, past), peak };
}

export function computeAero(aircraft, s) {
  const { aero, geometry } = aircraft;
  const { S, b, c } = geometry;
  const { alpha, beta, V, rho, p, q, r, elevator, aileron, rudder, flapAngle, airflow,
    throttle = 1 } = s;
  const flap = flapEffect(aircraft.flaps, flapAngle);
  const lift = liftCoefficient(aero, flap, alpha);
  const stall = lift.stallBlend;

  const qbar = 0.5 * rho * V * V;
  const damp = 0.25 * rho * V * S; // damping terms stay finite at zero airspeed
  const elevCm = elevator >= 0 ? aero.CmElevUp : aero.CmElevDown;
  const b2 = clamp(beta, -0.5, 0.5);

  const CL = lift.CL - aero.CLElevator * elevator * (1 - stall);
  const CD =
    aero.CD0 + flap.dCD +
    aero.K * Math.min(CL * CL, 4) * (1 - stall) +
    stall * 1.6 * Math.sin(alpha) ** 2 +
    aero.CDbeta * beta * beta +
    aero.CDidle * (1 - clamp(throttle * 3, 0, 1)); // windmilling propeller

  const liftForce = qbar * S * CL + damp * c * aero.CLq * q;
  const dragForce = qbar * S * CD;
  const sideForce = qbar * S * (aero.CYbeta * b2 + aero.CYrudder * rudder);

  // Drag opposes the airflow; lift is perpendicular to it in the x-z plane.
  const [ux, uy, uz] = airflow;
  const force = [
    liftForce * Math.sin(alpha) - dragForce * ux,
    sideForce - dragForce * uy,
    -liftForce * Math.cos(alpha) - dragForce * uz,
  ];

  const Clp = lerp(aero.Clp, aero.ClpStalled, stall);
  const roll =
    qbar * S * b * (aero.Clbeta * b2 + aero.ClAileron * aileron * (1 - 0.6 * stall)
      + aero.ClRudder * rudder - aero.stallWingDrop * stall) +
    damp * b * b * (Clp * p + aero.Clr * r);
  const pitch =
    qbar * S * c * (aero.Cm0 + flap.dCm + aero.Cmalpha * clamp(alpha, -0.6, 0.6)
      + elevCm * elevator * (1 - 0.35 * stall)) +
    damp * c * c * aero.Cmq * q;
  const yaw =
    qbar * S * b * (aero.Cnbeta * b2 + aero.CnAileron * aileron + aero.CnRudder * rudder) +
    damp * b * b * (aero.Cnp * p + aero.Cnr * r);

  return {
    force,
    moment: [roll, pitch, yaw],
    CL, CD,
    stalled: alpha > lift.peak + 1 * DEG || stall > 0.15,
    stallWarning: V > 8 && alpha > lift.peak - aero.stallWarningMargin,
  };
}
