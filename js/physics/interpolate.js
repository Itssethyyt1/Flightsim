// Blend two physics poses so motion stays smooth at any frame rate.
import { lerp, wrapPi, quatNormalize } from './mathUtils.js';

export const copyPose = (s) => ({ lat: s.lat, lon: s.lon, height: s.height, quat: [...s.quat] });

export function interpolatePose(a, b, t) {
  const sign = a.quat.reduce((sum, v, i) => sum + v * b.quat[i], 0) < 0 ? -1 : 1;
  return {
    lat: lerp(a.lat, b.lat, t),
    lon: wrapPi(a.lon + wrapPi(b.lon - a.lon) * t),
    height: lerp(a.height, b.height, t),
    quat: quatNormalize(a.quat.map((v, i) => lerp(v, b.quat[i] * sign, t))),
  };
}
