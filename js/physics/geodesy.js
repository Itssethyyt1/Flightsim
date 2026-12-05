// WGS84 helpers. Angles in radians, distances in metres.
const A = 6378137.0;
const E2 = 0.00669437999014;

export function radii(lat) {
  const s2 = Math.sin(lat) ** 2;
  const prime = A / Math.sqrt(1 - E2 * s2);
  const meridian = (A * (1 - E2)) / Math.pow(1 - E2 * s2, 1.5);
  return { prime, meridian };
}

// Advance a position by a north/east/down velocity.
export function movePosition(pos, velNED, dt) {
  const { prime, meridian } = radii(pos.lat);
  pos.lat += (velNED[0] * dt) / (meridian + pos.height);
  const cosLat = Math.max(Math.cos(pos.lat), 1e-4);
  pos.lon += (velNED[1] * dt) / ((prime + pos.height) * cosLat);
  const limit = 89.9 * (Math.PI / 180);
  pos.lat = Math.max(-limit, Math.min(limit, pos.lat));
  if (pos.lon > Math.PI) pos.lon -= 2 * Math.PI;
  if (pos.lon < -Math.PI) pos.lon += 2 * Math.PI;
  pos.height -= velNED[2] * dt;
}

export function toEcef({ lat, lon, height }) {
  const { prime } = radii(lat);
  const c = Math.cos(lat);
  return [
    (prime + height) * c * Math.cos(lon),
    (prime + height) * c * Math.sin(lon),
    (prime * (1 - E2) + height) * Math.sin(lat),
  ];
}

// Convert a local north/east/down vector at (lat, lon) into Earth-fixed axes.
export function nedToEcef(lat, lon, [n, e, d]) {
  const sLat = Math.sin(lat), cLat = Math.cos(lat);
  const sLon = Math.sin(lon), cLon = Math.cos(lon);
  return [
    -sLat * cLon * n - sLon * e - cLat * cLon * d,
    -sLat * sLon * n + cLon * e - cLat * sLon * d,
    cLat * n - sLat * d,
  ];
}
