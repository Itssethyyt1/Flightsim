// Compact pilot navigation display: relative bearing, distance and track guidance.
const RAD_TO_DEG = 180 / Math.PI;
const NM_METRES = 1852;
function wrapDegrees(value) { return ((value % 360) + 360) % 360; }

export function createNavigationMap(root, start) {
  if (!root || !Number.isFinite(start.destinationLat) || !Number.isFinite(start.destinationLon)) {
    if (root) root.hidden = true;
    return { update() {} };
  }
  root.hidden = false;
  root.innerHTML = `
    <div class="nav-title"><span>FLIGHT NAVIGATION</span><b>GPS</b></div>
    <div class="nav-content">
      <svg class="nav-compass" viewBox="0 0 160 160" role="img" aria-label="Destination direction relative to aircraft">
        <circle cx="80" cy="80" r="70" class="nav-ring"></circle>
        <circle cx="80" cy="80" r="54" class="nav-inner-ring"></circle>
        <text x="80" y="17" text-anchor="middle">N</text><text x="143" y="84" text-anchor="middle">E</text>
        <text x="80" y="153" text-anchor="middle">S</text><text x="17" y="84" text-anchor="middle">W</text>
        <g class="nav-pointer"><path d="M80 31 L69 91 L80 82 L91 91 Z" class="nav-arrow"></path><circle cx="80" cy="80" r="5" class="nav-centre"></circle></g>
      </svg>
      <div class="nav-data">
        <small>DESTINATION</small><strong class="nav-destination"></strong>
        <small>BEARING</small><strong class="nav-bearing">---</strong>
        <small>DISTANCE</small><strong class="nav-distance">---</strong>
        <small>TRACK</small><strong class="nav-track">---</strong>
      </div>
    </div>
    <div class="nav-guidance">Follow the pointer to the destination. This is direct-to GPS guidance, not an ATC clearance.</div>`;
  const pointer = root.querySelector('.nav-pointer');
  const bearingNode = root.querySelector('.nav-bearing');
  const distanceNode = root.querySelector('.nav-distance');
  const trackNode = root.querySelector('.nav-track');
  root.querySelector('.nav-destination').textContent = start.arrivalCode || 'DEST';
  const targetLat = start.destinationLat * Math.PI / 180;
  const targetLon = start.destinationLon * Math.PI / 180;
  let timer = 0;
  return {
    update(state) {
      if (++timer % 6) return;
      const lat = state.lat, lon = state.lon;
      const dLon = targetLon - lon;
      const y = Math.sin(dLon) * Math.cos(targetLat);
      const x = Math.cos(lat) * Math.sin(targetLat) - Math.sin(lat) * Math.cos(targetLat) * Math.cos(dLon);
      const bearing = wrapDegrees(Math.atan2(y, x) * RAD_TO_DEG);
      const dLat = targetLat - lat;
      const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat) * Math.cos(targetLat) * Math.sin(dLon / 2) ** 2;
      const distance = 2 * 6371008.8 * Math.asin(Math.sqrt(Math.min(1, h)));
      const track = wrapDegrees(Math.atan2(state.velNED[1], state.velNED[0]) * RAD_TO_DEG);
      pointer.setAttribute('transform', `rotate(${wrapDegrees(bearing - track)} 80 80)`);
      bearingNode.textContent = `${Math.round(bearing).toString().padStart(3, '0')}°`;
      distanceNode.textContent = distance / NM_METRES >= 100 ? `${Math.round(distance / NM_METRES)} NM` : `${(distance / NM_METRES).toFixed(1)} NM`;
      trackNode.textContent = `${Math.round(track).toString().padStart(3, '0')}°`;
    },
  };
}
