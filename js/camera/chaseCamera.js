// Chase camera maths: follows heading with a slight lag and keeps the horizon level.
import { clamp, add, sub, scale, normalize, rotate, wrapPi } from '../physics/mathUtils.js';
import { toEcef, nedToEcef } from '../physics/geodesy.js';

export function createChaseCamera({ distance, height }) {
  let heading = null;
  let climb = 0;
  let zoom = 1;

  return {
    reset() { heading = null; },
    zoomBy(factor) { zoom = clamp(zoom * factor, 0.5, 6); },
    update(pose, dt, groundHeight = null) {
      const nose = rotate(pose.quat, [1, 0, 0]);
      const flat = Math.hypot(nose[0], nose[1]);
      const noseHeading = flat > 0.2 ? Math.atan2(nose[1], nose[0]) : heading ?? 0;
      const pitch = Math.asin(clamp(-nose[2], -1, 1));
      const blend = heading === null ? 1 : 1 - Math.exp(-dt / 0.3);
      heading = heading === null ? noseHeading : wrapPi(heading + wrapPi(noseHeading - heading) * blend);
      climb += (pitch * 0.5 - climb) * blend;

      const back = distance * zoom;
      const offset = [
        -Math.cos(heading) * Math.cos(climb) * back,
        -Math.sin(heading) * Math.cos(climb) * back,
        -(height * zoom - Math.sin(climb) * back), // NED: negative is up
      ];
      if (groundHeight !== null && pose.height - offset[2] < groundHeight + 2) {
        offset[2] = pose.height - groundHeight - 2;
      }

      const centre = toEcef(pose);
      const position = add(centre, nedToEcef(pose.lat, pose.lon, offset));
      const aim = add(centre, nedToEcef(pose.lat, pose.lon, [0, 0, -1.5]));
      const direction = normalize(sub(aim, position));
      const localUp = nedToEcef(pose.lat, pose.lon, [0, 0, -1]);
      const along = direction.reduce((s, v, i) => s + v * localUp[i], 0);
      const up = normalize(sub(localUp, scale(direction, along)));
      return { position, direction, up };
    },
  };
}
