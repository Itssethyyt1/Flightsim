// Search worldwide locations and build a visible flight plan on the Cesium globe.
const NOMINATIM = 'https://nominatim.openstreetmap.org/search';

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

async function geocode(query) {
  const url = new URL(NOMINATIM);
  url.search = new URLSearchParams({ q: query, format: 'jsonv2', limit: '6', addressdetails: '1' });
  const response = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error('Location search is temporarily unavailable. Try again in a moment.');
  return response.json();
}

export function createFlightPlanner(viewer) {
  const panel = element('section', 'flight-planner panel');
  panel.innerHTML = `
    <header><div><strong>FLIGHT PLANNER</strong><small>WORLDWIDE ROUTE SETUP</small></div><button type="button" class="planner-close" aria-label="Close planner">×</button></header>
    <label class="planner-field">Search anywhere
      <div class="planner-search"><input class="location-query" type="search" placeholder="City, landmark or airport…" autocomplete="off"><button class="search-location" type="button">Search</button></div>
    </label>
    <div class="search-results" aria-live="polite"></div>
    <div class="planner-route">
      <label>DEPARTURE<input class="departure-name" placeholder="Choose a search result" readonly></label>
      <label>DESTINATION<input class="destination-name" placeholder="Choose a search result" readonly></label>
    </div>
    <label class="planner-field">PASSENGERS <span class="passenger-value">120</span>
      <input class="passengers" type="range" min="1" max="189" value="120">
    </label>
    <div class="planner-summary">Select a departure and destination to create your route.</div>
    <div class="planner-actions"><button class="show-route" type="button">Show route</button><button class="set-departure" type="button" disabled>Set departure</button></div>
    <small class="planner-note">Search powered by OpenStreetMap. Scenery remains Google Photorealistic 3D Tiles where available.</small>
  `;
  document.body.append(panel);

  const $ = (selector) => panel.querySelector(selector);
  const results = $('.search-results');
  const query = $('.location-query');
  const summary = $('.planner-summary');
  const passengers = $('.passengers');
  let departure = null;
  let destination = null;
  let routeEntity = null;
  let markerEntities = [];

  function clearMarkers() {
    markerEntities.forEach((entity) => viewer.entities.remove(entity));
    markerEntities = [];
  }

  function updatePlan() {
    $('.departure-name').value = departure?.name || '';
    $('.destination-name').value = destination?.name || '';
    $('.set-departure').disabled = !departure;
    $('.passenger-value').textContent = passengers.value;
    if (departure && destination) {
      const a = Cesium.Cartesian3.fromDegrees(departure.lon, departure.lat);
      const b = Cesium.Cartesian3.fromDegrees(destination.lon, destination.lat);
      const distance = Cesium.Cartesian3.distance(a, b) / 1852;
      summary.textContent = `${Math.round(distance).toLocaleString()} NM · ${passengers.value} passengers · Route ready`;
      if (routeEntity) viewer.entities.remove(routeEntity);
      routeEntity = viewer.entities.add({
        name: 'Planned flight route',
        polyline: {
          positions: Cesium.Cartesian3.fromDegreesArray([departure.lon, departure.lat, destination.lon, destination.lat]),
          width: 4,
          material: Cesium.Color.CYAN,
          arcType: Cesium.ArcType.GEODESIC,
          clampToGround: false,
        },
      });
    } else {
      summary.textContent = 'Select a departure and destination to create your route.';
      if (routeEntity) { viewer.entities.remove(routeEntity); routeEntity = null; }
    }
  }

  function selectResult(place) {
    const item = {
      name: place.name || place.display_name.split(',')[0],
      display: place.display_name,
      lat: Number(place.lat),
      lon: Number(place.lon),
    };
    const choice = departure && !destination ? 'destination' : 'departure';
    if (choice === 'departure') departure = item;
    else destination = item;
    clearMarkers();
    for (const [point, label, colour] of [
      [departure, 'DEP', Cesium.Color.LIME],
      [destination, 'DEST', Cesium.Color.ORANGE],
    ]) {
      if (!point) continue;
      markerEntities.push(viewer.entities.add({
        name: label + ' · ' + point.name,
        position: Cesium.Cartesian3.fromDegrees(point.lon, point.lat),
        point: { pixelSize: 12, color: colour, outlineColor: Cesium.Color.BLACK, outlineWidth: 2, heightReference: Cesium.HeightReference.CLAMP_TO_GROUND },
        label: { text: label + '  ' + point.name, font: '13px sans-serif', fillColor: Cesium.Color.WHITE, outlineColor: Cesium.Color.BLACK, outlineWidth: 3, style: Cesium.LabelStyle.FILL_AND_OUTLINE, pixelOffset: new Cesium.Cartesian2(0, -20), distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 2500000) },
      }));
    }
    results.replaceChildren();
    updatePlan();
    viewer.camera.flyTo({ destination: Cesium.Cartesian3.fromDegrees(item.lon, item.lat, 180000), duration: 1.4 });
  }

  async function search() {
    const value = query.value.trim();
    if (!value) return;
    results.textContent = 'Searching the world…';
    try {
      const places = await geocode(value);
      results.replaceChildren();
      if (!places.length) { results.textContent = 'No results found. Try a nearby city or airport name.'; return; }
      places.forEach((place) => {
        const button = element('button', 'search-result');
        const title = element('strong', '', place.name || place.display_name.split(',')[0]);
        const detail = element('small', '', place.display_name);
        button.append(title, detail);
        button.addEventListener('click', () => selectResult(place));
        results.append(button);
      });
    } catch (error) {
      results.textContent = error.message;
    }
  }

  $('.search-location').addEventListener('click', search);
  query.addEventListener('keydown', (event) => { if (event.key === 'Enter') search(); });
  passengers.addEventListener('input', updatePlan);
  $('.show-route').addEventListener('click', () => {
    if (departure && destination) {
      viewer.camera.flyTo({ destination: Cesium.Rectangle.fromDegrees(
        Math.min(departure.lon, destination.lon) - 3,
        Math.min(departure.lat, destination.lat) - 3,
        Math.max(departure.lon, destination.lon) + 3,
        Math.max(departure.lat, destination.lat) + 3,
      ), duration: 1.5 });
    } else {
      viewer.camera.flyTo({ destination: Cesium.Cartesian3.fromDegrees(0, 15, 18000000), duration: 1.5 });
    }
  });
  $('.set-departure').addEventListener('click', () => {
    if (!departure) return;
    const url = new URL(location.href);
    url.searchParams.set('lat', departure.lat.toFixed(5));
    url.searchParams.set('lon', departure.lon.toFixed(5));
    url.searchParams.set('alt', '5000');
    url.searchParams.set('hdg', '90');
    location.href = url.toString();
  });
  $('.planner-close').addEventListener('click', () => panel.classList.toggle('collapsed'));

  const toggle = element('button', 'planner-toggle', '✈ Plan flight');
  toggle.type = 'button';
  toggle.addEventListener('click', () => panel.classList.toggle('collapsed'));
  document.body.append(toggle);
  updatePlan();
  return { get departure() { return departure; }, get destination() { return destination; } };
}
