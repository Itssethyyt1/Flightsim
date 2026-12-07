// Curated real-world airport pairs. Passenger loads are illustrative estimates, not live airline data.
const AIRPORTS = [
  { code: 'BHX', name: 'Birmingham', country: 'United Kingdom', lat: 52.4539, lon: -1.7480 },
  { code: 'LHR', name: 'London Heathrow', country: 'United Kingdom', lat: 51.4700, lon: -0.4543 },
  { code: 'MAN', name: 'Manchester', country: 'United Kingdom', lat: 53.3537, lon: -2.2750 },
  { code: 'EDI', name: 'Edinburgh', country: 'United Kingdom', lat: 55.9500, lon: -3.3725 },
  { code: 'CDG', name: 'Paris Charles de Gaulle', country: 'France', lat: 49.0097, lon: 2.5479 },
  { code: 'AMS', name: 'Amsterdam Schiphol', country: 'Netherlands', lat: 52.3105, lon: 4.7683 },
  { code: 'FRA', name: 'Frankfurt', country: 'Germany', lat: 50.0379, lon: 8.5622 },
  { code: 'MAD', name: 'Madrid', country: 'Spain', lat: 40.4983, lon: -3.5676 },
  { code: 'FCO', name: 'Rome Fiumicino', country: 'Italy', lat: 41.8003, lon: 12.2389 },
  { code: 'IST', name: 'Istanbul', country: 'Türkiye', lat: 41.2753, lon: 28.7519 },
  { code: 'JFK', name: 'New York JFK', country: 'United States', lat: 40.6413, lon: -73.7781 },
  { code: 'LAX', name: 'Los Angeles', country: 'United States', lat: 33.9416, lon: -118.4085 },
  { code: 'ORD', name: 'Chicago O’Hare', country: 'United States', lat: 41.9742, lon: -87.9073 },
  { code: 'MIA', name: 'Miami', country: 'United States', lat: 25.7959, lon: -80.2870 },
  { code: 'YYZ', name: 'Toronto Pearson', country: 'Canada', lat: 43.6777, lon: -79.6248 },
  { code: 'MEX', name: 'Mexico City', country: 'Mexico', lat: 19.4361, lon: -99.0719 },
  { code: 'GRU', name: 'São Paulo Guarulhos', country: 'Brazil', lat: -23.4356, lon: -46.4731 },
  { code: 'DXB', name: 'Dubai', country: 'UAE', lat: 25.2532, lon: 55.3657 },
  { code: 'DOH', name: 'Doha', country: 'Qatar', lat: 25.2731, lon: 51.6081 },
  { code: 'DEL', name: 'Delhi', country: 'India', lat: 28.5562, lon: 77.1000 },
  { code: 'SIN', name: 'Singapore Changi', country: 'Singapore', lat: 1.3644, lon: 103.9915 },
  { code: 'HKG', name: 'Hong Kong', country: 'Hong Kong', lat: 22.3080, lon: 113.9185 },
  { code: 'HND', name: 'Tokyo Haneda', country: 'Japan', lat: 35.5494, lon: 139.7798 },
  { code: 'ICN', name: 'Seoul Incheon', country: 'South Korea', lat: 37.4602, lon: 126.4407 },
  { code: 'SYD', name: 'Sydney', country: 'Australia', lat: -33.9399, lon: 151.1753 },
  { code: 'AKL', name: 'Auckland', country: 'New Zealand', lat: -37.0082, lon: 174.7850 },
  { code: 'JNB', name: 'Johannesburg', country: 'South Africa', lat: -26.1337, lon: 28.2420 },
  { code: 'CAI', name: 'Cairo', country: 'Egypt', lat: 30.1219, lon: 31.4056 },
];

const ROUTE_PAIRS = [
  ['BHX','AMS'], ['BHX','CDG'], ['BHX','DUB'], ['BHX','EDI'],
  ['MAN','AMS'], ['MAN','CDG'], ['MAN','EDI'], ['MAN','LHR'],
  ['LHR','AMS'], ['LHR','CDG'], ['LHR','FRA'], ['LHR','FCO'], ['LHR','MAD'],
  ['LHR','JFK'], ['LHR','DXB'], ['LHR','DOH'], ['LHR','SIN'], ['LHR','HND'],
  ['AMS','JFK'], ['AMS','FRA'], ['CDG','JFK'], ['FRA','DXB'], ['DXB','SIN'],
  ['SIN','SYD'], ['HND','ICN'], ['JFK','LAX'], ['JFK','MIA'], ['YYZ','JFK'],
];

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function initialBearingDeg(a, b) {
  const lat1 = a.lat * Math.PI / 180, lat2 = b.lat * Math.PI / 180;
  const dLon = (b.lon - a.lon) * Math.PI / 180;
  const y = Math.sin(dLon) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
  return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
}

function distanceNm(a, b) {
  const start = Cesium.Cartographic.fromDegrees(a.lon, a.lat);
  const end = Cesium.Cartographic.fromDegrees(b.lon, b.lat);
  return new Cesium.EllipsoidGeodesic(start, end).surfaceDistance / 1852;
}

export function createFlightPlanner(viewer) {
  const panel = element('section', 'flight-planner panel');
  panel.innerHTML = `
    <header><div><strong>AVAILABLE FLIGHTS</strong><small>WORLDWIDE ROUTE BOARD</small></div><button type="button" class="planner-close" aria-label="Close routes">×</button></header>
    <div class="route-toolbar"><input class="route-search" type="search" placeholder="Search routes or airports…" aria-label="Search available routes"><button class="refresh-routes" type="button">↻ Refresh</button></div>
    <div class="route-list" aria-live="polite"></div>
    <div class="selected-route">Choose one of the available flights to view its route and passenger numbers.</div>
    <div class="planner-actions"><button class="show-route" type="button" disabled>View route</button><button class="set-departure" type="button" disabled>Start flight</button></div>
    <small class="planner-note">Routes refresh with new destinations and passenger loads. Airport list is a starter network and can be expanded.</small>
  `;
  document.body.append(panel);

  const $ = (selector) => panel.querySelector(selector);
  const list = $('.route-list');
  const search = $('.route-search');
  let routes = [];
  let selected = null;
  let routeEntity = null;
  let markerEntities = [];

  function clearMapRoute() {
    if (routeEntity) viewer.entities.remove(routeEntity);
    routeEntity = null;
    markerEntities.forEach((entity) => viewer.entities.remove(entity));
    markerEntities = [];
  }

  function showSelectedRoute() {
    clearMapRoute();
    if (!selected) return;
    const { from, to } = selected;
    routeEntity = viewer.entities.add({
      name: `${from.code} → ${to.code}`,
      polyline: {
        positions: Cesium.Cartesian3.fromDegreesArray([from.lon, from.lat, to.lon, to.lat]),
        width: 4,
        material: Cesium.Color.CYAN,
        arcType: Cesium.ArcType.GEODESIC,
      },
    });
    for (const [airport, label, colour] of [
      [from, 'DEPARTURE', Cesium.Color.LIME],
      [to, 'ARRIVAL', Cesium.Color.ORANGE],
    ]) {
      markerEntities.push(viewer.entities.add({
        name: `${label}: ${airport.name}`,
        position: Cesium.Cartesian3.fromDegrees(airport.lon, airport.lat),
        point: { pixelSize: 11, color: colour, outlineColor: Cesium.Color.BLACK, outlineWidth: 2 },
        label: { text: `${airport.code} · ${airport.name}`, font: '13px sans-serif', fillColor: Cesium.Color.WHITE, outlineColor: Cesium.Color.BLACK, outlineWidth: 3, style: Cesium.LabelStyle.FILL_AND_OUTLINE, pixelOffset: new Cesium.Cartesian2(0, -20), distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 3000000) },
      }));
    }
    const west = Math.min(from.lon, to.lon), east = Math.max(from.lon, to.lon);
    const south = Math.min(from.lat, to.lat), north = Math.max(from.lat, to.lat);
    if (east - west > 180) {
      viewer.camera.flyTo({ destination: Cesium.Cartesian3.fromDegrees(from.lon, from.lat, 9000000), duration: 1.3 });
    } else {
      viewer.camera.flyTo({ destination: Cesium.Rectangle.fromDegrees(
        Math.max(-179.9, west - 5), Math.max(-80, south - 5),
        Math.min(179.9, east + 5), Math.min(80, north + 5),
      ), duration: 1.3 });
    }
  }

  function selectRoute(route) {
    selected = route;
    list.querySelectorAll('.route-card').forEach((card) => {
      const active = card.dataset.routeId === route.id;
      card.classList.toggle('selected', active);
      card.setAttribute('aria-pressed', String(active));
    });
    $('.selected-route').textContent =
      `${route.from.name} (${route.from.code}) → ${route.to.name} (${route.to.code}) · ${route.passengers} passengers · ${Math.round(route.distance).toLocaleString()} NM`;
    $('.show-route').disabled = false;
    $('.set-departure').disabled = false;
    showSelectedRoute();
  }

  function renderRoutes() {
    const term = search.value.trim().toLowerCase();
    list.replaceChildren();
    const visible = routes.filter((route) => {
      const text = [route.from.name, route.from.code, route.from.country, route.to.name, route.to.code, route.to.country].join(' ').toLowerCase();
      return text.includes(term);
    });
    if (!visible.length) {
      list.append(element('p', 'no-routes', 'No matching routes in this refresh. Try another airport or refresh the board.'));
      return;
    }
    visible.forEach((route) => {
      const card = element('button', 'route-card');
      card.type = 'button';
      card.dataset.routeId = route.id;
      card.setAttribute('aria-pressed', String(selected?.id === route.id));
      if (selected?.id === route.id) card.classList.add('selected');
      const top = element('span', 'route-card-top', `${route.from.code}  →  ${route.to.code}`);
      const cities = element('span', 'route-cities', `${route.from.name} → ${route.to.name}`);
      const meta = element('span', 'route-meta', `${Math.round(route.distance).toLocaleString()} NM  ·  ${route.passengers} passengers`);
      card.append(top, cities, meta);
      card.addEventListener('click', () => selectRoute(route));
      list.append(card);
    });
  }

  function refreshRoutes() {
    const shuffled = [...ROUTE_PAIRS].sort(() => Math.random() - 0.5);
    const next = shuffled.slice(0, 7).map(([fromCode, toCode], index) => {
      const from = AIRPORTS.find((airport) => airport.code === fromCode);
      const to = AIRPORTS.find((airport) => airport.code === toCode);
      const distance = distanceNm(from, to);
      return {
        id: `${from.code}-${to.code}-${Date.now()}-${index}`,
        from, to, distance,
        passengers: Math.max(18, Math.min(189, Math.round(35 + Math.random() * 154))),
      };
    });
    routes = next;
    selected = null;
    clearMapRoute();
    $('.selected-route').textContent = 'Choose one of the available flights to view its route and passenger numbers.';
    $('.show-route').disabled = true;
    $('.set-departure').disabled = true;
    renderRoutes();
  }

  $('.refresh-routes').addEventListener('click', refreshRoutes);
  search.addEventListener('input', renderRoutes);
  $('.show-route').addEventListener('click', showSelectedRoute);
  $('.set-departure').addEventListener('click', () => {
    if (!selected) return;
    const url = new URL(location.href);
    url.searchParams.set('lat', selected.from.lat.toFixed(5));
    url.searchParams.set('lon', selected.from.lon.toFixed(5));
    url.searchParams.set('alt', '5000');
    url.searchParams.set('hdg', initialBearingDeg(selected.from, selected.to).toFixed(1));
    url.searchParams.set('route', `${selected.from.code}-${selected.to.code}`);
    url.searchParams.set('from', selected.from.code);
    url.searchParams.set('to', selected.to.code);
    url.searchParams.set('fromName', selected.from.name);
    url.searchParams.set('toName', selected.to.name);
    url.searchParams.set('passengers', String(selected.passengers));
    url.searchParams.set('distance', selected.distance.toFixed(1));
    url.searchParams.set('destLat', selected.to.lat.toFixed(6));
    url.searchParams.set('destLon', selected.to.lon.toFixed(6));
    location.href = url.toString();
  });
  $('.planner-close').addEventListener('click', () => panel.classList.toggle('collapsed'));

  const toggle = element('button', 'planner-toggle', '✈ Available flights');
  toggle.type = 'button';
  toggle.addEventListener('click', () => panel.classList.toggle('collapsed'));
  document.body.append(toggle);
  refreshRoutes();
  return {
    get selectedRoute() { return selected; },
    refresh: refreshRoutes,
  };
}
