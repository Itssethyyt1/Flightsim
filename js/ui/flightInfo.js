// Shows the selected route after the player starts a flight.
function makeNode(tag, className, value) {
  const item = document.createElement(tag);
  item.className = className;
  item.textContent = value;
  return item;
}

export function createFlightInfo(start) {
  const panel = document.getElementById('flight-info');
  if (!panel || !start.route) return { active: false };
  const kicker = makeNode('small', 'flight-info-kicker', 'FLIGHT IN PROGRESS');
  const route = makeNode('div', 'flight-info-route', start.departureCode + ' → ' + start.arrivalCode);
  const cities = makeNode('div', 'flight-info-cities', start.departureName + ' to ' + start.arrivalName);
  const stats = makeNode('div', 'flight-info-stats', '');
  const passengers = makeNode('div', 'flight-info-stat', '');
  passengers.append(makeNode('strong', '', start.passengers.toLocaleString()), makeNode('small', '', 'PASSENGERS · EST.'));
  const distanceStat = makeNode('div', 'flight-info-stat', '');
  const distance = Number(new URLSearchParams(location.search).get('distance'));
  distanceStat.append(makeNode('strong', '', Number.isFinite(distance) && distance > 0 ? Math.round(distance).toLocaleString() + ' NM' : '—'), makeNode('small', '', 'ROUTE DISTANCE'));
  stats.append(passengers, distanceStat);
  panel.replaceChildren(kicker, route, cities, stats);
  panel.hidden = false;
  return { active: true, route: start.route, passengers: start.passengers };
}