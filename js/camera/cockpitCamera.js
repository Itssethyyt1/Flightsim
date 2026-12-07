// Pilot-eye camera for the Cessna 172. Offsets are in aircraft body axes.
import { add, normalize, rotate } from '../physics/mathUtils.js';
import { toEcef, nedToEcef } from '../physics/geodesy.js';

export function cockpitCameraView(pose) {
  const bodyToEcef = (v) => nedToEcef(pose.lat, pose.lon, rotate(pose.quat, v));
  const position = add(toEcef(pose), bodyToEcef([0.18, 0, -0.52]));
  const direction = normalize(bodyToEcef([1, 0, -0.025]));
  const up = normalize(bodyToEcef([0, 0, -1]));
  return { position, direction, up };
}
