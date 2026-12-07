// Track-up moving map with a direct-to route, ownship symbol and destination marker.
const DEG = 180 / Math.PI;
const EARTH_RADIUS_M = 6371008.8;
const NM_METRES = 1852;
const SIZE = 220;
const CENTER = SIZE / 2;

const wrapDegrees = (value) => ((value % 360) + 360) % 360;

export function calculateNavigation(state, destination) {
  const targetLat = destination.lat * Math.PI / 180;
  const targetLon = destination.lon * Math.PI / 180;
  const dLon = targetLon - state.lon;
  const y = Math.sin(dLon) * Math.cos(targetLat);
  const x = Math.cos(state.lat) * Math.sin(targetLat)
    - Math.sin(state.lat) * Math.cos(targetLat) * Math.cos(dLon);
  const bearing = wrapDegrees(Math.atan2(y, x) * DEG);
  const dLat = targetLat - state.lat;
  const h = Math.sin(dLat / 2) ** 2
    + Math.cos(state.lat) * Math.cos(targetLat) * Math.sin(dLon / 2) ** 2;
  const distance = 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(Math.min(1, h)));
  const track = wrapDegrees(Math.atan2(state.velNED[1], state.velNED[0]) * DEG);
  return { bearing, distanceNm: distance / NM_METRES, track };
}

function pointOnMap(distanceNm, bearing, track, rangeNm) {
  const relative = (bearing - track) / DEG;
  const east = Math.sin(relative) * distanceNm;
  const north = Math.cos(relative) * distanceNm;
  const radius = 88;
  const scale = radius / rangeNm;
  return {
    x: CENTER + east * scale,
    y: CENTER - north * scale,
  };
}

const svg = (tag, attrs = {}) => {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
  return node;
};

export function createNavigationMap(root, start) {
  if (!root || !Number.isFinite(start.destinationLat) || !Number.isFinite(start.destinationLon)) {
    if (root) root.hidden = true;
    return { update() {} };
  }
  root.hidden = false;
  root.innerHTML = `
    <div class="nav-title"><span>MOVING MAP</span><b>TRACK UP · GPS</b></div>
    <svg class="moving-map" viewBox="0 0 220 220" role="img" aria-label="Track-up moving map showing aircraft and direct route to destination">
      <defs><clipPath id="moving-map-clip"><circle cx="110" cy="110" r="96"></circle></clipPath></defs>
      <circle cx="110" cy="110" r="96" class="map-boundary"></circle>
      <g clip-path="url(#moving-map-clip)">
        <circle cx="110" cy="110" r="88" class="map-range"></circle>
        <circle cx="110" cy="110" r="66" class="map-range"></circle>
        <circle cx="110" cy="110" r="44" class="map-range"></circle>
        <circle cx="110" cy="110" r="22" class="map-range"></circle>
        <path d="M110 14 V206 M14 110 H206" class="map-crosshair"></path>
        <path class="map-route" d="M110 110 L110 20"></path>
        <circle class="map-destination" cx="110" cy="20" r="5"></circle>
      </g>
      <g class="map-ownship" transform="translate(110 110)">
        <path d="M0 -12 L4 5 L0 2 L-4 5 Z"></path>
      </g>
      <text x="110" y="11" text-anchor="middle" class="map-north">N</text>
      <text x="110" y="216" text-anchor="middle" class="map-range-label">RANGE</text>
      <text x="18" y="25" class="map-range-value">-- NM</text>
    </svg>
    <div class="nav-data nav-map-data">
      <div><small>DESTINATION</small><strong class="nav-destination"></strong></div>
      <div><small>BEARING</small><strong class="nav-bearing">---</strong></div>
      <div><small>DISTANCE</small><strong class="nav-distance">---</strong></div>
      <div><small>TRACK</small><strong class="nav-track">---</strong></div>
      <div><small>MAP RANGE</small><strong class="nav-range">---</strong></div>
    </div>
    <div class="nav-guidance">Aircraft stays centred. Map rotates with your ground track; the line points directly to your destination.</div>`;
  const route = root.querySelector('.map-route');
  const destinationMarker = root.querySelector('.map-destination');
  const bearingNode = root.querySelector('.nav-bearing');
  const distanceNode = root.querySelector('.nav-distance');
  const trackNode = root.querySelector('.nav-track');
  const rangeNode = root.querySelector('.nav-range');
  const rangeLabel = root.querySelector('.map-range-value');
  const northLabel = root.querySelector('.map-north');
  root.querySelector('.nav-destination').textContent = start.arrivalCode || 'DEST';
  const destination = { lat: start.destinationLat, lon: start.destinationLon };
  let timer = 0;

  return {
    update(state) {
      if (++timer % 3) return;
      const nav = calculateNavigation(state, destination);
      const rangeNm = nav.distanceNm > 180 ? 200 : nav.distanceNm > 90 ? 100
        : nav.distanceNm > 45 ? 50 : nav.distanceNm > 18 ? 25
          : nav.distanceNm > 7 ? 10 : 5;
      const target = pointOnMap(nav.distanceNm, nav.bearing, nav.track, rangeNm);
      const dx = target.x - CENTER;
      const dy = target.y - CENTER;
      const length = Math.hypot(dx, dy);
      const edge = 87;
      const factor = length > edge ? edge / length : 1;
      const x = CENTER + dx * factor;
      const y = CENTER + dy * factor;
      route.setAttribute('d', `M${CENTER} ${CENTER} L${x.toFixed(1)} ${y.toFixed(1)}`);
      destinationMarker.setAttribute('cx', x.toFixed(1));
      destinationMarker.setAttribute('cy', y.toFixed(1));
      destinationMarker.classList.toggle('off-map', nav.distanceNm > rangeNm);
      bearingNode.textContent = `${Math.round(nav.bearing).toString().padStart(3, '0')}°`;
      distanceNode.textContent = nav.distanceNm >= 100 ? `${Math.round(nav.distanceNm)} NM` : `${nav.distanceNm.toFixed(1)} NM`;
      trackNode.textContent = `${Math.round(nav.track).toString().padStart(3, '0')}°`;
      rangeNode.textContent = `${rangeNm} NM`;
      rangeLabel.textContent = `${rangeNm} NM`;
      northLabel.setAttribute('transform', `rotate(${-nav.track} 110 110)`);
    },
  };
}
