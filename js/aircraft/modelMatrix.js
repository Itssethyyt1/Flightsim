// Where to draw the aircraft: a 4x4 matrix in Earth-fixed axes.
// Cesium's model axes after loading a .glb are x forward, y left, z up.
import { add, scale, rotate, DEG } from '../physics/mathUtils.js';
import { toEcef, nedToEcef } from '../physics/geodesy.js';

export function modelMatrixElements(pose, model) {
  const axis = (body) => nedToEcef(pose.lat, pose.lon, rotate(pose.quat, body));
  const forward = axis([1, 0, 0]);
  const left = axis([0, -1, 0]);
  const up = axis([0, 0, -1]);

  const yaw = (model.headingOffsetDeg || 0) * DEG; // positive turns the model clockwise
  const x = add(scale(forward, Math.cos(yaw)), scale(left, -Math.sin(yaw)));
  const y = add(scale(forward, Math.sin(yaw)), scale(left, Math.cos(yaw)));
  const [of, ol, ou] = model.offset || [0, 0, 0];
  const t = [forward, left, up].reduce((sum, a, i) => add(sum, scale(a, [of, ol, ou][i])), toEcef(pose));
  const s = model.scale || 1;

  // Row-major order, matching the Cesium.Matrix4 constructor.
  return [
    x[0] * s, y[0] * s, up[0] * s, t[0],
    x[1] * s, y[1] * s, up[1] * s, t[1],
    x[2] * s, y[2] * s, up[2] * s, t[2],
    0, 0, 0, 1,
  ];
}
