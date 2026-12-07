// Simple surface wind model. Direction is the meteorological direction the wind
// comes FROM (degrees true); speed is knots. Flight dynamics use NED m/s.
const KNOT_TO_MPS = 0.514444;

export function windFrom(directionDeg, speedKt) {
  const direction = ((Number(directionDeg) % 360) + 360) % 360 * Math.PI / 180;
  const speed = Math.max(0, Number(speedKt) || 0) * KNOT_TO_MPS;
  return [-speed * Math.cos(direction), -speed * Math.sin(direction), 0];
}

export function windSpeedKt(windNED) {
  return Math.hypot(windNED[0], windNED[1]) / KNOT_TO_MPS;
}

export function windDirectionFrom(windNED) {
  if (Math.hypot(windNED[0], windNED[1]) < 1e-6) return 0;
  return (Math.atan2(-windNED[1], -windNED[0]) * 180 / Math.PI + 360) % 360;
}
